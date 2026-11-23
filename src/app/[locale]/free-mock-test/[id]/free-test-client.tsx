"use client";

import * as React from "react";
import { signIn } from "next-auth/react";
import { Link, useRouter } from "@/i18n/routing";
import { Clock, CheckCircle2, Play, AlertCircle, ArrowRight, ShieldCheck } from "lucide-react";

interface FreeTestClientProps {
  locale: string;
  test: {
    id: string;
    titleBn: string;
    titleEn: string;
    durationMin: number;
    scaleTo: number;
    passScore: number;
    sectionCount: number;
    questionCount: number;
  };
  isLoggedIn: boolean;
  user: { name?: string | null; email?: string | null } | null;
}

export function FreeTestClient({ locale, test, isLoggedIn, user }: FreeTestClientProps) {
  const isBn = locale === "bn";
  const router = useRouter();

  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState("");

  const startTest = async () => {
    setLoading(true);
    setErrorMsg("");

    try {
      const res = await fetch(`/api/tests/${test.id}/start`, {
        method: "POST",
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to start test");
      }

      router.push(`/portal/tests/${test.id}/runner?attemptId=${data.attemptId}`);
    } catch (err: unknown) {
      const error = err as Error;
      setErrorMsg(error.message || "Failed to launch quiz runner");
      setLoading(false);
    }
  };

  const handleRegisterAndStart = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");

    if (!phone.trim() && !email.trim()) {
      setErrorMsg(isBn ? "ফোন নম্বর অথবা ইমেইলের যেকোনো একটি অবশ্যই দিন।" : "Please enter either phone or email.");
      setLoading(false);
      return;
    }

    try {
      // 1. Register student
      const regRes = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone: phone.trim() || undefined,
          email: email.trim() || undefined,
          password,
          source: "free-test",
        }),
      });

      const regData = await regRes.json();
      if (!regRes.ok || !regData.success) {
        throw new Error(regData.error || "Registration failed");
      }

      // 2. Log in
      const identifier = phone.trim() || email.trim();
      const loginRes = await signIn("credentials", {
        identifier,
        password,
        redirect: false,
      });

      if (loginRes?.error) {
        throw new Error(isBn ? "লগইন সমস্যা হয়েছে। অনুগ্রহ করে লগইন পেজে যান।" : "Login failed after registration");
      }

      // 3. Start test
      await startTest();
    } catch (err: unknown) {
      const error = err as Error;
      setErrorMsg(error.message || "Something went wrong.");
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        {/* Left: Test Details */}
        <div className="md:col-span-6 space-y-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs font-bold mb-3">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{isBn ? "অফিসিয়াল ফরম্যাট মক টেস্ট" : "Official Format Mock Test"}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[var(--foreground)] tracking-tight">
              {isBn ? test.titleBn : test.titleEn}
            </h1>
          </div>

          <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
              {isBn ? "পরীক্ষার নিয়মাবলী" : "Test Instructions"}
            </h3>

            <div className="space-y-3 text-xs sm:text-sm text-[var(--foreground)]/90">
              <div className="flex items-center justify-between py-1.5 border-b border-[var(--border)]">
                <span className="text-[var(--muted-foreground)]">{isBn ? "সময়সীমা:" : "Duration:"}</span>
                <span className="font-bold flex items-center gap-1">
                  <Clock className="w-4 h-4 text-[var(--primary)]" />
                  {test.durationMin} {isBn ? "মিনিট" : "Minutes"}
                </span>
              </div>

              <div className="flex items-center justify-between py-1.5 border-b border-[var(--border)]">
                <span className="text-[var(--muted-foreground)]">{isBn ? "মোট সেকশন:" : "Total Sections:"}</span>
                <span className="font-bold">{test.sectionCount} {isBn ? "টি" : ""}</span>
              </div>

              <div className="flex items-center justify-between py-1.5 border-b border-[var(--border)]">
                <span className="text-[var(--muted-foreground)]">{isBn ? "মোট প্রশ্ন:" : "Total Questions:"}</span>
                <span className="font-bold">{test.questionCount} {isBn ? "টি" : ""}</span>
              </div>

              <div className="flex items-center justify-between py-1.5">
                <span className="text-[var(--muted-foreground)]">{isBn ? "পাস মার্কস:" : "Passing Score:"}</span>
                <span className="font-bold text-[var(--primary)]">{test.passScore} / {test.scaleTo}</span>
              </div>
            </div>

            <div className="pt-2 text-[11px] text-[var(--muted-foreground)] space-y-1">
              <p>• {isBn ? "টেস্ট শুরু হওয়ার সাথে সাথে সার্ভার টাইমার চালু হবে।" : "Timer runs on server once started."}</p>
              <p>• {isBn ? "প্রতিটি উত্তরের পর স্বয়ংক্রিয়ভাবে সেভ হবে।" : "Answers autosave in background."}</p>
              <p>• {isBn ? "সাবমিট করার পর পূর্ণাঙ্গ ফলাফল দেখতে পাবেন।" : "Instant score and review after submitting."}</p>
            </div>
          </div>
        </div>

        {/* Right: Login/Register Card */}
        <div className="md:col-span-6">
          <div className="p-6 sm:p-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-md space-y-6">
            {errorMsg && (
              <div className="p-3 rounded-lg bg-[var(--primary-tint)] border border-[var(--destructive)]/20 text-[var(--destructive)] text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {isLoggedIn ? (
              <div className="text-center py-6 space-y-5">
                <div className="w-14 h-14 mx-auto rounded-full bg-[var(--primary-tint)] flex items-center justify-center text-[var(--primary)]">
                  <Play className="w-7 h-7 ml-1" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-[var(--foreground)]">
                    {isBn ? `স্বাগতম, ${user?.name || "শিক্ষার্থী"}!` : `Welcome back, ${user?.name || "Student"}!`}
                  </h3>
                  <p className="text-xs text-[var(--muted-foreground)] mt-1">
                    {isBn
                      ? "আপনি এখন প্রস্তুত থাকলে নিচের বাটনে ক্লিক করে পরীক্ষা শুরু করুন।"
                      : "When you are ready, click below to start the timed exam."}
                  </p>
                </div>

                <button
                  onClick={startTest}
                  disabled={loading}
                  className="w-full py-3.5 px-6 rounded-xl bg-[var(--primary)] text-white font-bold text-sm shadow hover:opacity-95 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>{loading ? (isBn ? "টেস্ট লোড হচ্ছে..." : "Loading Quiz...") : (isBn ? "পরীক্ষা শুরু করুন" : "Start Test Now")}</span>
                </button>
              </div>
            ) : (
              <div>
                <div className="mb-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
                    {isBn ? "১ মিনিটে রেজিস্ট্রেশন" : "Quick 1-Minute Signup"}
                  </span>
                  <h3 className="text-lg font-bold text-[var(--foreground)] mt-1">
                    {isBn ? "বিনামূল্যে টেস্ট দিতে তথ্য দিন" : "Enter Details to Start Test"}
                  </h3>
                  <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                    {isBn
                      ? "আপনার ফলাফল ও অ্যানালিটিক্স সংরক্ষণ করার জন্য অ্যাকাউন্টটি ব্যবহৃত হবে।"
                      : "Your account saves your attempt score and analytics."}
                  </p>
                </div>

                <form onSubmit={handleRegisterAndStart} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
                      {isBn ? "আপনার নাম *" : "Full Name *"}
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={isBn ? "যেমন: তানভীর আহমেদ" : "e.g. Tanvir Ahmed"}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
                      {isBn ? "ফোন নম্বর (লগইনের জন্য)" : "Phone Number"}
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
                      {isBn ? "ইমেইল অ্যাড্রেস" : "Email Address"}
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="student@example.com"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                    />
                    <span className="text-[10px] text-[var(--muted-foreground)] block mt-0.5">
                      {isBn ? "ফোন নম্বর বা ইমেইলের যেকোনো একটি প্রদান করুন।" : "Provide either phone or email."}
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
                      {isBn ? "পাসওয়ার্ড *" : "Password *"} (কমপক্ষে ৬ অক্ষর)
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 rounded-xl bg-[var(--primary)] text-white font-bold text-sm shadow hover:opacity-95 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <span>{loading ? (isBn ? "প্রস্তুত হচ্ছে..." : "Preparing...") : (isBn ? "রেজিস্ট্রেশন ও টেস্ট শুরু" : "Register & Start Test")}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <div className="text-center pt-2 border-t border-[var(--border)]">
                    <Link
                      href={`/login?callbackUrl=/free-mock-test/${test.id}`}
                      className="text-xs font-semibold text-[var(--primary)] hover:underline"
                    >
                      {isBn ? "ইতিমধ্যে অ্যাকাউন্ট আছে? লগইন করুন" : "Already registered? Log In"}
                    </Link>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
