import { connection } from "next/server";
import { detalleVelada } from "@/server/consultas";

/** GET /api/veladas/:slug — detalle de una velada con su cartel público (sin emails). */
export async function GET(_request: Request, ctx: RouteContext<"/api/veladas/[slug]">) {
  await connection();
  const { slug } = await ctx.params;
  const velada = detalleVelada(slug, new Date());
  if (!velada) {
    return Response.json({ error: { codigo: "VELADA_NO_ENCONTRADA", mensaje: "Esa velada no existe" } }, { status: 404 });
  }
  return Response.json({ data: velada });
}
