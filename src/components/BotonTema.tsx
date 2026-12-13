"use client";

import { alternarTema } from "@/lib/tema";

/**
 * No guarda el tema en estado de React: la fuente de verdad es la clase .dark
 * de <html>, que el script del layout pone antes de hidratar. Así el HTML del
 * servidor y el del cliente coinciden y no hay error de hidratación. Los dos
 * iconos se alternan solo con CSS (dark:hidden / dark:block).
 */
export function BotonTema() {
  return (
    <button
      type="button"
      onClick={() => alternarTema()}
      aria-label="Cambiar entre tema claro y oscuro"
      title="Cambiar tema"
      className="grid size-10 place-items-center rounded-full border-2 border-lona-950 transition hover:bg-lona-950 hover:text-lona-50 dark:border-lona-300 dark:hover:bg-lona-100 dark:hover:text-lona-950"
    >
      <svg className="size-5 dark:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
      </svg>
      <svg className="hidden size-5 dark:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    </button>
  );
}
