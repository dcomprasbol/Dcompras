import Link from "next/link";
import Aparecer from "./Aparecer";
import Telefono from "./Telefono";

// Cómo funciona, mostrado con capturas reales de la plataforma en vez de
// íconos: tres pasos, una línea cada uno.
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
    <section id="como-funciona" className="scroll-mt-16 bg-paper px-5 py-20 md:py-28">
      <div className="mx-auto max-w-6xl">
        <Aparecer className="max-w-2xl">
          <h2 className="text-balance text-4xl font-semibold leading-[1.05] tracking-[-0.03em] text-ink md:text-5xl">
            Sigue vendiendo por WhatsApp, pero con los pedidos en orden.
          </h2>
          <p className="mt-4 text-lg text-ink/60">Así de simple es empezar.</p>
        </Aparecer>

        {/* En el celular los pasos se deslizan de lado (como un carrusel) para
            no apilar tres teléfonos; desde tablet van en tres columnas. */}
        <ol className="-mx-5 mt-12 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-2 [scrollbar-width:none] md:mx-0 md:mt-14 md:grid md:grid-cols-3 md:gap-8 md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden">
          {PASOS.map((p, i) => (
            <li key={p.n} className="w-[78%] max-w-[300px] shrink-0 snap-center list-none md:w-auto md:max-w-none">
              <Aparecer delay={i * 0.1}>
                <Telefono src={p.img} alt={p.alt} />
                <div className="mx-auto mt-6 max-w-[280px]">
                  <p className="text-sm font-semibold text-jade-600">Paso {p.n}</p>
                  <h3 className="mt-1 text-xl font-semibold tracking-tight text-ink">{p.titulo}</h3>
                  <p className="mt-1.5 text-base leading-relaxed text-ink/60">{p.texto}</p>
                </div>
              </Aparecer>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-center text-sm text-ink/45 md:hidden" aria-hidden="true">
          Desliza para ver los 3 pasos →
        </p>

        <Aparecer className="mt-14 flex justify-center">
          <Link
            href="/crear-tienda"
            className="inline-flex min-h-12 items-center justify-center rounded-full bg-ink px-7 text-base font-semibold text-white transition hover:bg-ink-soft active:scale-[0.98]"
          >
            Crear mi tienda gratis
          </Link>
        </Aparecer>
      </div>
    </section>
  );
}
