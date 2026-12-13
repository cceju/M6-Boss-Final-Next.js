import "server-only";
import type { Inscripcion, Velada } from "@/lib/dominio/modelos";
import { INSCRIPCIONES_INICIALES, VELADAS } from "./semilla";

/**
 * "Base de datos" en memoria del proceso de Node.
 *
 * Limitación consciente (ver README): en local funciona como una BD, pero en
 * Vercel cada instancia serverless tiene su propia memoria y se recicla, así
 * que las inscripciones nuevas pueden no verse desde otra instancia o perderse
 * al rato. Para producción real habría que cambiar SOLO este módulo por una BD
 * (Postgres, Redis…); el resto de la app no sabe dónde se guardan los datos.
 *
 * Se cuelga de globalThis para que la recarga en caliente de `next dev` no
 * reinicie los datos cada vez que se guarda un fichero.
 */
type Almacen = { inscripciones: Inscripcion[]; secuencia: number };

const g = globalThis as typeof globalThis & { __almacenFcn?: Almacen };

function almacen(): Almacen {
  g.__almacenFcn ??= {
    inscripciones: structuredClone([...INSCRIPCIONES_INICIALES]),
    secuencia: 1000,
  };
  return g.__almacenFcn;
}

export function listarVeladas(): readonly Velada[] {
  return VELADAS;
}

export function buscarVelada(slug: string): Velada | undefined {
  return VELADAS.find((v) => v.slug === slug);
}

export function inscripcionesDe(slug: string): Inscripcion[] {
  return almacen().inscripciones.filter((i) => i.veladaSlug === slug);
}

export function guardarInscripcion(datos: Omit<Inscripcion, "id">): Inscripcion {
  const a = almacen();
  a.secuencia += 1;
  const inscripcion: Inscripcion = { id: `ins-${a.secuencia}`, ...datos };
  a.inscripciones.push(inscripcion);
  return inscripcion;
}

/** Solo para tests: vuelve a los datos de ejemplo. */
export function reiniciarAlmacen(): void {
  delete g.__almacenFcn;
}
