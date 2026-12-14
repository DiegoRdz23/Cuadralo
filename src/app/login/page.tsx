import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/cuadralo/logo";
import { demoCredentials } from "@/env";
import { LoginForm } from "./login-form";

export const metadata = { title: "Entrar · Cuádralo" };

export default function LoginPage() {
  const demo = process.env.DEMO_MODE === "true" ? demoCredentials() : null;
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-8 px-6 py-16">
      <Link href="/" className="self-start rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring">
        <Logo tagline />
      </Link>
      <div>
        <h1 className="text-[31px] font-bold">Entra a tu panel</h1>
        <p className="mt-1 text-muted-foreground">Registra ventas y ve cuáles ya te pagaron.</p>
      </div>
      <Suspense>
        <LoginForm demo={demo} />
      </Suspense>
    </main>
  );
}
