import { describe, expect, it } from "vitest";
import { erroresPorCampo, nuevaInscripcionSchema } from "./inscripcion";

const valida = {
  nombre: "Ana López Gil",
  apodo: "",
  email: "ana@example.com",
  categoria: "ligero",
  pesoKg: 63.5,
  nivel: "debutante",
  combates: 0,
  aceptaReglamento: true,
};

function errores(datos: unknown) {
  const r = nuevaInscripcionSchema.safeParse(datos);
  return r.success ? {} : erroresPorCampo(r.error);
}

describe("nuevaInscripcionSchema", () => {
  it("acepta una inscripción válida y normaliza el email y los espacios", () => {
    const r = nuevaInscripcionSchema.parse({ ...valida, nombre: "  Ana López Gil ", email: "  ANA@Example.COM " });
    expect(r.nombre).toBe("Ana López Gil");
    expect(r.email).toBe("ana@example.com");
  });

  it("pone apodo vacío por defecto si no se envía", () => {
    const sinApodo: Partial<typeof valida> = { ...valida };
    delete sinApodo.apodo;
    expect(nuevaInscripcionSchema.parse(sinApodo).apodo).toBe("");
  });

  it("exige nombre y al menos un apellido", () => {
    expect(errores({ ...valida, nombre: "Ana" }).nombre).toBe("Escribe nombre y al menos un apellido");
  });

  it("un nombre solo de espacios cuenta como vacío", () => {
    expect(errores({ ...valida, nombre: "   " }).nombre).toBe("Dinos cómo te llamas");
  });

  it("rechaza un peso que no entra en la categoría elegida, con mensaje que lo explica", () => {
    expect(errores({ ...valida, pesoKg: 70 }).pesoKg).toBe("Con 70 kg no entras en Ligero (60–67 kg)");
  });

  it("avisa del peso fuera de categoría aunque el resto del formulario siga vacío", () => {
    // Regresión: sin `when`, Zod no evaluaba esta regla hasta que todo era válido.
    expect(errores({ categoria: "ligero", pesoKg: 70 }).pesoKg).toBe("Con 70 kg no entras en Ligero (60–67 kg)");
    expect(errores({ nivel: "debutante", combates: 3 }).combates).toBe("Un debutante no puede tener combates oficiales");
  });

  it("no inventa un error cruzado si uno de los dos campos aún no es válido", () => {
    expect(errores({ categoria: "ligero" }).pesoKg).toBe("Indica tu peso en kg");
  });

  it("admite un decimal y rechaza dos", () => {
    expect(errores({ ...valida, pesoKg: 66.9 }).pesoKg).toBeUndefined();
    expect(errores({ ...valida, pesoKg: 63.25 }).pesoKg).toBe("Usa como mucho un decimal (ej. 71.4)");
  });

  it("trata NaN (input numérico vacío) como peso sin indicar", () => {
    expect(errores({ ...valida, pesoKg: Number.NaN }).pesoKg).toBe("Indica tu peso en kg");
  });

  it("rechaza combates no enteros o negativos", () => {
    expect(errores({ ...valida, combates: 1.5 }).combates).toBeDefined();
    expect(errores({ ...valida, nivel: "amateur", combates: -1 }).combates).toBe("No puede ser negativo");
  });

  it("cruza nivel y combates", () => {
    expect(errores({ ...valida, nivel: "semipro", combates: 4 }).combates).toBe(
      "Para semiprofesional necesitas 5 combates o más",
    );
  });

  it("obliga a aceptar el reglamento", () => {
    expect(errores({ ...valida, aceptaReglamento: false }).aceptaReglamento).toBe("Tienes que aceptar el reglamento");
  });

  it("rechaza categorías inventadas y tipos incorrectos de un cliente que no es el formulario", () => {
    const e = errores({ ...valida, categoria: "superpesado", pesoKg: "63.5" });
    expect(e.categoria).toBe("Elige una categoría");
    expect(e.pesoKg).toBe("Indica tu peso en kg");
  });
});
