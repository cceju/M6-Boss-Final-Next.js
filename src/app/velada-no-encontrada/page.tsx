import Link from "next/link";

export const metadata = { title: "Velada no encontrada", robots: { index: false } };

export default function VeladaNoEncontrada() {
  return (
    <section className="envoltorio flex flex-col items-start gap-4 py-20">
      <p className="etiqueta text-sangre-700 dark:text-sangre-300">Error 404</p>
      <h1 className="font-display text-cartel uppercase">Esa velada no está en cartel</h1>
      <p className="max-w-texto">Puede que el enlace esté mal escrito o que la velada se haya cancelado.</p>
      <Link href="/" className="font-semibold underline underline-offset-4">
        Ver todas las veladas
      </Link>
    </section>
  );
}
