import { prisma } from "@/lib/prisma";
import { SiteContentClient } from "./content-client";

export default async function AdminSiteContentPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  const hero = await prisma.siteContent.findUnique({ where: { key: "hero" } });
  const teacher = await prisma.siteContent.findUnique({ where: { key: "teacher" } });
  const faq = await prisma.siteContent.findUnique({ where: { key: "faq" } });

  return (
    <SiteContentClient
      locale={locale}
      initialHero={{
        valueBn: (hero?.valueBn as any) || {},
        valueEn: (hero?.valueEn as any) || {},
      }}
      initialTeacher={{
        valueBn: (teacher?.valueBn as any) || {},
        valueEn: (teacher?.valueEn as any) || {},
      }}
      initialFaq={{
        valueBn: (faq?.valueBn as any) || [],
        valueEn: (faq?.valueEn as any) || [],
      }}
    />
  );
}
