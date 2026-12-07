import { prisma } from "@/lib/prisma";
import { Link } from "@/i18n/routing";
import { LandingClient } from "./landing-client";
import * as fs from "fs";
import * as path from "path";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  let courses: any[] = [];
  let heroContent: any = null;
  let teacherContent: any = null;
  let faqContent: any = null;
  let demoTest: any = null;
  let notice: any = null;
  const successStories: any[] = [];

  try {
    const results = await Promise.all([
      prisma.course.findMany({
        where: { isPublished: true },
        orderBy: { order: "asc" },
      }),
      prisma.siteContent.findUnique({ where: { key: "hero" } }),
      prisma.siteContent.findUnique({ where: { key: "teacher" } }),
      prisma.siteContent.findUnique({ where: { key: "faq" } }),
      prisma.test.findFirst({
        where: { isFree: true, status: "PUBLISHED" },
        include: {
          sections: {
            include: {
              questions: true,
            },
          },
        },
      }),
      prisma.notice.findFirst({
        where: { isPinned: true },
        orderBy: { publishedAt: "desc" },
      }),
    ]);

    courses = results[0];
    heroContent = results[1];
    teacherContent = results[2];
    faqContent = results[3];
    demoTest = results[4];
    notice = results[5];
  } catch (error) {
    console.error("Database connection error in HomePage, loading fallback state:", error);
  }

  // Load real success images for clean landing slider
  let successImages: any[] = [];
  try {
    const jsonPath = path.join(process.cwd(), "public", "success-images.json");
    if (fs.existsSync(jsonPath)) {
      const data = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));
      successImages = data.slice(0, 24).map((item: any, idx: number) => ({
        id: String(idx + 1),
        img: item.secure_url,
        width: item.width || 417,
        height: item.height || 350,
        alt: item.filename || "Success Story",
      }));
    }
  } catch (err) {
    console.error("Error reading success images for landing slider:", err);
  }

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
    image: c.image,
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
              questionCount: demoTest.sections?.reduce(
                (acc: number, s: any) => acc + (s.questions?.length || 0),
                0
              ) || 0,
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
      successImages={successImages}
    />
  );
}
