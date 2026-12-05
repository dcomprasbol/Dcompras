"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

export type Rubro = { cat: string; palabra?: string; titulo: string; texto: string; href: string; imagen: string | null };

// Carrusel de rubros: en el celular se desliza con el dedo; en computadora
// también tiene flechas. Las tarjetas encajan solas al soltar (scroll-snap).
export default function CarruselRubros({ rubros }: { rubros: Rubro[] }) {
  const pista = useRef<HTMLUListElement>(null);
  const [puedeAtras, setPuedeAtras] = useState(false);
  const [puedeAdelante, setPuedeAdelante] = useState(true);

  function actualizar() {
    const el = pista.current;
    if (!el) return;
    setPuedeAtras(el.scrollLeft > 8);
    setPuedeAdelante(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }

  useEffect(() => {
    actualizar();
    const el = pista.current;
    el?.addEventListener("scroll", actualizar, { passive: true });
    window.addEventListener("resize", actualizar);
    return () => {
      el?.removeEventListener("scroll", actualizar);
      window.removeEventListener("resize", actualizar);
    };
  }, []);

  function mover(dir: 1 | -1) {
    const el = pista.current;
    if (!el) return;
    // Busca la tarjeta que está al borde izquierdo y salta a la siguiente
    // (o a la anterior), así cada clic avanza exactamente una tarjeta.
    const tarjetas = Array.from(el.querySelectorAll("li"));
    const inicio = el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).paddingLeft);
    const actual = tarjetas.findIndex((t) => t.getBoundingClientRect().left >= inicio - 4);
    const destino = tarjetas[Math.max(0, Math.min(tarjetas.length - 1, (actual < 0 ? 0 : actual) + dir))];
    if (!destino) return;
    el.scrollTo({ left: el.scrollLeft + destino.getBoundingClientRect().left - inicio, behavior: "smooth" });
  }

  return (
    <div className="mt-12 md:mt-16">
      <ul
        ref={pista}
        className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden"
        aria-label="Rubros de tiendas en Dcompras"
      >
        {rubros.map((r) => (
          <li key={r.cat} className="w-[80%] max-w-[400px] shrink-0 snap-start sm:w-[46%] lg:w-[31%]">
            <Link href={r.href} className="group block focus-visible:outline-none">
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-noche-tarjeta ring-1 ring-noche-linea transition group-focus-visible:ring-2 group-focus-visible:ring-jade-400">
                {r.imagen ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={r.imagen}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.04]"
                  />
                ) : (
                  <div className="relative flex h-full w-full items-end bg-gradient-to-br from-noche-panel via-noche-tarjeta to-noche p-6">
                    <div
                      className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-jade-500/20 blur-3xl transition duration-700 group-hover:bg-jade-500/30"
                      aria-hidden="true"
                    />
                    <span className="relative font-impact text-6xl uppercase text-white/90 md:text-7xl">
                      {r.palabra ?? r.titulo}
                    </span>
                  </div>
                )}
              </div>
              <h3 className="mt-5 flex items-center gap-2 font-impact text-2xl uppercase text-white">
                {r.titulo}
                <span
                  className="text-jade-400 opacity-0 transition group-hover:translate-x-1 group-hover:opacity-100"
                  aria-hidden="true"
                >
                  →
                </span>
              </h3>
              <p className="mt-1.5 text-base leading-relaxed text-noche-salvia">{r.texto}</p>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-8 hidden items-center justify-end gap-2 md:flex">
        <Flecha dir={-1} activa={puedeAtras} onClick={() => mover(-1)} />
        <Flecha dir={1} activa={puedeAdelante} onClick={() => mover(1)} />
      </div>
      <p className="mt-4 text-center text-sm text-noche-salvia/70 md:hidden" aria-hidden="true">
        Desliza para ver más rubros →
      </p>
    </div>
  );
}

function Flecha({ dir, activa, onClick }: { dir: 1 | -1; activa: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!activa}
      aria-label={dir === 1 ? "Ver más rubros" : "Ver rubros anteriores"}
      className="flex h-12 w-12 items-center justify-center rounded-full border border-white/30 text-white transition hover:border-white/70 disabled:cursor-default disabled:opacity-30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-jade-400"
    >
      <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" aria-hidden="true">
        <path
          d={dir === 1 ? "M8 5l5 5-5 5" : "M12 5l-5 5 5 5"}
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
