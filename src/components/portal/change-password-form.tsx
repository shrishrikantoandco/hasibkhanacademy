"use client";

import * as React from "react";
import { useRouter } from "@/i18n/routing";
import { KeyRound, Loader2, CheckCircle2, AlertCircle, ShieldAlert } from "lucide-react";

export function ChangePasswordForm({
  locale,
  mustChangePassword,
}: {
  locale: string;
  mustChangePassword: boolean;
}) {
  const isBn = locale === "bn";
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (newPassword.length < 8) {
      setError(
        isBn
          ? "নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।"
          : "New password must be at least 8 characters."
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(
        isBn
          ? "নতুন পাসওয়ার্ড ও কনফার্ম পাসওয়ার্ড মিলছে না।"
          : "New password and confirm password do not match."
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/portal/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update password");
      }
      setSuccess(
        isBn
          ? "পাসওয়ার্ড সফলভাবে সেট হয়েছে! এখন আপনি মক টেস্ট দিতে পারবেন।"
          : "Password updated successfully! You can now take your mock tests."
      );
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      router.refresh();
    } catch (err: unknown) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      data-tour="profile-password-form"
      className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 space-y-5 shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-black text-[var(--foreground)] flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[var(--primary)]" />
            <span>{isBn ? "পাসওয়ার্ড পরিবর্তন / সেট করুন" : "Set / Change Password"}</span>
          </h2>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            {isBn
              ? "ইমেইলে পাওয়া অস্থায়ী পাসওয়ার্ড দিয়ে নিজের নতুন পাসওয়ার্ড সেট করুন।"
              : "Use your emailed temporary password to set your own permanent password."}
          </p>
        </div>
      </div>

      {mustChangePassword && (
        <div className="p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs font-bold flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>
            {isBn
              ? "নিরাপত্তার জন্য প্রথমে আপনার নতুন পাসওয়ার্ড সেট করুন, তারপর মক টেস্টে প্রবেশ করতে পারবেন।"
              : "For your security, please set your own password first before accessing mock tests."}
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div>
          <label className="block font-bold text-[var(--foreground)] mb-1">
            {isBn ? "বর্তমান / অস্থায়ী পাসওয়ার্ড" : "Current / Temporary Password"}
          </label>
          <input
            type="password"
            required
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="e.g. HKA-XXXXXX"
            className="w-full px-3 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-[var(--foreground)] mb-1">
              {isBn ? "নতুন পাসওয়ার্ড" : "New Password"}
            </label>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder={isBn ? "কমপক্ষে ৮ অক্ষর" : "At least 8 characters"}
              className="w-full px-3 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm"
            />
          </div>

          <div>
            <label className="block font-bold text-[var(--foreground)] mb-1">
              {isBn ? "নতুন পাসওয়ার্ড নিশ্চিত করুন" : "Confirm New Password"}
            </label>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder={isBn ? "আবার লিখুন" : "Re-enter new password"}
              className="w-full px-3 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm"
            />
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <button
          data-tour="profile-password-save"
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--primary)] text-white text-xs font-bold hover:opacity-90 disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
          <span>
            {loading
              ? isBn
                ? "সংরক্ষণ হচ্ছে..."
                : "Saving..."
              : isBn
              ? "নতুন পাসওয়ার্ড সেভ করুন"
              : "Save New Password"}
          </span>
        </button>
      </form>
    </div>
  );
}
