import { prisma } from "@/lib/prisma";
import { StudentsClient } from "./students-client";

export default async function AdminStudentsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  // Fetch all students with enrollments, batches, payments, and submitted attempts
  const students = await prisma.user.findMany({
    where: { role: "STUDENT" },
    include: {
      enrollments: {
        include: {
          course: true,
          batch: true,
          payments: {
            orderBy: { createdAt: "desc" },
          },
        },
        orderBy: { createdAt: "desc" },
      },
      attempts: {
        where: { status: "SUBMITTED" },
        include: { test: true },
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  // Fetch published courses and active batches for enrollment modal and course access flow
  const courses = await prisma.course.findMany({
    where: { isPublished: true },
    include: {
      batches: {
        where: { isActive: true },
      },
    },
    orderBy: { order: "asc" },
  });

  const formattedStudents = students.map((s) => {
    const activeEnrollments = s.enrollments.filter((e) => e.status === "VERIFIED");
    const pendingEnrollments = s.enrollments.filter((e) => e.status === "PENDING");
    const bestAttempt = s.attempts.reduce(
      (best, curr) => (Number(curr.scaledScore || 0) > Number(best?.scaledScore || 0) ? curr : best),
      s.attempts[0] || null
    );

    return {
      id: s.id,
      name: s.name,
      phone: s.phone,
      email: s.email,
      createdAt: s.createdAt.toISOString(),
      emailVerifiedAt: s.emailVerifiedAt ? s.emailVerifiedAt.toISOString() : null,
      activeCoursesCount: activeEnrollments.length,
      hasFullAccess: activeEnrollments.length > 0,
      isPending: pendingEnrollments.length > 0,
      enrollments: s.enrollments.map((e) => ({
        id: e.id,
        courseId: e.courseId,
        courseTitleBn: e.course.titleBn,
        courseTitleEn: e.course.titleEn,
        courseFee: Number(e.course.fee),
        discountFee: e.course.discountFee ? Number(e.course.discountFee) : null,
        batchId: e.batchId,
        batchName: e.batch?.name || null,
        meetLink: e.batch?.meetLink || null,
        status: e.status,
        createdAt: e.createdAt.toISOString(),
        payment: e.payments[0]
          ? {
              id: e.payments[0].id,
              amount: Number(e.payments[0].amount),
              method: e.payments[0].method,
              status: e.payments[0].status,
              verifiedAt: e.payments[0].verifiedAt ? e.payments[0].verifiedAt.toISOString() : null,
            }
          : null,
      })),
      attemptsCount: s.attempts.length,
      latestAttempt: s.attempts[0]
        ? {
            testTitleBn: s.attempts[0].test.titleBn,
            scaledScore: Number(s.attempts[0].scaledScore || 0),
            passed: s.attempts[0].passed,
            date: s.attempts[0].createdAt.toISOString(),
          }
        : null,
      bestScore: bestAttempt ? Number(bestAttempt.scaledScore || 0) : null,
    };
  });

  const formattedCourses = courses.map((c) => ({
    id: c.id,
    titleBn: c.titleBn,
    titleEn: c.titleEn,
    fee: Number(c.fee),
    discountFee: c.discountFee ? Number(c.discountFee) : null,
    batches: c.batches.map((b) => ({
      id: b.id,
      name: b.name,
      meetLink: b.meetLink,
    })),
  }));

  return (
    <StudentsClient
      locale={locale}
      initialStudents={formattedStudents}
      courses={formattedCourses}
    />
  );
}
