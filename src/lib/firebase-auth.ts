import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  updateProfile,
  User,
  UserCredential,
} from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "./firebase";
import { signIn as nextAuthSignIn, signOut as nextAuthSignOut } from "next-auth/react";

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: "select_account",
});

export interface UserProfile {
  uid: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  role: "STUDENT" | "ADMIN";
  locale?: string;
  photoURL?: string | null;
  fcmTokens?: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

/**
 * Synchronizes Firebase authentication state with the NextAuth server session
 */
export async function syncSessionWithNextAuth(user: User): Promise<void> {
  if (typeof window === "undefined") return;
  const idToken = await user.getIdToken();
  const res = await nextAuthSignIn("firebase-auth", {
    idToken,
    redirect: false,
  });
  if (res?.error) {
    console.warn("NextAuth session sync error:", res.error);
    throw new Error(res.error);
  }
}

/**
 * Ensures a user document exists in Firestore `/users/{uid}` collection safely without throwing.
 */
export async function syncUserToFirestore(
  user: User,
  extra?: { name?: string; phone?: string; locale?: string }
): Promise<UserProfile> {
  const profile: UserProfile = {
    uid: user.uid,
    name: extra?.name || user.displayName || "Student",
    email: user.email || null,
    phone: extra?.phone || user.phoneNumber || null,
    role: "STUDENT",
    locale: extra?.locale || "bn",
    photoURL: user.photoURL || null,
  };

  try {
    const userRef = doc(db, "users", user.uid);
    const existing = await getDoc(userRef);
    await setDoc(
      userRef,
      {
        ...profile,
        ...(existing.exists() ? {} : { createdAt: serverTimestamp() }),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err: unknown) {
    console.warn("Firestore user sync skipped (offline or permission):", (err as Error)?.message || err);
  }

  return profile;
}

/**
 * Sign in with Email and Password
 */
export async function signInWithEmail(
  email: string,
  password: string
): Promise<UserCredential> {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  await syncSessionWithNextAuth(cred.user);
  syncUserToFirestore(cred.user).catch(() => {});
  return cred;
}

/**
 * Register a new user with Email and Password
 */
export async function signUpWithEmail(
  email: string,
  password: string,
  name: string,
  phone?: string,
  locale = "bn"
): Promise<UserCredential> {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  if (name && cred.user) {
    await updateProfile(cred.user, { displayName: name });
  }
  await syncSessionWithNextAuth(cred.user);
  syncUserToFirestore(cred.user, { name, phone, locale }).catch(() => {});
  return cred;
}

/**
 * Sign in with Google Popup
 */
export async function signInWithGoogle(): Promise<UserCredential> {
  const cred = await signInWithPopup(auth, googleProvider);

  // 1. Synchronize user to Neon PostgreSQL database (auto-provision student, CRM lead, welcome notification)
  try {
    const idToken = await cred.user.getIdToken();
    await fetch("/api/auth/sync", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        idToken,
        name: cred.user.displayName,
        image: cred.user.photoURL,
        phone: cred.user.phoneNumber,
      }),
    });
  } catch (err) {
    console.warn("Server auth sync error:", err);
  }

  // 2. Synchronize NextAuth session cookie (critical path for accessing /portal)
  await syncSessionWithNextAuth(cred.user);

  // 3. Auxiliary non-blocking sync to Firestore
  syncUserToFirestore(cred.user).catch((err) => {
    console.warn("Background Firestore sync skipped:", err);
  });

  return cred;
}

/**
 * Sign out of both Firebase and NextAuth
 */
export async function logOut(): Promise<void> {
  await firebaseSignOut(auth);
  if (typeof window !== "undefined") {
    try {
      await nextAuthSignOut({ redirect: false });
    } catch {
      // Ignore if session was already terminated
    }
  }
}

/**
 * Listen to auth state changes
 */
export function onAuthChange(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}
