import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();

    const { id: testId } = await params;
    const userId = session?.user?.id;

    // Fetch test with sections and questions
    const test = await prisma.test.findUnique({
      where: { id: testId },
      include: {
        sections: {
          orderBy: { order: "asc" },
          include: {
            questions: {
              orderBy: { order: "asc" },
              include: {
                question: {
                  include: {
                    group: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!test || test.status !== "PUBLISHED") {
      return NextResponse.json(
        { success: false, error: "Test not found or not published." },
        { status: 404 }
      );
    }

    const candidateName = session?.user?.name || "Anonymous";
    const candidatePhone = (session?.user as unknown as { phone?: string | null })?.phone || null;
    const candidateEmail = (session?.user as unknown as { email?: string | null })?.email || null;

    // Check if test is free or student is authorized
    if (!test.isFree) {
      const userRole = (session?.user as unknown as { role?: string })?.role;
      if (userRole !== "ADMIN") {
        // Check assignment or enrollment
        const assignment = await prisma.assignment.findFirst({
          where: {
            testId: test.id,
            opensAt: { lte: new Date() },
            OR: [
              { isPublic: true },
              {
                course: {
                  enrollments: {
                    some: { userId, status: "VERIFIED" },
                  },
                },
              },
            ],
          },
        });

        if (!assignment) {
          return NextResponse.json(
            { success: false, error: "You are not enrolled in the course assigned to this test." },
            { status: 403 }
          );
        }

        // Check max attempts
        const attemptsCount = await prisma.attempt.count({
          where: { testId: test.id, userId },
        });

        if (attemptsCount >= assignment.maxAttempts) {
          return NextResponse.json(
            { success: false, error: `You have reached the maximum allowed attempts (${assignment.maxAttempts}).` },
            { status: 400 }
          );
        }
      }
    }

    // Check existing in-progress attempt to resume
    const existingAttempt = await prisma.attempt.findFirst({
      where: {
        testId: test.id,
        ...(userId ? { userId } : { candidateName, candidatePhone, candidateEmail }),
        status: "IN_PROGRESS",
        startedAt: { gt: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      },
      include: {
        items: true,
      },
    });

    if (existingAttempt) {
      return NextResponse.json({
        success: true,
        attemptId: existingAttempt.id,
        resumed: true,
        expiresAt: existingAttempt.expiresAt.toISOString(),
      });
    }

    // Count past attempts
    const pastAttempts = await prisma.attempt.count({
      where: userId
        ? { testId: test.id, userId }
        : { testId: test.id, candidateName, candidatePhone, candidateEmail },
    });

    const durationMs = test.durationMin * 60 * 1000;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + durationMs);

    // Create new Attempt (anonymous if no userId)
    const attempt = await prisma.attempt.create({
      data: {
        testId: test.id,
        ...(userId ? { userId } : {}),
        candidateName,
        candidatePhone,
        candidateEmail,
        attemptNo: pastAttempts + 1,
        status: "IN_PROGRESS",
        startedAt: now,
        expiresAt,
      },
    });

    // Create AttemptItems snapshot
    let itemOrder = 1;
    const itemsToCreate = [];

    for (const section of test.sections) {
      for (const tq of section.questions) {
        const q = tq.question;
        const optionsRaw = (q.content as any)?.options || [];

        // STRIP isCorrect and explanations from client snapshot
        const sanitizedOptions = optionsRaw.map((opt: any) => ({
          id: opt.id,
          text: opt.text,
        }));

        const snapshot = {
          prompt: q.prompt,
          promptBn: q.promptBn,
          imageUrl: q.imageUrl,
          audioUrl: q.audioUrl,
          options: sanitizedOptions,
          group: q.group
            ? {
                id: q.group.id,
                kind: q.group.kind,
                passage: q.group.passage,
                mediaUrl: q.group.mediaUrl,
                playLimit: q.group.playLimit,
              }
            : null,
        };

        itemsToCreate.push({
          attemptId: attempt.id,
          questionId: q.id,
          sectionId: section.id,
          order: itemOrder++,
          marks: tq.marks || q.defaultMarks,
          skill: q.skill,
          tags: q.tags,
          snapshot,
        });
      }
    }

    await prisma.attemptItem.createMany({
      data: itemsToCreate,
    });

    return NextResponse.json({
      success: true,
      attemptId: attempt.id,
      expiresAt: expiresAt.toISOString(),
    });
  } catch (err: unknown) {
    const error = err as Error;
    console.error("[Test Start Error]:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
