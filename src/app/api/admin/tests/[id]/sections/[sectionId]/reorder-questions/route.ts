import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { reorderSectionQuestions } from "@/lib/admin-test-editor";

const schema = z.object({ testQuestionIds: z.array(z.string().min(1)).min(1) });

export async function POST(req: Request, { params }: { params: Promise<{ id: string; sectionId: string }> }) {
  try {
    const admin = await requireAdmin();
    if (!admin.ok) return admin.response;
    const { id: testId, sectionId } = await params;
    const { testQuestionIds } = schema.parse(await req.json());
    const section = await prisma.testSection.findFirst({ where: { id: sectionId, testId } });
    if (!section) return NextResponse.json({ success: false, error: "Section not found" }, { status: 404 });
    await prisma.$transaction(async (tx) => {
      const existing = await tx.testQuestion.findMany({ where: { sectionId }, select: { id: true } });
      const ids = new Set(existing.map((r) => r.id));
      if (existing.length !== testQuestionIds.length || testQuestionIds.some((id) => !ids.has(id))) {
        throw new Error("testQuestionIds must include every section question exactly once");
      }
      for (let i = 0; i < testQuestionIds.length; i++) {
        await tx.testQuestion.update({ where: { id: testQuestionIds[i] }, data: { order: i + 1 } });
      }
      await reorderSectionQuestions(tx, sectionId);
    });
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const error = err as Error;
    const status = error.name === "ZodError" ? 400 : 500;
    return NextResponse.json({ success: false, error: error.message }, { status });
  }
}
