import { prisma } from "@/lib/prisma";
import { QuestionsClient } from "./questions-client";

export default async function AdminQuestionsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  const questions = await prisma.question.findMany({
    include: {
      group: true,
      testQuestions: {
        include: {
          section: {
            include: { test: true },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <QuestionsClient
      locale={locale}
      initialQuestions={questions.map((q) => ({
        id: q.id,
        skill: q.skill,
        prompt: q.prompt,
        promptBn: q.promptBn,
        audioUrl: q.audioUrl,
        marks: Number(q.defaultMarks),
        tags: q.tags,
        options: (q.content as any)?.options || [],
        answerKey: (q.answerKey as any)?.correctOptionId || null,
        explanationBn: q.explanationBn,
        createdAt: q.createdAt.toISOString(),
      }))}
    />
  );
}
