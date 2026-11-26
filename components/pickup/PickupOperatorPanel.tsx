"use client";

// Panel del encargado del Punto Dcompras, pensado para el celular en el
// mostrador. Cada venta tiene un ticket con QR pegado en el paquete:
//   1. Por llegar: el vendedor trae el paquete → se escanea su QR → foto
//      obligatoria → queda en el almacén.
//   2. En almacén: viene el comprador → se escanea el QR del paquete (o el de
//      retiro del comprador) → código de 4 dígitos → se cobra el servicio →
//      entregado. Si se pasó el plazo, se puede devolver al vendedor.
//   3. Entregados: lo entregado o devuelto en los últimos 30 días.
// El encargado NUNCA ve el código de retiro: lo da el comprador (dictado o
// en el QR de su seguimiento), así nadie retira un paquete ajeno.
//
// Con `demo` el panel funciona con datos de ejemplo y no toca la base
// (/punto/demo, para mostrarlo en presentaciones).

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Icon from "@/components/Icon";
import QrScanner from "@/components/pickup/QrScanner";
import PickupTicket from "@/components/pickup/PickupTicket";
import { fileToResizedDataUrl, formatBs } from "@/lib/utils";
import {
  addBusinessDays,
  amountToCollect,
  daysOverdue,
  buyerTicketMessage,
  buyerTicketPath,
  parsePickupQr,
  whatsappNumber,
  type PickupOrderView,
} from "@/lib/pickupRules";

export type OperatorPoint = {
  id: string;
  name: string;
  city: string;
  address: string;
  hours: string;
  fee: number;
  freeDays?: number;
  storageFeePerDay: number;
};

type Tab = "llegar" | "almacen" | "entregados";
type Modal =
  | { kind: "receive"; order: PickupOrderView }
  | { kind: "handover"; order: PickupOrderView; presetCode?: string }
  | { kind: "ticket"; order: PickupOrderView }
  | null;
type Toast = { msg: string; tone: "ok" | "error" } | null;

function fmt(iso: string) {
  return new Date(iso).toLocaleString("es-BO", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

function isToday(iso: string | null) {
  if (!iso) return false;
  const d = new Date(iso);
  const n = new Date();
  return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
}

export default function PickupOperatorPanel({
  points,
  email,
  initialScan,
  demo,
}: {
  points: OperatorPoint[];
  email: string;
  initialScan?: string | null;
  demo?: { orders: PickupOrderView[]; codes: Record<string, string> };
}) {
  const [pointId, setPointId] = useState(points[0]?.id ?? "");
  const point = points.find((p) => p.id === pointId) ?? points[0];
  const [orders, setOrders] = useState<PickupOrderView[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("llegar");
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState<Modal>(null);
  const [scanning, setScanning] = useState(false);
  const [toast, setToast] = useState<Toast>(null);
  const pendingScan = useRef(initialScan ?? null);

  const load = useCallback(async () => {
    if (!pointId) return;
    setLoading(true);
    if (demo) {
      setOrders((prev) => (prev.length ? prev : demo.orders.filter((o) => o.pointId === pointId)));
    } else {
      const d = await fetch(`/api/punto/${pointId}/orders`).then((r) => r.json()).catch(() => ({}));
      setOrders(d.orders || []);
    }
    setLoading(false);
  }, [pointId, demo]);

  useEffect(() => {
    load();
  }, [load]);

  const showToast = useCallback((msg: string, tone: "ok" | "error" = "ok") => {
    setToast({ msg, tone });
    setTimeout(() => setToast(null), 3800);
  }, []);

  /** wa.me con el ticket de retiro para el comprador. */
  const ticketWhatsapp = useCallback(
    (o: PickupOrderView, deadline: string | null) => {
      if (!point) return "#";
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const ticketUrl = demo
        ? `${origin}/punto/demo?vista=ticket&pedido=${o.code}`
        : `${origin}${buyerTicketPath(o.storeSlug, o.id)}`;
      const due = amountToCollect(o.pickupFee ?? point.fee, point.storageFeePerDay, deadline);
      const text = buyerTicketMessage({
        customerName: o.customerName,
        code: o.code,
        storeName: o.storeName,
        pointName: point.name,
        pointAddress: `${point.address}, ${point.city}`,
        pointHours: point.hours,
        ticketUrl,
        amount: due.total,
        deadline: due.overdueDays > 0 ? null : deadline,
      });
      return `https://wa.me/${whatsappNumber(o.customerPhone)}?text=${encodeURIComponent(text)}`;
    },
    [point, demo]
  );

  const byTab = useMemo(() => {
    const q = query.trim().toUpperCase().replace("#", "");
    const match = (o: PickupOrderView) =>
      !q ||
      o.code.includes(q) ||
      o.customerName.toUpperCase().includes(q) ||
      o.storeName.toUpperCase().includes(q) ||
      o.items.some((i) => i.label.toUpperCase().includes(q));
    const done = orders
      .filter((o) => (o.pickupStatus === "retirado" || o.pickupStatus === "devuelto") && match(o))
      .sort((a, b) =>
        (b.pickupPickedUpAt ?? b.pickupReturnedAt ?? "").localeCompare(a.pickupPickedUpAt ?? a.pickupReturnedAt ?? "")
      );
    return {
      llegar: orders.filter((o) => o.pickupStatus === "esperando_vendedor" && match(o)),
      almacen: orders.filter((o) => o.pickupStatus === "en_punto" && match(o)),
      entregados: done,
    };
  }, [orders, query]);

  const stats = useMemo(
    () => ({
      llegar: orders.filter((o) => o.pickupStatus === "esperando_vendedor").length,
      almacen: orders.filter((o) => o.pickupStatus === "en_punto").length,
      vencidos: orders.filter((o) => o.pickupStatus === "en_punto" && o.pickupDeadline && daysOverdue(o.pickupDeadline) > 0)
        .length,
      hoy: orders.filter((o) => o.pickupStatus === "retirado" && isToday(o.pickupPickedUpAt)).length,
      cobradoHoy: orders
        .filter((o) => o.pickupStatus === "retirado" && isToday(o.pickupPickedUpAt))
        .reduce((s, o) => s + (o.pickupCollectedAmount ?? 0), 0),
    }),
    [orders]
  );

  /** Lo que pasa al escanear (o escribir) un código. */
  const handleScan = useCallback(
    (text: string) => {
      setScanning(false);
      const parsed = parsePickupQr(text);
      const typed = text.trim().toUpperCase().replace("#", "");
      const order = parsed
        ? orders.find((o) => o.ticket === parsed.ticket)
        : orders.find((o) => o.code === typed);
      if (!order) {
        showToast(
          parsed || /^[A-Z0-9]{6}$/.test(typed)
            ? "Ese paquete no es de este punto (o ya salió hace más de 30 días)."
            : "Ese QR no es de un paquete de Dcompras.",
          "error"
        );
        return;
      }
      setQuery("");
      if (order.pickupStatus === "esperando_vendedor") {
        setTab("llegar");
        if (!order.paid && order.paymentMethod === "qr") {
          showToast(`#${order.code} todavía no está pagado: no lo recibas.`, "error");
          return;
        }
        setModal({ kind: "receive", order });
      } else if (order.pickupStatus === "en_punto") {
        setTab("almacen");
        setModal({ kind: "handover", order, presetCode: parsed?.code ?? undefined });
      } else {
        setTab("entregados");
        showToast(
          order.pickupStatus === "retirado"
            ? `#${order.code} ya se entregó${order.pickupPickedUpAt ? ` el ${fmt(order.pickupPickedUpAt)}` : ""}.`
            : `#${order.code} ya se devolvió al vendedor.`,
          "error"
        );
      }
    },
    [orders, showToast]
  );

  // Si se abrió /punto?t=... (QR escaneado con la cámara del celular).
  useEffect(() => {
    if (!loading && pendingScan.current) {
      const text = pendingScan.current;
      pendingScan.current = null;
      handleScan(text);
    }
  }, [loading, handleScan]);

  function patch(id: string, p: Partial<PickupOrderView>) {
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, ...p } : o)));
  }

  async function doReturn(o: PickupOrderView) {
    if (!window.confirm(`¿El vendedor de ${o.storeName} ya se llevó el paquete #${o.code}?`)) return;
    if (demo) {
      patch(o.id, { pickupStatus: "devuelto", pickupReturnedAt: new Date().toISOString() });
      return showToast(`#${o.code} devuelto al vendedor`);
    }
    const res = await fetch(`/api/punto/${pointId}/orders/${o.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "return" }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) return showToast(d.error || "No se pudo registrar", "error");
    showToast(`#${o.code} devuelto al vendedor`);
    load();
  }

  if (!point) return null;

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: "llegar", label: "Por llegar", count: byTab.llegar.length },
    { key: "almacen", label: "En almacén", count: byTab.almacen.length },
    { key: "entregados", label: "Entregados", count: byTab.entregados.length },
  ];

  return (
    <div className="mx-auto max-w-2xl px-4 pb-16 pt-4">
      {/* Punto + resumen */}
      <div className="rounded-3xl bg-ink p-4 text-white">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-jade-400">Punto Dcompras</p>
            {points.length > 1 ? (
              <select
                value={pointId}
                onChange={(e) => {
                  setOrders([]);
                  setPointId(e.target.value);
                }}
                className="mt-1 w-full rounded-lg bg-white/10 px-2 py-1.5 text-base font-bold text-white"
              >
                {points.map((p) => (
                  <option key={p.id} value={p.id} className="text-ink">
                    {p.name} · {p.city}
                  </option>
                ))}
              </select>
            ) : (
              <p className="mt-0.5 text-lg font-bold leading-tight">{point.name}</p>
            )}
            <p className="mt-0.5 text-xs text-white/60">
              {point.address}, {point.city} · {point.hours}
            </p>
          </div>
          {demo && (
            <span className="shrink-0 rounded-full bg-white/10 px-2 py-1 text-[10px] font-semibold text-white/70">
              Demostración
            </span>
          )}
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <Stat label="Por llegar" value={stats.llegar} active={tab === "llegar"} onClick={() => setTab("llegar")} />
          <Stat
            label="En almacén"
            value={stats.almacen}
            sub={stats.vencidos > 0 ? `${stats.vencidos} vencido${stats.vencidos === 1 ? "" : "s"}` : undefined}
            alert
            active={tab === "almacen"}
            onClick={() => setTab("almacen")}
          />
          <Stat
            label="Entregados hoy"
            value={stats.hoy}
            sub={stats.cobradoHoy > 0 ? `${formatBs(stats.cobradoHoy)} cobrado` : undefined}
            active={tab === "entregados"}
            onClick={() => setTab("entregados")}
          />
        </div>
        <p className="mt-3 text-[11px] text-white/40">Encargado: {email}</p>
      </div>

      {/* Escanear */}
      <button
        type="button"
        onClick={() => setScanning(true)}
        className="mt-4 flex w-full items-center justify-center gap-2.5 rounded-2xl bg-jade-500 px-4 py-4 text-base font-bold text-white shadow-[0_12px_30px_-12px_rgba(16,185,129,0.8)] active:scale-[0.99]"
      >
        <Icon name="qr" mono className="h-6 w-6" />
        Escanear QR del paquete
      </button>
      <p className="mt-1.5 text-center text-[11px] text-ink/45">
        Al recibirlo del vendedor y al entregarlo al comprador.
      </p>

      {/* Buscar */}
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Buscar por código (#A1B2C3), cliente, tienda o producto"
        className="mt-4 w-full rounded-xl border border-ink/15 bg-white px-3 py-3 text-sm"
      />

      {/* Pestañas */}
      <div className="mt-3 grid grid-cols-3 gap-1 rounded-2xl border border-ink/5 bg-white p-1 shadow-sm">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-xl py-2.5 text-sm font-semibold transition ${tab === t.key ? "bg-ink text-white" : "text-ink/60"}`}
          >
            {t.label}
            {t.count > 0 && <span className={`ml-1 ${tab === t.key ? "text-jade-400" : "text-ink/40"}`}>({t.count})</span>}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-2.5">
        {loading && <p className="text-sm text-ink/50">Cargando...</p>}

        {!loading && tab === "llegar" && (
          <>
            <p className="text-xs text-ink/50">
              Los vendedores tienen que traer estos paquetes con su ticket pegado. Escanea el QR, revisa que esté cerrado y
              saca una foto.
            </p>
            {byTab.llegar.length === 0 && <Empty text="No hay paquetes por llegar." />}
            {byTab.llegar.map((o) => (
              <OrderCard key={o.id} order={o} onTicket={() => setModal({ kind: "ticket", order: o })}>
                {o.paid || o.paymentMethod !== "qr" ? (
                  <button
                    type="button"
                    onClick={() => setModal({ kind: "receive", order: o })}
                    className="w-full rounded-xl bg-ink px-4 py-3 text-sm font-bold text-white"
                  >
                    <Icon name="box" mono className="mr-1.5 h-4 w-4" />
                    Recibir paquete
                  </button>
                ) : (
                  <p className="rounded-xl bg-amber-50 px-3 py-2 text-center text-xs font-semibold text-amber-800">
                    Todavía no está pagado: no lo recibas.
                  </p>
                )}
              </OrderCard>
            ))}
          </>
        )}

        {!loading && tab === "almacen" && (
          <>
            <p className="text-xs text-ink/50">
              Cuando venga el comprador: escanea el QR del paquete y pídele su código de 4 dígitos (o escanea el QR de su
              seguimiento).
            </p>
            {byTab.almacen.length === 0 && <Empty text="No hay paquetes en el almacén." />}
            {byTab.almacen.map((o) => {
              const due = amountToCollect(o.pickupFee ?? point.fee, point.storageFeePerDay, o.pickupDeadline);
              const overdue = o.pickupDeadline ? daysOverdue(o.pickupDeadline) : 0;
              return (
                <OrderCard key={o.id} order={o} onTicket={() => setModal({ kind: "ticket", order: o })}>
                  <div
                    className={`mb-2 flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs ${
                      overdue > 0 ? "bg-coral-50 text-coral-600" : "bg-paper text-ink/60"
                    }`}
                  >
                    <span>
                      {o.pickupDeadline &&
                        (overdue > 0
                          ? `Venció hace ${overdue} día${overdue === 1 ? "" : "s"} · custodia ${formatBs(due.storage)}`
                          : `Retiro gratis hasta ${fmt(o.pickupDeadline)}`)}
                    </span>
                    <span className="shrink-0 font-bold text-ink">Cobrar {formatBs(due.total)}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <a
                      href={ticketWhatsapp(o, o.pickupDeadline)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-xl border border-green-500 px-3 py-2.5 text-center text-xs font-bold text-green-700"
                    >
                      Enviar ticket por WhatsApp
                    </a>
                    <button
                      type="button"
                      onClick={() => setModal({ kind: "handover", order: o })}
                      className="rounded-xl bg-ink px-3 py-2.5 text-xs font-bold text-white"
                    >
                      Entregar
                    </button>
                  </div>
                  {overdue > 0 && (
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <a
                        href={`https://wa.me/${whatsappNumber(o.storeWhatsapp)}?text=${encodeURIComponent(
                          `Hola, el pedido #${o.code} (${o.customerName}) no se retiró a tiempo del ${point.name}. Puedes pasar a recogerlo en ${point.address} (${point.hours}).`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-xl border border-ink/15 px-3 py-2 text-center text-xs font-semibold text-ink/70"
                      >
                        Avisar al vendedor
                      </a>
                      <button
                        type="button"
                        onClick={() => doReturn(o)}
                        className="rounded-xl border border-coral-500 px-3 py-2 text-xs font-semibold text-coral-600"
                      >
                        Devuelto al vendedor
                      </button>
                    </div>
                  )}
                </OrderCard>
              );
            })}
          </>
        )}

        {!loading && tab === "entregados" && (
          <>
            <p className="text-xs text-ink/50">Lo que salió del punto en los últimos 30 días.</p>
            {byTab.entregados.length === 0 && <Empty text="Todavía no se entregó ningún paquete." />}
            {byTab.entregados.map((o) => (
              <OrderCard key={o.id} order={o}>
                {o.pickupStatus === "retirado" ? (
                  <p className="flex items-center justify-between gap-2 rounded-xl bg-jade-50 px-3 py-2 text-xs text-jade-700">
                    <span>
                      <Icon name="check" mono className="mr-1 h-3.5 w-3.5" />
                      Entregado {o.pickupPickedUpAt ? fmt(o.pickupPickedUpAt) : ""}
                      {o.pickupDeliveredBy ? ` por ${o.pickupDeliveredBy.split("@")[0]}` : ""}
                    </span>
                    <span className="shrink-0 font-bold">Cobrado {formatBs(o.pickupCollectedAmount ?? 0)}</span>
                  </p>
                ) : (
                  <p className="rounded-xl bg-paper px-3 py-2 text-xs text-ink/60">
                    Devuelto al vendedor {o.pickupReturnedAt ? fmt(o.pickupReturnedAt) : ""}
                  </p>
                )}
              </OrderCard>
            ))}
          </>
        )}
      </div>

      <AnimatePresence>
        {modal && (
          <ActionModal
            key={modal.order.id + modal.kind}
            modal={modal}
            point={point}
            demo={demo}
            onClose={() => setModal(null)}
            ticketWhatsapp={ticketWhatsapp}
            onChanged={(p) => {
              if (demo && p) patch(modal.order.id, p);
              else load();
            }}
            onDone={(msg, p) => {
              setModal(null);
              showToast(msg);
              if (demo && p) patch(modal.order.id, p);
              else load();
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {scanning && (
          <QrScanner
            title="Paquete que llega o que sale"
            hint="Apunta al QR del ticket pegado en el paquete, o al QR de retiro del comprador."
            onResult={handleScan}
            onClose={() => setScanning(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className={`fixed inset-x-4 bottom-4 z-[70] mx-auto max-w-md rounded-xl px-4 py-3 text-center text-sm font-semibold text-white shadow-lg ${
              toast.tone === "ok" ? "bg-jade-500" : "bg-coral-500"
            }`}
          >
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Stat({
  label,
  value,
  sub,
  alert,
  active,
  onClick,
}: {
  label: string;
  value: number;
  sub?: string;
  alert?: boolean;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-2xl px-2.5 py-2.5 text-left transition ${active ? "bg-white text-ink" : "bg-white/10 text-white"}`}
    >
      <p className={`text-[10px] font-semibold uppercase tracking-wide ${active ? "text-ink/50" : "text-white/55"}`}>{label}</p>
      <p className="font-impact text-3xl leading-none">{value}</p>
      {sub && <p className={`mt-0.5 text-[10px] leading-tight ${active ? (alert ? "text-coral-600" : "text-ink/55") : alert ? "text-coral-300" : "text-white/60"}`}>{sub}</p>}
    </button>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="rounded-2xl border border-dashed border-ink/15 bg-white p-6 text-center text-sm text-ink/50">{text}</p>;
}

const STATUS_CHIP: Record<string, { label: string; cls: string }> = {
  esperando_vendedor: { label: "Por llegar", cls: "bg-amber-50 text-amber-700" },
  en_punto: { label: "En almacén", cls: "bg-jade-50 text-jade-700" },
  retirado: { label: "Entregado", cls: "bg-ink text-white" },
  devuelto: { label: "Devuelto", cls: "bg-coral-50 text-coral-600" },
};

function OrderCard({
  order: o,
  onTicket,
  children,
}: {
  order: PickupOrderView;
  onTicket?: () => void;
  children: React.ReactNode;
}) {
  const chip = STATUS_CHIP[o.pickupStatus];
  return (
    <div className="rounded-2xl border border-ink/5 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-start gap-3">
        {o.pickupIntakePhoto ? (
          <a href={o.pickupIntakePhoto} target="_blank" rel="noopener noreferrer" className="shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={o.pickupIntakePhoto} alt="Foto de recepción" className="h-16 w-16 rounded-xl border border-ink/10 object-cover" />
          </a>
        ) : (
          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-paper">
            <Icon name="box" className="h-7 w-7" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono text-lg font-bold text-ink">#{o.code}</p>
            {chip && <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${chip.cls}`}>{chip.label}</span>}
          </div>
          <p className="text-sm font-semibold text-ink">{o.customerName}</p>
          <p className="text-xs text-ink/50">Tienda: {o.storeName}</p>
          {o.pickupReceivedAt && (
            <p className="text-[11px] text-ink/40">
              Recibido {fmt(o.pickupReceivedAt)}
              {o.pickupReceivedBy ? ` por ${o.pickupReceivedBy.split("@")[0]}` : ""}
            </p>
          )}
        </div>
      </div>
      <ul className="mb-3 space-y-0.5 rounded-xl bg-paper px-3 py-2 text-xs text-ink/70">
        {o.items.map((i, k) => (
          <li key={k} className="flex justify-between gap-2">
            <span className="truncate">{i.label}</span>
            <span className="shrink-0 font-semibold text-ink">×{i.quantity}</span>
          </li>
        ))}
      </ul>
      {children}
      {onTicket && (
        <button type="button" onClick={onTicket} className="mt-2 w-full text-center text-xs font-semibold text-ink/50 underline-offset-2 hover:underline">
          <Icon name="qr" className="mr-1 h-3.5 w-3.5" />
          Ver ticket del paquete
        </button>
      )}
    </div>
  );
}

function ActionModal({
  modal,
  point,
  demo,
  onClose,
  onDone,
  onChanged,
  ticketWhatsapp,
}: {
  modal: NonNullable<Modal>;
  point: OperatorPoint;
  demo?: { codes: Record<string, string> };
  onClose: () => void;
  onChanged: (demoPatch?: Partial<PickupOrderView>) => void;
  ticketWhatsapp: (o: PickupOrderView, deadline: string | null) => string;
  onDone: (msg: string, demoPatch?: Partial<PickupOrderView>) => void;
}) {
  const o = modal.order;
  const [photo, setPhoto] = useState<string | null>(null);
  const [code, setCode] = useState(modal.kind === "handover" ? modal.presetCode ?? "" : "");
  const [scanBuyer, setScanBuyer] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Recibido: se queda abierto para mandarle el ticket al comprador. */
  const [received, setReceived] = useState<{ deadline: string | null } | null>(null);
  const due = amountToCollect(o.pickupFee ?? point.fee, point.storageFeePerDay, o.pickupDeadline);

  const onBuyerQr = useCallback(
    (text: string) => {
      setScanBuyer(false);
      const parsed = parsePickupQr(text);
      if (!parsed || parsed.ticket !== o.ticket || !parsed.code) {
        setError(parsed && parsed.ticket !== o.ticket ? "Ese QR es de otro pedido." : "Ese no es el QR de retiro del comprador.");
        return;
      }
      setError(null);
      setCode(parsed.code);
    },
    [o.ticket]
  );

  async function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      setPhoto(await fileToResizedDataUrl(file));
    } catch (err: any) {
      setError(err?.message || "No se pudo leer la foto");
    }
  }

  async function submit() {
    setError(null);
    if (modal.kind === "receive" && !photo) return setError("Saca la foto del paquete primero");
    if (modal.kind === "handover" && !/^\d{4}$/.test(code)) return setError("El código tiene 4 dígitos");

    if (demo) {
      const now = new Date().toISOString();
      if (modal.kind === "receive") {
        const deadline = addBusinessDays(new Date(), point.freeDays ?? 5).toISOString();
        onChanged({
          pickupStatus: "en_punto",
          pickupReceivedAt: now,
          pickupReceivedBy: "encargado@dcompras.shop",
          pickupIntakePhoto: photo,
          pickupDeadline: deadline,
        });
        return setReceived({ deadline });
      }
      if (demo.codes[o.id] && demo.codes[o.id] !== code) {
        return setError("El código no coincide. Pídele al comprador el código de 4 dígitos de su seguimiento.");
      }
      return onDone(`#${o.code} entregado. Cobraste ${formatBs(due.total)}.`, {
        pickupStatus: "retirado",
        pickupPickedUpAt: now,
        pickupDeliveredBy: "encargado@dcompras.shop",
        pickupCollectedAmount: due.total,
      });
    }

    setBusy(true);
    try {
      const res = await fetch(`/api/punto/${point.id}/orders/${o.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(modal.kind === "receive" ? { action: "receive", photo } : { action: "handover", code, photo }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(d.error || "No se pudo registrar");
        return;
      }
      if (modal.kind === "receive") {
        onChanged();
        setReceived({ deadline: d.deadline ?? null });
      } else {
        onDone(`#${o.code} entregado. Cobraste ${formatBs(d.collected ?? due.total)}.`);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-40 flex items-end justify-center bg-ink/50 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 40 }}
        animate={{ y: 0 }}
        exit={{ y: 40 }}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 sm:rounded-3xl"
      >
        <div className="mb-3 flex items-start justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink/40">
              {modal.kind === "receive" ? "Recibir del vendedor" : modal.kind === "handover" ? "Entregar al comprador" : "Ticket del paquete"}
            </p>
            <p className="font-mono text-xl font-bold text-ink">#{o.code}</p>
            <p className="text-sm text-ink/70">
              {o.customerName} · {o.storeName}
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-ink/40" aria-label="Cerrar">
            <Icon name="x" mono className="h-5 w-5" />
          </button>
        </div>

        {received && (
          <div className="text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-jade-50 text-jade-600">
              <Icon name="check" mono className="h-7 w-7" />
            </div>
            <p className="mt-3 text-lg font-bold text-ink">Guardado en el almacén</p>
            <p className="mt-1 text-sm text-ink/60">
              Ahora mándale a {o.customerName.split(" ")[0]} su ticket de retiro, con su código y QR, para que lo tenga a mano.
            </p>
            <a
              href={ticketWhatsapp(o, received.deadline)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setTimeout(() => onDone(`Ticket de #${o.code} enviado a ${o.customerName.split(" ")[0]}.`), 300)}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3.5 text-base font-bold text-white"
            >
              <Icon name="chat" mono className="h-5 w-5" />
              Enviar ticket por WhatsApp
            </a>
            <button type="button" onClick={() => onDone(`#${o.code} guardado en el almacén.`)} className="mt-2 w-full py-2 text-sm text-ink/50">
              Después
            </button>
          </div>
        )}

        {!received && modal.kind === "ticket" && (
          <>
            <PickupTicket t={{ ...o, pointName: point.name }} />
            <p className="mt-3 text-center text-xs text-ink/50">
              El vendedor lo imprime desde su panel. Si llegó sin ticket, escribe «#{o.code}» en el paquete.
            </p>
          </>
        )}

        {!received && modal.kind === "receive" && (
          <>
            <div className="mb-3 rounded-xl bg-jade-50 px-3 py-2 text-xs font-semibold text-jade-700">
              <Icon name="check" mono className="mr-1 h-3.5 w-3.5" />
              Paquete de {o.storeName} para {o.customerName.split(" ")[0]}
            </div>
            <ul className="mb-3 space-y-0.5 rounded-xl bg-paper px-3 py-2 text-xs text-ink/70">
              {o.items.map((i, k) => (
                <li key={k} className="flex justify-between gap-2">
                  <span className="truncate">{i.label}</span>
                  <span className="font-semibold text-ink">×{i.quantity}</span>
                </li>
              ))}
            </ul>
            <ol className="mb-3 space-y-1 text-xs text-ink/60">
              <li>1. Revisa que el paquete esté cerrado y tenga el ticket «#{o.code}».</li>
              <li>2. Saca una foto donde se vea el paquete y el ticket.</li>
            </ol>
          </>
        )}

        {!received && modal.kind === "handover" && (
          <>
            <div className="mb-3 rounded-xl bg-paper p-3 text-center">
              <p className="text-[11px] uppercase tracking-wide text-ink/40">Cobrar al comprador</p>
              <p className="font-mono text-2xl font-bold text-ink">{formatBs(due.total)}</p>
              {due.storage > 0 && (
                <p className="text-[11px] text-ink/50">
                  Servicio {formatBs(due.fee)} + custodia {formatBs(due.storage)} ({due.overdueDays} día
                  {due.overdueDays === 1 ? "" : "s"} de atraso)
                </p>
              )}
            </div>
            <label className="mb-1 block text-xs font-semibold text-ink/70" htmlFor="pickup-code">
              Código de retiro del comprador
            </label>
            <input
              id="pickup-code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
              inputMode="numeric"
              autoComplete="off"
              placeholder="• • • •"
              className="mb-2 w-full rounded-xl border-2 border-ink/15 px-3 py-3 text-center font-mono text-3xl font-bold tracking-[0.5em] focus:border-jade-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setScanBuyer(true)}
              className="mb-3 w-full rounded-xl border border-ink/15 px-3 py-2.5 text-xs font-semibold text-ink/70"
            >
              <Icon name="qr" className="mr-1 h-4 w-4" />
              Escanear el QR de retiro del comprador
            </button>
          </>
        )}

        {!received && modal.kind !== "ticket" && (
          <>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-ink/20 px-3 py-3 text-sm font-semibold text-ink/70">
              {photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo} alt="Foto" className="h-28 w-full rounded-lg object-cover" />
              ) : (
                <>
                  <Icon name="spark" className="h-4 w-4" />
                  {modal.kind === "receive" ? "Sacar foto del paquete (obligatoria)" : "Foto de la entrega (opcional)"}
                </>
              )}
              <input type="file" accept="image/*" capture="environment" className="hidden" onChange={onPhoto} />
            </label>
            {photo && (
              <button type="button" onClick={() => setPhoto(null)} className="mt-1 w-full text-center text-xs text-ink/50">
                Sacar otra foto
              </button>
            )}

            {error && <p className="mt-3 text-center text-sm text-coral-600">{error}</p>}

            <button
              type="button"
              onClick={submit}
              disabled={busy}
              className="mt-4 w-full rounded-xl bg-jade-500 px-4 py-3.5 text-base font-bold text-white disabled:opacity-50"
            >
              {busy ? "Guardando..." : modal.kind === "receive" ? "Guardar en el almacén" : `Cobré ${formatBs(due.total)} y entregué`}
            </button>
          </>
        )}
      </motion.div>

      {/* El lector queda dentro del fondo del modal: que sus clics no lo cierren. */}
      <div onClick={(e) => e.stopPropagation()}>
      <AnimatePresence>
        {scanBuyer && (
          <QrScanner
            title="QR de retiro del comprador"
            hint="Pídele al comprador que abra su seguimiento y te muestre el QR."
            manualPlaceholder="O pega el link del QR"
            onResult={onBuyerQr}
            onClose={() => setScanBuyer(false)}
          />
        )}
      </AnimatePresence>
      </div>
    </motion.div>
  );
}
