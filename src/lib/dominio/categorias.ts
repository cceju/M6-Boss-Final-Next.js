/**
 * Categorías de peso y niveles.
 *
 * Tabla simplificada y propia de la práctica (la misma que usé en M4), no la
 * oficial de ninguna federación. Cada rango es (min, max]: se excluye el
 * mínimo y se incluye el máximo, como en un pesaje real ("hasta 60 kg").
 */
export const CATEGORIAS = [
  { id: "mosca", nombre: "Mosca", min: 45, max: 54 },
  { id: "pluma", nombre: "Pluma", min: 54, max: 60 },
  { id: "ligero", nombre: "Ligero", min: 60, max: 67 },
  { id: "welter", nombre: "Wélter", min: 67, max: 75 },
  { id: "medio", nombre: "Medio", min: 75, max: 86 },
  { id: "pesado", nombre: "Pesado", min: 86, max: 130 },
] as const;

export type Categoria = (typeof CATEGORIAS)[number];
export type CategoriaId = Categoria["id"];

export const CATEGORIA_IDS = CATEGORIAS.map((c) => c.id) as [CategoriaId, ...CategoriaId[]];

export const PESO_MIN_KG = CATEGORIAS[0].min;
export const PESO_MAX_KG = CATEGORIAS[CATEGORIAS.length - 1].max;

/** Trabajamos en décimas de kilo (enteros) para no arrastrar errores de coma flotante. */
export function aDecimas(kg: number): number {
  return Math.round(kg * 10);
}

export function getCategoria(id: CategoriaId): Categoria {
  const categoria = CATEGORIAS.find((c) => c.id === id);
  if (!categoria) throw new Error(`Categoría desconocida: ${id}`);
  return categoria;
}

export function pesoEnCategoria(pesoKg: number, id: CategoriaId): boolean {
  if (!Number.isFinite(pesoKg)) return false;
  const c = getCategoria(id);
  const peso = aDecimas(pesoKg);
  return peso > aDecimas(c.min) && peso <= aDecimas(c.max);
}

/** Categoría en la que entra un peso, o `undefined` si queda fuera de todas. */
export function categoriaParaPeso(pesoKg: number): Categoria | undefined {
  if (!Number.isFinite(pesoKg)) return undefined;
  return CATEGORIAS.find((c) => pesoEnCategoria(pesoKg, c.id));
}

export function rangoCategoria(c: Categoria): string {
  return `${c.min}–${c.max} kg`;
}

export const NIVELES = [
  { id: "debutante", nombre: "Debutante", ayuda: "Sin combates oficiales" },
  { id: "amateur", nombre: "Amateur", ayuda: "Al menos 1 combate" },
  { id: "semipro", nombre: "Semiprofesional", ayuda: "5 combates o más" },
] as const;

export type NivelId = (typeof NIVELES)[number]["id"];
export const NIVEL_IDS = NIVELES.map((n) => n.id) as [NivelId, ...NivelId[]];

export function getNivel(id: NivelId) {
  return NIVELES.find((n) => n.id === id) ?? NIVELES[0];
}

/** Comprueba que el nivel declarado cuadra con los combates disputados. */
export function nivelCoherente(nivel: NivelId, combates: number): boolean {
  switch (nivel) {
    case "debutante":
      return combates === 0;
    case "amateur":
      return combates >= 1;
    case "semipro":
      return combates >= 5;
  }
}
