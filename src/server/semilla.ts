import type { Inscripcion, Velada } from "@/lib/dominio/modelos";

/**
 * Datos de ejemplo. Veladas, recintos y púgiles son inventados.
 * Las fechas son de 2026–2027 para que haya veladas abiertas, una completa
 * en alguna categoría y una ya celebrada.
 */
export const VELADAS: readonly Velada[] = [
  {
    slug: "noche-de-campana-madrid",
    nombre: "Noche de Campana",
    lema: "Siete asaltos de cartel y ni un paso atrás.",
    ciudad: "Madrid",
    recinto: "Pabellón Las Lonas",
    modalidad: "full-contact",
    fecha: "2027-02-20T19:00:00+01:00",
    cierreInscripciones: "2027-02-06T23:59:59+01:00",
    categorias: ["pluma", "ligero", "welter", "medio"],
    plazasPorCategoria: 4,
  },
  {
    slug: "esquina-roja-sevilla",
    nombre: "Esquina Roja",
    lema: "La velada de primavera del sur.",
    ciudad: "Sevilla",
    recinto: "Nave 7 del Puerto",
    modalidad: "k1",
    fecha: "2027-03-27T20:00:00+01:00",
    cierreInscripciones: "2027-03-13T23:59:59+01:00",
    categorias: ["mosca", "pluma", "ligero", "welter", "medio", "pesado"],
    plazasPorCategoria: 2,
  },
  {
    slug: "velada-de-invierno-valencia",
    nombre: "Velada de Invierno",
    lema: "Cerramos el año sobre la lona.",
    ciudad: "Valencia",
    recinto: "Club Marítimo de Combate",
    modalidad: "low-kick",
    fecha: "2026-11-28T19:30:00+01:00",
    cierreInscripciones: "2026-11-14T23:59:59+01:00",
    categorias: ["ligero", "welter", "medio"],
    plazasPorCategoria: 4,
  },
];

const base = { apodo: "" } as const;

export const INSCRIPCIONES_INICIALES: readonly Inscripcion[] = [
  // Noche de Campana (Madrid)
  { ...base, id: "ins-001", veladaSlug: "noche-de-campana-madrid", nombre: "Lucía Ferrer Gil", apodo: "La Tormenta", email: "lucia.ferrer@example.com", categoria: "pluma", pesoKg: 57.5, nivel: "amateur", combates: 3, creadaEn: "2026-11-30T10:12:00+01:00" },
  { ...base, id: "ins-002", veladaSlug: "noche-de-campana-madrid", nombre: "Marta Ruiz Peña", email: "marta.ruiz@example.com", categoria: "pluma", pesoKg: 59.2, nivel: "amateur", combates: 2, creadaEn: "2026-12-01T18:40:00+01:00" },
  { ...base, id: "ins-003", veladaSlug: "noche-de-campana-madrid", nombre: "Iker Salas Mendi", apodo: "Martillo", email: "iker.salas@example.com", categoria: "welter", pesoKg: 72.3, nivel: "semipro", combates: 9, creadaEn: "2026-12-02T09:05:00+01:00" },
  { ...base, id: "ins-004", veladaSlug: "noche-de-campana-madrid", nombre: "Dani Okafor Ruiz", email: "dani.okafor@example.com", categoria: "welter", pesoKg: 69.3, nivel: "amateur", combates: 4, creadaEn: "2026-12-03T21:30:00+01:00" },
  { ...base, id: "ins-005", veladaSlug: "noche-de-campana-madrid", nombre: "Saúl Vega Torres", email: "saul.vega@example.com", categoria: "welter", pesoKg: 68, nivel: "debutante", combates: 0, creadaEn: "2026-12-05T12:00:00+01:00" },
  { ...base, id: "ins-006", veladaSlug: "noche-de-campana-madrid", nombre: "Hugo Martín Lara", email: "hugo.martin@example.com", categoria: "medio", pesoKg: 80.4, nivel: "amateur", combates: 1, creadaEn: "2026-12-07T16:20:00+01:00" },
  // Esquina Roja (Sevilla): pluma ya completa (2 de 2)
  { ...base, id: "ins-101", veladaSlug: "esquina-roja-sevilla", nombre: "Rocío Navarro Díaz", apodo: "Rayo", email: "rocio.navarro@example.com", categoria: "pluma", pesoKg: 58.8, nivel: "semipro", combates: 6, creadaEn: "2026-12-04T11:00:00+01:00" },
  { ...base, id: "ins-102", veladaSlug: "esquina-roja-sevilla", nombre: "Elena Campos Sanz", email: "elena.campos@example.com", categoria: "pluma", pesoKg: 56.1, nivel: "amateur", combates: 3, creadaEn: "2026-12-06T13:45:00+01:00" },
  { ...base, id: "ins-103", veladaSlug: "esquina-roja-sevilla", nombre: "Álvaro Prieto Gómez", email: "alvaro.prieto@example.com", categoria: "pesado", pesoKg: 98, nivel: "debutante", combates: 0, creadaEn: "2026-12-08T19:10:00+01:00" },
  // Velada de Invierno (Valencia): ya celebrada
  { ...base, id: "ins-201", veladaSlug: "velada-de-invierno-valencia", nombre: "Pau Llorens Ferri", email: "pau.llorens@example.com", categoria: "ligero", pesoKg: 64, nivel: "amateur", combates: 2, creadaEn: "2026-10-20T10:00:00+02:00" },
  { ...base, id: "ins-202", veladaSlug: "velada-de-invierno-valencia", nombre: "Joan Martí Soler", email: "joan.marti@example.com", categoria: "ligero", pesoKg: 65.5, nivel: "amateur", combates: 3, creadaEn: "2026-10-22T10:00:00+02:00" },
];
