"use client";

import * as React from "react";
import { Link } from "@/i18n/routing";
import { useLocale } from "next-intl";
import { Mail, ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";

export default function ForgotPasswordPage() {
  const locale = useLocale();
  const isBn = locale === "bn";

  const [email, setEmail] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);
  const [error, setError] = React.useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(
          data.error ||
            (isBn
              ? "রিসেট লিংক পাঠানো যায়নি। আবার চেষ্টা করুন।"
              : "Could not send reset link. Please try again.")
        );
      } else {
        setSubmitted(true);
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
            <Mail className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-[#1C1B1A]">
            {isBn ? "পাসওয়ার্ড রিসেট" : "Forgot Password"}
          </h1>
          <p className="mt-2 text-sm text-[#6B665E]">
            {isBn
              ? "আপনার অ্যাকাউন্টের ইমেইল দিন, আমরা পাসওয়ার্ড রিসেট লিংক পাঠিয়ে দেবো।"
              : "Enter your account email and we will send you a password reset link."}
          </p>
        </div>

        {submitted ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                {isBn ? "ইমেইল পাঠানো হয়েছে" : "Check your email"}
              </p>
              <p className="mt-1 text-emerald-800">
                {isBn
                  ? "এই ইমেইলে কোনো অ্যাকাউন্ট থাকলে পাসওয়ার্ড রিসেট করার লিংক পাঠানো হয়েছে।"
                  : "If an account exists for that email, a password reset link has been sent."}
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
                htmlFor="forgot-email"
                className="block text-sm font-medium text-[#1C1B1A] mb-1.5"
              >
                {isBn ? "ইমেইল ঠিকানা" : "Email Address"}
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@example.com"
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
                  ? "পাঠানো হচ্ছে..."
                  : "Sending..."
                : isBn
                ? "রিসেট লিংক পাঠান"
                : "Send Reset Link"}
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
