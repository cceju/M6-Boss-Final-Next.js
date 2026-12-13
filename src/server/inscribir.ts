import "server-only";
import { getCategoria } from "@/lib/dominio/categorias";
import { erroresPorCampo, nuevaInscripcionSchema, type ErroresPorCampo } from "@/lib/dominio/inscripcion";
import { aPublico, type InscritoPublico } from "@/lib/dominio/modelos";
import { estadoVelada, plazasPorCategoria } from "@/lib/dominio/plazas";
import { buscarVelada, guardarInscripcion, inscripcionesDe } from "./almacen";

/**
 * Caso de uso "inscribir púgil". No sabe nada de HTTP: devuelve un resultado
 * y el Route Handler lo traduce a código de estado. Así se prueba sin servidor.
 *
 * Orden de comprobaciones (de lo general a lo concreto):
 * 404 velada no existe → 409 plazo cerrado → 422 datos no válidos →
 * 422 categoría no ofertada → 409 email ya inscrito → 409 categoría completa.
 */
export type CodigoError =
  | "VELADA_NO_ENCONTRADA"
  | "INSCRIPCION_CERRADA"
  | "DATOS_NO_VALIDOS"
  | "EMAIL_DUPLICADO"
  | "CATEGORIA_COMPLETA";

export type ResultadoInscripcion =
  | { ok: true; inscrito: InscritoPublico }
  | { ok: false; status: 404 | 409 | 422; codigo: CodigoError; mensaje: string; campos?: ErroresPorCampo };

export function inscribir(slug: string, cuerpo: unknown, ahora: Date): ResultadoInscripcion {
  const velada = buscarVelada(slug);
  if (!velada) {
    return { ok: false, status: 404, codigo: "VELADA_NO_ENCONTRADA", mensaje: "Esa velada no existe" };
  }

  const inscritas = inscripcionesDe(slug);
  const estado = estadoVelada(velada, inscritas, ahora);
  if (estado === "cerrada" || estado === "celebrada") {
    return {
      ok: false,
      status: 409,
      codigo: "INSCRIPCION_CERRADA",
      mensaje: estado === "celebrada" ? "Esta velada ya se ha celebrado" : "El plazo de inscripción ha terminado",
    };
  }

  const validacion = nuevaInscripcionSchema.safeParse(cuerpo);
  if (!validacion.success) {
    return {
      ok: false,
      status: 422,
      codigo: "DATOS_NO_VALIDOS",
      mensaje: "Revisa los datos del formulario",
      campos: erroresPorCampo(validacion.error),
    };
  }
  const datos = validacion.data;

  if (!velada.categorias.includes(datos.categoria)) {
    return {
      ok: false,
      status: 422,
      codigo: "DATOS_NO_VALIDOS",
      mensaje: "Revisa los datos del formulario",
      campos: { categoria: `${getCategoria(datos.categoria).nombre} no se disputa en esta velada` },
    };
  }

  // El schema ya normaliza el email (trim + minúsculas); los guardados también lo están.
  if (inscritas.some((i) => i.email === datos.email)) {
    return {
      ok: false,
      status: 409,
      codigo: "EMAIL_DUPLICADO",
      mensaje: "Ya hay una inscripción con ese email en esta velada",
      campos: { email: "Ya hay una inscripción con ese email en esta velada" },
    };
  }

  const plaza = plazasPorCategoria(velada, inscritas).find((p) => p.categoria === datos.categoria);
  if (!plaza || plaza.libres === 0) {
    return {
      ok: false,
      status: 409,
      codigo: "CATEGORIA_COMPLETA",
      mensaje: "No quedan plazas en esa categoría",
      campos: { categoria: `No quedan plazas en ${getCategoria(datos.categoria).nombre}` },
    };
  }

  // Comprobar y guardar ocurren en la misma función síncrona: en un único
  // proceso de Node no hay hueco para que otra petición se cuele entre medias.
  const guardada = guardarInscripcion({
    veladaSlug: slug,
    nombre: datos.nombre,
    apodo: datos.apodo,
    email: datos.email,
    categoria: datos.categoria,
    pesoKg: datos.pesoKg,
    nivel: datos.nivel,
    combates: datos.combates,
    creadaEn: ahora.toISOString(),
  });
  return { ok: true, inscrito: aPublico(guardada) };
}
