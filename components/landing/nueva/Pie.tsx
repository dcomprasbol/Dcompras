import Link from "next/link";

// Pie de página: solo links que existen, con altura cómoda para el dedo.
const COLUMNAS = [
  {
    titulo: "Dcompras",
    links: [
      { href: "/tiendas", label: "Todas las tiendas" },
      { href: "#como-funciona", label: "Cómo funciona" },
      { href: "#precios", label: "Precios" },
      { href: "#preguntas", label: "Preguntas frecuentes" },
    ],
  },
  {
    titulo: "Tu cuenta",
    links: [
      { href: "/crear-tienda", label: "Crear tienda" },
      { href: "/login", label: "Ingresar" },
      { href: "/mis-pedidos", label: "Mis pedidos" },
    ],
  },
];

export default function Pie() {
  return (
    <footer className="border-t border-ink/10 bg-paper">
      <div className="mx-auto max-w-6xl px-5 py-14">
        <div className="flex flex-col gap-10 md:flex-row md:justify-between">
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="Dcompras" className="h-6 w-auto" />
            <p className="mt-3 max-w-xs text-base text-ink/55">
              Hecho en Tarija, Bolivia, para quienes venden por redes sociales.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-10 sm:gap-16">
            {COLUMNAS.map((c) => (
              <div key={c.titulo}>
                <p className="text-sm font-semibold text-ink">{c.titulo}</p>
                <ul className="mt-2">
                  {c.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="flex min-h-11 items-center text-base text-ink/60 hover:text-ink">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-ink/10 pt-4 text-sm text-ink/50 sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} Dcompras</span>
          <div className="flex gap-6">
            <Link href="/terminos" className="flex min-h-11 items-center hover:text-ink">
              Términos
            </Link>
            <Link href="/privacidad" className="flex min-h-11 items-center hover:text-ink">
              Privacidad
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
