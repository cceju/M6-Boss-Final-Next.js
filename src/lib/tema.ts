/**
 * Preferencia de tema (claro/oscuro).
 *
 * El script se ejecuta en <head> antes del primer pintado para evitar el
 * "flash" de tema claro (patrón de la guía oficial de Next.js 16
 * "Preventing flash before hydration"). Va en un string porque se inyecta
 * tal cual: no puede importar nada.
 */
export const CLAVE_TEMA = "fcn-tema";

export const SCRIPT_TEMA = `(function(){try{var t=localStorage.getItem("${CLAVE_TEMA}");var o=t?t==="oscuro":matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",o)}catch(e){}})()`;

/** Alterna la clase .dark en <html> y guarda la elección. Devuelve si queda en oscuro. */
export function alternarTema(raiz: HTMLElement = document.documentElement): boolean {
  const oscuro = raiz.classList.toggle("dark");
  try {
    localStorage.setItem(CLAVE_TEMA, oscuro ? "oscuro" : "claro");
  } catch {
    // Navegación privada o almacenamiento bloqueado: el tema cambia igual, solo no persiste.
  }
  return oscuro;
}
