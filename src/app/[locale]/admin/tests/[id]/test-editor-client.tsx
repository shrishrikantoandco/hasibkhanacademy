"use client";

import * as React from "react";
import Image from "next/image";
import { Link } from "@/i18n/routing";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  ImageIcon,
  LayoutGrid,
  Loader2,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  Music2,
  Plus,
  RotateCcw,
  Scale,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import { InlineField } from "./inline-field";
import { MarkDistributionModal } from "./mark-distribution-modal";
import { stripHtmlTags } from "@/lib/strip-html";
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

type FlatQuestionItem = {
  tq: TestQuestion;
  section: Section;
  sectionIdx: number;
  localIdx: number;
  globalIdx: number;
  incomplete: boolean;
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
  const [lang, setLang] = React.useState<"bn" | "en">(locale === "bn" ? "bn" : "en");
  const isBn = lang === "bn";
  const t = React.useCallback((bn: string, en: string) => (isBn ? bn : en), [isBn]);

  const [test, setTest] = React.useState<TestPayload>(initialTest);
  const testRef = React.useRef<TestPayload>(initialTest);
  React.useEffect(() => {
    testRef.current = test;
  }, [test]);

  // Prometric CBT display states (mirrors CbtRunnerClient)
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [activeEmptySectionId, setActiveEmptySectionId] = React.useState<string | null>(
    initialTest.sections[0]?.id ?? null
  );
  const [showFurigana, setShowFurigana] = React.useState(true);
  const [showAltPrompt, setShowAltPrompt] = React.useState(false);
  const [fontSize, setFontSize] = React.useState<"sm" | "md" | "lg">("md");
  const [highContrast, setHighContrast] = React.useState(false);
  const [isFullscreen, setIsFullscreen] = React.useState(false);

  // Drawers, modals & popovers
  const [displaySettingsOpen, setDisplaySettingsOpen] = React.useState(false);
  const [gridDrawerOpen, setGridDrawerOpen] = React.useState(false);
  const [testSettingsOpen, setTestSettingsOpen] = React.useState(false);
  const [markModalOpen, setMarkModalOpen] = React.useState(false);
  const [sectionMenuOpen, setSectionMenuOpen] = React.useState(false);
  const [detailsMenuOpen, setDetailsMenuOpen] = React.useState(false);
  const [zoomImage, setZoomImage] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [incompleteOnly, setIncompleteOnly] = React.useState(false);
  const [autoEditId, setAutoEditId] = React.useState<string | null>(null);
  const [tagDraft, setTagDraft] = React.useState("");
  const [bulkSectionMarks, setBulkSectionMarks] = React.useState("");

  // Save status tracking
  const [pendingSaves, setPendingSaves] = React.useState(0);
  const [hasSavedOnce, setHasSavedOnce] = React.useState(false);
  const [globalSaveError, setGlobalSaveError] = React.useState<string | null>(null);
  const [questionErrors, setQuestionErrors] = React.useState<Record<string, string>>({});
  const retryMapRef = React.useRef<Map<string, () => Promise<void>>>(new Map());
  const [uploadingKey, setUploadingKey] = React.useState<string | null>(null);
  const [aiBusyKey, setAiBusyKey] = React.useState<string | null>(null);

  // Publish checklist & shared question safety
  const [checklistIssues, setChecklistIssues] = React.useState<ChecklistIssue[] | null>(null);
  const sharedChoiceRef = React.useRef<Map<string, SharedChoice>>(new Map());
  const [sharedPromptTqId, setSharedPromptTqId] = React.useState<string | null>(null);
  const pendingSharedMutationRef = React.useRef<{
    tq: TestQuestion;
    mutator: (curr: TestQuestion) => TestQuestion;
  } | null>(null);

  // Flattened question list (matches CbtRunnerClient)
  const flatQuestions = React.useMemo<FlatQuestionItem[]>(() => {
    const list: FlatQuestionItem[] = [];
    let gIdx = 0;
    test.sections.forEach((sec, sIdx) => {
      sec.questions.forEach((tq, lIdx) => {
        list.push({
          tq,
          section: sec,
          sectionIdx: sIdx,
          localIdx: lIdx,
          globalIdx: gIdx,
          incomplete: getQuestionIssues(tq.question).length > 0,
        });
        gIdx += 1;
      });
    });
    return list;
  }, [test.sections]);

  // Keep currentIndex clamped when questions are added/deleted
  React.useEffect(() => {
    if (flatQuestions.length === 0) {
      if (currentIndex !== 0) setCurrentIndex(0);
    } else if (currentIndex >= flatQuestions.length) {
      setCurrentIndex(flatQuestions.length - 1);
    }
  }, [flatQuestions.length, currentIndex]);

  const currentItem: FlatQuestionItem | null =
    activeEmptySectionId &&
    test.sections.find((s) => s.id === activeEmptySectionId)?.questions.length === 0
      ? null
      : flatQuestions[currentIndex] ?? null;

  const activeSection: Section | null = React.useMemo(() => {
    if (currentItem) return currentItem.section;
    if (activeEmptySectionId) {
      const found = test.sections.find((s) => s.id === activeEmptySectionId);
      if (found) return found;
    }
    return test.sections[0] ?? null;
  }, [currentItem, activeEmptySectionId, test.sections]);

  const activeSectionIdx = activeSection
    ? test.sections.findIndex((s) => s.id === activeSection.id)
    : -1;

  const currentSectionQuestions = React.useMemo(() => {
    if (!activeSection) return [];
    return flatQuestions.filter((item) => item.section.id === activeSection.id);
  }, [flatQuestions, activeSection]);

  // Reset alt prompt & popovers on question switch
  React.useEffect(() => {
    setDetailsMenuOpen(false);
    setSectionMenuOpen(false);
    setShowAltPrompt(false);
  }, [currentItem?.tq.testQuestionId, activeSection?.id]);

  // Close small popovers on outside click
  React.useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("[data-popover-root]")) return;
      setSectionMenuOpen(false);
      setDetailsMenuOpen(false);
      setDisplaySettingsOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  // Fullscreen sync
  React.useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  // --- Save Tracker ---
  const trackSaveRef = React.useRef<
    (key: string, fn: () => Promise<void>, tqId?: string) => Promise<void>
  >(async () => {});

  const trackSave = React.useCallback(
    async (key: string, fn: () => Promise<void>, tqId?: string) => {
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
    },
    []
  );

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
      return;
    }

    setChecklistIssues(null);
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
    patch: {
      title?: string;
      skill?: string | null;
      instructions?: string | null;
      applySkillToQuestions?: boolean;
      applyMarksToQuestions?: number;
    }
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

  const selectSection = (sec: Section) => {
    const firstIdx = flatQuestions.findIndex((item) => item.section.id === sec.id);
    if (firstIdx >= 0) {
      setActiveEmptySectionId(null);
      setCurrentIndex(firstIdx);
    } else {
      setActiveEmptySectionId(sec.id);
    }
  };

  const addSection = async () => {
    const title = `Section ${test.sections.length + 1}`;
    await trackSave("add-section", async () => {
      const data = await apiRequest<{
        section: {
          id: string;
          testId: string;
          title: string;
          order: number;
          skill: string | null;
          instructions: string | null;
        };
      }>(`/api/admin/tests/${test.id}/sections`, {
        method: "POST",
        body: JSON.stringify({ title }),
      });
      const newSec: Section = { ...data.section, questions: [] };
      setTest((prev) => ({ ...prev, sections: [...prev.sections, newSec] }));
      setActiveEmptySectionId(newSec.id);
      setAutoEditId(`sec-title-${newSec.id}`);
    });
  };

  const deleteSection = async (section: Section) => {
    if (
      !confirm(
        t(
          "এই সেকশন এবং এর প্রশ্ন লিংক মুছে যাবে। চালিয়ে যাবেন?",
          "Delete this section and its question links?"
        )
      )
    )
      return;
    const prevSections = testRef.current.sections;
    setTest((prev) => ({ ...prev, sections: prev.sections.filter((s) => s.id !== section.id) }));
    setSectionMenuOpen(false);
    setActiveEmptySectionId(null);
    await trackSave(`del-sec-${section.id}`, async () => {
      try {
        await apiRequest(`/api/admin/tests/${test.id}/sections/${section.id}`, {
          method: "DELETE",
        });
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
  const updateLocalQuestion = (
    sectionId: string,
    tqId: string,
    fn: (tq: TestQuestion) => TestQuestion
  ) => {
    updateLocalSection(sectionId, (s) => ({
      ...s,
      questions: s.questions.map((q) => (q.testQuestionId === tqId ? fn(q) : q)),
    }));
  };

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
    (tq: TestQuestion, mutator: (curr: TestQuestion) => TestQuestion, skipSharedCheck = false) => {
      let detach = false;
      if (!skipSharedCheck) {
        const choice = ensureSharedChoice(tq);
        if (!choice) {
          pendingSharedMutationRef.current = { tq, mutator };
          return;
        }
        detach = choice === "detach";
      }
      const nextTq = mutator(tq);
      updateLocalQuestion(tq.sectionId, tq.testQuestionId, () => nextTq);
      void persistQuestion({ tq: nextTq, detach }, tq);
    },
    [ensureSharedChoice, persistQuestion]
  );

  const resolveSharedPrompt = React.useCallback(
    (questionId: string, choice: SharedChoice) => {
      sharedChoiceRef.current.set(questionId, choice);
      setSharedPromptTqId(null);
      const pending = pendingSharedMutationRef.current;
      pendingSharedMutationRef.current = null;
      if (pending) {
        const nextTq = pending.mutator(pending.tq);
        updateLocalQuestion(pending.tq.sectionId, pending.tq.testQuestionId, () => nextTq);
        void persistQuestion({ tq: nextTq, detach: choice === "detach" }, pending.tq);
      }
    },
    [persistQuestion]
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

      // Compute the global index where the new question will appear
      let targetGlobalIdx = 0;
      for (const sec of testRef.current.sections) {
        targetGlobalIdx += sec.questions.length;
        if (sec.id === section.id) break;
      }

      updateLocalSection(section.id, (s) => ({
        ...s,
        questions: [...s.questions, data.testQuestion],
      }));
      setActiveEmptySectionId(null);
      setCurrentIndex(targetGlobalIdx);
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
      setCurrentIndex((i) => i + 1);
    });
  };

  const deleteQuestion = async (sectionId: string, tq: TestQuestion) => {
    if (!confirm(t("এই প্রশ্নটি টেস্ট থেকে সরাবেন?", "Remove this question from the test?"))) return;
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
    setCurrentIndex((curr) => curr + dir);
    await trackSave(`reorder-q-${section.id}`, async () => {
      try {
        await apiRequest(
          `/api/admin/tests/${test.id}/sections/${section.id}/reorder-questions`,
          {
            method: "POST",
            body: JSON.stringify({ testQuestionIds: arr.map((q) => q.testQuestionId) }),
          }
        );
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

  const jumpToQuestionById = (tqId: string) => {
    const idx = flatQuestions.findIndex((item) => item.tq.testQuestionId === tqId);
    if (idx >= 0) {
      setActiveEmptySectionId(null);
      setCurrentIndex(idx);
      setGridDrawerOpen(false);
      setChecklistIssues(null);
    }
  };

  // Derived stats
  const totalQuestions = flatQuestions.length;
  const totalMarks =
    Math.round(flatQuestions.reduce((acc, item) => acc + Number(item.tq.marks ?? 0), 0) * 100) /
    100;
  const incompleteCount = flatQuestions.filter((item) => item.incomplete).length;
  const completeCount = totalQuestions - incompleteCount;

  const searchLower = search.trim().toLowerCase();
  const matchesSearch = React.useCallback(
    (q: Question) => {
      if (!searchLower) return true;
      return (
        stripHtmlTags(q.prompt).toLowerCase().includes(searchLower) ||
        stripHtmlTags(q.promptBn || "").toLowerCase().includes(searchLower) ||
        q.tags.some((tg) => tg.toLowerCase().includes(searchLower)) ||
        q.content.options.some((o) => stripHtmlTags(o.text).toLowerCase().includes(searchLower))
      );
    },
    [searchLower]
  );

  // Typography scale matching CbtRunnerClient
  const promptTextSizeClass =
    fontSize === "lg"
      ? "text-xl sm:text-2xl"
      : fontSize === "sm"
      ? "text-base"
      : "text-lg sm:text-[19px]";
  const optionTextSizeClass =
    fontSize === "lg" ? "text-lg" : fontSize === "sm" ? "text-sm" : "text-base";

  const currentTq = currentItem?.tq ?? null;
  const currentQ = currentTq?.question ?? null;
  const currentIssues = currentQ ? getQuestionIssues(currentQ) : [];
  const currentError = currentTq ? questionErrors[currentTq.testQuestionId] : null;
  const sharedPromptItem = sharedPromptTqId
    ? flatQuestions.find((item) => item.tq.testQuestionId === sharedPromptTqId)
    : null;

  return (
    <div
      data-inline-editor-root
      className={`h-[100dvh] flex flex-col overflow-hidden transition-colors ${
        highContrast ? "bg-[#0d1117] text-slate-100" : "bg-white text-slate-900"
      }`}
    >
      {/* 1. Prometric Two-Tier Fixed Top Header */}
      <header className="shrink-0 z-30">
        {/* Tier-1: Black Status & Action Bar */}
        <div className="bg-[#111111] text-white h-12 px-3 sm:px-4 flex items-center justify-between gap-2 border-b border-black">
          {/* Left: Back to Tests + Logo + Q# + Inline Section Title */}
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <Link
              href="/admin/tests"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-[2px] border border-white/20 bg-white/5 hover:bg-white/15 text-xs font-bold text-white shrink-0 transition-colors"
              title={t("টেস্ট তালিকায় ফিরুন", "Back to Tests")}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t("টেস্ট", "Tests")}</span>
            </Link>

            <Image
              src="/images/hasib-khan-logo.png"
              alt="Hasib Khan Academy"
              width={26}
              height={26}
              className="w-6 h-6 rounded-full object-cover ring-1 ring-white/25 shrink-0 hidden sm:block"
            />

            {currentItem ? (
              <span className="text-xs sm:text-sm font-bold whitespace-nowrap shrink-0">
                {t("প্রশ্ন", "Question")} {currentItem.localIdx + 1}/{currentSectionQuestions.length}
              </span>
            ) : (
              <span className="text-xs font-bold text-white/60 whitespace-nowrap shrink-0">
                {t("প্রশ্ন নেই", "No Questions")}
              </span>
            )}

            {activeSection && (
              <>
                <span className="text-white/35 hidden sm:inline">|</span>
                <div className="min-w-0 max-w-[260px] sm:max-w-xs">
                  <InlineField
                    value={activeSection.title}
                    onSave={(next) =>
                      patchSectionFields(activeSection, {
                        title: next.trim() || activeSection.title,
                      })
                    }
                    placeholder="Section title…"
                    autoEdit={autoEditId === `sec-title-${activeSection.id}`}
                    onAutoEditConsumed={() => setAutoEditId(null)}
                    className="text-xs sm:text-sm font-semibold text-white/95 hover:bg-white/10"
                    inputClassName="text-xs sm:text-sm font-semibold"
                    ariaLabel="Section title"
                  />
                </div>

                {/* Section Actions Popover */}
                <div className="relative shrink-0" data-popover-root>
                  <button
                    type="button"
                    onClick={() => setSectionMenuOpen((v) => !v)}
                    title="Section settings"
                    className={`p-1 rounded-[2px] transition-colors ${
                      sectionMenuOpen
                        ? "bg-[#6d912a] text-white"
                        : "text-white/70 hover:text-white hover:bg-white/15"
                    }`}
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </button>

                  {sectionMenuOpen && (
                    <div className="absolute left-0 top-9 w-72 rounded-[3px] border border-slate-300 bg-white text-slate-900 shadow-2xl p-3.5 space-y-3 z-50">
                      <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                        <span className="text-xs font-bold">Section Settings</span>
                        <button
                          type="button"
                          onClick={() => setSectionMenuOpen(false)}
                          className="text-slate-400 hover:text-slate-700"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600">
                          Section Skill
                        </label>
                        <select
                          value={activeSection.skill || ""}
                          onChange={(e) =>
                            patchSectionFields(activeSection, {
                              skill: e.target.value || null,
                            })
                          }
                          className="w-full h-8 px-2 rounded-[2px] border border-slate-300 bg-white text-xs font-semibold"
                        >
                          <option value="">None</option>
                          {SKILLS.map((sk) => (
                            <option key={sk} value={sk}>
                              {sk}
                            </option>
                          ))}
                        </select>
                        {activeSection.skill && activeSection.questions.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              patchSectionFields(activeSection, {
                                skill: activeSection.skill,
                                applySkillToQuestions: true,
                              })
                            }
                            className="text-[11px] font-bold text-[#557420] hover:underline"
                          >
                            Apply {activeSection.skill} to all {activeSection.questions.length} questions
                          </button>
                        )}
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600">
                          Set Marks for All Questions in Section
                        </label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={0}
                            max={999.99}
                            step="0.5"
                            value={bulkSectionMarks}
                            onChange={(e) => setBulkSectionMarks(e.target.value)}
                            placeholder="e.g. 5"
                            className="flex-1 h-8 px-2 rounded-[2px] border border-slate-300 text-xs font-mono"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const val = Number(bulkSectionMarks);
                              if (!Number.isFinite(val) || val < 0) return;
                              patchSectionFields(activeSection, { applyMarksToQuestions: val });
                              setBulkSectionMarks("");
                            }}
                            className="h-8 px-3 rounded-[2px] bg-[#6d912a] hover:bg-[#7ba232] text-white text-xs font-bold"
                          >
                            Apply
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-200 gap-1.5">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={activeSectionIdx <= 0}
                            onClick={() => moveSection(activeSectionIdx, -1)}
                            className="px-2 py-1 rounded-[2px] border border-slate-300 text-xs font-bold hover:bg-slate-100 disabled:opacity-40"
                            title="Move section up"
                          >
                            <ChevronUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={activeSectionIdx >= test.sections.length - 1}
                            onClick={() => moveSection(activeSectionIdx, 1)}
                            className="px-2 py-1 rounded-[2px] border border-slate-300 text-xs font-bold hover:bg-slate-100 disabled:opacity-40"
                            title="Move section down"
                          >
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => deleteSection(activeSection)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[2px] border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-bold"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete Section
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Center: Prometric Duration Clock (Clickable → Test Settings) */}
          <button
            type="button"
            onClick={() => setTestSettingsOpen(true)}
            title="Click to edit test duration & settings"
            className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-[2px] hover:bg-white/10 transition-colors shrink-0"
          >
            <Clock className="w-4 h-4 text-white/80" />
            <span className="font-mono font-bold text-base tracking-wider tabular-nums text-white">
              {String(test.durationMin).padStart(2, "0")}:00
            </span>
          </button>

          {/* Right: Save Status + Publish Button */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-semibold">
              {pendingSaves > 0 ? (
                <span className="inline-flex items-center gap-1 text-amber-300">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{t("সংরক্ষণ হচ্ছে…", "Saving…")}</span>
                </span>
              ) : globalSaveError ? (
                <button
                  type="button"
                  onClick={retryAllFailed}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] bg-rose-600 text-white hover:bg-rose-500"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Retry</span>
                </button>
              ) : hasSavedOnce ? (
                <span className="inline-flex items-center gap-1 text-emerald-400">
                  <Check className="w-3.5 h-3.5" />
                  <span>{t("সংরক্ষিত", "Saved")}</span>
                </span>
              ) : null}
            </div>

            {test.status === "PUBLISHED" ? (
              <button
                type="button"
                onClick={() =>
                  patchTestFields({ status: "DRAFT" }, { status: test.status })
                }
                title="Click to switch back to Draft"
                className="px-3 py-1.5 rounded-[3px] bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Published</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => attemptPublishTest(false)}
                className="px-3.5 py-1.5 rounded-[3px] bg-[#f3d299] hover:bg-[#eac077] text-[#1c160b] border border-[#d6ae65] font-bold text-xs shadow-xs transition-colors whitespace-nowrap"
              >
                {t("পাবলিশ করুন", "Publish Test")}
              </button>
            )}
          </div>
        </div>

        {/* Tier-2: Prometric Olive-Green Sub-Bar */}
        <div className="bg-[#6d912a] text-white h-9 px-3 sm:px-4 flex items-center justify-between gap-2 text-xs border-b border-[#557320]">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span className="font-bold whitespace-nowrap hidden sm:inline">
              Hasib Khan Academy
            </span>
            <span className="opacity-65 hidden sm:inline">·</span>
            <div className="min-w-0 max-w-md">
              <InlineField
                value={isBn ? test.titleBn : test.titleEn}
                onSave={(next) => {
                  const trimmed = next.trim();
                  if (!trimmed) return;
                  if (isBn) {
                    patchTestFields({ titleBn: trimmed }, { titleBn: test.titleBn });
                  } else {
                    patchTestFields({ titleEn: trimmed }, { titleEn: test.titleEn });
                  }
                }}
                placeholder={isBn ? "টেস্টের শিরোনাম (বাংলা)…" : "Test title (English)…"}
                className="text-xs font-semibold text-white hover:bg-black/15"
                inputClassName="text-xs font-semibold"
                ariaLabel="Test title"
              />
            </div>
            <span className="hidden lg:inline-flex px-1.5 py-0.5 rounded-[2px] bg-black/20 text-[10px] font-bold uppercase tracking-wider">
              Admin Editor
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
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
              className="px-2 py-0.5 rounded-[2px] border border-white/35 bg-black/20 hover:bg-black/30 text-[10px] sm:text-[11px] font-bold text-white"
            >
              <span className="sm:hidden">
                {showFurigana ? "かな/Romaji ON" : "かな/Romaji OFF"}
              </span>
              <span className="hidden sm:inline">
                {showFurigana ? "ふりがな / Romaji ON" : "ふりがな / Romaji OFF"}
              </span>
            </button>

            <Link
              href={`/admin/tests/${test.id}/analytics`}
              className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] border border-white/35 bg-black/20 hover:bg-black/30 text-[11px] font-bold text-white"
              title="View Test Analytics"
            >
              <BarChart3 className="w-3 h-3" />
              <span>Analytics</span>
            </Link>

            <a
              href={`/test?test=${test.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] border border-white/35 bg-black/20 hover:bg-black/30 text-[11px] font-bold text-white"
              title="Open Live CBT Test Engine in new tab"
            >
              <ExternalLink className="w-3 h-3" />
              <span className="hidden sm:inline">Live CBT</span>
            </a>

            <button
              type="button"
              onClick={toggleFullscreen}
              title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
              className="p-1 rounded-[2px] border border-white/35 bg-black/20 hover:bg-black/30 text-white hidden md:inline-flex"
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Section Bar (< md) */}
        <div
          className={`md:hidden h-9 px-2 flex items-center gap-1.5 overflow-x-auto text-[11px] border-b no-scrollbar ${
            highContrast
              ? "bg-[#161b22] border-slate-700"
              : "bg-[#f3f4f6] border-slate-300"
          }`}
        >
          {test.sections.map((sec, sIdx) => {
            const isCurrentSec = activeSection?.id === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => selectSection(sec)}
                className={`px-2.5 py-1 rounded-[2px] font-bold shrink-0 flex items-center gap-1 ${
                  isCurrentSec
                    ? "bg-[#6d912a] text-white"
                    : highContrast
                    ? "text-slate-200 hover:bg-slate-800"
                    : "text-slate-700 hover:bg-slate-200"
                }`}
              >
                <span>
                  {sIdx + 1}. {sec.title.split("(")[0]}
                </span>
                <span className="text-[10px] opacity-75">({sec.questions.length})</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={addSection}
            className="px-2 py-1 rounded-[2px] border border-dashed border-[#6d912a] text-[#557420] font-bold shrink-0 flex items-center gap-0.5"
          >
            <Plus className="w-3 h-3" /> Section
          </button>
        </div>
      </header>

      {/* 2. Main Workspace: Dual Prometric Left Rail + White Question Canvas */}
      <main className="flex-1 overflow-hidden flex">
        {/* Outer-Left Rail: Vertical Section Tabs (md+) */}
        <aside
          className={`hidden md:flex flex-col items-center w-[58px] shrink-0 border-r py-2.5 px-1 gap-3 overflow-y-auto ${
            highContrast
              ? "bg-[#161b22] border-slate-700"
              : "bg-[#f3f4f6] border-slate-300"
          }`}
        >
          {test.sections.map((sec, sIdx) => {
            const secQuestions = sec.questions;
            const secComplete = secQuestions.filter(
              (tq) => getQuestionIssues(tq.question).length === 0
            ).length;
            const pct =
              secQuestions.length > 0
                ? Math.round((secComplete / secQuestions.length) * 100)
                : 0;
            const isCurrentSec = activeSection?.id === sec.id;
            const shortLabel = sec.title.split("(")[0].trim().slice(0, 5) || `S${sIdx + 1}`;

            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => selectSection(sec)}
                title={`${sIdx + 1}. ${sec.title} (${secComplete}/${secQuestions.length} ready)`}
                className={`w-full flex flex-col items-center gap-1.5 py-1 rounded-[2px] transition-colors ${
                  isCurrentSec
                    ? highContrast
                      ? "bg-slate-800 text-white"
                      : "bg-white text-slate-900 shadow-2xs ring-1 ring-slate-300"
                    : highContrast
                    ? "text-slate-400 hover:text-white"
                    : "text-slate-600 hover:bg-slate-200/70"
                }`}
              >
                <span className="text-[10px] font-bold leading-none truncate max-w-[48px]">
                  {shortLabel}
                  {sec.title.split("(")[0].trim().length > 5 ? "…" : ""}
                </span>
                <div className="w-2.5 h-14 rounded-full bg-slate-300 overflow-hidden relative flex flex-col justify-end">
                  <div
                    className={`w-full transition-all duration-200 ${
                      isCurrentSec ? "bg-[#6d912a]" : "bg-[#8eb04a]"
                    }`}
                    style={{ height: `${Math.max(isCurrentSec ? 15 : 0, pct)}%` }}
                  />
                </div>
                <span className="text-[9px] font-mono opacity-80">
                  {secComplete}/{secQuestions.length}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={addSection}
            title="Add new section"
            className="w-10 h-9 rounded-[2px] border border-dashed border-[#6d912a] text-[#557420] hover:bg-[#6d912a] hover:text-white flex items-center justify-center transition-colors shrink-0 mt-1"
          >
            <Plus className="w-4 h-4" />
          </button>
        </aside>

        {/* Inner-Left Rail: Active Section Question Number Ribbon (md+) */}
        <aside
          className={`hidden md:flex flex-col items-center w-[54px] shrink-0 border-r py-2.5 px-1.5 gap-1.5 overflow-y-auto ${
            highContrast
              ? "bg-[#0d1117] border-slate-700"
              : "bg-white border-slate-300"
          }`}
        >
          {currentSectionQuestions.map((item) => {
            const isCurr = currentItem?.tq.testQuestionId === item.tq.testQuestionId;
            return (
              <button
                key={item.tq.testQuestionId}
                type="button"
                onClick={() => {
                  setActiveEmptySectionId(null);
                  setCurrentIndex(item.globalIdx);
                }}
                title={`Question ${item.localIdx + 1} (#${item.globalIdx + 1}) — ${item.tq.marks} pts${
                  item.incomplete ? " (Incomplete)" : ""
                }`}
                style={
                  isCurr
                    ? { clipPath: "polygon(0 0, 82% 0, 100% 50%, 82% 100%, 0 100%)" }
                    : undefined
                }
                className={`relative w-10 h-7 text-xs font-bold flex items-center justify-center transition-colors shrink-0 ${
                  isCurr
                    ? "bg-[#6d912a] text-white pr-1.5"
                    : !item.incomplete
                    ? highContrast
                      ? "bg-slate-700 text-white border border-slate-500 rounded-[2px]"
                      : "bg-[#cfd6dc] text-slate-900 border border-slate-400 rounded-[2px] hover:bg-slate-300"
                    : highContrast
                    ? "bg-[#161b22] text-slate-200 border border-slate-600 rounded-[2px] hover:bg-slate-800"
                    : "bg-white text-slate-800 border border-slate-400 rounded-[2px] hover:bg-slate-100"
                }`}
              >
                <span>{item.localIdx + 1}</span>
                {item.incomplete && (
                  <span
                    className={`absolute top-0.5 right-0.5 w-2 h-2 rounded-full ${
                      isCurr ? "bg-amber-300 ring-1 ring-black/40" : "bg-amber-500"
                    }`}
                  />
                )}
              </button>
            );
          })}

          {activeSection && (
            <button
              type="button"
              onClick={() => addQuestion(activeSection)}
              title="Add question to this section"
              className="w-10 h-7 rounded-[2px] border border-dashed border-[#6d912a] text-[#557420] hover:bg-[#6d912a] hover:text-white flex items-center justify-center transition-colors shrink-0 mt-1"
            >
              <Plus className="w-4 h-4" />
            </button>
          )}
        </aside>

        {/* Central Exam Content Canvas */}
        <div className="relative flex-1 overflow-hidden flex flex-col">
          {/* Subtle Rotated Tiled Academy Logo Watermark (identical to CbtRunnerClient) */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 z-0 overflow-hidden flex items-center justify-center"
          >
            <div
              className={`grid grid-cols-4 sm:grid-cols-7 gap-16 sm:gap-24 shrink-0 -rotate-12 scale-125 grayscale transition-opacity ${
                highContrast ? "opacity-[0.045] brightness-150" : "opacity-[0.035]"
              }`}
            >
              {Array.from({ length: 49 }).map((_, idx) => (
                <Image
                  key={idx}
                  src="/images/hasib-khan-logo.png"
                  alt=""
                  width={144}
                  height={144}
                  className="w-28 h-28 sm:w-36 sm:h-36 object-contain"
                />
              ))}
            </div>
          </div>

          <div className="relative z-10 flex-1 overflow-y-auto px-4 sm:px-8 py-4 sm:py-6">
            <div className="max-w-5xl mx-auto space-y-4">
              {/* Empty Test or Empty Section State */}
              {!activeSection ? (
                <div className="my-16 max-w-md mx-auto rounded-[3px] border border-slate-300 bg-white p-8 text-center shadow-xs space-y-3 text-slate-900">
                  <h2 className="text-base font-bold">No sections yet</h2>
                  <p className="text-xs text-slate-500">
                    Create your first section (e.g. Script & Vocabulary, Conversation, Reading, Listening) to start authoring questions.
                  </p>
                  <button
                    type="button"
                    onClick={addSection}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[2px] bg-[#6d912a] hover:bg-[#7ba232] text-white text-xs font-bold"
                  >
                    <Plus className="w-4 h-4" />
                    Add First Section
                  </button>
                </div>
              ) : (
                <>
                  {/* Prometric Soft-Blue Instruction Banner (Single-click Inline Editable) */}
                  <div
                    className={`px-4 py-2 rounded-[2px] border text-sm font-medium ${
                      highContrast
                        ? "bg-[#162838] border-sky-700 text-sky-100"
                        : "bg-[#e8f4fc] border-[#cbe4f7] text-slate-900"
                    }`}
                  >
                    <InlineField
                      value={activeSection.instructions || ""}
                      onSave={(next) =>
                        patchSectionFields(activeSection, {
                          instructions: next.trim() || null,
                        })
                      }
                      multiline
                      placeholder="Click to add section instructions (shown in the blue CBT banner)…"
                      ariaLabel="Section instructions"
                      className="text-sm font-medium"
                    />
                  </div>

                  {!currentItem || !currentTq || !currentQ ? (
                    <div className="my-12 max-w-md mx-auto rounded-[3px] border border-slate-300 bg-white p-8 text-center shadow-xs space-y-3 text-slate-900">
                      <h2 className="text-base font-bold">
                        {activeSection.title} has no questions yet
                      </h2>
                      <p className="text-xs text-slate-500">
                        Click below to add the first question to this section and edit it directly in the Prometric CBT layout.
                      </p>
                      <button
                        type="button"
                        onClick={() => addQuestion(activeSection)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[2px] bg-[#6d912a] hover:bg-[#7ba232] text-white text-xs font-bold"
                      >
                        <Plus className="w-4 h-4" />
                        Add Question
                      </button>
                    </div>
                  ) : (
                    <>
                      {/* Error / Incomplete Inline Alerts */}
                      {currentError && (
                        <div className="rounded-[2px] border border-rose-400 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-800 flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            {currentError}
                          </span>
                          <button
                            type="button"
                            onClick={retryAllFailed}
                            className="px-2 py-0.5 rounded-[2px] bg-rose-700 text-white text-[11px] font-bold"
                          >
                            Retry
                          </button>
                        </div>
                      )}

                      {/* Compact Authoring Strip: Your Language (BN) + Question Meta & Tools */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                        {/* Left: Prometric "Your Language (BN)" Toggle Button */}
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            aria-pressed={showAltPrompt}
                            onClick={() => setShowAltPrompt((v) => !v)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] border text-xs font-medium transition-colors ${
                              showAltPrompt
                                ? highContrast
                                  ? "bg-sky-900/60 border-sky-500 text-sky-100"
                                  : "bg-[#e8f4fc] border-[#3b82f6] text-slate-900"
                                : highContrast
                                ? "bg-[#161b22] border-slate-600 text-slate-200 hover:bg-slate-800"
                                : "bg-white border-slate-400 text-slate-800 hover:bg-slate-50"
                            }`}
                          >
                            <FileText className="w-3.5 h-3.5 text-slate-500" />
                            <span>
                              {showAltPrompt
                                ? t("বাংলা লুকান", "Hide Your Language (BN)")
                                : currentQ.promptBn?.trim()
                                ? t("Your Language (বাংলা)", "Your Language (BN)")
                                : t("+ বাংলা অনুবাদ যোগ করুন", "+ Add Your Language (BN)")}
                            </span>
                          </button>

                          {currentIssues.length > 0 && (
                            <span
                              title={currentIssues.join(" · ")}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] bg-amber-50 border border-amber-300 text-amber-800 text-[11px] font-bold"
                            >
                              <AlertTriangle className="w-3 h-3" />
                              <span>{currentIssues[0]}</span>
                            </span>
                          )}
                        </div>

                        {/* Right: Inline Question Controls (Marks, Skill, Media, Passage, Reorder, Details/AI) */}
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          {/* Inline Marks */}
                          <label className="inline-flex items-center gap-1 px-2 h-7 rounded-[2px] border border-slate-300 bg-white text-slate-800 font-bold">
                            <span className="text-slate-500">Marks:</span>
                            <input
                              type="number"
                              min={0}
                              max={999.99}
                              step="0.25"
                              value={currentTq.marks}
                              onChange={(e) => {
                                const val = Math.max(0, Math.min(999.99, Number(e.target.value) || 0));
                                mutateAndSaveQuestion(
                                  currentTq,
                                  (curr) => ({ ...curr, marks: val }),
                                  true
                                );
                              }}
                              className="w-12 text-right font-mono font-bold outline-none bg-transparent"
                            />
                          </label>

                          {/* Skill */}
                          <select
                            value={currentQ.skill}
                            onChange={(e) =>
                              mutateAndSaveQuestion(currentTq, (curr) => ({
                                ...curr,
                                question: { ...curr.question, skill: e.target.value },
                              }))
                            }
                            className="h-7 px-1.5 rounded-[2px] border border-slate-300 bg-white text-slate-800 font-bold"
                          >
                            {SKILLS.map((sk) => (
                              <option key={sk} value={sk}>
                                {sk}
                              </option>
                            ))}
                          </select>

                          {/* Toggle Passage Split-Pane */}
                          <button
                            type="button"
                            onClick={() => {
                              if (currentQ.group?.passage !== undefined && currentQ.group !== null) {
                                if (!confirm("Remove passage from this question?")) return;
                                mutateAndSaveQuestion(currentTq, (curr) => ({
                                  ...curr,
                                  question: { ...curr.question, group: null },
                                }));
                              } else {
                                mutateAndSaveQuestion(currentTq, (curr) => ({
                                  ...curr,
                                  question: {
                                    ...curr.question,
                                    group: {
                                      id: curr.question.groupId || "new",
                                      kind: "READING",
                                      passage: "",
                                      mediaUrl: null,
                                      playLimit: 2,
                                      transcripts: null,
                                    },
                                  },
                                }));
                                setAutoEditId(`q-passage-${currentTq.testQuestionId}`);
                              }
                            }}
                            className={`inline-flex items-center gap-1 px-2 h-7 rounded-[2px] border font-bold ${
                              currentQ.group
                                ? "bg-[#e8f4fc] border-sky-400 text-sky-900"
                                : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
                            }`}
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>{currentQ.group ? "Passage ✓" : "+ Passage"}</span>
                          </button>

                          {/* Upload Image */}
                          <label className="inline-flex items-center gap-1 px-2 h-7 rounded-[2px] border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 font-bold cursor-pointer">
                            {uploadingKey === `q-img-${currentTq.testQuestionId}` ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <ImageIcon className="w-3.5 h-3.5" />
                            )}
                            <span>{currentQ.imageUrl ? "Replace Img" : "+ Image"}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                e.target.value = "";
                                if (!file) return;
                                try {
                                  const url = await uploadMedia(
                                    file,
                                    "question-image",
                                    `q-img-${currentTq.testQuestionId}`
                                  );
                                  mutateAndSaveQuestion(currentTq, (curr) => ({
                                    ...curr,
                                    question: { ...curr.question, imageUrl: url },
                                  }));
                                } catch (err: unknown) {
                                  setGlobalSaveError((err as Error).message);
                                }
                              }}
                            />
                          </label>

                          {/* Upload Audio */}
                          <label className="inline-flex items-center gap-1 px-2 h-7 rounded-[2px] border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 font-bold cursor-pointer">
                            {uploadingKey === `q-aud-${currentTq.testQuestionId}` ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Music2 className="w-3.5 h-3.5" />
                            )}
                            <span>{currentQ.audioUrl ? "Replace Audio" : "+ Audio"}</span>
                            <input
                              type="file"
                              accept="audio/*"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                e.target.value = "";
                                if (!file) return;
                                try {
                                  const url = await uploadMedia(
                                    file,
                                    "question-audio",
                                    `q-aud-${currentTq.testQuestionId}`
                                  );
                                  mutateAndSaveQuestion(currentTq, (curr) => ({
                                    ...curr,
                                    question: { ...curr.question, audioUrl: url },
                                  }));
                                } catch (err: unknown) {
                                  setGlobalSaveError((err as Error).message);
                                }
                              }}
                            />
                          </label>

                          {/* Reorder / Duplicate / Delete */}
                          <button
                            type="button"
                            disabled={currentItem.localIdx === 0}
                            onClick={() => moveQuestion(activeSection, currentItem.localIdx, -1)}
                            title="Move question up"
                            className="w-7 h-7 rounded-[2px] border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 flex items-center justify-center disabled:opacity-40"
                          >
                            <ChevronUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={currentItem.localIdx >= activeSection.questions.length - 1}
                            onClick={() => moveQuestion(activeSection, currentItem.localIdx, 1)}
                            title="Move question down"
                            className="w-7 h-7 rounded-[2px] border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 flex items-center justify-center disabled:opacity-40"
                          >
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => duplicateQuestion(activeSection, currentTq)}
                            title="Duplicate question"
                            className="w-7 h-7 rounded-[2px] border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 flex items-center justify-center"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteQuestion(activeSection.id, currentTq)}
                            title="Remove question"
                            className="w-7 h-7 rounded-[2px] border border-rose-300 bg-white text-rose-600 hover:bg-rose-50 flex items-center justify-center"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>

                          {/* Details & AI Popover */}
                          <div className="relative" data-popover-root>
                            <button
                              type="button"
                              onClick={() => setDetailsMenuOpen((v) => !v)}
                              className={`inline-flex items-center gap-1 px-2 h-7 rounded-[2px] border font-bold ${
                                detailsMenuOpen
                                  ? "bg-[#6d912a] border-[#597721] text-white"
                                  : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
                              }`}
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>AI & Details</span>
                            </button>

                            {detailsMenuOpen && (
                              <div className="absolute right-0 top-8 w-80 rounded-[3px] border border-slate-300 bg-white text-slate-900 shadow-2xl p-3.5 space-y-3 z-50">
                                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                                  <span className="text-xs font-bold">Question Details & AI</span>
                                  <button
                                    type="button"
                                    onClick={() => setDetailsMenuOpen(false)}
                                    className="text-slate-400 hover:text-slate-700"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                {/* AI Quick Actions */}
                                <div className="space-y-1.5">
                                  <div className="text-[10px] font-bold uppercase text-slate-500">
                                    AI Assistant
                                  </div>
                                  <div className="grid grid-cols-1 gap-1.5">
                                    {(
                                      [
                                        { task: "improve_prompt", label: "AI Improve Prompt" },
                                        {
                                          task: "generate_explanation_bn",
                                          label: "AI Generate Bangla Explanation",
                                        },
                                        { task: "generate_tags", label: "AI Suggest Tags" },
                                      ] as const
                                    ).map(({ task, label }) => {
                                      const key = `${currentTq.testQuestionId}-${task}`;
                                      const busy = aiBusyKey === key;
                                      return (
                                        <button
                                          key={task}
                                          type="button"
                                          disabled={busy}
                                          onClick={async () => {
                                            try {
                                              if (task === "improve_prompt") {
                                                const json = await runAi(key, task, {
                                                  prompt: currentQ.prompt,
                                                  promptBn: currentQ.promptBn,
                                                });
                                                if (json?.prompt) {
                                                  mutateAndSaveQuestion(currentTq, (curr) => ({
                                                    ...curr,
                                                    question: {
                                                      ...curr.question,
                                                      prompt: String(json.prompt),
                                                      promptBn: json.promptBn
                                                        ? String(json.promptBn)
                                                        : curr.question.promptBn,
                                                    },
                                                  }));
                                                }
                                              } else if (task === "generate_explanation_bn") {
                                                const json = await runAi(key, task, {
                                                  prompt: currentQ.prompt,
                                                  options: currentQ.content.options,
                                                  correctOptionId:
                                                    currentQ.answerKey.correctOptionId,
                                                });
                                                if (json?.explanationBn) {
                                                  mutateAndSaveQuestion(currentTq, (curr) => ({
                                                    ...curr,
                                                    question: {
                                                      ...curr.question,
                                                      explanationBn: String(json.explanationBn),
                                                    },
                                                  }));
                                                }
                                              } else if (task === "generate_tags") {
                                                const json = await runAi(key, task, {
                                                  prompt: currentQ.prompt,
                                                  skill: currentQ.skill,
                                                });
                                                if (Array.isArray(json?.tags)) {
                                                  const nextTags = json.tags.map(String);
                                                  mutateAndSaveQuestion(currentTq, (curr) => ({
                                                    ...curr,
                                                    question: { ...curr.question, tags: nextTags },
                                                  }));
                                                }
                                              }
                                            } catch (err: unknown) {
                                              setGlobalSaveError((err as Error).message);
                                            }
                                          }}
                                          className="flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-[2px] border border-slate-300 bg-slate-50 hover:bg-[#e8f4fc] hover:border-sky-400 text-xs font-bold text-slate-800 disabled:opacity-50"
                                        >
                                          {busy ? (
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                          ) : (
                                            <Sparkles className="w-3.5 h-3.5 text-[#6d912a]" />
                                          )}
                                          <span>{label}</span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>

                                {/* Difficulty & Status */}
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                                      Difficulty (1-5)
                                    </label>
                                    <input
                                      type="number"
                                      min={1}
                                      max={5}
                                      value={currentQ.difficulty}
                                      onChange={(e) =>
                                        mutateAndSaveQuestion(currentTq, (curr) => ({
                                          ...curr,
                                          question: {
                                            ...curr.question,
                                            difficulty: Math.max(
                                              1,
                                              Math.min(5, Number(e.target.value) || 1)
                                            ),
                                          },
                                        }))
                                      }
                                      className="w-full h-7 px-2 rounded-[2px] border border-slate-300 text-xs font-mono"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                                      Status
                                    </label>
                                    <select
                                      value={currentQ.status}
                                      onChange={(e) =>
                                        mutateAndSaveQuestion(currentTq, (curr) => ({
                                          ...curr,
                                          question: { ...curr.question, status: e.target.value },
                                        }))
                                      }
                                      className="w-full h-7 px-2 rounded-[2px] border border-slate-300 text-xs font-semibold"
                                    >
                                      <option value="DRAFT">DRAFT</option>
                                      <option value="PUBLISHED">PUBLISHED</option>
                                    </select>
                                  </div>
                                </div>

                                {/* Tags */}
                                <div className="space-y-1.5">
                                  <div className="text-[10px] font-bold uppercase text-slate-500">
                                    Tags
                                  </div>
                                  <div className="flex flex-wrap gap-1">
                                    {currentQ.tags.map((tag) => (
                                      <span
                                        key={tag}
                                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[2px] bg-slate-100 border border-slate-300 text-[11px]"
                                      >
                                        {tag}
                                        <button
                                          type="button"
                                          onClick={() =>
                                            mutateAndSaveQuestion(currentTq, (curr) => ({
                                              ...curr,
                                              question: {
                                                ...curr.question,
                                                tags: curr.question.tags.filter((x) => x !== tag),
                                              },
                                            }))
                                          }
                                          className="text-slate-400 hover:text-rose-600"
                                        >
                                          <X className="w-2.5 h-2.5" />
                                        </button>
                                      </span>
                                    ))}
                                  </div>
                                  <div className="flex gap-1">
                                    <input
                                      type="text"
                                      value={tagDraft}
                                      onChange={(e) => setTagDraft(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter" && tagDraft.trim()) {
                                          e.preventDefault();
                                          const nextTag = tagDraft.trim();
                                          if (!currentQ.tags.includes(nextTag)) {
                                            mutateAndSaveQuestion(currentTq, (curr) => ({
                                              ...curr,
                                              question: {
                                                ...curr.question,
                                                tags: [...curr.question.tags, nextTag],
                                              },
                                            }));
                                          }
                                          setTagDraft("");
                                        }
                                      }}
                                      placeholder="Add tag + Enter"
                                      className="flex-1 h-7 px-2 rounded-[2px] border border-slate-300 text-xs"
                                    />
                                  </div>
                                </div>

                                {/* Explanation EN */}
                                <div className="space-y-1">
                                  <div className="text-[10px] font-bold uppercase text-slate-500">
                                    Explanation (EN)
                                  </div>
                                  <InlineField
                                    value={currentQ.explanationEn || ""}
                                    onSave={(next) =>
                                      mutateAndSaveQuestion(currentTq, (curr) => ({
                                        ...curr,
                                        question: {
                                          ...curr.question,
                                          explanationEn: next.trim() || null,
                                        },
                                      }))
                                    }
                                    multiline
                                    placeholder="Optional English explanation…"
                                    className="text-xs border border-slate-200 p-1 bg-slate-50"
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Your Language (BN) Expandable Box */}
                      {showAltPrompt && (
                        <div
                          className={`px-4 py-2.5 rounded-[2px] border text-sm leading-relaxed ${
                            highContrast
                              ? "bg-[#161b22] border-slate-600 text-slate-200"
                              : "bg-[#f8fafc] border-slate-300 text-slate-700"
                          }`}
                        >
                          <InlineField
                            key={`${currentTq.testQuestionId}-promptBn`}
                            value={currentQ.promptBn || ""}
                            onSave={(next) =>
                              mutateAndSaveQuestion(currentTq, (curr) => ({
                                ...curr,
                                question: { ...curr.question, promptBn: next.trim() || null },
                              }))
                            }
                            multiline
                            richText
                            showFurigana={showFurigana}
                            placeholder="Click to write Bangla translation / Your Language prompt…"
                            ariaLabel="Bangla prompt"
                          />
                        </div>
                      )}

                      {/* Question Body: Split-Pane when Passage exists, Single-Column otherwise */}
                      {currentQ.group ? (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-0 lg:divide-x lg:divide-slate-300 items-start pt-1">
                          {/* Left Pane: Reading Passage + Audio + Image */}
                          <div className="lg:pr-6 space-y-4">
                            {currentQ.audioUrl && (
                              <div className="flex items-center gap-2 p-2.5 rounded-[2px] border border-slate-300 bg-slate-50">
                                <Volume2 className="w-4 h-4 text-[#6d912a] shrink-0" />
                                <audio controls src={currentQ.audioUrl} className="h-8 flex-1" />
                                <button
                                  type="button"
                                  onClick={() =>
                                    mutateAndSaveQuestion(currentTq, (curr) => ({
                                      ...curr,
                                      question: { ...curr.question, audioUrl: null },
                                    }))
                                  }
                                  className="p-1 text-slate-400 hover:text-rose-600"
                                  title="Remove audio"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            )}

                            <div
                              className={`p-4 rounded-[2px] border ${
                                highContrast
                                  ? "bg-[#161b22] border-slate-600 text-slate-100"
                                  : "bg-white border-slate-400 text-slate-900"
                              }`}
                            >
                              <div className="flex items-center justify-between text-xs font-bold text-[#6d912a] mb-2.5 pb-1.5 border-b border-slate-200">
                                <span className="flex items-center gap-1.5">
                                  <BookOpen className="w-4 h-4" />
                                  <span>{t("পাঠ্য / নোটিশ", "Reading Passage / Notice")}</span>
                                </span>
                                <span className="text-[10px] font-normal text-slate-400">
                                  Click text to edit · Underline & Romaji supported
                                </span>
                              </div>
                              <div className={`${optionTextSizeClass} leading-relaxed`}>
                                <InlineField
                                  key={`${currentTq.testQuestionId}-passage`}
                                  value={currentQ.group.passage || ""}
                                  onSave={(next) =>
                                    mutateAndSaveQuestion(currentTq, (curr) => ({
                                      ...curr,
                                      question: {
                                        ...curr.question,
                                        group: curr.question.group
                                          ? { ...curr.question.group, passage: next }
                                          : null,
                                      },
                                    }))
                                  }
                                  multiline
                                  richText
                                  showFurigana={showFurigana}
                                  autoEdit={autoEditId === `q-passage-${currentTq.testQuestionId}`}
                                  onAutoEditConsumed={() => setAutoEditId(null)}
                                  placeholder="Click to type reading passage or notice…"
                                  ariaLabel="Reading passage"
                                />
                              </div>
                            </div>

                            {currentQ.imageUrl && (
                              <div className="relative border border-slate-300 rounded-[2px] p-2 bg-white">
                                <button
                                  type="button"
                                  onClick={() => setZoomImage(currentQ.imageUrl!)}
                                  className="block w-full cursor-zoom-in"
                                >
                                  <img
                                    src={currentQ.imageUrl}
                                    alt="Question Illustration"
                                    className="w-full max-h-72 object-contain mx-auto"
                                  />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    mutateAndSaveQuestion(currentTq, (curr) => ({
                                      ...curr,
                                      question: { ...curr.question, imageUrl: null },
                                    }))
                                  }
                                  title="Remove image"
                                  className="absolute top-2 right-2 p-1 rounded-[2px] bg-black/70 text-white hover:bg-rose-600"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Right Pane: Rich Inline Prompt + Rectangular Options */}
                          <div className="lg:pl-6 space-y-5">
                            <div className={`${promptTextSizeClass} font-medium leading-loose tracking-wide`}>
                              <InlineField
                                key={`${currentTq.testQuestionId}-prompt-split`}
                                value={currentQ.prompt}
                                onSave={(next) =>
                                  mutateAndSaveQuestion(currentTq, (curr) => ({
                                    ...curr,
                                    question: { ...curr.question, prompt: next },
                                  }))
                                }
                                multiline
                                richText
                                showFurigana={showFurigana}
                                autoEdit={autoEditId === `q-prompt-${currentTq.testQuestionId}`}
                                onAutoEditConsumed={() => setAutoEditId(null)}
                                placeholder="Click to write question prompt (supports multi-line conversation, Underline & Romaji)…"
                                ariaLabel="Question prompt"
                              />
                            </div>

                            <OptionsEditor
                              tq={currentTq}
                              highContrast={highContrast}
                              optionTextSizeClass={optionTextSizeClass}
                              showFurigana={showFurigana}
                              uploadingKey={uploadingKey}
                              onMutate={mutateAndSaveQuestion}
                              onUploadMedia={uploadMedia}
                              onError={setGlobalSaveError}
                            />
                          </div>
                        </div>
                      ) : (
                        /* Standard Single-Column Prometric Flow */
                        <div className="max-w-3xl space-y-5 pt-1">
                          {currentQ.audioUrl && (
                            <div className="flex items-center gap-2 p-2.5 rounded-[2px] border border-slate-300 bg-slate-50">
                              <Volume2 className="w-4 h-4 text-[#6d912a] shrink-0" />
                              <audio controls src={currentQ.audioUrl} className="h-8 flex-1" />
                              <button
                                type="button"
                                onClick={() =>
                                  mutateAndSaveQuestion(currentTq, (curr) => ({
                                    ...curr,
                                    question: { ...curr.question, audioUrl: null },
                                  }))
                                }
                                className="p-1 text-slate-400 hover:text-rose-600"
                                title="Remove audio"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          )}

                          {currentQ.imageUrl && (
                            <div className="relative inline-block border border-slate-300 rounded-[2px] p-1.5 bg-white">
                              <button
                                type="button"
                                onClick={() => setZoomImage(currentQ.imageUrl!)}
                                className="block cursor-zoom-in"
                              >
                                <img
                                  src={currentQ.imageUrl}
                                  alt="Question Illustration"
                                  className="max-h-64 object-contain"
                                />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  mutateAndSaveQuestion(currentTq, (curr) => ({
                                    ...curr,
                                    question: { ...curr.question, imageUrl: null },
                                  }))
                                }
                                title="Remove image"
                                className="absolute top-2 right-2 p-1 rounded-[2px] bg-black/70 text-white hover:bg-rose-600"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}

                          <div className={`${promptTextSizeClass} font-medium leading-loose tracking-wide`}>
                            <InlineField
                              key={`${currentTq.testQuestionId}-prompt-single`}
                              value={currentQ.prompt}
                              onSave={(next) =>
                                mutateAndSaveQuestion(currentTq, (curr) => ({
                                  ...curr,
                                  question: { ...curr.question, prompt: next },
                                }))
                              }
                              multiline
                              richText
                              showFurigana={showFurigana}
                              autoEdit={autoEditId === `q-prompt-${currentTq.testQuestionId}`}
                              onAutoEditConsumed={() => setAutoEditId(null)}
                              placeholder="Click to write question prompt (Enter = new line for conversations, select text for Underline or Romaji)…"
                              ariaLabel="Question prompt"
                            />
                          </div>

                          <OptionsEditor
                            tq={currentTq}
                            highContrast={highContrast}
                            optionTextSizeClass={optionTextSizeClass}
                            showFurigana={showFurigana}
                            uploadingKey={uploadingKey}
                            onMutate={mutateAndSaveQuestion}
                            onUploadMedia={uploadMedia}
                            onError={setGlobalSaveError}
                          />
                        </div>
                      )}

                      {/* Post-Test Explanation (BN) Card */}
                      <div
                        className={`mt-6 max-w-3xl rounded-[2px] border px-4 py-3 ${
                          highContrast
                            ? "bg-[#161b22] border-slate-700 text-slate-200"
                            : "bg-slate-50/90 border-slate-200 text-slate-800"
                        }`}
                      >
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                          {t("ব্যাখ্যা (রেজাল্ট পেজে দেখাবে)", "Post-Test Explanation (BN)")}
                        </div>
                        <InlineField
                          key={`${currentTq.testQuestionId}-expBn`}
                          value={currentQ.explanationBn || ""}
                          onSave={(next) =>
                            mutateAndSaveQuestion(currentTq, (curr) => ({
                              ...curr,
                              question: { ...curr.question, explanationBn: next.trim() || null },
                            }))
                          }
                          multiline
                          richText
                          showFurigana={showFurigana}
                          placeholder="Click to add Bangla explanation shown to students after submission…"
                          className="text-sm"
                          ariaLabel="Bangla explanation"
                        />
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* 3. Prometric Black Bottom Footer Bar */}
      <footer className="relative shrink-0 bg-[#111111] text-white h-12 px-3 sm:px-4 flex items-center justify-between gap-2 border-t border-black z-20">
        {/* Left: Display Settings + Question Overview + Test Settings + Mark Distribution */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="relative" data-popover-root>
            <button
              type="button"
              onClick={() => setDisplaySettingsOpen((v) => !v)}
              title="Display Settings"
              className={`p-2 rounded-[2px] transition-colors ${
                displaySettingsOpen ? "bg-[#6d912a] text-white" : "text-white hover:bg-white/15"
              }`}
            >
              <Settings className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            {displaySettingsOpen && (
              <div className="absolute bottom-12 left-0 w-64 rounded-[3px] border border-slate-300 bg-white text-slate-900 shadow-2xl p-3.5 space-y-3 z-50">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <span className="text-xs font-bold">Display Settings</span>
                  <button
                    type="button"
                    onClick={() => setDisplaySettingsOpen(false)}
                    className="text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-600">Font Size</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(["sm", "md", "lg"] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setFontSize(sz)}
                        className={`py-1 rounded-[2px] border text-xs font-bold ${
                          fontSize === sz
                            ? "bg-[#6d912a] border-[#597721] text-white"
                            : "bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {sz === "sm" ? "A-" : sz === "md" ? "A" : "A+"}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-600">Contrast</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setHighContrast(false)}
                      className={`py-1 rounded-[2px] border text-xs font-bold ${
                        !highContrast
                          ? "bg-[#6d912a] border-[#597721] text-white"
                          : "bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      Standard
                    </button>
                    <button
                      type="button"
                      onClick={() => setHighContrast(true)}
                      className={`py-1 rounded-[2px] border text-xs font-bold ${
                        highContrast
                          ? "bg-[#6d912a] border-[#597721] text-white"
                          : "bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      High Contrast
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setGridDrawerOpen(true)}
            title="Question Overview & Search"
            className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-[2px] text-white hover:bg-white/15 transition-colors"
          >
            <LayoutGrid className="w-4 h-4 sm:w-5 sm:h-5" />
            <span className="text-[11px] font-mono text-white/80 hidden sm:inline">
              {totalQuestions > 0 ? `${currentIndex + 1}/${totalQuestions}` : "0/0"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTestSettingsOpen(true)}
            title="Test Settings"
            className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-[2px] text-white hover:bg-white/15 transition-colors text-xs font-semibold"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span className="hidden md:inline">Settings</span>
          </button>

          <button
            type="button"
            onClick={() => setMarkModalOpen(true)}
            title="Flexible Mark Distribution"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[2px] border text-xs font-bold transition-colors ${
              Math.abs(totalMarks - test.scaleTo) > 0.01
                ? "border-amber-400/60 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30"
                : "border-white/20 bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            <Scale className="w-3.5 h-3.5 text-[#93c53a]" />
            <span className="font-mono">
              {totalMarks}/{test.scaleTo}
            </span>
            <span className="hidden lg:inline text-[11px] font-semibold opacity-80">Marks</span>
          </button>
        </div>

        {/* Center Status */}
        <div className="hidden xl:flex items-center gap-3 text-[11px] text-white/75 font-medium">
          <span>
            Ready: <strong className="text-white">{completeCount}</strong>/{totalQuestions}
          </span>
          {incompleteCount > 0 && (
            <span className="text-amber-300">
              Incomplete: <strong>{incompleteCount}</strong>
            </span>
          )}
        </div>

        {/* Right: + Question, < Back, Next > */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {activeSection && (
            <button
              type="button"
              onClick={() => addQuestion(activeSection)}
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-[2px] bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-colors"
              title="Add new question to current section"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Question</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setActiveEmptySectionId(null);
              setCurrentIndex((i) => Math.max(0, i - 1));
            }}
            disabled={currentIndex === 0 || totalQuestions === 0}
            className="inline-flex items-center gap-1 h-8 px-3 rounded-[2px] bg-[#557420] hover:bg-[#658827] disabled:opacity-40 text-white text-xs font-bold transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>{t("পূর্ববর্তী", "Back")}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveEmptySectionId(null);
              setCurrentIndex((i) => Math.min(totalQuestions - 1, i + 1));
            }}
            disabled={currentIndex >= totalQuestions - 1 || totalQuestions === 0}
            className="inline-flex items-center gap-1 h-8 px-3.5 rounded-[2px] bg-[#76a02c] hover:bg-[#85b234] disabled:opacity-40 text-white text-xs font-bold transition-colors"
          >
            <span>{t("পরবর্তী", "Next")}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </footer>

      {/* 4. Question Overview & Search Drawer */}
      {gridDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-end bg-black/45"
          onClick={() => setGridDrawerOpen(false)}
        >
          <div
            className="w-full max-w-md h-full bg-white border-l border-slate-300 p-5 flex flex-col justify-between shadow-2xl space-y-4 text-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-4 flex-1 overflow-hidden flex flex-col">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <LayoutGrid className="w-5 h-5 text-[#6d912a]" />
                  <h3 className="font-bold text-sm">Question Overview & Search</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setGridDrawerOpen(false)}
                  className="p-1 rounded-[2px] text-slate-500 hover:text-slate-900"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Search Input */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search prompt, option, or tag…"
                  className="w-full h-8 pl-8 pr-7 rounded-[2px] border border-slate-300 text-xs outline-none focus:border-[#6d912a]"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="absolute right-2 top-2 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] text-center font-bold">
                <div className="p-2 rounded-[2px] bg-[#e5ece0] border border-[#b9ccaa] text-[#3d5712]">
                  Ready ({completeCount})
                </div>
                <button
                  type="button"
                  onClick={() => setIncompleteOnly((v) => !v)}
                  className={`p-2 rounded-[2px] border transition-colors ${
                    incompleteOnly
                      ? "bg-amber-500 border-amber-600 text-white"
                      : "bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100"
                  }`}
                >
                  Incomplete ({incompleteCount})
                </button>
              </div>

              <div className="flex-1 overflow-y-auto pr-1 space-y-4">
                {test.sections.map((sec, sIdx) => {
                  const items = flatQuestions.filter(
                    (it) =>
                      it.section.id === sec.id &&
                      (!incompleteOnly || it.incomplete) &&
                      matchesSearch(it.tq.question)
                  );
                  if (items.length === 0 && (search || incompleteOnly)) return null;
                  return (
                    <div key={sec.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                        <span className="truncate">
                          {sIdx + 1}. {sec.title}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500">
                          {sec.questions.length} Qs
                        </span>
                      </div>
                      <div className="grid grid-cols-6 gap-1.5">
                        {items.map((item) => {
                          const isCurr =
                            currentItem?.tq.testQuestionId === item.tq.testQuestionId;
                          return (
                            <button
                              key={item.tq.testQuestionId}
                              type="button"
                              onClick={() => jumpToQuestionById(item.tq.testQuestionId)}
                              className={`h-9 rounded-[2px] text-xs font-bold relative flex items-center justify-center border ${
                                isCurr
                                  ? "bg-[#6d912a] text-white border-[#526f1d] ring-2 ring-[#6d912a] ring-offset-1"
                                  : item.incomplete
                                  ? "bg-amber-50 text-amber-900 border-amber-400"
                                  : "bg-[#cfd6dc] text-slate-900 border-slate-400 hover:bg-slate-300"
                              }`}
                            >
                              <span>{item.globalIdx + 1}</span>
                              {item.incomplete && (
                                <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-amber-500" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setGridDrawerOpen(false);
                setMarkModalOpen(true);
              }}
              className="w-full py-2.5 rounded-[3px] bg-[#6d912a] hover:bg-[#7ba232] text-white font-bold text-xs flex items-center justify-center gap-1.5"
            >
              <Scale className="w-4 h-4" />
              Open Mark Distribution ({totalMarks} / {test.scaleTo})
            </button>
          </div>
        </div>
      )}

      {/* 5. Test Settings Drawer */}
      {testSettingsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-end bg-black/45"
          onClick={() => setTestSettingsOpen(false)}
        >
          <div
            className="w-full max-w-md h-full bg-white border-l border-slate-300 p-5 flex flex-col shadow-2xl text-slate-900 overflow-y-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#6d912a]" />
                <h3 className="font-bold text-sm">Test Settings</h3>
              </div>
              <button
                type="button"
                onClick={() => setTestSettingsOpen(false)}
                className="p-1 rounded-[2px] text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-600 mb-1">Title (English)</label>
                <input
                  type="text"
                  value={test.titleEn}
                  onChange={(e) => setTest((prev) => ({ ...prev, titleEn: e.target.value }))}
                  onBlur={() => patchTestFields({ titleEn: test.titleEn })}
                  className="w-full h-8 px-2.5 rounded-[2px] border border-slate-300"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">Title (Bangla)</label>
                <input
                  type="text"
                  value={test.titleBn}
                  onChange={(e) => setTest((prev) => ({ ...prev, titleBn: e.target.value }))}
                  onBlur={() => patchTestFields({ titleBn: test.titleBn })}
                  className="w-full h-8 px-2.5 rounded-[2px] border border-slate-300"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Duration (min)</label>
                  <input
                    type="number"
                    min={1}
                    max={600}
                    value={test.durationMin}
                    onChange={(e) =>
                      patchTestFields({ durationMin: Math.max(1, Number(e.target.value) || 1) })
                    }
                    className="w-full h-8 px-2 rounded-[2px] border border-slate-300 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Scale To</label>
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    value={test.scaleTo}
                    onChange={(e) =>
                      patchTestFields({ scaleTo: Math.max(1, Number(e.target.value) || 1) })
                    }
                    className="w-full h-8 px-2 rounded-[2px] border border-slate-300 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Pass Score</label>
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    value={test.passScore}
                    onChange={(e) =>
                      patchTestFields({ passScore: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-full h-8 px-2 rounded-[2px] border border-slate-300 font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">Linked Course</label>
                <select
                  value={test.courseId || ""}
                  onChange={(e) => patchTestFields({ courseId: e.target.value || null })}
                  className="w-full h-8 px-2 rounded-[2px] border border-slate-300 bg-white"
                >
                  <option value="">Standalone (No Course)</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.titleEn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">Review Policy</label>
                <select
                  value={test.reviewPolicy}
                  onChange={(e) => patchTestFields({ reviewPolicy: e.target.value })}
                  className="w-full h-8 px-2 rounded-[2px] border border-slate-300 bg-white"
                >
                  <option value="ALWAYS">Always show answers after submit</option>
                  <option value="AFTER_PASS">Only after passing</option>
                  <option value="NEVER">Never show answers</option>
                </select>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-200">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="font-semibold text-slate-700">Free Public Test</span>
                  <input
                    type="checkbox"
                    checked={test.isFree}
                    onChange={(e) => patchTestFields({ isFree: e.target.checked })}
                    className="w-4 h-4 accent-[#6d912a]"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer">
                  <span className="font-semibold text-slate-700">
                    Practice Mode (Allow jumping back to locked sections)
                  </span>
                  <input
                    type="checkbox"
                    checked={test.practiceMode}
                    onChange={(e) => patchTestFields({ practiceMode: e.target.checked })}
                    className="w-4 h-4 accent-[#6d912a]"
                  />
                </label>
              </div>

              <div className="pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setTestSettingsOpen(false);
                    setMarkModalOpen(true);
                  }}
                  className="w-full py-2 rounded-[2px] bg-[#6d912a] hover:bg-[#7ba232] text-white font-bold text-xs flex items-center justify-center gap-1.5"
                >
                  <Scale className="w-4 h-4" />
                  Flexible Mark Distribution…
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. Flexible Mark Distribution Modal */}
      <MarkDistributionModal
        open={markModalOpen}
        test={test}
        onClose={() => setMarkModalOpen(false)}
        onApplied={({ marksByTqId, scaleTo, passScore }) => {
          setTest((prev) => ({
            ...prev,
            scaleTo,
            passScore,
            sections: prev.sections.map((sec) => ({
              ...sec,
              questions: sec.questions.map((tq) => ({
                ...tq,
                marks: marksByTqId[tq.testQuestionId] ?? tq.marks,
              })),
            })),
          }));
          setHasSavedOnce(true);
        }}
      />

      {/* 7. Publish Checklist Modal */}
      {checklistIssues && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setChecklistIssues(null)}
        >
          <div
            className="w-full max-w-lg rounded-[4px] border border-slate-300 bg-white p-5 shadow-2xl text-slate-900 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Publish Checklist
              </h3>
              <button
                type="button"
                onClick={() => setChecklistIssues(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-64 overflow-y-auto space-y-1.5">
              {checklistIssues.map((issue) => (
                <div
                  key={issue.id}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-[2px] border text-xs ${
                    issue.severity === "error"
                      ? "bg-rose-50 border-rose-300 text-rose-800"
                      : "bg-amber-50 border-amber-300 text-amber-800"
                  }`}
                >
                  <span className="font-semibold">{issue.message}</span>
                  {issue.testQuestionId && (
                    <button
                      type="button"
                      onClick={() => jumpToQuestionById(issue.testQuestionId!)}
                      className="px-2 py-0.5 rounded-[2px] bg-white border border-current text-[11px] font-bold shrink-0"
                    >
                      Jump
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setChecklistIssues(null)}
                className="px-3.5 py-1.5 rounded-[2px] border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
              {checklistIssues.every((i) => i.severity !== "error") && (
                <button
                  type="button"
                  onClick={() => attemptPublishTest(true)}
                  className="px-4 py-1.5 rounded-[2px] bg-[#6d912a] hover:bg-[#7ba232] text-white text-xs font-bold"
                >
                  Publish Anyway
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 8. Shared Question Safety Modal */}
      {sharedPromptItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => {
            pendingSharedMutationRef.current = null;
            setSharedPromptTqId(null);
          }}
        >
          <div
            className="w-full max-w-md rounded-[4px] border border-slate-300 bg-white p-5 shadow-2xl text-slate-900 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-bold">Shared Question Detected</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              This question is used in <strong>{sharedPromptItem.tq.question.usageCount}</strong>{" "}
              tests. Do you want your edits to update it everywhere, or detach a copy just for this test?
            </p>
            <div className="flex flex-col sm:flex-row justify-end gap-2">
              <button
                type="button"
                onClick={() =>
                  resolveSharedPrompt(sharedPromptItem.tq.question.id, "detach")
                }
                className="px-3.5 py-2 rounded-[2px] border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold"
              >
                Detach Copy (This Test Only)
              </button>
              <button
                type="button"
                onClick={() =>
                  resolveSharedPrompt(sharedPromptItem.tq.question.id, "all")
                }
                className="px-3.5 py-2 rounded-[2px] bg-[#6d912a] hover:bg-[#7ba232] text-white text-xs font-bold"
              >
                Update Everywhere
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 9. Image Zoom Lightbox */}
      {zoomImage && (
        <div
          className="fixed inset-0 z-[60] bg-black/80 p-4 flex items-center justify-center"
          onClick={() => setZoomImage(null)}
        >
          <button
            type="button"
            className="absolute top-4 right-4 p-2 rounded-[2px] bg-white/10 text-white hover:bg-white/20"
            onClick={() => setZoomImage(null)}
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={zoomImage}
            alt="Zoomed question"
            className="max-w-full max-h-full object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}

/**
 * Rectangular Prometric-style options editor with:
 * - Clickable Correct Answer selector
 * - Single-click Rich InlineField (multi-line + Underline + Word-level Romaji/Furigana)
 * - Optional option image upload/remove & BN meaning
 * - Add / Remove option controls
 */
function OptionsEditor({
  tq,
  highContrast,
  optionTextSizeClass,
  showFurigana,
  uploadingKey,
  onMutate,
  onUploadMedia,
  onError,
}: {
  tq: TestQuestion;
  highContrast: boolean;
  optionTextSizeClass: string;
  showFurigana: boolean;
  uploadingKey: string | null;
  onMutate: (
    tq: TestQuestion,
    mutator: (curr: TestQuestion) => TestQuestion,
    skipSharedCheck?: boolean
  ) => void;
  onUploadMedia: (file: File, purpose: string, key: string) => Promise<string>;
  onError: (msg: string) => void;
}) {
  const q = tq.question;
  const options = q.content.options;
  const correctId = q.answerKey.correctOptionId;

  const addOption = () => {
    const nextId = String(
      Math.max(0, ...options.map((o) => Number.parseInt(o.id, 10) || 0)) + 1
    );
    onMutate(tq, (curr) => ({
      ...curr,
      question: {
        ...curr.question,
        content: {
          ...curr.question.content,
          options: [...curr.question.content.options, { id: nextId, text: "" }],
        },
      },
    }));
  };

  return (
    <div className="space-y-2.5 pt-1">
      {options.map((opt, idx) => {
        const isCorrect = correctId === opt.id;
        const uploadId = `opt-img-${tq.testQuestionId}-${opt.id}`;
        return (
          <div
            key={`${tq.testQuestionId}-${opt.id}`}
            className={`group/opt w-full px-3.5 py-2.5 rounded-[2px] border text-left transition-colors flex items-start gap-3 ${
              isCorrect
                ? highContrast
                  ? "bg-emerald-950/60 border-emerald-400 text-white ring-1 ring-emerald-400"
                  : "bg-[#eef9f1] border-emerald-600 text-slate-950 ring-1 ring-emerald-600/40"
                : highContrast
                ? "bg-[#161b22] border-slate-600 text-slate-100"
                : "bg-white border-slate-500 text-slate-900"
            }`}
          >
            {/* Correct Answer Selector */}
            <button
              type="button"
              onClick={() =>
                onMutate(tq, (curr) => ({
                  ...curr,
                  question: {
                    ...curr.question,
                    answerKey: { correctOptionId: opt.id },
                  },
                }))
              }
              title={isCorrect ? "Correct answer" : "Mark as correct answer"}
              className={`mt-1 w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                isCorrect
                  ? "bg-emerald-600 border-emerald-600 text-white"
                  : "border-slate-400 text-transparent hover:border-emerald-600"
              }`}
            >
              <Check className="w-3.5 h-3.5" />
            </button>

            {/* Option Body */}
            <div className="flex-1 min-w-0 space-y-1.5">
              {opt.imageUrl && (
                <div className="relative inline-block">
                  <img src={opt.imageUrl} alt="" className="max-h-28 rounded-[2px]" />
                  <button
                    type="button"
                    onClick={() =>
                      onMutate(tq, (curr) => ({
                        ...curr,
                        question: {
                          ...curr.question,
                          content: {
                            options: curr.question.content.options.map((o) =>
                              o.id === opt.id ? { ...o, imageUrl: null } : o
                            ),
                          },
                        },
                      }))
                    }
                    className="absolute top-1 right-1 p-0.5 rounded-[2px] bg-black/70 text-white hover:bg-rose-600"
                    title="Remove option image"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}

              <div className={`${optionTextSizeClass} font-medium leading-relaxed`}>
                <InlineField
                  key={`${tq.testQuestionId}-${opt.id}-text`}
                  value={opt.text}
                  onSave={(next) =>
                    onMutate(tq, (curr) => ({
                      ...curr,
                      question: {
                        ...curr.question,
                        content: {
                          options: curr.question.content.options.map((o) =>
                            o.id === opt.id ? { ...o, text: next } : o
                          ),
                        },
                      },
                    }))
                  }
                  multiline
                  richText
                  showFurigana={showFurigana}
                  placeholder={`Click to type option ${idx + 1} (Underline & Romaji supported)…`}
                  ariaLabel={`Option ${idx + 1}`}
                />
              </div>

              {opt.romaji && (
                <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500">
                  <span className="shrink-0 text-[10px] font-sans font-bold uppercase text-slate-400">
                    Romaji:
                  </span>
                  <div className="flex-1 min-w-0">
                    <InlineField
                      key={`${tq.testQuestionId}-${opt.id}-romaji`}
                      value={opt.romaji}
                      onSave={(next) =>
                        onMutate(tq, (curr) => ({
                          ...curr,
                          question: {
                            ...curr.question,
                            content: {
                              options: curr.question.content.options.map((o) =>
                                o.id === opt.id ? { ...o, romaji: next.trim() || null } : o
                              ),
                            },
                          },
                        }))
                      }
                      placeholder="Review romaji (clear to remove)…"
                      ariaLabel={`Option ${idx + 1} review romaji`}
                    />
                  </div>
                </div>
              )}

              {opt.bn && (
                <div className="text-xs text-slate-500">
                  <InlineField
                    key={`${tq.testQuestionId}-${opt.id}-bn`}
                    value={opt.bn}
                    onSave={(next) =>
                      onMutate(tq, (curr) => ({
                        ...curr,
                        question: {
                          ...curr.question,
                          content: {
                            options: curr.question.content.options.map((o) =>
                              o.id === opt.id ? { ...o, bn: next.trim() || null } : o
                            ),
                          },
                        },
                      }))
                    }
                    placeholder="Bangla meaning…"
                  />
                </div>
              )}
            </div>

            {/* Compact Option Actions */}
            <div className="flex items-center gap-1 shrink-0 opacity-60 group-hover/opt:opacity-100 transition-opacity">
              <label
                title="Upload option image"
                className="p-1 rounded-[2px] text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
              >
                {uploadingKey === uploadId ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <ImageIcon className="w-3.5 h-3.5" />
                )}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    try {
                      const url = await onUploadMedia(file, "option-image", uploadId);
                      onMutate(tq, (curr) => ({
                        ...curr,
                        question: {
                          ...curr.question,
                          content: {
                            options: curr.question.content.options.map((o) =>
                              o.id === opt.id ? { ...o, imageUrl: url } : o
                            ),
                          },
                        },
                      }));
                    } catch (err: unknown) {
                      onError((err as Error).message);
                    }
                  }}
                />
              </label>

              {options.length > 2 && (
                <button
                  type="button"
                  onClick={() =>
                    onMutate(tq, (curr) => {
                      const nextOpts = curr.question.content.options.filter(
                        (o) => o.id !== opt.id
                      );
                      return {
                        ...curr,
                        question: {
                          ...curr.question,
                          content: { options: nextOpts },
                          answerKey: {
                            correctOptionId:
                              curr.question.answerKey.correctOptionId === opt.id
                                ? null
                                : curr.question.answerKey.correctOptionId,
                          },
                        },
                      };
                    })
                  }
                  title="Remove option"
                  className="p-1 rounded-[2px] text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        );
      })}

      <button
        type="button"
        onClick={addOption}
        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[2px] border border-dashed border-slate-400 text-xs font-bold text-slate-600 hover:border-[#6d912a] hover:text-[#4b6819] hover:bg-[#f4f8ee] transition-colors"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>Add Option</span>
      </button>
    </div>
  );
}
