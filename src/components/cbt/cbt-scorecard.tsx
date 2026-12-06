"use client";

import * as React from "react";
import Link from "next/link";
import { RubyText } from "@/components/quiz/ruby-text";
import { stripHtmlTags, sanitizeRubyHtml } from "@/lib/strip-html";
import {
  Award,
  CheckCircle2,
  XCircle,
  Printer,
  Clock,
  RotateCcw,
  BookOpen,
  Volume2,
  ChevronDown,
  ChevronUp,
  Share2,
  Home,
} from "lucide-react";

interface CbtScorecardProps {
  testTitleBn: string;
  testTitleEn: string;
  candidateName: string;
  candidatePhone?: string | null;
  candidateEmail?: string | null;
  submittedAt: string;
  timeSpentSec: number;
  durationMin?: number;
  overtimeSec?: number;
  evaluation: {
    rawScore: number; maxScore: number; scaledScore: number; percentage: number; passed: boolean;
    cefrBand: "Pass — A2.2" | "Pass — A2.1" | "Pass — A1" | "Fail";
    sectionScores: Record<string, { title: string; earned: number; total: number; percentage: number; correctCount: number; questionCount: number }>;
    itemResults: Array<{ questionId: string; sectionId: string; order: number; marks: number; awarded: number; isCorrect: boolean; chosenOptionId: string | null; correctOptionId: string; explanationBn?: string | null; transcriptJp?: string | null; transcriptBn?: string | null; prompt?: string | null; promptBn?: string | null; passage?: string | null; imageUrl?: string | null; audioUrl?: string | null; options?: Array<{ id: string; text: string; bn?: string | null; romaji?: string | null; imageUrl?: string | null }> }>;
  };
  questions?: Array<{ id: string; prompt: string; promptBn?: string | null; options: Array<{ id: string; text: string; bn?: string | null; romaji?: string | null; imageUrl?: string | null }>; passage?: string | null; audioUrl?: string | null; imageUrl?: string | null }>;
  onRetake?: () => void;
}

export function CbtScorecard({
  testTitleBn, testTitleEn, candidateName, candidatePhone, candidateEmail, submittedAt, timeSpentSec, durationMin, overtimeSec, evaluation, questions = [], onRetake,
}: CbtScorecardProps) {
  const [activeTab, setActiveTab] = React.useState<"scorecard" | "review">("scorecard");
  const [expandedQuestions, setExpandedQuestions] = React.useState<Record<string, boolean>>({});
  const qById = React.useMemo(() => Object.fromEntries(questions.map((q) => [q.id, q])), [questions]);
  const displayDomain = (process.env.NEXT_PUBLIC_APP_URL || "https://hasibkhanacademy.vercel.app")
    .replace(/^https?:\/\//, "")
    .replace(/\/$/, "");

  const formatSec = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const s = sec % 60;
    return `${mins < 10 ? "0" : ""}${mins} মি. ${s < 10 ? "0" : ""}${s} সে.`;
  };

  const effectiveOvertimeSec = overtimeSec ?? (durationMin ? Math.max(0, timeSpentSec - durationMin * 60) : 0);

  const toggleQuestion = (qId: string) => {
    setExpandedQuestions((prev) => ({ ...prev, [qId]: !prev[qId] }));
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-[#f7f3f3] text-slate-900 py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
      <style jsx global>{`
        @media print {
          .no-print, nav, header, button, .tab-buttons { display: none !important; }
          body, html { background: #ffffff !important; color: #000000 !important; font-size: 11pt; margin: 0; padding: 0; }
          .scorecard-card { border: 2px solid #b91c1c !important; box-shadow: none !important; width: 100% !important; max-width: 100% !important; padding: 16px !important; background: #ffffff !important; color: #000000 !important; page-break-inside: avoid; }
          .cert-topbar { background: #b91c1c !important; color: #ffffff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .score-bar { height: 12px; background: linear-gradient(to right, #dc2626, #f59e0b, #facc15, #16a34a) !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>

      <div className="max-w-4xl mx-auto space-y-5">
        <div className="no-print flex flex-wrap items-center justify-between gap-3 p-3 sm:p-4 rounded-2xl bg-white border border-red-100 shadow-sm">
          <div className="flex items-center gap-2 tab-buttons">
            <button onClick={() => setActiveTab("scorecard")} className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${activeTab === "scorecard" ? "bg-red-600 text-white shadow-sm" : "bg-red-50 text-red-700 hover:bg-red-100"}`}>স্কোরকার্ড</button>
            <button onClick={() => setActiveTab("review")} className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${activeTab === "review" ? "bg-red-600 text-white shadow-sm" : "bg-red-50 text-red-700 hover:bg-red-100"}`}>উত্তর ও ব্যাখ্যা দেখুন</button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors"><Home className="w-3.5 h-3.5" /><span>হোমপেজে ফিরুন</span></Link>
            <button onClick={handlePrint} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-red-50 text-red-700 text-xs font-bold border border-red-200 transition-colors"><Printer className="w-3.5 h-3.5" /><span>প্রিন্ট / PDF সেভ</span></button>
            {onRetake && <button onClick={onRetake} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-colors shadow-sm"><RotateCcw className="w-3.5 h-3.5" /><span>আবার পরীক্ষা দিন</span></button>}
          </div>
        </div>

        {activeTab === "scorecard" && (
          <div className="scorecard-card rounded-3xl border border-red-100 bg-white shadow-xl overflow-hidden print:border-2 print:border-[#b91c1c]">
            <div className="cert-topbar bg-gradient-to-r from-red-700 to-red-600 text-white p-6 text-center space-y-1">
              <span className="text-[11px] uppercase tracking-widest font-extrabold text-red-100">JAPAN FOUNDATION TEST FOR BASIC JAPANESE (JFT-Basic)</span>
              <h2 className="text-xl sm:text-2xl font-black">COMPUTER-BASED TESTING (CBT) OFFICIAL SCORE REPORT</h2>
              <p className="text-xs text-red-100/90">হাসিব খান একাডেমি | Hasib Khan Academy Mock Testing System</p>
            </div>

            <div className="p-5 sm:p-8 space-y-6 sm:space-y-8">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 p-4 rounded-2xl bg-red-50/40 border border-red-100 text-xs">
                <div><span className="text-[10px] text-slate-500 block uppercase font-bold">পরীক্ষার্থীর নাম</span><span className="font-bold text-sm text-slate-900">{candidateName}</span></div>
                <div><span className="text-[10px] text-slate-500 block uppercase font-bold">ফোন / ইমেইল</span><span className="font-bold text-sm text-slate-900 font-mono break-all">{candidatePhone || candidateEmail || "N/A"}</span></div>
                <div><span className="text-[10px] text-slate-500 block uppercase font-bold">পরীক্ষার তারিখ</span><span className="font-bold text-sm text-slate-900">{new Date(submittedAt).toLocaleDateString()}</span></div>
                <div><span className="text-[10px] text-slate-500 block uppercase font-bold">সময় লেগেছে</span><span className="font-bold text-sm text-slate-900 font-mono">{formatSec(timeSpentSec)}</span>
                  {effectiveOvertimeSec > 0 && (
                    <span className="block text-[11px] font-bold text-rose-600 font-mono">অতিরিক্ত: -{formatSec(effectiveOvertimeSec)}</span>
                  )}
                </div>
              </div>

              <div className="p-5 sm:p-6 rounded-2xl border border-red-100 bg-white flex flex-col sm:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className={`w-16 h-16 rounded-2xl flex items-center justify-center font-black ${evaluation.passed ? "bg-emerald-600 text-white shadow-lg shadow-emerald-100" : "bg-red-600 text-white shadow-lg shadow-red-100"}`}>{evaluation.passed ? <Award className="w-9 h-9" /> : <XCircle className="w-9 h-9" />}</div>
                  <div>
                    <div className="text-xs uppercase tracking-wider font-extrabold text-slate-500">মোট স্কোর</div>
                    <div className="text-3xl sm:text-4xl font-black text-slate-900 mt-0.5">{evaluation.scaledScore} <span className="text-base font-bold text-slate-400">/ {evaluation.maxScore}</span></div>
                    <div className="text-xs font-semibold text-slate-500 mt-0.5">পাশ মার্ক: ২০০ (৮০%) | আপনার হার: {evaluation.percentage}%</div>
                  </div>
                </div>
                <div className="text-center sm:text-right space-y-1">
                  <span className="text-[10px] uppercase tracking-wider font-bold text-slate-500 block">CEFR লেভেল</span>
                  <div className={`inline-block px-4 py-2 rounded-xl text-sm font-black border ${evaluation.passed ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-red-50 text-red-700 border-red-200"}`}>{evaluation.cefrBand}</div>
                  {evaluation.cefrBand === "Pass — A2.2" && <span className="text-[10px] text-emerald-700 font-bold block">★ SSW ভিসার জন্য যোগ্য স্কোর</span>}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-[10px] sm:text-[11px] font-bold text-slate-500 gap-2"><span>০ (A1)</span><span>১৪৫ (A1)</span><span>১৭৫ (A2.1)</span><span className="text-red-600 font-black">২০০ (A2.2 পাশ)</span><span>২৫০</span></div>
                <div className="relative w-full h-3 rounded-full bg-slate-100 overflow-hidden score-bar border border-slate-200"><div className="absolute top-0 bottom-0 w-0.5 bg-red-700" style={{ left: `${(200 / 250) * 100}%` }} /><div className="absolute -top-1 w-3 h-5 rounded-full border-2 border-white bg-slate-900 shadow" style={{ left: `calc(${Math.min(100, (evaluation.scaledScore / 250) * 100)}% - 6px)` }} /></div>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">সেকশন অনুযায়ী রেজাল্ট</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {Object.entries(evaluation.sectionScores).map(([secId, sec]) => (
                    <div key={secId} className="p-4 rounded-xl border border-red-100 bg-red-50/20 space-y-2">
                      <div className="flex items-center justify-between text-xs"><span className="font-bold text-slate-800">{sec.title}</span><span className="font-black text-red-700">{sec.earned} / {sec.total}</span></div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden"><div className="bg-red-500 h-full rounded-full" style={{ width: `${sec.percentage}%` }} /></div>
                      <div className="flex justify-between text-[11px] text-slate-500"><span>সঠিক: {sec.correctCount} / {sec.questionCount} টি প্রশ্ন</span><span className="font-bold">{sec.percentage}%</span></div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-6 border-t border-red-100 flex items-center justify-between text-xs text-slate-500">
                <div><span className="font-bold text-slate-800 block">হাসিব খান একাডেমি</span><span>{displayDomain}</span></div>
                <div className="text-right"><div className="font-semibold text-red-700">Hasib Khan Sensei</div><span className="text-[10px] block">প্রধান প্রশিক্ষক ও মেন্টর</span></div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Detailed Pedagogical Review Mode */}
        {activeTab === "review" && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-xs">
              <span className="font-bold text-white block">প্রশ্নের ব্যাখ্যা ও নোট:</span>
              <p className="text-slate-400 mt-1">
                প্রতিটি প্রশ্নের সঠিক উত্তর, ব্যাখ্যা এবং লিসেনিং অডিওর স্ক্রিপ্ট নিচে দেওয়া আছে।
              </p>
            </div>

            <div className="space-y-3">
              {evaluation.itemResults.map((item, idx) => {
                const isExpanded = Boolean(expandedQuestions[item.questionId]);
                const q = qById[item.questionId];
                const prompt = item.prompt || q?.prompt || "";
                const promptBn = item.promptBn ?? q?.promptBn ?? null;
                const passage = item.passage || q?.passage || null;
                const imageUrl = item.imageUrl || q?.imageUrl || null;
                const options = item.options?.length ? item.options : q?.options;
                const promptPreview = stripHtmlTags(prompt);
                const promptBnPreview = stripHtmlTags(promptBn);
                return (
                  <div key={item.questionId} className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
                    <button onClick={() => toggleQuestion(item.questionId)} className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className={`w-7 h-7 shrink-0 rounded-lg flex items-center justify-center font-bold text-xs ${item.isCorrect ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-rose-50 text-rose-700 border border-rose-200"}`}>Q{idx + 1}</span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900">প্রশ্ন {idx + 1} • {item.isCorrect ? "সঠিক ✅" : "ভুল ❌"} ({item.awarded}/{item.marks})</div>
                          {promptPreview && <div className="text-[11px] text-slate-600 mt-0.5 truncate max-w-[52ch] sm:max-w-md">{promptPreview}</div>}
                          <div className="text-[11px] text-slate-500 mt-0.5">আপনার উত্তর: <span className="font-mono font-bold text-slate-900">{item.chosenOptionId || "N/A"}</span> | সঠিক: <span className="font-mono font-bold text-emerald-700">{item.correctOptionId}</span></div>
                        </div>
                      </div>
                      <div className="text-slate-400 shrink-0">{isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}</div>
                    </button>
                    {isExpanded && (
                      <div className="p-4 border-t border-slate-200 bg-slate-50/70 space-y-3 text-xs">
                        {(prompt || passage || imageUrl || options?.length) && (
                          <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-3">
                            {passage && (
                              <div className="space-y-1">
                                <div className="font-bold text-slate-800">পাঠ্যাংশ:</div>
                                <div className="text-slate-700 leading-relaxed"><RubyText html={sanitizeRubyHtml(passage)} className="whitespace-pre-line" /></div>
                              </div>
                            )}
                            {imageUrl && <img src={imageUrl} alt="প্রশ্নের ছবি" className="max-h-64 rounded-lg border border-slate-200 object-contain" />}
                            {prompt && (
                              <div className="space-y-1">
                                <div className="font-bold text-slate-800">প্রশ্ন:</div>
                                <div className="text-slate-900 leading-relaxed"><RubyText html={sanitizeRubyHtml(prompt)} className="whitespace-pre-line" /></div>
                                {promptBnPreview && promptBnPreview !== promptPreview && (
                                  <div className="text-slate-500 leading-relaxed whitespace-pre-line">{promptBnPreview}</div>
                                )}
                              </div>
                            )}
                            {options?.map((opt) => {
                              const chosen = item.chosenOptionId === opt.id;
                              const correct = item.correctOptionId === opt.id;
                              return (
                                <div key={opt.id} className={`p-2.5 rounded-lg border ${correct ? "bg-emerald-50 border-emerald-200" : chosen ? "bg-rose-50 border-rose-200" : "bg-white border-slate-200"}`}>
                                  <div className="font-semibold text-slate-900"><span className="font-mono mr-2">{opt.id}.</span><RubyText html={sanitizeRubyHtml(opt.text)} /></div>
                                  {opt.imageUrl && <img src={opt.imageUrl} alt="" className="max-h-24 mt-1 rounded" />}
                                  {opt.romaji && <div className="text-[11px] text-slate-400 font-mono mt-0.5">{stripHtmlTags(opt.romaji)}</div>}
                                  {opt.bn && <div className="text-slate-500 mt-0.5">{stripHtmlTags(opt.bn)}</div>}
                                  {correct && <div className="text-emerald-700 font-bold mt-1">সঠিক উত্তর</div>}
                                  {chosen && !correct && <div className="text-rose-700 font-bold mt-1">আপনার উত্তর</div>}
                                </div>
                              );
                            })}
                          </div>
                        )}
                        {item.explanationBn && (
                          <div className="p-3 rounded-xl bg-white border border-slate-200">
                            <span className="font-bold text-emerald-700 block mb-1">উত্তরের ব্যাখ্যা:</span>
                            <p className="text-slate-700 leading-relaxed whitespace-pre-line">{stripHtmlTags(item.explanationBn)}</p>
                          </div>
                        )}
                        {item.transcriptJp && (
                          <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
                            <span className="font-bold text-amber-700 flex items-center gap-1.5 mb-1"><Volume2 className="w-3.5 h-3.5" /><span>লিসেনিং অডিও স্ক্রিপ্ট:</span></span>
                            <div className="text-slate-800"><RubyText html={sanitizeRubyHtml(item.transcriptJp)} className="whitespace-pre-line" /></div>
                            {item.transcriptBn && <div className="text-slate-500 text-[11px] mt-1 pt-1 border-t border-slate-200 whitespace-pre-line">{stripHtmlTags(item.transcriptBn)}</div>}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
