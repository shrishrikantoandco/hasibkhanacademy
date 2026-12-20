"use client";

import * as React from "react";
import { BookOpen, CheckCircle2, Eye, ExternalLink, FileText, X } from "lucide-react";
import { RubyText } from "@/components/quiz/ruby-text";
import { CbtAudioPlayer } from "@/components/cbt/cbt-audio-player";
import { sanitizeRubyHtml, stripHtmlTags } from "@/lib/strip-html";

export interface CbtPreviewQuestionData {
  id: string;
  questionNumber: number;
  sectionTitle: string;
  sectionInstructions?: string | null;
  testTitle: string;
  testTitleBn?: string | null;
  testTitleEn?: string | null;
  prompt: string;
  promptBn?: string | null;
  explanationBn?: string | null;
  explanationEn?: string | null;
  imageUrl?: string | null;
  audioUrl?: string | null;
  passage?: string | null;
  playLimit?: number;
  options: Array<{
    id: string;
    text: string;
    romaji?: string | null;
    bn?: string | null;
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
  const [lang, setLang] = React.useState<"bn" | "en">("bn");
  const [showFurigana, setShowFurigana] = React.useState(true);
  const [showAltPrompt, setShowAltPrompt] = React.useState(false);
  const [showStudyDetails, setShowStudyDetails] = React.useState(false);
  const [selectedOptionId, setSelectedOptionId] = React.useState<string | null>(null);
  const [zoomImage, setZoomImage] = React.useState<string | null>(null);

  React.useEffect(() => {
    setSelectedOptionId(null);
    setZoomImage(null);
    setShowAltPrompt(false);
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

  const t = (bn: string, en: string) => (lang === "bn" ? bn : en);
  const hasPassage = Boolean(question.passage && question.passage.trim().length > 0);
  const bnPromptClean = question.promptBn ? sanitizeRubyHtml(question.promptBn).trim() : "";
  const promptClean = sanitizeRubyHtml(question.prompt).trim();
  const hasTranslation = Boolean(bnPromptClean && bnPromptClean !== promptClean);
  const instructionText =
    question.sectionInstructions?.trim() ||
    t(
      "প্রশ্নটি মনোযোগ দিয়ে পড়ুন এবং সঠিক উত্তরটি নির্বাচন করুন।",
      "Read the question carefully and choose the correct answer."
    );
  const displayTestTitle =
    lang === "bn"
      ? question.testTitleBn || question.testTitle
      : question.testTitleEn || question.testTitle;

  const renderOption = (opt: CbtPreviewQuestionData["options"][number]) => {
    const isSelected = selectedOptionId === opt.id;
    const isCorrect = showStudyDetails && question.correctOptionId === opt.id;
    const romajiText = opt.romaji ? stripHtmlTags(opt.romaji).trim() : "";
    const bnText = opt.bn ? stripHtmlTags(opt.bn).trim() : "";

    return (
      <button
        key={opt.id}
        type="button"
        onClick={() => setSelectedOptionId(opt.id)}
        className={`w-full px-4 py-3 rounded-[2px] border text-left transition-colors flex items-center gap-3 ${
          isCorrect
            ? "bg-emerald-50 border-emerald-600 text-slate-950 ring-1 ring-emerald-600"
            : isSelected
            ? "bg-[#e8f4fc] border-[#2563eb] text-slate-950 ring-1 ring-[#2563eb]"
            : "bg-white border-slate-500 text-slate-900 hover:bg-[#f4f9fe]"
        }`}
      >
        <div className="flex-1">
          {opt.imageUrl && <img src={opt.imageUrl} alt="" className="max-h-28 mb-1.5" />}
          <div className="text-[15px] font-medium leading-relaxed">
            <RubyText html={sanitizeRubyHtml(opt.text)} showFurigana={showFurigana} />
          </div>
          {showStudyDetails && (romajiText || bnText) && (
            <div className="mt-1 space-y-0.5 text-xs">
              {romajiText && <div className="font-mono text-slate-500">{romajiText}</div>}
              {bnText && <div className="text-slate-600">{bnText}</div>}
            </div>
          )}
        </div>
        {isCorrect && (
          <span className="inline-flex items-center gap-1 shrink-0 text-[11px] font-bold text-emerald-700">
            <CheckCircle2 className="w-4 h-4" />
            Correct
          </span>
        )}
      </button>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-[4px] border border-slate-700 bg-white text-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Prometric Tier-2 Olive-Green Sub-Bar */}
        <div className="min-h-9 bg-[#6d912a] text-white px-3 sm:px-4 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs border-b border-[#587621]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-bold shrink-0">Hasib Khan Academy</span>
            <span className="opacity-60">|</span>
            <span className="truncate">
              <span className="font-semibold opacity-90">{t("টেস্ট", "Test")}:</span>{" "}
              {displayTestTitle}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={() => setLang((l) => (l === "bn" ? "en" : "bn"))}
              className="px-2 py-0.5 rounded-[2px] border border-white/35 bg-black/20 hover:bg-black/30 text-[11px] font-bold text-white"
            >
              {lang === "bn" ? "EN" : "বাং"}
            </button>
            <button
              type="button"
              onClick={() => setShowFurigana((v) => !v)}
              className="px-2 py-0.5 rounded-[2px] border border-white/35 bg-black/20 hover:bg-black/30 text-[11px] font-bold text-white"
            >
              {showFurigana ? "ふりがな ON" : "ふりがな OFF"}
            </button>
            <button
              type="button"
              onClick={() => setShowStudyDetails((v) => !v)}
              title="Toggle Romaji, Option Bengali, Correct Answer & Explanation (Scorecard / Review mode)"
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] border text-[11px] font-bold transition-colors ${
                showStudyDetails
                  ? "border-amber-200 bg-amber-400/25 text-white"
                  : "border-white/35 bg-black/20 hover:bg-black/30 text-white"
              }`}
            >
              <Eye className="w-3 h-3" />
              {showStudyDetails ? "Romaji / BN / Ans: ON" : "Romaji / BN / Ans: OFF"}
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
        <div className="bg-[#f3f4f6] border-b border-slate-300 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
          <span className="font-bold">
            {t("সেকশন", "Section")}: {question.sectionTitle} — {t("প্রশ্ন", "Question")} {question.questionNumber}
          </span>
          <span className="text-[11px] text-slate-500">
            {showStudyDetails
              ? "Review Mode (shows Romaji, Option BN, Correct Answer & Explanation)"
              : "Exact Live CBT Engine View (click an option to test selection)"}
          </span>
        </div>

        {/* Main White Exam Canvas */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-white">
          <div className="max-w-5xl mx-auto space-y-4">
            {/* Prometric Soft-Blue Instruction Banner */}
            <div className="px-4 py-2.5 rounded-[2px] border text-sm font-medium bg-[#e8f4fc] border-[#cbe4f7] text-slate-900">
              {instructionText}
            </div>

            {/* Prometric "Your Language" Pop-out Toggle Button */}
            {hasTranslation && (
              <div className="space-y-2">
                <button
                  type="button"
                  aria-pressed={showAltPrompt}
                  onClick={() => setShowAltPrompt((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] border text-xs font-medium transition-colors ${
                    showAltPrompt
                      ? "bg-[#e8f4fc] border-[#3b82f6] text-slate-900"
                      : "bg-white border-slate-400 text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 text-slate-500" />
                  <span>
                    {showAltPrompt
                      ? t("Your Language (বাংলা লুকান)", "Hide Your Language (BN)")
                      : t("Your Language (বাংলা)", "Your Language (BN)")}
                  </span>
                  <ExternalLink className="w-3 h-3 opacity-70" />
                </button>

                {showAltPrompt && (
                  <div className="px-4 py-2.5 rounded-[2px] border text-sm leading-relaxed bg-[#f8fafc] border-slate-300 text-slate-700 whitespace-pre-line">
                    <RubyText html={bnPromptClean} showFurigana={showFurigana} />
                  </div>
                )}
              </div>
            )}

            {hasPassage ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:divide-x lg:divide-slate-300 pt-1">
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
                      <span>{t("পাঠ্য / নোটিশ", "Reading Passage / Notice")}</span>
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
                    <RubyText html={promptClean} showFurigana={showFurigana} />
                  </div>
                  <div className="space-y-2.5">
                    {question.options.map(renderOption)}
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
                    <RubyText html={promptClean} showFurigana={showFurigana} />
                  </div>
                )}

                <div className="space-y-2.5 pt-1">
                  {question.options.map(renderOption)}
                </div>
              </div>
            )}

            {/* Review Mode: Explanation BN / EN */}
            {showStudyDetails && (question.explanationBn || question.explanationEn) && (
              <div className="mt-4 rounded-[2px] border border-emerald-200 bg-emerald-50/60 p-3.5 text-xs space-y-1.5 text-slate-800">
                <div className="font-bold text-emerald-800">Explanation</div>
                {question.explanationBn && (
                  <div className="leading-relaxed whitespace-pre-line">
                    <span className="font-semibold text-slate-600">BN: </span>
                    {stripHtmlTags(question.explanationBn)}
                  </div>
                )}
                {question.explanationEn && (
                  <div className="leading-relaxed whitespace-pre-line">
                    <span className="font-semibold text-slate-600">EN: </span>
                    {stripHtmlTags(question.explanationEn)}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Prometric Black Bottom Footer Bar */}
        <div className="shrink-0 bg-[#111111] text-white h-11 px-4 flex items-center justify-between text-xs border-t border-black">
          <span className="text-slate-300">
            {t("প্রশ্ন", "Question")} {question.questionNumber} · Prometric CBT Engine Preview
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 rounded-[2px] bg-[#6d912a] hover:bg-[#587621] text-white font-bold"
          >
            {t("প্রিভিউ বন্ধ করুন", "Close Preview")}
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
