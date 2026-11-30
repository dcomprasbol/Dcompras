import Link from "next/link";
import Aparecer from "./Aparecer";

export default function Cierre() {
  return (
    <section className="bg-white px-5 pb-20 md:pb-28">
      <Aparecer>
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-ink px-6 py-16 text-center text-white md:py-24">
          <div
            className="pointer-events-none absolute -bottom-40 left-1/2 h-80 w-[640px] -translate-x-1/2 rounded-full bg-jade-500/25 blur-[100px]"
            aria-hidden="true"
          />
          <h2 className="relative mx-auto max-w-3xl text-balance text-4xl font-semibold leading-[1.05] tracking-[-0.03em] md:text-6xl">
            Tu próxima venta puede llegar mientras grabas el siguiente video.
          </h2>
          <Link
            href="/crear-tienda"
            className="relative mt-10 inline-flex min-h-12 items-center justify-center rounded-full bg-white px-8 text-base font-semibold text-ink transition hover:bg-jade-50 active:scale-[0.98]"
          >
            Crear mi tienda gratis
          </Link>
          <p className="relative mt-4 text-sm text-white/50">Gratis, sin mensualidad y sin tarjeta.</p>
        </div>
      </Aparecer>
    </section>
  );
}
