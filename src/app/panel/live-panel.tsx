"use client";

import { onSnapshot, type Timestamp } from "firebase/firestore";
import { CalendarDays, Check, Receipt, TriangleAlert } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { EmptyState } from "@/components/cuadralo/empty-state";
import { KpiCard } from "@/components/cuadralo/kpi-card";
import { SaleRow } from "@/components/cuadralo/sale-row";
import { clientDb } from "@/lib/firebase/client";
import { useAuthUser } from "@/lib/firebase/use-auth";
import { saleStatusLabel } from "@/lib/sales/labels";
import { panelSalesQuery } from "@/lib/sales/panel-query";
import {
  addDays,
  defaultDay,
  digestDays,
  HISTORY_DAYS,
  startOfDay,
  summarizeSales,
  type DayDigest,
  type PanelSale,
} from "@/lib/sales/summary";
import { cn, formatMXN } from "@/lib/utils";
import { effectiveSaleStatus, type InvoiceStatus, type SaleStatus } from "@/lib/sales/types";

type State = { kind: "loading" } | { kind: "error" } | { kind: "ready"; sales: PanelSale[] };

interface SaleDoc {
  concept: string;
  numRef: string;
  amount: number;
  status: SaleStatus;
  invoice?: { status?: InvoiceStatus; emailError?: string };
  createdAt: Timestamp;
  expiresAt: Timestamp;
  extraPayments?: number;
}

const HIGHLIGHT_MS = 2500;
const timeFmt = new Intl.DateTimeFormat("es-MX", { hour: "numeric", minute: "2-digit" });
const shortDayFmt = new Intl.DateTimeFormat("es-MX", { weekday: "short", day: "numeric", month: "short" });
const longDayFmt = new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "long" });

/** "Hoy", "Ayer" or a short date, for the day picker. */
function shortDayLabel(day: number, today: number): string {
  if (day === today) return "Hoy";
  if (day === addDays(today, -1)) return "Ayer";
  return shortDayFmt.format(day);
}

/** Heading for the selected day: "Hoy, domingo 13 de diciembre". */
function longDayLabel(day: number, today: number): string {
  const date = longDayFmt.format(day);
  if (day === today) return `Hoy, ${date}`;
  if (day === addDays(today, -1)) return `Ayer, ${date}`;
  return date.charAt(0).toUpperCase() + date.slice(1);
}

/** Seller ledger by day (last HISTORY_DAYS days). Listens to Firestore; never polls pey. */
export function LivePanel() {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [now, setNow] = useState<number | null>(null);
  /** Day the seller picked; null follows the default (today, or the latest day with sales). */
  const [pickedDay, setPickedDay] = useState<number | null>(null);
  const [highlighted, setHighlighted] = useState<ReadonlySet<string>>(new Set());
  const [announcement, setAnnouncement] = useState("");
  const seen = useRef<Map<string, SaleStatus>>(new Map());
  const timers = useRef<number[]>([]);

  // AuthGate only renders the panel once signed in; the uid scopes the query to this account's sales.
  const uid = useAuthUser()?.uid;

  useEffect(() => {
    if (!uid) return;
    const since = addDays(startOfDay(Date.now()), -(HISTORY_DAYS - 1));
    const q = panelSalesQuery(clientDb(), uid, since);
    const unsub = onSnapshot(
      q,
      (snap) => {
        const sales: PanelSale[] = snap.docs.map((d) => {
          const x = d.data() as SaleDoc;
          return {
            id: d.id,
            concept: x.concept,
            numRef: x.numRef,
            amount: x.amount,
            status: x.status,
            invoice: x.invoice?.status ?? "NOT_REQUESTED",
            invoiceEmailError: x.invoice?.emailError,
            createdAt: x.createdAt.toMillis(),
            expiresAt: x.expiresAt.toMillis(),
            extraPayments: x.extraPayments ?? 0,
          };
        });

        // Mark rows whose payment state changed since the previous snapshot (not the first load).
        const changed: PanelSale[] = [];
        const first = seen.current.size === 0;
        for (const s of sales) {
          const prev = seen.current.get(s.id);
          if (!first && prev !== undefined && prev !== s.status) changed.push(s);
          seen.current.set(s.id, s.status);
        }
        if (changed.length) {
          setHighlighted((h) => new Set([...h, ...changed.map((c) => c.id)]));
          setAnnouncement(
            changed.map((c) => `${c.concept}: ${saleStatusLabel[c.status].toLowerCase()}`).join(". "),
          );
          const ids = changed.map((c) => c.id);
          timers.current.push(
            window.setTimeout(() => setHighlighted((h) => new Set([...h].filter((id) => !ids.includes(id)))), HIGHLIGHT_MS),
          );
        }
        setState({ kind: "ready", sales });
      },
      () => setState({ kind: "error" }),
    );
    return () => {
      unsub();
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [];
      seen.current = new Map();
    };
  }, [uid]);

  // One tick per second so pending sales flip to "Vencida" without a reload.
  useEffect(() => {
    const first = window.setTimeout(() => setNow(Date.now()), 0);
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(t);
    };
  }, []);

  const sales = state.kind === "ready" ? state.sales : null;
  const today = now === null ? null : startOfDay(now);
  const days = useMemo(() => (sales && now !== null ? digestDays(sales, now) : null), [sales, now]);

  if (state.kind === "loading" || (state.kind === "ready" && (today === null || !days))) {
    return (
      <p role="status" className="py-12 text-center text-muted-foreground">
        Cargando ventas…
      </p>
    );
  }
  if (state.kind === "error" || !sales || !days || today === null || now === null) {
    return (
      <p role="alert" className="rounded-lg border border-alert bg-sheet px-4 py-6 text-center">
        No pudimos cargar tus ventas. Revisa tu conexión y recarga la página.
      </p>
    );
  }

  const autoDay = defaultDay(
    days.map((d) => d.day),
    today,
  );
  // A picked day can fall out of the window at midnight; fall back to the default then.
  const selectedDay =
    pickedDay !== null && (pickedDay === today || days.some((d) => d.day === pickedDay)) ? pickedDay : autoDay;
  const selected: DayDigest = days.find((d) => d.day === selectedDay) ?? {
    day: selectedDay,
    sales: [],
    summary: summarizeSales([], now),
  };
  // Picker: today always first (so the seller can come back to it), then every day with sales.
  const pickerDays: DayDigest[] = days.some((d) => d.day === today)
    ? days
    : [{ day: today, sales: [], summary: summarizeSales([], now) }, ...days];
  const showingFallback = pickedDay === null && selectedDay !== today;
  const isToday = selectedDay === today;
  const dayName = longDayLabel(selectedDay, today);
  const summary = selected.summary;

  const { alerts } = summary;
  const hasAlerts = alerts.mismatch.length + alerts.extraPayments.length + alerts.invoiceFailed.length > 0;

  return (
    <>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {pickerDays.length > 1 ? (
        <nav aria-label={`Días con ventas (últimos ${HISTORY_DAYS} días)`} className="-mx-1 overflow-x-auto px-1 pb-1">
          {/* Segmented group: the days sit in a sunken well; the chosen one is raised and checked. */}
          <ul className="flex w-max gap-1 rounded-xl bg-[var(--c-well)] p-1 shadow-[var(--shadow-well)]">
            {pickerDays.map((d) => {
              const active = d.day === selectedDay;
              const alertCount =
                d.summary.alerts.mismatch.length +
                d.summary.alerts.extraPayments.length +
                d.summary.alerts.invoiceFailed.length;
              return (
                <li key={d.day} className="shrink-0">
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPickedDay(d.day)}
                    className={cn(
                      "flex min-h-11 min-w-28 flex-col items-start rounded-lg px-3 py-2 text-left outline-none",
                      "transition-[background-color,color] duration-150 motion-reduce:transition-none",
                      "focus-visible:ring-[3px] focus-visible:ring-ring",
                      active ? "bg-sheet text-ink shadow-[var(--shadow-raise-soft)]" : "text-ink hover:bg-sheet/60",
                    )}
                  >
                    <span className="flex items-center gap-1 text-sm font-semibold">
                      {active ? <Check aria-hidden className="cq-pop size-3.5 text-paid-ink" strokeWidth={3} /> : null}
                      {shortDayLabel(d.day, today)}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {d.summary.total === 0 ? "Sin ventas" : `${formatMXN(d.summary.paid.amount)} cobrado`}
                    </span>
                    {alertCount > 0 ? (
                      <span
                        className={cn(
                          "mt-0.5 inline-flex items-center gap-1 text-xs font-semibold",
                          "text-alert",
                        )}
                      >
                        <TriangleAlert aria-hidden className="size-3.5" />
                        {alertCount === 1 ? "1 alerta" : `${alertCount} alertas`}
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}

      <div className="flex flex-col gap-1">
        <h2 className="flex items-center gap-2 text-xl font-semibold">
          <CalendarDays aria-hidden className="size-5 text-muted-foreground" />
          {dayName}
        </h2>
        {showingFallback ? (
          <p className="text-sm text-muted-foreground">
            Hoy aún no hay ventas, así que te mostramos el último día con ventas. Cuando registres una, el panel
            cambia a hoy.
          </p>
        ) : null}
      </div>

      <section aria-label={`Resumen: ${dayName}`} className="flex flex-col gap-3">
        <div className="grid gap-3 sm:grid-cols-3">
          <KpiCard label="Cobrado" amount={summary.paid.amount} count={summary.paid.count} tone="paid" />
          <KpiCard label="Pendiente" amount={summary.pending.amount} count={summary.pending.count} tone="pending" />
          <KpiCard label="Vencido" amount={summary.expired.amount} count={summary.expired.count} tone="expired" />
        </div>
        {summary.total > 0 ? (
          <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
            <Fact label="Ventas" value={summary.total} />
            <Fact label="Facturas enviadas" value={summary.invoices.issued} />
            <Fact label="Facturas con error" value={summary.invoices.failed} warn />
            <Fact label="Pagadas sin factura pedida" value={summary.invoices.notRequested} />
            <Fact label="Monto distinto" value={alerts.mismatch.length} warn />
            <Fact label="Pagos repetidos" value={alerts.extraPayments.length} warn />
          </dl>
        ) : null}
      </section>

      {hasAlerts ? (
        <section aria-label="Alertas" className="flex flex-col gap-2">
          {alerts.mismatch.map((s) => (
            <Alert key={`m-${s.id}`}>
              <strong>{s.concept}</strong> (ref. {s.numRef}): se pagó un monto distinto al cobrado. No se facturó; revísalo con tu
              cliente.
            </Alert>
          ))}
          {alerts.extraPayments.map((s) => (
            <Alert key={`e-${s.id}`}>
              <strong>{s.concept}</strong> (ref. {s.numRef}): llegó {s.extraPayments === 1 ? "otro pago" : `${s.extraPayments} pagos más`} al
              mismo QR. No se facturó doble; conviene devolverlo.
            </Alert>
          ))}
          {alerts.invoiceFailed.map((s) => (
            <Alert key={`f-${s.id}`}>
              <strong>{s.concept}</strong> (ref. {s.numRef}): el pago está registrado, pero la factura tuvo un error.
            </Alert>
          ))}
        </section>
      ) : null}

      {selected.sales.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title={isToday ? "Aún no hay ventas hoy" : "Este día no tuvo ventas"}
          description={
            isToday
              ? "Registra una venta para generar su cobro CoDi. Cuando tu cliente pague, aparecerá aquí como pagada."
              : "Elige otro día para ver sus ventas."
          }
        />
      ) : (
        <section aria-label={`Ventas: ${dayName}`} className="@container overflow-hidden rounded-2xl bg-card shadow-sheet">
          <ul>
            {selected.sales.map((s) => {
              const status = effectiveSaleStatus(s.status, s.expiresAt, now);
              return (
                <SaleRow
                  key={s.id}
                  highlight={highlighted.has(s.id)}
                  sale={{
                    id: s.id,
                    concept: s.concept,
                    numRef: s.numRef,
                    amount: s.amount,
                    status,
                    invoice: s.invoice,
                    invoiceEmailError: s.invoiceEmailError,
                    time: timeFmt.format(s.createdAt),
                    href: `/cobro/${s.id}`,
                    // Only while the QR can still be paid: an expired QR needs a new charge.
                    verifiable: status === "PENDING",
                  }}
                />
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}

function Fact({ label, value, warn = false }: { label: string; value: number; warn?: boolean }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <dt className="text-muted-foreground">{label}:</dt>
      <dd className={cn("font-semibold", warn && value > 0 && "text-alert")}>{value}</dd>
    </div>
  );
}

function Alert({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-lg border border-alert bg-sheet px-4 py-3 text-sm">
      <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-alert" />
      <span>{children}</span>
    </p>
  );
}
