"use client";

import * as React from "react";
import { RubyText } from "@/components/quiz/ruby-text";
import { Upload, Plus, Filter, Search, CheckCircle, Volume2, FileText, Check } from "lucide-react";

interface QuestionItem {
  id: string;
  skill: string;
  prompt: string;
  promptBn: string | null;
  audioUrl: string | null;
  marks: number;
  tags: string[];
  options: Array<{ id: string; text: string }>;
  answerKey: string | null;
  explanationBn: string | null;
  createdAt: string;
}

export function QuestionsClient({
  locale,
  initialQuestions,
}: {
  locale: string;
  initialQuestions: QuestionItem[];
}) {
  const isBn = locale === "bn";
  const [questions, setQuestions] = React.useState<QuestionItem[]>(initialQuestions);
  const [skillFilter, setSkillFilter] = React.useState("ALL");
  const [search, setSearch] = React.useState("");

  const [importModalOpen, setImportModalOpen] = React.useState(false);
  const [importJson, setImportJson] = React.useState(
    JSON.stringify(
      {
        testTitleBn: "JFT-Basic ফুল প্র্যাকটিস মক টেস্ট ০২",
        testTitleEn: "JFT-Basic Full Practice Mock Test 02",
        durationMin: 60,
        scaleTo: 250,
        passScore: 200,
        isFree: true,
        sections: [
          {
            title: "文字と語彙 (Script & Vocabulary)",
            skill: "VOCABULARY",
            instructions: "正しい答えを一つ選びなさい。",
            questions: [
              {
                prompt: "昨日、デパートで（ ）を買いました。",
                promptBn: "গতকাল ডিপার্টমেন্টাল স্টোর থেকে ( ) কিনেছি।",
                marks: 5,
                tags: ["shopping", "nouns"],
                options: [
                  { id: "1", text: "くつ", romaji: "kutsu", bn: "জুতো", isCorrect: true },
                  { id: "2", text: "あめ", romaji: "ame", bn: "বৃষ্টি / ক্যান্ডি", isCorrect: false },
                  { id: "3", text: "いぬ", romaji: "inu", bn: "কুকুর", isCorrect: false },
                  { id: "4", text: "みず", romaji: "mizu", bn: "পানি", isCorrect: false },
                ],
                explanationBn: "くつ (Kutsu) অর্থ জুতো। ডিপার্টমেন্টাল স্টোর থেকে জুতো কিনেছি।",
                explanationEn: "Kutsu means shoes. 'Yesterday, I bought shoes at the department store.'",
              },
            ],
          },
        ],
      },
      null,
      2
    )
  );
  const [importLoading, setImportLoading] = React.useState(false);
  const [importMessage, setImportMessage] = React.useState("");

  const filteredQuestions = questions.filter((q) => {
    const matchesSkill = skillFilter === "ALL" || q.skill === skillFilter;
    const matchesSearch =
      q.prompt.toLowerCase().includes(search.toLowerCase()) ||
      (q.promptBn && q.promptBn.includes(search)) ||
      q.tags.some((t) => t.includes(search));
    return matchesSkill && matchesSearch;
  });

  const handleImport = async () => {
    setImportLoading(true);
    setImportMessage("");

    try {
      const parsed = JSON.parse(importJson);
      const res = await fetch("/api/admin/questions/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Import failed");
      }

      setImportMessage(data.message || "Imported successfully!");
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (err: unknown) {
      const error = err as Error;
      alert(`Import error: ${error.message}`);
    } finally {
      setImportLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[var(--foreground)]">
            {isBn ? "প্রশ্ন ব্যাংক ও টেস্ট ইমপোর্ট" : "Question Bank & Test Importer"}
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
            {isBn
              ? "JFT পরীক্ষার কাঞ্জি, শব্দ ও অডিও প্রশ্ন দেখুন অথবা JSON দিয়ে পুরো টেস্ট একসাথে ইমপোর্ট করুন।"
              : "Review question inventory or import complete multi-section mock exams via JSON."}
          </p>
        </div>

        <button
          onClick={() => setImportModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-xs font-bold shadow hover:opacity-95"
        >
          <Upload className="w-4 h-4" />
          <span>{isBn ? "JSON দিয়ে টেস্ট ইমপোর্ট" : "Import Test JSON"}</span>
        </button>
      </div>

      {/* Filter and Search */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 text-[var(--muted-foreground)] absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isBn ? "প্রশ্ন বা ট্যাগ খুঁজুন..." : "Search prompt or tag..."}
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)]"
          />
        </div>

        <select
          value={skillFilter}
          onChange={(e) => setSkillFilter(e.target.value)}
          className="px-3 py-1.5 text-xs rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)]"
        >
          <option value="ALL">All Skills (সকল দক্ষতা)</option>
          <option value="VOCABULARY">Vocabulary (文字・語彙)</option>
          <option value="KANJI">Kanji (漢字)</option>
          <option value="CONVERSATION">Conversation (会話)</option>
          <option value="LISTENING">Listening (聴解)</option>
          <option value="READING">Reading (読解)</option>
        </select>
      </div>

      {/* Questions list */}
      <div className="space-y-4">
        {filteredQuestions.map((q, idx) => (
          <div
            key={q.id}
            className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-3 shadow-sm"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-[var(--primary-tint)] text-[var(--primary)]">
                  {q.skill}
                </span>
                {q.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[var(--surface-muted)] text-[var(--muted-foreground)]"
                  >
                    #{tag}
                  </span>
                ))}
              </div>

              <span className="text-xs font-bold text-[var(--muted-foreground)]">
                {q.marks} {isBn ? "নম্বর" : "Marks"}
              </span>
            </div>

            {/* Prompt with Ruby */}
            <div className="text-[var(--foreground)] text-base font-medium">
              <RubyText html={q.prompt} />
              {q.promptBn && (
                <p className="text-xs text-[var(--muted-foreground)] italic mt-1">
                  ({q.promptBn})
                </p>
              )}
            </div>

            {/* Audio URL indicator */}
            {q.audioUrl && (
              <div className="flex items-center gap-1.5 text-xs text-emerald-600 font-semibold">
                <Volume2 className="w-3.5 h-3.5" />
                <span>Audio: {q.audioUrl}</span>
              </div>
            )}

            {/* Options */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs">
              {q.options.map((opt) => {
                const isCorrect = q.answerKey === opt.id;
                return (
                  <div
                    key={opt.id}
                    className={`p-2 rounded-lg border flex items-center justify-between ${
                      isCorrect
                        ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300 font-bold"
                        : "border-[var(--border)] bg-[var(--background)] text-[var(--foreground)]"
                    }`}
                  >
                    <span>{opt.id}. {opt.text}</span>
                    {isCorrect && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                  </div>
                );
              })}
            </div>

            {/* Explanation */}
            {q.explanationBn && (
              <p className="text-[11px] text-[var(--muted-foreground)] pt-1 border-t border-[var(--border)]">
                <strong>ব্যাখ্যা:</strong> {q.explanationBn}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* JSON Import Modal */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-[var(--foreground)]">
              {isBn ? "JSON দিয়ে টেস্ট ইমপোর্ট" : "Bulk JSON Exam Importer"}
            </h3>

            <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
              {isBn
                ? "নিচের ফরম্যাটে টেস্টের JSON পেস্ট করুন। সব প্রশ্ন, সেকশন, প্যাসেজ ও অডিও লিংক অটোমেটিক সেভ হয়ে যাবে।"
                : "Paste the test JSON payload. The system validates and registers test sections, questions, and media links."}
            </p>

            {importMessage && (
              <div className="p-3 rounded-lg bg-emerald-500/10 text-emerald-700 text-xs font-bold flex items-center gap-2">
                <CheckCircle className="w-4 h-4" />
                <span>{importMessage}</span>
              </div>
            )}

            <textarea
              rows={14}
              value={importJson}
              onChange={(e) => setImportJson(e.target.value)}
              className="w-full p-3 text-xs font-mono rounded-xl border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
            />

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border)]">
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-[var(--border)] text-xs font-bold text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
              >
                {isBn ? "বাতিল" : "Cancel"}
              </button>
              <button
                type="button"
                disabled={importLoading}
                onClick={handleImport}
                className="px-5 py-2 rounded-lg bg-[var(--primary)] text-white text-xs font-bold shadow hover:opacity-95 disabled:opacity-50"
              >
                {importLoading ? "ইমপোর্ট হচ্ছে..." : (isBn ? "টেস্ট ইমপোর্ট করুন" : "Import Now")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
