import Link from "next/link";

export default function NoEncontrado() {
  return (
    <section className="envoltorio flex flex-col items-start gap-4 py-20">
      <p className="etiqueta text-sangre-700 dark:text-sangre-300">Error 404</p>
      <h1 className="font-display text-cartel uppercase">Fuera del ring</h1>
      <p className="max-w-texto">Esta página no existe.</p>
      <Link href="/" className="font-semibold underline underline-offset-4">
        Volver a la cartelera
      </Link>
    </section>
  );
}
