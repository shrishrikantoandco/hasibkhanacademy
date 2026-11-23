import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { FreeTestClient } from "./free-test-client";

export default async function FreeMockTestEntryPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  const session = await auth();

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
      isLoggedIn={!!session?.user}
      user={session?.user ? { name: session.user.name, email: session.user.email } : null}
    />
  );
}
