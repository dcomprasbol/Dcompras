"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import CommercialVideo from "@/components/landing/CommercialVideo";
import { botonFantasma, botonPrincipal, etiqueta } from "./estilo";

// Portada: una idea, un botón y el anuncio real del vendedor (con voz) a la
// derecha. La red social del título va cambiando sola, como única animación
// llamativa de la página.
const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const REDES = ["TikTok", "Instagram", "WhatsApp", "Facebook"];

function RedQueCambia() {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);

  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setI((n) => (n + 1) % REDES.length), 2200);
    return () => clearInterval(t);
  }, [reduce]);

  return (
    // Va en su propia línea, igual en celular y computadora.
    <span className="relative grid text-jade-400">
      {/* La palabra más larga reserva el ancho para que el título no salte. */}
      <span className="invisible col-start-1 row-start-1" aria-hidden="true">
        Instagram
      </span>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={REDES[i]}
          className="col-start-1 row-start-1"
          initial={{ opacity: 0, y: "0.35em" }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: "-0.35em" }}
          transition={{ duration: 0.35, ease: EASE }}
        >
          {REDES[i]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export default function Portada() {
  const reduce = useReducedMotion();
  const entrar = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.7, ease: EASE, delay },
        };

  return (
    <section className="relative -mt-[68px] overflow-hidden bg-noche pt-[68px] text-white">
      <div
        className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-jade-500/10 blur-[140px]"
        aria-hidden="true"
      />
      <div className="relative mx-auto grid max-w-[1280px] items-center gap-12 px-5 pb-20 pt-14 md:px-8 md:pb-28 md:pt-24 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <motion.p {...entrar(0)} className={etiqueta}>
            Hecho para vender por TikTok, IG y WhatsApp
          </motion.p>
          <motion.h1
            {...entrar(0.05)}
            className="mt-6 text-balance font-impact text-[3.4rem] uppercase leading-[0.92] tracking-[-0.01em] sm:text-7xl lg:text-[96px]"
          >
            Vende por <RedQueCambia />
            con tu propia tienda.
          </motion.h1>

          <motion.p {...entrar(0.1)} className="mt-7 max-w-md text-lg leading-relaxed text-noche-salvia">
            Tu cliente ve los precios, elige y paga con QR desde cualquier banco. A ti te llega el pedido ya pagado.
          </motion.p>

          <motion.div {...entrar(0.2)} className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/crear-tienda"
              className={botonPrincipal}
            >
              Crear mi tienda gratis
            </Link>
            <Link
              href="/tiendas"
              className={botonFantasma}
            >
              Ver tiendas
            </Link>
          </motion.div>

          <motion.ul {...entrar(0.3)} className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm text-noche-salvia">
            <li className="flex items-center gap-2">
              <Punto /> Gratis, sin mensualidad
            </li>
            <li className="flex items-center gap-2">
              <Punto /> QR de cualquier banco
            </li>
            <li className="flex items-center gap-2">
              <Punto /> Hecho en Bolivia
            </li>
          </motion.ul>
        </div>

        <motion.div
          {...(reduce
            ? {}
            : {
                initial: { opacity: 0, y: 24 },
                animate: { opacity: 1, y: 0 },
                transition: { duration: 0.9, ease: EASE, delay: 0.25 },
              })}
          className="min-w-0"
        >
          <CommercialVideo
            src="/video/anuncio-vendedor.mp4"
            poster="/video/anuncio-vendedor.jpg"
            label="Anuncio de Dcompras para vendedores: tu tienda en un link y cobros con QR"
            className="max-w-[320px] border-noche-linea shadow-[0_20px_60px_rgba(0,0,0,0.5),inset_0_1px_0_#133b32]"
          />
        </motion.div>
      </div>
    </section>
  );
}

function Punto() {
  return <span className="h-1.5 w-1.5 rounded-full bg-jade-400" aria-hidden="true" />;
}
