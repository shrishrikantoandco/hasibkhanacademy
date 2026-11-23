import { prisma } from "@/lib/prisma";
import { Link } from "@/i18n/routing";
import { LandingClient } from "./landing-client";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  // Fetch courses
  const courses = await prisma.course.findMany({
    where: { isPublished: true },
    orderBy: { order: "asc" },
  });

  // Fetch SiteContent
  const heroContent = await prisma.siteContent.findUnique({ where: { key: "hero" } });
  const teacherContent = await prisma.siteContent.findUnique({ where: { key: "teacher" } });
  const faqContent = await prisma.siteContent.findUnique({ where: { key: "faq" } });

  // Fetch free demo test
  const demoTest = await prisma.test.findFirst({
    where: { isFree: true, status: "PUBLISHED" },
    include: {
      sections: {
        include: {
          questions: true,
        },
      },
    },
  });

  // Fetch pinned notice
  const notice = await prisma.notice.findFirst({
    where: { isPinned: true },
    orderBy: { publishedAt: "desc" },
  });

  // Format courses for client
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
  }));

  return (
    <LandingClient
      locale={locale}
      courses={formattedCourses}
      heroContent={heroContent}
      teacherContent={teacherContent}
      faqContent={faqContent}
      demoTest={
        demoTest
          ? {
              id: demoTest.id,
              titleBn: demoTest.titleBn,
              titleEn: demoTest.titleEn,
              durationMin: demoTest.durationMin,
              questionCount: demoTest.sections.reduce(
                (acc, s) => acc + s.questions.length,
                0
              ),
            }
          : null
      }
      pinnedNotice={
        notice
          ? {
              id: notice.id,
              titleBn: notice.titleBn,
              titleEn: notice.titleEn,
              bodyBn: notice.bodyBn,
              bodyEn: notice.bodyEn,
            }
          : null
      }
    />
  );
}
