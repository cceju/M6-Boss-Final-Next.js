// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reiniciarAlmacen } from "@/server/almacen";
import { GET, POST } from "./route";

/**
 * Tests de integración del Route Handler: se llama a las funciones GET/POST
 * con un Request real y se comprueba la respuesta HTTP (estado + cuerpo),
 * igual que la vería un cliente. Sin servidor y sin mocks del almacén.
 */

// connection() solo tiene sentido dentro de una petición real de Next (le dice
// que no prerenderice). Fuera de Next lanza un error, así que lo neutralizamos.
// Es lo ÚNICO que se simula: el almacén y la lógica son los de verdad.
vi.mock("next/server", async (original) => ({
  ...(await original<typeof import("next/server")>()),
  connection: async () => {},
}));

const MADRID = "noche-de-campana-madrid";

const contexto = (slug: string) => ({ params: Promise.resolve({ slug }) });

function post(slug: string, cuerpo: unknown) {
  const body = typeof cuerpo === "string" ? cuerpo : JSON.stringify(cuerpo);
  return POST(
    new Request(`http://localhost/api/veladas/${slug}/inscripciones`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    }),
    contexto(slug),
  );
}

const valida = {
  nombre: "Ana López Gil",
  email: "ana@example.com",
  categoria: "ligero",
  pesoKg: 63.5,
  nivel: "debutante",
  combates: 0,
  aceptaReglamento: true,
};

beforeEach(() => {
  reiniciarAlmacen();
  // Fecha fija: dentro del plazo de Madrid y Sevilla, después de Valencia.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2027-01-15T12:00:00+01:00"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("POST /api/veladas/:slug/inscripciones", () => {
  it("crea la inscripción (201) y la devuelve sin email", async () => {
    const res = await post(MADRID, valida);
    expect(res.status).toBe(201);
    const { data } = await res.json();
    expect(data).toMatchObject({ nombre: "Ana López Gil", categoria: "ligero", pesoKg: 63.5 });
    expect(data).not.toHaveProperty("email");
  });

  it("la nueva inscripción aparece después en el GET y ocupa plaza", async () => {
    await post(MADRID, valida);
    const res = await GET(new Request("http://localhost"), contexto(MADRID));
    const { data } = await res.json();
    expect(data.map((i: { nombre: string }) => i.nombre)).toContain("Ana López Gil");
  });

  it("400 si el cuerpo no es JSON", async () => {
    const res = await post(MADRID, "{esto no es json");
    expect(res.status).toBe(400);
    expect((await res.json()).error.codigo).toBe("JSON_NO_VALIDO");
  });

  it("422 con el error en su campo si los datos no pasan el esquema (el servidor no se fía del cliente)", async () => {
    const res = await post(MADRID, { ...valida, pesoKg: 90 });
    expect(res.status).toBe(422);
    const { error } = await res.json();
    expect(error.campos.pesoKg).toBe("Con 90 kg no entras en Ligero (60–67 kg)");
  });

  it("422 si la categoría existe pero no se disputa en esa velada", async () => {
    const res = await post(MADRID, { ...valida, categoria: "pesado", pesoKg: 95 });
    expect(res.status).toBe(422);
    expect((await res.json()).error.campos.categoria).toBe("Pesado no se disputa en esta velada");
  });

  it("409 si el email ya está inscrito, aunque cambien mayúsculas y espacios", async () => {
    // lucia.ferrer@example.com ya está en los datos de ejemplo de Madrid
    const res = await post(MADRID, { ...valida, email: "  Lucia.Ferrer@EXAMPLE.com " });
    expect(res.status).toBe(409);
    expect((await res.json()).error.codigo).toBe("EMAIL_DUPLICADO");
  });

  it("el mismo email sí puede inscribirse en otra velada distinta", async () => {
    const res = await post("esquina-roja-sevilla", { ...valida, email: "lucia.ferrer@example.com" });
    expect(res.status).toBe(201);
  });

  it("409 cuando la categoría está completa, y la siguiente persona tampoco entra", async () => {
    // Pluma en Sevilla ya está 2/2 en los datos de ejemplo.
    const pluma = { ...valida, categoria: "pluma", pesoKg: 57, nivel: "amateur", combates: 1 };
    const res = await post("esquina-roja-sevilla", pluma);
    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatchObject({ codigo: "CATEGORIA_COMPLETA", campos: { categoria: "No quedan plazas en Pluma" } });
  });

  it("llena la última plaza y rechaza la siguiente", async () => {
    // Wélter en Madrid: 3 de 4 ocupadas.
    const welter = { ...valida, categoria: "welter", pesoKg: 70 };
    expect((await post(MADRID, { ...welter, email: "uno@example.com" })).status).toBe(201);
    expect((await post(MADRID, { ...welter, email: "dos@example.com" })).status).toBe(409);
  });

  it("409 si el plazo ya terminó", async () => {
    vi.setSystemTime(new Date("2027-02-07T00:00:01+01:00"));
    const res = await post(MADRID, valida);
    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatchObject({ codigo: "INSCRIPCION_CERRADA", mensaje: "El plazo de inscripción ha terminado" });
  });

  it("409 en una velada ya celebrada, antes incluso de mirar los datos", async () => {
    const res = await post("velada-de-invierno-valencia", {});
    expect(res.status).toBe(409);
    expect((await res.json()).error.mensaje).toBe("Esta velada ya se ha celebrado");
  });

  it("404 si la velada no existe", async () => {
    const res = await post("velada-fantasma", valida);
    expect(res.status).toBe(404);
  });
});

describe("GET /api/veladas/:slug/inscripciones", () => {
  it("nunca expone emails", async () => {
    const res = await GET(new Request("http://localhost"), contexto(MADRID));
    const texto = await res.text();
    expect(res.status).toBe(200);
    expect(texto).not.toContain("@");
  });

  it("404 si la velada no existe", async () => {
    const res = await GET(new Request("http://localhost"), contexto("nope"));
    expect(res.status).toBe(404);
  });
});
