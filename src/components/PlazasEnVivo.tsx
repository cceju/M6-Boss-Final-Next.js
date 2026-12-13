"use client";

import { getCategoria, rangoCategoria } from "@/lib/dominio/categorias";
import type { DetalleVeladaApi } from "@/lib/cliente-api";
import { useVelada } from "./useVelada";

export function PlazasEnVivo({ slug, inicial }: { slug: string; inicial: DetalleVeladaApi }) {
  const { data, isFetching, isError } = useVelada(slug, inicial);

  return (
    <section aria-labelledby="titulo-plazas" className="tarjeta p-5">
      <div className="mb-4 flex items-baseline justify-between gap-2">
        <h2 id="titulo-plazas" className="font-display text-2xl uppercase">
          Plazas por categoría
        </h2>
        <p className="etiqueta text-lona-600 dark:text-lona-400" aria-live="polite">
          {isError ? "Sin conexión: datos de hace un rato" : isFetching ? "Actualizando…" : "En directo"}
        </p>
      </div>
      <ul className="flex flex-col gap-3">
        {data.plazas.map((p) => {
          const c = getCategoria(p.categoria);
          const porcentaje = Math.round((p.ocupadas / p.total) * 100);
          return (
            <li key={p.categoria}>
              <div className="flex items-baseline justify-between text-sm">
                <span>
                  <strong>{c.nombre}</strong> <span className="text-lona-600 dark:text-lona-400">{rangoCategoria(c)}</span>
                </span>
                <span className="font-mono">{p.libres === 0 ? "Completa" : `${p.libres} de ${p.total} libres`}</span>
              </div>
              <div
                role="meter"
                aria-label={`Ocupación de ${c.nombre}`}
                aria-valuemin={0}
                aria-valuemax={p.total}
                aria-valuenow={p.ocupadas}
                aria-valuetext={`${p.ocupadas} de ${p.total} plazas ocupadas`}
                className="mt-1 h-3 overflow-hidden rounded-full border-2 border-lona-950 bg-lona-100 dark:border-lona-600 dark:bg-lona-800"
              >
                <div
                  className={`h-full transition-[width] duration-500 ${p.libres === 0 ? "bg-sangre-600" : "bg-campana-400"}`}
                  style={{ width: `${porcentaje}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
