import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { prisma } from "@/lib/prisma";
import { reorderTestSections, sectionPayloadSchema } from "@/lib/admin-test-editor";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    if (!admin.ok) return admin.response;
    const { id: testId } = await params;
    const body = sectionPayloadSchema.parse(await req.json());
    const created = await prisma.$transaction(async (tx) => {
      const max = await tx.testSection.aggregate({ where: { testId }, _max: { order: true } });
      const section = await tx.testSection.create({
        data: {
          testId,
          title: body.title,
          order: body.order ?? (max._max.order || 0) + 1,
          skill: body.skill ?? null,
          instructions: body.instructions ?? null,
        },
      });
      await reorderTestSections(tx, testId);
      return section;
    }, { maxWait: 10000, timeout: 20000 });
    return NextResponse.json({ success: true, section: created });
  } catch (err: unknown) {
    const error = err as Error;
    const status = error.name === "ZodError" ? 400 : 500;
    return NextResponse.json({ success: false, error: error.message }, { status });
  }
}
