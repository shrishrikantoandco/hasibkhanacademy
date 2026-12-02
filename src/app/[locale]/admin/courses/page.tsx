import { prisma } from "@/lib/prisma";
import { CoursesAdminClient } from "./courses-admin-client";

export default async function AdminCoursesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  const courses = await prisma.course.findMany({
    include: {
      batches: {
        orderBy: { createdAt: "desc" },
      },
      materials: {
        orderBy: { order: "asc" },
      },
      enrollments: {
        where: { status: "VERIFIED" },
      },
    },
    orderBy: { order: "asc" },
  });

  return (
    <CoursesAdminClient
      locale={locale}
      courses={courses.map((c) => ({
        id: c.id,
        slug: c.slug,
        titleBn: c.titleBn,
        titleEn: c.titleEn,
        durationMonths: c.durationMonths,
        fee: Number(c.fee),
        discountFee: c.discountFee ? Number(c.discountFee) : null,
        earlyBirdSeatsLeft: c.earlyBirdSeatsLeft,
        autoDecrementSeats: c.autoDecrementSeats,
        scheduleTextBn: c.scheduleTextBn,
        scheduleTextEn: c.scheduleTextEn,
        startInfoBn: c.startInfoBn,
        demoVideoUrl: c.demoVideoUrl,
        whatsappGroupUrl: c.whatsappGroupUrl,
        image: c.image,
        enrolledCount: c.enrollments.length,
        batches: c.batches.map((b) => ({
          id: b.id,
          name: b.name,
          startDate: b.startDate.toISOString(),
          meetLink: b.meetLink,
          seatLimit: b.seatLimit,
          isActive: b.isActive,
        })),
        materials: c.materials.map((m) => ({
          id: m.id,
          title: m.title,
          url: m.url,
          type: m.type,
        })),
      }))}
    />
  );
}
