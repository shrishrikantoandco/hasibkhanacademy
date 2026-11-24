import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await auth();
    const userRole = (session?.user as unknown as { role?: string })?.role;
    if (userRole !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Admin access required" }, { status: 403 });
    }

    const tests = await prisma.test.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        course: {
          select: { id: true, slug: true, titleBn: true, titleEn: true },
        },
        sections: {
          orderBy: { order: "asc" },
          include: {
            questions: true,
          },
        },
        attempts: {
          select: { id: true, scaledScore: true, passed: true, cefrBand: true, createdAt: true },
        },
      },
    });

    const courses = await prisma.course.findMany({
      select: { id: true, slug: true, titleBn: true, titleEn: true },
      orderBy: { order: "asc" },
    });

    const formattedTests = tests.map((t) => {
      const questionCount = t.sections.reduce((acc, s) => acc + s.questions.length, 0);
      const attemptCount = t.attempts.length;
      const passCount = t.attempts.filter((a) => a.passed).length;
      const passRate = attemptCount > 0 ? Math.round((passCount / attemptCount) * 100) : 0;

      return {
        id: t.id,
        courseId: t.courseId,
        course: t.course,
        titleBn: t.titleBn,
        titleEn: t.titleEn,
        kind: t.kind,
        durationMin: t.durationMin,
        scaleTo: t.scaleTo,
        passScore: t.passScore,
        isFree: t.isFree,
        status: t.status,
        createdAt: t.createdAt.toISOString(),
        sectionCount: t.sections.length,
        questionCount,
        attemptCount,
        passRate,
      };
    });

    return NextResponse.json({
      success: true,
      tests: formattedTests,
      courses,
    });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    const userRole = (session?.user as unknown as { role?: string })?.role;
    if (userRole !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Admin access required" }, { status: 403 });
    }

    const body = await req.json();
    const {
      titleBn,
      titleEn,
      courseId,
      durationMin = 60,
      scaleTo = 250,
      passScore = 200,
      isFree = false,
      status = "PUBLISHED",
    } = body;

    if (!titleBn || !titleEn) {
      return NextResponse.json({ success: false, error: "Title (BN & EN) required" }, { status: 400 });
    }

    const test = await prisma.test.create({
      data: {
        titleBn,
        titleEn,
        courseId: courseId || null,
        durationMin: Number(durationMin),
        scaleTo: Number(scaleTo),
        passScore: Number(passScore),
        isFree: Boolean(isFree),
        status,
      },
    });

    return NextResponse.json({ success: true, test });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
