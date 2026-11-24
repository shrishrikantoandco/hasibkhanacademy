"use client";

import * as React from "react";
import { Link, useRouter } from "@/i18n/routing";
import { useLocale, useTranslations } from "next-intl";
import { UserPlus, AlertCircle, CheckCircle } from "lucide-react";
import { useFirebaseAuth } from "@/context/firebase-auth-context";
import { signIn as nextAuthSignIn } from "next-auth/react";

export default function RegisterPage() {
  const locale = useLocale();
  const t = useTranslations("auth");
  const router = useRouter();
  const { signUpWithEmail, signInWithGoogle } = useFirebaseAuth();

  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [googleLoading, setGoogleLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState("");
  const [successMsg, setSuccessMsg] = React.useState("");

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const cleanEmail = email.trim();

    if (!cleanPhone && !cleanEmail) {
      setErrorMsg("ফোন নম্বর অথবা ইমেইলের যেকোনো একটি প্রদান করুন।");
      setLoading(false);
      return;
    }

    if (!password || password.length < 6) {
      setErrorMsg("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।");
      setLoading(false);
      return;
    }

    try {
      // 1. Register user directly into Prisma database
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cleanName,
          phone: cleanPhone || undefined,
          email: cleanEmail || undefined,
          password,
          source: "web-register",
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "নিবন্ধন ব্যর্থ হয়েছে");
      }

      // 2. If email is provided, also synchronize to Firebase Auth
      if (cleanEmail) {
        signUpWithEmail(cleanEmail, password, cleanName, cleanPhone || undefined, locale).catch(
          (fbErr) => {
            console.warn("Background Firebase register fallback:", fbErr);
          }
        );
      }

      setSuccessMsg(data.message || "রেজিস্ট্রেশন সফল হয়েছে! ড্যাশবোর্ডে প্রবেশ করা হচ্ছে...");

      // 3. Immediately log the student into NextAuth credentials session
      await nextAuthSignIn("credentials", {
        identifier: cleanEmail || cleanPhone,
        password,
        redirect: false,
      });

      setTimeout(() => {
        router.push("/portal");
        router.refresh();
      }, 1000);
    } catch (err: unknown) {
      const error = err as { code?: string; message?: string };
      if (error.code === "auth/email-already-in-use") {
        setErrorMsg("এই ইমেইলটি দিয়ে ইতিমধ্যেই একটি অ্যাকাউন্ট রয়েছে। লগইন করার চেষ্টা করুন।");
      } else if (error.code === "auth/weak-password") {
        setErrorMsg("পাসওয়ার্ডটি অত্যন্ত দুর্বল। অনুগ্রহ করে কমপক্ষে ৬ অক্ষরের শক্তিশালী পাসওয়ার্ড দিন।");
      } else if (error.code === "auth/invalid-email") {
        setErrorMsg("অবৈধ ইমেইল ঠিকানা। সঠিক ইমেইল দিন।");
      } else {
        setErrorMsg(error.message || "কিছু ভুল হয়েছে। পুনরায় চেষ্টা করুন।");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setGoogleLoading(true);
    setErrorMsg("");
    try {
      await signInWithGoogle();
      setSuccessMsg("Google দিয়ে সফলভাবে যুক্ত হয়েছে! ড্যাশবোর্ডে প্রবেশ করা হচ্ছে...");
      setTimeout(() => {
        router.push("/portal");
        router.refresh();
      }, 1000);
    } catch (err: unknown) {
      const error = err as { code?: string; message?: string };
      if (error.code === "auth/popup-closed-by-user") {
        // popup closed
      } else if (error.code === "auth/unauthorized-domain") {
        setErrorMsg("এই ডোমেইনটি Firebase এ অনুমোদিত নয় (Firebase Console > Auth > Settings > Authorized domains এ যুক্ত করুন)।");
      } else {
        setErrorMsg(error.message || "Google দিয়ে সাইন আপ করতে সমস্যা হয়েছে।");
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 shadow-sm space-y-6">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto rounded-full bg-[var(--primary-tint)] flex items-center justify-center text-[var(--primary)] mb-3">
            <UserPlus className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-black text-[var(--foreground)] tracking-tight">
            {t("registerTitle")}
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            {t("registerSubtitle")}
          </p>
        </div>

        {successMsg && (
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs font-semibold flex items-center gap-2">
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-lg bg-[var(--primary-tint)] border border-[var(--destructive)]/20 text-[var(--destructive)] text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Google Sign-Up Button */}
        <button
          type="button"
          onClick={handleGoogleSignUp}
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
          <span>{googleLoading ? "সংযোগ হচ্ছে..." : "Google দিয়ে সাইন আপ করুন"}</span>
        </button>

        <div className="relative flex items-center justify-center">
          <div className="border-t border-[var(--border)] w-full" />
          <span className="bg-[var(--surface)] px-3 text-[11px] font-medium text-[var(--muted-foreground)] uppercase tracking-wider shrink-0">
            অথবা তথ্য পূরণ করে
          </span>
        </div>

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
              {t("nameLabel")} *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("namePlaceholder")}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)] transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
              ইমেইল অ্যাড্রেস *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@example.com"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)] transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
              ফোন নম্বর (ঐচ্ছিক)
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="017XXXXXXXX"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)] transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
              {t("passwordLabel")} *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)] transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="w-full py-3 rounded-lg bg-[var(--primary)] text-white font-bold text-sm shadow hover:opacity-95 transition-opacity disabled:opacity-50"
          >
            {loading ? "অ্যাকাউন্ট তৈরি হচ্ছে..." : t("registerButton")}
          </button>
        </form>

        <div className="text-center pt-2 border-t border-[var(--border)]">
          <Link
            href="/login"
            className="text-xs font-semibold text-[var(--primary)] hover:underline"
          >
            {t("alreadyHaveAccount")}
          </Link>
        </div>
      </div>
    </div>
  );
}
