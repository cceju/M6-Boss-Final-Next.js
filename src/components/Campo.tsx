import type { ReactNode } from "react";

export type PropsControl = {
  id: string;
  "aria-invalid": boolean;
  "aria-describedby"?: string;
  "aria-required"?: boolean;
};

type PropsCampo = {
  id: string;
  etiqueta: ReactNode;
  error?: string;
  ayuda?: ReactNode;
  obligatorio?: boolean;
  className?: string;
  children: (control: PropsControl) => ReactNode;
};

/** Clases compartidas por inputs y selects (el error se marca con aria-invalid, no con estado propio). */
export const claseControl =
  "w-full rounded-tarjeta border-2 border-lona-950 bg-white px-3 py-2.5 text-base shadow-[3px_3px_0_0] shadow-lona-950/15 outline-none transition " +
  "focus-visible:border-sangre-600 aria-[invalid=true]:border-sangre-600 aria-[invalid=true]:bg-sangre-300/10 " +
  "dark:border-lona-600 dark:bg-lona-950 dark:focus-visible:border-campana-300 dark:aria-[invalid=true]:border-sangre-400";

/**
 * Etiqueta + control + ayuda + error con la accesibilidad resuelta:
 * aria-invalid, aria-describedby hacia la ayuda y el error, y el error lleva
 * icono y texto (no depende solo del color). Mismo patrón que en M4.
 */
export function Campo({ id, etiqueta, error, ayuda, obligatorio, className = "", children }: PropsCampo) {
  const idAyuda = ayuda ? `${id}-ayuda` : undefined;
  const idError = error ? `${id}-error` : undefined;
  const describedBy = [idAyuda, idError].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="font-semibold">
        {etiqueta}
        {obligatorio ? (
          <span aria-hidden="true" className="text-sangre-600 dark:text-sangre-400">
            {" "}
            *
          </span>
        ) : (
          <span className="font-normal text-lona-600 dark:text-lona-400"> (opcional)</span>
        )}
      </label>
      {children({ id, "aria-invalid": Boolean(error), "aria-describedby": describedBy, "aria-required": obligatorio || undefined })}
      {ayuda && (
        <p id={idAyuda} className="text-sm text-lona-600 dark:text-lona-400">
          {ayuda}
        </p>
      )}
      {error && (
        <p id={idError} className="text-sm font-semibold text-sangre-700 dark:text-sangre-300">
          <span aria-hidden="true">⚠ </span>
          {error}
        </p>
      )}
    </div>
  );
}
