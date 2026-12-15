"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useChargeAccess } from "@/lib/auth/use-charge-access";
import { inputClass } from "@/components/ui/field";
import { clientAuth } from "@/lib/firebase/client";
import { focusFirstInvalid } from "@/lib/forms/focus-first-invalid";
import { parseAmount } from "@/lib/sales/amount";
import { createSaleSchema, fieldErrors } from "@/lib/sales/schema";
import { cn } from "@/lib/utils";
import { tableConcept } from "./concept";

const inputCls = inputClass;

/** Modo B: concept + amount, no tax data. The customer asks for the CFDI after paying (/factura/[token]). */
export function TableSaleForm() {
  // Accounts outside the team see ChargeLockedNotice; the server enforces it too.
  const locked = useChargeAccess() === "locked";
  const router = useRouter();
  const [table, setTable] = useState("");
  const [amount, setAmount] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    setFormError(null);
    const payload = { concept: tableConcept(table), amount: parseAmount(amount), mode: "RESTAURANT" as const };
    const parsed = createSaleSchema.safeParse(payload);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      focusFirstInvalid(form);
      return;
    }
    setErrors({});
    setPending(true);
    try {
      const token = await clientAuth().currentUser?.getIdToken();
      const res = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token ?? ""}` },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        if (json?.error?.fields) {
          setErrors(json.error.fields);
          focusFirstInvalid(form);
        }
        setFormError(json?.error?.message ?? "No pudimos crear el cobro. Inténtalo de nuevo.");
        setPending(false);
        return;
      }
      router.push(`/cobro/${json.saleId}`);
    } catch {
      setFormError("Sin conexión. Revisa tu internet e inténtalo de nuevo.");
      setPending(false);
    }
  }

  const conceptError = errors.concept;
  const amountError = errors.amount;

  return (
    <form onSubmit={submit} noValidate className="flex max-w-xl flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="table" className="text-sm font-medium">
            Mesa o cuenta
          </label>
          <input
            id="table"
            name="table"
            className={cn(inputCls, "uppercase")}
            autoCapitalize="characters"
            autoComplete="off"
            placeholder="4"
            maxLength={40}
            value={table}
            aria-invalid={!!conceptError}
            aria-describedby={conceptError ? "table-error" : "table-hint"}
            onChange={(e) => setTable(e.target.value)}
          />
          {conceptError ? (
            <p id="table-error" className="text-sm font-medium text-alert">
              {conceptError}
            </p>
          ) : (
            <p id="table-hint" className="text-sm text-muted-foreground">
              Tu cliente verá «{tableConcept(table)}» en su banco.
            </p>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="amount" className="text-sm font-medium">
            Total de la cuenta (MXN)
          </label>
          <input
            id="amount"
            name="amount"
            className={cn(inputCls, "text-right font-semibold")}
            inputMode="decimal"
            placeholder="0.00"
            value={amount}
            aria-invalid={!!amountError}
            aria-describedby={amountError ? "amount-error" : undefined}
            aria-required="true"
            onChange={(e) => setAmount(e.target.value)}
          />
          {amountError ? (
            <p id="amount-error" className="text-sm font-medium text-alert">
              {amountError}
            </p>
          ) : null}
        </div>
      </div>

      {formError ? (
        <p role="alert" className="rounded-md border border-alert/40 bg-alert/5 p-3 font-medium text-alert">
          {formError}
        </p>
      ) : null}

      <div>
        <Button type="submit" size="lg" disabled={pending || locked} pending={pending}>
          {pending ? "Creando cobro…" : "Cobrar la cuenta"}
        </Button>
      </div>
    </form>
  );
}
