"use client";

import { signOut } from "firebase/auth";
import { useRouter } from "next/navigation";
import { clientAuth } from "@/lib/firebase/client";

export function SignOutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        await signOut(clientAuth());
        router.replace("/login");
      }}
      className="inline-flex min-h-11 items-center rounded-md px-3 transition-colors duration-150 motion-reduce:transition-none text-sm font-medium text-muted-foreground outline-none hover:bg-accent hover:text-ink focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      Salir
    </button>
  );
}
