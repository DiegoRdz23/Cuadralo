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
  addPeriods,
  defaultPeriod,
  digestPeriods,
  HISTORY_PERIODS,
  panelHistoryStart,
  periodStart,
  summarizeSales,
  type PanelSale,
  type PeriodDigest,
  type PeriodUnit,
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
const dayMonthFmt = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short" });
const shortMonthFmt = new Intl.DateTimeFormat("es-MX", { month: "short", year: "numeric" });
const longMonthFmt = new Intl.DateTimeFormat("es-MX", { month: "long", year: "numeric" });

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const UNITS: { unit: PeriodUnit; label: string }[] = [
  { unit: "day", label: "Día" },
  { unit: "week", label: "Semana" },
  { unit: "month", label: "Mes" },
];

/** Words that change with the unit: "Hoy" / "Esta semana" / "Este mes", and so on. */
const UNIT_TEXT: Record<
  PeriodUnit,
  { current: string; previous: string; pickerLabel: string; emptyCurrent: string; emptyPast: string; fallback: string }
> = {
  day: {
    current: "Hoy",
    previous: "Ayer",
    pickerLabel: `Días con ventas (últimos ${HISTORY_PERIODS.day} días)`,
    emptyCurrent: "Aún no hay ventas hoy",
    emptyPast: "Este día no tuvo ventas",
    fallback:
      "Hoy aún no hay ventas, así que te mostramos el último día con ventas. Cuando registres una, el panel cambia a hoy.",
  },
  week: {
    current: "Esta semana",
    previous: "Semana pasada",
    pickerLabel: `Semanas con ventas (últimas ${HISTORY_PERIODS.week} semanas)`,
    emptyCurrent: "Aún no hay ventas esta semana",
    emptyPast: "Esta semana no tuvo ventas",
    fallback:
      "Esta semana aún no hay ventas, así que te mostramos la última semana con ventas. Cuando registres una, el panel cambia a esta semana.",
  },
  month: {
    current: "Este mes",
    previous: "Mes pasado",
    pickerLabel: `Meses con ventas (últimos ${HISTORY_PERIODS.month} meses)`,
    emptyCurrent: "Aún no hay ventas este mes",
    emptyPast: "Este mes no tuvo ventas",
    fallback:
      "Este mes aún no hay ventas, así que te mostramos el último mes con ventas. Cuando registres una, el panel cambia a este mes.",
  },
};

/** "7 dic – 13 dic" for the week that starts at `start`. */
function weekRange(start: number): string {
  return `${dayMonthFmt.format(start)} – ${dayMonthFmt.format(addDays(start, 6))}`;
}

/** Picker label: "Hoy", "Semana pasada", "7 dic – 13 dic", "nov 2026"… */
function shortPeriodLabel(unit: PeriodUnit, start: number, current: number): string {
  const t = UNIT_TEXT[unit];
  if (start === current) return t.current;
  if (start === addPeriods(current, -1, unit)) return t.previous;
  if (unit === "week") return weekRange(start);
  if (unit === "month") return shortMonthFmt.format(start);
  return shortDayFmt.format(start);
}

/** Heading: "Hoy, domingo 13 de diciembre", "Esta semana, 14 dic – 20 dic", "Este mes, diciembre de 2026". */
function longPeriodLabel(unit: PeriodUnit, start: number, current: number): string {
  const date =
    unit === "week" ? weekRange(start) : unit === "month" ? longMonthFmt.format(start) : longDayFmt.format(start);
  const t = UNIT_TEXT[unit];
  if (start === current) return `${t.current}, ${date}`;
  if (start === addPeriods(current, -1, unit)) return `${t.previous}, ${date}`;
  return unit === "week" ? `Semana del ${date}` : capitalize(date);
}

/** Seller ledger by day, week or month. Listens to Firestore; never polls pey. */
export function LivePanel() {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [now, setNow] = useState<number | null>(null);
  const [unit, setUnit] = useState<PeriodUnit>("day");
  /** Period the seller picked; null follows the default (the current one, or the latest with sales). */
  const [picked, setPicked] = useState<number | null>(null);
  const [highlighted, setHighlighted] = useState<ReadonlySet<string>>(new Set());
  const [announcement, setAnnouncement] = useState("");
  const seen = useRef<Map<string, SaleStatus>>(new Map());
  const timers = useRef<number[]>([]);

  // AuthGate only renders the panel once signed in; the uid scopes the query to this account's sales.
  const uid = useAuthUser()?.uid;

  useEffect(() => {
    if (!uid) return;
    // Same query shape as before (only the start moves), so the existing createdBy+createdAt index covers it.
    const since = panelHistoryStart(Date.now());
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
  const current = now === null ? null : periodStart(now, unit);
  const periods = useMemo(
    () => (sales && now !== null ? digestPeriods(sales, now, unit) : null),
    [sales, now, unit],
  );

  if (state.kind === "loading" || (state.kind === "ready" && (current === null || !periods))) {
    return (
      <p role="status" className="py-12 text-center text-muted-foreground">
        Cargando ventas…
      </p>
    );
  }
  if (state.kind === "error" || !sales || !periods || current === null || now === null) {
    return (
      <p role="alert" className="rounded-lg border border-alert bg-sheet px-4 py-6 text-center">
        No pudimos cargar tus ventas. Revisa tu conexión y recarga la página.
      </p>
    );
  }

  const text = UNIT_TEXT[unit];
  const autoPeriod = defaultPeriod(
    periods.map((p) => p.start),
    current,
  );
  // A picked period can fall out of the window when the day changes; fall back to the default then.
  const selectedStart =
    picked !== null && (picked === current || periods.some((p) => p.start === picked)) ? picked : autoPeriod;
  const selected: PeriodDigest = periods.find((p) => p.start === selectedStart) ?? {
    start: selectedStart,
    sales: [],
    summary: summarizeSales([], now),
  };
  // Picker: the current period always first (so the seller can come back to it), then every one with sales.
  const pickerPeriods: PeriodDigest[] = periods.some((p) => p.start === current)
    ? periods
    : [{ start: current, sales: [], summary: summarizeSales([], now) }, ...periods];
  const showingFallback = picked === null && selectedStart !== current;
  const isCurrent = selectedStart === current;
  const periodName = longPeriodLabel(unit, selectedStart, current);
  const summary = selected.summary;

  const { alerts } = summary;
  const hasAlerts = alerts.mismatch.length + alerts.extraPayments.length + alerts.invoiceFailed.length > 0;

  return (
    <>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <div className="flex flex-col gap-3">
        {/* Unit switch: same sunken well and raised choice as the period picker. */}
        <div
          role="group"
          aria-label="Ver ventas por"
          className="flex w-max gap-1 rounded-xl bg-[var(--c-well)] p-1 shadow-[var(--shadow-well)]"
        >
          {UNITS.map((u) => {
            const active = u.unit === unit;
            return (
              <button
                key={u.unit}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setUnit(u.unit);
                  setPicked(null);
                }}
                className={cn(
                  "flex min-h-11 min-w-20 items-center justify-center gap-1 rounded-lg px-4 text-sm font-semibold outline-none",
                  "transition-[background-color,color] duration-150 motion-reduce:transition-none",
                  "focus-visible:ring-[3px] focus-visible:ring-ring",
                  active ? "bg-sheet text-ink shadow-[var(--shadow-raise-soft)]" : "text-ink hover:bg-sheet/60",
                )}
              >
                {active ? <Check aria-hidden className="cq-pop size-3.5 text-paid-ink" strokeWidth={3} /> : null}
                {u.label}
              </button>
            );
          })}
        </div>

        {pickerPeriods.length > 1 ? (
          <nav aria-label={text.pickerLabel} className="-mx-1 overflow-x-auto px-1 pb-1">
            {/* Segmented group: the periods sit in a sunken well; the chosen one is raised and checked. */}
            <ul className="flex w-max gap-1 rounded-xl bg-[var(--c-well)] p-1 shadow-[var(--shadow-well)]">
              {pickerPeriods.map((p) => {
                const active = p.start === selectedStart;
                const alertCount =
                  p.summary.alerts.mismatch.length +
                  p.summary.alerts.extraPayments.length +
                  p.summary.alerts.invoiceFailed.length;
                return (
                  <li key={p.start} className="shrink-0">
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPicked(p.start)}
                      className={cn(
                        "flex min-h-11 min-w-28 flex-col items-start rounded-lg px-3 py-2 text-left outline-none",
                        "transition-[background-color,color] duration-150 motion-reduce:transition-none",
                        "focus-visible:ring-[3px] focus-visible:ring-ring",
                        active ? "bg-sheet text-ink shadow-[var(--shadow-raise-soft)]" : "text-ink hover:bg-sheet/60",
                      )}
                    >
                      <span className="flex items-center gap-1 text-sm font-semibold whitespace-nowrap">
                        {active ? <Check aria-hidden className="cq-pop size-3.5 text-paid-ink" strokeWidth={3} /> : null}
                        {shortPeriodLabel(unit, p.start, current)}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {p.summary.total === 0 ? "Sin ventas" : `${formatMXN(p.summary.paid.amount)} cobrado`}
                      </span>
                      {alertCount > 0 ? (
                        <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-alert">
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
      </div>

      <div className="flex flex-col gap-1">
        <h2 className="flex items-center gap-2 text-xl font-semibold">
          <CalendarDays aria-hidden className="size-5 text-muted-foreground" />
          {periodName}
        </h2>
        {showingFallback ? <p className="text-sm text-muted-foreground">{text.fallback}</p> : null}
      </div>

      <section aria-label={`Resumen: ${periodName}`} className="flex flex-col gap-3">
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
          title={isCurrent ? text.emptyCurrent : text.emptyPast}
          description={
            isCurrent
              ? "Registra una venta para generar su cobro CoDi. Cuando tu cliente pague, aparecerá aquí como pagada."
              : "Elige otro periodo para ver sus ventas."
          }
        />
      ) : (
        <section aria-label={`Ventas: ${periodName}`} className="@container overflow-hidden rounded-2xl bg-card shadow-sheet">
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
                    // A week or month spans several days, so its rows also say which day.
                    time:
                      unit === "day"
                        ? timeFmt.format(s.createdAt)
                        : `${shortDayFmt.format(s.createdAt)}, ${timeFmt.format(s.createdAt)}`,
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
