import Link from "next/link";
import { BotonTema } from "./BotonTema";

export function Cabecera() {
  return (
    <header className="sticky top-0 z-40 border-b-2 border-lona-950 bg-lona-50/90 backdrop-blur dark:border-lona-800 dark:bg-lona-950/90">
      <div className="envoltorio flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3 font-display text-2xl uppercase tracking-wide">
          <span aria-hidden="true" className="rayado inline-block h-6 w-3 rounded-sm" />
          Full Contact Night
        </Link>
        <nav aria-label="Principal" className="flex items-center gap-4">
          <Link href="/#veladas" className="etiqueta hidden underline-offset-4 hover:underline sm:inline">
            Veladas
          </Link>
          {/* <a> y no <Link>: es un endpoint JSON, no una página que Next pueda prerrecargar. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/api/veladas" className="etiqueta hidden underline-offset-4 hover:underline sm:inline">
            API
          </a>
          <BotonTema />
        </nav>
      </div>
    </header>
  );
}
