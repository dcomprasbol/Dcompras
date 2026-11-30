import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getStoreByUserId } from "@/lib/repo";
import AccountMenu from "@/components/AccountMenu";

// Barra de arriba: logo a la izquierda, pocos links y un solo botón píldora
// blanco. Todos los links miden al menos 44 px de alto para el dedo.
const link = "flex min-h-11 items-center rounded-full px-3 transition hover:text-white";

export default async function Nav() {
  const user = await getCurrentUser();
  const ownStore = user ? await getStoreByUserId(user.id) : null;

  return (
    <header className="sticky top-0 z-50 px-3 pt-3">
      <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-4 rounded-xl bg-noche-panel/90 px-4 text-sm font-medium text-noche-salvia shadow-[inset_0_1px_0_#133b32] backdrop-blur-md">
        <Link href="/" className="flex min-h-11 items-center" aria-label="Dcompras, inicio">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-light.png" alt="Dcompras" className="h-[22px] w-auto" />
        </Link>

        <nav className="hidden items-center md:flex">
          <Link href="/tiendas" className={link}>
            Tiendas
          </Link>
          <a href="#como-funciona" className={link}>
            Cómo funciona
          </a>
          <a href="#precios" className={link}>
            Precios
          </a>
          <a href="#preguntas" className={link}>
            Preguntas
          </a>
        </nav>

        <div className="flex items-center gap-1">
          {user ? (
            <>
              <Link href={ownStore ? "/admin" : "/mis-pedidos"} className={link}>
                {ownStore ? "Mi panel" : "Mis pedidos"}
              </Link>
              <AccountMenu email={user.email ?? ""} redirectTo="/" />
            </>
          ) : (
            <>
              <Link href="/login" className={link}>
                Ingresar
              </Link>
              <Link
                href="/crear-tienda"
                className="flex min-h-10 items-center rounded-full bg-white px-4 font-semibold text-noche transition hover:bg-white/90"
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
