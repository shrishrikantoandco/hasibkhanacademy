"use client";

import * as React from "react";
import { Play, Sparkles, MessageSquare, ShieldCheck, AlertCircle } from "lucide-react";

interface CbtGuestModalProps {
  testTitleBn: string;
  testTitleEn: string;
  durationMin: number;
  totalQuestions: number;
  onSubmit: (name: string, whatsapp: string) => Promise<void>;
}

export function CbtGuestModal({
  testTitleBn,
  testTitleEn,
  durationMin,
  totalQuestions,
  onSubmit,
}: CbtGuestModalProps) {
  const [name, setName] = React.useState("");
  const [whatsapp, setWhatsapp] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("আপনার পুরো নাম লিখুন।");
      return;
    }
    if (!whatsapp.trim() || whatsapp.trim().length < 10) {
      setError("সঠিক WhatsApp নম্বর দিন (যেমন: 017xxxxxxxx)");
      return;
    }

    setLoading(true);
    try {
      await onSubmit(name.trim(), whatsapp.trim());
    } catch (err: unknown) {
      const errObj = err as Error;
      setError(errObj.message || "পরীক্ষা শুরু করতে ব্যর্থ হয়েছে।");
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-700 bg-slate-900 p-6 sm:p-8 shadow-2xl text-slate-100 space-y-6">
        <div className="space-y-2 text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>বিনামূল্যে মক টেস্ট (Free CBT Demo)</span>
          </div>
          <h2 className="text-xl font-black text-white">{testTitleBn}</h2>
          <p className="text-xs text-slate-400">{testTitleEn}</p>
        </div>

        <div className="grid grid-cols-2 gap-3 p-3 rounded-2xl bg-slate-950/60 border border-slate-800 text-center text-xs">
          <div>
            <span className="text-[11px] text-slate-400 block">সময়সীমা</span>
            <span className="font-bold text-white text-sm">{durationMin} মিনিট</span>
          </div>
          <div>
            <span className="text-[11px] text-slate-400 block">প্রশ্ন সংখ্যা</span>
            <span className="font-bold text-emerald-400 text-sm">{totalQuestions} টি</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="font-bold text-slate-200 block mb-1.5">
              আপনার পুরো নাম (Candidate Full Name) <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Md. Rakibul Hasan"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full p-3 rounded-xl border border-slate-700 bg-slate-950 text-white placeholder:text-slate-500 focus:outline-hidden focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-sm"
            />
          </div>

          <div>
            <label className="font-bold text-slate-200 block mb-1.5">
              হোয়াটসঅ্যাপ নম্বর (WhatsApp Number) <span className="text-rose-400">*</span>
            </label>
            <div className="relative">
              <input
                type="tel"
                required
                placeholder="e.g. 017XXXXXXXX"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                className="w-full p-3 pl-10 rounded-xl border border-slate-700 bg-slate-950 text-white placeholder:text-slate-500 focus:outline-hidden focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-sm font-mono"
              />
              <MessageSquare className="w-4 h-4 text-emerald-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            </div>
            <span className="text-[10px] text-slate-400 mt-1 block">
              ফলাফল ও মূল্যায়ন সেন্সেই-এর সাথে পর্যালোচনা করতে নম্বরটি দিন। কোনো পাসওয়ার্ড প্রয়োজন নেই।
            </span>
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-950/40 border border-rose-800 text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm shadow-lg shadow-emerald-950/50 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
          >
            <Play className="w-4 h-4 fill-white" />
            <span>{loading ? "পরীক্ষা প্রস্তুত হচ্ছে..." : "এখনই পরীক্ষা শুরু করুন"}</span>
          </button>
        </form>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
          <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
          <span>অফিসিয়াল জাপান ফাউন্ডেশন / প্রমেট্রিক CBT পরীক্ষার আদলে প্রস্তুতকৃত</span>
        </div>
      </div>
    </div>
  );
}
