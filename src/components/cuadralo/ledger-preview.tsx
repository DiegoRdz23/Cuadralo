"use client";

import { useEffect, useState } from "react";
import { SaleRow, type SaleRowData } from "./sale-row";

const rows: SaleRowData[] = [
  { id: "a", concept: "Lente 50 mm f/1.8", numRef: "1042", amount: 3450, status: "PAID", invoice: "ISSUED", time: "10:12", demo: true },
  { id: "b", concept: "Tripié de aluminio", numRef: "1043", amount: 1280, status: "PENDING", invoice: "PENDING", time: "11:40", demo: true },
  { id: "c", concept: "Limpieza de sensor", numRef: "1044", amount: 650, status: "PENDING", invoice: "PENDING", time: "12:05", demo: true },
];

/**
 * Landing illustration: one row flips Pendiente → Pagada once, the single
 * motion moment on the page. Respects prefers-reduced-motion.
 */
export function LedgerPreview() {
  const [paid, setPaid] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = window.setTimeout(() => setPaid(true), reduce ? 0 : 1400);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <figure className="grid-paper rounded-xl border p-3 sm:p-4">
      <div className="overflow-hidden rounded-lg border bg-sheet shadow-sheet">
        <div className="flex items-baseline justify-between border-b border-grid px-4 py-3">
          <span className="font-semibold">Ventas de hoy</span>
          <span className="text-sm text-muted-foreground">Tienda de cámaras</span>
        </div>
        <ul aria-live="polite" className="@container">
          {rows.map((r) => {
            const flip = r.id === "b" && paid;
            return (
              <SaleRow
                key={r.id}
                highlight={flip}
                sale={flip ? { ...r, status: "PAID", invoice: "ISSUED" } : r}
              />
            );
          })}
        </ul>
      </div>
      <figcaption className="px-1 pt-3 text-sm text-muted-foreground">
        Ejemplo: la venta del tripié se cuadra en cuanto el cliente paga.
      </figcaption>
    </figure>
  );
}
