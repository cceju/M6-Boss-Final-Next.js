import type { Metadata, Viewport } from "next";
import { Cabecera } from "@/components/Cabecera";
import { SCRIPT_TEMA } from "@/lib/tema";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Full Contact Night · Veladas amateur",
    template: "%s · Full Contact Night",
  },
  description:
    "Cartelera de veladas amateur de full contact y kickboxing: consulta el cartel, las plazas libres por categoría e inscríbete.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8f4ec" },
    { media: "(prefers-color-scheme: dark)", color: "#16120f" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: el script de tema añade la clase .dark antes de
    // hidratar, así que el atributo class de <html> difiere a propósito.
    <html lang="es" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body className="flex min-h-dvh flex-col bg-lona-50 font-sans text-lona-950 antialiased transition-colors duration-300 dark:bg-lona-950 dark:text-lona-100">
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-campana-300 focus:px-4 focus:py-2 focus:text-lona-950"
        >
          Saltar al contenido
        </a>
        <Cabecera />
        <main id="contenido" className="flex-1">
          {children}
        </main>
        <footer className="border-t-2 border-lona-950 py-8 dark:border-lona-800">
          <div className="envoltorio flex flex-col gap-2 text-sm text-lona-600 sm:flex-row sm:justify-between dark:text-lona-400">
            <p>Full Contact Night · práctica M6 (Next.js 16). Veladas y púgiles ficticios.</p>
            <p className="etiqueta">Hecho con Server Components y un mini-API propio</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
