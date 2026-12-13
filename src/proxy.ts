import { NextResponse, type NextRequest } from "next/server";
import { VELADAS } from "@/server/semilla";

/**
 * Proxy (en Next.js 16 sustituye a `middleware`).
 *
 * Problema que resuelve: con Cache Components la página /veladas/[slug] manda
 * primero el "esqueleto" prerenderizado, y eso fija el código HTTP en 200. Si
 * el slug no existe, notFound() se ejecuta después y el navegador ve la página
 * 404 pero con estado 200 (un "soft 404"). La documentación oficial recomienda
 * comprobar el slug ANTES de empezar a responder, aquí. Es barato: el catálogo
 * de veladas es fijo y está en memoria.
 */
const SLUGS = new Set(VELADAS.map((v) => v.slug));

export function proxy(request: NextRequest) {
  const slug = decodeURIComponent(request.nextUrl.pathname.split("/")[2] ?? "");
  if (!SLUGS.has(slug)) {
    return NextResponse.rewrite(new URL("/velada-no-encontrada", request.url), { status: 404 });
  }
}

export const config = {
  matcher: "/veladas/:slug",
};
