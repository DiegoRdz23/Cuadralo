"use client";

import { FirebaseError } from "firebase/app";
import { signInWithEmailAndPassword } from "firebase/auth";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { clientAuth } from "@/lib/firebase/client";
import { useAuthUser } from "@/lib/firebase/use-auth";

const inputCls =
  "h-11 w-full rounded-md border border-input bg-sheet px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring";

function loginError(e: unknown): string {
  const code = e instanceof FirebaseError ? e.code : "";
  if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found")
    return "El correo o la contraseña no coinciden.";
  if (code === "auth/too-many-requests") return "Demasiados intentos. Espera un momento e inténtalo de nuevo.";
  if (code === "auth/network-request-failed") return "Sin conexión. Revisa tu internet.";
  return "No pudimos iniciar sesión. Inténtalo de nuevo.";
}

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
      setError(loginError(err));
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
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Entrando…" : "Entrar"}
        </Button>
      </form>
    </div>
  );
}
