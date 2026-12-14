import Link from "next/link";
import { Logo } from "@/components/cuadralo/logo";
import { AuthGate } from "./auth-gate";
import { PanelNav } from "./panel-nav";
import { SignOutButton } from "./sign-out-button";

export default function PanelLayout({ children }: LayoutProps<"/panel">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="bg-sheet shadow-[0_8px_18px_-12px_rgb(14_36_58/0.3)]">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-3">
          <Link href="/" className="rounded-md outline-none transition-[filter] duration-150 hover:brightness-75 motion-reduce:transition-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
            <Logo />
          </Link>
          <div className="flex items-center gap-1">
            <PanelNav />
            <SignOutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
        <AuthGate>{children}</AuthGate>
      </main>
    </div>
  );
}
