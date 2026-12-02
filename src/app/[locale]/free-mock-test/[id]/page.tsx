import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { FreeTestClient } from "./free-test-client";
import type { Metadata } from "next";

export const generateMetadata = async ({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> => {
  const { locale, id } = await params;
  const test = await prisma.test.findUnique({
    where: { id },
  });

  if (!test || !test.isFree || test.status !== "PUBLISHED") {
    return {};
  }

  const title = locale === "bn" ? test.titleBn : test.titleEn;
  const description = (locale === "bn" ? test.titleBn : test.titleEn);

  return {
    title,
    description: "Free Japanese CBT mock test by Hasib Khan Academy. Practice with realistic dynamic mock tests before joining the real course.",
    openGraph: {
      title,
      description: "Free Japanese CBT mock test by Hasib Khan Academy. Practice with realistic dynamic mock tests before joining the real course.",
      images: [
        {
          url: `${process.env.NEXT_PUBLIC_BASE_URL}/og/free-test/${test.id}`,
        },
      ],
      type: "website",
      url: `${process.env.NEXT_PUBLIC_BASE_URL}/test?test=${id}`,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: "Free Japanese CBT mock test by Hasib Khan Academy.",
      images: [
        {
          url: `${process.env.NEXT_PUBLIC_BASE_URL}/og/free-test/${test.id}`,
        },
      ],
    },
  };
};

export default async function FreeMockTestEntryPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;

  const test = await prisma.test.findUnique({
    where: { id },
    include: {
      sections: {
        include: {
          questions: true,
        },
      },
    },
  });

  if (!test || !test.isFree || test.status !== "PUBLISHED") {
    notFound();
  }

  const totalQuestions = test.sections.reduce(
    (acc, s) => acc + s.questions.length,
    0
  );

  return (
    <FreeTestClient
      locale={locale}
      test={{
        id: test.id,
        titleBn: test.titleBn,
        titleEn: test.titleEn,
        durationMin: test.durationMin,
        scaleTo: test.scaleTo,
        passScore: test.passScore,
        sectionCount: test.sections.length,
        questionCount: totalQuestions,
      }}
      isLoggedIn={false}
      user={null}
    />
  );
}
