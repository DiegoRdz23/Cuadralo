"use client";

import { CircleCheck } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PRIVACY_PATH } from "@/lib/privacy";
import { inputClass } from "@/components/ui/field";
import { focusFirstInvalid } from "@/lib/forms/focus-first-invalid";
import { fiscalCustomerSchema } from "@/lib/invoices/validation";
import { cfdiUses, taxSystems } from "@/lib/sales/sat-catalogs";
import { fieldErrors } from "@/lib/sales/schema";
import { cn } from "@/lib/utils";
import { InvoiceDownloads } from "./invoice-downloads";

const inputCls = inputClass;

function Field({
  label,
  name,
  error,
  hint,
  children,
}: {
  label: string;
  name: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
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

type Done = { outcome: "ISSUED" | "PENDING" | "IN_PROGRESS" };

/** Modo B: the customer's tax data, validated with the SAT rules before it reaches Facturapi. */
export function InvoiceRequestForm({ token, previousError }: { token: string; previousError?: string }) {
  const [c, setC] = useState({ taxId: "", legalName: "", taxSystem: "612", zip: "", cfdiUse: "G03", email: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(
    previousError ? `${previousError} Revisa tus datos y envíalos de nuevo.` : null,
  );
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState<Done | null>(null);

  const set = (k: keyof typeof c) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setC((prev) => ({ ...prev, [k]: e.target.value }));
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
    const parsed = fiscalCustomerSchema.safeParse(c);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      focusFirstInvalid(form);
      return;
    }
    setErrors({});
    setPending(true);
    try {
      const res = await fetch(`/api/invoice-requests/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        if (json?.error?.fields) {
          setErrors(json.error.fields);
          focusFirstInvalid(form);
        }
        setFormError(json?.error?.message ?? "No pudimos pedir tu factura. Inténtalo de nuevo.");
        return;
      }
      if (json.outcome === "FAILED") {
        setFormError(`${json.error ?? "No pudimos timbrar tu factura."} Revisa tus datos y envíalos de nuevo.`);
        return;
      }
      setDone({ outcome: json.outcome });
    } catch {
      setFormError("Sin conexión. Revisa tu internet e inténtalo de nuevo.");
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return done.outcome === "ISSUED" ? (
      <div role="status" className="flex flex-col items-center gap-3 rounded-xl border-2 border-paid bg-paid/10 px-6 py-10 text-center animate-in fade-in zoom-in-95 duration-500 motion-reduce:animate-none">
        <CircleCheck aria-hidden className="size-14 text-paid-ink" />
        <p className="text-2xl font-bold">Factura enviada</p>
        <p>Te la mandamos a {c.email.trim().toLowerCase()}.</p>
        <InvoiceDownloads token={token} />
      </div>
    ) : (
      <div role="status" className="flex flex-col items-center gap-2 rounded-2xl bg-sheet shadow-sheet px-6 py-10 text-center">
        <p className="text-xl font-semibold">Tu factura se está timbrando</p>
        <p className="text-muted-foreground">Te llegará a {c.email.trim().toLowerCase()} en unos minutos. Puedes volver a abrir este enlace para descargarla.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <p className="text-muted-foreground">Escribe tus datos como aparecen en tu Constancia de Situación Fiscal. Todos los campos son obligatorios.</p>
      <Field label="RFC" name="taxId" error={errors.taxId} hint="13 caracteres si eres persona física, 12 si es empresa.">
        <input
          {...a11y("taxId", true)}
          className={cn(inputCls, "uppercase")}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          maxLength={13}
          value={c.taxId}
          onChange={set("taxId")}
        />
      </Field>
      <Field label="Nombre o razón social" name="legalName" error={errors.legalName} hint="Sin «S.A. de C.V.» ni otro régimen societario.">
        <input
          {...a11y("legalName", true)}
          className={cn(inputCls, "uppercase")}
          autoCapitalize="characters"
          autoComplete="off"
          value={c.legalName}
          onChange={set("legalName")}
        />
      </Field>
      <Field label="Régimen fiscal" name="taxSystem" error={errors.taxSystem}>
        <select {...a11y("taxSystem")} className={inputCls} value={c.taxSystem} onChange={set("taxSystem")}>
          {taxSystems.map((t) => (
            <option key={t.code} value={t.code}>
              {t.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Código postal fiscal" name="zip" error={errors.zip}>
        <input {...a11y("zip")} className={inputCls} inputMode="numeric" autoComplete="postal-code" maxLength={5} value={c.zip} onChange={set("zip")} />
      </Field>
      <Field label="Uso del CFDI" name="cfdiUse" error={errors.cfdiUse}>
        <select {...a11y("cfdiUse")} className={inputCls} value={c.cfdiUse} onChange={set("cfdiUse")}>
          {cfdiUses.map((u) => (
            <option key={u.code} value={u.code}>
              {u.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Correo para recibir la factura" name="email" error={errors.email}>
        <input {...a11y("email")} className={inputCls} type="email" autoComplete="email" value={c.email} onChange={set("email")} />
      </Field>

      {formError ? (
        <p role="alert" className="rounded-md border border-alert/40 bg-alert/5 p-3 font-medium text-alert">
          {formError}
        </p>
      ) : null}

      <Button type="submit" size="lg" disabled={pending} pending={pending} className="w-full">
        {pending ? "Timbrando tu factura…" : "Enviar mi factura"}
      </Button>
      <p className="text-sm text-muted-foreground">
        Usamos estos datos solo para timbrar tu factura y enviártela. Lee el{" "}
        <Link href={PRIVACY_PATH} className="font-medium text-ink underline underline-offset-4">
          aviso de privacidad
        </Link>
        .
      </p>
    </form>
  );
}
