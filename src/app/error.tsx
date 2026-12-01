"use client";

import * as React from "react";
import Link from "next/link";

export default function GlobalAppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("App Error Boundary:", error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAF7F2] px-4 py-16">
      <div className="max-w-md w-full bg-white border border-[#E4DED3] rounded-2xl p-8 text-center shadow-sm">
        <h2 className="text-xl font-bold text-[#1C1B1A]">
          কিছু একটা সমস্যা হয়েছে / Something went wrong
        </h2>
        <p className="mt-2 text-sm text-[#6B665E]">
          অনুগ্রহ করে আবার চেষ্টা করুন অথবা হোম পেজে ফিরে যান।
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-xl bg-[#BC002D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#9E0026] transition-colors cursor-pointer"
          >
            আবার চেষ্টা করুন
          </button>
          <Link
            href="/"
            className="rounded-xl border border-[#E4DED3] px-5 py-2.5 text-sm font-semibold text-[#1C1B1A] hover:bg-[#FAF7F2] transition-colors"
          >
            হোম পেজ
          </Link>
        </div>
      </div>
    </div>
  );
}
