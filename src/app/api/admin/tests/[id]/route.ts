import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    const userRole = (session?.user as unknown as { role?: string })?.role;
    if (userRole !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Admin access required" }, { status: 403 });
    }

    const { id: testId } = await params;

    const test = await prisma.test.findUnique({
      where: { id: testId },
      include: {
        course: true,
        sections: {
          orderBy: { order: "asc" },
          include: {
            questions: {
              orderBy: { order: "asc" },
              include: {
                question: {
                  include: { group: true },
                },
              },
            },
          },
        },
      },
    });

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
    const session = await auth();
    const userRole = (session?.user as unknown as { role?: string })?.role;
    if (userRole !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Admin access required" }, { status: 403 });
    }

    const { id: testId } = await params;
    const body = await req.json();

    const updated = await prisma.test.update({
      where: { id: testId },
      data: {
        titleBn: body.titleBn !== undefined ? body.titleBn : undefined,
        titleEn: body.titleEn !== undefined ? body.titleEn : undefined,
        courseId: body.courseId !== undefined ? (body.courseId || null) : undefined,
        durationMin: body.durationMin !== undefined ? Number(body.durationMin) : undefined,
        scaleTo: body.scaleTo !== undefined ? Number(body.scaleTo) : undefined,
        passScore: body.passScore !== undefined ? Number(body.passScore) : undefined,
        isFree: body.isFree !== undefined ? Boolean(body.isFree) : undefined,
        status: body.status !== undefined ? body.status : undefined,
      },
    });

    return NextResponse.json({ success: true, test: updated });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    const userRole = (session?.user as unknown as { role?: string })?.role;
    if (userRole !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Admin access required" }, { status: 403 });
    }

    const { id: testId } = await params;
    await prisma.test.delete({
      where: { id: testId },
    });

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
