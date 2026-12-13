import { getCategoria, getNivel } from "@/lib/dominio/categorias";
import { proponerCombates, DIFERENCIA_MAX_KG } from "@/lib/dominio/emparejamiento";
import type { InscritoPublico } from "@/lib/dominio/modelos";
import { formatearPeso } from "@/lib/formato";

function NombrePugil({ p }: { p: InscritoPublico }) {
  return (
    <span className="flex flex-col">
      <span className="font-semibold">
        {p.nombre}
        {p.apodo && <span className="text-lona-600 dark:text-lona-400"> «{p.apodo}»</span>}
      </span>
      <span className="etiqueta text-lona-600 dark:text-lona-400">
        {formatearPeso(p.pesoKg)} · {getNivel(p.nivel).nombre} · {p.combates} comb.
      </span>
    </span>
  );
}

/**
 * Server Component: calcula los emparejamientos en el servidor y solo manda
 * HTML al navegador. Ni la lógica de emparejamiento ni los datos completos
 * viajan en el bundle de JavaScript.
 */
export function Cartel({ inscritos }: { inscritos: InscritoPublico[] }) {
  if (inscritos.length === 0) {
    return <p className="tarjeta p-5">Todavía no hay púgiles inscritos. ¡Abre tú el cartel!</p>;
  }

  const { combates, sinRival } = proponerCombates(inscritos);

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="titulo-combates">
        <h2 id="titulo-combates" className="font-display text-3xl uppercase">
          Combates propuestos
        </h2>
        <p className="mb-4 text-sm text-lona-600 dark:text-lona-400">
          Misma categoría, como mucho {DIFERENCIA_MAX_KG} kg de diferencia y niveles contiguos. Provisional hasta el pesaje.
        </p>
        {combates.length === 0 ? (
          <p className="tarjeta p-5">Aún no hay parejas compatibles.</p>
        ) : (
          <ol className="flex flex-col gap-3">
            {combates.map(({ rojo, azul, diferenciaKg }) => (
              <li key={`${rojo.id}-${azul.id}`} className="tarjeta grid items-center gap-3 p-4 sm:grid-cols-[1fr_auto_1fr]">
                <div className="border-l-4 border-sangre-600 pl-3">
                  <NombrePugil p={rojo} />
                </div>
                <div className="text-center">
                  <span className="font-display text-2xl">VS</span>
                  <p className="etiqueta text-lona-600 dark:text-lona-400">
                    {getCategoria(rojo.categoria).nombre} · Δ {formatearPeso(diferenciaKg)}
                  </p>
                </div>
                <div className="border-l-4 border-lona-700 pl-3 sm:border-r-4 sm:border-l-0 sm:pr-3 sm:pl-0 sm:text-right dark:border-lona-300">
                  <NombrePugil p={azul} />
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      {sinRival.length > 0 && (
        <section aria-labelledby="titulo-sin-rival">
          <h2 id="titulo-sin-rival" className="font-display text-2xl uppercase">
            Esperando rival
          </h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {sinRival.map((p) => (
              <li key={p.id} className="tarjeta p-4">
                <p className="etiqueta mb-1 text-sangre-700 dark:text-sangre-300">{getCategoria(p.categoria).nombre}</p>
                <NombrePugil p={p} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
