"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import CommercialVideo from "@/components/landing/CommercialVideo";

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
    <span className="relative inline-grid align-bottom text-jade-400">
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
    <section className="relative overflow-hidden bg-ink text-white">
      <div
        className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-jade-500/15 blur-[120px]"
        aria-hidden="true"
      />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-12 md:pb-24 md:pt-20 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <motion.h1
            {...entrar(0)}
            className="text-balance text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.035em] sm:text-6xl lg:text-7xl"
          >
            Vende por <RedQueCambia />
            <br />
            con tu propia tienda.
          </motion.h1>

          <motion.p {...entrar(0.1)} className="mt-6 max-w-md text-lg leading-relaxed text-white/65">
            Tu cliente ve los precios, elige y paga con QR desde cualquier banco. A ti te llega el pedido ya pagado.
          </motion.p>

          <motion.div {...entrar(0.2)} className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/crear-tienda"
              className="inline-flex min-h-12 items-center justify-center rounded-full bg-jade-500 px-7 text-base font-semibold text-white transition hover:bg-jade-400 active:scale-[0.98]"
            >
              Crear mi tienda gratis
            </Link>
            <Link
              href="/tiendas"
              className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/25 px-7 text-base font-medium text-white/90 transition hover:border-white/60"
            >
              Ver tiendas
            </Link>
          </motion.div>

          <motion.ul {...entrar(0.3)} className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/55">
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
            className="max-w-[320px] border-white/10"
          />
        </motion.div>
      </div>
    </section>
  );
}

function Punto() {
  return <span className="h-1.5 w-1.5 rounded-full bg-jade-400" aria-hidden="true" />;
}
