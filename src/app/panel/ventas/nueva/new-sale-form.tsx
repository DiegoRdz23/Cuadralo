"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useChargeAccess } from "@/lib/auth/use-charge-access";
import { Switch } from "@/components/ui/switch";
import { inputClass } from "@/components/ui/field";
import { clientAuth } from "@/lib/firebase/client";
import { focusFirstInvalid } from "@/lib/forms/focus-first-invalid";
import { fiscalErrors } from "@/lib/invoices/validation";
import { parseAmount } from "@/lib/sales/amount";
import { cfdiUses, taxSystems } from "@/lib/sales/sat-catalogs";
import { createSaleSchema, fieldErrors } from "@/lib/sales/schema";
import { cn } from "@/lib/utils";

const inputCls = inputClass;

function Field({
  label,
  name,
  error,
  hint,
  children,
  className,
}: {
  label: string;
  name: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={name} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${name}-error`} className="text-sm font-medium text-alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${name}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function NewSaleForm() {
  // Accounts outside the team see ChargeLockedNotice; the server enforces it too.
  const locked = useChargeAccess() === "locked";
  const router = useRouter();
  const [concept, setConcept] = useState("");
  const [amount, setAmount] = useState("");
  const [withInvoice, setWithInvoice] = useState(true);
  const [customer, setCustomer] = useState({ legalName: "", taxId: "", taxSystem: "612", zip: "", email: "", cfdiUse: "G03" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const set = (k: keyof typeof customer) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setCustomer((c) => ({ ...c, [k]: e.target.value }));
  const a11y = (name: string, hint = false) => ({
    id: name,
    name,
    "aria-invalid": !!errors[name],
    "aria-describedby": errors[name] ? `${name}-error` : hint ? `${name}-hint` : undefined,
    "aria-required": true,
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    setFormError(null);
    // Everything in capitals except the email (the schema does the same on the server).
    const upperCustomer = { ...customer, legalName: customer.legalName.toUpperCase(), taxId: customer.taxId.toUpperCase() };
    const payload = {
      concept: concept.toUpperCase(),
      amount: parseAmount(amount),
      mode: "VENDOR" as const,
      ...(withInvoice ? { customer: upperCustomer } : {}),
    };
    const parsed = createSaleSchema.safeParse(payload);
    // Format first (schema), then SAT cross-field rules (RFC type ↔ régimen ↔ uso de CFDI, CP).
    const errs: Record<string, string> = parsed.success ? {} : fieldErrors(parsed.error);
    if (withInvoice) {
      for (const [field, message] of Object.entries(fiscalErrors(upperCustomer))) {
        errs[`customer.${field}`] ??= message;
      }
    }
    if (!parsed.success || Object.keys(errs).length > 0) {
      setErrors(errs);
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

  return (
    <form onSubmit={submit} noValidate className="flex max-w-2xl flex-col gap-8">
      <fieldset className="grid gap-4 sm:grid-cols-[1fr_12rem]">
        <legend className="mb-3 text-lg font-semibold">Venta</legend>
        <Field label="Concepto" name="concept" error={errors.concept} hint={`${concept.length}/40. Tu cliente lo ve en su banco.`}>
          <input {...a11y("concept", true)} className={cn(inputCls, "uppercase")} autoCapitalize="characters" maxLength={40} value={concept} onChange={(e) => setConcept(e.target.value)} />
        </Field>
        <Field label="Monto (MXN)" name="amount" error={errors.amount}>
          <input
            {...a11y("amount")}
            className={cn(inputCls, "text-right font-semibold")}
            inputMode="decimal"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </Field>
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-3 text-lg font-semibold">Factura</legend>
        <label className="flex min-h-11 items-center gap-3 text-base">
          <Switch checked={withInvoice} onChange={(e) => setWithInvoice(e.target.checked)} />
          Facturar al cliente en cuanto pague
        </label>
        {withInvoice ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="RFC" name="customer.taxId" error={errors["customer.taxId"]} hint="13 caracteres si es persona física, 12 si es empresa.">
              <input {...a11y("customer.taxId", true)} className={cn(inputCls, "uppercase")} autoCapitalize="characters" autoComplete="off" spellCheck={false} maxLength={13} value={customer.taxId} onChange={set("taxId")} />
            </Field>
            <Field label="Razón social o nombre" name="customer.legalName" error={errors["customer.legalName"]}>
              <input {...a11y("customer.legalName")} className={cn(inputCls, "uppercase")} autoCapitalize="characters" value={customer.legalName} onChange={set("legalName")} />
            </Field>
            <Field label="Régimen fiscal" name="customer.taxSystem" error={errors["customer.taxSystem"]}>
              <select {...a11y("customer.taxSystem")} className={inputCls} value={customer.taxSystem} onChange={set("taxSystem")}>
                {taxSystems.map((t) => (
                  <option key={t.code} value={t.code}>
                    {t.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Código postal fiscal" name="customer.zip" error={errors["customer.zip"]}>
              <input {...a11y("customer.zip")} className={inputCls} inputMode="numeric" maxLength={5} value={customer.zip} onChange={set("zip")} />
            </Field>
            <Field label="Uso del CFDI" name="customer.cfdiUse" error={errors["customer.cfdiUse"]}>
              <select {...a11y("customer.cfdiUse")} className={inputCls} value={customer.cfdiUse} onChange={set("cfdiUse")}>
                {cfdiUses.map((u) => (
                  <option key={u.code} value={u.code}>
                    {u.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Correo para enviar la factura" name="customer.email" error={errors["customer.email"]}>
              <input {...a11y("customer.email")} className={inputCls} type="email" value={customer.email} onChange={set("email")} />
            </Field>
          </div>
        ) : null}
      </fieldset>

      {formError ? (
        <p role="alert" className="rounded-md border border-alert/40 bg-alert/5 p-3 font-medium text-alert">
          {formError}
        </p>
      ) : null}

      <div>
        <Button type="submit" size="lg" disabled={pending || locked} pending={pending}>
          {pending ? "Creando cobro…" : "Cobrar"}
        </Button>
      </div>
    </form>
  );
}
