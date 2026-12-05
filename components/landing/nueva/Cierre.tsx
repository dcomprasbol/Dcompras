import Link from "next/link";
import Aparecer from "./Aparecer";
import { botonPrincipal, tarjetaElevada } from "./estilo";

export default function Cierre() {
  return (
    <section className="bg-noche px-5 pb-20 md:px-8 md:pb-28">
      <Aparecer>
        <div className={`relative mx-auto max-w-[1280px] overflow-hidden px-6 py-16 text-center md:py-28 ${tarjetaElevada}`}>
          <div
            className="pointer-events-none absolute -bottom-48 left-1/2 h-96 w-[720px] -translate-x-1/2 rounded-full bg-jade-500/15 blur-[120px]"
            aria-hidden="true"
          />
          <h2 className="relative mx-auto max-w-3xl text-balance font-impact text-[2.75rem] uppercase leading-[0.95] tracking-[-0.01em] text-white md:text-[72px]">
            Tu próxima venta puede llegar mientras grabas el siguiente video.
          </h2>
          <Link href="/crear-tienda" className={`relative mt-10 ${botonPrincipal}`}>
            Crear mi tienda gratis
          </Link>
          <p className="relative mt-4 text-sm text-noche-salvia">Gratis, sin mensualidad y sin tarjeta.</p>
        </div>
      </Aparecer>
    </section>
  );
}
