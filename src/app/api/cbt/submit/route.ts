import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { evaluateCbtAttempt } from "@/lib/cbt-evaluator";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { attemptId, answers = {} } = body;

    if (!attemptId) {
      return NextResponse.json({ success: false, error: "Attempt ID is required" }, { status: 400 });
    }

    const attempt = await prisma.attempt.findUnique({
      where: { id: attemptId },
      include: {
        test: {
          include: {
            course: true,
            sections: {
              include: {
                questions: {
                  include: {
                    question: {
                      include: { group: true },
                    },
                  },
                },
              },
            },
          },
        },
        items: true,
      },
    });

    if (!attempt) {
      return NextResponse.json({ success: false, error: "Attempt not found" }, { status: 404 });
    }

    // Build question evaluation inputs
    const flatQuestions: Array<{
      id: string;
      sectionId: string;
      sectionTitle: string;
      order: number;
      marks: number;
      correctOptionId: string;
      explanationBn?: string | null;
      transcriptJp?: string | null;
      transcriptBn?: string | null;
    }> = [];

    const sectionTitleMap: Record<string, string> = {};
    for (const sec of attempt.test.sections) {
      sectionTitleMap[sec.id] = sec.title;
      for (const tq of sec.questions) {
        const q = tq.question;
        const answerKey = q.answerKey as { correctOptionId?: string } | null;
        const transcripts = q.group?.transcripts
          ? JSON.parse(q.group.transcripts as string)
          : null;

        flatQuestions.push({
          id: q.id,
          sectionId: sec.id,
          sectionTitle: sec.title,
          order: tq.order,
          marks: Number(tq.marks || q.defaultMarks || 1),
          correctOptionId: answerKey?.correctOptionId || "A",
          explanationBn: q.explanationBn,
          transcriptJp: transcripts?.jp || null,
          transcriptBn: transcripts?.bn || null,
        });
      }
    }

    // Evaluate
    const evaluation = evaluateCbtAttempt({
      submittedAnswers: answers,
      questions: flatQuestions,
      scaleTo: attempt.test.scaleTo || 250,
      passScore: attempt.test.passScore || 200,
    });

    const now = new Date();
    const timeSpentSec = Math.max(1, Math.round((now.getTime() - attempt.startedAt.getTime()) / 1000));

    // Update Attempt in database
    await prisma.attempt.update({
      where: { id: attempt.id },
      data: {
        status: "SUBMITTED",
        submittedAt: now,
        rawScore: evaluation.rawScore,
        maxScore: evaluation.maxScore,
        scaledScore: evaluation.scaledScore,
        cefrBand: evaluation.cefrBand,
        passed: evaluation.passed,
        timeSpentSec,
        sectionStats: evaluation.sectionScores,
      },
    });

    // Update AttemptItems
    for (const itemResult of evaluation.itemResults) {
      const matchItem = attempt.items.find((it) => it.questionId === itemResult.questionId);
      if (matchItem) {
        await prisma.attemptItem.update({
          where: { id: matchItem.id },
          data: {
            response: itemResult.chosenOptionId
              ? { selectedOptionId: itemResult.chosenOptionId }
              : undefined,
            isCorrect: itemResult.isCorrect,
            awarded: itemResult.awarded,
          },
        });
      }
    }

    return NextResponse.json({
      success: true,
      attemptId: attempt.id,
      testTitleBn: attempt.test.titleBn,
      testTitleEn: attempt.test.titleEn,
      courseSlug: attempt.test.course?.slug || null,
      courseTitle: attempt.test.course?.titleBn || null,
      candidateName: attempt.candidateName || "Candidate",
      candidatePhone: attempt.candidatePhone || null,
      submittedAt: now.toISOString(),
      timeSpentSec,
      evaluation: {
        rawScore: evaluation.rawScore,
        maxScore: evaluation.maxScore,
        scaledScore: evaluation.scaledScore,
        percentage: evaluation.percentage,
        passed: evaluation.passed,
        cefrBand: evaluation.cefrBand,
        sectionScores: evaluation.sectionScores,
        itemResults: evaluation.itemResults,
      },
    });
  } catch (err: unknown) {
    const error = err as Error;
    console.error("[CBT Submit Error]:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
