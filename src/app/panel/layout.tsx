import Link from "next/link";
import { Logo } from "@/components/cuadralo/logo";
import { PanelNav } from "./panel-nav";

// TODO(H3/H5): protect with Firebase Auth (demo credentials on /login in DEMO_MODE).
export default function PanelLayout({ children }: LayoutProps<"/panel">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-grid bg-sheet">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-3">
          <Link href="/" className="rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
            <Logo />
          </Link>
          <PanelNav />
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">{children}</main>
    </div>
  );
}
