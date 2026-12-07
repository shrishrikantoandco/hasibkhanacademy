import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { TestsAdminClient } from "./tests-admin-client";

export default async function AdminTestsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const session = await auth();

  const userRole = (session?.user as unknown as { role?: string })?.role;
  if (!session?.user || userRole !== "ADMIN") {
    redirect(`/${locale}/login`);
  }

  const [tests, courses] = await Promise.all([
    prisma.test.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        course: {
          select: { id: true, slug: true, titleBn: true, titleEn: true },
        },
        sections: {
          orderBy: { order: "asc" },
          include: { questions: true },
        },
        attempts: {
          select: { id: true, scaledScore: true, passed: true, cefrBand: true, createdAt: true },
        },
        accessGrants: {
          select: { status: true },
        },
      },
    }),
    prisma.course.findMany({
      select: { id: true, slug: true, titleBn: true, titleEn: true },
      orderBy: { order: "asc" },
    }),
  ]);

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
      accessCount: t.accessGrants.filter((g) => g.status === "ACTIVE").length,
      heldCount: t.accessGrants.filter((g) => g.status === "HELD").length,
    };
  });

  return <TestsAdminClient locale={locale} initialTests={formattedTests} courses={courses} />;
}
