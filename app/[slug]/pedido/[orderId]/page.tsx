import { getStoreBySlug, getOrderById } from "@/lib/repo";
import { notFound } from "next/navigation";
import Link from "next/link";
import { formatBs, deliveryTypeLabel } from "@/lib/utils";
import { calculateCommission } from "@/lib/commission";
import { getPaymentStatus, isInfinityConfigured, normalizeQrImage } from "@/lib/infinityPayments";
import { getCurrentUser } from "@/lib/auth";
import RevealOnScroll from "@/components/landing/RevealOnScroll";
import ConfirmReceivedButton from "@/components/ConfirmReceivedButton";
import PaymentStatusPoller from "@/components/PaymentStatusPoller";
import ReportButton from "@/components/ReportButton";
import PaymentReceiptUpload from "@/components/PaymentReceiptUpload";
import PickupStatusCard from "@/components/PickupStatusCard";
import { ensurePickupTicket, getPickupPoint } from "@/lib/pickup";
import Icon, { Rating } from "@/components/Icon";

export const dynamic = "force-dynamic";

const STEPS = [
  { key: "confirmado", label: "Confirmado" },
  { key: "en_preparacion", label: "En preparación" },
  { key: "enviado", label: "Enviado" },
  { key: "entregado", label: "Entregado" },
  { key: "recibido", label: "Recibido" },
] as const;

function stepIndex(status: string): number {
  if (status === "recibido") return 4;
  if (status === "entregado") return 3;
  if (status === "enviado") return 2;
  if (status === "en_preparacion") return 1;
  return 0; // pendiente o pagado
}

function formatEstimatedDelivery(value: string): string {
  // yyyy-mm-dd guardado tal cual lo eligió el vendedor — lo parseamos como
  // fecha local (no UTC) para que no se corra un día según el huso horario.
  const [y, m, d] = value.split("-").map(Number);
  if (!y || !m || !d) return value;
  return new Date(y, m - 1, d).toLocaleDateString("es-BO", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

export default async function OrderTrackingPage({
  params,
}: {
  params: { slug: string; orderId: string };
}) {
  const store = await getStoreBySlug(params.slug);
  if (!store) notFound();

  const order = await getOrderById(params.orderId);
  if (!order || order.storeId !== store.id) notFound();

  const code = order.id.slice(-6).toUpperCase();
  const currentStep = stepIndex(order.status);
  const whatsappMsg = encodeURIComponent(
    `Hola, te escribo por mi pedido #${code} en ${store.name}.`
  );

  // Mismo cálculo que el checkout (lib/commission.ts): si el QR lo procesó
  // Dcompras, lo que se cobra/cobró es el precio del vendedor + comisión.
  // infinity_order_id ya queda guardado desde que se genera el QR, antes de
  // que se confirme el pago, así que esto se ve igual antes y después de
  // pagar.
  const processedByDcompras =
    order.paymentMethod === "qr" && (Boolean(order.infinityOrderId) || Boolean(order.sipIdQr));
  const { commissionAmount, totalToCharge } = calculateCommission(order.total, processedByDcompras, order.commissionPayer);

  // El QR nunca se guardó en la base (ver createOrderWithItems /
  // updateOrderInfinityInfo): solo vivía en la pantalla de "pedido
  // recibido" del checkout, así que si el comprador refrescaba o volvía más
  // tarde lo perdía por completo — el bug que estamos arreglando acá. Ahora,
  // mientras el pedido siga pendiente, lo volvemos a pedir en vivo a
  // Infinity con el id que sí guardamos, cada vez que se entra a esta
  // página (el timeout evita que un proveedor caído trabe la carga).
  let liveQrImage: string | null = null;
  let qrFetchFailed = false;
  const pendingQr = order.status === "pendiente" && order.paymentMethod === "qr";
  if (pendingQr && order.infinityOrderId && isInfinityConfigured()) {
    try {
      const result = await Promise.race([
        getPaymentStatus(order.infinityOrderId),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), 6000)),
      ]);
      liveQrImage = normalizeQrImage(result.qrImageBase64 ?? null);
      if (!liveQrImage) qrFetchFailed = true;
    } catch (err) {
      console.error(`No se pudo obtener el QR en vivo del pedido ${order.id}:`, err);
      qrFetchFailed = true;
    }
  }
  // Pago coordinado: QR sin cobro automático. El comprador le paga al QR
  // que la tienda le pasa por WhatsApp, con un monto de centavos únicos y el
  // código del pedido en la glosa, y después sube su comprobante.
  const coordinated = pendingQr && !processedByDcompras;
  const amountToPay = coordinated && order.paymentAmountUnique ? order.paymentAmountUnique : totalToCharge;
  const whatsappOrderMsg = encodeURIComponent(
    coordinated
      ? `Hola, hice el pedido #${code} en ${store.name} por ${formatBs(amountToPay)}. Mi nombre es ${order.customerName}. ¿Me pasas tu QR para pagar? Pondré "${code}" en la glosa.`
      : `Hola, hice un pedido #${code} por ${formatBs(totalToCharge)} en ${store.name}. Mi nombre es ${order.customerName}.`
  );
  const pickupPoint = order.pickupPointId ? await getPickupPoint(order.pickupPointId) : null;
  const pickupTicket = pickupPoint ? order.pickupTicket ?? (await ensurePickupTicket(order.id)) : null;

  // Este pedido no quedó atado a ninguna cuenta (compró como invitado) — lo
  // invitamos a crear una así el próximo pedido (en esta tienda o en
  // cualquier otra de Dcompras) queda guardado solo, sin depender de este
  // link o de buscar por teléfono en /mi-pedido. Si ya está logueado (otra
  // pestaña, otra sesión) no tiene sentido mostrárselo.
  const showSignupNudge = !order.buyerId && !(await getCurrentUser());

  return (
    <div className="mx-auto max-w-2xl px-5 py-10 md:px-8">
      <PaymentStatusPoller
        slug={params.slug}
        orderId={order.id}
        status={order.status}
        paymentMethod={order.paymentMethod}
      />
      {pendingQr && (
        <RevealOnScroll className="mb-6 border border-amber-200 bg-amber-50 px-4 py-4 text-center">
          <div className="flex items-center justify-center gap-2 text-sm font-medium text-amber-700">
            <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-500" />
            </span>
            Esperando confirmación de tu pago. Esta página se actualiza sola.
          </div>
          {liveQrImage ? (
            <div className="mt-3">
              <p className="mb-2 text-sm font-medium text-ink/70">Escanea el QR para pagar:</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={liveQrImage}
                alt="QR de pago"
                className="mx-auto h-56 w-56 border border-ink/10 bg-white object-contain"
              />
            </div>
          ) : qrFetchFailed ? (
            <p className="mt-3 text-xs text-amber-700">
              No pudimos cargar el QR en este momento. Actualiza la página o pídele el QR a la
              tienda por WhatsApp.
            </p>
          ) : coordinated ? (
            <div className="mt-3 text-left">
              <p className="text-center text-xs text-amber-700">
                Pídele el QR a la tienda por WhatsApp y paga así, para que encuentre tu pago al instante:
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                <div className="border border-amber-200 bg-white p-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-ink/40">Monto exacto</p>
                  <p className="font-mono text-lg font-bold text-ink">{formatBs(amountToPay)}</p>
                </div>
                <div className="border border-amber-200 bg-white p-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-ink/40">En la glosa escribe</p>
                  <p className="font-mono text-lg font-bold text-ink">{code}</p>
                </div>
              </div>
              <PaymentReceiptUpload
                slug={params.slug}
                orderId={order.id}
                alreadyUploaded={Boolean(order.paymentReceiptAt)}
              />
            </div>
          ) : (
            <p className="mt-3 text-xs text-amber-700">
              La tienda te va a escribir por WhatsApp para coordinar el pago.
            </p>
          )}
          {store.whatsapp && (
            <a
              href={`https://wa.me/591${store.whatsapp.replace(/\D/g, "")}?text=${whatsappOrderMsg}`}
              target="_blank"
              className="btn-editorial mt-4 flex bg-green-500 text-white border-green-500"
            >
              Avisar por WhatsApp
            </a>
          )}
        </RevealOnScroll>
      )}
      <RevealOnScroll>
        <span className="tag-editorial store-accent-bg">Seguimiento de pedido</span>
        <h1 className="mt-4 font-impact text-3xl uppercase leading-[0.95] text-ink md:text-4xl">
          Pedido #{code}
        </h1>
        <p className="mt-2 text-sm text-ink/50">
          {new Date(order.createdAt).toLocaleDateString("es-BO", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}{" "}
          · {store.name}
        </p>
      </RevealOnScroll>

      {/* Línea de tiempo: 5 pasos fijos, sin importar si el pago fue por QR
          o contra entrega — lo único que cambia es qué tan lejos llegó.
          Animada para que se sienta "viva": el paso actual pulsa, los
          pasos ya completados hacen pop al aparecer, y la línea entre dos
          pasos completados se dibuja de izquierda a derecha en vez de
          aparecer ya llena. */}
      <RevealOnScroll delay={80} className="mt-10">
        <div className="flex items-start">
          {STEPS.map((step, i) => (
            <div key={step.key} className="flex flex-1 items-center last:flex-none">
              <div className="flex flex-col items-center">
                <div className="relative flex h-8 w-8 shrink-0 items-center justify-center">
                  {i === currentStep && (
                    <span
                      className="store-accent-bg absolute inset-0 animate-ping opacity-60"
                      aria-hidden="true"
                    />
                  )}
                  <div
                    className={`relative flex h-8 w-8 items-center justify-center border text-xs font-bold ${
                      i <= currentStep
                        ? "store-accent-bg border-transparent"
                        : "border-ink/15 bg-white text-ink/30"
                    } ${i < currentStep ? "animate-pop" : ""}`}
                    style={i < currentStep ? { animationDelay: `${i * 150}ms` } : undefined}
                  >
                    {i < currentStep ? <Icon name="check" mono className="h-4 w-4" /> : i + 1}
                  </div>
                </div>
                <p
                  className={`mt-2 max-w-[5.5rem] text-center text-[11px] font-semibold uppercase tracking-wide ${
                    i <= currentStep ? "text-ink" : "text-ink/35"
                  }`}
                >
                  {step.label}
                </p>
              </div>
              {i < STEPS.length - 1 && (
                <div className="mx-1 h-[2px] flex-1 overflow-hidden bg-ink/10">
                  {i < currentStep && (
                    <div
                      className="store-accent-bg h-full origin-left animate-grow-x"
                      style={{ animationDelay: `${i * 150 + 200}ms` }}
                    />
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </RevealOnScroll>

      {pickupPoint && order.pickupStatus && (
        <RevealOnScroll delay={100} className="mt-8">
          <PickupStatusCard
            point={{
              name: pickupPoint.name,
              address: pickupPoint.address,
              city: pickupPoint.city,
              reference: pickupPoint.reference,
              hours: pickupPoint.hours,
              lat: pickupPoint.lat,
              lng: pickupPoint.lng,
            }}
            status={order.pickupStatus}
            code={order.pickupCode}
            ticket={pickupTicket}
            deadline={order.pickupDeadline}
            fee={order.pickupFee ?? pickupPoint.fee}
            storageFeePerDay={pickupPoint.storageFeePerDay}
            pickedUpAt={order.pickupPickedUpAt}
            ticketHref={`/${params.slug}/pedido/${order.id}/retiro`}
          />
        </RevealOnScroll>
      )}

      {order.status === "recibido" && order.receivedAt && (
        <RevealOnScroll delay={120} className="mt-8">
          <p className="border border-jade-500 bg-jade-50 px-4 py-3 text-center text-sm font-semibold text-jade-700">
            Recibido el{" "}
            {new Date(order.receivedAt).toLocaleDateString("es-BO", {
              day: "numeric",
              month: "long",
            })}
          </p>
          {order.rating && (
            <p className="mt-2 flex justify-center text-ink">
              <Rating value={order.rating} />
            </p>
          )}
        </RevealOnScroll>
      )}

      {order.status === "entregado" && order.deliveredAt && (
        <RevealOnScroll delay={120} className="mt-8">
          <p className="border border-ink/10 bg-white px-4 py-3 text-center text-sm font-semibold text-ink/70">
            El vendedor marcó tu pedido como entregado el{" "}
            {new Date(order.deliveredAt).toLocaleDateString("es-BO", {
              day: "numeric",
              month: "long",
            })}
          </p>
        </RevealOnScroll>
      )}

      {order.status === "enviado" && order.estimatedDelivery && (
        <RevealOnScroll delay={120} className="mt-8 border border-ink/10 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink/40">
            Llega estimado el
          </p>
          <p className="mt-1 font-impact text-lg uppercase text-ink">
            {formatEstimatedDelivery(order.estimatedDelivery)}
          </p>
        </RevealOnScroll>
      )}

      {order.status === "entregado" && (
        <RevealOnScroll delay={160} className="mt-6">
          <ConfirmReceivedButton slug={params.slug} orderId={order.id} />
          <p className="mt-2 text-center text-xs text-ink/40">
            Confírmalo apenas te llegue, así el vendedor sabe que todo salió bien.
          </p>
        </RevealOnScroll>
      )}

      <RevealOnScroll delay={200} className="mt-10 border border-ink/10 bg-white">
        <div className="border-b border-ink/10 p-4">
          <span className="section-mark mb-2 text-ink" aria-hidden="true" />
          <h2 className="font-impact text-sm uppercase tracking-tight text-ink">Tu pedido</h2>
        </div>
        <div className="space-y-1 p-4 text-sm text-ink/70">
          {order.items.map((item) => (
            <p key={item.id}>
              {item.quantity}x {item.label} · {formatBs(item.unitPrice * item.quantity)}
            </p>
          ))}
        </div>
        <div className="border-t border-ink/10 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-ink/70">Total</span>
            <span className="font-mono text-base font-bold text-ink">{formatBs(totalToCharge)}</span>
          </div>
          {commissionAmount > 0 && totalToCharge > order.total && (
            <p className="mt-1 text-xs text-ink/50">
              Incluye {formatBs(commissionAmount)} de pago verificado (confirmación automática de tu pago)
            </p>
          )}
        </div>
        <div className="border-t border-ink/10 p-4 text-sm text-ink/60">
          <p>
            {deliveryTypeLabel(order.deliveryType)}: {order.customerAddress}
          </p>
          <p className="mt-1 text-xs text-ink/40">
            Pago: {order.paymentMethod === "qr" ? "QR" : "Contra entrega"}
          </p>
        </div>
      </RevealOnScroll>

      {showSignupNudge && (
        <RevealOnScroll delay={220} className="mt-6">
          <div className="store-accent-soft-bg flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
            <p className="store-accent-text">
              <Icon name="spark" className="mr-1.5 h-4 w-4" />Creá tu cuenta gratis: guardás este pedido y los que vengan, sin buscar por
              teléfono cada vez.
            </p>
            <Link
              href={`/login?mode=signup&next=${encodeURIComponent(`/${params.slug}/pedido/${order.id}`)}`}
              className="store-accent-text font-semibold underline underline-offset-2"
            >
              Crear cuenta →
            </Link>
          </div>
        </RevealOnScroll>
      )}

      {store.whatsapp && (
        <RevealOnScroll delay={240} className="mt-6 text-center">
          <a
            href={`https://wa.me/591${store.whatsapp.replace(/\D/g, "")}?text=${whatsappMsg}`}
            target="_blank"
            className="nav-sweep text-sm font-semibold text-ink/60 hover:text-ink"
          >
            ¿Alguna duda? Escríbele a {store.name} por WhatsApp →
          </a>
        </RevealOnScroll>
      )}

      {/* El vendedor es quien responde por la calidad/entrega de este
          pedido (así lo aclaran los Términos y Condiciones) — esto es para
          que la plataforma se entere si hace falta intervenir. */}
      <RevealOnScroll delay={260} className="mt-4 text-center">
        <ReportButton slug={params.slug} type="order" orderId={order.id} label="¿Problema con este pedido? Reportalo" />
      </RevealOnScroll>
    </div>
  );
}
