"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { useForm, useWatch, type DefaultValues } from "react-hook-form";
import { ErrorApi, claves, crearInscripcion, type DetalleVeladaApi } from "@/lib/cliente-api";
import { NIVELES, categoriaParaPeso, getCategoria, rangoCategoria } from "@/lib/dominio/categorias";
import {
  nuevaInscripcionSchema,
  type CampoInscripcion,
  type NuevaInscripcion,
  type NuevaInscripcionEntrada,
} from "@/lib/dominio/inscripcion";
import type { InscritoPublico } from "@/lib/dominio/modelos";
import { Campo, claseControl } from "./Campo";
import { useVelada } from "./useVelada";

/** Campos en el orden en que se ven en pantalla: así se decide a cuál va el foco. */
const CAMPOS: readonly CampoInscripcion[] = [
  "nombre",
  "apodo",
  "email",
  "pesoKg",
  "categoria",
  "nivel",
  "combates",
  "aceptaReglamento",
];

// Los números y el nivel empiezan vacíos (RHF admite valores parciales por defecto).
// La categoría empieza en "" para que el select muestre "Elige categoría…": no es
// un valor válido del enum, y por eso Zod lo rechaza si se envía sin elegir.
const VACIO: DefaultValues<NuevaInscripcionEntrada> = {
  nombre: "",
  apodo: "",
  email: "",
  categoria: "" as NuevaInscripcionEntrada["categoria"],
  aceptaReglamento: false,
};

// Para vaciar de verdad los inputs tras inscribirse: reset() con `undefined` deja
// el valor anterior en el DOM (lo vimos al probar en el navegador). Un número NaN
// se pinta como input vacío y un radio con "" queda sin marcar.
const LIMPIO = { ...VACIO, pesoKg: Number.NaN, combates: Number.NaN, nivel: "" as NuevaInscripcionEntrada["nivel"] };

type Props = { slug: string; inicial: DetalleVeladaApi };

export function FormularioInscripcion({ slug, inicial }: Props) {
  const id = useId();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: velada } = useVelada(slug, inicial);
  const [inscrito, setInscrito] = useState<InscritoPublico | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    reset,
    control,
    formState: { errors },
  } = useForm<NuevaInscripcionEntrada, unknown, NuevaInscripcion>({
    resolver: zodResolver(nuevaInscripcionSchema),
    defaultValues: VACIO,
    mode: "onTouched",
    // El foco al primer error lo ponemos nosotros (onInvalid) para seguir el orden visual.
    shouldFocusError: false,
  });

  const pesoKg = useWatch({ control, name: "pesoKg" });
  const sugerida = typeof pesoKg === "number" ? categoriaParaPeso(pesoKg) : undefined;

  const mutacion = useMutation({
    mutationFn: (datos: NuevaInscripcion) => crearInscripcion(slug, datos),
    onSuccess: async (nuevo) => {
      setInscrito(nuevo);
      reset(LIMPIO);
      // 1) TanStack Query: refresca las plazas que pinta el cliente.
      // 2) router.refresh(): vuelve a renderizar los Server Components (el cartel)
      //    sin perder el estado del cliente.
      router.refresh();
      await queryClient.invalidateQueries({ queryKey: claves.velada(slug) });
    },
    onError: (error) => {
      // Errores de negocio del servidor (409/422) en su campo; el foco va al primero.
      if (error instanceof ErrorApi) {
        const campos = CAMPOS.filter((c) => c in error.campos);
        campos.forEach((c, i) => setError(c, { type: "servidor", message: error.campos[c] }, { shouldFocus: i === 0 }));
      }
    },
  });

  const enviar = handleSubmit(
    (datos) => {
      setInscrito(null);
      mutacion.mutate(datos);
    },
    (errores) => {
      const primero = CAMPOS.find((c) => c in errores);
      if (primero) setFocus(primero);
    },
  );

  if (velada.estado === "cerrada" || velada.estado === "celebrada") {
    return (
      <p className="tarjeta p-5 font-semibold">
        {velada.estado === "celebrada" ? "Esta velada ya se ha celebrado." : "El plazo de inscripción ha terminado."}
      </p>
    );
  }

  const errorGeneral =
    mutacion.error && !(mutacion.error instanceof ErrorApi && Object.keys(mutacion.error.campos).length > 0)
      ? mutacion.error.message
      : null;
  const enviando = mutacion.isPending;
  const campo = (nombre: string) => `${id}-${nombre}`;

  return (
    <form onSubmit={enviar} noValidate aria-labelledby={`${id}-titulo`} className="tarjeta flex flex-col gap-5 p-5 md:p-7">
      <div>
        <h2 id={`${id}-titulo`} className="font-display text-3xl uppercase">
          Inscríbete
        </h2>
        <p className="text-sm text-lona-600 dark:text-lona-400">
          Los campos con <span className="text-sangre-600 dark:text-sangre-400">*</span> son obligatorios. Tu email no
          se publica.
        </p>
      </div>

      {inscrito && (
        <p role="status" className="rounded-tarjeta border-2 border-hierba-700 bg-hierba-300 p-4 font-semibold text-hierba-900">
          ¡Dentro! {inscrito.nombre} ya está en el cartel de {getCategoria(inscrito.categoria).nombre}.
        </p>
      )}
      {errorGeneral && (
        <p role="alert" className="rounded-tarjeta border-2 border-sangre-700 bg-sangre-300/30 p-4 font-semibold">
          {errorGeneral}
        </p>
      )}

      <fieldset disabled={enviando} className="grid gap-5 md:grid-cols-2">
        <legend className="sr-only">Datos del púgil</legend>

        <Campo id={campo("nombre")} etiqueta="Nombre y apellidos" obligatorio error={errors.nombre?.message}>
          {(props) => <input {...props} {...register("nombre")} autoComplete="name" className={claseControl} />}
        </Campo>

        <Campo id={campo("apodo")} etiqueta="Apodo de cartel" error={errors.apodo?.message} ayuda="Máximo 20 caracteres.">
          {(props) => <input {...props} {...register("apodo")} className={claseControl} />}
        </Campo>

        <Campo id={campo("email")} etiqueta="Email" obligatorio error={errors.email?.message} className="md:col-span-2">
          {(props) => (
            <input {...props} {...register("email")} type="email" autoComplete="email" inputMode="email" className={claseControl} />
          )}
        </Campo>

        <Campo
          id={campo("pesoKg")}
          etiqueta="Peso (kg)"
          obligatorio
          error={errors.pesoKg?.message}
          ayuda={sugerida ? `Con ese peso te corresponde ${sugerida.nombre} (${rangoCategoria(sugerida)}).` : "Un decimal como mucho."}
        >
          {(props) => (
            <input
              {...props}
              {...register("pesoKg", { valueAsNumber: true, deps: ["categoria"] })}
              type="number"
              step="0.1"
              inputMode="decimal"
              className={claseControl}
            />
          )}
        </Campo>

        <Campo id={campo("categoria")} etiqueta="Categoría" obligatorio error={errors.categoria?.message}>
          {(props) => (
            <select {...props} {...register("categoria", { deps: ["pesoKg"] })} className={claseControl}>
              <option value="" disabled>
                Elige categoría…
              </option>
              {velada.plazas.map((p) => {
                const c = getCategoria(p.categoria);
                return (
                  <option key={c.id} value={c.id} disabled={p.libres === 0}>
                    {c.nombre} ({rangoCategoria(c)}){p.libres === 0 ? " · completa" : ""}
                  </option>
                );
              })}
            </select>
          )}
        </Campo>

        <fieldset
          className="flex flex-col gap-2"
          aria-describedby={errors.nivel ? `${campo("nivel")}-error` : undefined}
          aria-invalid={Boolean(errors.nivel)}
        >
          <legend className="mb-1.5 font-semibold">
            Nivel{" "}
            <span aria-hidden="true" className="text-sangre-600 dark:text-sangre-400">
              *
            </span>
          </legend>
          {NIVELES.map((n) => (
            <label key={n.id} className="flex items-start gap-2">
              <input type="radio" value={n.id} {...register("nivel", { deps: ["combates"] })} className="mt-1 size-4 accent-sangre-600" />
              <span>
                {n.nombre} <span className="text-sm text-lona-600 dark:text-lona-400">· {n.ayuda}</span>
              </span>
            </label>
          ))}
          {errors.nivel && (
            <p id={`${campo("nivel")}-error`} className="text-sm font-semibold text-sangre-700 dark:text-sangre-300">
              <span aria-hidden="true">⚠ </span>
              {errors.nivel.message}
            </p>
          )}
        </fieldset>

        <Campo id={campo("combates")} etiqueta="Combates oficiales" obligatorio error={errors.combates?.message}>
          {(props) => (
            <input
              {...props}
              {...register("combates", { valueAsNumber: true, deps: ["nivel"] })}
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              className={claseControl}
            />
          )}
        </Campo>

        <div className="md:col-span-2">
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              {...register("aceptaReglamento")}
              aria-invalid={Boolean(errors.aceptaReglamento)}
              aria-describedby={errors.aceptaReglamento ? `${campo("acepta")}-error` : undefined}
              className="mt-1 size-5 accent-sangre-600"
            />
            <span>
              Acepto el reglamento de la velada y paso revisión médica el día del pesaje.
              <span aria-hidden="true" className="text-sangre-600 dark:text-sangre-400">
                {" "}
                *
              </span>
            </span>
          </label>
          {errors.aceptaReglamento && (
            <p id={`${campo("acepta")}-error`} className="mt-1 text-sm font-semibold text-sangre-700 dark:text-sangre-300">
              <span aria-hidden="true">⚠ </span>
              {errors.aceptaReglamento.message}
            </p>
          )}
        </div>
      </fieldset>

      <button
        type="submit"
        disabled={enviando}
        className="self-start rounded-tarjeta border-2 border-lona-950 bg-sangre-600 px-6 py-3 font-display text-xl uppercase tracking-wide text-white shadow-golpe transition hover:-translate-y-0.5 active:translate-x-1 active:translate-y-1 active:shadow-none disabled:cursor-wait disabled:opacity-70 dark:border-lona-100"
      >
        {enviando ? "Inscribiendo…" : "Inscribirme"}
      </button>
    </form>
  );
}
