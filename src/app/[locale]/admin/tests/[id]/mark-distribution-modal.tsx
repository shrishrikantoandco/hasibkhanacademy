"use client";

import * as React from "react";
import {
  Calculator,
  Check,
  ChevronDown,
  ChevronRight,
  Equal,
  Layers,
  Loader2,
  Scale,
  X,
} from "lucide-react";
import {
  distributeAcrossAllQuestions,
  distributeAcrossSectionsEqually,
  distributeSectionTotal,
  roundMarks,
} from "@/lib/mark-distribution";
import { stripHtmlTags } from "@/lib/strip-html";
import { apiRequest, type TestPayload } from "./inline-editor-types";

interface MarkDistributionModalProps {
  open: boolean;
  test: TestPayload;
  onClose: () => void;
  onApplied: (next: {
    marksByTqId: Record<string, number>;
    scaleTo: number;
    passScore: number;
  }) => void;
}

export function MarkDistributionModal({
  open,
  test,
  onClose,
  onApplied,
}: MarkDistributionModalProps) {
  const [marksMap, setMarksMap] = React.useState<Record<string, number>>({});
  const [scaleTo, setScaleTo] = React.useState<number>(test.scaleTo);
  const [passScore, setPassScore] = React.useState<number>(test.passScore);
  const [uniformInput, setUniformInput] = React.useState<string>("5");
  const [expandedSections, setExpandedSections] = React.useState<Record<string, boolean>>({});
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    const initial: Record<string, number> = {};
    for (const sec of test.sections) {
      for (const tq of sec.questions) {
        initial[tq.testQuestionId] = Number(tq.marks ?? 0);
      }
    }
    setMarksMap(initial);
    setScaleTo(test.scaleTo);
    setPassScore(test.passScore);
    setError(null);
  }, [open, test]);

  const distributionSections = React.useMemo(
    () =>
      test.sections.map((sec) => ({
        id: sec.id,
        questionIds: sec.questions.map((q) => q.testQuestionId),
      })),
    [test.sections]
  );

  const totalQuestions = React.useMemo(
    () => test.sections.reduce((acc, s) => acc + s.questions.length, 0),
    [test.sections]
  );

  const allocatedTotal = React.useMemo(() => {
    const sum = Object.values(marksMap).reduce((acc, m) => acc + (Number.isFinite(m) ? m : 0), 0);
    return Math.round(sum * 100) / 100;
  }, [marksMap]);

  const diff = Math.round((allocatedTotal - scaleTo) * 100) / 100;
  const passPct = scaleTo > 0 ? Math.round((passScore / scaleTo) * 100) : 0;

  if (!open) return null;

  const handleEqualAll = () => {
    const next = distributeAcrossAllQuestions(distributionSections, scaleTo);
    setMarksMap((prev) => ({ ...prev, ...next }));
  };

  const handleEqualSections = () => {
    const next = distributeAcrossSectionsEqually(distributionSections, scaleTo);
    setMarksMap((prev) => ({ ...prev, ...next }));
  };

  const handleApplyUniform = () => {
    const val = roundMarks(Number(uniformInput));
    const next: Record<string, number> = {};
    for (const sec of test.sections) {
      for (const tq of sec.questions) {
        next[tq.testQuestionId] = val;
      }
    }
    setMarksMap(next);
  };

  const handleSectionTotalChange = (sectionId: string, targetTotal: number) => {
    const sec = test.sections.find((s) => s.id === sectionId);
    if (!sec || sec.questions.length === 0) return;
    const next = distributeSectionTotal(
      sec.questions.map((q) => q.testQuestionId),
      targetTotal
    );
    setMarksMap((prev) => ({ ...prev, ...next }));
  };

  const handleSectionUniformChange = (sectionId: string, perQuestionMark: number) => {
    const sec = test.sections.find((s) => s.id === sectionId);
    if (!sec) return;
    const val = roundMarks(perQuestionMark);
    setMarksMap((prev) => {
      const next = { ...prev };
      for (const q of sec.questions) {
        next[q.testQuestionId] = val;
      }
      return next;
    });
  };

  const handleMatchScaleToAllocated = () => {
    const nextScale = Math.max(1, Math.round(allocatedTotal));
    setScaleTo(nextScale);
    if (passScore > nextScale) {
      setPassScore(Math.round(nextScale * 0.8));
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const updates = Object.entries(marksMap).map(([testQuestionId, marks]) => ({
        testQuestionId,
        marks: roundMarks(marks),
      }));
      await apiRequest(`/api/admin/tests/${test.id}/marks`, {
        method: "PATCH",
        body: JSON.stringify({
          updates,
          scaleTo: Math.max(1, Math.round(scaleTo)),
          passScore: Math.max(0, Math.round(passScore)),
        }),
      });
      onApplied({
        marksByTqId: marksMap,
        scaleTo: Math.max(1, Math.round(scaleTo)),
        passScore: Math.max(0, Math.round(passScore)),
      });
      onClose();
    } catch (err: unknown) {
      setError((err as Error).message || "Failed to save mark distribution");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-[4px] border border-slate-300 bg-white text-slate-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#111111] text-white px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-[#93c53a]" />
            <h2 className="text-sm font-bold">Flexible Mark Distribution</h2>
            <span className="text-[11px] text-white/65 font-mono">
              ({test.sections.length} sections · {totalQuestions} questions)
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-[2px] text-white/70 hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Budget Summary Bar */}
        <div className="bg-[#f4f7f0] border-b border-slate-200 px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div>
              <div className="text-[10px] font-bold uppercase text-slate-500">Allocated Total</div>
              <div className="text-base font-black text-slate-900 font-mono">{allocatedTotal}</div>
            </div>

            <div className="h-7 w-px bg-slate-300" />

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500">Scale To</label>
              <input
                type="number"
                min={1}
                max={10000}
                value={scaleTo}
                onChange={(e) => setScaleTo(Math.max(1, Number(e.target.value) || 1))}
                className="w-20 h-7 px-2 rounded-[2px] border border-slate-300 bg-white font-mono text-xs font-bold"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500">
                Pass Score ({passPct}%)
              </label>
              <input
                type="number"
                min={0}
                max={10000}
                value={passScore}
                onChange={(e) => setPassScore(Math.max(0, Number(e.target.value) || 0))}
                className="w-20 h-7 px-2 rounded-[2px] border border-slate-300 bg-white font-mono text-xs font-bold"
              />
            </div>

            <div>
              <div className="text-[10px] font-bold uppercase text-slate-500">Status</div>
              {Math.abs(diff) < 0.01 ? (
                <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                  <Check className="w-3.5 h-3.5" /> Exact match
                </span>
              ) : (
                <span
                  className={`font-bold font-mono ${
                    diff > 0 ? "text-amber-700" : "text-rose-700"
                  }`}
                >
                  {diff > 0 ? `+${diff} over` : `${Math.abs(diff)} remaining`}
                </span>
              )}
            </div>
          </div>

          {Math.abs(diff) >= 0.01 && allocatedTotal > 0 && (
            <button
              type="button"
              onClick={handleMatchScaleToAllocated}
              className="px-2.5 py-1.5 rounded-[2px] border border-[#6d912a] text-[#4b6819] hover:bg-[#6d912a] hover:text-white text-xs font-bold transition-colors"
            >
              Match Scale to {Math.round(allocatedTotal)}
            </button>
          )}
        </div>

        {/* Quick Distribution Presets */}
        <div className="px-5 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase text-slate-500 mr-1">
            Auto-Distribute:
          </span>
          <button
            type="button"
            disabled={totalQuestions === 0}
            onClick={handleEqualAll}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[2px] border border-slate-300 bg-white hover:bg-[#e8f4fc] hover:border-sky-400 text-xs font-bold text-slate-800 disabled:opacity-40"
          >
            <Equal className="w-3.5 h-3.5 text-[#6d912a]" />
            Equal per Question ({scaleTo} ÷ {totalQuestions || 1})
          </button>

          <button
            type="button"
            disabled={test.sections.length === 0}
            onClick={handleEqualSections}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[2px] border border-slate-300 bg-white hover:bg-[#e8f4fc] hover:border-sky-400 text-xs font-bold text-slate-800 disabled:opacity-40"
          >
            <Layers className="w-3.5 h-3.5 text-[#6d912a]" />
            Equal per Section
          </button>

          <div className="flex items-center gap-1 ml-auto">
            <span className="text-[11px] text-slate-500 font-semibold">Set all to:</span>
            <input
              type="number"
              min={0}
              max={999.99}
              step="0.5"
              value={uniformInput}
              onChange={(e) => setUniformInput(e.target.value)}
              className="w-16 h-7 px-2 rounded-[2px] border border-slate-300 bg-white text-xs font-mono font-bold"
            />
            <button
              type="button"
              onClick={handleApplyUniform}
              className="inline-flex items-center gap-1 px-2.5 h-7 rounded-[2px] bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold"
            >
              <Calculator className="w-3 h-3" />
              Apply
            </button>
          </div>
        </div>

        {/* Section-by-Section Controls */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {test.sections.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              Add sections and questions first to distribute marks.
            </div>
          ) : (
            test.sections.map((sec, sIdx) => {
              const secTotal =
                Math.round(
                  sec.questions.reduce(
                    (acc, q) => acc + (marksMap[q.testQuestionId] ?? 0),
                    0
                  ) * 100
                ) / 100;
              const isExpanded = Boolean(expandedSections[sec.id]);
              const avgPerQ =
                sec.questions.length > 0
                  ? Math.round((secTotal / sec.questions.length) * 100) / 100
                  : 0;

              return (
                <div
                  key={sec.id}
                  className="rounded-[3px] border border-slate-300 bg-white overflow-hidden"
                >
                  <div className="px-3.5 py-2.5 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSections((prev) => ({ ...prev, [sec.id]: !prev[sec.id] }))
                      }
                      className="flex items-center gap-2 text-left min-w-0 flex-1"
                    >
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">
                          {sIdx + 1}. {sec.title}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {sec.questions.length} questions · avg {avgPerQ} pts/q
                        </div>
                      </div>
                    </button>

                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <label className="flex items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-slate-600">
                          Section Total:
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={9999}
                          step="1"
                          value={secTotal}
                          disabled={sec.questions.length === 0}
                          onChange={(e) =>
                            handleSectionTotalChange(sec.id, Number(e.target.value) || 0)
                          }
                          className="w-20 h-7 px-2 rounded-[2px] border border-slate-300 bg-white font-mono text-xs font-bold text-right"
                        />
                      </label>

                      <label className="flex items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-slate-600">Each Q:</span>
                        <input
                          type="number"
                          min={0}
                          max={999.99}
                          step="0.5"
                          placeholder={String(avgPerQ)}
                          disabled={sec.questions.length === 0}
                          onBlur={(e) => {
                            if (e.target.value !== "") {
                              handleSectionUniformChange(sec.id, Number(e.target.value));
                              e.target.value = "";
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && e.currentTarget.value !== "") {
                              handleSectionUniformChange(sec.id, Number(e.currentTarget.value));
                              e.currentTarget.value = "";
                            }
                          }}
                          className="w-16 h-7 px-2 rounded-[2px] border border-slate-300 bg-white font-mono text-xs text-right"
                          title="Type a mark per question and press Enter"
                        />
                      </label>
                    </div>
                  </div>

                  {isExpanded && sec.questions.length > 0 && (
                    <div className="divide-y divide-slate-200 border-t border-slate-200">
                      {sec.questions.map((tq, qIdx) => {
                        const snippet = stripHtmlTags(tq.question.prompt).slice(0, 80);
                        return (
                          <div
                            key={tq.testQuestionId}
                            className="px-4 py-2 flex items-center justify-between gap-3 text-xs hover:bg-slate-50/70"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="w-6 h-5 rounded-[2px] bg-slate-100 border border-slate-300 text-[10px] font-mono font-bold flex items-center justify-center shrink-0">
                                {qIdx + 1}
                              </span>
                              <span className="truncate text-slate-700">
                                {snippet || <em className="text-slate-400">Empty prompt</em>}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <input
                                type="number"
                                min={0}
                                max={999.99}
                                step="0.25"
                                value={marksMap[tq.testQuestionId] ?? 0}
                                onChange={(e) => {
                                  const val = roundMarks(Number(e.target.value));
                                  setMarksMap((prev) => ({
                                    ...prev,
                                    [tq.testQuestionId]: val,
                                  }));
                                }}
                                className="w-20 h-7 px-2 rounded-[2px] border border-slate-300 bg-white font-mono text-xs font-bold text-right"
                              />
                              <span className="text-[11px] text-slate-500">pts</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <div className="text-xs text-rose-600 font-semibold truncate">{error}</div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-[2px] border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[2px] bg-[#6d912a] hover:bg-[#7ba232] text-white text-xs font-bold disabled:opacity-50"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Apply Mark Distribution
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
