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

  // Timer formatting (supports negative overtime, e.g. -05:30)
  const formatTime = (totalSec: number) => {
    const abs = Math.abs(totalSec);
    const mins = Math.floor(abs / 60);
    const secs = abs % 60;
    return `${totalSec < 0 ? "-" : ""}${mins < 10 ? "0" : ""}${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  const answeredCount = Object.keys(answers).length;
  const flaggedCount = flaggedIds.length;
  const unansweredCount = allQuestions.length - answeredCount;
  const isOvertime = timeLeftSec < 0; // counting up in negative time
  const isTimeCritical = !isOvertime && timeLeftSec <= 300; // < 5 minutes

  // Exam prompt always stays in Japanese; optional Bengali translation can be toggled underneath.
  const bnPrompt = currentQ?.promptBn?.trim() ? currentQ.promptBn.trim() : null;
  const hasTranslation = Boolean(bnPrompt && bnPrompt !== currentQ?.prompt?.trim());
  const isCurrentFlagged = Boolean(currentQ?.id && flaggedIds.includes(currentQ.id));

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
    <div className="flex flex-col h-[100dvh] overflow-hidden bg-[#f4f7fb] text-slate-900 select-none">
      <header className="min-h-14 sm:h-16 shrink-0 bg-white border-b border-slate-200 px-3 sm:px-6 py-2 flex items-center justify-between gap-2 shadow-sm z-20">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full overflow-hidden ring-2 ring-emerald-500/20 bg-white shrink-0">
            <Image src="/images/hasib-khan-logo.png" alt="Hasib Khan Academy" width={40} height={40} className="w-full h-full object-cover" />
          </div>
          <div className="min-w-0 hidden xs:block sm:block">
            <div className="text-xs sm:text-sm font-black text-slate-900 leading-tight truncate">Hasib Khan Academy</div>
            <div className="text-[10px] sm:text-[11px] text-slate-500 truncate max-w-[120px] sm:max-w-none">{lang === "bn" ? test.titleBn : test.titleEn || test.titleBn}</div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <div className={`flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-xl border font-mono text-xs sm:text-sm font-extrabold ${isOvertime ? "bg-rose-600 text-white border-rose-700 animate-pulse" : isTimeCritical ? "bg-rose-50 text-rose-600 border-rose-300 animate-pulse" : timeLeftSec <= 600 ? "bg-amber-50 text-amber-700 border-amber-300" : "bg-emerald-50 text-emerald-700 border-emerald-200"}`}>
            <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>{formatTime(timeLeftSec)}</span>
          </div>
          <button onClick={() => setLang((l) => (l === "bn" ? "en" : "bn"))} className="px-2 sm:px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[11px] sm:text-xs font-bold text-slate-700">
            {lang === "bn" ? "EN" : "বাং"}
          </button>
          <button onClick={() => setShowFurigana((v) => !v)} className="px-2 sm:px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[10px] sm:text-xs font-bold text-slate-700 inline-flex">
            <span className="sm:hidden">{showFurigana ? "かな ON" : "かな OFF"}</span>
            <span className="hidden sm:inline">{showFurigana ? "ふりがな ON" : "ふりがな OFF"}</span>
          </button>
          <button onClick={() => setGridDrawerOpen(true)} className="flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[11px] sm:text-xs font-bold text-slate-700">
            <LayoutGrid className="w-4 h-4 text-emerald-600" />
            <span className="hidden md:inline">{t("প্রশ্ন তালিকা", "Questions")}</span>
            <span className="text-[10px] px-1.5 rounded-full bg-slate-100 text-slate-500 font-mono">{currentIndex + 1}/{allQuestions.length}</span>
          </button>
          <button onClick={toggleFullscreen} className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hidden md:flex">
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button onClick={() => setSubmitModalOpen(true)} className="px-2.5 sm:px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] sm:text-xs font-bold flex items-center gap-1.5 shadow-sm">
            <Send className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t("সমাপ্ত", "Finish")}</span>
          </button>
        </div>
      </header>

      <div className="h-11 shrink-0 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center gap-2 overflow-x-auto text-xs no-scrollbar">
        {test.sections.map((sec, sIdx) => {
          const isCurrentSec = currentQ?.sectionId === sec.id;
          const isLocked = lockedSectionIds.includes(sec.id);
          const firstQuestionIdx = allQuestions.findIndex((q) => q.sectionId === sec.id);
          const canJump = isCurrentSec || !isLocked || sIdx <= currentSectionIndex;
          return (
            <button
              key={sec.id}
              onClick={() => { if (canJump && firstQuestionIdx >= 0) setCurrentIndex(firstQuestionIdx); }}
              disabled={!canJump}
              className={`px-3 py-1.5 rounded-lg font-bold shrink-0 flex items-center gap-1.5 ${isCurrentSec ? "bg-emerald-600 text-white" : canJump ? "text-slate-600 hover:bg-slate-100" : "text-slate-400 cursor-not-allowed bg-slate-50"}`}
            >
              <span title={sec.title}>{sIdx + 1}. {sec.title.split("(")[0]}</span>
              <span className="text-[10px] opacity-75">({sec.questions.length})</span>
              {isLocked && <span className="text-[10px]">🔒</span>}
            </button>
          );
        })}
      </div>

      <main className="flex-1 overflow-hidden relative">
        <div className="absolute inset-0 overflow-hidden pointer-events-none"><div className="absolute inset-0 opacity-[0.035]" style={{ backgroundImage: "url('/images/hasib-khan-logo.png')", backgroundRepeat: "repeat", backgroundSize: "280px 280px", backgroundPosition: "center", transform: "rotate(-12deg) scale(1.15)" }} /></div>
        <div className="relative h-full grid grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)]">
          <aside className="hidden lg:flex flex-col border-r border-slate-200 bg-white/95 backdrop-blur-sm overflow-y-auto p-4 space-y-4">
            <div>
              <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{t("প্রশ্ন নেভিগেশন", "Question Navigator")}</div>
              <div className="mt-2 grid grid-cols-3 gap-2 text-[10px] text-center font-bold">
                <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700">{answeredCount}</div>
                <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-700">{flaggedCount}</div>
                <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-500">{unansweredCount}</div>
              </div>
            </div>
            {test.sections.map((sec, sIdx) => {
              const secQuestions = allQuestions.map((q, i) => ({ ...q, idx: i })).filter((q) => q.sectionId === sec.id);
              const secAnswered = secQuestions.filter((q) => answers[q.id]).length;
              const isCurrentSec = currentQ?.sectionId === sec.id;
              const isLocked = lockedSectionIds.includes(sec.id);
              return (
                <div key={sec.id} className={`rounded-xl border p-3 ${isCurrentSec ? "border-emerald-300 bg-emerald-50/40" : "border-slate-200 bg-white"}`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-bold text-slate-800 truncate" title={`${sIdx + 1}. ${sec.title}`}>{sIdx + 1}. {sec.title}</div>
                    <div className="text-[10px] text-slate-500 font-mono">{secAnswered}/{secQuestions.length}{isLocked ? " 🔒" : ""}</div>
                  </div>
                  <div className="mt-2 grid grid-cols-5 gap-1.5">
                    {secQuestions.map((q) => {
                      const isAns = Boolean(answers[q.id]);
                      const isFlag = flaggedIds.includes(q.id);
                      const isCurr = q.idx === currentIndex;
                      const canJump = !isLocked || q.sectionId === currentQ.sectionId;
                      return (
                        <button key={q.id} disabled={!canJump} onClick={() => setCurrentIndex(q.idx)} className={`h-8 rounded-md text-[11px] font-bold relative ${isCurr ? "ring-2 ring-emerald-500" : ""} ${isAns ? "bg-emerald-600 text-white" : isFlag ? "bg-amber-400 text-black" : "bg-slate-100 text-slate-600 hover:bg-slate-200"} disabled:opacity-40`}>
                          {q.idx + 1}
                          {isFlag && <span className={`absolute top-0.5 right-0.5 w-2 h-2 rounded-full ${isAns ? "bg-amber-300 ring-1 ring-white" : "bg-amber-700"}`} />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </aside>

          <div className="overflow-y-auto p-4 sm:p-6 lg:p-8">
        <div className="max-w-5xl mx-auto space-y-6">
          {timeLeftSec <= 0 && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-800 flex items-center gap-2">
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
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800">
              {t("এই পার্টটি লক করা হয়েছে। উত্তর পরিবর্তন করা যাবে না।", "This part is locked. Answers cannot be changed.")}
            </div>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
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
                <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700 mb-3">
                    <BookOpen className="w-4 h-4" />
                    <span>{t("পাঠ্য/নোটিশ", "Reading Passage / Notice")}</span>
                  </div>
                  <div className="text-slate-800 text-sm leading-relaxed"><RubyText html={currentQ.passage || ""} showFurigana={showFurigana} /></div>
                </div>
              )}

              {/* Visual Image / Poster */}
              {currentQ.imageUrl && (
                <div className="p-3 rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
                  <button type="button" onClick={() => setZoomImage(currentQ.imageUrl!)} className="block w-full cursor-zoom-in" aria-label="Zoom image">
                    <img src={currentQ.imageUrl} alt="Question Illustration" className="w-full max-h-72 object-contain rounded-xl mx-auto" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Right Column: Question Prompt & Options Selector */}
            <div className={`space-y-6 ${currentQ?.audioUrl || currentQ?.passage || currentQ?.imageUrl ? "lg:col-span-6" : "lg:col-span-12 max-w-3xl mx-auto w-full"}`}>
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                    {t("প্রশ্ন", "Q")} {currentIndex + 1} / {allQuestions.length}
                  </span>
                  <span className="text-xs text-slate-500 font-semibold">({t("নম্বর", "Marks")}: {currentQ?.marks || 4})</span>
                </div>
                <div className="flex items-center gap-2">
                  {hasTranslation && (
                    <button
                      type="button"
                      aria-pressed={showAltPrompt}
                      onClick={() => setShowAltPrompt((v) => !v)}
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors ${
                        showAltPrompt
                          ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {showAltPrompt ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>
                        {showAltPrompt ? t("বাংলা লুকান", "Hide BN") : t("বাংলা অর্থ", "Show BN")}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    aria-pressed={isCurrentFlagged}
                    onClick={handleToggleFlag}
                    disabled={isCurrentSectionLocked}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-bold transition-colors ${
                      isCurrentFlagged
                        ? "bg-amber-50 text-amber-700 border-amber-300"
                        : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                    } disabled:opacity-50`}
                  >
                    <Flag className={`w-3.5 h-3.5 ${isCurrentFlagged ? "fill-current" : ""}`} />
                    <span>{isCurrentFlagged ? t("চিহ্নিত", "Flagged") : t("ফ্ল্যাগ", "Flag")}</span>
                  </button>
                </div>
              </div>

              <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-2">
                <div className="text-lg sm:text-xl font-medium text-slate-900 leading-loose tracking-wide">
                  <RubyText html={currentQ?.prompt || ""} showFurigana={showFurigana} />
                </div>
                {hasTranslation && showAltPrompt && (
                  <div className="text-sm text-slate-600 pt-2 border-t border-slate-200 leading-relaxed" dangerouslySetInnerHTML={{ __html: bnPrompt! }} />
                )}
              </div>

              <div className="space-y-3">
                {currentQ?.options.map((opt) => {
                  const isSelected = answers[currentQ.id] === opt.id;
                  return (
                    <button key={opt.id} onClick={() => handleSelectOption(opt.id)} disabled={isCurrentSectionLocked}
                      className={`w-full p-4 rounded-2xl border text-left transition-all flex items-start gap-4 ${isSelected ? "bg-sky-50 border-sky-500 text-slate-900" : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300"} disabled:cursor-not-allowed`}>
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${isSelected ? "bg-sky-600 text-white" : "bg-slate-100 text-slate-500"}`}>{opt.id}</div>
                      <div className="space-y-0.5 flex-1 pt-0.5">
                        <div className="text-base font-semibold text-slate-900 leading-relaxed">
                          {opt.imageUrl && <img src={opt.imageUrl} alt="" className="max-h-28 mb-1 rounded" />}
                          <RubyText html={opt.text} showFurigana={showFurigana} />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
          </div>
        </div>
      </main>

      <footer className="shrink-0 bg-white border-t border-slate-200 px-3 sm:px-6 py-2.5 sm:h-16 flex items-center justify-between gap-2 shadow-sm z-20">
        <button onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))} disabled={currentIndex === 0}
          className="inline-flex items-center gap-1 px-3 sm:px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-[11px] sm:text-xs font-bold text-slate-700">
          <ChevronLeft className="w-4 h-4" /><span className="hidden sm:inline">{t("পূর্ববর্তী", "Previous")}</span>
        </button>
        <div className="flex items-center gap-2 sm:gap-4 text-[11px] sm:text-xs text-slate-500 font-semibold text-center">
          <span>{t("উত্তর", "Ans")}: <span className="font-bold text-emerald-600">{answeredCount}</span>/{allQuestions.length}</span>
          {flaggedCount > 0 && <span className="text-amber-600">{t("ফ্ল্যাগ", "Flag")}: {flaggedCount}</span>}
        </div>
        <button onClick={goToNext} className="inline-flex items-center gap-1 px-3 sm:px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] sm:text-xs font-bold shadow-sm">
          <span>{currentIndex === allQuestions.length - 1 ? t("সমাপ্ত", "Finish") : allQuestions[currentIndex + 1]?.sectionId !== currentQ?.sectionId ? t("পরের পার্ট", "Next Part") : t("পরবর্তী", "Next")}</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </footer>

      {/* 5. Jump Grid (Question Palette) Drawer */}
      {gridDrawerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/30 backdrop-blur-xs">
          <div className="w-full max-w-md h-full bg-white border-l border-slate-200 p-6 flex flex-col justify-between shadow-2xl space-y-4 text-slate-900">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <div className="flex items-center gap-2"><LayoutGrid className="w-5 h-5 text-emerald-600" /><h3 className="font-bold text-sm">{t("প্রশ্ন প্যালেট", "Question Palette")}</h3></div>
                <button onClick={() => setGridDrawerOpen(false)} className="p-1 rounded-lg text-slate-400 hover:text-slate-700"><X className="w-5 h-5" /></button>
              </div>
              <div className="grid grid-cols-3 gap-2 text-[10px] text-center font-bold">
                <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700">{t("উত্তরকৃত", "Answered")} ({answeredCount})</div>
                <button
                  type="button"
                  onClick={() => setFlaggedOnly((v) => !v)}
                  aria-pressed={flaggedOnly}
                  className={`p-2 rounded-lg border transition-colors ${
                    flaggedOnly
                      ? "bg-amber-500 border-amber-600 text-white"
                      : "bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100"
                  }`}
                >
                  {t("ফ্ল্যাগকৃত", "Flagged")} ({flaggedCount})
                </button>
                <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-500">{t("বাকি", "Left")} ({unansweredCount})</div>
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
                        <button key={q.id} type="button" disabled={!canJump} onClick={() => { setCurrentIndex(idx); setGridDrawerOpen(false); }}
                          className={`h-11 rounded-xl text-xs font-bold relative flex items-center justify-center ${isCurr ? "ring-2 ring-emerald-500 ring-offset-2" : ""} ${isAns ? "bg-emerald-600 text-white" : isFlag ? "bg-amber-400 text-black" : "bg-slate-100 text-slate-500 hover:bg-slate-200"} disabled:opacity-40 disabled:cursor-not-allowed`}>
                          <span>{idx + 1}</span>
                          {isFlag && <span className={`absolute top-1 right-1 w-2 h-2 rounded-full ${isAns ? "bg-amber-300 ring-1 ring-white" : "bg-amber-700"}`} />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
            <button onClick={() => { setGridDrawerOpen(false); setSubmitModalOpen(true); }} className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-sm">
              {t("টেস্ট শেষ করে জমা দিন", "Submit Test")}
            </button>
          </div>
        </div>
      )}

      {/* 6. Finish & Submit Confirmation Modal */}
      {confirmNextPartOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl text-slate-900 space-y-4">
            <h2 className="text-lg font-black">{t("পরের পার্টে যাবেন?", "Move to next part?")}</h2>
            <p className="text-sm text-slate-500">{t("এই পার্ট থেকে বের হলে আর আগের উত্তর বদলানো যাবে না।", "After leaving this part, its answers cannot be changed.")}</p>
            <div className="flex justify-end gap-2">
              <button onClick={() => { setConfirmNextPartOpen(false); setPendingNextIndex(null); }} className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50">{t("থাকুন", "Stay")}</button>
              <button onClick={confirmNextPart} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs">{t("পরের পার্টে যান", "Next Part")}</button>
            </div>
          </div>
        </div>
      )}

      {notice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl border border-amber-200 bg-white p-6 shadow-2xl text-slate-900 space-y-4">
            <div className="flex items-center gap-2 text-amber-700 font-bold"><AlertTriangle className="w-5 h-5" /><span>{t("নিয়ম", "Rule")}</span></div>
            <p className="text-sm text-slate-600">{notice}</p>
            <div className="flex justify-end"><button onClick={() => setNotice(null)} className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-white font-bold text-xs">{t("ঠিক আছে", "OK")}</button></div>
          </div>
        </div>
      )}
      {submitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xl text-slate-900 space-y-6">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto"><CheckCircle2 className="w-6 h-6" /></div>
              <h2 className="text-lg font-black">{t("টেস্টটি জমা দেবেন?", "Submit your test?")}</h2>
              <p className="text-xs text-slate-500">{t("একবার জমা দিলে আর উত্তর বদলানো যাবে না।", "After submission, answers cannot be changed.")}</p>
            </div>
            <div className="grid grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs">
              <div><span className="text-[10px] text-slate-500 block font-bold">{t("উত্তর দিয়েছেন", "Answered")}</span><span className="font-black text-emerald-600 text-base">{answeredCount}</span></div>
              <div><span className="text-[10px] text-slate-500 block font-bold">{t("ফ্ল্যাগ করেছেন", "Flagged")}</span><span className="font-black text-amber-600 text-base">{flaggedCount}</span></div>
              <div><span className="text-[10px] text-slate-500 block font-bold">{t("বাকি আছে", "Remaining")}</span><span className="font-black text-rose-600 text-base">{unansweredCount}</span></div>
            </div>
            {unansweredCount > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 text-xs"><AlertTriangle className="w-4 h-4 shrink-0" /><span>{t(`এখনো ${unansweredCount}টি প্রশ্নের উত্তর বাকি আছে।`, `${unansweredCount} questions are still unanswered.`)}</span></div>
                <div className="max-h-28 overflow-y-auto flex flex-wrap gap-1.5 p-2 rounded-xl border border-slate-200 bg-slate-50">
                  {allQuestions.map((q, i) => !answers[q.id] ? (
                    <button key={q.id} type="button" onClick={() => { setCurrentIndex(i); setSubmitModalOpen(false); setGridDrawerOpen(false); }} className="px-2 py-1 rounded-md text-[11px] font-bold bg-white border border-rose-200 text-rose-700 hover:bg-rose-50">{i + 1}</button>
                  ) : null)}
                </div>
              </div>
            )}
            {flaggedCount > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
                  <Flag className="w-3.5 h-3.5 fill-current" />
                  <span>{t(`ফ্ল্যাগ করা প্রশ্ন (${flaggedCount})`, `Flagged questions (${flaggedCount})`)}</span>
                </div>
                <div className="max-h-24 overflow-y-auto flex flex-wrap gap-1.5 p-2 rounded-xl border border-amber-200 bg-amber-50/50">
                  {allQuestions.map((q, i) => flaggedIds.includes(q.id) ? (
                    <button key={q.id} type="button" onClick={() => { setCurrentIndex(i); setSubmitModalOpen(false); setGridDrawerOpen(false); }} className="px-2 py-1 rounded-md text-[11px] font-bold bg-white border border-amber-300 text-amber-800 hover:bg-amber-100">{i + 1}</button>
                  ) : null)}
                </div>
              </div>
            )}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button type="button" onClick={() => setSubmitModalOpen(false)} className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold text-xs">{t("টেস্টে ফিরে যান", "Back to test")}</button>
              <button type="button" disabled={isSubmitting} onClick={handleFinalSubmit} className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-sm disabled:opacity-50">{isSubmitting ? t("রেজাল্ট তৈরি হচ্ছে...", "Submitting...") : t("হ্যাঁ, জমা দিন", "Yes, submit")}</button>
            </div>
          </div>
        </div>
      )}
      {zoomImage && (
        <div className="fixed inset-0 z-[60] bg-black/80 p-4 flex items-center justify-center" onClick={() => setZoomImage(null)}>
          <button type="button" className="absolute top-4 right-4 p-2 rounded-lg bg-white/10 text-white hover:bg-white/20" onClick={() => setZoomImage(null)}><X className="w-5 h-5" /></button>
          <img src={zoomImage} alt="Zoomed question" className="max-w-full max-h-full object-contain rounded-lg" onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
}
