"use client";

import { signInWithEmailAndPassword } from "firebase/auth";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import { signInError } from "@/lib/auth/messages";
import { clientAuth } from "@/lib/firebase/client";
import { useAuthUser } from "@/lib/firebase/use-auth";

const inputCls = inputClass;

export function LoginForm({ demo }: { demo: { email: string; password: string } | null }) {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const user = useAuthUser();
  const target = next?.startsWith("/panel") ? next : "/panel";

  // Already signed in (or the route was kept alive after a sign-in): go to the panel.
  useEffect(() => {
    if (user) router.replace(target);
  }, [user, router, target]);

  // Next keeps this route alive while hidden; don't come back stuck on "Entrando…".
  useLayoutEffect(() => () => setPending(false), []);

  async function signIn(e: string, p: string) {
    setPending(true);
    setError(null);
    try {
      await signInWithEmailAndPassword(clientAuth(), e, p);
      router.replace(target);
      // Fallback: a client navigation from a stale deployment can stall; force a full load.
      window.setTimeout(() => {
        if (window.location.pathname === "/login") window.location.assign(target);
      }, 4000);
    } catch (err) {
      setError(signInError(err));
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {demo ? (
        <div className="grid-paper rounded-lg border p-4">
          <p className="font-semibold">Cuenta de prueba para el jurado</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Correo: <span className="font-medium text-ink">{demo.email}</span>
            <br />
            Contraseña: <span className="font-medium text-ink">{demo.password}</span>
          </p>
          <Button className="mt-3" variant="outline" disabled={pending} onClick={() => signIn(demo.email, demo.password)}>
            Entrar con la cuenta de prueba
          </Button>
        </div>
      ) : null}

      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          signIn(email, password);
        }}
      >
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Correo
          <input
            className={inputCls}
            type="email"
            autoComplete="email"
            required
            aria-invalid={!!error}
            aria-describedby={error ? "login-error" : undefined}
            value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Contraseña
          <input
            className={inputCls}
            type="password"
            autoComplete="current-password"
            required
            aria-invalid={!!error}
            aria-describedby={error ? "login-error" : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error ? (
          <p id="login-error" role="alert" className="text-sm font-medium text-alert">
            {error}
          </p>
        ) : null}
        <Button type="submit" size="lg" disabled={pending} pending={pending}>
          {pending ? "Entrando…" : "Entrar"}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        ¿Aún no tienes cuenta?{" "}
        <Link
          href={next ? `/registro?next=${encodeURIComponent(next)}` : "/registro"}
          className="inline-flex min-h-11 items-center rounded-md font-semibold text-ink underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
        >
          Crea una
        </Link>
      </p>
    </div>
  );
}
