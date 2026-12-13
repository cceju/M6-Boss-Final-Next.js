import { NIVEL_IDS, aDecimas, type CategoriaId, type NivelId } from "./categorias";

/**
 * Propuesta de emparejamientos para el cartel.
 *
 * Reglas (propias de la práctica):
 * - misma categoría;
 * - diferencia de peso de 3 kg como máximo (3,0 kg exactos se admiten);
 * - niveles contiguos como mucho: un debutante nunca se cruza con un semiprofesional.
 *
 * Algoritmo voraz: dentro de cada categoría ordena por peso y empareja con el
 * siguiente compatible más cercano. No busca el óptimo global (sería un
 * problema de emparejamiento máximo), pero con 2–8 púgiles por categoría es
 * suficiente y fácil de explicar.
 */

export const DIFERENCIA_MAX_KG = 3;

export type Pugil = {
  id: string;
  nombre: string;
  categoria: CategoriaId;
  pesoKg: number;
  nivel: NivelId;
};

export type Combate<P extends Pugil = Pugil> = {
  rojo: P;
  azul: P;
  diferenciaKg: number;
};

export function compatibles(a: Pugil, b: Pugil): boolean {
  if (a.id === b.id) return false;
  if (a.categoria !== b.categoria) return false;
  // En décimas de kg: 72.3 - 69.3 da 3.0000000000000036 en coma flotante.
  if (Math.abs(aDecimas(a.pesoKg) - aDecimas(b.pesoKg)) > DIFERENCIA_MAX_KG * 10) return false;
  return Math.abs(NIVEL_IDS.indexOf(a.nivel) - NIVEL_IDS.indexOf(b.nivel)) <= 1;
}

export function proponerCombates<P extends Pugil>(
  pugiles: readonly P[],
): { combates: Combate<P>[]; sinRival: P[] } {
  const ordenados = [...pugiles].sort(
    (a, b) => a.categoria.localeCompare(b.categoria) || a.pesoKg - b.pesoKg || a.id.localeCompare(b.id),
  );
  const usados = new Set<string>();
  const combates: Combate<P>[] = [];

  for (const [i, rojo] of ordenados.entries()) {
    if (usados.has(rojo.id)) continue;
    const azul = ordenados.slice(i + 1).find((p) => !usados.has(p.id) && compatibles(rojo, p));
    if (!azul) continue;
    usados.add(rojo.id).add(azul.id);
    combates.push({
      rojo,
      azul,
      diferenciaKg: Math.abs(aDecimas(rojo.pesoKg) - aDecimas(azul.pesoKg)) / 10,
    });
  }

  return { combates, sinRival: ordenados.filter((p) => !usados.has(p.id)) };
}
