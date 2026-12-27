import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { reorderSectionQuestions } from "@/lib/admin-test-editor";

const schema = z.object({ deleteQuestionIfUnused: z.boolean().optional() });

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string; testQuestionId: string }> }) {
  try {
    const admin = await requireAdmin();
    if (!admin.ok) return admin.response;
    const { id: testId, testQuestionId } = await params;
    const body = schema.safeParse(await req.json().catch(() => ({})));
    const deleteQuestionIfUnused = body.success ? Boolean(body.data.deleteQuestionIfUnused) : false;

    await prisma.$transaction(async (tx) => {
      const tq = await tx.testQuestion.findUnique({ where: { id: testQuestionId }, include: { section: true } });
      if (!tq || tq.section.testId !== testId) throw new Error("Test question not found");
      await tx.testQuestion.delete({ where: { id: testQuestionId } });
      await reorderSectionQuestions(tx, tq.sectionId);
      if (deleteQuestionIfUnused) {
        const [refs, attempts] = await Promise.all([
          tx.testQuestion.count({ where: { questionId: tq.questionId } }),
          tx.attemptItem.count({ where: { questionId: tq.questionId } }),
        ]);
        if (refs === 0 && attempts === 0) {
          const q = await tx.question.findUnique({ where: { id: tq.questionId }, select: { groupId: true } });
          await tx.question.delete({ where: { id: tq.questionId } });
          if (q?.groupId) {
            const groupRefs = await tx.question.count({ where: { groupId: q.groupId } });
            if (groupRefs === 0) await tx.questionGroup.delete({ where: { id: q.groupId } }).catch(() => null);
          }
        }
      }
    }, { maxWait: 10000, timeout: 20000 });
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
