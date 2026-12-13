/**
 * Formateo de fechas con zona y locale FIJOS (es-ES, Europe/Madrid).
 * Las veladas son en España: la hora que importa es la del recinto, no la del
 * servidor (Vercel corre en UTC) ni la del navegador. Y al fijarlas, el HTML
 * del servidor y el del cliente coinciden y no hay errores de hidratación.
 */
const ZONA = "Europe/Madrid";

const fechaLarga = new Intl.DateTimeFormat("es-ES", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: ZONA,
});

const hora = new Intl.DateTimeFormat("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: ZONA });

const fechaCorta = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", timeZone: ZONA });

export function formatearFecha(iso: string): string {
  return fechaLarga.format(new Date(iso));
}

export function formatearHora(iso: string): string {
  return hora.format(new Date(iso));
}

export function formatearFechaCorta(iso: string): string {
  return fechaCorta.format(new Date(iso));
}

export function formatearPeso(kg: number): string {
  return `${kg.toLocaleString("es-ES", { maximumFractionDigits: 1 })} kg`;
}
