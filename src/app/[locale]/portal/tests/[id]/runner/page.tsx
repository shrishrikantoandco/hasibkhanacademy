import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { QuizRunnerClient } from "./quiz-runner-client";

export default async function QuizRunnerPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ attemptId?: string }>;
}) {
  const { locale, id: testId } = await params;
  const { attemptId } = await searchParams;

  const session = await auth();
  if (!session?.user?.id) {
    redirect(`/${locale}/login?callbackUrl=/${locale}/portal/tests/${testId}`);
  }

  // Find attempt
  let attempt = null;
  if (attemptId) {
    attempt = await prisma.attempt.findUnique({
      where: { id: attemptId },
      include: {
        items: {
          orderBy: { order: "asc" },
        },
      },
    });
  } else {
    attempt = await prisma.attempt.findFirst({
      where: {
        testId,
        userId: session.user.id,
        status: "IN_PROGRESS",
      },
      include: {
        items: {
          orderBy: { order: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  if (!attempt || attempt.userId !== session.user.id) {
    redirect(`/${locale}/portal/tests/${testId}`);
  }

  // If already submitted, redirect to result
  if (attempt.status === "SUBMITTED") {
    redirect(`/${locale}/portal/results/${attempt.id}`);
  }

  const test = await prisma.test.findUnique({
    where: { id: testId },
    include: {
      sections: {
        orderBy: { order: "asc" },
      },
    },
  });

  if (!test) {
    notFound();
  }

  const sectionsMap = test.sections.map((s) => ({
    id: s.id,
    title: s.title,
    instructions: s.instructions,
    skill: s.skill,
  }));

  const itemsMap = attempt.items.map((it) => ({
    id: it.id,
    questionId: it.questionId,
    sectionId: it.sectionId,
    order: it.order,
    marks: Number(it.marks),
    skill: it.skill,
    tags: it.tags,
    snapshot: it.snapshot as any,
    response: it.response as any,
    flagged: it.flagged,
  }));

  return (
    <QuizRunnerClient
      locale={locale}
      attemptId={attempt.id}
      test={{
        id: test.id,
        titleBn: test.titleBn,
        titleEn: test.titleEn,
        durationMin: test.durationMin,
      }}
      expiresAt={attempt.expiresAt.toISOString()}
      sections={sectionsMap}
      items={itemsMap}
    />
  );
}
