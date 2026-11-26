import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireStoreAdmin } from "@/lib/auth";
import { getOrderById } from "@/lib/repo";
import { ensurePickupTicket, getPickupPoint } from "@/lib/pickup";
import { dropoffDeadline, orderShortCode } from "@/lib/pickupRules";
import PickupTicket from "@/components/pickup/PickupTicket";
import PrintButton from "@/components/pickup/PrintButton";

export const dynamic = "force-dynamic";

// Ticket del paquete para un pedido con retiro en Punto Dcompras. El
// vendedor lo imprime (o le saca captura) y lo pega en el paquete; el
// encargado del punto escanea su QR al recibirlo y al entregarlo.
export default async function TicketPage({ params }: { params: { slug: string; orderId: string } }) {
  const store = await requireStoreAdmin(params.slug);
  if (!store) redirect("/login");
  const order = await getOrderById(params.orderId);
  if (!order || order.storeId !== store.id || !order.pickupPointId) notFound();
  const [point, ticket] = await Promise.all([getPickupPoint(order.pickupPointId), ensurePickupTicket(order.id)]);
  if (!point || !ticket) notFound();
  const deadline = dropoffDeadline(order.paidAt ?? order.createdAt, point.dropoffDays);

  return (
    <div className="min-h-screen bg-paper px-4 py-6 print:bg-white print:p-0">
      <div className="mx-auto max-w-sm space-y-4">
        <div className="print:hidden">
          <Link href={`/admin/${params.slug}?tab=pedidos`} className="text-sm font-semibold text-ink/60">
            ← Volver a pedidos
          </Link>
          <h1 className="mt-2 text-xl font-bold text-ink">Ticket del paquete</h1>
          <p className="mt-1 text-sm text-ink/60">
            Imprímelo y pégalo en el paquete. Si no tienes impresora, escribe en el paquete{" "}
            <span className="font-mono font-bold text-ink">#{orderShortCode(order.id)}</span> y muestra este ticket en tu
            celular al dejarlo.
          </p>
        </div>

        <PickupTicket
          t={{
            code: orderShortCode(order.id),
            ticket,
            customerName: order.customerName,
            storeName: store.name,
            pointName: point.name,
            createdAt: order.createdAt,
            items: order.items.map((i) => ({ label: i.label, quantity: i.quantity })),
          }}
        />

        <div className="space-y-2 print:hidden">
          <PrintButton />
          <div className="rounded-xl border border-ink/10 bg-white p-3 text-xs text-ink/60">
            <p className="font-semibold text-ink">Llévalo a {point.name}</p>
            <p>
              {point.address}, {point.city} · {point.hours}
            </p>
            <p className="mt-1">
              Antes del{" "}
              <span className="font-semibold text-ink">
                {deadline.toLocaleDateString("es-BO", { weekday: "long", day: "numeric", month: "long" })}
              </span>
              .
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
