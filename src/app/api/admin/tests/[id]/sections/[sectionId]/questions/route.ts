import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { groupPayloadSchema, normalizeQuestionPayload, questionPayloadSchema, reorderSectionQuestions } from "@/lib/admin-test-editor";

const schema = z.object({
  question: questionPayloadSchema,
  group: groupPayloadSchema.optional().nullable(),
  marks: z.number().min(0).optional(),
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
      const max = await tx.testQuestion.aggregate({ where: { sectionId }, _max: { order: true } });
      const tq = await tx.testQuestion.create({
        data: {
          sectionId,
          questionId: question.id,
          order: (max._max.order || 0) + 1,
          marks: body.marks ?? q.defaultMarks,
        },
      });
      await reorderSectionQuestions(tx, sectionId);
      return tq;
    });

    return NextResponse.json({ success: true, testQuestionId: created.id });
  } catch (err: unknown) {
    const error = err as Error;
    const status = error.name === "ZodError" ? 400 : 500;
    return NextResponse.json({ success: false, error: error.message }, { status });
  }
}
