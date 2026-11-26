import { NextRequest, NextResponse } from "next/server";
import { requirePickupOperator } from "@/lib/auth";
import { listPickupOrders } from "@/lib/pickup";

// Pedidos de un Punto Dcompras, para su encargado (/punto): por llegar, en
// almacén y entregados (30 días). No incluye el código de retiro (lo da el
// comprador) ni el comprobante de pago.
export async function GET(_req: NextRequest, { params }: { params: { pointId: string } }) {
  const access = await requirePickupOperator(params.pointId);
  if (!access) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  return NextResponse.json({ orders: await listPickupOrders(params.pointId) });
}
