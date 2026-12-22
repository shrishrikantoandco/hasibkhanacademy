import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSignedGuestAttemptId } from "@/lib/cbt-auth";
import { resolveTestAccess } from "@/lib/test-access";

// Answer-key hints accidentally stored in option helper text must never reach
// the browser before submission. Only strip explicit "(ভুল)" / " - সঠিক" style
// markers so legitimate phrases (e.g. "না, ভুল") stay intact.
function stripAnswerMarkers(value?: string | null): string | null {
  if (!value) return null;
  return value
    .replace(/\s*\((?:ভুল|সঠিক)\)\s*/g, " ")
    .replace(/\s*-\s*(?:সঠিক|ভুল)\s*$/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const testId = searchParams.get("testId") || searchParams.get("id");

    if (!testId) {
      return NextResponse.json({ success: false, error: "Test ID is required" }, { status: 400 });
    }

    const test = await prisma.test.findUnique({
      where: { id: testId },
      include: {
        course: {
          select: { id: true, slug: true, titleBn: true, titleEn: true, fee: true, discountFee: true },
        },
        sections: {
          orderBy: { order: "asc" },
          include: {
            questions: {
              orderBy: { order: "asc" },
              include: {
                question: {
                  include: {
                    group: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!test) {
      return NextResponse.json({ success: false, error: "Test not found or not published" }, { status: 404 });
    }

    const session = await auth();
    const userId = session?.user?.id;

    if (test.status !== "PUBLISHED") {
      const adminUser = userId
        ? await prisma.user.findUnique({ where: { id: userId }, select: { role: true } })
        : null;
      if (adminUser?.role !== "ADMIN") {
        return NextResponse.json({ success: false, error: "Test not found or not published" }, { status: 404 });
      }
    }

    // Guests resume via the signed cookie set by /api/cbt/start-guest.
    let guestActiveAttempt: any = null;
    if (!userId) {
      const guestAttemptId = getSignedGuestAttemptId(req);
      if (guestAttemptId) {
        guestActiveAttempt = await prisma.attempt.findFirst({
          where: {
            id: guestAttemptId,
            testId: test.id,
            userId: null,
            status: "IN_PROGRESS",
            startedAt: { gt: new Date(Date.now() - 24 * 60 * 60 * 1000) },
          },
          include: { items: { select: { questionId: true, response: true, flagged: true } } },
        });
      }
    }

    const access = await resolveTestAccess({
      testId: test.id,
      userId,
      email: guestActiveAttempt?.candidateEmail ?? null,
    });
    if (!access.allowed) {
      if (!userId) {
        const inviteCount = await prisma.testEmailInvite.count({
          where: { testId: test.id, status: "ACTIVE" },
        });
        const totalQuestions = test.sections.reduce((acc, s) => acc + s.questions.length, 0);
        return NextResponse.json({
          success: false,
          code: access.source === "HELD" ? "ACCESS_HELD" : "AUTH_REQUIRED",
          error: access.source === "HELD" ? "Access to this test is currently on hold." : undefined,
          test: {
            id: test.id,
            titleBn: test.titleBn,
            titleEn: test.titleEn,
            durationMin: test.durationMin,
            totalQuestions,
            isFree: test.isFree,
            hasEmailInvites: inviteCount > 0,
            course: test.course,
          },
        });
      }
      return NextResponse.json({
        success: false,
        code: access.source === "HELD" ? "ACCESS_HELD" : "ENROLLMENT_REQUIRED",
        error: access.source === "HELD" ? "Access to this test is currently on hold." : undefined,
        test: { id: test.id, titleBn: test.titleBn, titleEn: test.titleEn, durationMin: test.durationMin, scaleTo: test.scaleTo, passScore: test.passScore, isFree: test.isFree, course: test.course },
      });
    }

    let activeAttempt: any = guestActiveAttempt;
    if (userId) {
      activeAttempt = await prisma.attempt.findFirst({
        where: { testId: test.id, userId, status: "IN_PROGRESS", startedAt: { gt: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
        include: { items: { select: { questionId: true, response: true, flagged: true } } },
        orderBy: { createdAt: "desc" },
      });
    }

    const sanitizedSections = test.sections.map((sec) => ({
      id: sec.id,
      title: sec.title,
      order: sec.order,
      skill: sec.skill,
      instructions: sec.instructions,
      questions: sec.questions.map((tq) => {
        const q = tq.question;
        const content = q.content as { options?: Array<{ id: string; text: string; romaji?: string; bn?: string }> } | null;
        return {
          id: q.id,
          testQuestionId: tq.id,
          order: tq.order,
          marks: Number(tq.marks || q.defaultMarks || 1),
          prompt: q.prompt,
          promptBn: q.promptBn,
          imageUrl: q.imageUrl,
          audioUrl: q.audioUrl || q.group?.mediaUrl || null,
          playLimit: q.group?.playLimit || 2,
          passage: q.group?.passage || null,
          options: (content?.options || []).map((o) => ({
            id: o.id,
            text: stripAnswerMarkers(o.text),
            romaji: o.romaji || null,
            imageUrl: (o as any).imageUrl || null,
          })),
        };
      }),
    }));

    const totalQuestions = sanitizedSections.reduce((acc, s) => acc + s.questions.length, 0);
    const attemptPayload = activeAttempt ? {
      attemptId: activeAttempt.id,
      startedAt: activeAttempt.startedAt.toISOString(),
      expiresAt: activeAttempt.expiresAt.toISOString(),
      candidateName: activeAttempt.candidateName || session?.user?.name || "Candidate",
      candidateEmail: activeAttempt.candidateEmail || session?.user?.email || null,
      candidatePhone: activeAttempt.candidatePhone || null,
      answers: Object.fromEntries(activeAttempt.items.map((i: any) => [i.questionId, (i.response as any)?.selectedOptionId]).filter(([, v]: any[]) => typeof v === "string")),
      flaggedIds: activeAttempt.items.filter((i: any) => i.flagged).map((i: any) => i.questionId),
    } : null;

    return NextResponse.json({
      success: true,
      test: { id: test.id, titleBn: test.titleBn, titleEn: test.titleEn, durationMin: test.durationMin, scaleTo: test.scaleTo, passScore: test.passScore, isFree: test.isFree, practiceMode: Boolean((test as any).practiceMode), reviewPolicy: (test as any).reviewPolicy, totalQuestions, course: test.course, sections: sanitizedSections },
      user: session?.user ? { name: session.user.name, email: session.user.email } : null,
      attempt: attemptPayload,
    });
  } catch (err: unknown) {
    const error = err as Error;
    console.error("[CBT Get Test Error]:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
