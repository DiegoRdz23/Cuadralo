import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/cuadralo/logo";
import { SignUpForm } from "./sign-up-form";

export const metadata = { title: "Crear cuenta · Cuádralo" };

export default function SignUpPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-8 px-6 py-16">
      <Link href="/" className="self-start rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring">
        <Logo tagline />
      </Link>
      <div>
        <h1 className="text-[31px] font-bold">Crea tu cuenta</h1>
        <p className="mt-1 text-muted-foreground">Cobra con CoDi y ve cada venta con su factura.</p>
      </div>
      <Suspense>
        <SignUpForm />
      </Suspense>
    </main>
  );
}
