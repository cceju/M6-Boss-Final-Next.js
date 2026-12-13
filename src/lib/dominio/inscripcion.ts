import { z } from "zod";
import {
  CATEGORIA_IDS,
  type CategoriaId,
  NIVEL_IDS,
  PESO_MAX_KG,
  PESO_MIN_KG,
  aDecimas,
  getCategoria,
  nivelCoherente,
  pesoEnCategoria,
  rangoCategoria,
} from "./categorias";

/**
 * Esquema de una nueva inscripción.
 *
 * Es la ÚNICA fuente de verdad de la validación: lo usa el formulario
 * (zodResolver, en el navegador) y lo vuelve a usar el Route Handler
 * (safeParse, en el servidor). El cliente valida por comodidad del usuario;
 * el servidor valida porque cualquiera puede llamar al API con curl.
 *
 * Las reglas que dependen de la velada concreta (categoría ofertada, plazas,
 * plazo, email repetido) no pueden ir aquí: necesitan datos del servidor.
 * Están en src/server/inscribir.ts.
 */

// Mensajes por defecto de Zod en español para los casos sin mensaje propio.
z.config(z.locales.es());

const NOMBRE = /^[\p{L}][\p{L}' .-]*$/u;
const APODO = /^[\p{L}\p{N} '.-]*$/u;

const campos = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, "Dinos cómo te llamas")
    .max(60, "Máximo 60 caracteres")
    .regex(NOMBRE, "Solo letras, espacios, apóstrofos y guiones")
    .refine((v) => v.split(/\s+/).length >= 2, {
      error: "Escribe nombre y al menos un apellido",
    }),
  apodo: z
    .string()
    .trim()
    .max(20, "El apodo no puede pasar de 20 caracteres")
    .regex(APODO, "El apodo solo admite letras, números, espacios y guiones")
    .default(""),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: "Introduce un email válido (ej. nombre@dominio.com)" })),
  categoria: z.enum(CATEGORIA_IDS, { error: "Elige una categoría" }),
  pesoKg: z
    .number({ error: "Indica tu peso en kg" })
    .min(PESO_MIN_KG, `El peso mínimo para competir es ${PESO_MIN_KG} kg`)
    .max(PESO_MAX_KG, `El peso máximo admitido es ${PESO_MAX_KG} kg`)
    // multipleOf(0.1) falla con la coma flotante (71.3 / 0.1 no es entero), así que comprobamos en décimas.
    .refine((v) => Math.abs(v * 10 - aDecimas(v)) < 1e-6, {
      error: "Usa como mucho un decimal (ej. 71.4)",
    }),
  nivel: z.enum(NIVEL_IDS, { error: "Elige tu nivel" }),
  combates: z
    .int({ error: "Indica un número entero de combates" })
    .min(0, "No puede ser negativo")
    .max(200, "¿Seguro? El máximo admitido es 200"),
  // boolean + refine (y no z.literal(true)) para que el valor inicial del checkbox, false, sea un tipo válido.
  aceptaReglamento: z
    .boolean({ error: "Tienes que aceptar el reglamento" })
    .refine((v) => v, { error: "Tienes que aceptar el reglamento" }),
});

/**
 * Reglas entre campos. Con `when` se evalúan en cuanto los campos implicados
 * son válidos, aunque otros campos aún tengan errores. Sin `when`, Zod no
 * ejecuta los refinamientos del objeto hasta que TODO el objeto es válido, y
 * el aviso "tu peso no entra en la categoría" no aparecería al rellenar esos
 * dos campos sino solo al final (lo detectó un test del formulario).
 */
const pesoYCategoria = campos.pick({ pesoKg: true, categoria: true });
const nivelYCombates = campos.pick({ nivel: true, combates: true });

const MENSAJES_NIVEL = {
  debutante: "Un debutante no puede tener combates oficiales",
  amateur: "Para ser amateur necesitas al menos 1 combate",
  semipro: "Para semiprofesional necesitas 5 combates o más",
} as const;

export const nuevaInscripcionSchema = campos
  .refine((d) => pesoEnCategoria(d.pesoKg, d.categoria), {
    path: ["pesoKg"],
    error: (iss) => {
      const d = iss.input as { pesoKg: number; categoria: CategoriaId };
      const c = getCategoria(d.categoria);
      return `Con ${d.pesoKg} kg no entras en ${c.nombre} (${rangoCategoria(c)})`;
    },
    when: (payload) => pesoYCategoria.safeParse(payload.value).success,
  })
  .refine((d) => nivelCoherente(d.nivel, d.combates), {
    path: ["combates"],
    error: (iss) => MENSAJES_NIVEL[(iss.input as { nivel: keyof typeof MENSAJES_NIVEL }).nivel],
    when: (payload) => nivelYCombates.safeParse(payload.value).success,
  });

/** Lo que el usuario escribe en el formulario (antes de transformar). */
export type NuevaInscripcionEntrada = z.input<typeof nuevaInscripcionSchema>;
/** Lo que queda tras validar y normalizar (trim, email en minúsculas, apodo por defecto). */
export type NuevaInscripcion = z.output<typeof nuevaInscripcionSchema>;

export type CampoInscripcion = keyof NuevaInscripcionEntrada;

/** Errores por campo en el formato que devuelve el API y entiende el formulario. */
export type ErroresPorCampo = Partial<Record<CampoInscripcion, string>>;

/** Convierte un ZodError en { campo: primer mensaje } para enviarlo en la respuesta 422. */
export function erroresPorCampo(error: z.ZodError): ErroresPorCampo {
  const errores: ErroresPorCampo = {};
  for (const issue of error.issues) {
    const campo = issue.path[0];
    if (typeof campo === "string" && !(campo in errores)) {
      errores[campo as CampoInscripcion] = issue.message;
    }
  }
  return errores;
}
