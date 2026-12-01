import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { reorderTestSections } from "@/lib/admin-test-editor";

const schema = z.object({ sectionIds: z.array(z.string().min(1)).min(1) });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    if (!admin.ok) return admin.response;
    const { id: testId } = await params;
    const { sectionIds } = schema.parse(await req.json());
    await prisma.$transaction(async (tx) => {
      const existing = await tx.testSection.findMany({ where: { testId }, select: { id: true } });
      const existingIds = new Set(existing.map((s) => s.id));
      if (existing.length !== sectionIds.length || sectionIds.some((id) => !existingIds.has(id))) {
        throw new Error("sectionIds must include every section exactly once");
      }
      for (let i = 0; i < sectionIds.length; i++) {
        await tx.testSection.update({ where: { id: sectionIds[i] }, data: { order: i + 1 } });
      }
      await reorderTestSections(tx, testId);
    });
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const error = err as Error;
    const status = error.name === "ZodError" ? 400 : 500;
    return NextResponse.json({ success: false, error: error.message }, { status });
  }
}
