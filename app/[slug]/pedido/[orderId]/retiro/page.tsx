import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrderById, getStoreBySlug } from "@/lib/repo";
import { ensurePickupTicket, getPickupPoint } from "@/lib/pickup";
import { amountToCollect, orderShortCode } from "@/lib/pickupRules";
import BuyerPickupTicket from "@/components/pickup/BuyerPickupTicket";

export const dynamic = "force-dynamic";

// Ticket de retiro del comprador (el link que le llega por WhatsApp cuando
// su paquete ya está en el Punto Dcompras). Igual que el seguimiento, se
// abre con el id del pedido, que solo conocen el comprador y la tienda.
export async function generateMetadata({ params }: { params: { orderId: string } }): Promise<Metadata> {
  return {
    title: `Ticket de retiro #${orderShortCode(params.orderId)} · Dcompras`,
    description: "Tu código y QR para retirar tu pedido en el Punto Dcompras.",
    robots: { index: false, follow: false },
  };
}

export default async function RetiroPage({ params }: { params: { slug: string; orderId: string } }) {
  const store = await getStoreBySlug(params.slug);
  if (!store) notFound();
  const order = await getOrderById(params.orderId);
  if (!order || order.storeId !== store.id || !order.pickupPointId || !order.pickupStatus) notFound();
  const point = await getPickupPoint(order.pickupPointId);
  if (!point) notFound();
  const ticket = order.pickupTicket ?? (await ensurePickupTicket(order.id));
  const due = amountToCollect(order.pickupFee ?? point.fee, point.storageFeePerDay, order.pickupDeadline);

  return (
    <div className="min-h-screen bg-paper px-4 py-8">
      <BuyerPickupTicket
        t={{
          orderCode: orderShortCode(order.id),
          customerName: order.customerName,
          storeName: store.name,
          status: order.pickupStatus,
          pickupCode: order.pickupCode,
          ticket,
          deadline: order.pickupDeadline,
          amount: due.total,
          storage: due.storage,
          overdueDays: due.overdueDays,
          items: order.items.map((i) => ({ label: i.label, quantity: i.quantity })),
          point: {
            name: point.name,
            address: point.address,
            city: point.city,
            reference: point.reference,
            hours: point.hours,
            lat: point.lat,
            lng: point.lng,
          },
        }}
      />
      <p className="mt-4 text-center text-xs text-ink/50">
        Guarda este link o sácale captura a tu ticket.{" "}
        <Link href={`/${params.slug}/pedido/${order.id}`} className="font-semibold text-ink underline underline-offset-2">
          Ver el seguimiento completo
        </Link>
      </p>
    </div>
  );
}
