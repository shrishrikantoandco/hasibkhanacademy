"use client";

import * as React from "react";
import { Link, useRouter } from "@/i18n/routing";
import { useLocale } from "next-intl";
import { useSearchParams } from "next/navigation";
import { KeyRound, CheckCircle2, AlertCircle, ArrowLeft } from "lucide-react";

function ResetPasswordForm() {
  const locale = useLocale();
  const isBn = locale === "bn";
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [success, setSuccess] = React.useState(false);
  const [error, setError] = React.useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!token) {
      setError(
        isBn
          ? "রিসেট টোকেন পাওয়া যায়নি। অনুগ্রহ করে আবার রিসেট লিংক নিন।"
          : "Missing reset token. Please request a new reset link."
      );
      return;
    }

    if (password.length < 6) {
      setError(
        isBn
          ? "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।"
          : "Password must be at least 6 characters."
      );
      return;
    }

    if (password !== confirmPassword) {
      setError(
        isBn ? "দুটি পাসওয়ার্ড মেলেনি।" : "Passwords do not match."
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(
          data.error ||
            (isBn
              ? "টোকেন মেয়াদোত্তীর্ণ বা অবৈধ। আবার চেষ্টা করুন।"
              : "Invalid or expired reset token.")
        );
      } else {
        setSuccess(true);
        setTimeout(() => {
          router.push("/login");
        }, 2000);
      }
    } catch {
      setError(
        isBn
          ? "নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।"
          : "Network error. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-[#FAF7F2] px-4 py-12">
      <div className="w-full max-w-md bg-white border border-[#E4DED3] rounded-2xl shadow-sm p-6 sm:p-8">
        <div className="mb-6 text-center">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#BC002D]/10 text-[#BC002D] mb-4">
            <KeyRound className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-[#1C1B1A]">
            {isBn ? "নতুন পাসওয়ার্ড সেট করুন" : "Reset Password"}
          </h1>
          <p className="mt-2 text-sm text-[#6B665E]">
            {isBn
              ? "আপনার অ্যাকাউন্টের জন্য একটি নতুন পাসওয়ার্ড লিখুন।"
              : "Enter a new password for your account."}
          </p>
        </div>

        {success ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                {isBn ? "পাসওয়ার্ড পরিবর্তন হয়েছে!" : "Password updated!"}
              </p>
              <p className="mt-1 text-emerald-800">
                {isBn
                  ? "লগইন পেজে নিয়ে যাওয়া হচ্ছে..."
                  : "Redirecting to login page..."}
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="new-password"
                className="block text-sm font-medium text-[#1C1B1A] mb-1.5"
              >
                {isBn ? "নতুন পাসওয়ার্ড" : "New Password"}
              </label>
              <input
                id="new-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-[#E4DED3] bg-white px-4 py-2.5 text-sm text-[#1C1B1A] focus:border-[#BC002D] focus:outline-none focus:ring-2 focus:ring-[#BC002D]/15"
              />
            </div>

            <div>
              <label
                htmlFor="confirm-password"
                className="block text-sm font-medium text-[#1C1B1A] mb-1.5"
              >
                {isBn ? "পাসওয়ার্ড নিশ্চিত করুন" : "Confirm Password"}
              </label>
              <input
                id="confirm-password"
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-xl border border-[#E4DED3] bg-white px-4 py-2.5 text-sm text-[#1C1B1A] focus:border-[#BC002D] focus:outline-none focus:ring-2 focus:ring-[#BC002D]/15"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#BC002D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#9E0026] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {loading
                ? isBn
                  ? "আপডেট হচ্ছে..."
                  : "Updating..."
                : isBn
                ? "পাসওয়ার্ড আপডেট করুন"
                : "Update Password"}
            </button>
          </form>
        )}

        <div className="mt-6 text-center">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#BC002D] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            {isBn ? "লগইন পেজে ফিরে যান" : "Back to Login"}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-[#FAF7F2] text-sm text-[#6B665E]">
          Loading...
        </div>
      }
    >
      <ResetPasswordForm />
    </React.Suspense>
  );
}
