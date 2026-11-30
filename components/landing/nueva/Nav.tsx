import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getStoreByUserId } from "@/lib/repo";
import AccountMenu from "@/components/AccountMenu";

// Barra de arriba de la landing: logo a la izquierda, pocos links en texto
// normal (sin mayúsculas) y un solo botón. Todos los links miden al menos
// 44 px de alto para tocarlos fácil con el dedo.
export default async function Nav() {
  const user = await getCurrentUser();
  const ownStore = user ? await getStoreByUserId(user.id) : null;

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-ink/90 text-white backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
        <Link href="/" className="flex min-h-11 items-center" aria-label="Dcompras, inicio">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-light.png" alt="Dcompras" className="h-6 w-auto" />
        </Link>

        <nav className="hidden items-center gap-1 text-sm text-white/70 md:flex">
          <Link href="/tiendas" className="flex min-h-11 items-center rounded-full px-3 hover:text-white">
            Tiendas
          </Link>
          <a href="#como-funciona" className="flex min-h-11 items-center rounded-full px-3 hover:text-white">
            Cómo funciona
          </a>
          <a href="#precios" className="flex min-h-11 items-center rounded-full px-3 hover:text-white">
            Precios
          </a>
          <a href="#preguntas" className="flex min-h-11 items-center rounded-full px-3 hover:text-white">
            Preguntas
          </a>
        </nav>

        <div className="flex items-center gap-1 text-sm">
          {user ? (
            <>
              <Link
                href={ownStore ? "/admin" : "/mis-pedidos"}
                className="flex min-h-11 items-center rounded-full px-3 text-white/80 hover:text-white"
              >
                {ownStore ? "Mi panel" : "Mis pedidos"}
              </Link>
              <AccountMenu email={user.email ?? ""} redirectTo="/" />
            </>
          ) : (
            <>
              <Link href="/login" className="flex min-h-11 items-center rounded-full px-3 text-white/80 hover:text-white">
                Ingresar
              </Link>
              <Link
                href="/crear-tienda"
                className="flex min-h-11 items-center rounded-full bg-white px-4 font-semibold text-ink transition hover:bg-jade-50"
              >
                Crear tienda
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
