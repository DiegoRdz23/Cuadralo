"use client";

import { onAuthStateChanged, type User } from "firebase/auth";
import { useEffect, useState } from "react";
import { clientAuth } from "./client";

/** undefined = still resolving, null = signed out. */
export function useAuthUser(): User | null | undefined {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => {
    try {
      return onAuthStateChanged(clientAuth(), setUser);
    } catch (e) {
      // Missing NEXT_PUBLIC_FIREBASE_* config: behave as signed out.
      console.error("Firebase client not configured", e instanceof Error ? e.message : e);
      const t = window.setTimeout(() => setUser(null), 0);
      return () => window.clearTimeout(t);
    }
  }, []);
  return user;
}
