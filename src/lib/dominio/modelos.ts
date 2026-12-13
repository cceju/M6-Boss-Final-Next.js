import { z } from "zod";
import { CATEGORIA_IDS, NIVEL_IDS } from "./categorias";

/**
 * Modelos de dominio validados con Zod.
 * Los tipos se infieren de los esquemas; no se escriben a mano.
 */

export const veladaSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  nombre: z.string().min(1),
  lema: z.string(),
  ciudad: z.string().min(1),
  recinto: z.string().min(1),
  modalidad: z.enum(["full-contact", "low-kick", "k1"]),
  /** Inicio de la velada (ISO 8601 con zona). */
  fecha: z.iso.datetime({ offset: true }),
  /** Última hora a la que se aceptan inscripciones (ISO 8601 con zona). */
  cierreInscripciones: z.iso.datetime({ offset: true }),
  categorias: z.array(z.enum(CATEGORIA_IDS)).min(1),
  plazasPorCategoria: z.int().positive(),
});
export type Velada = z.infer<typeof veladaSchema>;

/** Inscripción completa, tal como se guarda en el servidor (incluye el email). */
export const inscripcionSchema = z.object({
  id: z.string().min(1),
  veladaSlug: z.string().min(1),
  nombre: z.string().min(1),
  apodo: z.string(),
  email: z.email(),
  categoria: z.enum(CATEGORIA_IDS),
  pesoKg: z.number(),
  nivel: z.enum(NIVEL_IDS),
  combates: z.int().nonnegative(),
  creadaEn: z.iso.datetime({ offset: true }),
});
export type Inscripcion = z.infer<typeof inscripcionSchema>;

/**
 * Lo que se publica de cada púgil. El email NO sale nunca del servidor:
 * el cartel es público y no tiene por qué exponer datos de contacto.
 */
export const inscritoPublicoSchema = inscripcionSchema.omit({ email: true, veladaSlug: true });
export type InscritoPublico = z.infer<typeof inscritoPublicoSchema>;

export function aPublico(i: Inscripcion): InscritoPublico {
  return {
    id: i.id,
    nombre: i.nombre,
    apodo: i.apodo,
    categoria: i.categoria,
    pesoKg: i.pesoKg,
    nivel: i.nivel,
    combates: i.combates,
    creadaEn: i.creadaEn,
  };
}

export const MODALIDADES: Record<Velada["modalidad"], string> = {
  "full-contact": "Full contact",
  "low-kick": "Low kick",
  k1: "K-1",
};
