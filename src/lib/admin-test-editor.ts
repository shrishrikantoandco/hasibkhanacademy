import { Prisma, QuestionStatus, QuestionType, SkillType, GroupKind, ReviewPolicy } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

export const optionSchema = z.object({
  id: z.string().min(1),
  text: z.string(),
  romaji: z.string().optional().nullable(),
  bn: z.string().optional().nullable(),
  imageUrl: z.string().optional().nullable(),
});

export const questionPayloadSchema = z.object({
  prompt: z.string(),
  promptBn: z.string().optional().nullable(),
  imageUrl: z.string().optional().nullable(),
  audioUrl: z.string().optional().nullable(),
  skill: z.nativeEnum(SkillType).default(SkillType.VOCABULARY),
  type: z.nativeEnum(QuestionType).default(QuestionType.MCQ_SINGLE),
  status: z.nativeEnum(QuestionStatus).default(QuestionStatus.DRAFT),
  difficulty: z.number().int().min(1).max(10).default(1),
  tags: z.array(z.string()).default([]),
  defaultMarks: z.number().min(0).default(1),
  content: z.object({ options: z.array(optionSchema).min(2) }),
  answerKey: z.object({ correctOptionId: z.string().nullable().optional() }),
  explanationBn: z.string().optional().nullable(),
  explanationEn: z.string().optional().nullable(),
});

export const sectionPayloadSchema = z.object({
  title: z.string().min(1),
  order: z.number().int().min(0).optional(),
  skill: z.nativeEnum(SkillType).optional().nullable(),
  instructions: z.string().optional().nullable(),
});

export const testPayloadSchema = z.object({
  titleBn: z.string().min(1).optional(),
  titleEn: z.string().min(1).optional(),
  courseId: z.string().nullable().optional(),
  kind: z.string().optional(),
  durationMin: z.number().int().min(1).optional(),
  scaleTo: z.number().int().min(1).optional(),
  passScore: z.number().int().min(0).optional(),
  isFree: z.boolean().optional(),
  practiceMode: z.boolean().optional(),
  reviewPolicy: z.nativeEnum(ReviewPolicy).optional(),
  status: z.string().optional(),
  shuffleOptions: z.boolean().optional(),
});

export const groupPayloadSchema = z.object({
  kind: z.nativeEnum(GroupKind).default(GroupKind.PASSAGE),
  passage: z.string().optional().nullable(),
  mediaUrl: z.string().optional().nullable(),
  playLimit: z.number().int().min(0).max(10).default(2),
  transcripts: z.string().optional().nullable(),
});

export function normalizeQuestionPayload(input: z.infer<typeof questionPayloadSchema>) {
  const options = input.content.options.map((o) => ({
    id: String(o.id).trim(),
    text: String(o.text).trim(),
    ...(o.romaji?.trim() ? { romaji: String(o.romaji).trim() } : {}),
    ...(o.bn?.trim() ? { bn: String(o.bn).trim() } : {}),
    ...(o.imageUrl?.trim() ? { imageUrl: String(o.imageUrl).trim() } : {}),
  }));
  const rawCorrect = input.answerKey.correctOptionId;
  const correctOptionId = rawCorrect ? String(rawCorrect).trim() : null;
  if (correctOptionId && !options.some((o) => o.id === correctOptionId)) {
    throw new Error("correctOptionId must match one of the option ids");
  }
  return {
    ...input,
    prompt: input.prompt.trim(),
    promptBn: input.promptBn?.trim() || null,
    imageUrl: input.imageUrl?.trim() || null,
    audioUrl: input.audioUrl?.trim() || null,
    explanationBn: input.explanationBn?.trim() || null,
    explanationEn: input.explanationEn?.trim() || null,
    tags: input.tags.map((t) => t.trim()).filter(Boolean),
    content: { options },
    answerKey: { correctOptionId },
  };
}

export async function getTestEditorPayload(testId: string) {
  const test = await prisma.test.findUnique({
    where: { id: testId },
    include: {
      course: { select: { id: true, slug: true, titleBn: true, titleEn: true } },
      sections: {
        orderBy: { order: "asc" },
        include: {
          questions: {
            orderBy: { order: "asc" },
            include: {
              question: {
                include: {
                  group: true,
                  _count: { select: { testQuestions: true, attemptItems: true } },
                },
              },
            },
          },
        },
      },
    },
  });
  if (!test) return null;

  return {
    id: test.id,
    courseId: test.courseId,
    course: test.course,
    titleBn: test.titleBn,
    titleEn: test.titleEn,
    kind: test.kind,
    durationMin: test.durationMin,
    scaleTo: test.scaleTo,
    passScore: test.passScore,
    bands: test.bands,
    shuffleOptions: test.shuffleOptions,
    reviewPolicy: test.reviewPolicy,
    isFree: test.isFree,
    practiceMode: test.practiceMode,
    status: test.status,
    createdAt: test.createdAt.toISOString(),
    updatedAt: test.updatedAt.toISOString(),
    sections: test.sections.map((sec) => ({
      id: sec.id,
      testId: sec.testId,
      title: sec.title,
      order: sec.order,
      skill: sec.skill,
      instructions: sec.instructions,
      questions: sec.questions.map((tq) => {
        const q = tq.question;
        const content = (q.content as any) || {};
        const answerKey = (q.answerKey as any) || {};
        return {
          testQuestionId: tq.id,
          sectionId: tq.sectionId,
          order: tq.order,
          marks: Number(tq.marks ?? q.defaultMarks ?? 1),
          question: {
            id: q.id,
            type: q.type,
            skill: q.skill,
            difficulty: q.difficulty,
            tags: q.tags,
            groupId: q.groupId,
            group: q.group
              ? {
                  id: q.group.id,
                  kind: q.group.kind,
                  passage: q.group.passage,
                  mediaUrl: q.group.mediaUrl,
                  playLimit: q.group.playLimit,
                  transcripts: q.group.transcripts,
                }
              : null,
            prompt: q.prompt,
            promptBn: q.promptBn,
            imageUrl: q.imageUrl,
            audioUrl: q.audioUrl,
            content: { options: Array.isArray(content.options) ? content.options : [] },
            answerKey: { correctOptionId: answerKey.correctOptionId ?? null },
            explanationBn: q.explanationBn,
            explanationEn: q.explanationEn,
            defaultMarks: Number(q.defaultMarks),
            status: q.status,
            usageCount: q._count.testQuestions,
            attemptCount: q._count.attemptItems,
          },
        };
      }),
    })),
  };
}

export async function reorderSectionQuestions(tx: Prisma.TransactionClient, sectionId: string) {
  const rows = await tx.testQuestion.findMany({
    where: { sectionId },
    orderBy: { order: "asc" },
    select: { id: true, order: true },
  });
  const updates = rows
    .map((r, i) => (r.order !== i + 1 ? tx.testQuestion.update({ where: { id: r.id }, data: { order: i + 1 } }) : null))
    .filter(Boolean);
  if (updates.length > 0) await Promise.all(updates);
}

export async function reorderTestSections(tx: Prisma.TransactionClient, testId: string) {
  const rows = await tx.testSection.findMany({
    where: { testId },
    orderBy: { order: "asc" },
    select: { id: true, order: true },
  });
  const updates = rows
    .map((r, i) => (r.order !== i + 1 ? tx.testSection.update({ where: { id: r.id }, data: { order: i + 1 } }) : null))
    .filter(Boolean);
  if (updates.length > 0) await Promise.all(updates);
}
