import type { Metadata } from "next";
import Link from "next/link";
import PickupOperatorPanel from "@/components/pickup/PickupOperatorPanel";
import PickupOrdersOverview from "@/components/platform/PickupOrdersOverview";
import PickupTicket from "@/components/pickup/PickupTicket";
import BuyerPickupTicket from "@/components/pickup/BuyerPickupTicket";
import { DEMO_POINT, demoPickupData } from "@/lib/pickupDemo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Punto Dcompras · demostración",
  robots: { index: false, follow: false },
};

// Demostración del Punto Dcompras con pedidos de ejemplo (no toca la base):
// sirve para presentar el punto a un local aliado y sacar capturas.
//   /punto/demo                → panel del encargado (se puede usar: escanear, recibir, entregar)
//   /punto/demo?vista=admin    → lo que ve el admin de Dcompras
//   /punto/demo?vista=ticket   → ticket del paquete y QR de retiro del comprador
// ?nombre=...&direccion=... cambian el nombre y la dirección del punto.
const VIEWS = [
  { key: "encargado", label: "Encargado" },
  { key: "admin", label: "Admin" },
  { key: "ticket", label: "Ticket" },
] as const;

export default function PuntoDemoPage({
  searchParams,
}: {
  searchParams: { vista?: string; nombre?: string; direccion?: string; pedido?: string };
}) {
  const view = VIEWS.find((v) => v.key === searchParams.vista)?.key ?? "encargado";
  const point = {
    ...DEMO_POINT,
    name: searchParams.nombre?.slice(0, 60) || DEMO_POINT.name,
    address: searchParams.direccion?.slice(0, 80) || DEMO_POINT.address,
  };
  const data = demoPickupData(point);
  const qs = (v: string) => {
    const p = new URLSearchParams();
    if (v !== "encargado") p.set("vista", v);
    if (searchParams.nombre) p.set("nombre", searchParams.nombre);
    if (searchParams.direccion) p.set("direccion", searchParams.direccion);
    const s = p.toString();
    return `/punto/demo${s ? `?${s}` : ""}`;
  };
  const pedido = (searchParams.pedido || "").toUpperCase();
  const sample =
    data.orders.find((o) => o.code === pedido && (o.pickupStatus === "en_punto" || o.pickupStatus === "esperando_vendedor")) ??
    data.orders.find((o) => o.code === "H5J7KD")!;

  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-10 border-b border-ink/5 bg-white/95 px-4 py-3 backdrop-blur-sm">
        <div className={`mx-auto flex items-center justify-between gap-3 ${view === "admin" ? "max-w-5xl" : "max-w-2xl"}`}>
          <span className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="Dcompras" className="h-6 w-auto" />
            <span className="hidden border-l border-ink/10 pl-2.5 text-xs font-semibold text-ink/60 sm:inline">
              {view === "admin" ? "Plataforma" : "Punto Dcompras"}
            </span>
          </span>
          <nav className="flex gap-1">
            {VIEWS.map((v) => (
              <Link
                key={v.key}
                href={qs(v.key)}
                className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  v.key === view ? "bg-ink text-white" : "text-ink/55 hover:bg-paper"
                }`}
              >
                {v.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      {view === "encargado" && (
        <PickupOperatorPanel points={[point]} email="encargado@dcompras.shop" demo={data} />
      )}

      {view === "admin" && (
        <div className="mx-auto max-w-5xl px-4 py-6">
          <h1 className="font-display text-xl font-bold text-ink">Paquetes en los puntos</h1>
          <p className="mb-4 mt-1 max-w-3xl text-sm text-ink/50">
            Lo que ganan los puntos, los problemas que hay que resolver y qué paquetes están por llegar, guardados o entregados.
          </p>
          <PickupOrdersOverview orders={data.orders} points={[{ id: point.id, name: point.name }]} />
        </div>
      )}

      {view === "ticket" && (
        <div className="mx-auto grid max-w-3xl gap-8 px-4 py-6 sm:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-ink/45">Ticket de retiro · lo recibe el comprador</p>
            <BuyerPickupTicket
              t={{
                orderCode: sample.code,
                customerName: sample.customerName,
                storeName: sample.storeName,
                status: "en_punto",
                pickupCode: data.codes[sample.id] ?? "4821",
                ticket: sample.ticket,
                deadline: sample.pickupDeadline,
                amount: point.fee,
                storage: 0,
                overdueDays: 0,
                items: sample.items,
                point: { ...point, reference: null, lat: -21.5355, lng: -64.7296 },
              }}
            />
            <p className="mt-3 text-xs text-ink/55">
              Le llega por WhatsApp apenas el punto recibe su paquete. En el punto muestra el QR (o dicta el código) y retira.
            </p>
          </div>
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-ink/45">Ticket del paquete · lo pega el vendedor</p>
            <PickupTicket t={sample} />
            <p className="mt-3 text-xs text-ink/55">
              El vendedor lo imprime desde su panel y lo pega en el paquete. El encargado escanea este QR al recibirlo y al
              entregarlo.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
