import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as getVelada } from "@/app/api/veladas/[slug]/route";
import { POST as postInscripcion } from "@/app/api/veladas/[slug]/inscripciones/route";
import { detalleVeladaSchema, type DetalleVeladaApi } from "@/lib/cliente-api";
import { reiniciarAlmacen } from "@/server/almacen";
import { detalleVelada } from "@/server/consultas";
import { FormularioInscripcion } from "./FormularioInscripcion";

/**
 * Tests de comportamiento del formulario: se usa como lo usaría una persona
 * (etiquetas, roles, teclado) y se comprueba lo que ve.
 *
 * `fetch` no va a un mock con respuestas inventadas: se redirige a los Route
 * Handlers REALES de la app. Así, si el API y el formulario dejan de entenderse,
 * estos tests fallan.
 */

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("next/server", async (original) => ({
  ...(await original<typeof import("next/server")>()),
  connection: async () => {},
}));

const MADRID = "noche-de-campana-madrid";
const AHORA = new Date("2027-01-15T12:00:00+01:00");

/** Enruta las llamadas del cliente a los handlers de verdad. */
const fetchAlApi = vi.fn(async (url: string, init?: RequestInit) => {
  const [, , , slug, recurso] = url.split("/"); // /api/veladas/:slug[/inscripciones]
  const request = new Request(`http://localhost${url}`, init);
  const ctx = { params: Promise.resolve({ slug: decodeURIComponent(slug) }) };
  return recurso === "inscripciones" ? postInscripcion(request, ctx) : getVelada(request, ctx);
});

function inicial(slug = MADRID, ahora = AHORA): DetalleVeladaApi {
  return detalleVeladaSchema.parse(detalleVelada(slug, ahora));
}

function renderizar(datos = inicial()) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const user = userEvent.setup();
  render(
    <QueryClientProvider client={queryClient}>
      <FormularioInscripcion slug={datos.slug} inicial={datos} />
    </QueryClientProvider>,
  );
  return { user };
}

async function rellenarValido(user: ReturnType<typeof userEvent.setup>, email = "ana@example.com") {
  await user.type(screen.getByRole("textbox", { name: /Nombre y apellidos/ }), "Ana López Gil");
  await user.type(screen.getByRole("textbox", { name: /Email/ }), email);
  await user.type(screen.getByRole("spinbutton", { name: /Peso/ }), "63.5");
  await user.selectOptions(screen.getByRole("combobox", { name: /Categoría/ }), "ligero");
  await user.click(screen.getByRole("radio", { name: /Debutante/ }));
  await user.type(screen.getByRole("spinbutton", { name: /Combates oficiales/ }), "0");
  await user.click(screen.getByRole("checkbox", { name: /Acepto el reglamento/ }));
}

beforeEach(() => {
  reiniciarAlmacen();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(AHORA);
  vi.stubGlobal("fetch", fetchAlApi);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  fetchAlApi.mockClear();
  refresh.mockClear();
});

describe("FormularioInscripcion", () => {
  it("al enviar vacío muestra los errores, pone el foco en el primero y no llama al API", async () => {
    const { user } = renderizar();
    await user.click(screen.getByRole("button", { name: "Inscribirme" }));

    const nombre = screen.getByRole("textbox", { name: /Nombre y apellidos/ });
    expect(nombre).toHaveFocus();
    expect(nombre).toHaveAttribute("aria-invalid", "true");
    expect(nombre).toHaveAccessibleDescription(/Dinos cómo te llamas/);
    expect(screen.getByText("Tienes que aceptar el reglamento")).toBeInTheDocument();
    expect(fetchAlApi).not.toHaveBeenCalledWith(expect.stringContaining("/inscripciones"), expect.anything());
  });

  it("explica que el peso no entra en la categoría y sugiere la buena", async () => {
    const { user } = renderizar();
    const peso = screen.getByRole("spinbutton", { name: /Peso/ });
    await user.type(peso, "70");
    expect(peso).toHaveAccessibleDescription(/te corresponde Wélter \(67–75 kg\)/);

    await user.selectOptions(screen.getByRole("combobox", { name: /Categoría/ }), "ligero");
    await user.tab();
    expect(await screen.findByText("Con 70 kg no entras en Ligero (60–67 kg)")).toBeInTheDocument();
  });

  it("inscribe, avisa del éxito, vacía el formulario y refresca los Server Components", async () => {
    const { user } = renderizar();
    await rellenarValido(user, "  ANA@Example.com ");
    await user.click(screen.getByRole("button", { name: "Inscribirme" }));

    expect(await screen.findByRole("status")).toHaveTextContent("¡Dentro! Ana López Gil ya está en el cartel de Ligero.");
    expect(screen.getByRole("textbox", { name: /Nombre y apellidos/ })).toHaveValue("");
    expect(screen.getByRole("spinbutton", { name: /Peso/ })).not.toHaveValue();
    expect(screen.getByRole("checkbox", { name: /Acepto el reglamento/ })).not.toBeChecked();
    expect(refresh).toHaveBeenCalledTimes(1);

    // Lo que viajó al API ya va normalizado por el esquema Zod.
    const [, init] = fetchAlApi.mock.calls.find(([, i]) => i?.method === "POST") ?? [];
    expect(JSON.parse(String(init?.body))).toMatchObject({ email: "ana@example.com", pesoKg: 63.5, combates: 0 });
  });

  it("si el servidor dice que el email ya existe (409), lo muestra en el campo email y lleva el foco allí", async () => {
    const { user } = renderizar();
    await rellenarValido(user, "lucia.ferrer@example.com"); // ya inscrita en los datos de ejemplo
    await user.click(screen.getByRole("button", { name: "Inscribirme" }));

    const email = screen.getByRole("textbox", { name: /Email/ });
    await waitFor(() => expect(email).toHaveAccessibleDescription(/Ya hay una inscripción con ese email/));
    expect(email).toHaveFocus();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("si no hay red, lo dice y conserva lo escrito", async () => {
    fetchAlApi.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const { user } = renderizar();
    await rellenarValido(user);
    await user.click(screen.getByRole("button", { name: "Inscribirme" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/No hay conexión con el servidor/);
    expect(screen.getByRole("textbox", { name: /Nombre y apellidos/ })).toHaveValue("Ana López Gil");
  });

  it("si el servidor responde algo que no encaja con el contrato, no lo da por bueno", async () => {
    fetchAlApi.mockResolvedValueOnce(Response.json({ data: { id: 1, nombre: null } }, { status: 201 }));
    const { user } = renderizar();
    await rellenarValido(user);
    await user.click(screen.getByRole("button", { name: "Inscribirme" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/formato que no entendemos/);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("deshabilita las categorías completas", () => {
    renderizar(inicial("esquina-roja-sevilla"));
    const select = screen.getByRole("combobox", { name: /Categoría/ });
    expect(within(select).getByRole("option", { name: /Pluma.*completa/ })).toBeDisabled();
    expect(within(select).getByRole("option", { name: /Ligero/ })).toBeEnabled();
  });

  it("en una velada cerrada no muestra el formulario", () => {
    renderizar(inicial(MADRID, new Date("2027-02-10T12:00:00+01:00")));
    expect(screen.queryByRole("button", { name: "Inscribirme" })).not.toBeInTheDocument();
    expect(screen.getByText("El plazo de inscripción ha terminado.")).toBeInTheDocument();
  });
});
