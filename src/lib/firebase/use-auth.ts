"use client";

import { onAuthStateChanged, type User } from "firebase/auth";
import { useSyncExternalStore } from "react";
import { clientAuth } from "./client";

// Read the live auth state on every render instead of copying it into component state.
// With Cache Components, Next keeps hidden routes alive (<Activity>); a copied `null` from
// before sign-in would bounce the user back to /login when /panel is revealed again.
let resolved = false;

function subscribe(onChange: () => void) {
  try {
    return onAuthStateChanged(clientAuth(), () => {
      resolved = true;
      onChange();
    });
  } catch (e) {
    // Missing NEXT_PUBLIC_FIREBASE_* config: behave as signed out.
    console.error("Firebase client not configured", e instanceof Error ? e.message : e);
    resolved = true;
    queueMicrotask(onChange);
    return () => {};
  }
}

function getSnapshot(): User | null | undefined {
  try {
    const user = clientAuth().currentUser;
    if (user) return user;
    return resolved ? null : undefined;
  } catch {
    return null;
  }
}

/** undefined = still resolving, null = signed out. */
export function useAuthUser(): User | null | undefined {
  return useSyncExternalStore(subscribe, getSnapshot, () => undefined);
}
