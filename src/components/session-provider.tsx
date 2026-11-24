"use client";

import { SessionProvider as NextAuthSessionProvider } from "next-auth/react";
import { FirebaseAuthProvider } from "@/context/firebase-auth-context";

export function SessionProvider({ children }: { children: React.ReactNode }) {
  return (
    <FirebaseAuthProvider>
      <NextAuthSessionProvider>{children}</NextAuthSessionProvider>
    </FirebaseAuthProvider>
  );
}
