import { prisma } from "@/lib/prisma";
import { CoursesClient } from "./courses-client";

export default async function CoursesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  const courses = await prisma.course.findMany({
    where: { isPublished: true },
    orderBy: { order: "asc" },
  });

  const formattedCourses = courses.map((c) => ({
    id: c.id,
    slug: c.slug,
    titleBn: c.titleBn,
    titleEn: c.titleEn,
    descriptionBn: c.descriptionBn,
    descriptionEn: c.descriptionEn,
    durationMonths: c.durationMonths,
    fee: Number(c.fee),
    discountFee: c.discountFee ? Number(c.discountFee) : null,
    earlyBirdSeatsLeft: c.earlyBirdSeatsLeft,
    scheduleTextBn: c.scheduleTextBn,
    scheduleTextEn: c.scheduleTextEn,
    startInfoBn: c.startInfoBn,
    startInfoEn: c.startInfoEn,
    demoVideoUrl: c.demoVideoUrl,
    image: c.image,
  }));

  return <CoursesClient locale={locale} courses={formattedCourses} />;
}
