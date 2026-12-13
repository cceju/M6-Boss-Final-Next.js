"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

/**
 * Patrón de la guía oficial de Next.js 16 para TanStack Query: un QueryClient
 * nuevo en cada render del servidor (para no mezclar datos entre usuarios) y
 * uno solo, reutilizado, en el navegador.
 */
let clienteNavegador: QueryClient | undefined;

function crearCliente() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 10_000, retry: 1 },
      // Una inscripción no se reintenta sola: podría duplicarse.
      mutations: { retry: false },
    },
  });
}

function getQueryClient() {
  if (typeof window === "undefined") return crearCliente();
  clienteNavegador ??= crearCliente();
  return clienteNavegador;
}

export function Proveedores({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={getQueryClient()}>{children}</QueryClientProvider>;
}
