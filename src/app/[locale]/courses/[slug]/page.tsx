import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { CourseDetailClient } from "./detail-client";

export const generateMetadata = async ({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) => {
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
    },
  });

  if (!course || !course.isPublished) {
    notFound();
  }

  const image = course.image
    ? /^https?:\/\//i.test(course.image)
      ? course.image
      : `${process.env.NEXT_PUBLIC_BASE_URL || ""}${course.image.startsWith("/") ? "" : "/"}${course.image}`
    : undefined;

  const ogTitle = locale === "bn" ? course.titleBn : course.titleEn;
  const ogDescription =
    locale === "bn"
      ? course.descriptionBn || course.descriptionEn
      : course.descriptionEn || course.descriptionBn;
  const ogDescriptionTrimmed = ogDescription
    ? ogDescription.length > 160
      ? `${ogDescription.substring(0, 160)}...`
      : ogDescription
    : "Learn Japanese from N5 to JFT-Basic with Hasib Khan Sensei. Realistic dynamic mock tests, live classes on Google Meet, and full exam prep.";

  return {
    title: `${course.titleEn} | Hasib Khan Academy`,
    description: ogDescriptionTrimmed,
    openGraph: {
      title: `${course.titleEn} | Hasib Khan Academy`,
      description: ogDescriptionTrimmed,
      images: image ? [{ url: image }] : undefined,
      url: `${process.env.NEXT_PUBLIC_BASE_URL}/courses/${slug}`,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${course.titleEn} | Hasib Khan Academy`,
      description: ogDescriptionTrimmed,
      images: image ? [{ url: image }] : undefined,
    },
  };
};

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
    },
  });

  // Fetch all published free tests (shown on every course page)
  const freeTests: Array<{
    id: string;
    titleBn: string;
    titleEn: string;
    durationMin: number;
    scaleTo: number;
    passScore: number;
    isFree: boolean;
  }> = await prisma.$queryRaw`
    SELECT id, "titleBn", "titleEn", "durationMin", "scaleTo", "passScore", "isFree"
    FROM "Test"
    WHERE status = 'PUBLISHED'
      AND "isFree" = true
    ORDER BY "titleEn" ASC
  `;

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
        freeTests: freeTests.map((t) => ({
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
