"use client";

import * as React from "react";
import { Link } from "@/i18n/routing";
import {
  ArrowLeft,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Copy,
  Sparkles,
  AlertCircle,
  Check,
  ImageIcon,
  Music2,
  X,
  Loader2,
  BarChart3,
  Search,
  MoreHorizontal,
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Eye,
} from "lucide-react";
import { InlineField } from "./inline-field";
import { stripHtmlTags } from "@/lib/strip-html";
import {
  CbtPreviewQuestionData,
  CbtQuestionPreviewModal,
} from "@/components/cbt/cbt-question-preview-modal";
import {
  apiRequest,
  buildPublishChecklist,
  ChecklistIssue,
  CourseOption,
  getQuestionIssues,
  Question,
  Section,
  SKILLS,
  TestPayload,
  TestQuestion,
} from "./inline-editor-types";

type SharedChoice = "all" | "detach";

type QuestionMutationPayload = {
  tq: TestQuestion;
  detach: boolean;
};

export function TestEditorClient({
  locale,
  initialTest,
  courses,
}: {
  locale: string;
  initialTest: TestPayload;
  courses: CourseOption[];
}) {
  const isBn = locale === "bn";
  const [test, setTest] = React.useState<TestPayload>(initialTest);
  const testRef = React.useRef<TestPayload>(initialTest);
  React.useEffect(() => {
    testRef.current = test;
  }, [test]);

  // Save status tracking (per-item, never reloads whole test)
  const [pendingSaves, setPendingSaves] = React.useState(0);
  const [hasSavedOnce, setHasSavedOnce] = React.useState(false);
  const [globalSaveError, setGlobalSaveError] = React.useState<string | null>(null);
  const [questionErrors, setQuestionErrors] = React.useState<Record<string, string>>({});
  const retryMapRef = React.useRef<Map<string, () => Promise<void>>>(new Map());

  // UI popovers & state
  const [search, setSearch] = React.useState("");
  const [showNav, setShowNav] = React.useState(true);
  const [openChip, setOpenChip] = React.useState<string | null>(null);
  const [openMoreTqId, setOpenMoreTqId] = React.useState<string | null>(null);
  const [openSectionPopover, setOpenSectionPopover] = React.useState<string | null>(null);
  const [openQuestionChip, setOpenQuestionChip] = React.useState<string | null>(null);
  const [autoEditId, setAutoEditId] = React.useState<string | null>(null);
  const [highlightedTqId, setHighlightedTqId] = React.useState<string | null>(null);
  const [uploadingKey, setUploadingKey] = React.useState<string | null>(null);
  const [aiBusyKey, setAiBusyKey] = React.useState<string | null>(null);
  const [previewQuestion, setPreviewQuestion] = React.useState<CbtPreviewQuestionData | null>(null);

  // Publish checklist
  const [checklistIssues, setChecklistIssues] = React.useState<ChecklistIssue[] | null>(null);

  // Shared question safety: remember choice per question.id in this session
  const sharedChoiceRef = React.useRef<Map<string, SharedChoice>>(new Map());
  const [sharedPromptTqId, setSharedPromptTqId] = React.useState<string | null>(null);

  // Close popovers on outside click
  React.useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("[data-popover-root]")) return;
      setOpenChip(null);
      setOpenMoreTqId(null);
      setOpenSectionPopover(null);
      setOpenQuestionChip(null);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const trackSaveRef = React.useRef<(key: string, fn: () => Promise<void>, tqId?: string) => Promise<void>>(
    async () => {}
  );

  const trackSave = React.useCallback(async (key: string, fn: () => Promise<void>, tqId?: string) => {
    setPendingSaves((c) => c + 1);
    setGlobalSaveError(null);
    if (tqId) {
      setQuestionErrors((prev) => {
        if (!prev[tqId]) return prev;
        const next = { ...prev };
        delete next[tqId];
        return next;
      });
    }
    try {
      await fn();
      retryMapRef.current.delete(key);
      setHasSavedOnce(true);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Save failed";
      setGlobalSaveError(message);
      if (tqId) {
        setQuestionErrors((prev) => ({ ...prev, [tqId]: message }));
      }
      retryMapRef.current.set(key, () => trackSaveRef.current(key, fn, tqId));
    } finally {
      setPendingSaves((c) => Math.max(0, c - 1));
    }
  }, []);

  React.useEffect(() => {
    trackSaveRef.current = trackSave;
  }, [trackSave]);

  const retryAllFailed = async () => {
    const entries = Array.from(retryMapRef.current.values());
    for (const fn of entries) {
      await fn();
    }
  };

  // --- Test Settings PATCH ---
  const patchTestFields = React.useCallback(
    (patch: Partial<TestPayload>, rollbackFields?: Partial<TestPayload>) => {
      const prevSnapshot = testRef.current;
      setTest((prev) => ({ ...prev, ...patch }));
      void trackSave("test-settings", async () => {
        try {
          await apiRequest(`/api/admin/tests/${prevSnapshot.id}`, {
            method: "PATCH",
            body: JSON.stringify(patch),
          });
        } catch (err) {
          if (rollbackFields) {
            setTest((prev) => ({ ...prev, ...rollbackFields }));
          }
          throw err;
        }
      });
    },
    [trackSave]
  );

  const attemptPublishTest = (ignoreWarnings = false) => {
    const issues = buildPublishChecklist(testRef.current);
    const errors = issues.filter((i) => i.severity === "error");
    const warnings = issues.filter((i) => i.severity === "warning");

    if (errors.length > 0 || (!ignoreWarnings && warnings.length > 0)) {
      setChecklistIssues(issues);
      setOpenChip(null);
      return;
    }

    setChecklistIssues(null);
    setOpenChip(null);
    patchTestFields({ status: "PUBLISHED" }, { status: testRef.current.status });
  };

  // --- Section Mutations ---
  const updateLocalSection = (sectionId: string, fn: (s: Section) => Section) => {
    setTest((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.id === sectionId ? fn(s) : s)),
    }));
  };

  const patchSectionFields = (
    section: Section,
    patch: { title?: string; skill?: string | null; instructions?: string | null; applySkillToQuestions?: boolean; applyMarksToQuestions?: number }
  ) => {
    const prevSection = section;
    updateLocalSection(section.id, (s) => {
      let nextQuestions = s.questions;
      if (patch.applySkillToQuestions && patch.skill) {
        nextQuestions = nextQuestions.map((tq) => ({
          ...tq,
          question: { ...tq.question, skill: patch.skill as string },
        }));
      }
      if (patch.applyMarksToQuestions !== undefined) {
        nextQuestions = nextQuestions.map((tq) => ({
          ...tq,
          marks: patch.applyMarksToQuestions as number,
        }));
      }
      return {
        ...s,
        ...(patch.title !== undefined ? { title: patch.title } : {}),
        ...(patch.skill !== undefined ? { skill: patch.skill } : {}),
        ...(patch.instructions !== undefined ? { instructions: patch.instructions } : {}),
        questions: nextQuestions,
      };
    });

    void trackSave(`section-${section.id}`, async () => {
      try {
        await apiRequest(`/api/admin/tests/${test.id}/sections/${section.id}`, {
          method: "PATCH",
          body: JSON.stringify(patch),
        });
      } catch (err) {
        updateLocalSection(section.id, () => prevSection);
        throw err;
      }
    });
  };

  const addSection = async () => {
    const title = `Section ${test.sections.length + 1}`;
    await trackSave("add-section", async () => {
      const data = await apiRequest<{ section: { id: string; testId: string; title: string; order: number; skill: string | null; instructions: string | null } }>(
        `/api/admin/tests/${test.id}/sections`,
        { method: "POST", body: JSON.stringify({ title }) }
      );
      const newSec: Section = { ...data.section, questions: [] };
      setTest((prev) => ({ ...prev, sections: [...prev.sections, newSec] }));
      setAutoEditId(`sec-title-${newSec.id}`);
    });
  };

  const deleteSection = async (section: Section) => {
    if (!confirm(isBn ? "এই সেকশন এবং এর প্রশ্ন লিংক মুছে যাবে। চালিয়ে যাবেন?" : "Delete this section and its question links?")) return;
    const prevSections = testRef.current.sections;
    setTest((prev) => ({ ...prev, sections: prev.sections.filter((s) => s.id !== section.id) }));
    await trackSave(`del-sec-${section.id}`, async () => {
      try {
        await apiRequest(`/api/admin/tests/${test.id}/sections/${section.id}`, { method: "DELETE" });
      } catch (err) {
        setTest((prev) => ({ ...prev, sections: prevSections }));
        throw err;
      }
    });
  };

  const moveSection = async (idx: number, dir: -1 | 1) => {
    const arr = [...testRef.current.sections];
    const j = idx + dir;
    if (j < 0 || j >= arr.length) return;
    const prevSections = [...arr];
    [arr[idx], arr[j]] = [arr[j], arr[idx]];
    setTest((prev) => ({ ...prev, sections: arr.map((s, i) => ({ ...s, order: i + 1 })) }));
    await trackSave("reorder-sections", async () => {
      try {
        await apiRequest(`/api/admin/tests/${test.id}/sections/reorder`, {
          method: "POST",
          body: JSON.stringify({ sectionIds: arr.map((s) => s.id) }),
        });
      } catch (err) {
        setTest((prev) => ({ ...prev, sections: prevSections }));
        throw err;
      }
    });
  };

  // --- Question Mutations ---
  const updateLocalQuestion = (sectionId: string, tqId: string, fn: (tq: TestQuestion) => TestQuestion) => {
    updateLocalSection(sectionId, (s) => ({
      ...s,
      questions: s.questions.map((q) => (q.testQuestionId === tqId ? fn(q) : q)),
    }));
  };

  // Check shared safety before mutating a question
  const ensureSharedChoice = React.useCallback((tq: TestQuestion): SharedChoice | null => {
    if (tq.question.usageCount <= 1) return "all";
    const remembered = sharedChoiceRef.current.get(tq.question.id);
    if (remembered) return remembered;
    setSharedPromptTqId(tq.testQuestionId);
    return null;
  }, []);

  const persistQuestion = React.useCallback(
    async ({ tq, detach }: QuestionMutationPayload, prevSnapshot?: TestQuestion) => {
      const q = tq.question;
      await trackSave(
        `q-${tq.testQuestionId}`,
        async () => {
          try {
            const res = await apiRequest<{ questionId: string; detached: boolean }>(
              `/api/admin/tests/${testRef.current.id}/questions/${q.id}`,
              {
                method: "PATCH",
                body: JSON.stringify({
                  detach,
                  testQuestionId: tq.testQuestionId,
                  marks: tq.marks,
                  group: q.group
                    ? {
                        kind: q.group.kind,
                        passage: q.group.passage,
                        mediaUrl: q.group.mediaUrl,
                        playLimit: q.group.playLimit,
                        transcripts: q.group.transcripts,
                      }
                    : null,
                  question: {
                    prompt: q.prompt,
                    promptBn: q.promptBn,
                    imageUrl: q.imageUrl,
                    audioUrl: q.audioUrl,
                    skill: q.skill,
                    type: q.type,
                    status: q.status,
                    difficulty: q.difficulty,
                    tags: q.tags,
                    defaultMarks: q.defaultMarks,
                    content: q.content,
                    answerKey: q.answerKey,
                    explanationBn: q.explanationBn,
                    explanationEn: q.explanationEn,
                  },
                }),
              }
            );
            if (res.detached && res.questionId && res.questionId !== q.id) {
              sharedChoiceRef.current.set(res.questionId, "all");
              updateLocalQuestion(tq.sectionId, tq.testQuestionId, (curr) => ({
                ...curr,
                question: { ...curr.question, id: res.questionId, usageCount: 1 },
              }));
            }
          } catch (err) {
            if (prevSnapshot) {
              updateLocalQuestion(tq.sectionId, tq.testQuestionId, () => prevSnapshot);
            }
            throw err;
          }
        },
        tq.testQuestionId
      );
    },
    [trackSave]
  );

  const mutateAndSaveQuestion = React.useCallback(
    (tq: TestQuestion, mutator: (curr: TestQuestion) => TestQuestion, skipSharedCheck = false): void => {
      let detach = false;
      if (!skipSharedCheck) {
        const choice = ensureSharedChoice(tq);
        if (!choice) return;
        detach = choice === "detach";
      }
      const nextTq = mutator(tq);
      updateLocalQuestion(tq.sectionId, tq.testQuestionId, () => nextTq);
      void persistQuestion({ tq: nextTq, detach }, tq);
    },
    [ensureSharedChoice, persistQuestion]
  );

  const addQuestion = async (section: Section) => {
    await trackSave(`add-q-${section.id}`, async () => {
      const data = await apiRequest<{ testQuestion: TestQuestion }>(
        `/api/admin/tests/${test.id}/sections/${section.id}/questions`,
        {
          method: "POST",
          body: JSON.stringify({
            question: {
              prompt: "",
              promptBn: "",
              skill: section.skill || "VOCABULARY",
              type: "MCQ_SINGLE",
              status: "DRAFT",
              difficulty: 1,
              tags: [],
              defaultMarks: 1,
              content: {
                options: [
                  { id: "1", text: "" },
                  { id: "2", text: "" },
                  { id: "3", text: "" },
                  { id: "4", text: "" },
                ],
              },
              answerKey: { correctOptionId: null },
              explanationBn: "",
              explanationEn: "",
            },
            marks: 1,
          }),
        }
      );
      updateLocalSection(section.id, (s) => ({
        ...s,
        questions: [...s.questions, data.testQuestion],
      }));
      setAutoEditId(`q-prompt-${data.testQuestion.testQuestionId}`);
    });
  };

  const duplicateQuestion = async (section: Section, tq: TestQuestion) => {
    const q = tq.question;
    await trackSave(`dup-q-${tq.testQuestionId}`, async () => {
      const data = await apiRequest<{ testQuestion: TestQuestion }>(
        `/api/admin/tests/${test.id}/sections/${section.id}/questions`,
        {
          method: "POST",
          body: JSON.stringify({
            afterTestQuestionId: tq.testQuestionId,
            marks: tq.marks,
            group: q.group
              ? {
                  kind: q.group.kind,
                  passage: q.group.passage,
                  mediaUrl: q.group.mediaUrl,
                  playLimit: q.group.playLimit,
                  transcripts: q.group.transcripts,
                }
              : null,
            question: {
              prompt: q.prompt,
              promptBn: q.promptBn,
              imageUrl: q.imageUrl,
              audioUrl: q.audioUrl,
              skill: q.skill,
              type: q.type,
              status: q.status,
              difficulty: q.difficulty,
              tags: q.tags,
              defaultMarks: q.defaultMarks,
              content: q.content,
              answerKey: q.answerKey,
              explanationBn: q.explanationBn,
              explanationEn: q.explanationEn,
            },
          }),
        }
      );
      updateLocalSection(section.id, (s) => {
        const idx = s.questions.findIndex((x) => x.testQuestionId === tq.testQuestionId);
        const next = [...s.questions];
        next.splice(idx + 1, 0, data.testQuestion);
        return { ...s, questions: next.map((item, i) => ({ ...item, order: i + 1 })) };
      });
    });
  };

  const deleteQuestion = async (sectionId: string, tq: TestQuestion) => {
    const prevSection = testRef.current.sections.find((s) => s.id === sectionId);
    updateLocalSection(sectionId, (s) => ({
      ...s,
      questions: s.questions.filter((x) => x.testQuestionId !== tq.testQuestionId),
    }));
    await trackSave(`del-q-${tq.testQuestionId}`, async () => {
      try {
        await apiRequest(`/api/admin/tests/${test.id}/test-questions/${tq.testQuestionId}`, {
          method: "DELETE",
          body: JSON.stringify({ deleteQuestionIfUnused: false }),
        });
      } catch (err) {
        if (prevSection) updateLocalSection(sectionId, () => prevSection);
        throw err;
      }
    });
  };

  const moveQuestion = async (section: Section, idx: number, dir: -1 | 1) => {
    const arr = [...section.questions];
    const j = idx + dir;
    if (j < 0 || j >= arr.length) return;
    const prevQuestions = [...arr];
    [arr[idx], arr[j]] = [arr[j], arr[idx]];
    updateLocalSection(section.id, (s) => ({
      ...s,
      questions: arr.map((item, i) => ({ ...item, order: i + 1 })),
    }));
    await trackSave(`reorder-q-${section.id}`, async () => {
      try {
        await apiRequest(`/api/admin/tests/${test.id}/sections/${section.id}/reorder-questions`, {
          method: "POST",
          body: JSON.stringify({ testQuestionIds: arr.map((q) => q.testQuestionId) }),
        });
      } catch (err) {
        updateLocalSection(section.id, (s) => ({ ...s, questions: prevQuestions }));
        throw err;
      }
    });
  };

  const uploadMedia = async (file: File, purpose: string, key: string) => {
    setUploadingKey(key);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("purpose", purpose);
      fd.append("folder", "hasib-khan-academy/tests");
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || "Upload failed");
      return data.url as string;
    } finally {
      setUploadingKey(null);
    }
  };

  const runAi = async (key: string, task: string, input: Record<string, unknown>) => {
    setAiBusyKey(key);
    try {
      const data = await apiRequest<{ json?: Record<string, unknown> }>("/api/admin/ai/generate", {
        method: "POST",
        body: JSON.stringify({ task, input }),
      });
      return data.json || {};
    } finally {
      setAiBusyKey(null);
    }
  };

  const jumpToQuestion = (tqId: string) => {
    const el = document.getElementById(`q-${tqId}`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setHighlightedTqId(tqId);
    window.setTimeout(() => {
      setHighlightedTqId((curr) => (curr === tqId ? null : curr));
    }, 1800);
  };

  // Derived totals & search matches
  const flatQuestions = React.useMemo(() => {
    const list: Array<{ tq: TestQuestion; globalNum: number; section: Section; incomplete: boolean }> = [];
    let n = 0;
    for (const sec of test.sections) {
      for (const tq of sec.questions) {
        n += 1;
        list.push({
          tq,
          globalNum: n,
          section: sec,
          incomplete: getQuestionIssues(tq.question).length > 0,
        });
      }
    }
    return list;
  }, [test.sections]);

  const globalNumMap = React.useMemo(() => {
    const m = new Map<string, number>();
    for (const item of flatQuestions) {
      m.set(item.tq.testQuestionId, item.globalNum);
    }
    return m;
  }, [flatQuestions]);

  const totalQuestions = flatQuestions.length;
  const totalMarks = flatQuestions.reduce((acc, item) => acc + Number(item.tq.marks || 0), 0);
  const searchLower = search.trim().toLowerCase();

  const matchesSearch = React.useCallback(
    (q: Question) => {
      if (!searchLower) return false;
      return (
        q.prompt.toLowerCase().includes(searchLower) ||
        (q.promptBn || "").toLowerCase().includes(searchLower) ||
        q.tags.some((t) => t.toLowerCase().includes(searchLower)) ||
        q.content.options.some((o) => o.text.toLowerCase().includes(searchLower))
      );
    },
    [searchLower]
  );

  const matchedIds = React.useMemo(
    () => (searchLower ? flatQuestions.filter((x) => matchesSearch(x.tq.question)).map((x) => x.tq.testQuestionId) : []),
    [searchLower, flatQuestions, matchesSearch]
  );

  return (
    <div data-inline-editor-root className="min-h-screen pb-24">
      {/* Slim Sticky Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href="/admin/tests"
              className="rounded-lg p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
              title={isBn ? "টেস্ট তালিকায় ফিরুন" : "Back to tests"}
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={() => setShowNav((v) => !v)}
              className="hidden lg:inline-flex rounded-lg p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
              title="Toggle question navigator"
            >
              {showNav ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
            </button>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-[var(--foreground)]">
                {(isBn ? test.titleBn : test.titleEn) || test.titleEn || test.titleBn}
              </div>
              <div className="text-[11px] text-[var(--muted-foreground)]">
                {totalQuestions} {isBn ? "প্রশ্ন" : "questions"} · {totalMarks} {isBn ? "মার্কস" : "marks"}
              </div>
            </div>
          </div>

          {/* Search box */}
          <div className="relative hidden md:flex items-center w-64 lg:w-72">
            <Search className="w-3.5 h-3.5 text-[var(--muted-foreground)] absolute left-2.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && matchedIds.length > 0) {
                  jumpToQuestion(matchedIds[0]);
                }
              }}
              placeholder={isBn ? "প্রশ্ন বা ট্যাগ খুঁজুন…" : "Search prompt or tag…"}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] pl-8 pr-14 py-1 text-xs text-[var(--foreground)] outline-none focus:border-[var(--primary)]"
            />
            {search && (
              <div className="absolute right-2 flex items-center gap-1">
                <span className="text-[10px] font-semibold text-[var(--muted-foreground)]">{matchedIds.length}</span>
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>

          {/* Save status + Preview */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="text-xs font-medium min-w-[84px] text-right">
              {pendingSaves > 0 ? (
                <span className="inline-flex items-center gap-1 text-[var(--muted-foreground)]">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Saving…
                </span>
              ) : globalSaveError ? (
                <button
                  type="button"
                  onClick={retryAllFailed}
                  className="inline-flex items-center gap-1 text-rose-600 hover:underline"
                >
                  <RotateCcw className="w-3 h-3" />
                  Save failed — retry
                </button>
              ) : hasSavedOnce ? (
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  Saved ✓
                </span>
              ) : null}
            </div>

            <Link
              href={`/admin/tests/${test.id}/analytics`}
              className="rounded-lg p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
              title="Analytics"
            >
              <BarChart3 className="w-4 h-4" />
            </Link>
            <a
              href={`/test?test=${test.id}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-semibold text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
            >
              CBT Preview
              <ExternalLink className="w-3 h-3 text-[var(--muted-foreground)]" />
            </a>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-6xl gap-6 px-4 pt-6">
        {/* Optional Slim Left Navigator */}
        {showNav && flatQuestions.length > 0 && (
          <aside className="hidden lg:block w-20 shrink-0 sticky top-16 self-start max-h-[calc(100vh-5rem)] overflow-y-auto pr-1.5 slim-scrollbar">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted-foreground)] mb-2 px-1">
              Questions
            </div>
            <div className="grid grid-cols-2 gap-1">
              {flatQuestions.map((item) => {
                const isMatch = searchLower ? matchedIds.includes(item.tq.testQuestionId) : false;
                return (
                  <button
                    key={item.tq.testQuestionId}
                    type="button"
                    onClick={() => jumpToQuestion(item.tq.testQuestionId)}
                    className={`relative rounded px-1.5 py-1 text-[11px] font-semibold text-left transition-colors ${
                      highlightedTqId === item.tq.testQuestionId || isMatch
                        ? "bg-[var(--primary-tint)] text-[var(--primary)]"
                        : "text-[var(--muted-foreground)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
                    }`}
                  >
                    Q{item.globalNum}
                    {item.incomplete && (
                      <span
                        className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-amber-500"
                        title="Incomplete question"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </aside>
        )}

        {/* Main Document */}
        <main className="flex-1 min-w-0 max-w-4xl">
          {/* Top hint + Document Titles */}
          <div className="mb-6 border-b border-[var(--border)] pb-5">
            <p className="mb-3 text-[11px] text-[var(--muted-foreground)]">
              {isBn
                ? "যেকোনো লেখায় ডাবল-ক্লিক করে এডিট করুন · Enter সেভ · Esc বাতিল · Tab পরের ফিল্ড"
                : "Double-click anything to edit · Enter saves · Esc cancels · Tab moves to next field"}
            </p>

            <InlineField
              value={test.titleEn}
              ariaLabel="Test title EN"
              placeholder="Test title (English)"
              className="text-2xl font-extrabold tracking-tight text-[var(--foreground)]"
              onSave={(val) => {
                if (!val.trim()) return;
                patchTestFields({ titleEn: val.trim() }, { titleEn: test.titleEn });
              }}
            />
            <InlineField
              value={test.titleBn}
              ariaLabel="Test title BN"
              placeholder="টেস্ট শিরোনাম (বাংলা)"
              className="mt-1 text-sm text-[var(--muted-foreground)]"
              onSave={(val) => {
                if (!val.trim()) return;
                patchTestFields({ titleBn: val.trim() }, { titleBn: test.titleBn });
              }}
            />

            {/* Compact Test Settings Chips Row */}
            <div data-popover-root className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              {/* Status chip */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenChip(openChip === "status" ? null : "status")}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-semibold ${
                    test.status === "PUBLISHED"
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      test.status === "PUBLISHED" ? "bg-emerald-500" : "bg-amber-500"
                    }`}
                  />
                  {test.status}
                </button>
                {openChip === "status" && (
                  <div className="absolute left-0 top-full z-20 mt-1.5 w-48 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-lg">
                    <button
                      type="button"
                      onClick={() => {
                        setOpenChip(null);
                        setChecklistIssues(null);
                        patchTestFields({ status: "DRAFT" }, { status: test.status });
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs hover:bg-[var(--surface-muted)]"
                    >
                      <span>DRAFT</span>
                      {test.status === "DRAFT" && <Check className="w-3.5 h-3.5 text-[var(--primary)]" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => attemptPublishTest(false)}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs hover:bg-[var(--surface-muted)]"
                    >
                      <span>PUBLISHED</span>
                      {test.status === "PUBLISHED" && <Check className="w-3.5 h-3.5 text-[var(--primary)]" />}
                    </button>
                  </div>
                )}
              </div>

              {/* Course chip */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenChip(openChip === "course" ? null : "course")}
                  className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                >
                  {courses.find((c) => c.id === test.courseId)?.titleEn || "Unassigned course"}
                </button>
                {openChip === "course" && (
                  <div className="absolute left-0 top-full z-20 mt-1.5 w-60 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-lg">
                    <select
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] p-1.5 text-xs"
                      value={test.courseId || ""}
                      onChange={(e) => {
                        const nextId = e.target.value || null;
                        setOpenChip(null);
                        patchTestFields({ courseId: nextId }, { courseId: test.courseId });
                      }}
                    >
                      <option value="">Unassigned</option>
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {isBn ? c.titleBn : c.titleEn}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Duration chip */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenChip(openChip === "duration" ? null : "duration")}
                  className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                >
                  {test.durationMin} min
                </button>
                {openChip === "duration" && (
                  <div className="absolute left-0 top-full z-20 mt-1.5 w-44 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5 shadow-lg space-y-1.5">
                    <label className="block text-[11px] font-semibold text-[var(--muted-foreground)]">Duration (minutes)</label>
                    <input
                      type="number"
                      min={1}
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-2 py-1 text-xs"
                      defaultValue={test.durationMin}
                      onBlur={(e) => {
                        const v = Math.max(1, Number(e.target.value) || 1);
                        if (v !== test.durationMin) patchTestFields({ durationMin: v }, { durationMin: test.durationMin });
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          const v = Math.max(1, Number((e.target as HTMLInputElement).value) || 1);
                          if (v !== test.durationMin) patchTestFields({ durationMin: v }, { durationMin: test.durationMin });
                          setOpenChip(null);
                        }
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Scale & Pass Score chip */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenChip(openChip === "score" ? null : "score")}
                  className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                >
                  Pass {test.passScore} / {test.scaleTo}
                </button>
                {openChip === "score" && (
                  <div className="absolute left-0 top-full z-20 mt-1.5 w-52 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5 shadow-lg space-y-2">
                    <label className="block text-[11px] font-semibold text-[var(--muted-foreground)]">
                      Scale To
                      <input
                        type="number"
                        min={1}
                        className="mt-0.5 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-2 py-1 text-xs text-[var(--foreground)]"
                        defaultValue={test.scaleTo}
                        onBlur={(e) => {
                          const v = Math.max(1, Number(e.target.value) || 1);
                          if (v !== test.scaleTo) patchTestFields({ scaleTo: v }, { scaleTo: test.scaleTo });
                        }}
                      />
                    </label>
                    <label className="block text-[11px] font-semibold text-[var(--muted-foreground)]">
                      Pass Score
                      <input
                        type="number"
                        min={0}
                        className="mt-0.5 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-2 py-1 text-xs text-[var(--foreground)]"
                        defaultValue={test.passScore}
                        onBlur={(e) => {
                          const v = Math.max(0, Number(e.target.value) || 0);
                          if (v !== test.passScore) patchTestFields({ passScore: v }, { passScore: test.passScore });
                        }}
                      />
                    </label>
                  </div>
                )}
              </div>

              {/* Review policy chip */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenChip(openChip === "review" ? null : "review")}
                  className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                >
                  Review: {test.reviewPolicy}
                </button>
                {openChip === "review" && (
                  <div className="absolute left-0 top-full z-20 mt-1.5 w-52 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-lg">
                    {["AFTER_SUBMIT", "AFTER_WINDOW_CLOSE", "NEVER"].map((policy) => (
                      <button
                        key={policy}
                        type="button"
                        onClick={() => {
                          setOpenChip(null);
                          patchTestFields({ reviewPolicy: policy }, { reviewPolicy: test.reviewPolicy });
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs hover:bg-[var(--surface-muted)]"
                      >
                        <span>{policy}</span>
                        {test.reviewPolicy === policy && <Check className="w-3.5 h-3.5 text-[var(--primary)]" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Free & Practice toggles */}
              <button
                type="button"
                onClick={() => patchTestFields({ isFree: !test.isFree }, { isFree: test.isFree })}
                className={`rounded-full border px-2.5 py-0.5 font-medium ${
                  test.isFree
                    ? "border-[var(--primary)]/40 bg-[var(--primary-tint)] text-[var(--primary)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted-foreground)]"
                }`}
              >
                {test.isFree ? "Free" : "Paid/Course"}
              </button>

              <button
                type="button"
                onClick={() => patchTestFields({ practiceMode: !test.practiceMode }, { practiceMode: test.practiceMode })}
                className={`rounded-full border px-2.5 py-0.5 font-medium ${
                  test.practiceMode
                    ? "border-[var(--primary)]/40 bg-[var(--primary-tint)] text-[var(--primary)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted-foreground)]"
                }`}
              >
                {test.practiceMode ? "Practice Mode" : "Exam Mode"}
              </button>
            </div>

            {/* Publish Checklist Inline Banner */}
            {checklistIssues && checklistIssues.length > 0 && (
              <div className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/5 p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-bold text-amber-700 dark:text-amber-300">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>
                      {checklistIssues.some((i) => i.severity === "error")
                        ? "Fix these issues before publishing:"
                        : "Publish checklist notice:"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {!checklistIssues.some((i) => i.severity === "error") && (
                      <button
                        type="button"
                        onClick={() => attemptPublishTest(true)}
                        className="rounded-lg bg-[var(--primary)] px-2.5 py-1 text-[11px] font-semibold text-white"
                      >
                        Publish anyway
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setChecklistIssues(null)}
                      className="text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <ul className="mt-2 space-y-1">
                  {checklistIssues.map((issue) => (
                    <li key={issue.id} className="flex items-center justify-between gap-2">
                      <span className={issue.severity === "error" ? "text-rose-600 dark:text-rose-400" : "text-amber-700 dark:text-amber-300"}>
                        • {issue.message}
                      </span>
                      {issue.testQuestionId && (
                        <button
                          type="button"
                          onClick={() => jumpToQuestion(issue.testQuestionId!)}
                          className="shrink-0 font-semibold text-[var(--primary)] hover:underline"
                        >
                          Jump to Q{issue.globalNumber}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Sections & Questions Document Flow */}
          <div className="space-y-10">
            {test.sections.map((section, sIdx) => {
              const sectionMarks = section.questions.reduce((acc, q) => acc + Number(q.marks || 0), 0);

              return (
                <section key={section.id} className="space-y-1">
                  {/* Section Heading */}
                  <div className="group/sec pb-2 border-b border-[var(--border)]">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <span className="text-xs font-bold uppercase tracking-wider text-[var(--primary)] shrink-0">
                          Section {sIdx + 1}
                        </span>
                        <InlineField
                          value={section.title}
                          ariaLabel={`Section ${sIdx + 1} title`}
                          placeholder="Section title"
                          autoEdit={autoEditId === `sec-title-${section.id}`}
                          onAutoEditConsumed={() => setAutoEditId(null)}
                          className="text-lg font-bold text-[var(--foreground)] flex-1 min-w-0"
                          onSave={(val) => {
                            if (!val.trim()) return;
                            patchSectionFields(section, { title: val.trim() });
                          }}
                        />
                      </div>

                      {/* Section chips & hover actions */}
                      <div data-popover-root className="flex items-center gap-1.5 shrink-0">
                        {/* Section Skill Chip */}
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenSectionPopover(openSectionPopover === `skill-${section.id}` ? null : `skill-${section.id}`)
                            }
                            className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                          >
                            {section.skill || "Mixed skill"}
                          </button>
                          {openSectionPopover === `skill-${section.id}` && (
                            <SectionSkillPopover
                              section={section}
                              onClose={() => setOpenSectionPopover(null)}
                              onApply={(skill, applyToAll) => {
                                setOpenSectionPopover(null);
                                patchSectionFields(section, { skill, applySkillToQuestions: applyToAll });
                              }}
                            />
                          )}
                        </div>

                        {/* Section Marks Chip */}
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenSectionPopover(openSectionPopover === `marks-${section.id}` ? null : `marks-${section.id}`)
                            }
                            className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                          >
                            {sectionMarks} marks
                          </button>
                          {openSectionPopover === `marks-${section.id}` && (
                            <SectionMarksPopover
                              onClose={() => setOpenSectionPopover(null)}
                              onApply={(marks) => {
                                setOpenSectionPopover(null);
                                patchSectionFields(section, { applyMarksToQuestions: marks });
                              }}
                            />
                          )}
                        </div>

                        <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover/sec:opacity-100 focus-within:opacity-100">
                          <button
                            type="button"
                            disabled={sIdx === 0}
                            onClick={() => moveSection(sIdx, -1)}
                            className="rounded p-1 text-[var(--muted-foreground)] hover:bg-[var(--surface-muted)] disabled:opacity-30"
                            title="Move section up"
                          >
                            <ChevronUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={sIdx === test.sections.length - 1}
                            onClick={() => moveSection(sIdx, 1)}
                            className="rounded p-1 text-[var(--muted-foreground)] hover:bg-[var(--surface-muted)] disabled:opacity-30"
                            title="Move section down"
                          >
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteSection(section)}
                            className="rounded p-1 text-rose-500 hover:bg-rose-500/10"
                            title="Delete section"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Section instructions */}
                    <InlineField
                      value={section.instructions || ""}
                      multiline
                      ariaLabel={`Section ${sIdx + 1} instructions`}
                      placeholder="Add section instructions…"
                      className="mt-1 text-xs text-[var(--muted-foreground)]"
                      onSave={(val) => patchSectionFields(section, { instructions: val.trim() || null })}
                    />
                  </div>

                  {/* Questions List */}
                  <div className="space-y-3 pt-2">
                    {section.questions.map((tq, qIdx) => {
                      const gNum = globalNumMap.get(tq.testQuestionId) ?? qIdx + 1;
                      const q = tq.question;
                      const incomplete = getQuestionIssues(q).length > 0;
                      const isMatched = searchLower ? matchesSearch(q) : false;
                      const isHighlighted = highlightedTqId === tq.testQuestionId || isMatched;
                      const preferAudioFirst = q.skill === "LISTENING" || section.skill === "LISTENING";

                      return (
                        <article
                          key={tq.testQuestionId}
                          id={`q-${tq.testQuestionId}`}
                          className={`group/q relative rounded-xl border px-4 py-4 transition-colors ${
                            incomplete
                              ? "border-[var(--border)]/80 border-l-[3px] border-l-amber-400"
                              : "border-[var(--border)]/65 hover:border-[var(--border)]"
                          } ${
                            isHighlighted
                              ? "bg-[var(--primary-tint)]/35 border-[var(--primary)]/40"
                              : "bg-[var(--surface)]/75 hover:bg-[var(--surface)]"
                          }`}
                        >
                          {/* Shared question safety prompt (once per question per session) */}
                          {sharedPromptTqId === tq.testQuestionId && (
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs">
                              <span className="font-medium text-amber-800 dark:text-amber-200">
                                Shared in {q.usageCount} tests — Edit for all tests, or copy for this test only?
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    sharedChoiceRef.current.set(q.id, "all");
                                    setSharedPromptTqId(null);
                                  }}
                                  className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-semibold hover:bg-[var(--surface-muted)]"
                                >
                                  Edit all tests
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    sharedChoiceRef.current.set(q.id, "detach");
                                    setSharedPromptTqId(null);
                                  }}
                                  className="rounded-md bg-[var(--primary)] px-2.5 py-1 text-[11px] font-semibold text-white"
                                >
                                  Copy for this test
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Question Top Meta Row */}
                          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex h-6 min-w-[2.1rem] items-center justify-center rounded-md bg-[var(--primary-tint)] px-2 text-xs font-extrabold text-[var(--primary)]">
                                Q{gNum}
                              </span>

                              {/* Marks Chip */}
                              <div data-popover-root className="relative">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setOpenQuestionChip(
                                      openQuestionChip === `marks-${tq.testQuestionId}` ? null : `marks-${tq.testQuestionId}`
                                    )
                                  }
                                  className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                                >
                                  {tq.marks} pt
                                </button>
                                {openQuestionChip === `marks-${tq.testQuestionId}` && (
                                  <div className="absolute left-0 top-full z-20 mt-1 w-36 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-lg">
                                    <label className="block text-[10px] font-semibold text-[var(--muted-foreground)]">Marks</label>
                                    <input
                                      type="number"
                                      min={0}
                                      step="0.5"
                                      autoFocus
                                      defaultValue={tq.marks}
                                      className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-2 py-1 text-xs"
                                      onBlur={(e) => {
                                        const v = Math.max(0, Number(e.target.value) || 0);
                                        setOpenQuestionChip(null);
                                        if (v !== tq.marks) {
                                          mutateAndSaveQuestion(tq, (curr) => ({ ...curr, marks: v }), true);
                                        }
                                      }}
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                          const v = Math.max(0, Number((e.target as HTMLInputElement).value) || 0);
                                          setOpenQuestionChip(null);
                                          if (v !== tq.marks) {
                                            mutateAndSaveQuestion(tq, (curr) => ({ ...curr, marks: v }), true);
                                          }
                                        }
                                      }}
                                    />
                                  </div>
                                )}
                              </div>

                              {/* Skill Chip */}
                              <div data-popover-root className="relative">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setOpenQuestionChip(
                                      openQuestionChip === `skill-${tq.testQuestionId}` ? null : `skill-${tq.testQuestionId}`
                                    )
                                  }
                                  className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                                >
                                  {q.skill}
                                </button>
                                {openQuestionChip === `skill-${tq.testQuestionId}` && (
                                  <div className="absolute left-0 top-full z-20 mt-1 w-40 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 shadow-lg">
                                    {SKILLS.map((sk) => (
                                      <button
                                        key={sk}
                                        type="button"
                                        onClick={() => {
                                          setOpenQuestionChip(null);
                                          if (sk !== q.skill) {
                                            mutateAndSaveQuestion(tq, (curr) => ({
                                              ...curr,
                                              question: { ...curr.question, skill: sk },
                                            }));
                                          }
                                        }}
                                        className="flex w-full items-center justify-between rounded-lg px-2 py-1 text-left text-[11px] hover:bg-[var(--surface-muted)]"
                                      >
                                        <span>{sk}</span>
                                        {q.skill === sk && <Check className="w-3 h-3 text-[var(--primary)]" />}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>

                              {q.status === "DRAFT" && (
                                <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                                  DRAFT
                                </span>
                              )}

                              {q.usageCount > 1 && (
                                <span className="rounded-full bg-sky-500/10 px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                                  shared ({q.usageCount})
                                </span>
                              )}
                            </div>

                            {/* Right-edge hover actions + More popover */}
                            <div data-popover-root className="flex items-center gap-0.5">
                              <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover/q:opacity-100 focus-within:opacity-100">
                                <button
                                  type="button"
                                  disabled={qIdx === 0}
                                  onClick={() => moveQuestion(section, qIdx, -1)}
                                  className="rounded p-1 text-[var(--muted-foreground)] hover:bg-[var(--surface-muted)] disabled:opacity-30"
                                  title="Move up"
                                >
                                  <ChevronUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={qIdx === section.questions.length - 1}
                                  onClick={() => moveQuestion(section, qIdx, 1)}
                                  className="rounded p-1 text-[var(--muted-foreground)] hover:bg-[var(--surface-muted)] disabled:opacity-30"
                                  title="Move down"
                                >
                                  <ChevronDown className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => duplicateQuestion(section, tq)}
                                  className="rounded p-1 text-[var(--muted-foreground)] hover:bg-[var(--surface-muted)]"
                                  title="Duplicate question"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteQuestion(section.id, tq)}
                                  className="rounded p-1 text-rose-500 hover:bg-rose-500/10"
                                  title="Remove from test"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewQuestion({
                                    id: q.id,
                                    questionNumber: gNum,
                                    sectionTitle: section.title,
                                    sectionInstructions: section.instructions ?? null,
                                    testTitle: (isBn ? test.titleBn : test.titleEn) || test.titleEn || test.titleBn,
                                    testTitleBn: test.titleBn,
                                    testTitleEn: test.titleEn,
                                    prompt: q.prompt,
                                    promptBn: q.promptBn ?? null,
                                    explanationBn: q.explanationBn ?? null,
                                    explanationEn: q.explanationEn ?? null,
                                    imageUrl: q.imageUrl,
                                    audioUrl: q.audioUrl,
                                    passage: q.group?.passage ?? null,
                                    playLimit: q.group?.playLimit ?? 2,
                                    options: q.content.options.map((o) => ({
                                      id: o.id,
                                      text: o.text,
                                      romaji: o.romaji ?? null,
                                      bn: o.bn ?? null,
                                      imageUrl: o.imageUrl ?? null,
                                    })),
                                    correctOptionId: q.answerKey.correctOptionId,
                                  })
                                }
                                aria-label={`Preview Q${gNum} in CBT engine`}
                                title="Preview in CBT Engine"
                                className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[11px] font-medium text-[var(--muted-foreground)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Preview</span>
                              </button>

                              <div className="relative">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setOpenMoreTqId(openMoreTqId === tq.testQuestionId ? null : tq.testQuestionId)
                                  }
                                  className="rounded p-1 text-[var(--muted-foreground)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
                                  title="More options"
                                >
                                  <MoreHorizontal className="w-4 h-4" />
                                </button>
                                {openMoreTqId === tq.testQuestionId && (
                                  <QuestionMorePopover
                                    tq={tq}
                                    aiBusy={aiBusyKey !== null}
                                    uploadingKey={uploadingKey}
                                    onUploadImage={(file, key) => uploadMedia(file, "test-option-image", key)}
                                    onClose={() => setOpenMoreTqId(null)}
                                    onMutate={(fn) => mutateAndSaveQuestion(tq, fn)}
                                    onRunAi={async (task) => {
                                      const key = `${tq.testQuestionId}-${task}`;
                                      if (task === "improve_prompt") {
                                        const json = await runAi(key, task, { prompt: q.prompt, promptBn: q.promptBn });
                                        if (json?.prompt) {
                                          mutateAndSaveQuestion(tq, (curr) => ({
                                            ...curr,
                                            question: {
                                              ...curr.question,
                                              prompt: String(json.prompt),
                                              promptBn: (json.promptBn as string) ?? curr.question.promptBn,
                                            },
                                          }));
                                        }
                                      } else if (task === "generate_explanation_bn") {
                                        const json = await runAi(key, task, {
                                          prompt: q.prompt,
                                          options: q.content.options,
                                          correctOptionId: q.answerKey.correctOptionId,
                                        });
                                        if (json?.explanationBn) {
                                          mutateAndSaveQuestion(tq, (curr) => ({
                                            ...curr,
                                            question: { ...curr.question, explanationBn: String(json.explanationBn) },
                                          }));
                                        }
                                      } else if (task === "generate_tags") {
                                        const json = await runAi(key, task, { prompt: q.prompt, skill: q.skill });
                                        if (Array.isArray(json?.tags)) {
                                          const nextTags = json.tags.map(String);
                                          mutateAndSaveQuestion(tq, (curr) => ({
                                            ...curr,
                                            question: { ...curr.question, tags: nextTags },
                                          }));
                                        }
                                      }
                                    }}
                                  />
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Passage (only if present) */}
                          {q.group?.passage && (
                            <div className="mb-2.5 rounded-lg border-l-2 border-[var(--border)] pl-3 text-xs text-[var(--muted-foreground)]">
                              <InlineField
                                value={q.group.passage}
                                multiline
                                renderRuby
                                ariaLabel={`Q${gNum} passage`}
                                onBeforeEdit={() => ensureSharedChoice(tq) !== null}
                                onSave={(val) =>
                                  mutateAndSaveQuestion(tq, (curr) => ({
                                    ...curr,
                                    question: {
                                      ...curr.question,
                                      group: curr.question.group ? { ...curr.question.group, passage: val } : null,
                                    },
                                  }))
                                }
                              />
                            </div>
                          )}

                          {/* Question Prompt (JP/EN with Furigana) */}
                          <InlineField
                            fieldId={`q-prompt-${tq.testQuestionId}`}
                            value={q.prompt}
                            multiline
                            renderRuby
                            ariaLabel={`Q${gNum} prompt`}
                            placeholder="Type question prompt (furigana: 漢字[かんじ])…"
                            autoEdit={autoEditId === `q-prompt-${tq.testQuestionId}`}
                            onAutoEditConsumed={() => setAutoEditId(null)}
                            onBeforeEdit={() => ensureSharedChoice(tq) !== null}
                            className="text-[15.5px] font-semibold leading-relaxed text-[var(--foreground)]"
                            onSave={(val) =>
                              mutateAndSaveQuestion(tq, (curr) => ({
                                ...curr,
                                question: { ...curr.question, prompt: val },
                              }))
                            }
                          />

                          {/* Prompt BN (muted line under prompt) */}
                          <InlineField
                            value={q.promptBn || ""}
                            multiline
                            ariaLabel={`Q${gNum} Bangla prompt`}
                            placeholder="Add Bangla prompt…"
                            onBeforeEdit={() => ensureSharedChoice(tq) !== null}
                            className={`mt-0.5 text-xs text-[var(--muted-foreground)] ${
                              q.promptBn ? "" : "opacity-0 group-hover/q:opacity-100 focus-within:opacity-100 transition-opacity"
                            }`}
                            onSave={(val) =>
                              mutateAndSaveQuestion(tq, (curr) => ({
                                ...curr,
                                question: { ...curr.question, promptBn: val.trim() || null },
                              }))
                            }
                          />

                          {/* Inline Media (only shown when present, or subtle hover links when absent) */}
                          {q.imageUrl && (
                            <div className="group/img relative mt-2.5 inline-block">
                              <img
                                src={q.imageUrl}
                                alt=""
                                className="max-h-44 rounded-lg border border-[var(--border)] bg-white object-contain"
                              />
                              <div className="absolute right-1.5 top-1.5 flex gap-1 opacity-0 transition-opacity group-hover/img:opacity-100">
                                <label className="cursor-pointer rounded bg-black/75 px-2 py-0.5 text-[10px] font-semibold text-white">
                                  Replace
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={async (e) => {
                                      const f = e.target.files?.[0];
                                      e.target.value = "";
                                      if (!f) return;
                                      const url = await uploadMedia(f, "test-image", `${tq.testQuestionId}-image`);
                                      mutateAndSaveQuestion(tq, (curr) => ({
                                        ...curr,
                                        question: { ...curr.question, imageUrl: url },
                                      }));
                                    }}
                                  />
                                </label>
                                <button
                                  type="button"
                                  onClick={() =>
                                    mutateAndSaveQuestion(tq, (curr) => ({
                                      ...curr,
                                      question: { ...curr.question, imageUrl: null },
                                    }))
                                  }
                                  className="rounded bg-rose-600/90 px-2 py-0.5 text-[10px] font-semibold text-white"
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          )}

                          {q.audioUrl && (
                            <div className="group/aud mt-2.5 flex items-center gap-2 max-w-md">
                              <audio controls src={q.audioUrl} className="h-8 flex-1" />
                              <div className="flex gap-1 opacity-0 transition-opacity group-hover/aud:opacity-100">
                                <label className="cursor-pointer rounded border border-[var(--border)] px-2 py-0.5 text-[10px] font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
                                  Replace
                                  <input
                                    type="file"
                                    accept="audio/*"
                                    className="hidden"
                                    onChange={async (e) => {
                                      const f = e.target.files?.[0];
                                      e.target.value = "";
                                      if (!f) return;
                                      const url = await uploadMedia(f, "test-audio", `${tq.testQuestionId}-audio`);
                                      mutateAndSaveQuestion(tq, (curr) => ({
                                        ...curr,
                                        question: { ...curr.question, audioUrl: url },
                                      }));
                                    }}
                                  />
                                </label>
                                <button
                                  type="button"
                                  onClick={() =>
                                    mutateAndSaveQuestion(tq, (curr) => ({
                                      ...curr,
                                      question: { ...curr.question, audioUrl: null },
                                    }))
                                  }
                                  className="rounded border border-rose-300 px-2 py-0.5 text-[10px] font-semibold text-rose-600"
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Hover-only + image / + audio links when absent */}
                          {(!q.imageUrl || !q.audioUrl) && (
                            <div className="mt-1.5 flex items-center gap-3 text-[11px] text-[var(--muted-foreground)] opacity-0 transition-opacity group-hover/q:opacity-100 focus-within:opacity-100">
                              {preferAudioFirst && !q.audioUrl && (
                                <MediaUploadLink
                                  label="+ audio"
                                  accept="audio/*"
                                  busy={uploadingKey === `${tq.testQuestionId}-audio`}
                                  icon={<Music2 className="w-3 h-3" />}
                                  onFile={async (f) => {
                                    const url = await uploadMedia(f, "test-audio", `${tq.testQuestionId}-audio`);
                                    mutateAndSaveQuestion(tq, (curr) => ({
                                      ...curr,
                                      question: { ...curr.question, audioUrl: url },
                                    }));
                                  }}
                                />
                              )}
                              {!q.imageUrl && (
                                <MediaUploadLink
                                  label="+ image"
                                  accept="image/*"
                                  busy={uploadingKey === `${tq.testQuestionId}-image`}
                                  icon={<ImageIcon className="w-3 h-3" />}
                                  onFile={async (f) => {
                                    const url = await uploadMedia(f, "test-image", `${tq.testQuestionId}-image`);
                                    mutateAndSaveQuestion(tq, (curr) => ({
                                      ...curr,
                                      question: { ...curr.question, imageUrl: url },
                                    }));
                                  }}
                                />
                              )}
                              {!preferAudioFirst && !q.audioUrl && (
                                <MediaUploadLink
                                  label="+ audio"
                                  accept="audio/*"
                                  busy={uploadingKey === `${tq.testQuestionId}-audio`}
                                  icon={<Music2 className="w-3 h-3" />}
                                  onFile={async (f) => {
                                    const url = await uploadMedia(f, "test-audio", `${tq.testQuestionId}-audio`);
                                    mutateAndSaveQuestion(tq, (curr) => ({
                                      ...curr,
                                      question: { ...curr.question, audioUrl: url },
                                    }));
                                  }}
                                />
                              )}
                            </div>
                          )}

                          {/* Options List */}
                          <div className="mt-3 space-y-1">
                            {q.content.options.map((opt, oi) => {
                              const isCorrect = q.answerKey.correctOptionId === opt.id;
                              return (
                                <div
                                  key={`${tq.testQuestionId}-${opt.id}-${oi}`}
                                  className={`group/opt flex items-center gap-2 rounded-lg px-2 py-1 transition-colors ${
                                    isCorrect ? "bg-emerald-500/10" : "hover:bg-[var(--surface-muted)]/40"
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      mutateAndSaveQuestion(tq, (curr) => ({
                                        ...curr,
                                        question: {
                                          ...curr.question,
                                          answerKey: { correctOptionId: opt.id },
                                        },
                                      }))
                                    }
                                    aria-label={`Mark option ${oi + 1} as correct`}
                                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                                      isCorrect
                                        ? "border-emerald-600 bg-emerald-600 text-white"
                                        : "border-[var(--border)] text-transparent hover:border-emerald-500 hover:text-emerald-500"
                                    }`}
                                  >
                                    <Check className="w-2.5 h-2.5" />
                                  </button>

                                  <InlineField
                                    value={opt.text}
                                    renderRuby
                                    ariaLabel={`Q${gNum} option ${oi + 1}`}
                                    placeholder={`Option ${oi + 1}`}
                                    onBeforeEdit={() => ensureSharedChoice(tq) !== null}
                                    className={`flex-1 min-w-0 text-sm ${
                                      isCorrect ? "font-semibold text-emerald-800 dark:text-emerald-300" : "text-[var(--foreground)]"
                                    }`}
                                    onSave={(val) =>
                                      mutateAndSaveQuestion(tq, (curr) => {
                                        const opts = [...curr.question.content.options];
                                        opts[oi] = { ...opts[oi], text: val };
                                        return {
                                          ...curr,
                                          question: { ...curr.question, content: { options: opts } },
                                        };
                                      })
                                    }
                                  />

                                  {q.content.options.length > 2 && (
                                    <button
                                      type="button"
                                      tabIndex={-1}
                                      onClick={() =>
                                        mutateAndSaveQuestion(tq, (curr) => {
                                          const opts = curr.question.content.options.filter((_, i) => i !== oi);
                                          const nextCorrect = opts.some(
                                            (o) => o.id === curr.question.answerKey.correctOptionId
                                          )
                                            ? curr.question.answerKey.correctOptionId
                                            : null;
                                          return {
                                            ...curr,
                                            question: {
                                              ...curr.question,
                                              content: { options: opts },
                                              answerKey: { correctOptionId: nextCorrect },
                                            },
                                          };
                                        })
                                      }
                                      aria-label="Remove option"
                                      className="rounded p-0.5 text-[var(--muted-foreground)] opacity-0 transition-opacity hover:text-rose-600 group-hover/opt:opacity-100 focus:opacity-100"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              );
                            })}

                            {/* Hover-only + Add option */}
                            <button
                              type="button"
                              onClick={() =>
                                mutateAndSaveQuestion(tq, (curr) => {
                                  const nextId = String(
                                    curr.question.content.options.reduce(
                                      (max, o) => Math.max(max, Number(o.id) || 0),
                                      curr.question.content.options.length
                                    ) + 1
                                  );
                                  return {
                                    ...curr,
                                    question: {
                                      ...curr.question,
                                      content: {
                                        options: [...curr.question.content.options, { id: nextId, text: "" }],
                                      },
                                    },
                                  };
                                })
                              }
                              className="ml-6 inline-flex items-center gap-1 text-[11px] font-medium text-[var(--muted-foreground)] opacity-0 transition-opacity hover:text-[var(--primary)] group-hover/q:opacity-100 focus:opacity-100"
                            >
                              <Plus className="w-3 h-3" /> Add option
                            </button>
                          </div>

                          {/* Explanation BN (collapsed muted line, double-click to expand-edit) */}
                          <div className="mt-2.5">
                            <InlineField
                              value={q.explanationBn || ""}
                              multiline
                              ariaLabel={`Q${gNum} explanation BN`}
                              placeholder="Add explanation (BN)…"
                              onBeforeEdit={() => ensureSharedChoice(tq) !== null}
                              className={`text-xs text-[var(--muted-foreground)] ${
                                q.explanationBn
                                  ? ""
                                  : "opacity-0 group-hover/q:opacity-100 focus-within:opacity-100 transition-opacity"
                              }`}
                              onSave={(val) =>
                                mutateAndSaveQuestion(tq, (curr) => ({
                                  ...curr,
                                  question: { ...curr.question, explanationBn: val.trim() || null },
                                }))
                              }
                            />
                          </div>

                          {/* Inline Question Save Error */}
                          {questionErrors[tq.testQuestionId] && (
                            <div className="mt-2 flex items-center gap-2 text-xs text-rose-600">
                              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>{questionErrors[tq.testQuestionId]}</span>
                              <button
                                type="button"
                                onClick={() => retryMapRef.current.get(`q-${tq.testQuestionId}`)?.()}
                                className="font-semibold underline"
                              >
                                Retry
                              </button>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>

                  {/* Quiet + Add question line */}
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => addQuestion(section)}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-[var(--muted-foreground)] hover:bg-[var(--surface-muted)] hover:text-[var(--primary)]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {isBn ? "নতুন প্রশ্ন যোগ করুন" : "Add question"}
                    </button>
                  </div>
                </section>
              );
            })}

            {/* Quiet + Add section line */}
            <div className="border-t border-dashed border-[var(--border)] pt-4">
              <button
                type="button"
                onClick={addSection}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[var(--muted-foreground)] hover:bg-[var(--surface-muted)] hover:text-[var(--primary)]"
              >
                <Plus className="w-3.5 h-3.5" />
                {isBn ? "নতুন সেকশন যোগ করুন" : "Add section"}
              </button>
            </div>
          </div>
        </main>
      </div>

      <CbtQuestionPreviewModal
        question={previewQuestion}
        onClose={() => setPreviewQuestion(null)}
      />
    </div>
  );
}

function MediaUploadLink({
  label,
  accept,
  busy,
  icon,
  onFile,
}: {
  label: string;
  accept: string;
  busy: boolean;
  icon: React.ReactNode;
  onFile: (f: File) => Promise<void>;
}) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-1 hover:text-[var(--primary)]">
      {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : icon}
      <span>{busy ? "Uploading…" : label}</span>
      <input
        type="file"
        accept={accept}
        className="hidden"
        disabled={busy}
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) await onFile(f);
        }}
      />
    </label>
  );
}

function SectionSkillPopover({
  section,
  onClose,
  onApply,
}: {
  section: Section;
  onClose: () => void;
  onApply: (skill: string | null, applyToAll: boolean) => void;
}) {
  const [skill, setSkill] = React.useState<string>(section.skill || "");
  const [applyToAll, setApplyToAll] = React.useState(false);

  return (
    <div className="absolute right-0 top-full z-20 mt-1.5 w-60 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-lg space-y-2.5 text-xs">
      <div className="font-semibold text-[var(--foreground)]">Section skill</div>
      <select
        value={skill}
        onChange={(e) => setSkill(e.target.value)}
        className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] p-1.5 text-xs"
      >
        <option value="">Mixed / Optional</option>
        {SKILLS.map((sk) => (
          <option key={sk} value={sk}>
            {sk}
          </option>
        ))}
      </select>
      {skill && (
        <label className="flex items-center gap-2 text-[11px] text-[var(--muted-foreground)] cursor-pointer">
          <input type="checkbox" checked={applyToAll} onChange={(e) => setApplyToAll(e.target.checked)} />
          Apply to all questions in this section
        </label>
      )}
      <div className="flex justify-end gap-1.5">
        <button type="button" onClick={onClose} className="rounded-md px-2 py-1 text-[11px] text-[var(--muted-foreground)]">
          Cancel
        </button>
        <button
          type="button"
          onClick={() => onApply(skill || null, Boolean(skill && applyToAll))}
          className="rounded-md bg-[var(--primary)] px-2.5 py-1 text-[11px] font-semibold text-white"
        >
          Apply
        </button>
      </div>
    </div>
  );
}

function SectionMarksPopover({
  onClose,
  onApply,
}: {
  onClose: () => void;
  onApply: (marks: number) => void;
}) {
  const [marks, setMarks] = React.useState("1");

  return (
    <div className="absolute right-0 top-full z-20 mt-1.5 w-60 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-lg space-y-2.5 text-xs">
      <div className="font-semibold text-[var(--foreground)]">Apply marks to all questions in section</div>
      <input
        type="number"
        min={0}
        step="0.5"
        value={marks}
        onChange={(e) => setMarks(e.target.value)}
        className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-2 py-1 text-xs"
      />
      <div className="flex justify-end gap-1.5">
        <button type="button" onClick={onClose} className="rounded-md px-2 py-1 text-[11px] text-[var(--muted-foreground)]">
          Cancel
        </button>
        <button
          type="button"
          onClick={() => onApply(Math.max(0, Number(marks) || 0))}
          className="rounded-md bg-[var(--primary)] px-2.5 py-1 text-[11px] font-semibold text-white"
        >
          Apply to all
        </button>
      </div>
    </div>
  );
}

function QuestionMorePopover({
  tq,
  aiBusy,
  uploadingKey,
  onUploadImage,
  onClose,
  onMutate,
  onRunAi,
}: {
  tq: TestQuestion;
  aiBusy: boolean;
  uploadingKey: string | null;
  onUploadImage: (file: File, key: string) => Promise<string>;
  onClose: () => void;
  onMutate: (fn: (curr: TestQuestion) => TestQuestion) => void;
  onRunAi: (task: "improve_prompt" | "generate_explanation_bn" | "generate_tags") => Promise<void>;
}) {
  const q = tq.question;
  const [optUploadErr, setOptUploadErr] = React.useState<string | null>(null);
  return (
    <div className="absolute right-0 top-full z-30 mt-1.5 w-80 max-h-[70vh] overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 shadow-xl space-y-3 text-xs">
      <div className="flex items-center justify-between">
        <span className="font-bold text-[var(--foreground)]">Question Details</span>
        <button type="button" onClick={onClose} className="text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1">
          <span className="text-[11px] font-semibold text-[var(--muted-foreground)]">Status</span>
          <select
            value={q.status}
            onChange={(e) =>
              onMutate((curr) => ({ ...curr, question: { ...curr.question, status: e.target.value } }))
            }
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] p-1.5 text-xs"
          >
            <option value="DRAFT">DRAFT</option>
            <option value="PUBLISHED">PUBLISHED</option>
            <option value="ARCHIVED">ARCHIVED</option>
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-[11px] font-semibold text-[var(--muted-foreground)]">Difficulty (1–10)</span>
          <input
            type="number"
            min={1}
            max={10}
            defaultValue={q.difficulty}
            onBlur={(e) => {
              const v = Math.min(10, Math.max(1, Number(e.target.value) || 1));
              if (v !== q.difficulty) {
                onMutate((curr) => ({ ...curr, question: { ...curr.question, difficulty: v } }));
              }
            }}
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] p-1.5 text-xs"
          />
        </label>
      </div>

      <label className="block space-y-1">
        <span className="text-[11px] font-semibold text-[var(--muted-foreground)]">Tags (comma-separated)</span>
        <input
          type="text"
          defaultValue={q.tags.join(", ")}
          onBlur={(e) => {
            const tags = e.target.value
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean);
            onMutate((curr) => ({ ...curr, question: { ...curr.question, tags } }));
          }}
          className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] p-1.5 text-xs"
        />
      </label>

      <label className="block space-y-1">
        <span className="text-[11px] font-semibold text-[var(--muted-foreground)]">Explanation (EN)</span>
        <textarea
          rows={2}
          defaultValue={stripHtmlTags(q.explanationEn)}
          onBlur={(e) =>
            onMutate((curr) => ({
              ...curr,
              question: { ...curr.question, explanationEn: e.target.value.trim() || null },
            }))
          }
          className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] p-1.5 text-xs"
        />
      </label>

      <div className="space-y-2 border-t border-[var(--border)] pt-2">
        <div className="text-[11px] font-semibold text-[var(--muted-foreground)]">Option Extras (BN / Romaji / Image)</div>
        {q.content.options.map((opt, oi) => (
          <div key={`${opt.id}-${oi}`} className="space-y-1 rounded-lg bg-[var(--background)] p-2">
            <div className="text-[10px] font-semibold text-[var(--muted-foreground)] truncate">
              Option {oi + 1}: {opt.text || "(empty)"}
            </div>
            <input
              type="text"
              placeholder="Bengali meaning"
              defaultValue={opt.bn || ""}
              onBlur={(e) =>
                onMutate((curr) => {
                  const opts = [...curr.question.content.options];
                  opts[oi] = { ...opts[oi], bn: e.target.value.trim() || null };
                  return { ...curr, question: { ...curr.question, content: { options: opts } } };
                })
              }
              className="w-full rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-1 text-[11px]"
            />
            <div className="grid grid-cols-2 gap-1">
              <input
                type="text"
                placeholder="Romaji"
                defaultValue={opt.romaji || ""}
                onBlur={(e) =>
                  onMutate((curr) => {
                    const opts = [...curr.question.content.options];
                    opts[oi] = { ...opts[oi], romaji: e.target.value.trim() || null };
                    return { ...curr, question: { ...curr.question, content: { options: opts } } };
                  })
                }
                className="w-full rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-1 text-[11px] font-mono"
              />
              <div className="flex items-center gap-1.5">
                {opt.imageUrl && (
                  <img
                    src={opt.imageUrl}
                    alt=""
                    className="h-7 w-7 rounded border border-[var(--border)] object-cover shrink-0"
                  />
                )}
                <div className="flex flex-1 items-center justify-between gap-1 rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[11px] text-[var(--muted-foreground)]">
                  <MediaUploadLink
                    label={opt.imageUrl ? "Replace" : "Upload image"}
                    accept="image/*"
                    busy={uploadingKey === `${tq.testQuestionId}-opt-${oi}-image`}
                    icon={<ImageIcon className="w-3 h-3" />}
                    onFile={async (f) => {
                      setOptUploadErr(null);
                      try {
                        const url = await onUploadImage(f, `${tq.testQuestionId}-opt-${oi}-image`);
                        onMutate((curr) => {
                          const opts = [...curr.question.content.options];
                          opts[oi] = { ...opts[oi], imageUrl: url };
                          return { ...curr, question: { ...curr.question, content: { options: opts } } };
                        });
                      } catch (err: unknown) {
                        setOptUploadErr(err instanceof Error ? err.message : "Upload failed");
                      }
                    }}
                  />
                  {opt.imageUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        onMutate((curr) => {
                          const opts = [...curr.question.content.options];
                          opts[oi] = { ...opts[oi], imageUrl: null };
                          return { ...curr, question: { ...curr.question, content: { options: opts } } };
                        })
                      }
                      className="text-rose-600 hover:underline"
                      title="Remove option image"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
        {optUploadErr && <p className="text-[11px] text-rose-600">{optUploadErr}</p>}
      </div>

      <div className="flex flex-wrap gap-1.5 border-t border-[var(--border)] pt-2">
        <button
          type="button"
          disabled={aiBusy}
          onClick={() => onRunAi("improve_prompt")}
          className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2 py-1 text-[11px] font-medium hover:bg-[var(--surface-muted)] disabled:opacity-50"
        >
          <Sparkles className="w-3 h-3" /> AI Prompt
        </button>
        <button
          type="button"
          disabled={aiBusy}
          onClick={() => onRunAi("generate_explanation_bn")}
          className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2 py-1 text-[11px] font-medium hover:bg-[var(--surface-muted)] disabled:opacity-50"
        >
          <Sparkles className="w-3 h-3" /> AI BN Explain
        </button>
        <button
          type="button"
          disabled={aiBusy}
          onClick={() => onRunAi("generate_tags")}
          className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2 py-1 text-[11px] font-medium hover:bg-[var(--surface-muted)] disabled:opacity-50"
        >
          <Sparkles className="w-3 h-3" /> AI Tags
        </button>
      </div>
    </div>
  );
}
