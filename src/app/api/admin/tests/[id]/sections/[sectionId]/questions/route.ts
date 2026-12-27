import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { groupPayloadSchema, normalizeQuestionPayload, questionPayloadSchema, reorderSectionQuestions } from "@/lib/admin-test-editor";

const schema = z.object({
  question: questionPayloadSchema,
  group: groupPayloadSchema.optional().nullable(),
  marks: z.number().min(0).optional(),
  afterTestQuestionId: z.string().optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string; sectionId: string }> }) {
  try {
    const admin = await requireAdmin();
    if (!admin.ok) return admin.response;
    const { id: testId, sectionId } = await params;
    const body = schema.parse(await req.json());
    const section = await prisma.testSection.findFirst({ where: { id: sectionId, testId } });
    if (!section) return NextResponse.json({ success: false, error: "Section not found" }, { status: 404 });
    const q = normalizeQuestionPayload(body.question);

    const created = await prisma.$transaction(async (tx) => {
      let groupId: string | null = null;
      if (body.group) {
        const g = await tx.questionGroup.create({
          data: {
            kind: body.group.kind,
            passage: body.group.passage ?? null,
            mediaUrl: body.group.mediaUrl ?? null,
            playLimit: body.group.playLimit ?? 2,
            transcripts: body.group.transcripts ?? null,
          },
        });
        groupId = g.id;
      }
      const question = await tx.question.create({
        data: {
          type: q.type,
          skill: q.skill,
          difficulty: q.difficulty,
          tags: q.tags,
          groupId,
          prompt: q.prompt,
          promptBn: q.promptBn,
          imageUrl: q.imageUrl,
          audioUrl: q.audioUrl,
          content: q.content as any,
          answerKey: q.answerKey as any,
          explanationBn: q.explanationBn,
          explanationEn: q.explanationEn,
          defaultMarks: q.defaultMarks,
          status: q.status,
        },
      });
      let insertOrder = 1;
      if (body.afterTestQuestionId) {
        const afterTq = await tx.testQuestion.findFirst({ where: { id: body.afterTestQuestionId, sectionId } });
        if (afterTq) {
          await tx.testQuestion.updateMany({
            where: { sectionId, order: { gt: afterTq.order } },
            data: { order: { increment: 1 } },
          });
          insertOrder = afterTq.order + 1;
        } else {
          const max = await tx.testQuestion.aggregate({ where: { sectionId }, _max: { order: true } });
          insertOrder = (max._max.order || 0) + 1;
        }
      } else {
        const max = await tx.testQuestion.aggregate({ where: { sectionId }, _max: { order: true } });
        insertOrder = (max._max.order || 0) + 1;
      }

      const tq = await tx.testQuestion.create({
        data: {
          sectionId,
          questionId: question.id,
          order: insertOrder,
          marks: body.marks ?? q.defaultMarks,
        },
        include: {
          question: {
            include: {
              group: true,
              _count: { select: { testQuestions: true, attemptItems: true } },
            },
          },
        },
      });
      if (!body.afterTestQuestionId) {
        return tq;
      }
      await reorderSectionQuestions(tx, sectionId);
      const refreshed = await tx.testQuestion.findUniqueOrThrow({
        where: { id: tq.id },
        include: {
          question: {
            include: {
              group: true,
              _count: { select: { testQuestions: true, attemptItems: true } },
            },
          },
        },
      });
      return refreshed;
    }, { maxWait: 10000, timeout: 20000 });

    const content = (created.question.content as any) || {};
    const answerKey = (created.question.answerKey as any) || {};

    return NextResponse.json({
      success: true,
      testQuestionId: created.id,
      testQuestion: {
        testQuestionId: created.id,
        sectionId: created.sectionId,
        order: created.order,
        marks: Number(created.marks ?? created.question.defaultMarks ?? 1),
        question: {
          id: created.question.id,
          type: created.question.type,
          skill: created.question.skill,
          difficulty: created.question.difficulty,
          tags: created.question.tags,
          groupId: created.question.groupId,
          group: created.question.group
            ? {
                id: created.question.group.id,
                kind: created.question.group.kind,
                passage: created.question.group.passage,
                mediaUrl: created.question.group.mediaUrl,
                playLimit: created.question.group.playLimit,
                transcripts: created.question.group.transcripts,
              }
            : null,
          prompt: created.question.prompt,
          promptBn: created.question.promptBn,
          imageUrl: created.question.imageUrl,
          audioUrl: created.question.audioUrl,
          content: { options: Array.isArray(content.options) ? content.options : [] },
          answerKey: { correctOptionId: answerKey.correctOptionId ?? null },
          explanationBn: created.question.explanationBn,
          explanationEn: created.question.explanationEn,
          defaultMarks: Number(created.question.defaultMarks),
          status: created.question.status,
          usageCount: created.question._count.testQuestions,
          attemptCount: created.question._count.attemptItems,
        },
      },
    });
  } catch (err: unknown) {
    const error = err as Error;
    const status = error.name === "ZodError" ? 400 : 500;
    return NextResponse.json({ success: false, error: error.message }, { status });
  }
}
