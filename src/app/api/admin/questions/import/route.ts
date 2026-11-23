import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { SkillType, QuestionType } from "@prisma/client";

const questionSchema = z.object({
  prompt: z.string().min(1, "Question prompt is required"),
  promptBn: z.string().optional(),
  imageUrl: z.string().optional(),
  audioUrl: z.string().optional(),
  marks: z.number().default(5),
  tags: z.array(z.string()).default([]),
  options: z.array(
    z.object({
      id: z.string(),
      text: z.string(),
      isCorrect: z.boolean().default(false),
    })
  ).min(2, "At least 2 options required"),
  explanationBn: z.string().optional(),
  explanationEn: z.string().optional(),
});

const sectionSchema = z.object({
  title: z.string().min(1, "Section title is required"),
  skill: z.nativeEnum(SkillType).default(SkillType.VOCABULARY),
  instructions: z.string().optional(),
  passage: z.string().optional(),
  mediaUrl: z.string().optional(),
  questions: z.array(questionSchema).min(1, "At least 1 question per section"),
});

const importPayloadSchema = z.object({
  testTitleBn: z.string().min(2),
  testTitleEn: z.string().min(2),
  durationMin: z.number().default(60),
  scaleTo: z.number().default(250),
  passScore: z.number().default(200),
  isFree: z.boolean().default(false),
  sections: z.array(sectionSchema).min(1, "At least 1 section required"),
});

export async function POST(req: Request) {
  try {
    const session = await auth();
    const userRole = (session?.user as unknown as { role?: string })?.role;

    if (userRole !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Admin access required" }, { status: 403 });
    }

    const body = await req.json();
    const data = importPayloadSchema.parse(body);

    // Create Test
    const test = await prisma.test.create({
      data: {
        titleBn: data.testTitleBn,
        titleEn: data.testTitleEn,
        durationMin: data.durationMin,
        scaleTo: data.scaleTo,
        passScore: data.passScore,
        isFree: data.isFree,
        status: "PUBLISHED",
      },
    });

    let totalCreatedQuestions = 0;

    for (let sIdx = 0; sIdx < data.sections.length; sIdx++) {
      const secData = data.sections[sIdx];

      const testSection = await prisma.testSection.create({
        data: {
          testId: test.id,
          title: secData.title,
          order: sIdx + 1,
          skill: secData.skill,
          instructions: secData.instructions,
        },
      });

      // Optional question group for passage or media
      let groupId: string | undefined = undefined;
      if (secData.passage || secData.mediaUrl) {
        const group = await prisma.questionGroup.create({
          data: {
            kind: secData.mediaUrl ? "AUDIO" : "PASSAGE",
            passage: secData.passage || null,
            mediaUrl: secData.mediaUrl || null,
            playLimit: 2,
          },
        });
        groupId = group.id;
      }

      for (let qIdx = 0; qIdx < secData.questions.length; qIdx++) {
        const qData = secData.questions[qIdx];
        const correctOpt = qData.options.find((o) => o.isCorrect) || qData.options[0];

        const question = await prisma.question.create({
          data: {
            type: QuestionType.MCQ_SINGLE,
            skill: secData.skill,
            prompt: qData.prompt,
            promptBn: qData.promptBn || null,
            imageUrl: qData.imageUrl || null,
            audioUrl: qData.audioUrl || null,
            groupId: groupId || null,
            tags: qData.tags,
            defaultMarks: qData.marks,
            content: {
              options: qData.options.map((o) => ({ id: o.id, text: o.text })),
            },
            answerKey: {
              correctOptionId: correctOpt.id,
            },
            explanationBn: qData.explanationBn || null,
            explanationEn: qData.explanationEn || null,
            status: "PUBLISHED",
          },
        });

        await prisma.testQuestion.create({
          data: {
            sectionId: testSection.id,
            questionId: question.id,
            order: qIdx + 1,
            marks: qData.marks,
          },
        });

        totalCreatedQuestions++;
      }
    }

    return NextResponse.json({
      success: true,
      testId: test.id,
      questionsImported: totalCreatedQuestions,
      message: `Successfully imported test "${test.titleBn}" with ${totalCreatedQuestions} questions across ${data.sections.length} sections!`,
    });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
