"use client";

import * as React from "react";
import { signIn } from "next-auth/react";
import { Link, useRouter } from "@/i18n/routing";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { LogIn, AlertCircle, CheckCircle } from "lucide-react";

export default function LoginPage() {
  const locale = useLocale();
  const t = useTranslations("auth");
  const router = useRouter();
  const searchParams = useSearchParams();

  const isVerified = searchParams.get("verified") === "true";
  const callbackUrl = searchParams.get("callbackUrl") || "/portal";

  const [identifier, setIdentifier] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");

    try {
      const res = await signIn("credentials", {
        identifier,
        password,
        redirect: false,
      });

      if (res?.error) {
        setErrorMsg(t("invalidCredentials"));
        return;
      }

      router.push(callbackUrl);
      router.refresh();
    } catch (err: unknown) {
      const error = err as Error;
      setErrorMsg(error.message || "Failed to log in");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 shadow-sm space-y-6">
        <div className="text-center">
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
            <span>আপনার ইমেইল সফলভাবে যাচাই করা হয়েছে! অনুগ্রহ করে লগইন করুন।</span>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-lg bg-[var(--primary-tint)] border border-[var(--destructive)]/20 text-[var(--destructive)] text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
              {t("identifierLabel")}
            </label>
            <input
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
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t("passwordPlaceholder")}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)] transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-lg bg-[var(--primary)] text-white font-bold text-sm shadow hover:opacity-95 transition-opacity disabled:opacity-50"
          >
            {loading ? "অপেক্ষা করুন..." : t("loginButton")}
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
