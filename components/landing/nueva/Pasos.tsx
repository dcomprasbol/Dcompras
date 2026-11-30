import Link from "next/link";
import Aparecer from "./Aparecer";
import Telefono from "./Telefono";
import { botonPrincipal, etiqueta, tarjeta, texto, titulo } from "./estilo";

// Cómo funciona, con capturas reales de la plataforma dentro de tarjetas
// oscuras: tres pasos, una línea cada uno.
const PASOS = [
  {
    n: "1",
    titulo: "Crea tu tienda",
    texto: "Nombre, WhatsApp y un estilo según lo que vendes. Sin tarjeta y en minutos.",
    img: "/landing/capturas/crea.webp",
    alt: "Elección del estilo de la tienda en el panel del vendedor",
  },
  {
    n: "2",
    titulo: "Sube tus productos",
    texto: "Foto, precio, tallas y stock. Las ofertas se marcan solas.",
    img: "/landing/capturas/productos.webp",
    alt: "Lista de productos en el panel del vendedor",
  },
  {
    n: "3",
    titulo: "Comparte tu link",
    texto: "Ponlo en tu bio y en tus estados. Tu cliente elige y paga con QR.",
    img: "/landing/capturas/comparte.webp",
    alt: "Ficha de un producto en una tienda Dcompras",
  },
];

export default function Pasos() {
  return (
    <section id="como-funciona" className="scroll-mt-20 bg-noche px-5 py-20 md:px-8 md:py-28">
      <div className="mx-auto max-w-[1280px]">
        <Aparecer className="max-w-2xl">
          <p className={etiqueta}>Cómo funciona</p>
          <h2 className={`mt-3 ${titulo}`}>Sigue vendiendo por WhatsApp, pero con los pedidos en orden.</h2>
          <p className={`mt-5 ${texto}`}>Tres pasos y tu tienda está lista.</p>
        </Aparecer>

        {/* En el celular las tarjetas se deslizan de lado; desde tablet van
            en tres columnas. */}
        <ol className="-mx-5 mt-12 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] md:mx-0 md:mt-16 md:grid md:grid-cols-3 md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden">
          {PASOS.map((p, i) => (
            <li key={p.n} className="w-[82%] max-w-[340px] shrink-0 snap-center list-none md:w-auto md:max-w-none">
              <Aparecer delay={i * 0.1} className={`h-full overflow-hidden ${tarjeta}`}>
                <div className="h-[360px] overflow-hidden bg-gradient-to-b from-noche-panel to-noche-tarjeta px-6 pt-8 md:h-[400px]">
                  <Telefono src={p.img} alt={p.alt} />
                </div>
                <div className="border-t border-noche-linea p-6">
                  <p className="text-xs font-semibold uppercase tracking-[0.06em] text-jade-400">Paso {p.n}</p>
                  <h3 className="mt-2 text-2xl font-normal tracking-[-0.01em] text-white">{p.titulo}</h3>
                  <p className="mt-2 text-base leading-relaxed text-noche-salvia">{p.texto}</p>
                </div>
              </Aparecer>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-center text-sm text-noche-salvia/70 md:hidden" aria-hidden="true">
          Desliza para ver los 3 pasos →
        </p>

        <Aparecer className="mt-12 flex justify-center md:mt-16">
          <Link href="/crear-tienda" className={botonPrincipal}>
            Crear mi tienda gratis
          </Link>
        </Aparecer>
      </div>
    </section>
  );
}
