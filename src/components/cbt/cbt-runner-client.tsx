"use client";

import Image from "next/image";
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
  CheckCircle2,
  AlertTriangle,
  LayoutGrid,
  X,
  BookOpen,
  Settings,
  ExternalLink,
  FileText,
  Lock,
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
    imageUrl?: string | null;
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
    reviewPolicy?: string;
    sections: CbtSection[];
  };
  candidate: {
    name: string;
    phone?: string | null;
    attemptId: string;
    startedAt: string;
    expiresAt: string;
    answers?: Record<string, string>;
    flaggedIds?: string[];
  };
  initialLang?: "bn" | "en";
}

export function CbtRunnerClient({ test, candidate, initialLang = "bn" }: CbtRunnerClientProps) {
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

  const [currentIndex, setCurrentIndex] = React.useState(0);
  const currentQ = allQuestions[currentIndex] || allQuestions[0];

  const [answers, setAnswers] = React.useState<Record<string, string>>(candidate.answers || {});
  const [flaggedIds, setFlaggedIds] = React.useState<string[]>(candidate.flaggedIds || []);
  const [lockedSectionIds, setLockedSectionIds] = React.useState<string[]>([]);
  const [confirmNextPartOpen, setConfirmNextPartOpen] = React.useState(false);
  const [pendingNextIndex, setPendingNextIndex] = React.useState<number | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  // UI language (বাং / EN) controls chrome labels. The exam prompt itself stays
  // in Japanese; showAltPrompt toggles the optional Bengali translation below it.
  const [lang, setLang] = React.useState<"bn" | "en">(initialLang);
  const [showAltPrompt, setShowAltPrompt] = React.useState(false);
  const [gridDrawerOpen, setGridDrawerOpen] = React.useState(false);
  const [flaggedOnly, setFlaggedOnly] = React.useState(false);
  const [submitModalOpen, setSubmitModalOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const t = React.useCallback((bn: string, en: string) => (lang === "bn" ? bn : en), [lang]);

  const [scorecardData, setScorecardData] = React.useState<any | null>(null);
  const [timeLeftSec, setTimeLeftSec] = React.useState<number>(test.durationMin * 60);
  const [zoomImage, setZoomImage] = React.useState<string | null>(null);
  const [showFurigana, setShowFurigana] = React.useState(true);
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const [fontSize, setFontSize] = React.useState<"sm" | "md" | "lg">("md");
  const [highContrast, setHighContrast] = React.useState(false);
  const [audit, setAudit] = React.useState({ tabBlurCount: 0, fullscreenExitCount: 0, copyAttempts: 0 });
  const itemStatsRef = React.useRef<Record<string, { timeSpentMs: number; firstAnsweredMs?: number; answerChanges: number; enteredAt?: number }>>({});
  const hydratedRef = React.useRef(false);
  const syncStateRef = React.useRef({ answers, flaggedIds, timeLeftSec, audit, currentQId: currentQ?.id });
  syncStateRef.current = { answers, flaggedIds, timeLeftSec, audit, currentQId: currentQ?.id };

  // 1. Initialize from localStorage and sync expiration
  React.useEffect(() => {
    const storageKey = `cbt_exam_${candidate.attemptId}`;
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.answers && !Object.keys(candidate.answers || {}).length) setAnswers(parsed.answers);
        if (parsed.flaggedIds && !(candidate.flaggedIds || []).length) setFlaggedIds(parsed.flaggedIds);
        if (parsed.lockedSectionIds) setLockedSectionIds(parsed.lockedSectionIds);
        if (typeof parsed.currentIndex === "number") setCurrentIndex(Math.min(Math.max(0, parsed.currentIndex), Math.max(0, allQuestions.length - 1)));
        if (parsed.lang === "bn" || parsed.lang === "en") setLang(parsed.lang);
        if (typeof parsed.showAltPrompt === "boolean") setShowAltPrompt(parsed.showAltPrompt);
        if (typeof parsed.showFurigana === "boolean") setShowFurigana(parsed.showFurigana);
        if (parsed.audit) setAudit((a) => ({ ...a, ...parsed.audit }));
        if (parsed.itemStats) itemStatsRef.current = parsed.itemStats;
      }
    } catch {
      // ignore
    } finally {
      hydratedRef.current = true;
    }

    const expiryTime = new Date(candidate.expiresAt).getTime();
    const updateTime = () => {
      const now = Date.now();
      // Signed remaining time: keeps counting past 00:00 into negative overtime.
      setTimeLeftSec(Math.floor((expiryTime - now) / 1000));
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [candidate.attemptId, candidate.expiresAt]);

  React.useEffect(() => {
    const onVis = () => { if (document.visibilityState === "hidden") setAudit((a) => ({ ...a, tabBlurCount: a.tabBlurCount + 1 })); };
    const onFs = () => { const fs = Boolean(document.fullscreenElement); setIsFullscreen(fs); if (!fs) setAudit((a) => ({ ...a, fullscreenExitCount: a.fullscreenExitCount + 1 })); };
    const onCopy = (e: ClipboardEvent) => { e.preventDefault(); setAudit((a) => ({ ...a, copyAttempts: a.copyAttempts + 1 })); };
    document.addEventListener("visibilitychange", onVis);
    document.addEventListener("fullscreenchange", onFs);
    document.addEventListener("copy", onCopy);
    document.addEventListener("cut", onCopy);
    document.addEventListener("contextmenu", onCopy as any);
    return () => { document.removeEventListener("visibilitychange", onVis); document.removeEventListener("fullscreenchange", onFs); document.removeEventListener("copy", onCopy); document.removeEventListener("cut", onCopy); document.removeEventListener("contextmenu", onCopy as any); };
  }, []);

  React.useEffect(() => {
    const qid = currentQ?.id;
    if (!qid) return;
    itemStatsRef.current[qid] = itemStatsRef.current[qid] || { timeSpentMs: 0, answerChanges: 0 };
    itemStatsRef.current[qid].enteredAt = Date.now();
    return () => {
      const s = itemStatsRef.current[qid];
      if (s?.enteredAt) { s.timeSpentMs += Date.now() - s.enteredAt; s.enteredAt = undefined; }
    };
  }, [currentQ?.id]);

  // Save to localStorage on changes (after initial hydration so we don't clobber restored state)
  React.useEffect(() => {
    if (!hydratedRef.current) return;
    const storageKey = `cbt_exam_${candidate.attemptId}`;
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ answers, flaggedIds, lockedSectionIds, lang, showAltPrompt, currentIndex, showFurigana, audit, itemStats: itemStatsRef.current, updatedAt: Date.now() })
      );
    } catch {
      // ignore
    }
  }, [answers, flaggedIds, lockedSectionIds, lang, showAltPrompt, currentIndex, showFurigana, audit, candidate.attemptId]);

  const syncNow = React.useCallback((overrides?: { answers?: Record<string, string>; flaggedIds?: string[] }) => {
    if (scorecardData || isSubmitting) return;
    const latest = syncStateRef.current;
    const qid = latest.currentQId;
    if (qid && itemStatsRef.current[qid]?.enteredAt) {
      const st = itemStatsRef.current[qid];
      st.timeSpentMs += Date.now() - (st.enteredAt || Date.now());
      st.enteredAt = Date.now();
    }
    fetch("/api/cbt/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        attemptId: candidate.attemptId,
        answers: overrides?.answers ?? latest.answers,
        flaggedIds: overrides?.flaggedIds ?? latest.flaggedIds,
        timeSpentSec: Math.max(1, test.durationMin * 60 - latest.timeLeftSec),
        audit: latest.audit,
        itemStats: Object.fromEntries(
          Object.entries(itemStatsRef.current).map(([k, v]) => [k, { timeSpentMs: v.timeSpentMs, firstAnsweredMs: v.firstAnsweredMs, answerChanges: v.answerChanges }])
        ),
      }),
    }).catch(() => {});
  }, [candidate.attemptId, test.durationMin, scorecardData, isSubmitting]);

  // Background sync every 20 seconds (independent of the 1-second countdown)
  React.useEffect(() => {
    if (scorecardData || isSubmitting) return;
    const syncInterval = setInterval(() => {
      syncNow();
    }, 20000);
    return () => clearInterval(syncInterval);
  }, [syncNow, scorecardData, isSubmitting]);

  const currentSection = React.useMemo(() => test.sections.find((s) => s.id === currentQ?.sectionId) || test.sections[0], [test.sections, currentQ?.sectionId]);
  const currentSectionIndex = Math.max(0, test.sections.findIndex((s) => s.id === currentSection?.id));
  const isCurrentSectionLocked = Boolean(currentSection && lockedSectionIds.includes(currentSection.id));
  const currentSectionQuestionIds = React.useMemo(() => (currentSection?.questions || []).map((q) => q.id), [currentSection]);
  const currentSectionAnsweredCount = currentSectionQuestionIds.filter((id) => answers[id]).length;
  const canAdvanceToNextSection = currentSectionAnsweredCount === currentSectionQuestionIds.length;

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (submitModalOpen || scorecardData) return;
      if (e.key === "ArrowRight") goToNext();
      else if (e.key === "ArrowLeft") { if (currentIndex > 0) setCurrentIndex((i) => i - 1); }
      else if (["1", "2", "3", "4"].includes(e.key)) {
        const optIdx = parseInt(e.key, 10) - 1;
        if (currentQ?.options[optIdx]) handleSelectOption(currentQ.options[optIdx].id);
      } else if (["a", "b", "c", "d", "A", "B", "C", "D"].includes(e.key)) {
        const found = currentQ?.options.find((o) => o.id === e.key.toUpperCase());
        if (found) handleSelectOption(found.id);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentIndex, allQuestions, currentQ, submitModalOpen, scorecardData, isCurrentSectionLocked, canAdvanceToNextSection, lockedSectionIds]);

  const handleSelectOption = (optionId: string) => {
    if (!currentQ || isCurrentSectionLocked) return;
    const qid = currentQ.id;
    const prev = answers[qid];
    setAnswers((a) => ({ ...a, [qid]: optionId }));
    const st = itemStatsRef.current[qid] || { timeSpentMs: 0, answerChanges: 0 };
    if (!st.firstAnsweredMs) st.firstAnsweredMs = Math.max(0, test.durationMin * 60 * 1000 - timeLeftSec * 1000);
    if (prev && prev !== optionId) st.answerChanges += 1;
    itemStatsRef.current[qid] = st;
  };

  const handleToggleFlag = () => {
    if (!currentQ || isCurrentSectionLocked) return;
    const nextFlagged = flaggedIds.includes(currentQ.id)
      ? flaggedIds.filter((id) => id !== currentQ.id)
      : [...flaggedIds, currentQ.id];
    setFlaggedIds(nextFlagged);
    syncNow({ flaggedIds: nextFlagged });
  };

  const goToNext = () => {
    if (currentIndex >= allQuestions.length - 1) {
      setSubmitModalOpen(true);
      return;
    }
    const next = allQuestions[currentIndex + 1];
    if (next.sectionId !== currentQ.sectionId) {
      if (!canAdvanceToNextSection) {
        setNotice(t("এই পার্টের সব প্রশ্নের উত্তর দিন, তারপর Next Part এ যান।", "Answer all questions in this part before moving to the next part."));
        return;
      }
      if (!lockedSectionIds.includes(currentQ.sectionId)) {
        setPendingNextIndex(currentIndex + 1);
        setConfirmNextPartOpen(true);
        return;
      }
    }
    setCurrentIndex((i) => i + 1);
  };

  const confirmNextPart = () => {
    if (pendingNextIndex == null) return;
    setLockedSectionIds((prev) => (prev.includes(currentQ.sectionId) ? prev : [...prev, currentQ.sectionId]));
    setCurrentIndex(pendingNextIndex);
    setPendingNextIndex(null);
    setConfirmNextPartOpen(false);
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
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const qid = currentQ?.id;
      if (qid && itemStatsRef.current[qid]?.enteredAt) { const st = itemStatsRef.current[qid]; st.timeSpentMs += Date.now() - (st.enteredAt || Date.now()); st.enteredAt = undefined; }
      const res = await fetch("/api/cbt/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId: candidate.attemptId,
          answers,
          flaggedIds,
          timeSpentSec: Math.max(1, test.durationMin * 60 - timeLeftSec),
          audit,
          itemStats: Object.fromEntries(Object.entries(itemStatsRef.current).map(([k,v]) => [k,{timeSpentMs:v.timeSpentMs,firstAnsweredMs:v.firstAnsweredMs,answerChanges:v.answerChanges}])),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to submit test");
      }
      try { localStorage.removeItem(`cbt_exam_${candidate.attemptId}`); } catch {}
      setScorecardData(data);
      setSubmitModalOpen(false);
    } catch (err: unknown) {
      const error = err as Error;
      setNotice(t(`সাবমিট করতে সমস্যা হয়েছে: ${error.message}`, `Submit failed: ${error.message}`));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Timer formatting in Prometric HH:MM:SS format (supports negative overtime, e.g. -00:05:30)
  const formatTimeHms = (totalSec: number) => {
    const abs = Math.abs(totalSec);
    const hrs = Math.floor(abs / 3600);
    const mins = Math.floor((abs % 3600) / 60);
    const secs = abs % 60;
    const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
    return `${totalSec < 0 ? "-" : ""}${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  };

  const currentSectionQuestions = React.useMemo(
    () =>
      allQuestions
        .map((q, idx) => ({ ...q, globalIdx: idx }))
        .filter((q) => q.sectionId === currentSection?.id),
    [allQuestions, currentSection?.id]
  );
  const currentIndexInSection = Math.max(
    0,
    currentSectionQuestions.findIndex((q) => q.globalIdx === currentIndex)
  );

  const answeredCount = Object.keys(answers).length;
  const flaggedCount = flaggedIds.length;
  const unansweredCount = allQuestions.length - answeredCount;
  const isOvertime = timeLeftSec < 0; // counting up in negative time
  const isTimeCritical = !isOvertime && timeLeftSec <= 300; // < 5 minutes

  // Exam prompt always stays in Japanese; optional Bengali translation can be toggled underneath.
  const bnPrompt = currentQ?.promptBn?.trim() ? currentQ.promptBn.trim() : null;
  const hasTranslation = Boolean(bnPrompt && bnPrompt !== currentQ?.prompt?.trim());
  const isCurrentFlagged = Boolean(currentQ?.id && flaggedIds.includes(currentQ.id));

  const promptTextSizeClass =
    fontSize === "lg"
      ? "text-xl sm:text-2xl"
      : fontSize === "sm"
      ? "text-base sm:text-lg"
      : "text-lg sm:text-xl";
  const optionTextSizeClass =
    fontSize === "lg" ? "text-lg" : fontSize === "sm" ? "text-sm" : "text-base";

  const instructionText =
    currentSection?.instructions?.trim() ||
    t(
      "প্রশ্নটি মনোযোগ দিয়ে পড়ুন এবং সঠিক উত্তরটি নির্বাচন করুন।",
      "Read the question carefully and choose the correct answer."
    );

  // If already evaluated, render Scorecard view!
  if (scorecardData) {
    return (
      <CbtScorecard
        testTitleBn={scorecardData.testTitleBn}
        testTitleEn={scorecardData.testTitleEn}
        candidateName={scorecardData.candidateName}
        candidatePhone={scorecardData.candidatePhone}
        candidateEmail={scorecardData.candidateEmail}
        submittedAt={scorecardData.submittedAt}
        timeSpentSec={scorecardData.timeSpentSec}
        durationMin={scorecardData.durationMin ?? test.durationMin}
        overtimeSec={scorecardData.overtimeSec}
        evaluation={scorecardData.evaluation}
        questions={allQuestions.map((q) => ({ id: q.id, prompt: q.prompt, promptBn: q.promptBn, options: q.options, passage: q.passage, audioUrl: q.audioUrl, imageUrl: q.imageUrl }))}
        onRetake={() => window.location.reload()}
      />
    );
  }

  return (
    <div
      className={`flex flex-col h-[100dvh] overflow-hidden select-none ${
        highContrast ? "bg-[#0d1117] text-slate-100" : "bg-white text-slate-900"
      }`}
    >
      {/* 1. Prometric Tier-1 Black Top Bar */}
      <header className="shrink-0 z-20">
        <div className="min-h-12 bg-[#111111] text-white px-3 sm:px-4 py-1.5 flex items-center justify-between gap-2 border-b border-black">
          {/* Left: Academy Logo + Question & Section */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full overflow-hidden ring-1 ring-white/25 bg-white shrink-0">
              <Image
                src="/images/hasib-khan-logo.png"
                alt="Hasib Khan Academy"
                width={32}
                height={32}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0 leading-tight">
              <div className="text-xs sm:text-[13px] font-bold text-white truncate">
                {t("প্রশ্ন", "Question")}: {currentIndexInSection + 1}
                <span className="text-white/60 font-normal ml-1.5 text-[11px]">
                  ({currentIndex + 1}/{allQuestions.length})
                </span>
              </div>
              <div className="text-[11px] text-white/85 truncate max-w-[140px] sm:max-w-[300px] md:max-w-[420px]">
                {t("সেকশন", "Section")}: {currentSection?.title}
              </div>
            </div>
          </div>

          {/* Center: Clock + Section Time Remaining (HH:MM:SS) */}
          <div
            className={`flex items-center gap-2 px-2.5 py-1 rounded-[2px] shrink-0 ${
              isOvertime
                ? "bg-rose-600 text-white animate-pulse"
                : isTimeCritical
                ? "bg-rose-950/90 text-rose-200 border border-rose-500 animate-pulse"
                : timeLeftSec <= 600
                ? "text-amber-300"
                : "text-white"
            }`}
          >
            <Clock className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            <div className="leading-tight">
              <div className="text-[10px] text-white/80 hidden sm:block">
                {t("অবশিষ্ট সময়", "Section Time Remaining")}
              </div>
              <div className="font-mono text-xs sm:text-sm font-bold tracking-wider">
                {formatTimeHms(timeLeftSec)}
              </div>
            </div>
          </div>

          {/* Right: Warm Gold "Finish Test" Button (available anytime) */}
          <button
            type="button"
            onClick={() => setSubmitModalOpen(true)}
            className="shrink-0 px-3 sm:px-4 py-1.5 rounded-[3px] bg-[#f3d299] hover:bg-[#eac077] text-[#1c160b] border border-[#d6ae65] text-xs font-bold shadow-xs transition-colors"
          >
            {t("পরীক্ষা শেষ", "Finish Test")}
          </button>
        </div>

        {/* 2. Prometric Tier-2 Olive-Green Sub-Bar */}
        <div className="min-h-8 bg-[#6d912a] text-white px-3 sm:px-4 py-1 flex flex-wrap items-center justify-between gap-2 text-xs border-b border-[#587621]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-bold hidden sm:inline shrink-0">Hasib Khan Academy</span>
            <span className="hidden sm:inline opacity-60">|</span>
            <span className="truncate max-w-[180px] sm:max-w-[340px] md:max-w-none">
              <span className="font-semibold opacity-90">{t("টেস্ট", "Test")}:</span>{" "}
              {lang === "bn" ? test.titleBn : test.titleEn || test.titleBn}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span className="hidden lg:inline text-[11px] opacity-95 mr-1">
              <span className="font-semibold">{t("পরীক্ষার্থী", "Candidate")}:</span>{" "}
              {candidate.name}
            </span>
            <button
              type="button"
              onClick={() => setLang((l) => (l === "bn" ? "en" : "bn"))}
              className="px-2 py-0.5 rounded-[2px] border border-white/35 bg-black/20 hover:bg-black/30 text-[11px] font-bold text-white"
            >
              {lang === "bn" ? "EN" : "বাং"}
            </button>
            <button
              type="button"
              onClick={() => setShowFurigana((v) => !v)}
              className="px-2 py-0.5 rounded-[2px] border border-white/35 bg-black/20 hover:bg-black/30 text-[10px] sm:text-[11px] font-bold text-white"
            >
              <span className="sm:hidden">{showFurigana ? "かな/Romaji ON" : "かな/Romaji OFF"}</span>
              <span className="hidden sm:inline">{showFurigana ? "ふりがな / Romaji ON" : "ふりがな / Romaji OFF"}</span>
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
              className="p-1 rounded-[2px] border border-white/35 bg-black/20 hover:bg-black/30 text-white hidden md:inline-flex"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Mobile Section Bar (< md) */}
        <div
          className={`md:hidden h-9 px-2 flex items-center gap-1.5 overflow-x-auto text-[11px] border-b no-scrollbar ${
            highContrast
              ? "bg-[#161b22] border-slate-700"
              : "bg-[#f3f4f6] border-slate-300"
          }`}
        >
          {test.sections.map((sec, sIdx) => {
            const isCurrentSec = currentQ?.sectionId === sec.id;
            const isLocked = lockedSectionIds.includes(sec.id);
            const firstQuestionIdx = allQuestions.findIndex((q) => q.sectionId === sec.id);
            const canJump = isCurrentSec || !isLocked || sIdx <= currentSectionIndex;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => {
                  if (canJump && firstQuestionIdx >= 0) setCurrentIndex(firstQuestionIdx);
                }}
                disabled={!canJump}
                className={`px-2.5 py-1 rounded-[2px] font-bold shrink-0 flex items-center gap-1 ${
                  isCurrentSec
                    ? "bg-[#6d912a] text-white"
                    : canJump
                    ? highContrast
                      ? "text-slate-200 hover:bg-slate-800"
                      : "text-slate-700 hover:bg-slate-200"
                    : "text-slate-400 cursor-not-allowed"
                }`}
              >
                <span title={sec.title}>
                  {sIdx + 1}. {sec.title.split("(")[0]}
                </span>
                <span className="text-[10px] opacity-75">({sec.questions.length})</span>
                {isLocked && <Lock className="w-3 h-3" />}
              </button>
            );
          })}
        </div>
      </header>

      {/* 3. Main Workspace: Dual Prometric Left Rail + White Question Canvas */}
      <main className="flex-1 overflow-hidden flex">
        {/* Outer-Left Rail: Vertical Section Progress Tabs (md+) */}
        <aside
          className={`hidden md:flex flex-col items-center w-[58px] shrink-0 border-r py-2.5 px-1 gap-3 overflow-y-auto ${
            highContrast
              ? "bg-[#161b22] border-slate-700"
              : "bg-[#f3f4f6] border-slate-300"
          }`}
        >
          {test.sections.map((sec, sIdx) => {
            const secQuestions = allQuestions.filter((q) => q.sectionId === sec.id);
            const secAnswered = secQuestions.filter((q) => answers[q.id]).length;
            const pct = secQuestions.length > 0 ? Math.round((secAnswered / secQuestions.length) * 100) : 0;
            const isCurrentSec = currentQ?.sectionId === sec.id;
            const isLocked = lockedSectionIds.includes(sec.id);
            const firstQuestionIdx = allQuestions.findIndex((q) => q.sectionId === sec.id);
            const canJump = isCurrentSec || !isLocked || sIdx <= currentSectionIndex;
            const shortLabel = sec.title.split("(")[0].trim().slice(0, 5);

            return (
              <button
                key={sec.id}
                type="button"
                disabled={!canJump}
                onClick={() => {
                  if (canJump && firstQuestionIdx >= 0) setCurrentIndex(firstQuestionIdx);
                }}
                title={`${sIdx + 1}. ${sec.title} (${secAnswered}/${secQuestions.length})${isLocked ? " — Locked" : ""}`}
                className={`w-full flex flex-col items-center gap-1.5 py-1 rounded-[2px] transition-colors ${
                  isCurrentSec
                    ? highContrast
                      ? "bg-slate-800 text-white"
                      : "bg-white text-slate-900 shadow-2xs ring-1 ring-slate-300"
                    : canJump
                    ? highContrast
                      ? "text-slate-400 hover:text-white"
                      : "text-slate-600 hover:bg-slate-200/70"
                    : "text-slate-400 opacity-55 cursor-not-allowed"
                }`}
              >
                <span className="text-[10px] font-bold leading-none truncate max-w-[48px]">
                  {shortLabel}
                  {sec.title.split("(")[0].trim().length > 5 ? "…" : ""}
                </span>
                <div className="w-2.5 h-14 rounded-full bg-slate-300 overflow-hidden relative flex flex-col justify-end">
                  <div
                    className={`w-full transition-all duration-200 ${
                      isCurrentSec || isLocked ? "bg-[#6d912a]" : "bg-[#8eb04a]"
                    }`}
                    style={{ height: `${Math.max(isCurrentSec ? 15 : 0, pct)}%` }}
                  />
                </div>
                <span className="text-[9px] font-mono opacity-80 flex items-center gap-0.5">
                  {secAnswered}/{secQuestions.length}
                  {isLocked && <Lock className="w-2.5 h-2.5" />}
                </span>
              </button>
            );
          })}
        </aside>

        {/* Inner-Left Rail: Active Section Question Number Ribbon (md+) */}
        <aside
          className={`hidden md:flex flex-col items-center w-[54px] shrink-0 border-r py-2.5 px-1.5 gap-1.5 overflow-y-auto ${
            highContrast
              ? "bg-[#0d1117] border-slate-700"
              : "bg-white border-slate-300"
          }`}
        >
          {currentSectionQuestions.map((q, localIdx) => {
            const isAns = Boolean(answers[q.id]);
            const isFlag = flaggedIds.includes(q.id);
            const isCurr = q.globalIdx === currentIndex;
            const secLocked = lockedSectionIds.includes(q.sectionId);
            const canJump = !secLocked || q.sectionId === currentQ.sectionId;

            return (
              <button
                key={q.id}
                type="button"
                disabled={!canJump}
                onClick={() => setCurrentIndex(q.globalIdx)}
                title={`${t("প্রশ্ন", "Question")} ${localIdx + 1} (#${q.globalIdx + 1})`}
                style={
                  isCurr
                    ? { clipPath: "polygon(0 0, 82% 0, 100% 50%, 82% 100%, 0 100%)" }
                    : undefined
                }
                className={`relative w-10 h-7 text-xs font-bold flex items-center justify-center transition-colors shrink-0 ${
                  isCurr
                    ? "bg-[#6d912a] text-white pr-1.5"
                    : isAns
                    ? highContrast
                      ? "bg-slate-700 text-white border border-slate-500 rounded-[2px]"
                      : "bg-[#cfd6dc] text-slate-900 border border-slate-400 rounded-[2px] hover:bg-slate-300"
                    : highContrast
                    ? "bg-[#161b22] text-slate-200 border border-slate-600 rounded-[2px] hover:bg-slate-800"
                    : "bg-white text-slate-800 border border-slate-400 rounded-[2px] hover:bg-slate-100"
                } disabled:opacity-40`}
              >
                <span>{localIdx + 1}</span>
                {isFlag && (
                  <span
                    className={`absolute top-0.5 right-0.5 w-2 h-2 rounded-full ${
                      isCurr ? "bg-amber-300 ring-1 ring-black/40" : "bg-amber-500"
                    }`}
                  />
                )}
              </button>
            );
          })}
        </aside>

        {/* Central Exam Content Canvas */}
        <div className="relative flex-1 overflow-hidden flex flex-col">
          {/* Subtle Rotated Tiled Academy Logo Watermark */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 z-0 overflow-hidden flex items-center justify-center"
          >
            <div
              className={`grid grid-cols-4 sm:grid-cols-7 gap-16 sm:gap-24 shrink-0 -rotate-12 scale-125 grayscale transition-opacity ${
                highContrast ? "opacity-[0.045] brightness-150" : "opacity-[0.035]"
              }`}
            >
              {Array.from({ length: 49 }).map((_, idx) => (
                <Image
                  key={idx}
                  src="/images/hasib-khan-logo.png"
                  alt=""
                  width={144}
                  height={144}
                  className="w-28 h-28 sm:w-36 sm:h-36 object-contain"
                />
              ))}
            </div>
          </div>

          <div className="relative z-10 flex-1 overflow-y-auto px-4 sm:px-8 py-4 sm:py-6">
            <div className="max-w-5xl mx-auto space-y-4">
            {/* Overtime / Locked Notices */}
            {timeLeftSec <= 0 && (
              <div className="rounded-[2px] border border-rose-400 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-800 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  {t(
                    "নির্ধারিত সময় শেষ! পরীক্ষা বন্ধ হয়নি — অতিরিক্ত সময় নেগেটিভ টাইমিং হিসেবে গণনা চলছে।",
                    "Time is up! The exam is still open — extra time is being tracked as negative timing."
                  )}
                </span>
              </div>
            )}
            {isCurrentSectionLocked && (
              <div className="rounded-[2px] border border-amber-400 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900">
                {t("এই পার্টটি লক করা হয়েছে। উত্তর পরিবর্তন করা যাবে না।", "This part is locked. Answers cannot be changed.")}
              </div>
            )}

            {/* Prometric Soft-Blue Instruction Banner */}
            <div
              className={`px-4 py-2.5 rounded-[2px] border text-sm font-medium ${
                highContrast
                  ? "bg-[#162838] border-sky-700 text-sky-100"
                  : "bg-[#e8f4fc] border-[#cbe4f7] text-slate-900"
              }`}
            >
              {instructionText}
            </div>

            {/* Prometric "Your Language" Pop-out Toggle Button */}
            {hasTranslation && (
              <div className="space-y-2">
                <button
                  type="button"
                  aria-pressed={showAltPrompt}
                  onClick={() => setShowAltPrompt((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] border text-xs font-medium transition-colors ${
                    showAltPrompt
                      ? highContrast
                        ? "bg-sky-900/60 border-sky-500 text-sky-100"
                        : "bg-[#e8f4fc] border-[#3b82f6] text-slate-900"
                      : highContrast
                      ? "bg-[#161b22] border-slate-600 text-slate-200 hover:bg-slate-800"
                      : "bg-white border-slate-400 text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 text-slate-500" />
                  <span>
                    {showAltPrompt
                      ? t("Your Language (বাংলা লুকান)", "Hide Your Language (BN)")
                      : t("Your Language (বাংলা)", "Your Language (BN)")}
                  </span>
                  <ExternalLink className="w-3 h-3 opacity-70" />
                </button>

                {showAltPrompt && (
                  <div
                    className={`px-4 py-2.5 rounded-[2px] border text-sm leading-relaxed ${
                      highContrast
                        ? "bg-[#161b22] border-slate-600 text-slate-200"
                        : "bg-[#f8fafc] border-slate-300 text-slate-700"
                    }`}
                  >
                    <RubyText html={bnPrompt!} showFurigana={showFurigana} />
                  </div>
                )}
              </div>
            )}

            {/* Question Body: Split-Pane when Passage exists, Clean Vertical Prometric Flow otherwise */}
            {currentQ?.passage ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-0 lg:divide-x lg:divide-slate-300 items-start pt-1">
                {/* Left Pane: Reading Passage / Notice + Optional Audio / Image */}
                <div className="lg:pr-6 space-y-4">
                  {currentQ.audioUrl && (
                    <CbtAudioPlayer
                      src={currentQ.audioUrl}
                      maxPlays={currentQ.playLimit || 2}
                      questionId={currentQ.id}
                    />
                  )}
                  <div
                    className={`p-4 rounded-[2px] border ${
                      highContrast
                        ? "bg-[#161b22] border-slate-600 text-slate-100"
                        : "bg-white border-slate-400 text-slate-900"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#6d912a] mb-2.5 pb-1.5 border-b border-slate-200">
                      <BookOpen className="w-4 h-4" />
                      <span>{t("পাঠ্য / নোটিশ", "Reading Passage / Notice")}</span>
                    </div>
                    <div className={`${optionTextSizeClass} leading-relaxed whitespace-pre-line`}>
                      <RubyText html={currentQ.passage || ""} showFurigana={showFurigana} />
                    </div>
                  </div>
                  {currentQ.imageUrl && (
                    <div className="border border-slate-300 rounded-[2px] p-2 bg-white">
                      <button
                        type="button"
                        onClick={() => setZoomImage(currentQ.imageUrl!)}
                        className="block w-full cursor-zoom-in"
                        aria-label="Zoom image"
                      >
                        <img
                          src={currentQ.imageUrl}
                          alt="Question Illustration"
                          className="w-full max-h-72 object-contain mx-auto"
                        />
                      </button>
                    </div>
                  )}
                </div>

                {/* Right Pane: Prompt + Rectangular Options */}
                <div className="lg:pl-6 space-y-5">
                  <div className={`${promptTextSizeClass} font-medium leading-loose tracking-wide`}>
                    <RubyText html={currentQ?.prompt || ""} showFurigana={showFurigana} />
                  </div>

                  <div className="space-y-2.5">
                    {currentQ?.options.map((opt) => {
                      const isSelected = answers[currentQ.id] === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectOption(opt.id)}
                          disabled={isCurrentSectionLocked}
                          className={`w-full px-4 py-3 rounded-[2px] border text-left transition-colors flex items-center gap-3 ${
                            isSelected
                              ? highContrast
                                ? "bg-sky-900/50 border-sky-400 text-white ring-1 ring-sky-400"
                                : "bg-[#e8f4fc] border-[#2563eb] text-slate-950 ring-1 ring-[#2563eb]"
                              : highContrast
                              ? "bg-[#161b22] border-slate-600 text-slate-100 hover:bg-slate-800"
                              : "bg-white border-slate-500 text-slate-900 hover:bg-[#f4f9fe]"
                          } disabled:cursor-not-allowed`}
                        >
                          <div className="flex-1">
                            {opt.imageUrl && (
                              <img src={opt.imageUrl} alt="" className="max-h-28 mb-1.5" />
                            )}
                            <div className={`${optionTextSizeClass} font-medium leading-relaxed`}>
                              <RubyText html={opt.text} showFurigana={showFurigana} />
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              /* Standard Single-Column Prometric Flow (Vocabulary, Conversation, Listening) */
              <div className="max-w-3xl space-y-5 pt-1">
                {currentQ?.audioUrl && (
                  <CbtAudioPlayer
                    src={currentQ.audioUrl}
                    maxPlays={currentQ.playLimit || 2}
                    questionId={currentQ.id}
                  />
                )}

                {currentQ?.imageUrl && (
                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => setZoomImage(currentQ.imageUrl!)}
                      className="inline-block cursor-zoom-in border border-transparent hover:border-slate-300 rounded-[2px] p-1 bg-white"
                      aria-label="Zoom image"
                    >
                      <img
                        src={currentQ.imageUrl}
                        alt="Question Illustration"
                        className="max-h-64 object-contain"
                      />
                    </button>
                  </div>
                )}

                {currentQ?.prompt && (
                  <div className={`${promptTextSizeClass} font-medium leading-loose tracking-wide`}>
                    <RubyText html={currentQ.prompt} showFurigana={showFurigana} />
                  </div>
                )}

                <div className="space-y-2.5 pt-1">
                  {currentQ?.options.map((opt) => {
                    const isSelected = answers[currentQ.id] === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectOption(opt.id)}
                        disabled={isCurrentSectionLocked}
                        className={`w-full px-4 py-3 rounded-[2px] border text-left transition-colors flex items-center gap-3 ${
                          isSelected
                            ? highContrast
                              ? "bg-sky-900/50 border-sky-400 text-white ring-1 ring-sky-400"
                              : "bg-[#e8f4fc] border-[#2563eb] text-slate-950 ring-1 ring-[#2563eb]"
                            : highContrast
                            ? "bg-[#161b22] border-slate-600 text-slate-100 hover:bg-slate-800"
                            : "bg-white border-slate-500 text-slate-900 hover:bg-[#f4f9fe]"
                        } disabled:cursor-not-allowed`}
                      >
                        <div className="flex-1">
                          {opt.imageUrl && (
                            <img src={opt.imageUrl} alt="" className="max-h-28 mb-1.5" />
                          )}
                          <div className={`${optionTextSizeClass} font-medium leading-relaxed`}>
                            <RubyText html={opt.text} showFurigana={showFurigana} />
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            </div>
          </div>
        </div>
      </main>

      {/* 4. Prometric Black Bottom Footer Bar */}
      <footer className="relative shrink-0 bg-[#111111] text-white h-12 px-3 sm:px-4 flex items-center justify-between gap-2 border-t border-black z-20">
        {/* Left: Settings Gear + Question Overview Grid */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <button
              type="button"
              onClick={() => setSettingsOpen((v) => !v)}
              aria-expanded={settingsOpen}
              title={t("সেটিংস", "Display Settings")}
              className={`p-2 rounded-[2px] transition-colors ${
                settingsOpen ? "bg-[#6d912a] text-white" : "text-white hover:bg-white/15"
              }`}
            >
              <Settings className="w-5 h-5" />
            </button>

            {settingsOpen && (
              <div className="absolute bottom-12 left-0 w-64 rounded-[3px] border border-slate-300 bg-white text-slate-900 shadow-2xl p-3.5 space-y-3 z-50">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <span className="text-xs font-bold">{t("ডিসপ্লে সেটিংস", "Display Settings")}</span>
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(false)}
                    className="text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-600">
                    {t("ফন্ট সাইজ", "Font Size")}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(["sm", "md", "lg"] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setFontSize(sz)}
                        className={`py-1 rounded-[2px] border text-xs font-bold ${
                          fontSize === sz
                            ? "bg-[#6d912a] border-[#597721] text-white"
                            : "bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {sz === "sm" ? "A-" : sz === "md" ? "A" : "A+"}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-600">
                    {t("কালার মোড", "Contrast")}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setHighContrast(false)}
                      className={`py-1 rounded-[2px] border text-xs font-bold ${
                        !highContrast
                          ? "bg-[#6d912a] border-[#597721] text-white"
                          : "bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {t("স্ট্যান্ডার্ড", "Standard")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setHighContrast(true)}
                      className={`py-1 rounded-[2px] border text-xs font-bold ${
                        highContrast
                          ? "bg-[#6d912a] border-[#597721] text-white"
                          : "bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {t("হাই কন্ট্রাস্ট", "High Contrast")}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setGridDrawerOpen(true)}
            title={t("প্রশ্ন তালিকা", "Question Overview")}
            className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-[2px] text-white hover:bg-white/15 transition-colors"
          >
            <LayoutGrid className="w-5 h-5" />
            <span className="text-[11px] font-mono text-white/80 hidden sm:inline">
              {currentIndex + 1}/{allQuestions.length}
            </span>
          </button>
        </div>

        {/* Center Status */}
        <div className="hidden sm:flex items-center gap-3 text-[11px] text-white/75 font-medium">
          <span>
            {t("উত্তরকৃত", "Answered")}:{" "}
            <strong className="text-white">{answeredCount}</strong>/{allQuestions.length}
          </span>
          {flaggedCount > 0 && (
            <span className="text-amber-300">
              {t("ফ্ল্যাগ", "Flagged")}: <strong>{flaggedCount}</strong>
            </span>
          )}
        </div>

        {/* Right: Flag Square + < Back + Next > */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-pressed={isCurrentFlagged}
            onClick={handleToggleFlag}
            disabled={isCurrentSectionLocked}
            title={isCurrentFlagged ? t("ফ্ল্যাগ সরান", "Remove Flag") : t("রিভিউয়ের জন্য ফ্ল্যাগ করুন", "Flag for Review")}
            className={`w-9 h-8 rounded-[2px] flex items-center justify-center transition-colors disabled:opacity-40 ${
              isCurrentFlagged
                ? "bg-amber-400 text-black hover:bg-amber-300"
                : "bg-[#6d912a] text-white hover:bg-[#7da532]"
            }`}
          >
            <Flag className={`w-4 h-4 ${isCurrentFlagged ? "fill-current" : ""}`} />
          </button>

          <button
            type="button"
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            disabled={currentIndex === 0}
            className="inline-flex items-center gap-1 h-8 px-3 rounded-[2px] bg-[#557420] hover:bg-[#658827] disabled:opacity-40 text-white text-xs font-bold transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>{t("পূর্ববর্তী", "Back")}</span>
          </button>

          <button
            type="button"
            onClick={goToNext}
            className="inline-flex items-center gap-1 h-8 px-3.5 rounded-[2px] bg-[#76a02c] hover:bg-[#85b234] text-white text-xs font-bold transition-colors"
          >
            <span>
              {currentIndex === allQuestions.length - 1
                ? t("সমাপ্ত", "Finish")
                : allQuestions[currentIndex + 1]?.sectionId !== currentQ?.sectionId
                ? t("পরের পার্ট", "Next Part")
                : t("পরবর্তী", "Next")}
            </span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </footer>

      {/* 5. Jump Grid (Question Overview) Drawer */}
      {gridDrawerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/45">
          <div className="w-full max-w-md h-full bg-white border-l border-slate-300 p-5 flex flex-col justify-between shadow-2xl space-y-4 text-slate-900">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <LayoutGrid className="w-5 h-5 text-[#6d912a]" />
                  <h3 className="font-bold text-sm">{t("প্রশ্ন তালিকা", "Question Overview")}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setGridDrawerOpen(false)}
                  className="p-1 rounded-[2px] text-slate-500 hover:text-slate-900"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2 text-[11px] text-center font-bold">
                <div className="p-2 rounded-[2px] bg-[#e5ece0] border border-[#b9ccaa] text-[#3d5712]">
                  {t("উত্তরকৃত", "Answered")} ({answeredCount})
                </div>
                <button
                  type="button"
                  onClick={() => setFlaggedOnly((v) => !v)}
                  aria-pressed={flaggedOnly}
                  className={`p-2 rounded-[2px] border transition-colors ${
                    flaggedOnly
                      ? "bg-amber-500 border-amber-600 text-white"
                      : "bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100"
                  }`}
                >
                  {t("ফ্ল্যাগকৃত", "Flagged")} ({flaggedCount})
                </button>
                <div className="p-2 rounded-[2px] bg-slate-100 border border-slate-300 text-slate-600">
                  {t("বাকি", "Left")} ({unansweredCount})
                </div>
              </div>
              <div className="max-h-[60vh] overflow-y-auto pr-1">
                {flaggedOnly && flaggedCount === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-500">
                    {t("কোনো প্রশ্ন ফ্ল্যাগ করা হয়নি।", "No flagged questions.")}
                  </div>
                ) : (
                  <div className="grid grid-cols-6 gap-2">
                    {allQuestions.map((q, idx) => {
                      const isAns = Boolean(answers[q.id]);
                      const isFlag = flaggedIds.includes(q.id);
                      if (flaggedOnly && !isFlag) return null;
                      const isCurr = idx === currentIndex;
                      const secLocked = lockedSectionIds.includes(q.sectionId);
                      const canJump = !secLocked || q.sectionId === currentQ.sectionId;
                      return (
                        <button
                          key={q.id}
                          type="button"
                          disabled={!canJump}
                          onClick={() => {
                            setCurrentIndex(idx);
                            setGridDrawerOpen(false);
                          }}
                          className={`h-10 rounded-[2px] text-xs font-bold relative flex items-center justify-center border ${
                            isCurr
                              ? "bg-[#6d912a] text-white border-[#526f1d] ring-2 ring-[#6d912a] ring-offset-1"
                              : isAns
                              ? "bg-[#cfd6dc] text-slate-900 border-slate-400"
                              : isFlag
                              ? "bg-amber-100 text-amber-900 border-amber-400"
                              : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
                          } disabled:opacity-40 disabled:cursor-not-allowed`}
                        >
                          <span>{idx + 1}</span>
                          {isFlag && (
                            <span
                              className={`absolute top-1 right-1 w-2 h-2 rounded-full ${
                                isCurr ? "bg-amber-300" : "bg-amber-500"
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setGridDrawerOpen(false);
                setSubmitModalOpen(true);
              }}
              className="w-full py-2.5 rounded-[3px] bg-[#f3d299] hover:bg-[#eac077] text-[#1c160b] border border-[#d6ae65] font-bold text-xs"
            >
              {t("টেস্ট শেষ করে জমা দিন", "Submit Test")}
            </button>
          </div>
        </div>
      )}

      {/* 6. Confirm Next Part / Finish Section Modal */}
      {confirmNextPartOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md rounded-[4px] border border-slate-300 bg-white p-6 shadow-2xl text-slate-900 space-y-4">
            <h2 className="text-base font-bold">{t("পরের পার্টে যাবেন?", "Move to next section?")}</h2>
            <p className="text-sm text-slate-600">
              {t(
                "এই পার্ট থেকে বের হলে আর আগের উত্তর বদলানো যাবে না।",
                "After leaving this section, its answers cannot be changed."
              )}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmNextPartOpen(false);
                  setPendingNextIndex(null);
                }}
                className="px-4 py-2 rounded-[2px] border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50"
              >
                {t("থাকুন", "Stay")}
              </button>
              <button
                type="button"
                onClick={confirmNextPart}
                className="px-4 py-2 rounded-[2px] bg-[#6d912a] hover:bg-[#7aa230] text-white font-bold text-xs"
              >
                {t("পরের পার্টে যান", "Next Section")}
              </button>
            </div>
          </div>
        </div>
      )}

      {notice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md rounded-[4px] border border-amber-400 bg-white p-6 shadow-2xl text-slate-900 space-y-4">
            <div className="flex items-center gap-2 text-amber-700 font-bold text-sm">
              <AlertTriangle className="w-5 h-5" />
              <span>{t("নিয়ম", "Rule")}</span>
            </div>
            <p className="text-sm text-slate-700">{notice}</p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="px-4 py-2 rounded-[2px] bg-[#6d912a] hover:bg-[#7aa230] text-white font-bold text-xs"
              >
                {t("ঠিক আছে", "OK")}
              </button>
            </div>
          </div>
        </div>
      )}

      {submitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-lg rounded-[4px] border border-slate-300 bg-white p-6 shadow-2xl text-slate-900 space-y-5">
            <div className="text-center space-y-2">
              <div className="w-11 h-11 rounded-[3px] bg-[#e5ece0] text-[#557420] border border-[#b9ccaa] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold">{t("টেস্টটি জমা দেবেন?", "Submit your test?")}</h2>
              <p className="text-xs text-slate-500">
                {t("একবার জমা দিলে আর উত্তর বদলানো যাবে না।", "After submission, answers cannot be changed.")}
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3 p-3.5 rounded-[2px] bg-slate-50 border border-slate-200 text-center text-xs">
              <div>
                <span className="text-[10px] text-slate-500 block font-bold">
                  {t("উত্তর দিয়েছেন", "Answered")}
                </span>
                <span className="font-black text-[#557420] text-base">{answeredCount}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block font-bold">
                  {t("ফ্ল্যাগ করেছেন", "Flagged")}
                </span>
                <span className="font-black text-amber-600 text-base">{flaggedCount}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block font-bold">
                  {t("বাকি আছে", "Remaining")}
                </span>
                <span className="font-black text-rose-600 text-base">{unansweredCount}</span>
              </div>
            </div>
            {unansweredCount > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 p-2.5 rounded-[2px] bg-amber-50 border border-amber-300 text-amber-800 text-xs">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    {t(
                      `এখনো ${unansweredCount}টি প্রশ্নের উত্তর বাকি আছে।`,
                      `${unansweredCount} questions are still unanswered.`
                    )}
                  </span>
                </div>
                <div className="max-h-28 overflow-y-auto flex flex-wrap gap-1.5 p-2 rounded-[2px] border border-slate-200 bg-slate-50">
                  {allQuestions.map((q, i) =>
                    !answers[q.id] ? (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => {
                          setCurrentIndex(i);
                          setSubmitModalOpen(false);
                          setGridDrawerOpen(false);
                        }}
                        className="px-2 py-1 rounded-[2px] text-[11px] font-bold bg-white border border-rose-300 text-rose-700 hover:bg-rose-50"
                      >
                        {i + 1}
                      </button>
                    ) : null
                  )}
                </div>
              </div>
            )}
            {flaggedCount > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-800">
                  <Flag className="w-3.5 h-3.5 fill-current" />
                  <span>
                    {t(`ফ্ল্যাগ করা প্রশ্ন (${flaggedCount})`, `Flagged questions (${flaggedCount})`)}
                  </span>
                </div>
                <div className="max-h-24 overflow-y-auto flex flex-wrap gap-1.5 p-2 rounded-[2px] border border-amber-300 bg-amber-50/50">
                  {allQuestions.map((q, i) =>
                    flaggedIds.includes(q.id) ? (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => {
                          setCurrentIndex(i);
                          setSubmitModalOpen(false);
                          setGridDrawerOpen(false);
                        }}
                        className="px-2 py-1 rounded-[2px] text-[11px] font-bold bg-white border border-amber-400 text-amber-900 hover:bg-amber-100"
                      >
                        {i + 1}
                      </button>
                    ) : null
                  )}
                </div>
              </div>
            )}
            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setSubmitModalOpen(false)}
                className="px-4 py-2 rounded-[2px] border border-slate-300 text-slate-700 hover:bg-slate-50 font-bold text-xs"
              >
                {t("টেস্টে ফিরে যান", "Back to test")}
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleFinalSubmit}
                className="px-5 py-2 rounded-[2px] bg-[#6d912a] hover:bg-[#7aa230] text-white font-bold text-xs disabled:opacity-50"
              >
                {isSubmitting ? t("রেজাল্ট তৈরি হচ্ছে...", "Submitting...") : t("হ্যাঁ, জমা দিন", "Yes, submit")}
              </button>
            </div>
          </div>
        </div>
      )}

      {zoomImage && (
        <div
          className="fixed inset-0 z-[60] bg-black/80 p-4 flex items-center justify-center"
          onClick={() => setZoomImage(null)}
        >
          <button
            type="button"
            className="absolute top-4 right-4 p-2 rounded-[2px] bg-white/10 text-white hover:bg-white/20"
            onClick={() => setZoomImage(null)}
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={zoomImage}
            alt="Zoomed question"
            className="max-w-full max-h-full object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
