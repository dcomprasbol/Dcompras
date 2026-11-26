// Reglas del Punto Dcompras (puras: sin base de datos, sirven en servidor y
// en el navegador). Ver lib/pickup.ts para el acceso a datos.
//
// Días hábiles = lunes a sábado: en Bolivia el comercio abre los sábados y
// el punto también. Solo se saltan los domingos.

export const PICKUP_STATUS_LABELS: Record<string, string> = {
  esperando_vendedor: "Esperando que el vendedor lo lleve",
  en_punto: "Listo para retirar",
  retirado: "Retirado",
  devuelto: "Devuelto al vendedor",
};

export function pickupStatusLabel(status: string | null | undefined): string {
  return (status && PICKUP_STATUS_LABELS[status]) || "—";
}

/** Suma `days` días hábiles (lunes a sábado) a `from`, al cierre del día. */
export function addBusinessDays(from: Date, days: number): Date {
  const d = new Date(from.getTime());
  let added = 0;
  while (added < days) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0) added++;
  }
  d.setHours(23, 59, 59, 0);
  return d;
}

/** Hasta cuándo tiene el vendedor para dejar el paquete (desde que se pagó). */
export function dropoffDeadline(paidAt: string | Date, dropoffDays: number): Date {
  return addBusinessDays(new Date(paidAt), dropoffDays);
}

/** Días calendario completos de atraso desde `deadline` (0 si todavía está a tiempo). */
export function daysOverdue(deadline: string | Date, now: Date = new Date()): number {
  const ms = now.getTime() - new Date(deadline).getTime();
  return ms <= 0 ? 0 : Math.ceil(ms / (24 * 60 * 60 * 1000));
}

/**
 * Lo que el encargado cobra al entregar: el servicio del punto + custodia
 * por cada día de atraso después del plazo gratis.
 */
export function amountToCollect(
  fee: number,
  storageFeePerDay: number,
  deadline: string | Date | null,
  now: Date = new Date()
): { fee: number; storage: number; overdueDays: number; total: number } {
  const overdueDays = deadline ? daysOverdue(deadline, now) : 0;
  const storage = Math.round(overdueDays * storageFeePerDay * 100) / 100;
  return { fee, storage, overdueDays, total: Math.round((fee + storage) * 100) / 100 };
}

/** Código de retiro de 4 dígitos (no empieza con 0, para que no se pierda al dictarlo). */
export function generatePickupCode(random: () => number = Math.random): string {
  return String(1000 + Math.floor(random() * 9000));
}

/** "591XXXXXXXX" para wa.me, aceptando teléfonos con o sin código de país. */
export function whatsappNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("591") && digits.length >= 11) return digits;
  return `591${digits}`;
}

// ---------- Ticket y QR del paquete ----------
//
// Cada pedido con retiro en punto tiene un ticket (token al azar, NO el id
// del pedido: con el id se abre el seguimiento público, que muestra el
// código de retiro). Hay dos QR:
//   · El del paquete (lo imprime el vendedor): /punto?t=TICKET. El encargado
//     lo escanea cuando llega el paquete y otra vez al entregarlo.
//   · El del comprador (en su seguimiento): /punto?t=TICKET&c=CODIGO. Al
//     escanearlo se completa el código de retiro solo.
// Si se escanea con la cámara normal del celular, abre /punto con ese
// paquete ya elegido.

const TICKET_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** Token del ticket: 10 caracteres sin letras ni números que se confundan. */
export function generatePickupTicket(): string {
  const bytes = new Uint8Array(10);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => TICKET_ALPHABET[b % TICKET_ALPHABET.length]).join("");
}

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.dcompras.shop").replace(/\/$/, "");

/** Lo que codifica el QR del paquete. */
export function packageQrValue(ticket: string): string {
  return `${SITE_URL}/punto?t=${ticket}`;
}

/** Lo que codifica el QR de retiro del comprador. */
export function buyerQrValue(ticket: string, code: string): string {
  return `${SITE_URL}/punto?t=${ticket}&c=${code}`;
}

/** Lee un QR de Dcompras (link completo o solo el ticket). null si no es nuestro. */
export function parsePickupQr(text: string): { ticket: string; code: string | null } | null {
  const raw = text.trim();
  if (/^[A-Z0-9]{10}$/.test(raw.toUpperCase())) return { ticket: raw.toUpperCase(), code: null };
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (!url.pathname.replace(/\/$/, "").endsWith("/punto")) return null;
  const ticket = (url.searchParams.get("t") || "").toUpperCase();
  if (!/^[A-Z0-9]{10}$/.test(ticket)) return null;
  const code = url.searchParams.get("c");
  return { ticket, code: code && /^\d{4}$/.test(code) ? code : null };
}

/** Código corto que se ve en pantalla y en el ticket: #A1B2C3. */
export function orderShortCode(orderId: string): string {
  return orderId.slice(-6).toUpperCase();
}

/** Lo que el panel del punto (y el admin) necesita de cada pedido. */
export type PickupOrderView = {
  id: string;
  code: string;
  ticket: string;
  pointId: string;
  pointName: string;
  customerName: string;
  customerPhone: string;
  storeName: string;
  storeWhatsapp: string;
  storeSlug: string;
  paid: boolean;
  paidAt: string | null;
  paymentMethod: string;
  /** Lo que pagó el comprador por los productos (no incluye el servicio del punto). */
  total: number;
  /** Hasta cuándo tiene el vendedor para dejar el paquete (si ya está pagado). */
  dropoffDeadline: string | null;
  pickupStatus: string;
  pickupFee: number | null;
  pickupDeadline: string | null;
  pickupReceivedAt: string | null;
  pickupReceivedBy: string | null;
  pickupIntakePhoto: string | null;
  pickupPickedUpAt: string | null;
  pickupDeliveredBy: string | null;
  pickupCollectedAmount: number | null;
  pickupReturnedAt: string | null;
  createdAt: string;
  items: { label: string; quantity: number }[];
};

/** Link del ticket de retiro del comprador (lo que se le manda por WhatsApp). */
export function buyerTicketPath(storeSlug: string, orderId: string): string {
  return `/${storeSlug}/pedido/${orderId}/retiro`;
}

/** Mensaje de WhatsApp para el comprador cuando su paquete ya está en el punto. */
export function buyerTicketMessage(o: {
  customerName: string;
  code: string;
  storeName: string;
  pointName: string;
  pointAddress: string;
  pointHours: string;
  ticketUrl: string;
  amount: number;
  deadline: string | null;
}): string {
  const fmtBs = (n: number) => `Bs ${n.toFixed(2).replace(".", ",")}`;
  const until = o.deadline
    ? new Date(o.deadline).toLocaleDateString("es-BO", { weekday: "long", day: "numeric", month: "long" })
    : null;
  return (
    `Hola ${o.customerName.split(" ")[0]} 👋 Tu pedido #${o.code} de ${o.storeName} ya está en el ${o.pointName}.

` +
    `🎟️ Tu ticket de retiro (con tu código y QR):
${o.ticketUrl}

` +
    `📍 ${o.pointAddress}
🕘 ${o.pointHours}
` +
    `💵 Al retirar pagas ${fmtBs(o.amount)}${until ? `. Sin costo extra hasta el ${until}` : ""}.

` +
    `Muestra el QR del ticket en el punto. No compartas tu código con nadie.`
  );
}
