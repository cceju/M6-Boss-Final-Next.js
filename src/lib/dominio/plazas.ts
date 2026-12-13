import type { CategoriaId } from "./categorias";
import type { Velada } from "./modelos";

/**
 * Lógica pura de plazas y estado de una velada.
 * Recibe "ahora" como parámetro en lugar de llamar a new Date(): así es
 * determinista y se puede probar con fechas límite sin falsear el reloj.
 */

export type EstadoVelada = "abierta" | "completa" | "cerrada" | "celebrada";

export type PlazasCategoria = {
  categoria: CategoriaId;
  total: number;
  ocupadas: number;
  libres: number;
};

/** Plazas por cada categoría ofertada. Ignora inscritos de categorías que la velada no oferta. */
export function plazasPorCategoria(
  velada: Pick<Velada, "categorias" | "plazasPorCategoria">,
  inscritos: ReadonlyArray<{ categoria: CategoriaId }>,
): PlazasCategoria[] {
  return velada.categorias.map((categoria) => {
    const ocupadas = inscritos.filter((i) => i.categoria === categoria).length;
    return {
      categoria,
      total: velada.plazasPorCategoria,
      ocupadas,
      // Nunca negativo, aunque por un error de datos haya más inscritos que plazas.
      libres: Math.max(0, velada.plazasPorCategoria - ocupadas),
    };
  });
}

export function totalLibres(plazas: PlazasCategoria[]): number {
  return plazas.reduce((suma, p) => suma + p.libres, 0);
}

/**
 * Estado de la velada en un instante dado. Prioridad:
 * celebrada (ya empezó) > cerrada (pasó el plazo) > completa (sin plazas) > abierta.
 * El instante exacto del cierre todavía cuenta como abierto; un milisegundo después, no.
 */
export function estadoVelada(
  velada: Pick<Velada, "fecha" | "cierreInscripciones" | "categorias" | "plazasPorCategoria">,
  inscritos: ReadonlyArray<{ categoria: CategoriaId }>,
  ahora: Date,
): EstadoVelada {
  const t = ahora.getTime();
  if (t >= Date.parse(velada.fecha)) return "celebrada";
  if (t > Date.parse(velada.cierreInscripciones)) return "cerrada";
  if (totalLibres(plazasPorCategoria(velada, inscritos)) === 0) return "completa";
  return "abierta";
}

export const TEXTO_ESTADO: Record<EstadoVelada, string> = {
  abierta: "Inscripción abierta",
  completa: "Cartel completo",
  cerrada: "Inscripción cerrada",
  celebrada: "Celebrada",
};
