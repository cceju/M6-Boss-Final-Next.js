import "server-only";
import type { CategoriaId } from "@/lib/dominio/categorias";
import { aPublico, type InscritoPublico, type Velada } from "@/lib/dominio/modelos";
import { estadoVelada, plazasPorCategoria, totalLibres, type EstadoVelada, type PlazasCategoria } from "@/lib/dominio/plazas";
import { buscarVelada, inscripcionesDe, listarVeladas } from "./almacen";

/**
 * Capa de lectura compartida por los Server Components y por los Route Handlers.
 * Los Server Components la llaman DIRECTAMENTE: no hacen fetch a nuestro propio
 * API, porque sería un viaje HTTP innecesario desde el servidor a sí mismo.
 */

export type ResumenVelada = Velada & {
  estado: EstadoVelada;
  plazas: PlazasCategoria[];
  plazasLibres: number;
  inscritos: number;
};

export type DetalleVelada = ResumenVelada & { cartel: InscritoPublico[] };

function resumir(velada: Velada, ahora: Date): ResumenVelada {
  const inscritas = inscripcionesDe(velada.slug);
  const plazas = plazasPorCategoria(velada, inscritas);
  return {
    ...velada,
    estado: estadoVelada(velada, inscritas, ahora),
    plazas,
    plazasLibres: totalLibres(plazas),
    inscritos: inscritas.length,
  };
}

/** Próximas primero (por fecha ascendente) y las ya celebradas al final. */
export function resumenesVeladas(ahora: Date): ResumenVelada[] {
  const todas = listarVeladas().map((v) => resumir(v, ahora));
  const proximas = todas.filter((v) => v.estado !== "celebrada").sort((a, b) => a.fecha.localeCompare(b.fecha));
  const pasadas = todas.filter((v) => v.estado === "celebrada").sort((a, b) => b.fecha.localeCompare(a.fecha));
  return [...proximas, ...pasadas];
}

export function detalleVelada(slug: string, ahora: Date): DetalleVelada | undefined {
  const velada = buscarVelada(slug);
  if (!velada) return undefined;
  const cartel = inscripcionesDe(slug)
    .map(aPublico)
    .sort((a, b) => a.categoria.localeCompare(b.categoria) || a.pesoKg - b.pesoKg);
  return { ...resumir(velada, ahora), cartel };
}

export function categoriasConPlaza(resumen: ResumenVelada): CategoriaId[] {
  return resumen.plazas.filter((p) => p.libres > 0).map((p) => p.categoria);
}
