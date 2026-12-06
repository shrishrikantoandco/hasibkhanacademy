"use client";

import * as React from "react";
import { Link } from "@/i18n/routing";
import { RubyText } from "@/components/quiz/ruby-text";
import { stripHtmlTags, sanitizeRubyHtml } from "@/lib/strip-html";
import {
  CheckCircle2,
  XCircle,
  Award,
  Clock,
  ArrowRight,
  MessageCircle,
  BarChart3,
  BookOpen,
} from "lucide-react";

interface ResultClientProps {
  locale: string;
  attempt: {
    id: string;
    testTitleBn: string;
    testTitleEn: string;
    scaledScore: number;
    rawScore: number;
    maxScore: number;
    passScore: number;
    scaleTo: number;
    passed: boolean;
    timeSpentSec: number;
    durationMin: number;
    sectionStats: Record<string, { total: number; correct: number; awarded: number; max: number }>;
    skillStats: Record<string, { total: number; correct: number; awarded: number; max: number }>;
  };
  sections: Array<{ id: string; title: string; skill?: string | null }>;
  items: Array<{
    id: string;
    order: number;
    sectionId: string;
    skill: string;
    marks: number;
    awarded: number;
    isCorrect: boolean | null;
    snapshot: any;
    response: any;
    correctOptionId?: string;
    explanationBn?: string | null;
    explanationEn?: string | null;
  }>;
  isFreeStudent: boolean;
  canReview?: boolean;
  reviewPolicy?: string;
}

export function ResultClient({ locale, attempt, sections, items, isFreeStudent, canReview = true, reviewPolicy = "AFTER_SUBMIT" }: ResultClientProps) {
  const isBn = locale === "bn";
  const [activeTab, setActiveTab] = React.useState<"summary" | "review">("summary");

  const formatSec = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const s = sec % 60;
    return isBn ? `${mins} মি. ${s} সে.` : `${mins}m ${s}s`;
  };

  const overtimeSec = Math.max(0, attempt.timeSpentSec - attempt.durationMin * 60);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-8">
      {/* Title */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
            {isBn ? "মক টেস্টের রেজাল্ট" : "Mock Test Evaluation"}
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-[var(--foreground)] tracking-tight">
            {isBn ? attempt.testTitleBn : attempt.testTitleEn}
          </h1>
        </div>

        <Link
          href="/portal"
          className="px-4 py-2 rounded-lg border border-[var(--border)] text-xs font-bold text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
        >
          {isBn ? "পোর্টালে ফিরুন" : "Back to Portal"}
        </Link>
      </div>

      {/* Pass / Fail Banner */}
      <div
        className={`rounded-2xl p-6 sm:p-8 border shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6 ${
          attempt.passed
            ? "bg-emerald-50 dark:bg-emerald-950/20 border-emerald-500/30 text-emerald-900 dark:text-emerald-100"
            : "bg-[var(--surface)] border-[var(--border)] text-[var(--foreground)]"
        }`}
      >
        <div className="flex items-center gap-4 text-center sm:text-left">
          <div
            className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${
              attempt.passed
                ? "bg-emerald-600 text-white"
                : "bg-rose-600 text-white"
            }`}
          >
            {attempt.passed ? <Award className="w-8 h-8" /> : <XCircle className="w-8 h-8" />}
          </div>
          <div>
            <h2 className="text-2xl font-black">
              {attempt.passed
                ? (isBn ? "অভিনন্দন! আপনি পাশ করেছেন" : "Congratulations! You Passed")
                : (isBn ? "এবার পাশ মার্ক ওঠেনি" : "Did Not Meet Pass Score")}
            </h2>
            <p className="text-xs opacity-80 mt-1">
              {isBn
                ? `পাশ মার্ক ছিল ${attempt.passScore} (মোট ${attempt.scaleTo})`
                : `Passing mark was ${attempt.passScore} out of ${attempt.scaleTo}`}
            </p>
          </div>
        </div>

        {/* Score Pill */}
        <div className="text-center sm:text-right">
          <span className="text-xs font-semibold opacity-75 block">
            {isBn ? "মোট স্কোর" : "Scaled Score"}
          </span>
          <div className="flex items-baseline justify-center sm:justify-end gap-1">
            <span className="text-4xl font-black text-[var(--primary)]">
              {attempt.scaledScore}
            </span>
            <span className="text-sm font-semibold opacity-60">/ {attempt.scaleTo}</span>
          </div>
          <span className="text-[11px] text-[var(--muted-foreground)] block mt-0.5">
            {isBn ? `সময় লেগেছে: ${formatSec(attempt.timeSpentSec)}` : `Time: ${formatSec(attempt.timeSpentSec)}`}
            {overtimeSec > 0 && (
              <span className="text-rose-600 font-bold ml-1">
                (−{formatSec(overtimeSec)} {isBn ? "অতিরিক্ত" : "overtime"})
              </span>
            )}
          </span>
        </div>
      </div>

      {/* Free Student High-Converting Enroll Card */}
      {isFreeStudent && (
        <div className="rounded-2xl border-2 border-[var(--primary)] bg-[var(--primary-tint)]/60 p-6 sm:p-8 space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase text-[var(--primary)]">
                {isBn ? "আপনার স্কোর আরো বাড়াতে চান?" : "Want to Maximize Your Exam Score?"}
              </span>
              <h3 className="text-xl font-bold text-[var(--foreground)]">
                {isBn ? "হাসিব খান একাডেমির লাইভ কোর্সে যুক্ত হন" : "Join Hasib Khan Academy Live Course"}
              </h3>
              <p className="text-xs text-[var(--muted-foreground)] leading-relaxed max-w-xl">
                {isBn
                  ? "লাইভ ক্লাসে হাসিব সেন্সেই-এর কাছ থেকে লিসেনিং ও কাঞ্জি শেখার সহজ কৌশল শিখুন। সাথে পাবেন সব PDF নোটস ও আনলিমিটেড মক টেস্ট।"
                  : "Master listening audio and grammar with live classes on Google Meet. Get full study PDFs and unlimited mock tests."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Link
                href="/courses"
                className="px-5 py-2.5 rounded-lg bg-[var(--primary)] text-white text-xs font-bold shadow hover:opacity-95"
              >
                {isBn ? "কোর্সসমূহ দেখুন" : "View Courses"}
              </Link>
              <a
                href="https://wa.me/8801764874338?text=Hello%20Sensei,%20I%20just%20took%20the%20free%20mock%20test%20and%20want%20to%20enroll"
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-xs font-bold shadow hover:bg-emerald-700 flex items-center gap-1.5"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[var(--border)]">
        <button
          onClick={() => setActiveTab("summary")}
          className={`py-3 px-4 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 ${
            activeTab === "summary"
              ? "border-[var(--primary)] text-[var(--primary)]"
              : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>{isBn ? "সেকশন অনুযায়ী রেজাল্ট" : "Section Breakdown"}</span>
        </button>

        <button
          onClick={() => canReview && setActiveTab("review")}
          disabled={!canReview}
          className={`py-3 px-4 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 ${
            activeTab === "review"
              ? "border-[var(--primary)] text-[var(--primary)]"
              : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          } ${!canReview ? "opacity-50 cursor-not-allowed" : ""}`}
        >
          <BookOpen className="w-4 h-4" />
          <span>{isBn ? "উত্তর ও ব্যাখ্যা দেখুন" : "Question Review"}</span>
          {!canReview && <span className="text-[10px]">({reviewPolicy === "NEVER" ? (isBn ? "বন্ধ" : "Disabled") : (isBn ? "উইন্ডো বন্ধের পর" : "After window close")})</span>}
        </button>
      </div>

      {/* Tab 1: Summary */}
      {activeTab === "summary" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {sections.map((sec) => {
              const stat = attempt.sectionStats[sec.id] || { total: 0, correct: 0, awarded: 0, max: 0 };
              const percent = stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0;

              return (
                <div
                  key={sec.id}
                  className="p-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] space-y-3"
                >
                  <div className="flex justify-between items-start gap-2">
                    <span className="font-bold text-sm text-[var(--foreground)]">{sec.title}</span>
                    <span className="text-xs font-bold text-[var(--primary)]">{percent}%</span>
                  </div>

                  <div className="w-full bg-[var(--surface-muted)] h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-[var(--primary)] h-full transition-all duration-300"
                      style={{ width: `${percent}%` }}
                    />
                  </div>

                  <div className="flex justify-between text-xs text-[var(--muted-foreground)]">
                    <span>{isBn ? `সঠিক উত্তর: ${stat.correct} / ${stat.total}` : `Correct: ${stat.correct} of ${stat.total}`}</span>
                    <span>{isBn ? `আপনার নম্বর: ${stat.awarded} / ${stat.max}` : `Marks: ${stat.awarded} / ${stat.max}`}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: Question Review */}
      {activeTab === "review" && (
        <div className="space-y-6">
          {items.map((it, idx) => {
            const selectedOptId = it.response?.selectedOptionId;
            const isCorrect = it.isCorrect;
            const passage = it.snapshot?.passage || it.snapshot?.group?.passage || null;
            const imageUrl = it.snapshot?.imageUrl || null;

            return (
              <div
                key={it.id}
                className={`p-6 rounded-2xl border bg-[var(--surface)] space-y-4 ${
                  isCorrect
                    ? "border-emerald-500/40"
                    : "border-rose-500/40"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold px-2.5 py-1 rounded bg-[var(--surface-muted)] text-[var(--foreground)]">
                    {isBn ? `প্রশ্ন ${idx + 1}` : `Question ${idx + 1}`} ({it.marks} {isBn ? "নম্বর" : "Marks"})
                  </span>

                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    {isCorrect ? (
                      <span className="text-emerald-600 flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{isBn ? "সঠিক" : "Correct"} (+{it.awarded})</span>
                      </span>
                    ) : (
                      <span className="text-rose-600 flex items-center gap-1">
                        <XCircle className="w-4 h-4" />
                        <span>{isBn ? "ভুল" : "Incorrect"} (+0)</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Passage / media / Prompt */}
                <div className="text-[var(--foreground)] space-y-2">
                  {passage && (
                    <div className="p-3 rounded-lg bg-[var(--surface-muted)] border border-[var(--border)]">
                      <span className="text-[11px] font-bold uppercase text-[var(--primary)] block mb-1">
                        {isBn ? "প্যাসেজ:" : "Passage:"}
                      </span>
                      <RubyText html={sanitizeRubyHtml(passage)} className="whitespace-pre-line" />
                    </div>
                  )}
                  {imageUrl && (
                    <img src={imageUrl} alt="Question" className="max-h-64 rounded-lg border border-[var(--border)] object-contain" />
                  )}
                  <RubyText html={sanitizeRubyHtml(it.snapshot?.prompt || "")} className="whitespace-pre-line" />
                  {it.snapshot?.promptBn && (
                    <p className="text-xs text-[var(--muted-foreground)] mt-1 italic whitespace-pre-line">
                      {stripHtmlTags(it.snapshot.promptBn)}
                    </p>
                  )}
                </div>

                {/* Options display */}
                <div className="space-y-2 pt-1">
                  {it.snapshot?.options.map((opt: any) => {
                    const isStudentSelection = selectedOptId === opt.id;
                    const isTheCorrectAnswer = it.correctOptionId === opt.id;

                    let optBg = "border-[var(--border)] bg-[var(--background)] text-[var(--foreground)]";
                    if (isTheCorrectAnswer) {
                      optBg = "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-200 font-bold";
                    } else if (isStudentSelection && !isCorrect) {
                      optBg = "border-rose-600 bg-rose-50 dark:bg-rose-950/20 text-rose-800 dark:text-rose-200";
                    }

                    return (
                      <div
                        key={opt.id}
                        className={`p-3 rounded-lg border text-xs sm:text-sm flex items-center justify-between ${optBg}`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-5 h-5 rounded-full border border-current text-[11px] font-bold flex items-center justify-center">
                            {opt.id}
                          </span>
                          <RubyText html={sanitizeRubyHtml(opt.text)} className="whitespace-pre-line" />
                        </div>

                        {isTheCorrectAnswer && (
                          <span className="text-[11px] font-bold text-emerald-600">
                            {isBn ? "সঠিক উত্তর" : "Correct Answer"}
                          </span>
                        )}
                        {isStudentSelection && !isTheCorrectAnswer && (
                          <span className="text-[11px] font-bold text-rose-600">
                            {isBn ? "আপনার দেওয়া উত্তর" : "Your Answer"}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Explanation */}
                {(it.explanationBn || it.explanationEn) && (
                  <div className="p-3.5 rounded-xl bg-[var(--surface-muted)] border border-[var(--border)] text-xs space-y-1">
                    <span className="font-bold text-[var(--primary)] block">
                      {isBn ? "ব্যাখ্যা (Explanation):" : "Explanation:"}
                    </span>
                    <p className="text-[var(--foreground)]/90 leading-relaxed whitespace-pre-line">
                      {stripHtmlTags(isBn ? it.explanationBn || it.explanationEn : it.explanationEn || it.explanationBn)}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
