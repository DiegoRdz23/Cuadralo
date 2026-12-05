"use client";
import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { clientEnv } from "@/env";

/** Lazily initialised browser Firebase app. Reads only NEXT_PUBLIC_* vars. */
export function clientApp(): FirebaseApp {
  if (getApps().length) return getApp();
  const env = clientEnv();
  return initializeApp({
    apiKey: env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    appId: env.NEXT_PUBLIC_FIREBASE_APP_ID,
  });
}

export const clientDb = () => getFirestore(clientApp());
export const clientAuth = () => getAuth(clientApp());
