import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import {
  groupPayloadSchema,
  normalizeQuestionPayload,
  questionPayloadSchema,
} from "@/lib/admin-test-editor";

const schema = z.object({
  question: questionPayloadSchema,
  group: groupPayloadSchema.optional().nullable(),
  detach: z.boolean().optional(),
  testQuestionId: z.string().optional(),
  marks: z.number().min(0).optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string; questionId: string }> }
) {
  try {
    const admin = await requireAdmin();
    if (!admin.ok) return admin.response;
    const { id: testId, questionId } = await params;
    const body = schema.parse(await req.json());
    const q = normalizeQuestionPayload(body.question);

    // Fetch existing records before opening the transaction to minimize lock/timeout window
    const [existing, targetTq] = await Promise.all([
      prisma.question.findUnique({
        where: { id: questionId },
        include: { _count: { select: { testQuestions: true } }, group: true },
      }),
      body.testQuestionId
        ? prisma.testQuestion.findFirst({
            where: { id: body.testQuestionId, questionId },
            include: { section: true },
          })
        : prisma.testQuestion.findFirst({
            where: { questionId, section: { testId } },
            include: { section: true },
          }),
    ]);

    if (!existing) {
      return NextResponse.json({ success: false, error: "Question not found" }, { status: 404 });
    }
    if (!targetTq || targetTq.section.testId !== testId) {
      return NextResponse.json(
        { success: false, error: "Question is not attached to this test" },
        { status: 404 }
      );
    }

    const shouldDetach = Boolean(body.detach) && existing._count.testQuestions > 1;

    const result = await prisma.$transaction(
      async (tx) => {
        let activeQuestionId = questionId;

        if (shouldDetach) {
          let groupId: string | null = existing.groupId;
          if (body.group === null) {
            groupId = null;
          } else if (existing.groupId) {
            const groupRefCount = await tx.question.count({
              where: { groupId: existing.groupId },
            });
            if (groupRefCount > 1) {
              const cloned = await tx.questionGroup.create({
                data: {
                  kind: body.group?.kind ?? existing.group?.kind ?? "PASSAGE",
                  passage: body.group?.passage ?? existing.group?.passage ?? null,
                  mediaUrl: body.group?.mediaUrl ?? existing.group?.mediaUrl ?? null,
                  playLimit: body.group?.playLimit ?? existing.group?.playLimit ?? 2,
                  transcripts: body.group?.transcripts ?? existing.group?.transcripts ?? null,
                },
              });
              groupId = cloned.id;
            } else if (body.group) {
              await tx.questionGroup.update({
                where: { id: existing.groupId },
                data: {
                  kind: body.group.kind,
                  passage: body.group.passage ?? null,
                  mediaUrl: body.group.mediaUrl ?? null,
                  playLimit: body.group.playLimit ?? 2,
                  transcripts: body.group.transcripts ?? null,
                },
              });
            }
          } else if (body.group) {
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

          const clonedQ = await tx.question.create({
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
          await tx.testQuestion.update({
            where: { id: targetTq.id },
            data: {
              questionId: clonedQ.id,
              ...(body.marks !== undefined ? { marks: body.marks } : {}),
            },
          });
          activeQuestionId = clonedQ.id;
        } else {
          let nextGroupId: string | null | undefined = undefined;

          if (body.group === null && existing.groupId) {
            nextGroupId = null;
          } else if (body.group) {
            if (existing.groupId) {
              await tx.questionGroup.update({
                where: { id: existing.groupId },
                data: {
                  kind: body.group.kind,
                  passage: body.group.passage ?? null,
                  mediaUrl: body.group.mediaUrl ?? null,
                  playLimit: body.group.playLimit ?? 2,
                  transcripts: body.group.transcripts ?? null,
                },
              });
            } else {
              const g = await tx.questionGroup.create({
                data: {
                  kind: body.group.kind,
                  passage: body.group.passage ?? null,
                  mediaUrl: body.group.mediaUrl ?? null,
                  playLimit: body.group.playLimit ?? 2,
                  transcripts: body.group.transcripts ?? null,
                },
              });
              nextGroupId = g.id;
            }
          }

          const writes: Promise<unknown>[] = [
            tx.question.update({
              where: { id: questionId },
              data: {
                type: q.type,
                skill: q.skill,
                difficulty: q.difficulty,
                tags: q.tags,
                ...(nextGroupId !== undefined ? { groupId: nextGroupId } : {}),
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
            }),
          ];

          if (body.marks !== undefined) {
            writes.push(
              tx.testQuestion.update({
                where: { id: targetTq.id },
                data: { marks: body.marks },
              })
            );
          }

          await Promise.all(writes);
        }

        return { questionId: activeQuestionId, detached: shouldDetach };
      },
      { maxWait: 10000, timeout: 20000 }
    );

    return NextResponse.json({ success: true, ...result });
  } catch (err: unknown) {
    const error = err as Error;
    const status = error.name === "ZodError" ? 400 : 500;
    return NextResponse.json({ success: false, error: error.message }, { status });
  }
}
