"use client";

import * as React from "react";
import { Link, useRouter } from "@/i18n/routing";
import { Clock, Play, AlertCircle, ArrowRight, ShieldCheck } from "lucide-react";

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

export function FreeTestClient({ locale, test }: FreeTestClientProps) {
  const isBn = locale === "bn";
  const router = useRouter();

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

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        {/* Left: Test Details */}
        <div className="md:col-span-6 space-y-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs font-bold mb-3">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{isBn ? "আসল পরীক্ষার মতো মক টেস্ট" : "Official Format Mock Test"}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[var(--foreground)] tracking-tight">
              {isBn ? test.titleBn : test.titleEn}
            </h1>
          </div>

          <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
              {isBn ? "টেস্টের নিয়ম" : "Test Instructions"}
            </h3>

            <div className="space-y-3 text-xs sm:text-sm text-[var(--foreground)]/90">
              <div className="flex items-center justify-between py-1.5 border-b border-[var(--border)]">
                <span className="text-[var(--muted-foreground)]">{isBn ? "সময়:" : "Duration:"}</span>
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
                <span className="text-[var(--muted-foreground)]">{isBn ? "পাশ মার্ক:" : "Passing Score:"}</span>
                <span className="font-bold text-[var(--primary)]">{test.passScore} / {test.scaleTo}</span>
              </div>
            </div>

            <div className="pt-2 text-[11px] text-[var(--muted-foreground)] space-y-1">
              <p>• {isBn ? "টেস্ট শুরু করলে টাইমার চালু হয়ে যাবে।" : "Timer runs on server once started."}</p>
              <p>• {isBn ? "প্রতিটি উত্তর দেওয়ার সাথে সাথে সেভ হয়ে যাবে।" : "Answers autosave in background."}</p>
              <p>• {isBn ? "জমা দেওয়ার সাথে সাথেই পুরো রেজাল্ট দেখতে পাবেন।" : "Instant score and review after submitting."}</p>
            </div>
          </div>
        </div>

        {/* Right: Start Test */}
        <div className="md:col-span-6">
          <div className="p-6 sm:p-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-md text-center py-6">
            {errorMsg && (
              <div className="p-3 rounded-lg bg-[var(--primary-tint)] border border-[var(--destructive)]/20 text-[var(--destructive)] text-xs font-semibold flex items-center justify-center gap-2 mx-auto">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
            <div className="w-14 h-14 mx-auto rounded-full bg-[var(--primary-tint)] flex items-center justify-center text-[var(--primary)] mb-4">
              <Play className="w-7 h-7 ml-1" />
            </div>
            <div>
              <p className="text-xs text-[var(--muted-foreground)] mb-4">
                {isBn
                  ? "টেস্ট শুরু করুন—যেকোনো রেজিস্ট্রেশন ছাড়াই ফ্রি মক টেস্ট দিন।"
                  : "Start the free mock test — no registration required."}
              </p>
            </div>
            <button
              onClick={startTest}
              disabled={loading}
              className="w-full py-3.5 px-6 rounded-xl bg-[var(--primary)] text-white font-bold text-sm shadow hover:opacity-95 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>{loading ? (isBn ? "টেস্ট লোড হচ্ছে..." : "Loading Quiz...") : (isBn ? "টেস্ট শুরু করুন" : "Start Test Now")}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
