import { TEXTO_ESTADO, type EstadoVelada } from "@/lib/dominio/plazas";

const ESTILOS: Record<EstadoVelada, string> = {
  abierta: "border-hierba-700 bg-hierba-300 text-hierba-900",
  completa: "border-campana-800 bg-campana-300 text-lona-950",
  cerrada: "border-lona-700 bg-lona-200 text-lona-900",
  celebrada: "border-lona-700 bg-lona-200 text-lona-900",
};

export function InsigniaEstado({ estado }: { estado: EstadoVelada }) {
  return (
    <span className={`etiqueta inline-flex items-center gap-2 rounded-full border-2 px-3 py-1 font-semibold ${ESTILOS[estado]}`}>
      {estado === "abierta" && <span aria-hidden="true" className="size-2 animate-latido rounded-full bg-hierba-700" />}
      {TEXTO_ESTADO[estado]}
    </span>
  );
}
