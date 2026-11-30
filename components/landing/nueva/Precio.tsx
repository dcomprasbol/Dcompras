import Link from "next/link";
import Aparecer from "./Aparecer";
import Telefono from "./Telefono";
import { commissionPercent } from "@/lib/commission";

// Precio en una sola tarjeta, junto al panel real del vendedor.
export default function Precio() {
  const pct = commissionPercent();
  return (
    <section id="precios" className="scroll-mt-16 bg-paper px-5 py-20 md:py-28">
      <div className="mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-[1fr_auto] lg:gap-20">
        <Aparecer>
          <h2 className="text-balance text-4xl font-semibold leading-[1.05] tracking-[-0.03em] text-ink md:text-5xl">
            Publicar es gratis.
            <span className="text-ink/45"> Solo hay un cargo cuando cobras con QR automático.</span>
          </h2>

          <div className="mt-10 max-w-lg rounded-3xl border border-ink/10 bg-white p-7 md:p-9">
            <div className="flex items-end gap-3">
              <p className="text-6xl font-semibold tracking-[-0.04em] text-ink">Bs 0</p>
              <p className="pb-2 text-ink/50">al mes, siempre</p>
            </div>
            <ul className="mt-6 space-y-3 text-base text-ink/75">
              <Item>Productos y pedidos sin límite</Item>
              <Item>Pedidos con todos los datos en tu WhatsApp</Item>
              <Item>Cobro con QR o contra entrega</Item>
              <Item>Tu panel con ventas, pedidos y billetera</Item>
            </ul>
            <p className="mt-6 border-t border-ink/10 pt-5 text-sm leading-relaxed text-ink/55">
              Con el QR automático hay un <strong className="font-semibold text-ink/80">Pago verificado de {pct} %</strong>.
              Tú eliges quién lo paga: tu cliente (y a ti te llega el 100 % de tu precio) o tú, y tu tienda muestra el
              sello «Sin recargos». Contra entrega no tiene cargo.
            </p>
            <Link
              href="/crear-tienda"
              className="mt-7 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-jade-500 px-7 text-base font-semibold text-white transition hover:bg-jade-600 active:scale-[0.98]"
            >
              Empezar gratis
            </Link>
          </div>
        </Aparecer>

        <Aparecer delay={0.1} className="hidden lg:block">
          <Telefono src="/landing/capturas/panel.webp" alt="Inicio del panel del vendedor con su link y sus ventas" />
        </Aparecer>
      </div>
    </section>
  );
}

function Item({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <svg viewBox="0 0 20 20" className="mt-0.5 h-5 w-5 flex-none text-jade-500" fill="none" aria-hidden="true">
        <path d="M5 10.5l3 3 7-7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>{children}</span>
    </li>
  );
}
