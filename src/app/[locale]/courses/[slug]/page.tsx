import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { CourseDetailClient } from "./detail-client";

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;

  const course = await prisma.course.findUnique({
    where: { slug },
    include: {
      batches: {
        where: { isActive: true },
        orderBy: { startDate: "asc" },
      },
      materials: {
        orderBy: { order: "asc" },
      },
      tests: {
        where: { status: "PUBLISHED", isFree: true },
        select: {
          id: true,
          titleBn: true,
          titleEn: true,
          durationMin: true,
          scaleTo: true,
          passScore: true,
          isFree: true,
        },
      },
    },
  });

  if (!course || !course.isPublished) {
    notFound();
  }

  const allCourses = await prisma.course.findMany({
    where: { isPublished: true },
    select: {
      id: true,
      titleBn: true,
      titleEn: true,
      fee: true,
      discountFee: true,
    },
  });

  return (
    <CourseDetailClient
      locale={locale}
      course={{
        id: course.id,
        slug: course.slug,
        titleBn: course.titleBn,
        titleEn: course.titleEn,
        descriptionBn: course.descriptionBn,
        descriptionEn: course.descriptionEn,
        durationMonths: course.durationMonths,
        fee: Number(course.fee),
        discountFee: course.discountFee ? Number(course.discountFee) : null,
        earlyBirdSeatsLeft: course.earlyBirdSeatsLeft,
        scheduleTextBn: course.scheduleTextBn,
        scheduleTextEn: course.scheduleTextEn,
        startInfoBn: course.startInfoBn,
        startInfoEn: course.startInfoEn,
        demoVideoUrl: course.demoVideoUrl,
        whatsappGroupUrl: course.whatsappGroupUrl,
        batches: course.batches.map((b) => ({
          id: b.id,
          name: b.name,
          startDate: b.startDate.toISOString(),
          meetLink: b.meetLink,
          seatLimit: b.seatLimit,
        })),
        materials: course.materials.map((m) => ({
          id: m.id,
          title: m.title,
          type: m.type,
        })),
        freeTests: course.tests.map((t) => ({
          id: t.id,
          titleBn: t.titleBn,
          titleEn: t.titleEn,
          durationMin: t.durationMin,
          scaleTo: t.scaleTo,
          passScore: t.passScore,
        })),
      }}
      allCourses={allCourses.map((c) => ({
        id: c.id,
        titleBn: c.titleBn,
        titleEn: c.titleEn,
        fee: Number(c.fee),
        discountFee: c.discountFee ? Number(c.discountFee) : null,
      }))}
    />
  );
}
