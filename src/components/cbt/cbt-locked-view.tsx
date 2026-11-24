"use client";

import * as React from "react";
import { Lock, BookOpen, MessageCircle, ArrowRight, ShieldCheck } from "lucide-react";

interface CbtLockedViewProps {
  testTitleBn: string;
  testTitleEn: string;
  courseTitle?: string | null;
  courseSlug?: string | null;
  courseFee?: number | null;
  courseDiscountFee?: number | null;
}

export function CbtLockedView({
  testTitleBn,
  testTitleEn,
  courseTitle,
  courseSlug,
  courseFee,
  courseDiscountFee,
}: CbtLockedViewProps) {
  const whatsappUrl = `https://wa.me/8801764874338?text=${encodeURIComponent(
    `হ্যালো হাসিব খান সেন্সেই, আমি "${courseTitle || "JFT Pro Mock Test Course"}" এ ভর্তি হয়ে পূর্ণাঙ্গ CBT মক টেস্ট দিতে আগ্রহী।`
  )}`;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-3xl border border-slate-800 bg-slate-900/90 p-8 shadow-2xl text-center space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mx-auto">
          <Lock className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 text-xs font-bold">
            <BookOpen className="w-3.5 h-3.5" />
            <span>কোর্স এনরোলমেন্ট প্রয়োজনীয়</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white">{testTitleBn}</h1>
          <p className="text-xs text-slate-400">{testTitleEn}</p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-left text-xs space-y-2">
          <div className="text-slate-300">
            এই মক টেস্টটি শুধুমাত্র{" "}
            <span className="font-bold text-amber-400">
              {courseTitle || "JFT Pro Mock Test Course"}
            </span>
            -এ ভর্তিকৃত শিক্ষার্থীদের জন্য উন্মুক্ত।
          </div>
          <div className="text-[11px] text-slate-400">
            কোর্সে ভর্তি হওয়ার পর স্টুডেন্ট পোর্টাল থেকে আনলিমিটেড মক টেস্ট, অডিও প্র্যাকটিস ও সেন্সেই-এর ব্যক্তিগত ফিডব্যাক পাওয়া যাবে।
          </div>
        </div>

        <div className="space-y-3 pt-2">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm shadow-lg shadow-emerald-950/40 flex items-center justify-center gap-2 transition-all"
          >
            <MessageCircle className="w-4 h-4 fill-white" />
            <span>WhatsApp-এ যোগাযোগ করে ভর্তি হোন</span>
          </a>

          <a
            href="/bn/login"
            className="w-full py-3 px-4 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-slate-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
          >
            <span>ইতোমধ্যে ভর্তি হয়ে থাকলে লগইন করুন</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 pt-2 border-t border-slate-800/60">
          <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
          <span>হাসিব খান একাডেমি | JFT-Basic ও JLPT প্রস্তুতি</span>
        </div>
      </div>
    </div>
  );
}
