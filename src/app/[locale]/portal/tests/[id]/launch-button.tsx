"use client";

import * as React from "react";
import { useRouter } from "@/i18n/routing";
import { Play } from "lucide-react";

export function LaunchButton({ testId, locale }: { testId: string; locale: string }) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);
  const isBn = locale === "bn";

  const handleStart = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/tests/${testId}/start`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to start test");
      }
      router.push(`/portal/tests/${testId}/runner?attemptId=${data.attemptId}`);
    } catch (err: unknown) {
      const error = err as Error;
      alert(`Error: ${error.message}`);
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleStart}
      disabled={loading}
      className="w-full py-3.5 px-6 rounded-xl bg-[var(--primary)] text-white text-sm font-bold shadow hover:opacity-95 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
    >
      <Play className="w-4 h-4 fill-white" />
      <span>{loading ? (isBn ? "প্রস্তুত হচ্ছে..." : "Loading Quiz...") : (isBn ? "পরীক্ষা শুরু করুন" : "Start Test Now")}</span>
    </button>
  );
}
