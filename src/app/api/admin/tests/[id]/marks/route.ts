import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/require-admin";
import { prisma } from "@/lib/prisma";

const bulkMarksSchema = z.object({
  updates: z
    .array(
      z.object({
        testQuestionId: z.string().min(1),
        marks: z.coerce.number().min(0).max(999.99),
      })
    )
    .max(500),
  scaleTo: z.coerce.number().int().min(1).max(10000).optional(),
  passScore: z.coerce.number().int().min(0).max(10000).optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    if (!admin.ok) return admin.response;

    const { id: testId } = await params;
    const body = bulkMarksSchema.parse(await req.json());

    const test = await prisma.test.findUnique({
      where: { id: testId },
      select: { id: true },
    });
    if (!test) {
      return NextResponse.json(
        { success: false, error: "Test not found" },
        { status: 404 }
      );
    }

    // Verify every testQuestionId belongs to this test
    if (body.updates.length > 0) {
      const requestedIds = body.updates.map((u) => u.testQuestionId);
      const validRows = await prisma.testQuestion.findMany({
        where: {
          id: { in: requestedIds },
          section: { testId },
        },
        select: { id: true },
      });
      const validSet = new Set(validRows.map((r) => r.id));
      const invalid = requestedIds.filter((id) => !validSet.has(id));
      if (invalid.length > 0) {
        return NextResponse.json(
          {
            success: false,
            error: "One or more questions do not belong to this test",
          },
          { status: 400 }
        );
      }
    }

    const ops = body.updates.map((item) => {
      const rounded = Math.round(item.marks * 100) / 100;
      return prisma.testQuestion.update({
        where: { id: item.testQuestionId },
        data: { marks: rounded },
      });
    });

    if (body.scaleTo !== undefined || body.passScore !== undefined) {
      ops.push(
        prisma.test.update({
          where: { id: testId },
          data: {
            ...(body.scaleTo !== undefined ? { scaleTo: body.scaleTo } : {}),
            ...(body.passScore !== undefined ? { passScore: body.passScore } : {}),
          },
        }) as unknown as (typeof ops)[number]
      );
    }

    if (ops.length > 0) {
      await prisma.$transaction(ops);
    }

    return NextResponse.json({
      success: true,
      updatedCount: body.updates.length,
    });
  } catch (err: unknown) {
    const error = err as Error;
    const status = error.name === "ZodError" ? 400 : 500;
    return NextResponse.json({ success: false, error: error.message }, { status });
  }
}
