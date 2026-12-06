import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { notFound, redirect } from "next/navigation";
import { ResultClient } from "./result-client";

export default async function TestResultPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id: attemptId } = await params;
  const session = await auth();

  if (!session?.user?.id) {
    redirect(`/${locale}/login?callbackUrl=/${locale}/portal/results/${attemptId}`);
  }

  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
    include: {
      test: {
        include: {
          sections: {
            orderBy: { order: "asc" },
          },
        },
      },
      items: {
        orderBy: { order: "asc" },
        include: {
          question: true,
        },
      },
      user: {
        include: {
          enrollments: {
            where: { status: "VERIFIED" },
          },
        },
      },
    },
  });

  if (!attempt) {
    notFound();
  }

  // Authorize: user's own attempt, claimed guest attempt, or ADMIN
  const userRole = (session.user as unknown as { role?: string })?.role;
  const isOwner = attempt.userId === session.user.id;
  if (!isOwner && userRole !== "ADMIN") {
    if (attempt.userId == null) {
      const me = await prisma.user.findUnique({ where: { id: session.user.id }, select: { phone: true, email: true } });
      const { normalizePhone, normalizeEmail } = await import("@/lib/cbt-identity");
      const myPhone = normalizePhone(me?.phone);
      const myEmail = normalizeEmail(me?.email);
      const attPhone = normalizePhone(attempt.candidatePhone);
      const attEmail = normalizeEmail((attempt as any).candidateEmail);
      if ((myPhone && attPhone && myPhone === attPhone) || (myEmail && attEmail && myEmail === attEmail)) {
        await prisma.attempt.update({ where: { id: attempt.id }, data: { userId: session.user.id, claimedAt: attempt.claimedAt || new Date(), claimSource: (attempt as any).claimSource || "portal_result_access" } }).catch(() => {});
      } else {
        notFound();
      }
    } else {
      notFound();
    }
  }

  const isFreeStudent = (attempt.user?.enrollments?.length ?? 0) === 0;

  let canReview = true;
  {
    const policy = (attempt.test as any).reviewPolicy || "AFTER_SUBMIT";
    if (userRole === "ADMIN") canReview = true;
    else if (policy === "NEVER") canReview = false;
    else if (policy === "AFTER_WINDOW_CLOSE") {
      const assignment = await prisma.assignment.findFirst({ where: { testId: attempt.testId, OR: [{ isPublic: true }, { course: { enrollments: { some: { userId: session.user.id, status: "VERIFIED" } } } }] }, orderBy: { createdAt: "desc" } });
      if (assignment?.closesAt && new Date() < assignment.closesAt) canReview = false;
    }
  }

  // Format sections
  const sectionsMap = attempt.test.sections.map((s) => ({
    id: s.id,
    title: s.title,
    skill: s.skill,
  }));

  // Format items with explanations
  const itemsFormatted = canReview ? attempt.items.map((it) => {
    const q = it.question;
    const answerKey = (q.answerKey as any) || {};

    return {
      id: it.id,
      order: it.order,
      sectionId: it.sectionId,
      skill: it.skill,
      marks: Number(it.marks),
      awarded: Number(it.awarded || 0),
      isCorrect: it.isCorrect,
      snapshot: it.snapshot as any,
      response: it.response as any,
      correctOptionId: answerKey.correctOptionId as string | undefined,
      explanationBn: q.explanationBn,
      explanationEn: q.explanationEn,
    };
  }) : [];

  return (
    <ResultClient
      locale={locale}
      attempt={{
        id: attempt.id,
        testTitleBn: attempt.test.titleBn,
        testTitleEn: attempt.test.titleEn,
        scaledScore: Number(attempt.scaledScore || 0),
        rawScore: Number(attempt.rawScore || 0),
        maxScore: Number(attempt.maxScore || 0),
        passScore: attempt.test.passScore || 200,
        scaleTo: attempt.test.scaleTo || 250,
        passed: Boolean(attempt.passed),
        timeSpentSec: attempt.timeSpentSec || 0,
        durationMin: attempt.test.durationMin || 60,
        sectionStats: (attempt.sectionStats as any) || {},
        skillStats: (attempt.skillStats as any) || {},
      }}
      sections={sectionsMap}
      items={itemsFormatted}
      isFreeStudent={isFreeStudent}
      canReview={canReview}
      reviewPolicy={(attempt.test as any).reviewPolicy || "AFTER_SUBMIT"}
    />
  );
}
