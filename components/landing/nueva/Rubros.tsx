import { CATEGORY_VISUALS } from "@/lib/categoryVisuals";
import Aparecer from "./Aparecer";
import CarruselRubros, { type Rubro } from "./CarruselRubros";
import { etiqueta, texto, titulo } from "./estilo";

// "Para todo tipo de tienda": un carrusel con un rubro por tarjeta, para que
// quien vende comida, juguetes o joyas vea que también es para su negocio.
// Cada tarjeta lleva a /categoria/[x], donde están las tiendas reales.
// Los rubros sin foto propia (joyería, juguetes) muestran una tarjeta con la
// palabra en grande: una foto cualquiera de un vendedor no siempre
// representa bien el rubro. Para cambiarlas, agregar la foto en
// lib/categoryVisuals.ts.
const RUBROS: { cat: string; palabra?: string; titulo: string; texto: string }[] = [
  { cat: "ropa", titulo: "Ropa y calzado", texto: "Tallas, colores y stock por prenda. Tu cliente elige y paga sin preguntar." },
  { cat: "electronicos", titulo: "Electrónicos", texto: "Precios claros y pago verificado con QR, también en productos caros." },
  { cat: "belleza", titulo: "Belleza y cuidado", texto: "Kits, tonos y ofertas con el precio anterior tachado." },
  { cat: "comida", titulo: "Comida y repostería", texto: "Recibe pedidos ordenados y cobra con QR antes de preparar." },
  { cat: "hogar", titulo: "Hogar y decoración", texto: "Hasta 5 fotos por producto para que luzcan tus piezas." },
  { cat: "joyeria", palabra: "Joyas", titulo: "Joyería y accesorios", texto: "Muestra cada detalle y vende sin mandar fotos una por una." },
  { cat: "otros", palabra: "Juguetes", titulo: "Juguetes y mucho más", texto: "Si lo vendes por redes, lo puedes vender con tu tienda Dcompras." },
];

export default function Rubros() {
  const rubros: Rubro[] = RUBROS.map((r) => ({
    ...r,
    href: `/categoria/${r.cat}`,
    imagen: CATEGORY_VISUALS[r.cat]?.image ?? null,
  }));

  return (
    <section id="rubros" className="scroll-mt-20 overflow-hidden bg-noche px-5 py-20 md:px-8 md:py-28">
      <div className="mx-auto max-w-[1280px]">
        <Aparecer className="max-w-2xl">
          <p className={etiqueta}>Para todo tipo de tienda</p>
          <h2 className={`mt-5 ${titulo}`}>Vendas lo que vendas, tu tienda queda lista.</h2>
          <p className={`mt-5 ${texto}`}>
            Ropa, electrónicos, comida, juguetes, joyas… Cada tienda con su propio estilo según su rubro.
          </p>
        </Aparecer>
        <CarruselRubros rubros={rubros} />
      </div>
    </section>
  );
}
