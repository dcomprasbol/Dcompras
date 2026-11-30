import Link from "next/link";
import Aparecer from "./Aparecer";
import Telefono from "./Telefono";
import { commissionPercent } from "@/lib/commission";
import { botonPrincipal, etiqueta, tarjetaElevada, titulo } from "./estilo";

// Precio en una sola tarjeta elevada, junto al panel real del vendedor.
export default function Precio() {
  const pct = commissionPercent();
  return (
    <section id="precios" className="scroll-mt-20 bg-noche px-5 py-20 md:px-8 md:py-28">
      <div className="mx-auto grid max-w-[1280px] items-center gap-14 lg:grid-cols-[1fr_auto] lg:gap-24">
        <Aparecer>
          <p className={etiqueta}>Precio</p>
          <h2 className={`mt-3 ${titulo}`}>
            Publicar es gratis.
            <span className="text-noche-salvia/70"> Solo hay un cargo cuando cobras con QR automático.</span>
          </h2>

          <div className={`mt-10 max-w-lg p-7 md:p-10 ${tarjetaElevada}`}>
            <div className="flex items-end gap-3">
              <p className="text-7xl font-light tracking-[-0.04em] text-white">Bs 0</p>
              <p className="pb-2.5 text-noche-salvia">al mes, siempre</p>
            </div>
            <ul className="mt-7 space-y-3 text-base text-white/85">
              <Item>Productos y pedidos sin límite</Item>
              <Item>Pedidos con todos los datos en tu WhatsApp</Item>
              <Item>Cobro con QR o contra entrega</Item>
              <Item>Tu panel con ventas, pedidos y billetera</Item>
            </ul>
            <p className="mt-7 border-t border-noche-borde pt-6 text-sm leading-relaxed text-noche-salvia">
              Con el QR automático hay un <strong className="font-semibold text-white">Pago verificado de {pct} %</strong>.
              Tú eliges quién lo paga: tu cliente (y a ti te llega el 100 % de tu precio) o tú, y tu tienda muestra el
              sello «Sin recargos». Contra entrega no tiene cargo.
            </p>
            <Link href="/crear-tienda" className={`mt-8 w-full ${botonPrincipal}`}>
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
      <svg viewBox="0 0 20 20" className="mt-0.5 h-5 w-5 flex-none text-jade-400" fill="none" aria-hidden="true">
        <path d="M5 10.5l3 3 7-7" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>{children}</span>
    </li>
  );
}
