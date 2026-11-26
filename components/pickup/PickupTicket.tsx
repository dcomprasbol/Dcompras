// Ticket del paquete para el Punto Dcompras: el vendedor lo imprime (o lo
// muestra en su celular) y lo pega en el paquete. El encargado escanea el QR
// al recibirlo y otra vez al entregarlo. Sin hooks: sirve en servidor y cliente.
import QrCode from "@/components/QrCode";
import { packageQrValue } from "@/lib/pickupRules";

export type TicketData = {
  code: string;
  ticket: string;
  customerName: string;
  storeName: string;
  pointName: string;
  createdAt: string;
  items: { label: string; quantity: number }[];
};

export default function PickupTicket({ t, compact = false }: { t: TicketData; compact?: boolean }) {
  const units = t.items.reduce((s, i) => s + i.quantity, 0);
  return (
    <div className="pickup-ticket mx-auto w-full max-w-[340px] rounded-2xl border-2 border-dashed border-ink/30 bg-white p-4 text-ink">
      <div className="flex items-center justify-between border-b border-ink/10 pb-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="Dcompras" className="h-5 w-auto" />
        <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
          Punto Dcompras
        </span>
      </div>

      <div className="mt-3 flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-ink/45">Pedido</p>
          <p className="font-mono text-3xl font-bold leading-none">#{t.code}</p>
          <p className="mt-2 text-[10px] font-semibold uppercase tracking-wider text-ink/45">Retira</p>
          <p className="text-base font-bold leading-tight">{t.customerName}</p>
          <p className="mt-2 text-[10px] font-semibold uppercase tracking-wider text-ink/45">Tienda</p>
          <p className="text-sm font-semibold leading-tight">{t.storeName}</p>
        </div>
        <div className="shrink-0 text-center">
          <QrCode value={packageQrValue(t.ticket)} size={compact ? 108 : 124} label={`QR del paquete #${t.code}`} />
          <p className="font-mono text-[9px] tracking-wider text-ink/50">{t.ticket}</p>
        </div>
      </div>

      {!compact && (
        <ul className="mt-3 space-y-0.5 border-t border-ink/10 pt-2 text-xs text-ink/70">
          {t.items.slice(0, 4).map((i, k) => (
            <li key={k} className="flex justify-between gap-2">
              <span className="truncate">{i.label}</span>
              <span className="shrink-0 font-semibold">×{i.quantity}</span>
            </li>
          ))}
          {t.items.length > 4 && <li className="text-ink/45">y {t.items.length - 4} más…</li>}
        </ul>
      )}

      <div className="mt-3 flex items-center justify-between rounded-lg bg-paper px-2.5 py-1.5 text-[10px] text-ink/60">
        <span>
          {t.pointName} · {units} artículo{units === 1 ? "" : "s"}
        </span>
        <span>{new Date(t.createdAt).toLocaleDateString("es-BO", { day: "numeric", month: "short" })}</span>
      </div>
      <p className="mt-2 text-center text-[10px] font-semibold uppercase tracking-wider text-ink/40">
        Pegar en el paquete · se escanea al llegar y al entregar
      </p>
    </div>
  );
}
