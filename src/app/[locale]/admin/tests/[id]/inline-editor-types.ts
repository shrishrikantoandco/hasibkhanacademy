export type CourseOption = {
  id: string;
  slug: string;
  titleBn: string;
  titleEn: string;
};

export type Group = {
  id: string;
  kind: string;
  passage: string | null;
  mediaUrl: string | null;
  playLimit: number;
  transcripts: string | null;
} | null;

export type QuestionOption = {
  id: string;
  text: string;
  romaji?: string | null;
  bn?: string | null;
  imageUrl?: string | null;
};

export type Question = {
  id: string;
  type: string;
  skill: string;
  difficulty: number;
  tags: string[];
  groupId: string | null;
  group: Group;
  prompt: string;
  promptBn: string | null;
  imageUrl: string | null;
  audioUrl: string | null;
  content: { options: QuestionOption[] };
  answerKey: { correctOptionId: string | null };
  explanationBn: string | null;
  explanationEn: string | null;
  defaultMarks: number;
  status: string;
  usageCount: number;
  attemptCount: number;
};

export type TestQuestion = {
  testQuestionId: string;
  sectionId: string;
  order: number;
  marks: number;
  question: Question;
};

export type Section = {
  id: string;
  testId: string;
  title: string;
  order: number;
  skill: string | null;
  instructions: string | null;
  questions: TestQuestion[];
};

export type TestPayload = {
  id: string;
  courseId: string | null;
  course: CourseOption | null;
  titleBn: string;
  titleEn: string;
  kind: string;
  durationMin: number;
  scaleTo: number;
  passScore: number;
  isFree: boolean;
  practiceMode: boolean;
  reviewPolicy: string;
  status: string;
  sections: Section[];
};

export type ChecklistIssue = {
  id: string;
  testQuestionId?: string;
  globalNumber?: number;
  severity: "error" | "warning";
  message: string;
};

export const SKILLS = ["VOCABULARY", "GRAMMAR", "CONVERSATION", "LISTENING", "READING", "KANJI"] as const;

export function getQuestionIssues(q: Question): string[] {
  const issues: string[] = [];
  if (!q.prompt.trim()) issues.push("Empty prompt");
  const opts = q.content.options;
  if (opts.length < 2) issues.push("Fewer than 2 options");
  if (opts.some((o) => !o.text.trim())) issues.push("Empty option text");
  if (!q.answerKey.correctOptionId || !opts.some((o) => o.id === q.answerKey.correctOptionId)) {
    issues.push("No correct answer selected");
  }
  return issues;
}

export function buildPublishChecklist(test: TestPayload): ChecklistIssue[] {
  const issues: ChecklistIssue[] = [];
  let globalIdx = 0;
  let totalMarks = 0;

  if (test.sections.length === 0) {
    issues.push({ id: "no-sections", severity: "error", message: "Test has no sections." });
  }

  for (const sec of test.sections) {
    for (const tq of sec.questions) {
      globalIdx += 1;
      totalMarks += Number(tq.marks || 0);
      const qIssues = getQuestionIssues(tq.question);
      for (const msg of qIssues) {
        issues.push({
          id: `${tq.testQuestionId}-${msg}`,
          testQuestionId: tq.testQuestionId,
          globalNumber: globalIdx,
          severity: "error",
          message: `Q${globalIdx}: ${msg}`,
        });
      }
    }
  }

  if (globalIdx === 0) {
    issues.push({ id: "no-questions", severity: "error", message: "Test has no questions." });
  }

  if (test.scaleTo > 0 && Math.abs(totalMarks - test.scaleTo) > 0.01) {
    issues.push({
      id: "marks-vs-scale",
      severity: "warning",
      message: `Total marks (${totalMarks}) differs from scale (${test.scaleTo}).`,
    });
  }

  return issues;
}

export async function apiRequest<T = any>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) {
    throw new Error(data.error || data.details?.join?.("; ") || `Request failed (${res.status})`);
  }
  return data as T;
}
