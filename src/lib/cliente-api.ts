import { z } from "zod";
import { CATEGORIA_IDS } from "./dominio/categorias";
import type { NuevaInscripcionEntrada } from "./dominio/inscripcion";
import { inscritoPublicoSchema, veladaSchema, type InscritoPublico } from "./dominio/modelos";

/**
 * Cliente del mini-API para los Client Components.
 * No se fía de lo que llega: valida cada respuesta con Zod (como en M4).
 */

const plazasSchema = z.object({
  categoria: z.enum(CATEGORIA_IDS),
  total: z.int(),
  ocupadas: z.int(),
  libres: z.int(),
});

export const detalleVeladaSchema = veladaSchema.extend({
  estado: z.enum(["abierta", "completa", "cerrada", "celebrada"]),
  plazas: z.array(plazasSchema),
  plazasLibres: z.int(),
  inscritos: z.int(),
  cartel: z.array(inscritoPublicoSchema),
});
export type DetalleVeladaApi = z.infer<typeof detalleVeladaSchema>;

const errorSchema = z.object({
  error: z.object({
    codigo: z.string(),
    mensaje: z.string(),
    campos: z.record(z.string(), z.string()).optional(),
  }),
});

export class ErrorApi extends Error {
  constructor(
    readonly status: number,
    readonly codigo: string,
    mensaje: string,
    readonly campos: Record<string, string> = {},
  ) {
    super(mensaje);
    this.name = "ErrorApi";
  }
}

async function leerJson(respuesta: Response): Promise<unknown> {
  try {
    return await respuesta.json();
  } catch {
    return undefined;
  }
}

async function errorDesde(respuesta: Response): Promise<ErrorApi> {
  const cuerpo = errorSchema.safeParse(await leerJson(respuesta));
  if (cuerpo.success) {
    const { codigo, mensaje, campos } = cuerpo.data.error;
    return new ErrorApi(respuesta.status, codigo, mensaje, campos);
  }
  return new ErrorApi(respuesta.status, "ERROR_DESCONOCIDO", "El servidor no ha podido procesar la petición. Inténtalo de nuevo.");
}

function validar<T>(schema: z.ZodType<T>, datos: unknown): T {
  const resultado = schema.safeParse(datos);
  if (!resultado.success) {
    throw new ErrorApi(200, "RESPUESTA_INESPERADA", "El servidor ha respondido en un formato que no entendemos.");
  }
  return resultado.data;
}

export const claves = {
  velada: (slug: string) => ["velada", slug] as const,
};

export async function obtenerVelada(slug: string, signal?: AbortSignal): Promise<DetalleVeladaApi> {
  const respuesta = await fetch(`/api/veladas/${encodeURIComponent(slug)}`, { signal });
  if (!respuesta.ok) throw await errorDesde(respuesta);
  return validar(z.object({ data: detalleVeladaSchema }), await leerJson(respuesta)).data;
}

export async function crearInscripcion(slug: string, datos: NuevaInscripcionEntrada): Promise<InscritoPublico> {
  let respuesta: Response;
  try {
    respuesta = await fetch(`/api/veladas/${encodeURIComponent(slug)}/inscripciones`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    });
  } catch {
    throw new ErrorApi(0, "SIN_CONEXION", "No hay conexión con el servidor. Revisa tu red e inténtalo de nuevo.");
  }
  if (!respuesta.ok) throw await errorDesde(respuesta);
  return validar(z.object({ data: inscritoPublicoSchema }), await leerJson(respuesta)).data;
}
