import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({ sectionIds: z.array(z.string().min(1)).min(1) });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    if (!admin.ok) return admin.response;
    const { id: testId } = await params;
    const { sectionIds } = schema.parse(await req.json());

    const existing = await prisma.testSection.findMany({
      where: { testId },
      select: { id: true },
    });
    const existingIds = new Set(existing.map((s) => s.id));
    if (existing.length !== sectionIds.length || sectionIds.some((id) => !existingIds.has(id))) {
      return NextResponse.json(
        { success: false, error: "sectionIds must include every section exactly once" },
        { status: 400 }
      );
    }

    await prisma.$transaction(
      sectionIds.map((id, i) =>
        prisma.testSection.update({ where: { id }, data: { order: i + 1 } })
      )
    );
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const error = err as Error;
    const status = error.name === "ZodError" ? 400 : 500;
    return NextResponse.json({ success: false, error: error.message }, { status });
  }
}
