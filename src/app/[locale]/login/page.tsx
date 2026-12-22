"use client";

import * as React from "react";
import { Link, useRouter } from "@/i18n/routing";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { LogIn, AlertCircle, CheckCircle } from "lucide-react";
import { useFirebaseAuth } from "@/context/firebase-auth-context";
import { signIn as nextAuthSignIn, getSession } from "next-auth/react";
import { PageGuidedTour } from "@/components/page-guided-tour";
import type { TourStep } from "@/components/admin/admin-guided-tour";

const LOGIN_TOUR_STEPS: TourStep[] = [
  {
    target: "login-identifier",
    titleBn: "আপনার ইমেইল বা ফোন লিখুন",
    titleEn: "Enter Your Email or Phone",
    bodyBn: "যে ইমেইলে মক টেস্টের অ্যাক্সেস পেয়েছেন, সেটি এখানে লিখুন।",
    bodyEn: "Enter the email address where you received your mock test invite.",
  },
  {
    target: "login-password",
    titleBn: "ইমেইলে পাওয়া পাসওয়ার্ড দিন",
    titleEn: "Enter Your Password",
    bodyBn: "নতুন অ্যাকাউন্ট হলে ইমেইলে পাঠানো অস্থায়ী পাসওয়ার্ড (যেমন HKA-XXXXXX) দিন। প্রথম লগইনের পরই নিজের পাসওয়ার্ড সেট করতে পারবেন।",
    bodyEn: "For new accounts, enter the temporary password from your email (e.g. HKA-XXXXXX). You will set your own password right after login.",
  },
  {
    target: "login-submit",
    titleBn: "লগইন করুন",
    titleEn: "Sign In",
    bodyBn: "লগইন বাটনে ক্লিক করে আপনার প্রোফাইল ও মক টেস্টে প্রবেশ করুন।",
    bodyEn: "Click here to sign in and access your profile and mock tests.",
  },
];

export default function LoginPage() {
  const locale = useLocale();
  const t = useTranslations("auth");
  const router = useRouter();
  const searchParams = useSearchParams();
  const { signInWithEmail, signInWithGoogle } = useFirebaseAuth();

  const isVerified = searchParams.get("verified") === "true";
  const rawCallback = searchParams.get("callbackUrl") || "/portal";

  // Sanitize destination to prevent double-locale prefixing or redirect loops
  const getCleanDestination = (url: string) => {
    let target = url.trim();
    if (!target || target === "/login" || target.includes("/login?")) return "/portal";
    if (target === "/bn" || target === "/bn/") return "/portal";
    if (target.startsWith("/bn/")) {
      target = target.slice(3);
    }
    if (!target.startsWith("/")) {
      target = "/" + target;
    }
    return target;
  };

  const navigateToDestination = async () => {
    const target = getCleanDestination(rawCallback);
    const hasExplicitCallback = Boolean(searchParams.get("callbackUrl")) && target !== "/portal";
    const session = await getSession().catch(() => null);
    const role = (session?.user as { role?: string } | undefined)?.role;

    if (role === "ADMIN" && !hasExplicitCallback) {
      window.location.href = locale === "en" ? "/en/admin" : "/admin";
      return;
    }

    window.location.href = target;
  };

  const [identifier, setIdentifier] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [googleLoading, setGoogleLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");

    const trimmed = identifier.trim();
    if (!trimmed || !password) {
      setErrorMsg("ইমেইল বা ফোন নম্বর আর পাসওয়ার্ড দিন।");
      setLoading(false);
      return;
    }

    try {
      // 1. Primary: Direct raw login using NextAuth credentials (verifies directly against Prisma database)
      const credentialsRes = await nextAuthSignIn("credentials", {
        identifier: trimmed,
        password,
        redirect: false,
      });

      if (!credentialsRes?.error) {
        // Raw DB login succeeded!
        // In background, also attempt Firebase login if it's an email so client-side Firestore listeners connect
        if (trimmed.includes("@")) {
          signInWithEmail(trimmed, password).catch(() => {
            // Firebase user might not exist yet if account is in database only
          });
        }
        await navigateToDestination();
        return;
      }

      // 2. Secondary fallback: If user was registered primarily through Firebase Auth
      if (trimmed.includes("@")) {
        try {
          const cred = await signInWithEmail(trimmed, password);
          if (cred.user) {
            await navigateToDestination();
            return;
          }
        } catch {
          // Fall through to error
        }
      }

      // If both attempts failed
      throw new Error("ইমেইল/ফোন নম্বর অথবা পাসওয়ার্ড ভুল হয়েছে। আবার চেষ্টা করুন।");
    } catch (err: unknown) {
      const error = err as { code?: string; message?: string };
      if (
        error.code === "auth/invalid-credential" ||
        error.code === "auth/user-not-found" ||
        error.code === "auth/wrong-password"
      ) {
        setErrorMsg("ইমেইল বা পাসওয়ার্ড ভুল হয়েছে। আবার চেষ্টা করুন।");
      } else if (error.code === "auth/too-many-requests") {
        setErrorMsg("বারবার ভুল পাসওয়ার্ড দেওয়ায় অ্যাকাউন্টটি কিছুক্ষণের জন্য লক হয়েছে। একটু পর আবার চেষ্টা করুন।");
      } else {
        setErrorMsg(error.message || "লগইন করা যায়নি। সঠিক তথ্য দিয়ে চেষ্টা করুন।");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    setErrorMsg("");
    try {
      await signInWithGoogle();
      navigateToDestination();
    } catch (err: unknown) {
      const error = err as { code?: string; message?: string };
      if (error.code === "auth/popup-closed-by-user") {
        // User closed popup, no error needed
      } else if (error.code === "auth/unauthorized-domain") {
        setErrorMsg("এই ডোমেইনটি Firebase এ অনুমোদিত নয় (Firebase Console > Auth > Settings > Authorized domains এ যুক্ত করুন)।");
      } else if (error.message?.includes("offline") || error.code === "unavailable") {
        // Benign Firestore offline message: proceed to portal
        await navigateToDestination();
      } else {
        setErrorMsg(error.message || "Google দিয়ে লগইন করতে সমস্যা হয়েছে।");
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 shadow-sm space-y-6">
        <div className="flex justify-end">
          <PageGuidedTour
            locale={locale}
            storageKey="hka_tour_login_v1"
            steps={LOGIN_TOUR_STEPS}
          />
        </div>
        <div className="text-center -mt-3">
          <div className="w-12 h-12 mx-auto rounded-full bg-[var(--primary-tint)] flex items-center justify-center text-[var(--primary)] mb-3">
            <LogIn className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-black text-[var(--foreground)] tracking-tight">
            {t("loginTitle")}
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            {t("loginSubtitle")}
          </p>
        </div>

        {isVerified && (
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs font-semibold flex items-center gap-2">
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>আপনার ইমেইল ভেরিফাই হয়েছে! এখন লগইন করুন।</span>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-lg bg-[var(--primary-tint)] border border-[var(--destructive)]/20 text-[var(--destructive)] text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Google Sign-In Button */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={googleLoading || loading}
          className="w-full py-2.5 px-4 rounded-lg border border-[var(--border)] bg-[var(--background)] hover:bg-[var(--surface-hover)] text-sm font-semibold text-[var(--foreground)] flex items-center justify-center gap-3 transition-colors shadow-xs disabled:opacity-50"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>{googleLoading ? "সংযোগ হচ্ছে..." : "Google দিয়ে লগইন করুন"}</span>
        </button>

        <div className="relative flex items-center justify-center">
          <div className="border-t border-[var(--border)] w-full" />
          <span className="bg-[var(--surface)] px-3 text-[11px] font-medium text-[var(--muted-foreground)] uppercase tracking-wider shrink-0">
            অথবা ইমেইল দিয়ে
          </span>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
              {t("identifierLabel")}
            </label>
            <input
              data-tour="login-identifier"
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={t("identifierPlaceholder")}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)] transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
              {t("passwordLabel")}
            </label>
            <input
              data-tour="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t("passwordPlaceholder")}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)] transition-colors"
            />
          </div>

          <button
            data-tour="login-submit"
            type="submit"
            disabled={loading || googleLoading}
            className="w-full py-3 rounded-lg bg-[var(--primary)] text-white font-bold text-sm shadow hover:opacity-95 transition-opacity disabled:opacity-50"
          >
            {loading ? "লগইন হচ্ছে..." : t("loginButton")}
          </button>
        </form>

        <div className="text-center pt-2 border-t border-[var(--border)]">
          <Link
            href="/register"
            className="text-xs font-semibold text-[var(--primary)] hover:underline"
          >
            {t("dontHaveAccount")}
          </Link>
        </div>
      </div>
    </div>
  );
}
