import { connection } from "next/server";
import { Suspense } from "react";
import { TarjetaVelada } from "@/components/TarjetaVelada";
import { resumenesVeladas } from "@/server/consultas";

/**
 * Portada. Es un Server Component: no manda JavaScript propio al navegador.
 * La cabecera es estática (se prerenderiza en el build) y la lista, que depende
 * de las plazas libres de cada momento, llega en streaming dentro de <Suspense>.
 */
export default function Portada() {
  return (
    <>
      <section className="relative overflow-hidden border-b-2 border-lona-950 dark:border-lona-800">
        <div aria-hidden="true" className="rayado absolute inset-x-0 top-0 h-2" />
        <div className="envoltorio flex flex-col gap-5 py-16 md:py-24">
          <p className="etiqueta text-sangre-700 dark:text-sangre-300">Full contact · Low kick · K-1 · Amateur</p>
          <h1 className="max-w-4xl font-display text-cartel uppercase md:text-cartel-lg">
            Sube al cartel de la próxima velada
          </h1>
          <p className="max-w-texto text-lg text-lona-700 dark:text-lona-300">
            Consulta las veladas amateur, mira cuántas plazas quedan en tu categoría y apúntate en un minuto. El cartel se arma
            solo: te proponemos rival por peso y nivel.
          </p>
        </div>
      </section>

      <section id="veladas" aria-labelledby="titulo-veladas" className="envoltorio scroll-mt-20 py-12">
        <h2 id="titulo-veladas" className="mb-6 font-display text-4xl uppercase">
          Veladas
        </h2>
        <Suspense fallback={<EsqueletoVeladas />}>
          <ListaVeladas />
        </Suspense>
      </section>
    </>
  );
}

async function ListaVeladas() {
  // Los datos están en memoria y se leen de forma síncrona: sin connection(),
  // Next los "congelaría" en el HTML del build y las plazas nunca cambiarían.
  await connection();
  const veladas = resumenesVeladas(new Date());

  return (
    <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {veladas.map((v) => (
        <li key={v.slug} className="flex">
          <TarjetaVelada velada={v} />
        </li>
      ))}
    </ul>
  );
}

function EsqueletoVeladas() {
  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3" aria-busy="true">
      <p className="sr-only">Cargando veladas…</p>
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-72 animate-latido rounded-tarjeta bg-lona-200 dark:bg-lona-800" />
      ))}
    </div>
  );
}
