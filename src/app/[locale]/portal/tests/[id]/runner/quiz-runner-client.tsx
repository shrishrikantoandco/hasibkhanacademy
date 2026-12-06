"use client";

import * as React from "react";
import { useRouter } from "@/i18n/routing";
import { RubyText } from "@/components/quiz/ruby-text";
import { AudioPlayer } from "@/components/quiz/audio-player";
import {
  Clock,
  Flag,
  ChevronLeft,
  ChevronRight,
  Send,
  AlertCircle,
  HelpCircle,
  Check,
  CheckCircle2,
} from "lucide-react";

interface QuestionItem {
  id: string;
  questionId: string;
  sectionId: string;
  order: number;
  marks: number;
  skill: string;
  tags: string[];
  snapshot: {
    prompt: string;
    promptBn?: string | null;
    imageUrl?: string | null;
    audioUrl?: string | null;
    options: Array<{ id: string; text: string }>;
    group?: {
      id: string;
      kind: string;
      passage?: string | null;
      mediaUrl?: string | null;
      playLimit?: number;
    } | null;
  };
  response?: {
    selectedOptionId?: string;
  } | null;
  flagged: boolean;
}

interface SectionInfo {
  id: string;
  title: string;
  instructions?: string | null;
  skill?: string | null;
}

interface QuizRunnerClientProps {
  locale: string;
  attemptId: string;
  test: {
    id: string;
    titleBn: string;
    titleEn: string;
    durationMin: number;
  };
  expiresAt: string;
  sections: SectionInfo[];
  items: QuestionItem[];
}

export function QuizRunnerClient({
  locale,
  attemptId,
  test,
  expiresAt,
  sections,
  items: initialItems,
}: QuizRunnerClientProps) {
  const router = useRouter();
  const isBn = locale === "bn";

  // State
  const [items, setItems] = React.useState<QuestionItem[]>(initialItems);
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [timeLeftSec, setTimeLeftSec] = React.useState<number>(0);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitModalOpen, setSubmitModalOpen] = React.useState(false);

  // Initialize countdown timer (keeps counting into negative overtime)
  React.useEffect(() => {
    const expiryTime = new Date(expiresAt).getTime();

    const calculateRemaining = () => {
      const now = Date.now();
      return Math.floor((expiryTime - now) / 1000);
    };

    setTimeLeftSec(calculateRemaining());

    const interval = setInterval(() => {
      setTimeLeftSec(calculateRemaining());
    }, 1000);

    return () => clearInterval(interval);
  }, [expiresAt]);

  const currentItem = items[currentIndex];
  const currentSection = sections.find((s) => s.id === currentItem?.sectionId) || sections[0];

  // Answer handler
  const handleSelectOption = (optionId: string) => {
    if (!currentItem) return;

    // Optimistic UI update
    setItems((prev) =>
      prev.map((it, idx) =>
        idx === currentIndex
          ? { ...it, response: { selectedOptionId: optionId } }
          : it
      )
    );

    // Save to server
    fetch(`/api/attempts/${attemptId}/answer`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        itemId: currentItem.id,
        selectedOptionId: optionId,
      }),
    }).catch((err) => console.error("Autosave error:", err));
  };

  // Flag toggle handler
  const handleToggleFlag = () => {
    if (!currentItem) return;
    const nextFlagged = !currentItem.flagged;

    setItems((prev) =>
      prev.map((it, idx) =>
        idx === currentIndex ? { ...it, flagged: nextFlagged } : it
      )
    );

    fetch(`/api/attempts/${attemptId}/answer`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        itemId: currentItem.id,
        flagged: nextFlagged,
      }),
    }).catch((err) => console.error("Flag save error:", err));
  };

  // Submit test
  const submitTest = async () => {
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/attempts/${attemptId}/submit`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to submit test");
      }
      router.push(`/portal/results/${attemptId}`);
    } catch (err: unknown) {
      const error = err as Error;
      alert(`Error submitting test: ${error.message}`);
      setIsSubmitting(false);
    }
  };

  // Format time (supports negative overtime, e.g. -05:30)
  const formatTimer = (sec: number) => {
    const abs = Math.abs(sec);
    const mins = Math.floor(abs / 60);
    const secs = abs % 60;
    return `${sec < 0 ? "-" : ""}${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  const isOvertime = timeLeftSec < 0;
  const isTimeCritical = !isOvertime && timeLeftSec > 0 && timeLeftSec < 300; // under 5 min

  // Stats for palette
  const answeredCount = items.filter((it) => it.response?.selectedOptionId).length;
  const flaggedCount = items.filter((it) => it.flagged).length;
  const unansweredCount = items.length - answeredCount;

  return (
    <div className="min-h-screen bg-[var(--background)] flex flex-col justify-between">
      {/* Top Fixed Quiz Header */}
      <header className="sticky top-0 z-40 w-full border-b border-[var(--border)] bg-[var(--surface)] px-4 sm:px-6 py-3 shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex flex-col">
            <span className="text-xs font-bold text-[var(--primary)] uppercase tracking-wider">
              {currentSection?.title || "Exam Section"}
            </span>
            <h2 className="text-sm sm:text-base font-bold text-[var(--foreground)] truncate max-w-xs sm:max-w-md">
              {isBn ? test.titleBn : test.titleEn}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            {/* Timer */}
            <div
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border text-sm font-mono font-bold ${
                isOvertime
                  ? "bg-rose-600 text-white border-rose-700 animate-pulse"
                  : isTimeCritical
                  ? "bg-rose-500/10 text-rose-600 border-rose-500/30 animate-pulse"
                  : "bg-[var(--surface-muted)] text-[var(--foreground)] border-[var(--border)]"
              }`}
            >
              <Clock className={`w-4 h-4 ${isOvertime ? "text-white" : "text-[var(--primary)]"}`} />
              <span>{formatTimer(timeLeftSec)}</span>
            </div>

            {/* Finish / Submit */}
            <button
              onClick={() => setSubmitModalOpen(true)}
              className="px-4 py-1.5 rounded-lg bg-[var(--primary)] text-white text-xs sm:text-sm font-bold shadow hover:opacity-95 transition-opacity flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isBn ? "সাবমিট করুন" : "Submit"}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Question Card */}
        <div className="lg:col-span-8 space-y-6">
          {isOvertime && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-400 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>
                {isBn
                  ? "নির্ধারিত সময় শেষ! পরীক্ষা বন্ধ হয়নি — অতিরিক্ত সময় নেগেটিভ টাইমিং হিসেবে গণনা চলছে।"
                  : "Time is up! The exam is still open — extra time is being tracked as negative timing."}
              </span>
            </div>
          )}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 shadow-sm space-y-6">
            {/* Section Instructions */}
            {currentSection?.instructions && (
              <div className="p-3 rounded-lg bg-[var(--surface-muted)] border border-[var(--border)] text-xs text-[var(--muted-foreground)]">
                <strong>{isBn ? "নির্দেশনা:" : "Instructions:"}</strong> {currentSection.instructions}
              </div>
            )}

            {/* Question Group Passage or Poster */}
            {currentItem?.snapshot?.group && currentItem.snapshot.group.passage && (
              <div className="p-4 sm:p-5 rounded-xl border border-[var(--border)] bg-[var(--background)] space-y-2">
                <span className="text-[11px] font-bold uppercase text-[var(--primary)]">
                  {isBn ? "প্যাসেজটি পড়ুন:" : "Reading Passage:"}
                </span>
                <p className="text-sm sm:text-base leading-relaxed text-[var(--foreground)] whitespace-pre-line font-japanese">
                  {currentItem.snapshot.group.passage}
                </p>
              </div>
            )}

            {/* Audio Player if Listening */}
            {(currentItem?.snapshot?.audioUrl || currentItem?.snapshot?.group?.mediaUrl) && (
              <AudioPlayer
                src={
                  currentItem.snapshot.audioUrl ||
                  currentItem.snapshot.group?.mediaUrl ||
                  ""
                }
                maxPlays={currentItem.snapshot.group?.playLimit || 2}
              />
            )}

            {/* Question Header & Prompt */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold px-2.5 py-1 rounded bg-[var(--surface-muted)] text-[var(--foreground)]">
                  {isBn ? `প্রশ্ন ${currentIndex + 1} / ${items.length}` : `Question ${currentIndex + 1} of ${items.length}`}
                </span>

                <button
                  type="button"
                  onClick={handleToggleFlag}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold border transition-colors ${
                    currentItem?.flagged
                      ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30"
                      : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] border-[var(--border)]"
                  }`}
                >
                  <Flag className="w-3.5 h-3.5 fill-current" />
                  <span>{currentItem?.flagged ? (isBn ? "ফ্ল্যাগ করা" : "Flagged") : (isBn ? "ফ্ল্যাগ" : "Flag")}</span>
                </button>
              </div>

              {/* Japanese Prompt with Ruby Support */}
              <div className="pt-2 text-[var(--foreground)]">
                <RubyText html={currentItem?.snapshot?.prompt || ""} />
              </div>

              {/* Optional Bengali translation helper */}
              {currentItem?.snapshot?.promptBn && (
                <p className="text-xs text-[var(--muted-foreground)] italic">
                  ({currentItem.snapshot.promptBn})
                </p>
              )}
            </div>

            {/* Options */}
            <div className="space-y-3 pt-2">
              {currentItem?.snapshot?.options.map((opt, optIdx) => {
                const isSelected = currentItem.response?.selectedOptionId === opt.id;
                const optionKey = ["1", "2", "3", "4"][optIdx] || opt.id;

                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectOption(opt.id)}
                    className={`w-full text-left p-4 rounded-xl border text-sm sm:text-base transition-all flex items-center justify-between gap-3 ${
                      isSelected
                        ? "border-[var(--primary)] bg-[var(--primary-tint)] font-bold text-[var(--primary)] ring-1 ring-[var(--primary)]"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:border-[var(--primary)]/60"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0 border ${
                          isSelected
                            ? "bg-[var(--primary)] text-white border-[var(--primary)]"
                            : "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--foreground)]"
                        }`}
                      >
                        {optionKey}
                      </span>
                      <span className="leading-relaxed">{opt.text}</span>
                    </div>

                    {isSelected && (
                      <CheckCircle2 className="w-5 h-5 text-[var(--primary)] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Bottom Question Prev / Next Controls */}
            <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[var(--border)] text-xs font-bold text-[var(--foreground)] hover:bg-[var(--surface-muted)] disabled:opacity-30 transition-all"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>{isBn ? "পূর্ববর্তী" : "Previous"}</span>
              </button>

              <button
                type="button"
                disabled={currentIndex === items.length - 1}
                onClick={() => setCurrentIndex((prev) => Math.min(items.length - 1, prev + 1))}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[var(--primary)] text-white text-xs font-bold shadow hover:opacity-95 disabled:opacity-30 transition-all"
              >
                <span>{isBn ? "পরবর্তী" : "Next"}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Right: Question Palette Drawer */}
        <div className="lg:col-span-4 sticky top-20 space-y-4">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm space-y-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
              {isBn ? "প্রশ্ন তালিকা" : "Question Palette"}
            </h3>

            {/* Legend */}
            <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-semibold">
              <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                <span className="block text-base font-bold">{answeredCount}</span>
                <span>{isBn ? "উত্তর দেওয়া" : "Answered"}</span>
              </div>
              <div className="p-2 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">
                <span className="block text-base font-bold">{flaggedCount}</span>
                <span>{isBn ? "ফ্ল্যাগ" : "Flagged"}</span>
              </div>
              <div className="p-2 rounded-lg bg-[var(--surface-muted)] text-[var(--muted-foreground)] border border-[var(--border)]">
                <span className="block text-base font-bold">{unansweredCount}</span>
                <span>{isBn ? "উত্তর বাকি" : "Unanswered"}</span>
              </div>
            </div>

            {/* Question numbers grid */}
            <div className="grid grid-cols-5 gap-2 max-h-72 overflow-y-auto pr-1">
              {items.map((it, idx) => {
                const isCurrent = idx === currentIndex;
                const isAnswered = !!it.response?.selectedOptionId;
                const isFlagged = it.flagged;

                let btnStyle = "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--muted-foreground)]";
                if (isAnswered) {
                  btnStyle = "border-emerald-600 bg-emerald-600 text-white font-bold";
                }
                if (isFlagged) {
                  btnStyle = "border-amber-500 bg-amber-500 text-white font-bold";
                }
                if (isCurrent) {
                  btnStyle += " ring-2 ring-[var(--primary)] ring-offset-2";
                }

                return (
                  <button
                    key={it.id}
                    onClick={() => setCurrentIndex(idx)}
                    className={`h-9 rounded-lg text-xs font-bold flex items-center justify-center transition-all ${btnStyle}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => setSubmitModalOpen(true)}
              className="w-full py-3 rounded-xl bg-[var(--primary)] text-white text-xs font-bold shadow hover:opacity-95 transition-opacity"
            >
              {isBn ? "টেস্ট সাবমিট করুন" : "Finish & Submit Test"}
            </button>
          </div>
        </div>
      </main>

      {/* Submit Confirmation Modal */}
      {submitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-[var(--foreground)]">
              {isBn ? "টেস্ট জমা দেবেন?" : "Confirm Test Submission"}
            </h3>

            <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
              {isBn
                ? "আপনি কি টেস্টটি জমা দিতে চান? জমা দেওয়ার পর আর উত্তর বদলানো যাবে না।"
                : "Are you sure you want to finalize your exam? Once submitted, answers cannot be edited."}
            </p>

            <div className="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs space-y-1.5">
              <div className="flex justify-between">
                <span>{isBn ? "মোট প্রশ্ন:" : "Total Questions:"}</span>
                <span className="font-bold">{items.length}</span>
              </div>
              <div className="flex justify-between text-emerald-600">
                <span>{isBn ? "উত্তর দেওয়া হয়েছে:" : "Answered:"}</span>
                <span className="font-bold">{answeredCount}</span>
              </div>
              <div className="flex justify-between text-rose-600">
                <span>{isBn ? "উত্তর বাকি:" : "Unanswered:"}</span>
                <span className="font-bold">{unansweredCount}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSubmitModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-[var(--border)] text-xs font-bold text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
              >
                {isBn ? "ফিরে যান" : "Cancel"}
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={submitTest}
                className="px-5 py-2 rounded-lg bg-[var(--primary)] text-white text-xs font-bold shadow hover:opacity-95 disabled:opacity-50"
              >
                {isSubmitting ? (isBn ? "সাবমিট হচ্ছে..." : "Submitting...") : (isBn ? "হ্যাঁ, সাবমিট করুন" : "Yes, Submit")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
