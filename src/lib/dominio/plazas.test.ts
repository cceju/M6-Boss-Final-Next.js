import { describe, expect, it } from "vitest";
import { estadoVelada, plazasPorCategoria, totalLibres } from "./plazas";

const velada = {
  fecha: "2027-02-20T19:00:00+01:00",
  cierreInscripciones: "2027-02-06T23:59:59+01:00",
  categorias: ["pluma", "ligero"] as ("pluma" | "ligero")[],
  plazasPorCategoria: 2,
};

const antes = new Date("2027-01-10T12:00:00Z");

describe("plazasPorCategoria", () => {
  it("cuenta solo las categorías ofertadas", () => {
    const plazas = plazasPorCategoria(velada, [{ categoria: "pluma" }, { categoria: "pesado" }]);
    expect(plazas).toEqual([
      { categoria: "pluma", total: 2, ocupadas: 1, libres: 1 },
      { categoria: "ligero", total: 2, ocupadas: 0, libres: 2 },
    ]);
  });

  it("nunca devuelve plazas libres negativas aunque haya sobreinscripción", () => {
    const plazas = plazasPorCategoria(velada, Array.from({ length: 3 }, () => ({ categoria: "pluma" as const })));
    expect(plazas[0].libres).toBe(0);
    expect(totalLibres(plazas)).toBe(2);
  });
});

describe("estadoVelada", () => {
  it("abierta si hay plazas y no ha pasado el plazo", () => {
    expect(estadoVelada(velada, [], antes)).toBe("abierta");
  });

  it("el instante exacto del cierre aún está abierto; 1 ms después, cerrada", () => {
    const cierre = Date.parse(velada.cierreInscripciones);
    expect(estadoVelada(velada, [], new Date(cierre))).toBe("abierta");
    expect(estadoVelada(velada, [], new Date(cierre + 1))).toBe("cerrada");
  });

  it("compara instantes, no textos: el cierre a las 23:59:59 de Madrid son las 22:59:59 UTC", () => {
    expect(estadoVelada(velada, [], new Date("2027-02-06T22:59:59Z"))).toBe("abierta");
    expect(estadoVelada(velada, [], new Date("2027-02-06T23:00:00Z"))).toBe("cerrada");
  });

  it("completa solo cuando TODAS las categorías están llenas", () => {
    const pluma = [{ categoria: "pluma" as const }, { categoria: "pluma" as const }];
    expect(estadoVelada(velada, pluma, antes)).toBe("abierta");
    const llenas = [...pluma, { categoria: "ligero" as const }, { categoria: "ligero" as const }];
    expect(estadoVelada(velada, llenas, antes)).toBe("completa");
  });

  it("celebrada tiene prioridad sobre completa y cerrada", () => {
    expect(estadoVelada(velada, [], new Date("2027-02-20T18:00:00Z"))).toBe("celebrada");
  });
});
