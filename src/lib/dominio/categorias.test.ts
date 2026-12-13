import { describe, expect, it } from "vitest";
import { categoriaParaPeso, nivelCoherente, pesoEnCategoria } from "./categorias";

describe("pesoEnCategoria: rangos (min, max]", () => {
  it.each([
    [60, "pluma", true], // el máximo entra ("hasta 60 kg")
    [60.1, "pluma", false],
    [54, "pluma", false], // el mínimo es de la categoría anterior
    [54.1, "pluma", true],
    [130, "pesado", true],
    [130.1, "pesado", false],
  ] as const)("%s kg en %s → %s", (peso, categoria, esperado) => {
    expect(pesoEnCategoria(peso, categoria)).toBe(esperado);
  });

  it("no se deja engañar por la coma flotante (0.1 + 0.2 + 59.7 = 60.00000000000001)", () => {
    expect(pesoEnCategoria(0.1 + 0.2 + 59.7, "pluma")).toBe(true);
  });

  it("rechaza valores no numéricos", () => {
    expect(pesoEnCategoria(Number.NaN, "ligero")).toBe(false);
    expect(pesoEnCategoria(Number.POSITIVE_INFINITY, "pesado")).toBe(false);
  });
});

describe("categoriaParaPeso", () => {
  it("sugiere la categoría correcta justo en los límites", () => {
    expect(categoriaParaPeso(67)?.id).toBe("ligero");
    expect(categoriaParaPeso(67.1)?.id).toBe("welter");
  });

  it("devuelve undefined fuera de la tabla", () => {
    expect(categoriaParaPeso(45)).toBeUndefined();
    expect(categoriaParaPeso(131)).toBeUndefined();
  });
});

describe("nivelCoherente", () => {
  it.each([
    ["debutante", 0, true],
    ["debutante", 1, false],
    ["amateur", 0, false],
    ["amateur", 1, true],
    ["semipro", 4, false],
    ["semipro", 5, true],
  ] as const)("%s con %i combates → %s", (nivel, combates, esperado) => {
    expect(nivelCoherente(nivel, combates)).toBe(esperado);
  });
});
