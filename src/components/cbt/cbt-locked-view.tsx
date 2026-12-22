"use client";

import * as React from "react";
import Link from "next/link";
import { Lock, BookOpen, MessageCircle, ArrowRight, ShieldCheck, Mail } from "lucide-react";

interface CbtLockedViewProps {
  testTitleBn: string;
  testTitleEn: string;
  courseTitle?: string | null;
  courseSlug?: string | null;
  courseFee?: number | null;
  courseDiscountFee?: number | null;
  isHeld?: boolean;
  onEmailAccessClick?: () => void;
}

export function CbtLockedView({
  testTitleBn,
  testTitleEn,
  courseTitle,
  courseSlug,
  courseFee,
  courseDiscountFee,
  isHeld = false,
  onEmailAccessClick,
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
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
              isHeld
                ? "bg-rose-500/10 text-rose-400 border-rose-500/20"
                : "bg-blue-500/10 text-blue-400 border-blue-500/20"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>{isHeld ? "অ্যাক্সেস হোল্ড করা হয়েছে" : "কোর্সে ভর্তি হতে হবে"}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white">{testTitleBn}</h1>
          <p className="text-xs text-slate-400">{testTitleEn}</p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-left text-xs space-y-2">
          {isHeld ? (
            <>
              <div className="text-slate-300">
                এই মক টেস্টে আপনার অ্যাক্সেস বর্তমানে{" "}
                <span className="font-bold text-rose-400">হোল্ড (On Hold)</span> রাখা হয়েছে।
              </div>
              <div className="text-[11px] text-slate-400">
                অ্যাক্সেস পুনরায় চালু করতে অনুগ্রহ করে হাসিব খান সেন্সেই-এর সাথে WhatsApp-এ যোগাযোগ করুন।
              </div>
            </>
          ) : (
            <>
              <div className="text-slate-300">
                এই মক টেস্টটি শুধু{" "}
                <span className="font-bold text-amber-400">
                  {courseTitle || "JFT Pro Mock Test Course"}
                </span>
                -এ ভর্তি হওয়া শিক্ষার্থীদের জন্য।
              </div>
              <div className="text-[11px] text-slate-400">
                কোর্সে ভর্তি হলে স্টুডেন্ট পোর্টালে আনলিমিটেড মক টেস্ট, অডিও প্র্যাকটিস আর সেন্সেই-এর সরাসরি ফিডব্যাক পাবেন।
              </div>
            </>
          )}
        </div>

        <div className="space-y-3 pt-2">
          {!isHeld && onEmailAccessClick && (
            <button
              type="button"
              onClick={onEmailAccessClick}
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-sm shadow-lg shadow-blue-950/40 flex items-center justify-center gap-2 transition-all"
            >
              <Mail className="w-4 h-4" />
              <span>আমন্ত্রিত ইমেইল দিয়ে টেস্ট শুরু করুন</span>
            </button>
          )}

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm shadow-lg shadow-emerald-950/40 flex items-center justify-center gap-2 transition-all"
          >
            <MessageCircle className="w-4 h-4 fill-white" />
            <span>WhatsApp-এ যোগাযোগ করে ভর্তি হোন</span>
          </a>

          <Link
            href="/bn/login"
            className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-sm shadow-lg shadow-blue-950/40 flex items-center justify-center gap-2 transition-all"
          >
            <Mail className="w-4 h-4" />
            <span>ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করুন</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 pt-2 border-t border-slate-800/60">
          <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
          <span>হাসিব খান একাডেমি | JFT-Basic ও JLPT প্রস্তুতি</span>
        </div>
      </div>
    </div>
  );
}
