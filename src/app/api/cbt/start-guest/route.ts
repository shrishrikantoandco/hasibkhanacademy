import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { testId, name, whatsapp } = body;

    if (!testId || !name || !whatsapp) {
      return NextResponse.json(
        { success: false, error: "Test ID, candidate name, and WhatsApp number are required" },
        { status: 400 }
      );
    }

    const test = await prisma.test.findUnique({
      where: { id: testId },
      include: {
        sections: {
          include: {
            questions: {
              include: { question: true },
            },
          },
        },
      },
    });

    if (!test || !test.isFree) {
      return NextResponse.json(
        { success: false, error: "Guest start is only permitted for Free Demo tests" },
        { status: 403 }
      );
    }

    // 1. Capture/Upsert Lead for Sensei's WhatsApp follow-up
    await prisma.lead.create({
      data: {
        name: name.trim(),
        phone: whatsapp.trim(),
        courseId: test.courseId || null,
        source: "free-mock-test",
        notes: `Free mock test attempted: ${test.titleEn} (${test.id})`,
      },
    });

    // 2. Create Guest Attempt
    const now = new Date();
    const expiresAt = new Date(now.getTime() + (test.durationMin || 60) * 60 * 1000);

    const attempt = await prisma.attempt.create({
      data: {
        testId: test.id,
        candidateName: name.trim(),
        candidatePhone: whatsapp.trim(),
        status: "IN_PROGRESS",
        startedAt: now,
        expiresAt,
      },
    });

    // 3. Create AttemptItems snapshot
    let orderIndex = 1;
    for (const sec of test.sections) {
      for (const tq of sec.questions) {
        const q = tq.question;
        await prisma.attemptItem.create({
          data: {
            attemptId: attempt.id,
            questionId: q.id,
            sectionId: sec.id,
            order: orderIndex++,
            marks: tq.marks || q.defaultMarks || 1,
            skill: q.skill,
            tags: q.tags,
            snapshot: {
              prompt: q.prompt,
              promptBn: q.promptBn,
              imageUrl: q.imageUrl,
              audioUrl: q.audioUrl,
              options: q.content,
            },
          },
        });
      }
    }

    return NextResponse.json({
      success: true,
      attemptId: attempt.id,
      startedAt: attempt.startedAt.toISOString(),
      expiresAt: attempt.expiresAt.toISOString(),
      candidateName: attempt.candidateName,
      candidatePhone: attempt.candidatePhone,
    });
  } catch (err: unknown) {
    const error = err as Error;
    console.error("[CBT Start Guest Error]:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
