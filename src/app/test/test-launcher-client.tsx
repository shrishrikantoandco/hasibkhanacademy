"use client";

import * as React from "react";
import { CbtRunnerClient } from "@/components/cbt/cbt-runner-client";
import { CbtGuestModal } from "@/components/cbt/cbt-guest-modal";
import { CbtLockedView } from "@/components/cbt/cbt-locked-view";
import { Loader2, AlertCircle } from "lucide-react";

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

  // Fetch sanitized test data
  React.useEffect(() => {
    let isMounted = true;

    async function loadTest() {
      try {
        const res = await fetch(`/api/cbt/get-test?testId=${testId}`);
        const data = await res.json();

        if (!res.ok || !data.success) {
          if (data.code === "ENROLLMENT_REQUIRED" || data.code === "AUTH_REQUIRED") {
            setTestData(data.test);
            setLoading(false);
            return;
          }
          throw new Error(data.error || "Failed to load test");
        }

        if (!isMounted) return;
        setTestData(data.test);

        // If user is already enrolled or admin, start enrolled attempt automatically
        if ((isEnrolled || isAdmin) && isLoggedIn) {
          const startRes = await fetch("/api/cbt/start-enrolled", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ testId }),
          });
          const startData = await startRes.json();
          if (startRes.ok && startData.success) {
            setCandidateData({
              name: startData.candidateName || user?.name || "Candidate",
              phone: user?.phone || null,
              attemptId: startData.attemptId,
              startedAt: startData.startedAt,
              expiresAt: startData.expiresAt,
            });
          }
        } else if (data.test.isFree) {
          // If free test and logged in, start automatically with user's info
          if (isLoggedIn && user?.name) {
            const startRes = await fetch("/api/cbt/start-guest", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                testId,
                name: user.name,
                whatsapp: user.phone || "01700000000",
              }),
            });
            const startData = await startRes.json();
            if (startRes.ok && startData.success) {
              setCandidateData({
                name: startData.candidateName,
                phone: startData.candidatePhone,
                attemptId: startData.attemptId,
                startedAt: startData.startedAt,
                expiresAt: startData.expiresAt,
              });
            } else {
              setShowGuestModal(true);
            }
          } else {
            setShowGuestModal(true);
          }
        }
      } catch (err: unknown) {
        if (!isMounted) return;
        const errObj = err as Error;
        setError(errObj.message || "Failed to initialize test");
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadTest();
    return () => {
      isMounted = false;
    };
  }, [testId, isEnrolled, isAdmin, isLoggedIn, user]);

  const handleGuestSubmit = async (name: string, whatsapp: string) => {
    const res = await fetch("/api/cbt/start-guest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        testId,
        name,
        whatsapp,
      }),
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || "Failed to start guest attempt");
    }

    setCandidateData({
      name: data.candidateName,
      phone: data.candidatePhone,
      attemptId: data.attemptId,
      startedAt: data.startedAt,
      expiresAt: data.expiresAt,
    });
    setShowGuestModal(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-3 text-slate-100">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
        <span className="text-xs font-bold tracking-wider uppercase text-slate-400">
          CBT প্রমেট্রিক এক্সাম ইঞ্জিন প্রস্তুত হচ্ছে...
        </span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 text-center">
        <div className="w-full max-w-md p-6 rounded-3xl border border-slate-800 bg-slate-900 text-slate-100 space-y-4">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
          <h2 className="text-lg font-bold">টেস্ট লোড করতে সমস্যা হয়েছে</h2>
          <p className="text-xs text-slate-400">{error}</p>
          <a
            href="/"
            className="inline-block px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300 hover:bg-slate-700"
          >
            হোমপেজে ফিরুন
          </a>
        </div>
      </div>
    );
  }

  // If test is not free and student is not enrolled / not logged in
  if (testData && !testData.isFree && !isEnrolled && !isAdmin) {
    return (
      <CbtLockedView
        testTitleBn={testData.titleBn}
        testTitleEn={testData.titleEn}
        courseTitle={testData.course?.titleBn}
        courseSlug={testData.course?.slug}
        courseFee={testData.course?.fee}
        courseDiscountFee={testData.course?.discountFee}
      />
    );
  }

  // If free test and candidate info not yet provided
  if (showGuestModal && testData) {
    return (
      <CbtGuestModal
        testTitleBn={testData.titleBn}
        testTitleEn={testData.titleEn}
        durationMin={testData.durationMin}
        totalQuestions={testData.totalQuestions || 46}
        onSubmit={handleGuestSubmit}
      />
    );
  }

  // Once candidate info is set, launch CBT Runner!
  if (testData && candidateData) {
    return <CbtRunnerClient test={testData} candidate={candidateData} />;
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 text-xs">
      টেস্ট প্রস্তুত হচ্ছে...
    </div>
  );
}
