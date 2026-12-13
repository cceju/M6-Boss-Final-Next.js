import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Cartel } from "@/components/Cartel";
import { FormularioInscripcion } from "@/components/FormularioInscripcion";
import { InsigniaEstado } from "@/components/InsigniaEstado";
import { PlazasEnVivo } from "@/components/PlazasEnVivo";
import { Proveedores } from "@/components/Proveedores";
import { MODALIDADES } from "@/lib/dominio/modelos";
import { formatearFecha, formatearHora } from "@/lib/formato";
import { buscarVelada, listarVeladas } from "@/server/almacen";
import { detalleVelada } from "@/server/consultas";

/**
 * Ruta dinámica /veladas/[slug].
 *
 * - El catálogo de veladas es fijo, así que generateStaticParams las conoce en
 *   el build y Next prerenderiza la parte estática (título, fecha, recinto).
 * - Lo que cambia con cada inscripción (estado, plazas, cartel) se lee en
 *   tiempo de petición dentro de <Suspense>: se envía primero el "esqueleto"
 *   y el resto llega en streaming.
 * - En Next.js 16 `params` es una Promise: hay que esperarla con await.
 */
export function generateStaticParams() {
  return listarVeladas().map((v) => ({ slug: v.slug }));
}

export async function generateMetadata({ params }: PageProps<"/veladas/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const velada = buscarVelada(slug);
  if (!velada) return { title: "Velada no encontrada" };
  return {
    title: `${velada.nombre} (${velada.ciudad})`,
    description: `${velada.lema} ${MODALIDADES[velada.modalidad]} en ${velada.recinto}, ${velada.ciudad}.`,
  };
}

export default async function PaginaVelada({ params }: PageProps<"/veladas/[slug]">) {
  const { slug } = await params;
  const velada = buscarVelada(slug);
  if (!velada) notFound();

  return (
    <article>
      <header className="border-b-2 border-lona-950 bg-lona-950 py-12 text-lona-50 dark:border-lona-800 dark:bg-lona-900">
        <div className="envoltorio flex flex-col gap-4">
          <Link href="/" className="etiqueta text-campana-300 hover:underline">
            ← Todas las veladas
          </Link>
          <p className="etiqueta text-sangre-300">
            {velada.ciudad} · {velada.recinto} · {MODALIDADES[velada.modalidad]}
          </p>
          <h1 className="font-display text-cartel uppercase md:text-cartel-lg">{velada.nombre}</h1>
          <p className="max-w-texto text-lg text-lona-200">{velada.lema}</p>
          <p className="font-mono first-letter:uppercase">
            {formatearFecha(velada.fecha)} · {formatearHora(velada.fecha)} h
          </p>
          <p className="text-sm text-lona-300">
            Inscripciones hasta el {formatearFecha(velada.cierreInscripciones)} a las {formatearHora(velada.cierreInscripciones)} h ·{" "}
            {velada.plazasPorCategoria} plazas por categoría
          </p>
        </div>
      </header>

      <Suspense fallback={<EsqueletoZonaViva />}>
        <ZonaViva slug={slug} />
      </Suspense>
    </article>
  );
}

/** Parte dinámica: se ejecuta en cada petición (connection) y llega en streaming. */
async function ZonaViva({ slug }: { slug: string }) {
  await connection();
  const detalle = detalleVelada(slug, new Date());
  if (!detalle) notFound();

  return (
    <Proveedores>
      <div className="envoltorio grid gap-8 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="flex flex-col gap-8">
          <div>
            <InsigniaEstado estado={detalle.estado} />
          </div>
          <PlazasEnVivo slug={slug} inicial={detalle} />
          <Cartel inscritos={detalle.cartel} />
        </div>
        <div className="lg:sticky lg:top-24 lg:self-start">
          <FormularioInscripcion slug={slug} inicial={detalle} />
        </div>
      </div>
    </Proveedores>
  );
}

function EsqueletoZonaViva() {
  return (
    <div className="envoltorio grid gap-8 py-10 lg:grid-cols-2" aria-busy="true">
      <p className="sr-only">Cargando plazas y cartel…</p>
      {[0, 1].map((i) => (
        <div key={i} className="h-80 animate-latido rounded-tarjeta bg-lona-200 dark:bg-lona-800" />
      ))}
    </div>
  );
}
