import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { testId } = body;

    if (!testId) {
      return NextResponse.json({ success: false, error: "Test ID is required" }, { status: 400 });
    }

    const test = await prisma.test.findUnique({
      where: { id: testId },
      include: {
        sections: {
          include: {
            questions: {
              include: { question: true },
            },
          },
        },
      },
    });

    if (!test) {
      return NextResponse.json({ success: false, error: "Test not found" }, { status: 404 });
    }

    // Check enrollment if test is not free
    if (!test.isFree) {
      const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { role: true },
      });

      if (user?.role !== "ADMIN" && test.courseId) {
        const enrollment = await prisma.enrollment.findUnique({
          where: {
            userId_courseId: {
              userId: session.user.id,
              courseId: test.courseId,
            },
          },
        });
        if (!enrollment || enrollment.status !== "VERIFIED") {
          return NextResponse.json(
            { success: false, error: "Verified course enrollment required to take this mock test." },
            { status: 403 }
          );
        }
      }
    }

    // Check if there is an in-progress unexpired attempt
    const now = new Date();
    const existing = await prisma.attempt.findFirst({
      where: {
        testId: test.id,
        userId: session.user.id,
        status: "IN_PROGRESS",
        expiresAt: { gt: now },
      },
      orderBy: { createdAt: "desc" },
    });

    if (existing) {
      return NextResponse.json({
        success: true,
        attemptId: existing.id,
        startedAt: existing.startedAt.toISOString(),
        expiresAt: existing.expiresAt.toISOString(),
        candidateName: existing.candidateName || session.user.name,
      });
    }

    // Count past attempts
    const pastCount = await prisma.attempt.count({
      where: { testId: test.id, userId: session.user.id },
    });

    const expiresAt = new Date(now.getTime() + (test.durationMin || 60) * 60 * 1000);

    const attempt = await prisma.attempt.create({
      data: {
        testId: test.id,
        userId: session.user.id,
        candidateName: session.user.name,
        candidatePhone: (session.user as any)?.phone || null,
        attemptNo: pastCount + 1,
        status: "IN_PROGRESS",
        startedAt: now,
        expiresAt,
      },
    });

    // Create AttemptItems snapshot
    let orderIndex = 1;
    for (const sec of test.sections) {
      for (const tq of sec.questions) {
        const q = tq.question;
        await prisma.attemptItem.create({
          data: {
            attemptId: attempt.id,
            questionId: q.id,
            sectionId: sec.id,
            order: orderIndex++,
            marks: tq.marks || q.defaultMarks || 1,
            skill: q.skill,
            tags: q.tags,
            snapshot: {
              prompt: q.prompt,
              promptBn: q.promptBn,
              imageUrl: q.imageUrl,
              audioUrl: q.audioUrl,
              options: q.content,
            },
          },
        });
      }
    }

    return NextResponse.json({
      success: true,
      attemptId: attempt.id,
      startedAt: attempt.startedAt.toISOString(),
      expiresAt: attempt.expiresAt.toISOString(),
      candidateName: attempt.candidateName,
    });
  } catch (err: unknown) {
    const error = err as Error;
    console.error("[CBT Start Enrolled Error]:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
