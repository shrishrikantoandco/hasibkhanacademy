import { prisma } from "@/lib/prisma";

type Cache = { at: number; text: string };
let cache: Cache | null = null;
const TTL_MS = 5 * 60 * 1000;

export async function getPublicAcademyContext(locale: string = "bn") {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.text;
  try {
    const [courses, faq, notice, demoTest, hero, teacher] = await Promise.all([
      prisma.course.findMany({
        where: { isPublished: true },
        orderBy: { order: "asc" },
        select: { titleBn: true, titleEn: true, descriptionBn: true, descriptionEn: true, fee: true, discountFee: true, durationMonths: true, scheduleTextBn: true, scheduleTextEn: true, startInfoBn: true, startInfoEn: true, slug: true },
      }),
      prisma.siteContent.findUnique({ where: { key: "faq" } }),
      prisma.notice.findFirst({ where: { isPinned: true }, orderBy: { publishedAt: "desc" }, select: { titleBn: true, titleEn: true, bodyBn: true, bodyEn: true } }),
      prisma.test.findFirst({ where: { isFree: true, status: "PUBLISHED" }, select: { titleBn: true, titleEn: true, durationMin: true, sections: { select: { questions: { select: { id: true } } } } } }),
      prisma.siteContent.findUnique({ where: { key: "hero" } }),
      prisma.siteContent.findUnique({ where: { key: "teacher" } }),
    ]);

    const faqList = (locale === "bn" ? (faq?.valueBn as any) : (faq?.valueEn as any)) || [];
    const heroData = (locale === "bn" ? (hero?.valueBn as any) : (hero?.valueEn as any)) || {};
    const teacherData = (locale === "bn" ? (teacher?.valueBn as any) : (teacher?.valueEn as any)) || {};

    const lines: string[] = [];
    lines.push("Academy: Hasib Khan Academy (Japanese language, JFT/JLPT preparation).");
    if (heroData?.headline) lines.push(`Hero: ${String(heroData.headline).slice(0, 160)}`);
    if (teacherData?.name) lines.push(`Teacher: ${String(teacherData.name).slice(0, 80)}${teacherData?.title ? ` - ${String(teacherData.title).slice(0, 80)}` : ""}`);
    lines.push("Courses:");
    for (const c of courses.slice(0, 8)) {
      const title = locale === "bn" ? c.titleBn : c.titleEn;
      const desc = (locale === "bn" ? c.descriptionBn : c.descriptionEn || c.descriptionBn || "").slice(0, 140);
      const fee = c.discountFee ? `${c.discountFee} BDT (regular ${c.fee} BDT)` : `${c.fee} BDT`;
      lines.push(`- ${title} | ${c.durationMonths} months | ${fee} | slug:${c.slug}${desc ? ` | ${desc}` : ""}`);
    }
    if (Array.isArray(faqList) && faqList.length) {
      lines.push("FAQ:");
      for (const f of faqList.slice(0, 6)) lines.push(`- Q: ${String(f.q || "").slice(0, 120)} A: ${String(f.a || "").slice(0, 180)}`);
    }
    if (notice) {
      const t = locale === "bn" ? notice.titleBn : notice.titleEn;
      const b = (locale === "bn" ? notice.bodyBn : notice.bodyEn || "").slice(0, 180);
      lines.push(`Pinned notice: ${t} - ${b}`);
    }
    if (demoTest) {
      const qCount = demoTest.sections.reduce((a, s) => a + s.questions.length, 0);
      lines.push(`Free mock test: ${locale === "bn" ? demoTest.titleBn : demoTest.titleEn}, ${demoTest.durationMin} min, ${qCount} questions, /free-mock-test`);
    }
    lines.push("Contact: /contact, WhatsApp +8801764874338. Enrollment: /courses, /register. Portal: /portal.");
    const text = lines.join("\n").slice(0, 6000);
    cache = { at: Date.now(), text };
    return text;
  } catch {
    return "Academy: Hasib Khan Academy. Visit /courses for courses, /free-mock-test for demo test, /contact for help.";
  }
}
