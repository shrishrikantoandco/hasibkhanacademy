"use client";

import * as React from "react";
import { BookOpen, X } from "lucide-react";
import { RubyText } from "@/components/quiz/ruby-text";
import { CbtAudioPlayer } from "@/components/cbt/cbt-audio-player";
import { sanitizeRubyHtml } from "@/lib/strip-html";

export interface CbtPreviewQuestionData {
  id: string;
  questionNumber: number;
  sectionTitle: string;
  testTitle: string;
  prompt: string;
  imageUrl?: string | null;
  audioUrl?: string | null;
  passage?: string | null;
  playLimit?: number;
  options: Array<{
    id: string;
    text: string;
    imageUrl?: string | null;
  }>;
  correctOptionId?: string | null;
}

export function CbtQuestionPreviewModal({
  question,
  onClose,
}: {
  question: CbtPreviewQuestionData | null;
  onClose: () => void;
}) {
  const [showFurigana, setShowFurigana] = React.useState(true);
  const [selectedOptionId, setSelectedOptionId] = React.useState<string | null>(null);
  const [zoomImage, setZoomImage] = React.useState<string | null>(null);

  React.useEffect(() => {
    setSelectedOptionId(null);
    setZoomImage(null);
  }, [question?.id]);

  React.useEffect(() => {
    if (!question) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (zoomImage) setZoomImage(null);
        else onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [question, zoomImage, onClose]);

  if (!question) return null;

  const hasPassage = Boolean(question.passage && question.passage.trim().length > 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex h-[85vh] w-full max-w-5xl flex-col overflow-hidden rounded-[4px] border border-slate-700 bg-white text-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Prometric Tier-2 Olive-Green Sub-Bar */}
        <div className="min-h-9 bg-[#6d912a] text-white px-3 sm:px-4 py-1.5 flex items-center justify-between gap-2 text-xs border-b border-[#587621]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-bold shrink-0">Hasib Khan Academy</span>
            <span className="opacity-60">|</span>
            <span className="truncate">
              <span className="font-semibold opacity-90">Test:</span> {question.testTitle}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowFurigana((v) => !v)}
              className="px-2 py-0.5 rounded-[2px] border border-white/35 bg-black/20 hover:bg-black/30 text-[11px] font-bold text-white"
            >
              {showFurigana ? "ふりがな ON" : "ふりがな OFF"}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] border border-white/35 bg-black/25 hover:bg-black/40 text-[11px] font-bold text-white"
            >
              <X className="w-3.5 h-3.5" /> Close
            </button>
          </div>
        </div>

        {/* Section + Question Number Strip */}
        <div className="bg-[#f3f4f6] border-b border-slate-300 px-4 py-2 flex items-center justify-between text-xs text-slate-700">
          <span className="font-bold">
            Section: {question.sectionTitle} — Question {question.questionNumber}
          </span>
          <span className="text-[11px] text-slate-500">Exact CBT Engine View (click an option to test selection)</span>
        </div>

        {/* Main White Exam Canvas */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-white">
          {hasPassage ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:divide-x lg:divide-slate-300">
              {/* Left Pane: Passage + Audio + Image */}
              <div className="space-y-4">
                {question.audioUrl && (
                  <CbtAudioPlayer
                    src={question.audioUrl}
                    maxPlays={question.playLimit || 2}
                    questionId={`preview-${question.id}`}
                  />
                )}
                <div className="p-4 rounded-[2px] border bg-white border-slate-400 text-slate-900">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#6d912a] mb-2.5 pb-1.5 border-b border-slate-200">
                    <BookOpen className="w-4 h-4" />
                    <span>Reading Passage / Notice</span>
                  </div>
                  <div className="text-[15px] leading-relaxed whitespace-pre-line">
                    <RubyText html={sanitizeRubyHtml(question.passage)} showFurigana={showFurigana} />
                  </div>
                </div>
                {question.imageUrl && (
                  <div className="border border-slate-300 rounded-[2px] p-2 bg-white">
                    <button
                      type="button"
                      onClick={() => setZoomImage(question.imageUrl!)}
                      className="block w-full cursor-zoom-in"
                    >
                      <img
                        src={question.imageUrl}
                        alt="Question Illustration"
                        className="w-full max-h-72 object-contain mx-auto"
                      />
                    </button>
                  </div>
                )}
              </div>

              {/* Right Pane: Prompt + Rectangular Options */}
              <div className="lg:pl-6 space-y-5">
                <div className="text-[16px] sm:text-[17px] font-medium leading-loose tracking-wide">
                  <RubyText html={sanitizeRubyHtml(question.prompt)} showFurigana={showFurigana} />
                </div>
                <div className="space-y-2.5">
                  {question.options.map((opt) => {
                    const isSelected = selectedOptionId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSelectedOptionId(opt.id)}
                        className={`w-full px-4 py-3 rounded-[2px] border text-left transition-colors flex items-center gap-3 ${
                          isSelected
                            ? "bg-[#e8f4fc] border-[#2563eb] text-slate-950 ring-1 ring-[#2563eb]"
                            : "bg-white border-slate-500 text-slate-900 hover:bg-[#f4f9fe]"
                        }`}
                      >
                        <div className="flex-1">
                          {opt.imageUrl && <img src={opt.imageUrl} alt="" className="max-h-28 mb-1.5" />}
                          <div className="text-[15px] font-medium leading-relaxed">
                            <RubyText html={sanitizeRubyHtml(opt.text)} showFurigana={showFurigana} />
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-3xl space-y-5 pt-1">
              {question.audioUrl && (
                <CbtAudioPlayer
                  src={question.audioUrl}
                  maxPlays={question.playLimit || 2}
                  questionId={`preview-${question.id}`}
                />
              )}

              {question.imageUrl && (
                <div className="py-1">
                  <button
                    type="button"
                    onClick={() => setZoomImage(question.imageUrl!)}
                    className="inline-block cursor-zoom-in border border-transparent hover:border-slate-300 rounded-[2px] p-1 bg-white"
                  >
                    <img
                      src={question.imageUrl}
                      alt="Question Illustration"
                      className="max-h-64 object-contain"
                    />
                  </button>
                </div>
              )}

              {question.prompt && (
                <div className="text-[16px] sm:text-[17px] font-medium leading-loose tracking-wide">
                  <RubyText html={sanitizeRubyHtml(question.prompt)} showFurigana={showFurigana} />
                </div>
              )}

              <div className="space-y-2.5 pt-1">
                {question.options.map((opt) => {
                  const isSelected = selectedOptionId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedOptionId(opt.id)}
                      className={`w-full px-4 py-3 rounded-[2px] border text-left transition-colors flex items-center gap-3 ${
                        isSelected
                          ? "bg-[#e8f4fc] border-[#2563eb] text-slate-950 ring-1 ring-[#2563eb]"
                          : "bg-white border-slate-500 text-slate-900 hover:bg-[#f4f9fe]"
                      }`}
                    >
                      <div className="flex-1">
                        {opt.imageUrl && <img src={opt.imageUrl} alt="" className="max-h-28 mb-1.5" />}
                        <div className="text-[15px] font-medium leading-relaxed">
                          <RubyText html={opt.text} showFurigana={showFurigana} />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Prometric Black Bottom Footer Bar */}
        <div className="shrink-0 bg-[#111111] text-white h-11 px-4 flex items-center justify-between text-xs border-t border-black">
          <span className="text-slate-300">
            Question {question.questionNumber} · Prometric CBT Engine Preview
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 rounded-[2px] bg-[#6d912a] hover:bg-[#587621] text-white font-bold"
          >
            Close Preview
          </button>
        </div>
      </div>

      {zoomImage && (
        <div
          className="fixed inset-0 z-[60] bg-black/85 flex items-center justify-center p-4"
          onClick={(e) => {
            e.stopPropagation();
            setZoomImage(null);
          }}
        >
          <img src={zoomImage} alt="Zoomed" className="max-h-[90vh] max-w-[90vw] object-contain bg-white rounded" />
        </div>
      )}
    </div>
  );
}
