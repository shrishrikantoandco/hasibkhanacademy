import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { prisma } from "@/lib/prisma";
import { reorderTestSections, sectionPayloadSchema } from "@/lib/admin-test-editor";
import { z } from "zod";

const patchSectionSchema = sectionPayloadSchema.partial().extend({
  applySkillToQuestions: z.boolean().optional(),
  applyMarksToQuestions: z.number().min(0).optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string; sectionId: string }> }) {
  try {
    const admin = await requireAdmin();
    if (!admin.ok) return admin.response;
    const { id: testId, sectionId } = await params;
    const body = patchSectionSchema.parse(await req.json());
    const section = await prisma.testSection.findFirst({ where: { id: sectionId, testId } });
    if (!section) return NextResponse.json({ success: false, error: "Section not found" }, { status: 404 });

    const updated = await prisma.$transaction(async (tx) => {
      const sec = await tx.testSection.update({
        where: { id: sectionId },
        data: {
          ...(body.title !== undefined ? { title: body.title } : {}),
          ...(body.skill !== undefined ? { skill: body.skill } : {}),
          ...(body.instructions !== undefined ? { instructions: body.instructions } : {}),
          ...(body.order !== undefined ? { order: body.order } : {}),
        },
      });
      if (body.applySkillToQuestions && body.skill) {
        const tqs = await tx.testQuestion.findMany({ where: { sectionId }, select: { questionId: true } });
        if (tqs.length > 0) {
          await tx.question.updateMany({
            where: { id: { in: tqs.map((r) => r.questionId) } },
            data: { skill: body.skill },
          });
        }
      }
      if (body.applyMarksToQuestions !== undefined) {
        await tx.testQuestion.updateMany({
          where: { sectionId },
          data: { marks: body.applyMarksToQuestions },
        });
      }
      return sec;
    }, { maxWait: 10000, timeout: 20000 });

    return NextResponse.json({ success: true, section: updated });
  } catch (err: unknown) {
    const error = err as Error;
    const status = error.name === "ZodError" ? 400 : 500;
    return NextResponse.json({ success: false, error: error.message }, { status });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string; sectionId: string }> }) {
  try {
    const admin = await requireAdmin();
    if (!admin.ok) return admin.response;
    const { id: testId, sectionId } = await params;
    const section = await prisma.testSection.findFirst({ where: { id: sectionId, testId } });
    if (!section) return NextResponse.json({ success: false, error: "Section not found" }, { status: 404 });
    await prisma.$transaction(async (tx) => {
      await tx.testSection.delete({ where: { id: sectionId } });
      await reorderTestSections(tx, testId);
    }, { maxWait: 10000, timeout: 20000 });
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
