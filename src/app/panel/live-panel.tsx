"use client";

import { collection, onSnapshot, orderBy, query, Timestamp, where } from "firebase/firestore";
import { Receipt, TriangleAlert } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { EmptyState } from "@/components/cuadralo/empty-state";
import { KpiCard } from "@/components/cuadralo/kpi-card";
import { SaleRow } from "@/components/cuadralo/sale-row";
import { clientDb } from "@/lib/firebase/client";
import { saleStatusLabel } from "@/lib/sales/labels";
import { startOfDay, summarizeSales, type PanelSale } from "@/lib/sales/summary";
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

/** Seller ledger for today. Listens to Firestore; never polls pey. */
export function LivePanel() {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [now, setNow] = useState<number | null>(null);
  const [highlighted, setHighlighted] = useState<ReadonlySet<string>>(new Set());
  const [announcement, setAnnouncement] = useState("");
  const seen = useRef<Map<string, SaleStatus>>(new Map());
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const since = Timestamp.fromMillis(startOfDay(Date.now()));
    const q = query(collection(clientDb(), "sales"), where("createdAt", ">=", since), orderBy("createdAt", "desc"));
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
  }, []);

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
  const clock = now ?? 0;
  const summary = useMemo(() => (sales ? summarizeSales(sales, clock) : null), [sales, clock]);

  if (state.kind === "loading") {
    return (
      <p role="status" className="py-12 text-center text-muted-foreground">
        Cargando ventas…
      </p>
    );
  }
  if (state.kind === "error" || !sales || !summary) {
    return (
      <p role="alert" className="rounded-lg border border-alert bg-sheet px-4 py-6 text-center">
        No pudimos cargar tus ventas. Revisa tu conexión y recarga la página.
      </p>
    );
  }

  const { alerts } = summary;
  const hasAlerts = alerts.mismatch.length + alerts.extraPayments.length + alerts.invoiceFailed.length > 0;

  return (
    <>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <section aria-label="Resumen del día" className="grid gap-3 sm:grid-cols-3">
        <KpiCard label="Cobrado" amount={summary.paid.amount} count={summary.paid.count} tone="paid" />
        <KpiCard label="Pendiente" amount={summary.pending.amount} count={summary.pending.count} tone="pending" />
        <KpiCard label="Vencido" amount={summary.expired.amount} count={summary.expired.count} tone="expired" />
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

      {sales.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="Aún no hay ventas hoy"
          description="Registra una venta para generar su cobro CoDi. Cuando tu cliente pague, aparecerá aquí como pagada."
        />
      ) : (
        <section aria-label="Ventas de hoy" className="@container overflow-hidden rounded-lg border bg-card">
          <ul>
            {sales.map((s) => (
              <SaleRow
                key={s.id}
                highlight={highlighted.has(s.id)}
                sale={{
                  id: s.id,
                  concept: s.concept,
                  numRef: s.numRef,
                  amount: s.amount,
                  status: now === null ? s.status : effectiveSaleStatus(s.status, s.expiresAt, now),
                  invoice: s.invoice,
                  invoiceEmailError: s.invoiceEmailError,
                  time: timeFmt.format(s.createdAt),
                  href: `/cobro/${s.id}`,
                  // Only while the QR can still be paid: an expired QR needs a new charge.
                  verifiable: now !== null && effectiveSaleStatus(s.status, s.expiresAt, now) === "PENDING",
                }}
              />
            ))}
          </ul>
        </section>
      )}
    </>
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
