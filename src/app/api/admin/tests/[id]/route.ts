import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { prisma } from "@/lib/prisma";
import { getTestEditorPayload, testPayloadSchema } from "@/lib/admin-test-editor";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    if (!admin.ok) return admin.response;

    const { id: testId } = await params;
    const test = await getTestEditorPayload(testId);
    if (!test) {
      return NextResponse.json({ success: false, error: "Test not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, test });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    if (!admin.ok) return admin.response;

    const { id: testId } = await params;
    const body = testPayloadSchema.parse(await req.json());

    const updated = await prisma.test.update({
      where: { id: testId },
      data: {
        ...(body.titleBn !== undefined ? { titleBn: body.titleBn } : {}),
        ...(body.titleEn !== undefined ? { titleEn: body.titleEn } : {}),
        ...(body.courseId !== undefined ? { courseId: body.courseId || null } : {}),
        ...(body.kind !== undefined ? { kind: body.kind } : {}),
        ...(body.durationMin !== undefined ? { durationMin: body.durationMin } : {}),
        ...(body.scaleTo !== undefined ? { scaleTo: body.scaleTo } : {}),
        ...(body.passScore !== undefined ? { passScore: body.passScore } : {}),
        ...(body.isFree !== undefined ? { isFree: body.isFree } : {}),
        ...(body.practiceMode !== undefined ? { practiceMode: body.practiceMode } : {}),
        ...(body.reviewPolicy !== undefined ? { reviewPolicy: body.reviewPolicy } : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
        ...(body.shuffleOptions !== undefined ? { shuffleOptions: body.shuffleOptions } : {}),
      },
    });

    return NextResponse.json({ success: true, test: updated });
  } catch (err: unknown) {
    const error = err as Error;
    const status = error.name === "ZodError" ? 400 : 500;
    return NextResponse.json({ success: false, error: error.message }, { status });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    if (!admin.ok) return admin.response;

    const { id: testId } = await params;
    await prisma.test.delete({ where: { id: testId } });

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
