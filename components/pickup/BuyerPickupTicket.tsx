// Ticket de retiro del comprador: lo que le llega por WhatsApp cuando su
// paquete ya está en el Punto Dcompras. Tiene su código de 4 dígitos y el QR
// que escanea el encargado, más dónde, cuándo y cuánto paga. Sin hooks.
import Icon from "@/components/Icon";
import QrCode from "@/components/QrCode";
import { formatBs } from "@/lib/utils";
import { buyerQrValue } from "@/lib/pickupRules";

export type BuyerTicketData = {
  orderCode: string;
  customerName: string;
  storeName: string;
  status: string;
  pickupCode: string | null;
  ticket: string | null;
  deadline: string | null;
  amount: number;
  storage: number;
  overdueDays: number;
  items: { label: string; quantity: number }[];
  point: { name: string; address: string; city: string; reference: string | null; hours: string; lat: number; lng: number };
};

function fmtDate(value: string) {
  return new Date(value).toLocaleDateString("es-BO", { weekday: "long", day: "numeric", month: "long" });
}

export default function BuyerPickupTicket({ t }: { t: BuyerTicketData }) {
  const ready = t.status === "en_punto" && t.pickupCode && t.ticket;
  return (
    <div className="mx-auto w-full max-w-[360px] overflow-hidden rounded-3xl bg-white text-ink shadow-[0_24px_60px_-30px_rgba(20,16,42,0.45)]">
      <div className="bg-ink px-5 pb-5 pt-4 text-white">
        <div className="flex items-center justify-between">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-light.png" alt="Dcompras" className="h-5 w-auto" />
          <span className="rounded-full bg-jade-500 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
            Ticket de retiro
          </span>
        </div>
        <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-white/50">Pedido</p>
        <p className="font-mono text-3xl font-bold leading-none">#{t.orderCode}</p>
        <p className="mt-2 text-sm text-white/80">
          {t.customerName} · {t.storeName}
        </p>
      </div>

      {/* Borde de ticket */}
      <div className="relative h-0 border-t-2 border-dashed border-ink/15">
        <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-paper" />
        <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-paper" />
      </div>

      <div className="px-5 py-5 text-center">
        {ready ? (
          <>
            <p className="text-sm font-semibold text-jade-700">
              <Icon name="check" mono className="mr-1 h-4 w-4" />
              Tu pedido ya está en el punto
            </p>
            <QrCode value={buyerQrValue(t.ticket!, t.pickupCode!)} size={188} className="mx-auto mt-3" label="QR de retiro" />
            <p className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-ink/40">Código de retiro</p>
            <p className="font-mono text-4xl font-bold tracking-[0.35em] text-ink">{t.pickupCode}</p>
            <p className="mt-1 text-xs text-ink/50">Muestra el QR en el punto o dicta el código. No lo compartas.</p>
          </>
        ) : t.status === "esperando_vendedor" ? (
          <>
            <p className="text-sm font-semibold text-ink">Tu pedido todavía no llegó al punto</p>
            <p className="mt-1 text-xs text-ink/55">
              La tienda lo va a dejar pronto. Cuando llegue, aquí aparecen tu código y tu QR de retiro.
            </p>
          </>
        ) : t.status === "retirado" ? (
          <p className="text-sm font-semibold text-jade-700">
            <Icon name="check" mono className="mr-1 h-4 w-4" />
            Ya retiraste este pedido. ¡Gracias!
          </p>
        ) : (
          <p className="text-sm text-ink/70">
            Este pedido no se retiró a tiempo y volvió a la tienda. Escríbele a la tienda para coordinar.
          </p>
        )}
      </div>

      <dl className="space-y-3 border-t border-ink/10 px-5 py-4 text-sm">
        <div className="flex gap-3">
          <Icon name="pin" className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink/40">Dónde</dt>
            <dd className="font-semibold">{t.point.name}</dd>
            <dd className="text-xs text-ink/60">
              {t.point.address}, {t.point.city}
              {t.point.reference ? ` · ${t.point.reference}` : ""}
            </dd>
          </div>
        </div>
        <div className="flex gap-3">
          <Icon name="clock" className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink/40">Horario</dt>
            <dd className="text-xs text-ink/70">{t.point.hours}</dd>
          </div>
        </div>
        {(t.status === "en_punto" || t.status === "esperando_vendedor") && (
          <div className="flex gap-3">
            <Icon name="wallet" className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink/40">Pagas al retirar</dt>
              <dd className="font-semibold">{formatBs(t.amount)}</dd>
              <dd className="text-xs text-ink/60">
                {t.storage > 0
                  ? `Servicio + custodia por ${t.overdueDays} día${t.overdueDays === 1 ? "" : "s"} de atraso`
                  : t.deadline
                    ? `Sin costo extra hasta el ${fmtDate(t.deadline)}`
                    : "Servicio de retiro. Tus productos ya están pagados."}
              </dd>
            </div>
          </div>
        )}
      </dl>

      <ul className="mx-5 mb-4 space-y-0.5 rounded-xl bg-paper px-3 py-2 text-xs text-ink/70">
        {t.items.map((i, k) => (
          <li key={k} className="flex justify-between gap-2">
            <span className="truncate">{i.label}</span>
            <span className="font-semibold text-ink">×{i.quantity}</span>
          </li>
        ))}
      </ul>

      {(t.status === "en_punto" || t.status === "esperando_vendedor") && (
        <a
          href={`https://www.google.com/maps?q=${t.point.lat},${t.point.lng}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mx-5 mb-5 block rounded-xl bg-ink px-4 py-3 text-center text-sm font-bold text-white"
        >
          Cómo llegar
        </a>
      )}
    </div>
  );
}
