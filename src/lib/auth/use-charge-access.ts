"use client";

import { useEffect, useState } from "react";
import { useAuthUser } from "@/lib/firebase/use-auth";

export type ChargeAccess = "loading" | "allowed" | "locked";

// One check per account per page load; the panel pages share it.
const cache = new Map<string, Promise<ChargeAccess>>();

async function fetchAccess(getToken: () => Promise<string>): Promise<ChargeAccess> {
  try {
    const res = await fetch("/api/me", { headers: { Authorization: `Bearer ${await getToken()}` } });
    if (!res.ok) return "allowed"; // Don't hide the form on a hiccup; POST /api/sales still enforces it.
    const json = (await res.json()) as { canCharge?: boolean };
    return json.canCharge === false ? "locked" : "allowed";
  } catch {
    return "allowed";
  }
}

/** Whether the signed-in account may create charges (team accounts only, for now). */
export function useChargeAccess(): ChargeAccess {
  const user = useAuthUser();
  const [result, setResult] = useState<{ uid: string; access: ChargeAccess } | null>(null);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    let pending = cache.get(user.uid);
    if (!pending) {
      pending = fetchAccess(() => user.getIdToken());
      cache.set(user.uid, pending);
    }
    pending.then((access) => {
      if (alive) setResult({ uid: user.uid, access });
    });
    return () => {
      alive = false;
    };
  }, [user]);

  if (!user || result?.uid !== user.uid) return "loading";
  return result.access;
}
