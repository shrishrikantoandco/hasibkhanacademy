"use client";

import * as React from "react";
import { RubyText } from "@/components/quiz/ruby-text";
import { CbtAudioPlayer } from "@/components/cbt/cbt-audio-player";
import { CbtScorecard } from "@/components/cbt/cbt-scorecard";
import {
  Clock,
  Flag,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  HelpCircle,
  CheckCircle2,
  AlertTriangle,
  Send,
  Eye,
  EyeOff,
  LayoutGrid,
  X,
  Volume2,
  BookOpen,
} from "lucide-react";

interface CbtQuestion {
  id: string;
  testQuestionId: string;
  order: number;
  marks: number;
  prompt: string;
  promptBn?: string | null;
  imageUrl?: string | null;
  audioUrl?: string | null;
  playLimit?: number;
  passage?: string | null;
  options: Array<{
    id: string;
    text: string;
    romaji?: string | null;
    bn?: string | null;
  }>;
}

interface CbtSection {
  id: string;
  title: string;
  order: number;
  skill?: string | null;
  instructions?: string | null;
  questions: CbtQuestion[];
}

interface CbtRunnerClientProps {
  test: {
    id: string;
    titleBn: string;
    titleEn: string;
    durationMin: number;
    scaleTo: number;
    passScore: number;
    totalQuestions: number;
    sections: CbtSection[];
  };
  candidate: {
    name: string;
    phone?: string | null;
    attemptId: string;
    startedAt: string;
    expiresAt: string;
  };
}

export function CbtRunnerClient({ test, candidate }: CbtRunnerClientProps) {
  // Flatten all questions across sections
  const allQuestions = React.useMemo(() => {
    const list: Array<CbtQuestion & { sectionId: string; sectionTitle: string }> = [];
    for (const sec of test.sections) {
      for (const q of sec.questions) {
        list.push({ ...q, sectionId: sec.id, sectionTitle: sec.title });
      }
    }
    return list;
  }, [test.sections]);

  // Current Question Index
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const currentQ = allQuestions[currentIndex] || allQuestions[0];

  // Answers State: { [questionId]: chosenOptionId }
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [flaggedIds, setFlaggedIds] = React.useState<string[]>([]);
  const [showPromptTranslation, setShowPromptTranslation] = React.useState(false);
  const [gridDrawerOpen, setGridDrawerOpen] = React.useState(false);
  const [submitModalOpen, setSubmitModalOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isFullscreen, setIsFullscreen] = React.useState(false);

  // Scorecard state if submitted
  const [scorecardData, setScorecardData] = React.useState<any | null>(null);

  // Timer: seconds left
  const [timeLeftSec, setTimeLeftSec] = React.useState<number>(test.durationMin * 60);

  // 1. Initialize from localStorage and sync expiration
  React.useEffect(() => {
    const storageKey = `cbt_exam_${candidate.attemptId}`;
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.answers) setAnswers(parsed.answers);
        if (parsed.flaggedIds) setFlaggedIds(parsed.flaggedIds);
      }
    } catch {
      // ignore
    }

    const expiryTime = new Date(candidate.expiresAt).getTime();
    const updateTime = () => {
      const now = Date.now();
      const diff = Math.max(0, Math.floor((expiryTime - now) / 1000));
      setTimeLeftSec(diff);
      if (diff <= 0) {
        handleFinalSubmit();
      }
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [candidate.attemptId, candidate.expiresAt]);

  // Save to localStorage on changes
  React.useEffect(() => {
    const storageKey = `cbt_exam_${candidate.attemptId}`;
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ answers, flaggedIds, updatedAt: Date.now() })
      );
    } catch {
      // ignore
    }
  }, [answers, flaggedIds, candidate.attemptId]);

  // Background sync every 20 seconds
  React.useEffect(() => {
    const syncInterval = setInterval(() => {
      fetch("/api/cbt/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId: candidate.attemptId,
          answers,
          flaggedIds,
          timeSpentSec: Math.max(1, test.durationMin * 60 - timeLeftSec),
        }),
      }).catch(() => {});
    }, 20000);

    return () => clearInterval(syncInterval);
  }, [candidate.attemptId, answers, flaggedIds, timeLeftSec, test.durationMin]);

  // Keyboard navigation shortcuts
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (submitModalOpen || scorecardData) return;

      if (e.key === "ArrowRight") {
        if (currentIndex < allQuestions.length - 1) setCurrentIndex((i) => i + 1);
      } else if (e.key === "ArrowLeft") {
        if (currentIndex > 0) setCurrentIndex((i) => i - 1);
      } else if (["1", "2", "3", "4"].includes(e.key)) {
        const optIdx = parseInt(e.key, 10) - 1;
        if (currentQ?.options[optIdx]) {
          handleSelectOption(currentQ.options[optIdx].id);
        }
      } else if (["a", "b", "c", "d", "A", "B", "C", "D"].includes(e.key)) {
        const letter = e.key.toUpperCase();
        const found = currentQ?.options.find((o) => o.id === letter);
        if (found) handleSelectOption(found.id);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentIndex, allQuestions, currentQ, submitModalOpen, scorecardData]);

  const handleSelectOption = (optionId: string) => {
    if (!currentQ) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQ.id]: optionId,
    }));
  };

  const handleToggleFlag = () => {
    if (!currentQ) return;
    setFlaggedIds((prev) =>
      prev.includes(currentQ.id) ? prev.filter((id) => id !== currentQ.id) : [...prev, currentQ.id]
    );
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const handleFinalSubmit = async () => {
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/cbt/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId: candidate.attemptId,
          answers,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Submission failed");
      }

      // Clear local storage
      try {
        localStorage.removeItem(`cbt_exam_${candidate.attemptId}`);
      } catch {
        // ignore
      }

      setScorecardData(data);
      setSubmitModalOpen(false);
    } catch (err: unknown) {
      const error = err as Error;
      alert(`Submission error: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Timer formatting
  const formatTime = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins < 10 ? "0" : ""}${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  const answeredCount = Object.keys(answers).length;
  const flaggedCount = flaggedIds.length;
  const unansweredCount = allQuestions.length - answeredCount;
  const isTimeCritical = timeLeftSec <= 300; // < 5 minutes

  // If already evaluated, render Scorecard view!
  if (scorecardData) {
    return (
      <CbtScorecard
        testTitleBn={scorecardData.testTitleBn}
        testTitleEn={scorecardData.testTitleEn}
        candidateName={scorecardData.candidateName}
        candidatePhone={scorecardData.candidatePhone}
        submittedAt={scorecardData.submittedAt}
        timeSpentSec={scorecardData.timeSpentSec}
        evaluation={scorecardData.evaluation}
        onRetake={() => {
          window.location.reload();
        }}
      />
    );
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-slate-950 text-slate-100 select-none">
      {/* 1. Official Prometric Top Header Bar */}
      <header className="h-16 shrink-0 bg-[#0f1f3d] border-b border-slate-800 px-4 sm:px-6 flex items-center justify-between shadow-md z-20">
        {/* Left: Test Title & Candidate Details */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center font-black text-sm">
            CBT
          </div>
          <div>
            <h1 className="text-sm font-black text-white leading-tight">
              {test.titleEn}
            </h1>
            <div className="text-[11px] text-slate-300 flex items-center gap-2">
              <span className="font-semibold text-white">{candidate.name}</span>
              {candidate.phone && (
                <>
                  <span className="text-slate-500">•</span>
                  <span className="font-mono text-slate-400">{candidate.phone}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right: Timer, Palette Toggle, Fullscreen & Submit Button */}
        <div className="flex items-center gap-3">
          {/* Prometric Countdown Timer */}
          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border font-mono text-sm font-extrabold shadow-inner ${
              isTimeCritical
                ? "bg-rose-950/80 text-rose-400 border-rose-600 animate-pulse"
                : timeLeftSec <= 600
                ? "bg-amber-950/60 text-amber-400 border-amber-700"
                : "bg-slate-900/90 text-emerald-400 border-slate-700"
            }`}
            title="Time Remaining"
          >
            <Clock className="w-4 h-4 shrink-0" />
            <span>{formatTime(timeLeftSec)}</span>
          </div>

          {/* Jump Grid Trigger */}
          <button
            onClick={() => setGridDrawerOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 transition-colors"
            title="Question Palette"
          >
            <LayoutGrid className="w-4 h-4 text-emerald-400" />
            <span className="hidden sm:inline">প্রশ্ন তালিকা</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-900 text-slate-400 font-mono">
              {currentIndex + 1}/{allQuestions.length}
            </span>
          </button>

          {/* Fullscreen Button */}
          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-xl border border-slate-700 bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors hidden sm:flex"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          {/* Finish & Submit Button */}
          <button
            onClick={() => setSubmitModalOpen(true)}
            className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-950/40 flex items-center gap-1.5 transition-all"
          >
            <Send className="w-3.5 h-3.5" />
            <span>পরীক্ষা সমাপ্ত</span>
          </button>
        </div>
      </header>

      {/* 2. Section Quick Tabs */}
      <div className="h-10 shrink-0 bg-slate-900/95 border-b border-slate-800 px-4 sm:px-6 flex items-center gap-2 overflow-x-auto text-xs no-scrollbar">
        {test.sections.map((sec, sIdx) => {
          const isCurrentSec = currentQ?.sectionId === sec.id;
          const firstQuestionIdx = allQuestions.findIndex((q) => q.sectionId === sec.id);

          return (
            <button
              key={sec.id}
              onClick={() => {
                if (firstQuestionIdx >= 0) setCurrentIndex(firstQuestionIdx);
              }}
              className={`px-3 py-1 rounded-lg font-bold shrink-0 transition-colors flex items-center gap-1.5 ${
                isCurrentSec
                  ? "bg-emerald-500 text-white shadow-xs"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
              }`}
            >
              <span>
                {sIdx + 1}. {sec.title.split("(")[0]}
              </span>
              <span className="text-[10px] opacity-75">({sec.questions.length})</span>
            </button>
          );
        })}
      </div>

      {/* 3. Main Split-Screen Question & Media Workspace */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 h-full items-start">
          {/* Left Column: Media (Audio / Passage / Poster) if applicable */}
          {(currentQ?.audioUrl || currentQ?.passage || currentQ?.imageUrl) && (
            <div className="lg:col-span-6 space-y-4">
              {/* Listening Audio Player */}
              {currentQ.audioUrl && (
                <CbtAudioPlayer
                  src={currentQ.audioUrl}
                  maxPlays={currentQ.playLimit || 2}
                  questionId={currentQ.id}
                />
              )}

              {/* Reading Passage Box */}
              {currentQ.passage && (
                <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/90 shadow-md">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400 mb-3">
                    <BookOpen className="w-4 h-4" />
                    <span>読解問題文 (Reading Passage / Notice)</span>
                  </div>
                  <div
                    className="text-slate-200 text-sm leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: currentQ.passage }}
                  />
                </div>
              )}

              {/* Visual Image / Poster */}
              {currentQ.imageUrl && (
                <div className="p-3 rounded-2xl border border-slate-800 bg-slate-900 overflow-hidden shadow-md">
                  <img
                    src={currentQ.imageUrl}
                    alt="Question Illustration"
                    className="w-full max-h-72 object-contain rounded-xl mx-auto"
                  />
                </div>
              )}
            </div>
          )}

          {/* Right Column: Question Prompt & Options Selector */}
          <div
            className={`space-y-6 ${
              currentQ?.audioUrl || currentQ?.passage || currentQ?.imageUrl
                ? "lg:col-span-6"
                : "lg:col-span-12 max-w-3xl mx-auto w-full"
            }`}
          >
            {/* Question Header Badge */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-bold">
                  প্রশ্ন {currentIndex + 1} / {allQuestions.length}
                </span>
                <span className="text-xs text-slate-400 font-semibold">
                  (নম্বর: {currentQ?.marks || 4})
                </span>
              </div>

              <div className="flex items-center gap-2">
                {currentQ?.promptBn && (
                  <button
                    onClick={() => setShowPromptTranslation(!showPromptTranslation)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-700 bg-slate-800 text-[11px] font-bold text-slate-300 hover:text-white"
                    title="Toggle Bengali Prompt Translation"
                  >
                    {showPromptTranslation ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{showPromptTranslation ? "বাংলা লুকান" : "বাংলা অর্থ"}</span>
                  </button>
                )}

                <button
                  onClick={handleToggleFlag}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-bold transition-colors ${
                    flaggedIds.includes(currentQ?.id)
                      ? "bg-amber-950/60 text-amber-400 border-amber-600"
                      : "border-slate-700 bg-slate-800 text-slate-400 hover:text-white"
                  }`}
                  title="Flag question for review later"
                >
                  <Flag className="w-3.5 h-3.5 fill-current" />
                  <span>{flaggedIds.includes(currentQ?.id) ? "চিহ্নিত (Flagged)" : "রিভিউ ফ্ল্যাগ"}</span>
                </button>
              </div>
            </div>

            {/* Prompt with Furigana Ruby Text */}
            <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/90 shadow-md space-y-2">
              <div className="text-lg sm:text-xl font-medium text-white leading-loose tracking-wide">
                <RubyText html={currentQ?.prompt || ""} />
              </div>

              {showPromptTranslation && currentQ?.promptBn && (
                <div
                  className="text-xs text-slate-400 pt-2 border-t border-slate-800 leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: currentQ.promptBn }}
                />
              )}
            </div>

            {/* Options List (A, B, C, D) */}
            <div className="space-y-3">
              {currentQ?.options.map((opt, oIdx) => {
                const isSelected = answers[currentQ.id] === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => handleSelectOption(opt.id)}
                    className={`w-full p-4 rounded-2xl border text-left transition-all flex items-start gap-4 ${
                      isSelected
                        ? "bg-emerald-950/40 border-emerald-500 shadow-md shadow-emerald-950/30 text-white"
                        : "bg-slate-900/70 border-slate-800 text-slate-300 hover:bg-slate-800/80 hover:border-slate-700"
                    }`}
                  >
                    {/* Option Label Letter (A/B/C/D) */}
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 transition-colors ${
                        isSelected
                          ? "bg-emerald-500 text-white"
                          : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      {opt.id}
                    </div>

                    {/* Option Text */}
                    <div className="space-y-0.5 flex-1 pt-0.5">
                      <div className="text-base font-semibold text-white leading-relaxed">
                        <RubyText html={opt.text} />
                      </div>
                      {opt.romaji && (
                        <div className="text-[11px] text-slate-400 font-mono">{opt.romaji}</div>
                      )}
                      {opt.bn && (
                        <div className="text-xs text-slate-400">{opt.bn}</div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </main>

      {/* 4. Bottom Prometric Navigation Bar */}
      <footer className="h-16 shrink-0 bg-slate-900 border-t border-slate-800 px-4 sm:px-6 flex items-center justify-between shadow-lg z-20">
        <button
          onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
          disabled={currentIndex === 0}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:hover:bg-slate-800 text-xs font-bold text-slate-200 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>পূর্ববর্তী প্রশ্ন</span>
        </button>

        <div className="flex items-center gap-4 text-xs">
          <span className="text-slate-400 font-semibold hidden sm:inline">
            উত্তর দেওয়া হয়েছে:{" "}
            <span className="font-bold text-emerald-400">{answeredCount}</span> / {allQuestions.length}
          </span>
          {flaggedCount > 0 && (
            <span className="text-amber-400 font-semibold hidden sm:inline">
              চিহ্নিত: {flaggedCount}
            </span>
          )}
        </div>

        <button
          onClick={() => {
            if (currentIndex < allQuestions.length - 1) {
              setCurrentIndex((i) => i + 1);
            } else {
              setSubmitModalOpen(true);
            }
          }}
          className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-950/40 transition-colors"
        >
          <span>{currentIndex === allQuestions.length - 1 ? "পর্যালোচনা ও সমাপ্ত" : "পরবর্তী প্রশ্ন"}</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </footer>

      {/* 5. Jump Grid (Question Palette) Drawer */}
      {gridDrawerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md h-full bg-slate-900 border-l border-slate-800 p-6 flex flex-col justify-between shadow-2xl space-y-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <LayoutGrid className="w-5 h-5 text-emerald-400" />
                  <h3 className="font-bold text-sm text-white">প্রশ্ন প্যালেট (Jump Grid)</h3>
                </div>
                <button
                  onClick={() => setGridDrawerOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Status Legend */}
              <div className="grid grid-cols-3 gap-2 text-[10px] text-center font-bold">
                <div className="p-2 rounded-lg bg-emerald-950/40 border border-emerald-500/40 text-emerald-400">
                  উত্তরকৃত ({answeredCount})
                </div>
                <div className="p-2 rounded-lg bg-amber-950/40 border border-amber-500/40 text-amber-400">
                  ফ্ল্যাগকৃত ({flaggedCount})
                </div>
                <div className="p-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-400">
                  বাকি ({unansweredCount})
                </div>
              </div>

              {/* 46 Question Palette Buttons */}
              <div className="max-h-[60vh] overflow-y-auto pr-1">
                <div className="grid grid-cols-6 gap-2">
                  {allQuestions.map((q, idx) => {
                    const isAns = Boolean(answers[q.id]);
                    const isFlag = flaggedIds.includes(q.id);
                    const isCurr = idx === currentIndex;

                    return (
                      <button
                        key={q.id}
                        onClick={() => {
                          setCurrentIndex(idx);
                          setGridDrawerOpen(false);
                        }}
                        className={`h-11 rounded-xl text-xs font-bold relative transition-all flex items-center justify-center ${
                          isCurr
                            ? "ring-2 ring-blue-500 ring-offset-2 ring-offset-slate-900"
                            : ""
                        } ${
                          isAns
                            ? "bg-emerald-500 text-white font-black"
                            : isFlag
                            ? "bg-amber-500 text-black font-black"
                            : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                        }`}
                      >
                        <span>{idx + 1}</span>
                        {isFlag && (
                          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-300" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                setGridDrawerOpen(false);
                setSubmitModalOpen(true);
              }}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md"
            >
              পরীক্ষা সম্পন্ন করে সাবমিট করুন
            </button>
          </div>
        </div>
      )}

      {/* 6. Finish & Submit Confirmation Modal */}
      {submitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900 p-6 sm:p-8 shadow-2xl text-slate-100 space-y-6">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-black text-white">আপনি কি পরীক্ষা সাবমিট করতে চান?</h2>
              <p className="text-xs text-slate-400">
                একবার সাবমিট করলে উত্তর পরিবর্তন করা যাবে না। আপনার অফিসিয়াল স্কোরকার্ড ও বিশ্লেষণ তাৎক্ষণিক তৈরি হবে।
              </p>
            </div>

            {/* Summary Counts */}
            <div className="grid grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-950 border border-slate-800 text-center text-xs">
              <div>
                <span className="text-[10px] text-slate-400 block font-bold">উত্তর দিয়েছেন</span>
                <span className="font-black text-emerald-400 text-base">{answeredCount}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-bold">ফ্ল্যাগ করেছেন</span>
                <span className="font-black text-amber-400 text-base">{flaggedCount}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-bold">বাকি আছে</span>
                <span className="font-black text-rose-400 text-base">{unansweredCount}</span>
              </div>
            </div>

            {unansweredCount > 0 && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-950/30 border border-amber-800/50 text-amber-300 text-xs">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
                <span>আপনার এখনো {unansweredCount}টি প্রশ্নের উত্তর দেওয়া বাকি আছে।</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSubmitModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 font-bold text-xs"
              >
                টেস্টে ফিরে যান
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleFinalSubmit}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-950/50 disabled:opacity-50"
              >
                {isSubmitting ? "মূল্যায়ন হচ্ছে..." : "হ্যাঁ, সাবমিট করুন"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
