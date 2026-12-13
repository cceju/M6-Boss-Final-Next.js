"use client";

import { useQuery } from "@tanstack/react-query";
import { claves, obtenerVelada, type DetalleVeladaApi } from "@/lib/cliente-api";

/**
 * Datos vivos de una velada en el cliente.
 * El Server Component pasa `inicial` (ya renderizado en el servidor, sin
 * esperar a JavaScript) y TanStack Query toma el relevo: refresca cada 20 s
 * contra nuestro Route Handler GET /api/veladas/:slug y tras cada inscripción.
 */
export function useVelada(slug: string, inicial: DetalleVeladaApi) {
  return useQuery({
    queryKey: claves.velada(slug),
    queryFn: ({ signal }) => obtenerVelada(slug, signal),
    initialData: inicial,
    // Sin staleTime, initialData se considera viejo al instante y se pediría otra vez nada más montar.
    staleTime: 10_000,
    refetchInterval: 20_000,
  });
}
