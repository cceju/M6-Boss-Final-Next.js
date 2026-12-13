import { connection } from "next/server";
import { detalleVelada } from "@/server/consultas";
import { inscribir } from "@/server/inscribir";

type Contexto = RouteContext<"/api/veladas/[slug]/inscripciones">;

/** GET /api/veladas/:slug/inscripciones — púgiles inscritos (datos públicos, sin email). */
export async function GET(_request: Request, ctx: Contexto) {
  await connection();
  const { slug } = await ctx.params;
  const velada = detalleVelada(slug, new Date());
  if (!velada) {
    return Response.json({ error: { codigo: "VELADA_NO_ENCONTRADA", mensaje: "Esa velada no existe" } }, { status: 404 });
  }
  return Response.json({ data: velada.cartel, total: velada.cartel.length });
}

/**
 * POST /api/veladas/:slug/inscripciones — inscribe a un púgil.
 *
 * Respuestas:
 * - 201: inscripción creada (sin email en el cuerpo).
 * - 400: el cuerpo no es JSON.
 * - 404: la velada no existe.
 * - 409: plazo cerrado, email ya inscrito o categoría completa.
 * - 422: datos que no pasan el esquema Zod (mismo esquema que el formulario).
 */
export async function POST(request: Request, ctx: Contexto) {
  const { slug } = await ctx.params;

  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return Response.json(
      { error: { codigo: "JSON_NO_VALIDO", mensaje: "El cuerpo de la petición debe ser JSON válido" } },
      { status: 400 },
    );
  }

  const resultado = inscribir(slug, cuerpo, new Date());
  if (!resultado.ok) {
    const { status, codigo, mensaje, campos } = resultado;
    return Response.json({ error: { codigo, mensaje, campos } }, { status });
  }

  return Response.json({ data: resultado.inscrito }, { status: 201 });
}
