"use client";

// Paquetes en los Puntos Dcompras, para el admin de plataforma:
//   · Ganancias del período (servicio de retiro + custodia por atraso), con
//     lo cobrado por día.
//   · Problemas: retiros vencidos, vendedores que no trajeron el paquete a
//     tiempo, pedidos sin pagar y devoluciones.
//   · Qué hay ahora en cada punto y el detalle de cada paquete.
// Solo lectura: las acciones las hace el encargado desde /punto.

import { useEffect, useMemo, useState } from "react";
import Icon, { type IconName } from "@/components/Icon";
import { formatBs } from "@/lib/utils";
import { daysOverdue, whatsappNumber, type PickupOrderView } from "@/lib/pickupRules";

type Period = 1 | 7 | 30;
type Filter = "todos" | "esperando_vendedor" | "en_punto" | "retirado" | "devuelto";

const PERIODS: { key: Period; label: string }[] = [
  { key: 1, label: "Hoy" },
  { key: 7, label: "7 días" },
  { key: 30, label: "30 días" },
];

const FILTERS: { key: Filter; label: string }[] = [
  { key: "todos", label: "Todos" },
  { key: "esperando_vendedor", label: "Por llegar" },
  { key: "en_punto", label: "En almacén" },
  { key: "retirado", label: "Entregados" },
  { key: "devuelto", label: "Devueltos" },
];

const CHIP: Record<string, { label: string; cls: string }> = {
  esperando_vendedor: { label: "Por llegar", cls: "bg-amber-50 text-amber-700" },
  en_punto: { label: "En almacén", cls: "bg-jade-50 text-jade-700" },
  retirado: { label: "Entregado", cls: "bg-ink text-white" },
  devuelto: { label: "Devuelto", cls: "bg-coral-50 text-coral-600" },
};

const DAY = 24 * 60 * 60 * 1000;

function fmt(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("es-BO", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

/** La fecha que importa según el estado (cuándo se pidió, recibió o salió). */
function keyDate(o: PickupOrderView): { label: string; value: string | null } {
  if (o.pickupStatus === "retirado") return { label: "Entregado", value: o.pickupPickedUpAt };
  if (o.pickupStatus === "devuelto") return { label: "Devuelto", value: o.pickupReturnedAt };
  if (o.pickupStatus === "en_punto") return { label: "Recibido", value: o.pickupReceivedAt };
  return { label: "Pedido", value: o.createdAt };
}

type Problem = {
  order: PickupOrderView;
  severity: 0 | 1 | 2 | 3;
  icon: IconName;
  label: string;
  detail: string;
  action?: { label: string; href: string };
};

const SEVERITY = [
  { cls: "bg-coral-50 text-coral-600", dot: "bg-coral-500" }, // crítico
  { cls: "bg-orange-50 text-orange-700", dot: "bg-orange-500" }, // serio
  { cls: "bg-amber-50 text-amber-700", dot: "bg-amber-500" }, // atención
  { cls: "bg-paper text-ink/60", dot: "bg-ink/30" }, // informativo
];

function findProblems(orders: PickupOrderView[], since: number, now: Date): Problem[] {
  const out: Problem[] = [];
  for (const o of orders) {
    const first = o.customerName.split(" ")[0];
    if (o.pickupStatus === "en_punto" && o.pickupDeadline) {
      const d = daysOverdue(o.pickupDeadline, now);
      if (d > 0) {
        out.push({
          order: o,
          severity: d >= 5 ? 0 : 1,
          icon: "clock",
          label: "Retiro vencido",
          detail: `${first} no lo retiró: venció hace ${d} día${d === 1 ? "" : "s"}${d >= 5 ? ". Coordinar devolución a la tienda" : ""}.`,
          action: {
            label: "Escribir al comprador",
            href: `https://wa.me/${whatsappNumber(o.customerPhone)}?text=${encodeURIComponent(
              `Hola ${first}, tu pedido #${o.code} de ${o.storeName} te espera en el ${o.pointName}. ¿Cuándo pasas a retirarlo?`
            )}`,
          },
        });
      }
    }
    if (o.pickupStatus === "esperando_vendedor" && o.dropoffDeadline) {
      const d = daysOverdue(o.dropoffDeadline, now);
      if (d > 0) {
        out.push({
          order: o,
          severity: 1,
          icon: "box",
          label: "Vendedor atrasado",
          detail: `${o.storeName} no dejó el paquete: el plazo venció hace ${d} día${d === 1 ? "" : "s"}. ${first} ya pagó.`,
          action: {
            label: "Escribir a la tienda",
            href: `https://wa.me/${whatsappNumber(o.storeWhatsapp)}?text=${encodeURIComponent(
              `Hola, el pedido #${o.code} (${o.customerName}) ya está pagado y todavía no llegó al ${o.pointName}. ¿Cuándo lo puedes dejar?`
            )}`,
          },
        });
      }
    }
    if (o.pickupStatus === "esperando_vendedor" && !o.paid && o.paymentMethod === "qr") {
      const days = Math.floor((now.getTime() - new Date(o.createdAt).getTime()) / DAY);
      if (days >= 2) {
        out.push({
          order: o,
          severity: 2,
          icon: "wallet",
          label: "Sin pagar",
          detail: `${first} hizo el pedido hace ${days} días y todavía no pagó.`,
        });
      }
    }
    if (o.pickupStatus === "devuelto" && o.pickupReturnedAt && new Date(o.pickupReturnedAt).getTime() >= since) {
      out.push({
        order: o,
        severity: 3,
        icon: "alert",
        label: "Devuelto a la tienda",
        detail: `${first} no lo retiró y volvió a ${o.storeName} (${fmt(o.pickupReturnedAt)})`,
      });
    }
  }
  return out.sort((a, b) => a.severity - b.severity);
}

export default function PickupOrdersOverview({
  orders,
  points,
}: {
  orders: PickupOrderView[];
  points: { id: string; name: string }[];
}) {
  // Las fechas se calculan en el navegador (hora de Bolivia), no en el servidor.
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);
  return now ? <Overview orders={orders} points={points} now={now} /> : (
    <div className="space-y-4">
      <div className="h-8 w-56 animate-pulse rounded-full bg-paper" />
      <div className="h-72 animate-pulse rounded-2xl bg-white" />
    </div>
  );
}

function Overview({
  orders,
  points,
  now,
}: {
  orders: PickupOrderView[];
  points: { id: string; name: string }[];
  now: Date;
}) {
  const [period, setPeriod] = useState<Period>(30);
  const [pointId, setPointId] = useState("todos");
  const [filter, setFilter] = useState<Filter>("todos");
  const [query, setQuery] = useState("");
  const since = useMemo(() => startOfDay(new Date(now.getTime() - (period - 1) * DAY)).getTime(), [now, period]);

  const inPoint = useMemo(
    () => (pointId === "todos" ? orders : orders.filter((o) => o.pointId === pointId)),
    [orders, pointId]
  );

  const money = useMemo(() => {
    const delivered = inPoint.filter(
      (o) => o.pickupStatus === "retirado" && o.pickupPickedUpAt && new Date(o.pickupPickedUpAt).getTime() >= since
    );
    const collected = delivered.reduce((s, o) => s + (o.pickupCollectedAmount ?? 0), 0);
    const service = delivered.reduce((s, o) => s + Math.min(o.pickupFee ?? 0, o.pickupCollectedAmount ?? 0), 0);
    const goods = delivered.reduce((s, o) => s + o.total, 0);
    // Barras por día: el período elegido (con "Hoy" se muestran 7 días para tener contexto).
    const days = period === 1 ? 7 : period;
    const first = startOfDay(new Date(now.getTime() - (days - 1) * DAY)).getTime();
    const bars = Array.from({ length: days }, (_, i) => ({ day: new Date(first + i * DAY), value: 0, count: 0 }));
    for (const o of inPoint) {
      if (o.pickupStatus !== "retirado" || !o.pickupPickedUpAt) continue;
      const i = Math.floor((startOfDay(new Date(o.pickupPickedUpAt)).getTime() - first) / DAY);
      if (i >= 0 && i < days) {
        bars[i].value += o.pickupCollectedAmount ?? 0;
        bars[i].count += 1;
      }
    }
    return {
      collected,
      service,
      storage: Math.round((collected - service) * 100) / 100,
      deliveredCount: delivered.length,
      goods,
      avg: delivered.length ? collected / delivered.length : 0,
      bars,
    };
  }, [inPoint, since, period, now]);

  const problems = useMemo(() => findProblems(inPoint, since, now), [inPoint, since, now]);

  const current = useMemo(
    () => ({
      llegar: inPoint.filter((o) => o.pickupStatus === "esperando_vendedor").length,
      almacen: inPoint.filter((o) => o.pickupStatus === "en_punto").length,
      almacenValor: inPoint.filter((o) => o.pickupStatus === "en_punto").reduce((s, o) => s + o.total, 0),
      devueltos: inPoint.filter(
        (o) => o.pickupStatus === "devuelto" && o.pickupReturnedAt && new Date(o.pickupReturnedAt).getTime() >= since
      ).length,
    }),
    [inPoint, since]
  );

  const byPoint = useMemo(
    () =>
      points.map((p) => {
        const mine = orders.filter((o) => o.pointId === p.id);
        const delivered = mine.filter(
          (o) => o.pickupStatus === "retirado" && o.pickupPickedUpAt && new Date(o.pickupPickedUpAt).getTime() >= since
        );
        return {
          ...p,
          llegar: mine.filter((o) => o.pickupStatus === "esperando_vendedor").length,
          almacen: mine.filter((o) => o.pickupStatus === "en_punto").length,
          entregados: delivered.length,
          cobrado: delivered.reduce((s, o) => s + (o.pickupCollectedAmount ?? 0), 0),
          problemas: findProblems(mine, since, now).filter((x) => x.severity < 3).length,
        };
      }),
    [points, orders, since, now]
  );

  const rows = useMemo(() => {
    const q = query.trim().toUpperCase().replace("#", "");
    return inPoint.filter((o) => {
      if (filter !== "todos" && o.pickupStatus !== filter) return false;
      if (filter === "retirado" || filter === "devuelto") {
        const out = o.pickupPickedUpAt ?? o.pickupReturnedAt;
        if (!out || new Date(out).getTime() < since) return false;
      }
      return (
        !q ||
        o.code.includes(q) ||
        o.customerName.toUpperCase().includes(q) ||
        o.storeName.toUpperCase().includes(q) ||
        o.items.some((i) => i.label.toUpperCase().includes(q))
      );
    });
  }, [inPoint, filter, query, since]);

  const periodText = period === 1 ? "hoy" : `últimos ${period} días`;
  const urgent = problems.filter((p) => p.severity < 3).length;

  return (
    <div className="space-y-4">
      {/* Filtros: período y punto */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-full bg-paper p-1">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => setPeriod(p.key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${period === p.key ? "bg-ink text-white" : "text-ink/60"}`}
            >
              {p.label}
            </button>
          ))}
        </div>
        {points.length > 1 && (
          <select
            value={pointId}
            onChange={(e) => setPointId(e.target.value)}
            className="rounded-full border border-ink/15 bg-white px-3 py-1.5 text-xs font-semibold"
          >
            <option value="todos">Todos los puntos</option>
            {points.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        {/* Ganancias */}
        <section className="rounded-2xl border border-ink/5 bg-white p-4 lg:col-span-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink/45">Ganancias del punto · {periodText}</p>
          <p className="mt-1 font-display text-4xl font-bold text-ink">{formatBs(money.collected)}</p>
          <p className="text-xs text-ink/50">
            Cobrado al entregar {money.deliveredCount} paquete{money.deliveredCount === 1 ? "" : "s"}
            {money.deliveredCount > 0 ? ` · ${formatBs(money.avg)} por paquete` : ""}
          </p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Mini label="Servicio de retiro" value={formatBs(money.service)} />
            <Mini label="Custodia por atraso" value={formatBs(money.storage)} />
            <Mini label="Ventas entregadas" value={formatBs(money.goods)} hint="Valor de los productos" />
          </div>
          <DailyBars bars={money.bars} />
        </section>

        {/* Problemas */}
        <section className="rounded-2xl border border-ink/5 bg-white p-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink/45">Problemas</p>
            {urgent > 0 && (
              <span className="rounded-full bg-coral-500 px-2 py-0.5 text-[11px] font-bold text-white">
                {urgent} por resolver
              </span>
            )}
          </div>
          {problems.length === 0 ? (
            <div className="mt-6 text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-jade-50 text-jade-600">
                <Icon name="check" mono className="h-6 w-6" />
              </div>
              <p className="mt-2 text-sm font-semibold text-ink">Todo en orden</p>
              <p className="text-xs text-ink/50">Sin paquetes vencidos ni vendedores atrasados.</p>
            </div>
          ) : (
            <ul className="mt-3 max-h-[340px] space-y-2 overflow-y-auto pr-1">
              {problems.map((p, i) => (
                <li key={p.order.id + i} className="rounded-xl border border-ink/5 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${SEVERITY[p.severity].cls}`}
                    >
                      <Icon name={p.icon} mono className="h-3 w-3" />
                      {p.label}
                    </span>
                    <span className="font-mono text-xs font-bold text-ink">#{p.order.code}</span>
                  </div>
                  <p className="mt-1.5 text-xs text-ink/70">{p.detail}</p>
                  {p.action && (
                    <a
                      href={p.action.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 inline-block text-xs font-semibold text-jade-700"
                    >
                      {p.action.label} →
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Ahora en los puntos */}
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <Tile label="Por llegar" value={current.llegar} detail="El vendedor todavía no lo deja" onClick={() => setFilter("esperando_vendedor")} />
        <Tile
          label="En almacén"
          value={current.almacen}
          detail={`${formatBs(current.almacenValor)} en productos guardados`}
          onClick={() => setFilter("en_punto")}
        />
        <Tile label="Entregados" value={money.deliveredCount} detail={periodText} onClick={() => setFilter("retirado")} />
        <Tile label="Devueltos" value={current.devueltos} detail={periodText} onClick={() => setFilter("devuelto")} />
      </div>

      {points.length > 1 && (
        <div className="overflow-x-auto rounded-xl border border-ink/5">
          <table className="w-full text-left text-sm">
            <thead className="bg-paper text-[11px] uppercase tracking-wide text-ink/45">
              <tr>
                <th className="px-3 py-2 font-semibold">Punto</th>
                <th className="px-3 py-2 text-right font-semibold">Por llegar</th>
                <th className="px-3 py-2 text-right font-semibold">En almacén</th>
                <th className="px-3 py-2 text-right font-semibold">Entregados</th>
                <th className="px-3 py-2 text-right font-semibold">Cobrado</th>
                <th className="px-3 py-2 text-right font-semibold">Problemas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/5">
              {byPoint.map((p) => (
                <tr key={p.id}>
                  <td className="px-3 py-2 font-semibold text-ink">{p.name}</td>
                  <td className="px-3 py-2 text-right">{p.llegar}</td>
                  <td className="px-3 py-2 text-right">{p.almacen}</td>
                  <td className="px-3 py-2 text-right">{p.entregados}</td>
                  <td className="px-3 py-2 text-right font-semibold">{formatBs(p.cobrado)}</td>
                  <td className={`px-3 py-2 text-right ${p.problemas > 0 ? "font-bold text-coral-600" : "text-ink/40"}`}>
                    {p.problemas}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Detalle */}
      <section className="rounded-2xl border border-ink/5 bg-white p-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-ink/45">Detalle de paquetes</p>
        <div className="mt-3 flex flex-col gap-2 md:flex-row md:items-center">
          <div className="-mx-1 overflow-x-auto px-1">
            <div className="flex w-max gap-1.5">
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFilter(f.key)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                    filter === f.key ? "bg-ink text-white" : "bg-paper text-ink/60"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por código, cliente, tienda o producto"
            className="min-w-0 flex-1 rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm"
          />
        </div>

        {rows.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-ink/15 p-6 text-center text-sm text-ink/50">
            {orders.length === 0 ? "Todavía no hay pedidos con retiro en un Punto Dcompras." : "Nada con estos filtros."}
          </p>
        ) : (
          <>
            <div className="mt-3 hidden max-h-[560px] overflow-y-auto rounded-xl border border-ink/5 md:block">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-paper text-[11px] uppercase tracking-wide text-ink/45">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Pedido</th>
                    <th className="px-3 py-2 font-semibold">Productos</th>
                    <th className="px-3 py-2 font-semibold">Tienda</th>
                    {points.length > 1 && <th className="px-3 py-2 font-semibold">Punto</th>}
                    <th className="px-3 py-2 font-semibold">Estado</th>
                    <th className="px-3 py-2 font-semibold">Fecha</th>
                    <th className="px-3 py-2 text-right font-semibold">Cobrado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/5">
                  {rows.map((o) => {
                    const kd = keyDate(o);
                    const overdue = o.pickupStatus === "en_punto" && o.pickupDeadline ? daysOverdue(o.pickupDeadline) : 0;
                    const late = o.pickupStatus === "esperando_vendedor" && o.dropoffDeadline ? daysOverdue(o.dropoffDeadline) : 0;
                    return (
                      <tr key={o.id} className="align-top">
                        <td className="px-3 py-2.5">
                          <p className="font-mono font-bold text-ink">#{o.code}</p>
                          <p className="text-xs text-ink/55">{o.customerName}</p>
                        </td>
                        <td className="max-w-[220px] px-3 py-2.5 text-xs text-ink/70">
                          {o.items.map((i, k) => (
                            <p key={k} className="truncate">
                              {i.quantity}× {i.label}
                            </p>
                          ))}
                          <p className="text-ink/40">{formatBs(o.total)}</p>
                        </td>
                        <td className="px-3 py-2.5 text-xs text-ink/70">{o.storeName}</td>
                        {points.length > 1 && <td className="px-3 py-2.5 text-xs text-ink/70">{o.pointName}</td>}
                        <td className="px-3 py-2.5">
                          <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${CHIP[o.pickupStatus]?.cls}`}>
                            {CHIP[o.pickupStatus]?.label}
                          </span>
                          {overdue > 0 && <p className="mt-1 text-[11px] font-semibold text-coral-600">Retiro vencido hace {overdue} d</p>}
                          {late > 0 && <p className="mt-1 text-[11px] font-semibold text-orange-700">Vendedor atrasado {late} d</p>}
                          {o.pickupStatus === "esperando_vendedor" && !o.paid && o.paymentMethod === "qr" && (
                            <p className="mt-1 text-[11px] text-ink/45">Sin pagar</p>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-xs text-ink/60">
                          <p className="text-[10px] uppercase tracking-wide text-ink/40">{kd.label}</p>
                          {fmt(kd.value)}
                        </td>
                        <td className="px-3 py-2.5 text-right text-xs font-semibold text-ink">
                          {o.pickupStatus === "retirado" ? formatBs(o.pickupCollectedAmount ?? 0) : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-3 space-y-2 md:hidden">
              {rows.slice(0, 40).map((o) => {
                const kd = keyDate(o);
                return (
                  <div key={o.id} className="rounded-xl border border-ink/5 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono font-bold text-ink">#{o.code}</p>
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${CHIP[o.pickupStatus]?.cls}`}>
                        {CHIP[o.pickupStatus]?.label}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-ink">{o.customerName}</p>
                    <p className="text-xs text-ink/55">
                      {o.storeName}
                      {points.length > 1 ? ` · ${o.pointName}` : ""}
                    </p>
                    <p className="mt-1 truncate text-xs text-ink/70">
                      {o.items.map((i) => `${i.quantity}× ${i.label}`).join(", ")}
                    </p>
                    <p className="mt-1 text-[11px] text-ink/45">
                      {kd.label} {fmt(kd.value)}
                      {o.pickupStatus === "retirado" ? ` · cobrado ${formatBs(o.pickupCollectedAmount ?? 0)}` : ""}
                    </p>
                  </div>
                );
              })}
              {rows.length > 40 && <p className="text-center text-xs text-ink/45">Y {rows.length - 40} más. Usa los filtros.</p>}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

function Mini({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl bg-paper px-2.5 py-2">
      <p className="text-[10px] font-semibold uppercase leading-tight tracking-wide text-ink/45">{label}</p>
      <p className="mt-0.5 text-sm font-bold text-ink">{value}</p>
      {hint && <p className="text-[10px] leading-tight text-ink/40">{hint}</p>}
    </div>
  );
}

/** Lo cobrado por día: barras finas de un solo color, con tooltip al pasar. */
function DailyBars({ bars }: { bars: { day: Date; value: number; count: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 600;
  const H = 150;
  const top = 10;
  const bottom = 22;
  const left = 34;
  const plotH = H - top - bottom;
  const max = Math.max(10, ...bars.map((b) => b.value));
  const niceMax = Math.ceil(max / 10) * 10;
  const ticks = [0, niceMax / 2, niceMax];
  const right = 16;
  const slot = (W - left - right) / bars.length;
  const gap = 2;
  const bw = Math.max(2, Math.min(18, slot - gap));
  const labelEvery = bars.length > 14 ? 5 : 1;
  const dayLabel = (d: Date) => d.toLocaleDateString("es-BO", bars.length > 7 ? { day: "numeric", month: "short" } : { weekday: "short" });
  const h = hover != null ? bars[hover] : null;

  return (
    <div className="relative mt-4">
      <p className="mb-1 text-[11px] font-semibold text-ink/45">Cobrado por día</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Lo cobrado en el punto por día">
        {ticks.map((t) => {
          const y = top + plotH - (t / niceMax) * plotH;
          return (
            <g key={t}>
              <line x1={left} x2={W - right} y1={y} y2={y} stroke="#14102A" strokeOpacity={t === 0 ? 0.2 : 0.07} />
              <text x={left - 6} y={y + 3} textAnchor="end" fontSize="10" fill="#14102A" fillOpacity="0.45">
                {t}
              </text>
            </g>
          );
        })}
        {bars.map((b, i) => {
          const x = left + i * slot + (slot - bw) / 2;
          const bh = (b.value / niceMax) * plotH;
          const y = top + plotH - bh;
          const r = Math.min(4, bw / 2, bh);
          return (
            <g key={i}>
              {bh > 0 && (
                <path
                  d={`M${x} ${top + plotH}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + bw - r}Q${x + bw} ${y} ${x + bw} ${y + r}V${top + plotH}Z`}
                  fill="#0EA57A"
                  fillOpacity={hover == null || hover === i ? 1 : 0.45}
                />
              )}
              {i % labelEvery === (bars.length - 1) % labelEvery && (
                <text x={x + bw / 2} y={H - 6} textAnchor="middle" fontSize="10" fill="#14102A" fillOpacity="0.45">
                  {dayLabel(b.day)}
                </text>
              )}
              <rect
                x={left + i * slot}
                y={top}
                width={slot}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onTouchStart={() => setHover(i)}
              />
            </g>
          );
        })}
      </svg>
      {h && hover != null && (
        <div
          className="pointer-events-none absolute top-5 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-[11px] text-white shadow-lg"
          style={{ left: `${((left + hover * slot + slot / 2) / W) * 100}%` }}
        >
          <p className="font-semibold">{h.day.toLocaleDateString("es-BO", { weekday: "short", day: "numeric", month: "short" })}</p>
          <p>
            {formatBs(h.value)} · {h.count} entrega{h.count === 1 ? "" : "s"}
          </p>
        </div>
      )}
      <table className="sr-only">
        <caption>Cobrado por día</caption>
        <tbody>
          {bars.map((b, i) => (
            <tr key={i}>
              <th>{b.day.toLocaleDateString("es-BO")}</th>
              <td>{formatBs(b.value)}</td>
              <td>{b.count} entregas</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Tile({
  label,
  value,
  detail,
  onClick,
}: {
  label: string;
  value: number | string;
  detail: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className="rounded-xl border border-ink/5 bg-white p-3 text-left transition enabled:hover:border-ink/15"
    >
      <p className="text-[11px] font-semibold uppercase tracking-wide text-ink/45">{label}</p>
      <p className="mt-0.5 font-display text-2xl font-bold text-ink">{value}</p>
      <p className="text-[11px] text-ink/45">{detail}</p>
    </button>
  );
}
