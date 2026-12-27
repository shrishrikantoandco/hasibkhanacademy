import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({ testQuestionIds: z.array(z.string().min(1)).min(1) });

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string; sectionId: string }> }
) {
  try {
    const admin = await requireAdmin();
    if (!admin.ok) return admin.response;
    const { id: testId, sectionId } = await params;
    const { testQuestionIds } = schema.parse(await req.json());
    const [section, existing] = await Promise.all([
      prisma.testSection.findFirst({ where: { id: sectionId, testId } }),
      prisma.testQuestion.findMany({ where: { sectionId }, select: { id: true } }),
    ]);
    if (!section) {
      return NextResponse.json({ success: false, error: "Section not found" }, { status: 404 });
    }
    const ids = new Set(existing.map((r) => r.id));
    if (
      existing.length !== testQuestionIds.length ||
      testQuestionIds.some((id) => !ids.has(id))
    ) {
      return NextResponse.json(
        { success: false, error: "testQuestionIds must include every section question exactly once" },
        { status: 400 }
      );
    }

    await prisma.$transaction(
      testQuestionIds.map((id, i) =>
        prisma.testQuestion.update({ where: { id }, data: { order: i + 1 } })
      )
    );
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const error = err as Error;
    const status = error.name === "ZodError" ? 400 : 500;
    return NextResponse.json({ success: false, error: error.message }, { status });
  }
}
