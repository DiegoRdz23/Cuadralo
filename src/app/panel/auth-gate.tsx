"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { LoadingState } from "@/components/cuadralo/loading-state";
import { useAuthUser } from "@/lib/firebase/use-auth";

/** Client-side guard for the seller panel. Server routes verify the ID token on their own. */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const user = useAuthUser();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (user === null) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [user, router, pathname]);

  if (!user) {
    return <LoadingState>{user === undefined ? "Cargando tu panel…" : "Redirigiendo al inicio de sesión…"}</LoadingState>;
  }
  return <>{children}</>;
}
