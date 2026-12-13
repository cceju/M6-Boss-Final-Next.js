import Link from "next/link";
import { MODALIDADES } from "@/lib/dominio/modelos";
import { formatearFecha, formatearHora } from "@/lib/formato";
import type { ResumenVelada } from "@/server/consultas";
import { InsigniaEstado } from "./InsigniaEstado";

export function TarjetaVelada({ velada }: { velada: ResumenVelada }) {
  const pasada = velada.estado === "celebrada";
  return (
    <article className={`tarjeta relative flex w-full flex-col gap-4 p-5 animate-entrada ${pasada ? "opacity-75" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="etiqueta text-sangre-700 dark:text-sangre-300">
          {velada.ciudad} · {MODALIDADES[velada.modalidad]}
        </p>
        <InsigniaEstado estado={velada.estado} />
      </div>
      <h3 className="font-display text-4xl uppercase leading-none">
        <Link href={`/veladas/${velada.slug}`} className="after:absolute after:inset-0 hover:underline hover:decoration-sangre-500 hover:underline-offset-4">
          {velada.nombre}
        </Link>
      </h3>
      <p className="text-lona-700 dark:text-lona-300">{velada.lema}</p>
      <dl className="mt-auto grid grid-cols-2 gap-3 border-t-2 border-dashed border-lona-300 pt-4 text-sm dark:border-lona-700">
        <div>
          <dt className="etiqueta text-lona-600 dark:text-lona-400">Fecha</dt>
          <dd className="font-medium first-letter:uppercase">
            {formatearFecha(velada.fecha)}, {formatearHora(velada.fecha)} h
          </dd>
        </div>
        <div>
          <dt className="etiqueta text-lona-600 dark:text-lona-400">{pasada ? "Púgiles" : "Plazas libres"}</dt>
          <dd className="font-mono text-2xl font-bold">{pasada ? velada.inscritos : velada.plazasLibres}</dd>
        </div>
      </dl>
    </article>
  );
}
