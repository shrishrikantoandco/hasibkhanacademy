import { prisma } from "@/lib/prisma";
import { NotificationsClient } from "./notifications-client";

export default async function AdminNotificationsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  // Fetch initial counts and course list
  const [totalStudents, totalEnrolledStudents, courses] = await Promise.all([
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.user.count({
      where: {
        role: "STUDENT",
        enrollments: { some: { status: "VERIFIED" } },
      },
    }),
    prisma.course.findMany({
      select: {
        id: true,
        slug: true,
        titleBn: true,
        titleEn: true,
        _count: {
          select: { enrollments: true },
        },
      },
      orderBy: { order: "asc" },
    }),
  ]);

  const initialCourses = courses.map((c) => ({
    id: c.id,
    slug: c.slug,
    title: c.titleBn || c.titleEn,
    enrolledCount: c._count.enrollments,
  }));

  return (
    <NotificationsClient
      locale={locale}
      initialMetrics={{
        totalStudents,
        totalEnrolledStudents,
      }}
      initialCourses={initialCourses}
    />
  );
}
