"use client"; // Los error boundaries tienen que ser Client Components

import { useEffect } from "react";

// En Next.js 16 la prop de recuperación se llama `retry` (antes era `reset`).
export default function ErrorPagina({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="envoltorio flex flex-col items-start gap-4 py-20" role="alert">
      <p className="etiqueta text-sangre-700 dark:text-sangre-300">Algo ha fallado</p>
      <h1 className="font-display text-cartel uppercase">Golpe bajo del servidor</h1>
      <p className="max-w-texto">No hemos podido cargar esta página. Puedes intentarlo otra vez.</p>
      <button
        type="button"
        onClick={() => retry()}
        className="rounded-tarjeta border-2 border-lona-950 bg-campana-300 px-5 py-2 font-semibold text-lona-950 shadow-golpe dark:border-lona-100"
      >
        Reintentar
      </button>
    </section>
  );
}
