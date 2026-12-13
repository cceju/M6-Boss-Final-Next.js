import { describe, expect, it } from "vitest";
import { compatibles, proponerCombates, type Pugil } from "./emparejamiento";

let n = 0;
const pugil = (p: Partial<Pugil>): Pugil => ({
  id: `p${++n}`,
  nombre: `Púgil ${n}`,
  categoria: "welter",
  pesoKg: 70,
  nivel: "amateur",
  ...p,
});

describe("compatibles", () => {
  it("admite exactamente 3,0 kg de diferencia aunque la resta en coma flotante dé 3.000000000000007", () => {
    expect(64.4 - 61.4).toBeGreaterThan(3); // el problema existe…
    const a = pugil({ categoria: "ligero", pesoKg: 64.4 });
    const b = pugil({ categoria: "ligero", pesoKg: 61.4 });
    expect(compatibles(a, b)).toBe(true); // …y está resuelto
  });

  it("rechaza 3,1 kg de diferencia", () => {
    expect(compatibles(pugil({ pesoKg: 72.4 }), pugil({ pesoKg: 69.3 }))).toBe(false);
  });

  it("nunca cruza a un debutante con un semiprofesional", () => {
    expect(compatibles(pugil({ nivel: "debutante" }), pugil({ nivel: "semipro" }))).toBe(false);
    expect(compatibles(pugil({ nivel: "debutante" }), pugil({ nivel: "amateur" }))).toBe(true);
  });

  it("no empareja categorías distintas ni a alguien consigo mismo", () => {
    const a = pugil({});
    expect(compatibles(a, a)).toBe(false);
    expect(compatibles(a, pugil({ categoria: "medio", pesoKg: 70 }))).toBe(false);
  });
});

describe("proponerCombates", () => {
  it("con lista vacía no propone nada", () => {
    expect(proponerCombates([])).toEqual({ combates: [], sinRival: [] });
  });

  it("cada púgil aparece como mucho en un combate y el impar se queda sin rival", () => {
    const pugiles = [pugil({ pesoKg: 68 }), pugil({ pesoKg: 69 }), pugil({ pesoKg: 70 })];
    const { combates, sinRival } = proponerCombates(pugiles);
    expect(combates).toHaveLength(1);
    expect(sinRival).toHaveLength(1);
    const ids = combates.flatMap((c) => [c.rojo.id, c.azul.id]).concat(sinRival.map((p) => p.id));
    expect(new Set(ids).size).toBe(3);
  });

  it("empareja al más cercano en peso y calcula la diferencia sin errores de redondeo", () => {
    const ligero = pugil({ pesoKg: 68.2 });
    const cercano = pugil({ pesoKg: 68.5 });
    const lejano = pugil({ pesoKg: 70.9 });
    const { combates } = proponerCombates([lejano, ligero, cercano]);
    expect(combates[0]).toMatchObject({ rojo: ligero, azul: cercano, diferenciaKg: 0.3 });
  });

  it("salta a un rival incompatible por nivel y busca el siguiente", () => {
    const debutante = pugil({ pesoKg: 70, nivel: "debutante" });
    const semipro = pugil({ pesoKg: 70.5, nivel: "semipro" });
    const amateur = pugil({ pesoKg: 72, nivel: "amateur" });
    const { combates, sinRival } = proponerCombates([debutante, semipro, amateur]);
    expect(combates).toEqual([{ rojo: debutante, azul: amateur, diferenciaKg: 2 }]);
    expect(sinRival).toEqual([semipro]);
  });

  it("no modifica el array de entrada", () => {
    const entrada = [pugil({ pesoKg: 74 }), pugil({ pesoKg: 68 })];
    const copia = [...entrada];
    proponerCombates(entrada);
    expect(entrada).toEqual(copia);
  });
});
