"use client";

import * as React from "react";
import Link from "next/link";
import { CbtRunnerClient } from "@/components/cbt/cbt-runner-client";
import { CbtGuestModal } from "@/components/cbt/cbt-guest-modal";
import { CbtLockedView } from "@/components/cbt/cbt-locked-view";
import { AlertCircle, BookOpen, Clock, Languages, Loader2, Play, ShieldCheck } from "lucide-react";
import Image from "next/image";

interface TestLauncherProps {
  testId: string;
  isLoggedIn: boolean;
  user: { name?: string | null; email?: string | null; phone?: string | null } | null;
  isEnrolled: boolean;
  isAdmin: boolean;
}

export function TestLauncherClient({
  testId,
  isLoggedIn,
  user,
  isEnrolled,
  isAdmin,
}: TestLauncherProps) {
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [testData, setTestData] = React.useState<any | null>(null);
  const [candidateData, setCandidateData] = React.useState<any | null>(null);
  const [showGuestModal, setShowGuestModal] = React.useState(false);
  const [started, setStarted] = React.useState(false);
  const [starting, setStarting] = React.useState(false);
  const [isHeld, setIsHeld] = React.useState(false);
  const [lang, setLang] = React.useState<"bn" | "en">("bn");

  React.useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();
    async function loadTest() {
      try {
        const res = await fetch(`/api/cbt/get-test?testId=${testId}`, { signal: controller.signal });
        const data = await res.json();
        if (!isMounted) return;
        if (!res.ok || !data.success) {
          if (data.code === "ACCESS_HELD" || data.code === "ENROLLMENT_REQUIRED" || data.code === "AUTH_REQUIRED") {
            setIsHeld(data.code === "ACCESS_HELD");
            setTestData(data.test);
            return;
          }
          throw new Error(data.error || "Failed to load test");
        }
        setTestData(data.test);
        if (data.attempt) {
          setCandidateData({
            name: data.attempt.candidateName,
            email: data.attempt.candidateEmail,
            phone: data.attempt.candidatePhone,
            attemptId: data.attempt.attemptId,
            startedAt: data.attempt.startedAt,
            expiresAt: data.attempt.expiresAt,
            answers: data.attempt.answers,
            flaggedIds: data.attempt.flaggedIds,
          });
          setStarted(true);
        }
      } catch (err: unknown) {
        if (!isMounted || (err as Error).name === "AbortError") return;
        setError((err as Error).message || "Failed to initialize test");
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    loadTest();
    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [testId]);

  const startAttempt = async () => {
    if (!testData) return;
    setStarting(true);
    setError("");
    try {
      if (isLoggedIn) {
        // Logged-in users always get an owned attempt, so results are tracked
        // in their portal. This also covers free tests (no enrollment needed).
        const startRes = await fetch("/api/cbt/start-enrolled", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ testId }),
        });
        const startData = await startRes.json();
        if (!startRes.ok || !startData.success) throw new Error(startData.error || "Failed to start");
        setCandidateData({
          name: startData.candidateName || user?.name || "Candidate",
          phone: user?.phone || null,
          attemptId: startData.attemptId,
          startedAt: startData.startedAt,
          expiresAt: startData.expiresAt,
          answers: startData.answers,
          flaggedIds: startData.flaggedIds,
        });
        setStarted(true);
      } else if (testData.isFree) {
        setShowGuestModal(true);
      }
    } catch (err: unknown) {
      setError((err as Error).message || "Failed to start test");
    } finally {
      setStarting(false);
    }
  };

  const handleGuestSubmit = async (name: string, email: string, phone: string) => {
    const res = await fetch("/api/cbt/start-guest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ testId, name, email, phone }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || "Failed to start guest attempt");

    // For invited (non-free) tests, the initial get-test response withheld questions.
    // Re-fetch now that the signed hka_cbt_guest cookie has been set.
    if (!testData?.sections?.length) {
      const testRes = await fetch(`/api/cbt/get-test?testId=${testId}`);
      const fullData = await testRes.json();
      if (!testRes.ok || !fullData.success) {
        throw new Error(fullData.error || "Failed to load test questions");
      }
      setTestData(fullData.test);
    }

    setCandidateData({
      name: data.candidateName,
      email: data.candidateEmail,
      phone: data.candidatePhone,
      attemptId: data.attemptId,
      startedAt: data.startedAt,
      expiresAt: data.expiresAt,
    });
    setShowGuestModal(false);
    setStarted(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f4f7fb] flex flex-col items-center justify-center space-y-3 text-slate-700">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
        <span className="text-xs font-bold tracking-wider uppercase text-slate-500">{lang === "bn" ? "টেস্ট প্রস্তুত হচ্ছে..." : "Preparing test..."}</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#f4f7fb] flex flex-col items-center justify-center p-4 text-center">
        <div className="w-full max-w-md p-6 rounded-3xl border border-slate-200 bg-white text-slate-900 space-y-4 shadow-sm">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
          <h2 className="text-lg font-bold">{lang === "bn" ? "টেস্ট লোড করতে সমস্যা হয়েছে" : "Failed to load test"}</h2>
          <p className="text-xs text-slate-500">{error}</p>
          <Link href="/" className="inline-block px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold text-slate-700 hover:bg-slate-200">{lang === "bn" ? "হোমপেজে ফিরুন" : "Go home"}</Link>
        </div>
      </div>
    );
  }

  if (showGuestModal && testData) {
    return (
      <CbtGuestModal
        testTitleBn={testData.titleBn}
        testTitleEn={testData.titleEn}
        durationMin={testData.durationMin}
        totalQuestions={testData.totalQuestions || 46}
        mode={testData.isFree ? "free" : "invite"}
        onSubmit={handleGuestSubmit}
        onCancel={!testData.isFree ? () => setShowGuestModal(false) : undefined}
      />
    );
  }

  if (testData && candidateData && started) {
    return <CbtRunnerClient test={testData} candidate={candidateData} initialLang={lang} />;
  }

  if (testData && !testData.isFree && !isEnrolled && !isAdmin) {
    return (
      <CbtLockedView
        testTitleBn={testData.titleBn}
        testTitleEn={testData.titleEn}
        courseTitle={testData.course?.titleBn}
        courseSlug={testData.course?.slug}
        courseFee={testData.course?.fee}
        courseDiscountFee={testData.course?.discountFee}
        isHeld={isHeld}
        onEmailAccessClick={
          !isLoggedIn && testData.hasEmailInvites ? () => setShowGuestModal(true) : undefined
        }
      />
    );
  }

  if (testData) {
    const t = (bn: string, en: string) => (lang === "bn" ? bn : en);
    return (
      <div className="min-h-screen bg-[#f4f7fb] text-slate-900">
        <header className="h-16 border-b border-slate-200 bg-white px-4 sm:px-6 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full overflow-hidden ring-2 ring-emerald-500/20 bg-white">
              <Image src="/images/hasib-khan-logo.png" alt="Hasib Khan Academy" width={40} height={40} className="w-full h-full object-cover" />
            </div>
            <div>
              <div className="text-sm font-black text-slate-900 leading-tight">Hasib Khan Academy</div>
              <div className="text-[11px] text-slate-500">{t("CBT মক টেস্ট সিস্টেম", "CBT Mock Test System")}</div>
            </div>
          </div>
          <button onClick={() => setLang((l) => (l === "bn" ? "en" : "bn"))} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700">
            <Languages className="w-4 h-4 text-emerald-600" />
            <span>{lang === "bn" ? "English" : "বাংলা"}</span>
          </button>
        </header>

        <main className="max-w-4xl mx-auto px-4 py-10">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6 relative overflow-hidden">
            <div className="absolute inset-0 overflow-hidden pointer-events-none"><div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: "url('/images/hasib-khan-logo.png')", backgroundRepeat: "repeat", backgroundSize: "320px 320px", backgroundPosition: "center", transform: "rotate(-12deg) scale(1.15)" }} /></div>
            <div className="relative space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">{t("টেস্ট প্রস্তুত", "Test Ready")}</p>
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900">{lang === "bn" ? testData.titleBn : testData.titleEn || testData.titleBn}</h1>
                <p className="text-sm text-slate-500">{t("শুরু করার আগে নিয়মগুলো পড়ে নিন। Start চাপলেই টাইমার চালু হবে।", "Read the instructions before starting. The timer begins when you press Start.")}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 flex items-center gap-3"><Clock className="w-5 h-5 text-amber-500" /><div><div className="text-slate-500 text-xs">{t("সময়", "Duration")}</div><div className="font-bold">{testData.durationMin} {t("মিনিট", "min")}</div></div></div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 flex items-center gap-3"><BookOpen className="w-5 h-5 text-emerald-600" /><div><div className="text-slate-500 text-xs">{t("মোট প্রশ্ন", "Questions")}</div><div className="font-bold">{testData.totalQuestions}</div></div></div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 flex items-center gap-3"><ShieldCheck className="w-5 h-5 text-sky-600" /><div><div className="text-slate-500 text-xs">{t("পার্ট", "Parts")}</div><div className="font-bold">{testData.sections?.length || 4}</div></div></div>
              </div>

              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-slate-700 space-y-2">
                <div className="font-bold text-amber-800">{t("গুরুত্বপূর্ণ নিয়ম", "Important Rules")}</div>
                <ul className="list-disc pl-5 space-y-1">
                  <li>{t("প্রতিটি পার্টের সব প্রশ্নের উত্তর দিন, তারপর Next Part এ যান।", "Answer all questions in each part, then move to the next part.")}</li>
                  <li>{t("একটি পার্ট থেকে Next Part এ গেলে আগের পার্টের উত্তর পরিবর্তন করা যাবে না।", "Once you move to the next part, previous part answers cannot be changed.")}</li>
                  <li>{t("সব পার্ট শেষ হলে Submit করুন এবং বিস্তারিত ব্যাখ্যা দেখুন।", "After all parts, submit to see detailed explanations.")}</li>
                </ul>
              </div>

              {error && <div className="text-sm text-rose-500">{error}</div>}

              <button onClick={startAttempt} disabled={starting} className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold shadow-sm">
                {starting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                <span>{starting ? t("শুরু হচ্ছে...", "Starting...") : t("টেস্ট শুরু করুন", "Start Test")}</span>
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f7fb] flex items-center justify-center text-slate-500 text-xs">
      {lang === "bn" ? "টেস্ট প্রস্তুত হচ্ছে..." : "Preparing test..."}
    </div>
  );
}
