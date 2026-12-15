"use client";

import { createUserWithEmailAndPassword } from "firebase/auth";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { PRIVACY_PATH } from "@/lib/privacy";
import { inputClass } from "@/components/ui/field";
import { MIN_PASSWORD_LENGTH, signUpError, validateSignUp, type SignUpField } from "@/lib/auth/messages";
import { clientAuth } from "@/lib/firebase/client";
import { useAuthUser } from "@/lib/firebase/use-auth";
import { focusFirstInvalid } from "@/lib/forms/focus-first-invalid";

type Errors = Partial<Record<SignUpField, string>>;

function FieldError({ id, children }: { id: string; children?: string }) {
  if (!children) return null;
  return (
    <p id={id} className="text-sm font-medium text-alert">
      {children}
    </p>
  );
}

export function SignUpForm() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const formRef = useRef<HTMLFormElement>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const user = useAuthUser();
  const target = next?.startsWith("/panel") ? next : "/panel";

  // Signed in already (or right after creating the account): go to the panel.
  useEffect(() => {
    if (user) router.replace(target);
  }, [user, router, target]);

  // Next keeps this route alive while hidden; don't come back stuck on "Creando…".
  useLayoutEffect(() => () => setPending(false), []);

  async function submit() {
    const found = validateSignUp({ email, password, confirm });
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length) {
      focusFirstInvalid(formRef.current);
      return;
    }
    setPending(true);
    try {
      // Firebase signs the new account in right away.
      await createUserWithEmailAndPassword(clientAuth(), email.trim(), password);
      router.replace(target);
      // Fallback: a client navigation from a stale deployment can stall; force a full load.
      window.setTimeout(() => {
        if (window.location.pathname === "/registro") window.location.assign(target);
      }, 4000);
    } catch (err) {
      const { field, message } = signUpError(err);
      if (field) {
        setErrors({ [field]: message });
        focusFirstInvalid(formRef.current);
      } else {
        setFormError(message);
      }
      setPending(false);
    }
  }

  const describedBy = (field: SignUpField, hint?: string) =>
    [hint, errors[field] ? `signup-${field}-error` : undefined].filter(Boolean).join(" ") || undefined;

  return (
    <div className="flex flex-col gap-6">
      <form
        ref={formRef}
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="flex flex-col gap-1.5">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Correo
            <input
              className={inputClass}
              type="email"
              autoComplete="email"
              required
              aria-invalid={!!errors.email}
              aria-describedby={describedBy("email")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <FieldError id="signup-email-error">{errors.email}</FieldError>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Contraseña
            <input
              className={inputClass}
              type="password"
              autoComplete="new-password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              aria-invalid={!!errors.password}
              aria-describedby={describedBy("password", "signup-password-hint")}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <span id="signup-password-hint" className="text-sm font-normal text-muted-foreground">
            Al menos {MIN_PASSWORD_LENGTH} caracteres.
          </span>
          <FieldError id="signup-password-error">{errors.password}</FieldError>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Confirma tu contraseña
            <input
              className={inputClass}
              type="password"
              autoComplete="new-password"
              required
              aria-invalid={!!errors.confirm}
              aria-describedby={describedBy("confirm")}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </label>
          <FieldError id="signup-confirm-error">{errors.confirm}</FieldError>
        </div>
        {formError ? (
          <p role="alert" className="text-sm font-medium text-alert">
            {formError}
          </p>
        ) : null}
        <Button type="submit" size="lg" disabled={pending} pending={pending}>
          {pending ? "Creando tu cuenta…" : "Crear cuenta"}
        </Button>
        <p className="text-sm text-muted-foreground">
          Usamos tu correo solo para tu cuenta. Lee el{" "}
          <Link href={PRIVACY_PATH} className="font-medium text-ink underline underline-offset-4">
            aviso de privacidad
          </Link>
          .
        </p>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        ¿Ya tienes cuenta?{" "}
        <Link
          href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}
          className="inline-flex min-h-11 items-center rounded-md font-semibold text-ink underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
        >
          Entra
        </Link>
      </p>
    </div>
  );
}
