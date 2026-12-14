"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const links = [
  { href: "/panel", label: "Ventas" },
  { href: "/panel/ventas/nueva", label: "Nueva venta" },
  { href: "/panel/mesa", label: "Cobro en mesa" },
];

export function PanelNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Panel" className="flex gap-1 overflow-x-auto">
      {links.map((l) => {
        const active = pathname === l.href;
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium whitespace-nowrap outline-none transition-colors duration-150 motion-reduce:transition-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              active ? "bg-ink text-white hover:bg-ink" : "text-ink",
            )}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
