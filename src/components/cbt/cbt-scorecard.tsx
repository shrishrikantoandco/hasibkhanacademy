"use client";

import * as React from "react";
import { RubyText } from "@/components/quiz/ruby-text";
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
} from "lucide-react";

interface CbtScorecardProps {
  testTitleBn: string;
  testTitleEn: string;
  candidateName: string;
  candidatePhone?: string | null;
  submittedAt: string;
  timeSpentSec: number;
  evaluation: {
    rawScore: number;
    maxScore: number;
    scaledScore: number;
    percentage: number;
    passed: boolean;
    cefrBand: "Pass — A2.2" | "Pass — A2.1" | "Pass — A1" | "Fail";
    sectionScores: Record<
      string,
      {
        title: string;
        earned: number;
        total: number;
        percentage: number;
        correctCount: number;
        questionCount: number;
      }
    >;
    itemResults: Array<{
      questionId: string;
      sectionId: string;
      order: number;
      marks: number;
      awarded: number;
      isCorrect: boolean;
      chosenOptionId: string | null;
      correctOptionId: string;
      explanationBn?: string | null;
      transcriptJp?: string | null;
      transcriptBn?: string | null;
    }>;
  };
  onRetake?: () => void;
}

export function CbtScorecard({
  testTitleBn,
  testTitleEn,
  candidateName,
  candidatePhone,
  submittedAt,
  timeSpentSec,
  evaluation,
  onRetake,
}: CbtScorecardProps) {
  const [activeTab, setActiveTab] = React.useState<"scorecard" | "review">("scorecard");
  const [expandedQuestions, setExpandedQuestions] = React.useState<Record<string, boolean>>({});

  const formatSec = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const s = sec % 60;
    return `${mins} মি. ${s < 10 ? "0" : ""}${s} সে.`;
  };

  const toggleQuestion = (qId: string) => {
    setExpandedQuestions((prev) => ({ ...prev, [qId]: !prev[qId] }));
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-8 px-4 sm:px-6 lg:px-8">
      {/* Print Stylesheet */}
      <style jsx global>{`
        @media print {
          .no-print,
          nav,
          header,
          button,
          .tab-buttons {
            display: none !important;
          }
          body,
          html {
            background: #ffffff !important;
            color: #000000 !important;
            font-size: 11pt;
            margin: 0;
            padding: 0;
          }
          .scorecard-card {
            border: 2px solid #0f1f3d !important;
            box-shadow: none !important;
            width: 100% !important;
            max-width: 100% !important;
            padding: 16px !important;
            background: #ffffff !important;
            color: #000000 !important;
            page-break-inside: avoid;
          }
          .cert-topbar {
            background: #0f1f3d !important;
            color: #ffffff !important;
            text-align: center;
            font-weight: 800;
            padding: 10px;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .score-bar {
            height: 12px;
            background: linear-gradient(to right, #e91e8c, #ff9800, #ffe600, #8bc34a) !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .grade-pill-pass {
            border: 2px solid #2a9d5c !important;
            color: #2a9d5c !important;
            font-weight: bold;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        }
      `}</style>

      <div className="max-w-4xl mx-auto space-y-6">
        {/* Navigation & Tab Bar (No Print) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-lg">
          <div className="flex items-center gap-2 tab-buttons">
            <button
              onClick={() => setActiveTab("scorecard")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                activeTab === "scorecard"
                  ? "bg-emerald-500 text-white"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              অফিসিয়াল স্কোরকার্ড (Scorecard)
            </button>
            <button
              onClick={() => setActiveTab("review")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                activeTab === "review"
                  ? "bg-emerald-500 text-white"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              প্রশ্নের ব্যাখ্যা ও উত্তর পর্যালোচনা (Review)
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold border border-slate-700 transition-colors shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>প্রিন্ট / PDF সেভ করুন</span>
            </button>

            {onRetake && (
              <button
                onClick={onRetake}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors shadow-xs"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>আবার পরীক্ষা দিন</span>
              </button>
            )}
          </div>
        </div>

        {/* Tab 1: Official Prometric Scorecard */}
        {activeTab === "scorecard" && (
          <div className="scorecard-card rounded-3xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden print:border-2 print:border-[#0f1f3d]">
            {/* Japan Foundation / Prometric Certificate Topbar */}
            <div className="cert-topbar bg-[#0f1f3d] text-white p-6 text-center space-y-1">
              <span className="text-[11px] uppercase tracking-widest font-extrabold text-amber-400">
                JAPAN FOUNDATION TEST FOR BASIC JAPANESE (JFT-Basic)
              </span>
              <h2 className="text-xl sm:text-2xl font-black">
                COMPUTER-BASED TESTING (CBT) OFFICIAL SCORE REPORT
              </h2>
              <p className="text-xs text-slate-300">
                হাসিব খান একাডেমি | Hasib Khan Academy Mock Testing System
              </p>
            </div>

            <div className="p-6 sm:p-8 space-y-8 print:p-4">
              {/* Candidate Info Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-2xl bg-slate-950/70 border border-slate-800 text-xs print:bg-white print:border print:border-slate-300 print:text-black">
                <div>
                  <span className="text-[10px] text-slate-400 print:text-slate-600 block uppercase font-bold">
                    পরীক্ষার্থীর নাম (Candidate)
                  </span>
                  <span className="font-bold text-sm text-white print:text-black">{candidateName}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 print:text-slate-600 block uppercase font-bold">
                    রেজিঃ / মোবাইল (ID/Phone)
                  </span>
                  <span className="font-bold text-sm text-white print:text-black font-mono">
                    {candidatePhone || "N/A"}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 print:text-slate-600 block uppercase font-bold">
                    তারিখ (Test Date)
                  </span>
                  <span className="font-bold text-sm text-white print:text-black">
                    {new Date(submittedAt).toLocaleDateString()}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 print:text-slate-600 block uppercase font-bold">
                    ব্যয়িত সময় (Time Spent)
                  </span>
                  <span className="font-bold text-sm text-white print:text-black font-mono">
                    {formatSec(timeSpentSec)}
                  </span>
                </div>
              </div>

              {/* Main Score & CEFR Band Banner */}
              <div className="p-6 rounded-2xl border border-slate-800 bg-slate-950/40 print:bg-white print:border print:border-slate-300 flex flex-col sm:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div
                    className={`w-16 h-16 rounded-2xl flex items-center justify-center font-black ${
                      evaluation.passed
                        ? "bg-emerald-500 text-white shadow-lg shadow-emerald-950/50"
                        : "bg-rose-500 text-white"
                    }`}
                  >
                    {evaluation.passed ? (
                      <Award className="w-9 h-9" />
                    ) : (
                      <XCircle className="w-9 h-9" />
                    )}
                  </div>
                  <div>
                    <div className="text-xs uppercase tracking-wider font-extrabold text-slate-400 print:text-slate-600">
                      মোট অর্জিত স্কোর (Total Scaled Score)
                    </div>
                    <div className="text-3xl sm:text-4xl font-black text-white print:text-black mt-0.5">
                      {evaluation.scaledScore}{" "}
                      <span className="text-base font-bold text-slate-500 print:text-slate-600">
                        / {evaluation.maxScore}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-slate-400 print:text-slate-600 mt-0.5">
                      পাস মার্ক: ২০০ (৮০%) | অর্জিত হার: {evaluation.percentage}%
                    </div>
                  </div>
                </div>

                {/* CEFR Band Pill */}
                <div className="text-center sm:text-right space-y-1">
                  <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 print:text-slate-600 block">
                    CEFR মূল্যায়ন লেভেল
                  </span>
                  <div
                    className={`inline-block px-4 py-2 rounded-xl text-sm font-black border ${
                      evaluation.passed
                        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500 grade-pill-pass print:text-emerald-700"
                        : "bg-rose-500/10 text-rose-400 border-rose-500 print:text-rose-700"
                    }`}
                  >
                    {evaluation.cefrBand}
                  </div>
                  {evaluation.cefrBand === "Pass — A2.2" && (
                    <span className="text-[10px] text-emerald-400 print:text-emerald-700 font-bold block">
                      ★ তকুতেই গিনৌ (SSW Visa) যোগ্য স্কোর
                    </span>
                  )}
                </div>
              </div>

              {/* Multi-Color Performance Score Bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] font-bold text-slate-400 print:text-slate-600">
                  <span>০ (A1 প্রারম্ভিক)</span>
                  <span>১৪৫ (A1 পাশ)</span>
                  <span>১৭৫ (A2.1)</span>
                  <span className="text-emerald-400 font-black">২০০ (A2.2 পাশ মার্ক)</span>
                  <span>২৫০</span>
                </div>
                <div className="relative w-full h-3 rounded-full bg-slate-800 overflow-hidden score-bar" />
              </div>

              {/* Section Breakdown Grid */}
              <div className="space-y-3">
                <h3 className="text-sm font-black text-white print:text-black uppercase tracking-wider">
                  সেকশন অনুযায়ী ফলাফল (Sectional Performance Breakdown)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {Object.entries(evaluation.sectionScores).map(([secId, sec]) => (
                    <div
                      key={secId}
                      className="p-4 rounded-xl border border-slate-800 bg-slate-950/60 print:bg-white print:border print:border-slate-300 print:text-black space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-200 print:text-black">{sec.title}</span>
                        <span className="font-black text-emerald-400 print:text-emerald-700">
                          {sec.earned} / {sec.total}
                        </span>
                      </div>

                      <div className="w-full bg-slate-800 print:bg-slate-200 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-emerald-500 h-full rounded-full"
                          style={{ width: `${sec.percentage}%` }}
                        />
                      </div>

                      <div className="flex justify-between text-[11px] text-slate-400 print:text-slate-600">
                        <span>সঠিক: {sec.correctCount} / {sec.questionCount} টি প্রশ্ন</span>
                        <span className="font-bold">{sec.percentage}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Official Seal / Signature Footer */}
              <div className="pt-6 border-t border-slate-800 print:border-slate-300 flex items-center justify-between text-xs text-slate-400 print:text-slate-600">
                <div>
                  <span className="font-bold text-slate-300 print:text-black block">হাসিব খান একাডেমি</span>
                  <span>www.hasibkhanacademy.com</span>
                </div>
                <div className="text-right">
                  <div className="font-script text-base text-amber-400 print:text-black">Hasib Khan Sensei</div>
                  <span className="text-[10px] block">প্রধান প্রশিক্ষক ও মেন্টর</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Detailed Pedagogical Review Mode */}
        {activeTab === "review" && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-xs">
              <span className="font-bold text-white block">প্রশ্নের বিশ্লেষণ ও শিক্ষণীয় নোট:</span>
              <p className="text-slate-400 mt-1">
                প্রতিটি প্রশ্নের সঠিক উত্তরের ব্যাখ্যা, ব্যাকরণিক কারণ এবং লিসেনিং অডিওর স্ক্রিপ্ট নিচে দেওয়া হয়েছে।
              </p>
            </div>

            <div className="space-y-3">
              {evaluation.itemResults.map((item, idx) => {
                const isExpanded = Boolean(expandedQuestions[item.questionId]);
                return (
                  <div
                    key={item.questionId}
                    className="rounded-2xl border border-slate-800 bg-slate-900 overflow-hidden shadow-sm"
                  >
                    <button
                      onClick={() => toggleQuestion(item.questionId)}
                      className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-slate-800/50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${
                            item.isCorrect
                              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                              : "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                          }`}
                        >
                          Q{idx + 1}
                        </span>
                        <div>
                          <div className="text-xs font-bold text-white">
                            প্রশ্ন {idx + 1} • {item.isCorrect ? "সঠিক ✅" : "ভুল ❌"} (অর্জিত: {item.awarded}/{item.marks} নম্বর)
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            আপনার উত্তর: <span className="font-mono font-bold text-white">{item.chosenOptionId || "উত্তর দেননি"}</span> | সঠিক উত্তর: <span className="font-mono font-bold text-emerald-400">{item.correctOptionId}</span>
                          </div>
                        </div>
                      </div>

                      <div className="text-slate-400">
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="p-4 border-t border-slate-800 bg-slate-950/50 space-y-3 text-xs">
                        {item.explanationBn && (
                          <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                            <span className="font-bold text-emerald-400 block mb-1">ব্যাখ্যা (Rationale):</span>
                            <p className="text-slate-200 leading-relaxed">{item.explanationBn}</p>
                          </div>
                        )}

                        {item.transcriptJp && (
                          <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                            <span className="font-bold text-amber-400 flex items-center gap-1.5 mb-1">
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>লিসেনিং অডিও স্ক্রিপ্ট (Audio Transcript):</span>
                            </span>
                            <div
                              className="text-slate-200"
                              dangerouslySetInnerHTML={{ __html: item.transcriptJp }}
                            />
                            {item.transcriptBn && (
                              <div
                                className="text-slate-400 text-[11px] mt-1 pt-1 border-t border-slate-800"
                                dangerouslySetInnerHTML={{ __html: item.transcriptBn }}
                              />
                            )}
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
