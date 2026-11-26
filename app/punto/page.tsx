import Link from "next/link";
import { redirect } from "next/navigation";
import { getPickupAccess } from "@/lib/auth";
import AccountMenu from "@/components/AccountMenu";
import PuntoLogoutButton from "@/components/pickup/PuntoLogoutButton";
import PickupOperatorPanel from "@/components/pickup/PickupOperatorPanel";
import { buyerQrValue, packageQrValue } from "@/lib/pickupRules";

export const dynamic = "force-dynamic";

// Panel del encargado del Punto Dcompras (rol "operador"). Entra quien
// figure como encargado de algún punto (lo asigna el admin en /plataforma →
// Puntos Dcompras) o el propio admin de plataforma.
export default async function PuntoPage({ searchParams }: { searchParams: { t?: string; c?: string } }) {
  // /punto?t=TICKET(&c=CODIGO): el QR de un paquete escaneado con la cámara
  // del celular. Se pasa tal cual al panel, que abre ese paquete.
  const scanned =
    typeof searchParams.t === "string" && /^[A-Za-z0-9]{10}$/.test(searchParams.t)
      ? searchParams.c && /^\d{4}$/.test(searchParams.c)
        ? buyerQrValue(searchParams.t.toUpperCase(), searchParams.c)
        : packageQrValue(searchParams.t.toUpperCase())
      : null;

  const access = await getPickupAccess();
  if (!access) {
    const back = scanned ? `/punto?t=${searchParams.t}${searchParams.c ? `&c=${searchParams.c}` : ""}` : "/punto";
    redirect(`/punto/entrar?next=${encodeURIComponent(back)}`);
  }

  const points = access.points.filter((p) => p.active || access.isAdmin);

  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-10 border-b border-ink/5 bg-white/95 px-4 py-3 backdrop-blur-sm">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <Link href="/punto" className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="Dcompras" className="h-6 w-auto" />
            <span className="border-l border-ink/10 pl-2.5 text-xs font-semibold text-ink/60">Punto Dcompras</span>
          </Link>
          {access.shared ? <PuntoLogoutButton /> : <AccountMenu email={access.email} redirectTo="/punto/entrar" />}
        </div>
      </header>

      {points.length === 0 ? (
        <div className="mx-auto max-w-md px-4 py-16 text-center">
          {access.shared ? (
            <>
              <p className="text-base font-bold text-ink">Todavía no hay ningún Punto Dcompras activo</p>
              <p className="mt-2 text-sm text-ink/55">
                El administrador tiene que crearlo en Plataforma → Puntos Dcompras. Apenas esté activo, aparece aquí.
              </p>
            </>
          ) : (
            <>
              <p className="text-base font-bold text-ink">Tu cuenta no es encargada de ningún punto</p>
              <p className="mt-2 text-sm text-ink/55">
                Pídele al equipo de Dcompras que agregue <span className="font-semibold">{access.email}</span> como encargado de
                un Punto Dcompras.
              </p>
            </>
          )}
        </div>
      ) : (
        <PickupOperatorPanel
          email={access.email}
          initialScan={scanned}
          points={points.map((p) => ({
            id: p.id,
            name: p.name,
            city: p.city,
            address: p.address,
            hours: p.hours,
            fee: p.fee,
            freeDays: p.freeDays,
            storageFeePerDay: p.storageFeePerDay,
          }))}
        />
      )}
    </div>
  );
}
