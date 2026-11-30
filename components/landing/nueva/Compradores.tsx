import Aparecer from "./Aparecer";
import CommercialVideo from "@/components/landing/CommercialVideo";
import { etiqueta, titulo } from "./estilo";

// Lo que gana quien compra, con el anuncio para compradores.
const PUNTOS = [
  { t: "Ve todo con precio", d: "El catálogo completo, sin preguntar por chat." },
  { t: "Paga con QR", d: "Desde la app de su banco, con el monto exacto." },
  { t: "Sigue su pedido", d: "El pago se confirma solo y ve cada paso hasta que lo recibe." },
];

export default function Compradores() {
  return (
    <section id="compradores" className="scroll-mt-20 bg-noche px-5 py-20 md:px-8 md:py-28">
      <div className="mx-auto grid max-w-[1280px] items-center gap-14 lg:grid-cols-2 lg:gap-24">
        <Aparecer className="order-2 min-w-0 lg:order-1">
          <CommercialVideo
            src="/video/anuncio-comprador.mp4"
            poster="/video/anuncio-comprador.jpg"
            label="Anuncio de Dcompras para compradores: ves los precios, pagas con QR y sigues tu pedido"
            className="max-w-[320px] border-noche-linea"
          />
        </Aparecer>

        <Aparecer className="order-1 lg:order-2">
          <p className={etiqueta}>Para tus clientes</p>
          <h2 className={`mt-3 ${titulo}`}>Compran sin esperar a que les contestes.</h2>
          <ul className="mt-10 border-t border-noche-linea">
            {PUNTOS.map((p) => (
              <li key={p.t} className="border-b border-noche-linea py-5">
                <p className="text-xl font-normal text-white">{p.t}</p>
                <p className="mt-1 text-base text-noche-salvia">{p.d}</p>
              </li>
            ))}
          </ul>
        </Aparecer>
      </div>
    </section>
  );
}
