"use client";

import { PlugZap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useChargeAccess } from "@/lib/auth/use-charge-access";
import { cn } from "@/lib/utils";

/**
 * Shown to accounts outside the team: charging uses the team's pey account, and the hackathon
 * rules don't allow charging for third parties. Connecting each business's own account is a
 * future step, so the button stays disabled.
 */
export function ChargeLockedNotice({ className }: { className?: string }) {
  if (useChargeAccess() !== "locked") return null;
  return (
    <section
      aria-labelledby="charge-locked-title"
      className={cn("flex max-w-2xl flex-col items-start gap-3 rounded-2xl bg-sheet p-5 shadow-sheet", className)}
    >
      <span className="rounded-xl bg-paper p-2 text-ink shadow-[var(--shadow-raise-soft)]">
        <PlugZap aria-hidden className="size-5" />
      </span>
      <h2 id="charge-locked-title" className="text-lg font-semibold">
        Conecta tu cuenta de pey para empezar a cobrar
      </h2>
      <p className="max-w-prose text-muted-foreground">
        Muy pronto podrás conectar la cuenta de pey de tu negocio y cobrar con CoDi desde aquí. Mientras tanto, puedes conocer tu panel.
      </p>
      <Button variant="outline" disabled aria-describedby="charge-locked-soon">
        Conectar cuenta de pey
      </Button>
      <p id="charge-locked-soon" className="text-sm font-medium text-muted-foreground">
        Próximamente
      </p>
    </section>
  );
}
