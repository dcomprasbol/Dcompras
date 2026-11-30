import Aparecer from "./Aparecer";
import CommercialVideo from "@/components/landing/CommercialVideo";

// Lo que gana quien compra, con el anuncio para compradores.
const PUNTOS = [
  { t: "Ve todo con precio", d: "El catálogo completo, sin preguntar por chat." },
  { t: "Paga con QR", d: "Desde la app de su banco, con el monto exacto." },
  { t: "Sigue su pedido", d: "El pago se confirma solo y ve cada paso hasta que lo recibe." },
];

export default function Compradores() {
  return (
    <section id="compradores" className="scroll-mt-16 bg-white px-5 py-20 md:py-28">
      <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <Aparecer className="order-2 min-w-0 lg:order-1">
          <CommercialVideo
            src="/video/anuncio-comprador.mp4"
            poster="/video/anuncio-comprador.jpg"
            label="Anuncio de Dcompras para compradores: ves los precios, pagas con QR y sigues tu pedido"
            className="max-w-[320px] border-ink/10"
          />
        </Aparecer>

        <Aparecer className="order-1 lg:order-2">
          <h2 className="text-balance text-4xl font-semibold leading-[1.05] tracking-[-0.03em] text-ink md:text-5xl">
            Tus clientes compran sin esperar que les contestes.
          </h2>
          <ul className="mt-10 divide-y divide-ink/10 border-y border-ink/10">
            {PUNTOS.map((p) => (
              <li key={p.t} className="py-5">
                <p className="text-lg font-semibold tracking-tight text-ink">{p.t}</p>
                <p className="mt-1 text-base text-ink/60">{p.d}</p>
              </li>
            ))}
          </ul>
        </Aparecer>
      </div>
    </section>
  );
}
