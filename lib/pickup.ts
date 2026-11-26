// Punto Dcompras: acceso a datos de los puntos de retiro, sus encargados y
// el recorrido del paquete (vendedor lo deja → encargado lo recibe con foto
// → comprador lo retira con su código). Reglas puras en lib/pickupRules.ts.

import { sql, dbReady, newId, nowISO } from "@/lib/db";
import { getOrderById, updateOrderStatus, type Order } from "@/lib/repo";
import {
  addBusinessDays,
  dropoffDeadline,
  generatePickupCode,
  generatePickupTicket,
  orderShortCode,
  type PickupOrderView,
} from "@/lib/pickupRules";

export type PickupPoint = {
  id: string;
  name: string;
  city: string;
  address: string;
  reference: string | null;
  lat: number;
  lng: number;
  hours: string;
  fee: number;
  freeDays: number;
  storageFeePerDay: number;
  dropoffDays: number;
  active: boolean;
  createdAt: string;
};

export type PickupPointInput = Omit<PickupPoint, "id" | "createdAt">;

export async function listPickupPoints(opts: { activeOnly?: boolean } = {}): Promise<PickupPoint[]> {
  await dbReady;
  return opts.activeOnly
    ? sql<PickupPoint[]>`SELECT * FROM pickup_points WHERE active ORDER BY city, name`
    : sql<PickupPoint[]>`SELECT * FROM pickup_points ORDER BY active DESC, city, name`;
}

export async function getPickupPoint(id: string): Promise<PickupPoint | null> {
  await dbReady;
  const rows = await sql<PickupPoint[]>`SELECT * FROM pickup_points WHERE id = ${id}`;
  return rows[0] ?? null;
}

export async function createPickupPoint(input: PickupPointInput): Promise<PickupPoint> {
  await dbReady;
  const id = newId();
  await sql`
    INSERT INTO pickup_points (id, name, city, address, reference, lat, lng, hours, fee, free_days,
      storage_fee_per_day, dropoff_days, active, created_at)
    VALUES (${id}, ${input.name}, ${input.city}, ${input.address}, ${input.reference}, ${input.lat}, ${input.lng},
      ${input.hours}, ${input.fee}, ${input.freeDays}, ${input.storageFeePerDay}, ${input.dropoffDays},
      ${input.active}, ${nowISO()})
  `;
  return (await getPickupPoint(id))!;
}

export async function updatePickupPoint(id: string, input: PickupPointInput): Promise<void> {
  await dbReady;
  await sql`
    UPDATE pickup_points SET name = ${input.name}, city = ${input.city}, address = ${input.address},
      reference = ${input.reference}, lat = ${input.lat}, lng = ${input.lng}, hours = ${input.hours},
      fee = ${input.fee}, free_days = ${input.freeDays}, storage_fee_per_day = ${input.storageFeePerDay},
      dropoff_days = ${input.dropoffDays}, active = ${input.active}
    WHERE id = ${id}
  `;
}

// ---------- Encargados ----------

export async function listOperators(pointId: string): Promise<string[]> {
  await dbReady;
  const rows = await sql<{ email: string }[]>`
    SELECT email FROM pickup_operators WHERE point_id = ${pointId} ORDER BY email
  `;
  return rows.map((r) => r.email);
}

/** Reemplaza la lista de encargados de un punto (correos en minúscula). */
export async function setOperators(pointId: string, emails: string[]): Promise<void> {
  await dbReady;
  const clean = Array.from(new Set(emails.map((e) => e.trim().toLowerCase()).filter((e) => /.+@.+\..+/.test(e))));
  await sql.begin(async (tx) => {
    await tx`DELETE FROM pickup_operators WHERE point_id = ${pointId}`;
    for (const email of clean) {
      await tx`INSERT INTO pickup_operators (email, point_id, created_at) VALUES (${email}, ${pointId}, ${nowISO()})`;
    }
  });
}

export async function listPointsForOperator(email: string): Promise<PickupPoint[]> {
  await dbReady;
  return sql<PickupPoint[]>`
    SELECT p.* FROM pickup_points p
    JOIN pickup_operators o ON o.point_id = p.id
    WHERE o.email = ${email.toLowerCase()}
    ORDER BY p.name
  `;
}

export async function isOperatorOf(email: string, pointId: string): Promise<boolean> {
  await dbReady;
  const rows = await sql`
    SELECT 1 FROM pickup_operators WHERE email = ${email.toLowerCase()} AND point_id = ${pointId}
  `;
  return rows.length > 0;
}

// ---------- Pedidos en el punto ----------

export type PickupOrder = Order & { storeName: string; storeWhatsapp: string; storeSlug: string };

/** Pedidos con retiro en punto que todavía no tienen ticket (los de antes del QR). */
async function fillMissingTickets(where: { pointId?: string }): Promise<void> {
  const rows = where.pointId
    ? await sql<{ id: string }[]>`SELECT id FROM orders WHERE pickup_point_id = ${where.pointId} AND pickup_ticket IS NULL`
    : await sql<{ id: string }[]>`SELECT id FROM orders WHERE pickup_point_id IS NOT NULL AND pickup_ticket IS NULL`;
  for (const r of rows) {
    await sql`UPDATE orders SET pickup_ticket = ${generatePickupTicket()} WHERE id = ${r.id} AND pickup_ticket IS NULL`;
  }
}

/** Asegura que el pedido tenga ticket y lo devuelve (para imprimirlo). */
export async function ensurePickupTicket(orderId: string): Promise<string | null> {
  await dbReady;
  await sql`
    UPDATE orders SET pickup_ticket = ${generatePickupTicket()}
    WHERE id = ${orderId} AND pickup_point_id IS NOT NULL AND pickup_ticket IS NULL
  `;
  const rows = await sql<{ pickupTicket: string | null }[]>`SELECT pickup_ticket FROM orders WHERE id = ${orderId}`;
  return rows[0]?.pickupTicket ?? null;
}

/**
 * Pedidos de un punto (o de todos, para el admin): los que están por llegar,
 * los que están en el almacén, y los entregados o devueltos en los últimos
 * `historyDays` días.
 */
export async function listPickupOrders(
  pointId: string | null,
  historyDays = 30
): Promise<PickupOrderView[]> {
  await dbReady;
  await fillMissingTickets({ pointId: pointId ?? undefined });
  const rows = await sql<
    { id: string; storeName: string; storeWhatsapp: string; storeSlug: string; pointName: string; dropoffDays: number }[]
  >`
    SELECT o.id, s.name AS store_name, s.whatsapp AS store_whatsapp, s.slug AS store_slug, p.name AS point_name, p.dropoff_days
    FROM orders o
    JOIN stores s ON s.id = o.store_id
    JOIN pickup_points p ON p.id = o.pickup_point_id
    WHERE ${pointId ? sql`o.pickup_point_id = ${pointId}` : sql`o.pickup_point_id IS NOT NULL`}
      AND (
        o.pickup_status IN ('esperando_vendedor', 'en_punto')
        OR COALESCE(o.pickup_picked_up_at, o.pickup_returned_at)::timestamptz >= now() - make_interval(days => ${historyDays}::int)
      )
    ORDER BY o.created_at DESC
    LIMIT 500
  `;
  const out: PickupOrderView[] = [];
  for (const r of rows) {
    const o = await getOrderById(r.id);
    if (!o || !o.pickupPointId || !o.pickupStatus) continue;
    out.push({
      id: o.id,
      code: orderShortCode(o.id),
      ticket: o.pickupTicket ?? "",
      pointId: o.pickupPointId,
      pointName: r.pointName,
      customerName: o.customerName,
      customerPhone: o.customerPhone,
      storeName: r.storeName,
      storeWhatsapp: r.storeWhatsapp,
      storeSlug: r.storeSlug,
      paid: Boolean(o.paidAt),
      paidAt: o.paidAt,
      paymentMethod: o.paymentMethod,
      total: o.total,
      dropoffDeadline:
        o.pickupStatus === "esperando_vendedor" && (o.paidAt || o.paymentMethod !== "qr")
          ? dropoffDeadline(o.paidAt ?? o.createdAt, r.dropoffDays).toISOString()
          : null,
      pickupStatus: o.pickupStatus,
      pickupFee: o.pickupFee,
      pickupDeadline: o.pickupDeadline,
      pickupReceivedAt: o.pickupReceivedAt,
      pickupReceivedBy: o.pickupReceivedBy,
      pickupIntakePhoto: o.pickupIntakePhoto,
      pickupPickedUpAt: o.pickupPickedUpAt,
      pickupDeliveredBy: o.pickupDeliveredBy,
      pickupCollectedAmount: o.pickupCollectedAmount,
      pickupReturnedAt: o.pickupReturnedAt,
      createdAt: o.createdAt,
      items: o.items.map((i) => ({ label: i.label, quantity: i.quantity })),
    });
  }
  return out;
}

export class PickupError extends Error {}

/**
 * El encargado recibe el paquete del vendedor: queda la foto como evidencia,
 * se genera el código de retiro y arranca el plazo gratis de custodia. El
 * pedido pasa a "enviado" para el comprador y el vendedor.
 */
export async function receiveAtPoint(
  orderId: string,
  point: PickupPoint,
  operatorEmail: string,
  photoUrl: string
): Promise<{ code: string; deadline: string }> {
  const order = await getOrderById(orderId);
  if (!order || order.pickupPointId !== point.id) throw new PickupError("Este pedido no es de este punto");
  if (order.pickupStatus !== "esperando_vendedor") throw new PickupError("Este pedido ya fue recibido");
  if (!order.paidAt && order.paymentMethod === "qr") {
    throw new PickupError("Este pedido todavía no está pagado: no lo recibas hasta que el vendedor confirme el pago");
  }
  const code = generatePickupCode();
  const deadline = addBusinessDays(new Date(), point.freeDays).toISOString();
  const updated = await sql`
    UPDATE orders SET pickup_status = 'en_punto', pickup_code = ${code}, pickup_received_at = ${nowISO()},
      pickup_received_by = ${operatorEmail}, pickup_intake_photo = ${photoUrl}, pickup_deadline = ${deadline}
    WHERE id = ${orderId} AND pickup_status = 'esperando_vendedor'
    RETURNING id
  `;
  if (updated.length === 0) throw new PickupError("Este pedido ya fue recibido");
  if (["pendiente", "pagado", "en_preparacion"].includes(order.status)) {
    await updateOrderStatus(orderId, "enviado");
  }
  return { code, deadline };
}

/**
 * El comprador retira: tiene que dar el código correcto. Queda registrado
 * quién entregó, cuánto se cobró y (opcional) una foto. El pedido pasa a
 * "entregado"; el comprador después confirma "recibido" como siempre.
 */
export async function handOverAtPoint(
  orderId: string,
  point: PickupPoint,
  operatorEmail: string,
  code: string,
  collectedAmount: number,
  photoUrl: string | null
): Promise<void> {
  const order = await getOrderById(orderId);
  if (!order || order.pickupPointId !== point.id) throw new PickupError("Este pedido no es de este punto");
  if (order.pickupStatus !== "en_punto") throw new PickupError("Este pedido no está en custodia");
  if (!order.pickupCode || code.trim() !== order.pickupCode) {
    throw new PickupError("El código no coincide. Pídele al comprador el código de 4 dígitos de su seguimiento.");
  }
  const updated = await sql`
    UPDATE orders SET pickup_status = 'retirado', pickup_picked_up_at = ${nowISO()},
      pickup_delivered_by = ${operatorEmail}, pickup_collected_amount = ${collectedAmount},
      pickup_handover_photo = ${photoUrl}
    WHERE id = ${orderId} AND pickup_status = 'en_punto'
    RETURNING id
  `;
  if (updated.length === 0) throw new PickupError("Este pedido ya fue entregado");
  await updateOrderStatus(orderId, "entregado");
}

/** Nadie lo retiró a tiempo: el vendedor se lleva el paquete de vuelta. */
export async function returnToSeller(orderId: string, point: PickupPoint): Promise<void> {
  const order = await getOrderById(orderId);
  if (!order || order.pickupPointId !== point.id) throw new PickupError("Este pedido no es de este punto");
  if (order.pickupStatus !== "en_punto") throw new PickupError("Solo se puede devolver un paquete que está en custodia");
  await sql`
    UPDATE orders SET pickup_status = 'devuelto', pickup_returned_at = ${nowISO()}
    WHERE id = ${orderId} AND pickup_status = 'en_punto'
  `;
}
