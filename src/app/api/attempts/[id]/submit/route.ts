import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { evaluateAttempt } from "@/lib/quiz-evaluator";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { id: attemptId } = await params;

    const attempt = await prisma.attempt.findUnique({
      where: { id: attemptId },
      include: {
        test: true,
        items: true,
      },
    });

    if (!attempt || attempt.userId !== session.user.id) {
      return NextResponse.json({ success: false, error: "Attempt not found" }, { status: 404 });
    }

    if (attempt.status === "SUBMITTED") {
      return NextResponse.json({
        success: true,
        redirectUrl: `/portal/results/${attempt.id}`,
      });
    }

    const now = new Date();
    const graceMs = 120_000; // 2-minute grace for final auto-submit latency
    if (now.getTime() > attempt.expiresAt.getTime() + graceMs) {
      await prisma.attempt.update({
        where: { id: attempt.id },
        data: { status: "EXPIRED" },
      });
      return NextResponse.json(
        { success: false, error: "Test time has expired" },
        { status: 400 }
      );
    }

    // Load actual questions for grading
    const questionIds = attempt.items.map((it) => it.questionId);
    const questions = await prisma.question.findMany({
      where: { id: { in: questionIds } },
    });

    const questionsMap = new Map();
    for (const q of questions) {
      questionsMap.set(q.id, q);
    }

    // Evaluate
    const evaluation = evaluateAttempt({
      items: attempt.items,
      questionsMap,
      scaleTo: attempt.test.scaleTo || 250,
      passScore: attempt.test.passScore || 200,
    });

    const timeSpentSec = Math.round((now.getTime() - attempt.startedAt.getTime()) / 1000);

    // Update attempt and items atomically
    await prisma.$transaction([
      prisma.attempt.update({
        where: { id: attempt.id },
        data: {
          status: "SUBMITTED",
          submittedAt: now,
          rawScore: evaluation.rawScore,
          maxScore: evaluation.maxScore,
          scaledScore: evaluation.scaledScore,
          passed: evaluation.passed,
          timeSpentSec,
          sectionStats: evaluation.sectionStats,
          skillStats: evaluation.skillStats,
          tagStats: evaluation.tagStats,
        },
      }),
      ...evaluation.itemUpdates.map((update) =>
        prisma.attemptItem.update({
          where: { id: update.id },
          data: {
            isCorrect: update.isCorrect,
            awarded: update.awarded,
          },
        })
      ),
    ]);

    if (attempt.test.courseId && attempt.userId) {
      await prisma.courseProgress.upsert({
        where: {
          userId_courseId: {
            userId: attempt.userId,
            courseId: attempt.test.courseId,
          },
        },
        update: {
          completedTests: { increment: 1 },
          lastActivityAt: now,
        },
        create: {
          userId: attempt.userId,
          courseId: attempt.test.courseId,
          progressPct: 0,
          completedTests: 1,
          lastActivityAt: now,
        },
      });
    }

    return NextResponse.json({
      success: true,
      redirectUrl: `/portal/results/${attempt.id}`,
    });
  } catch (err: unknown) {
    const error = err as Error;
    console.error("[Attempt Submit Error]:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
