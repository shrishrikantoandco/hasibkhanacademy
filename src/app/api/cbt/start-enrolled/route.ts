import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalizeEmail, normalizePhone } from "@/lib/cbt-identity";
import { sanitizeSnapshotOptions } from "@/lib/cbt-auth";
import { resolveTestAccess } from "@/lib/test-access";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { testId } = body;

    if (!testId) {
      return NextResponse.json({ success: false, error: "Test ID is required" }, { status: 400 });
    }

    const [test, dbUser] = await Promise.all([
      prisma.test.findUnique({
        where: { id: testId },
        include: {
          sections: {
            orderBy: { order: "asc" },
            include: {
              questions: {
                orderBy: { order: "asc" },
                include: { question: { include: { group: true } } },
              },
            },
          },
        },
      }),
      prisma.user.findUnique({ where: { id: session.user.id }, select: { role: true, phone: true, email: true, name: true } }),
    ]);

    if (!test) {
      return NextResponse.json({ success: false, error: "Test not found" }, { status: 404 });
    }

    const access = await resolveTestAccess({ testId: test.id, userId: session.user.id });
    if (!access.allowed) {
      return NextResponse.json(
        {
          success: false,
          error:
            access.source === "HELD"
              ? "Access to this test is currently on hold. Please contact your instructor."
              : "Verified course enrollment required to take this mock test.",
        },
        { status: 403 }
      );
    }

    const now = new Date();
    const existing = await prisma.attempt.findFirst({
      where: {
        testId: test.id,
        userId: session.user.id,
        status: "IN_PROGRESS",
        startedAt: { gt: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      },
      include: { items: { select: { questionId: true, response: true, flagged: true } } },
      orderBy: { createdAt: "desc" },
    });

    if (existing) {
      return NextResponse.json({
        success: true,
        attemptId: existing.id,
        startedAt: existing.startedAt.toISOString(),
        expiresAt: existing.expiresAt.toISOString(),
        candidateName: existing.candidateName || dbUser?.name || session.user.name,
        answers: Object.fromEntries(
          existing.items
            .map((i) => [i.questionId, (i.response as any)?.selectedOptionId])
            .filter(([, v]) => typeof v === "string")
        ),
        flaggedIds: existing.items.filter((i) => i.flagged).map((i) => i.questionId),
      });
    }

    const pastCount = await prisma.attempt.count({ where: { testId: test.id, userId: session.user.id } });

    if (dbUser?.role !== "ADMIN") {
      const assignment = await prisma.assignment.findFirst({
        where: {
          testId: test.id,
          OR: [
            { isPublic: true },
            ...(test.courseId
              ? [{ course: { enrollments: { some: { userId: session.user.id, status: "VERIFIED" as const } } } }]
              : []),
          ],
        },
      });
      if (assignment) {
        if (assignment.opensAt && now < assignment.opensAt) {
          return NextResponse.json(
            { success: false, error: "This test assignment is not open yet." },
            { status: 403 }
          );
        }
        if (assignment.closesAt && now > assignment.closesAt) {
          return NextResponse.json(
            { success: false, error: "This test assignment deadline has passed." },
            { status: 403 }
          );
        }
        if (assignment.maxAttempts && pastCount >= assignment.maxAttempts) {
          return NextResponse.json(
            { success: false, error: `Maximum allowed attempts (${assignment.maxAttempts}) reached.` },
            { status: 400 }
          );
        }
      }
    }
    const expiresAt = new Date(now.getTime() + (test.durationMin || 60) * 60 * 1000);
    const candidatePhone = normalizePhone(dbUser?.phone || (session.user as any)?.phone);
    const candidateEmail = normalizeEmail(dbUser?.email || session.user.email);

    const attempt = await prisma.attempt.create({
      data: {
        testId: test.id,
        userId: session.user.id,
        candidateName: dbUser?.name || session.user.name,
        candidatePhone,
        candidateEmail,
        attemptNo: pastCount + 1,
        status: "IN_PROGRESS",
        startedAt: now,
        expiresAt,
      },
    });

    const items: any[] = [];
    let orderIndex = 1;
    for (const sec of test.sections) {
      for (const tq of sec.questions) {
        const q = tq.question;
        items.push({
          attemptId: attempt.id,
          questionId: q.id,
          sectionId: sec.id,
          order: orderIndex++,
          marks: tq.marks || q.defaultMarks || 1,
          skill: q.skill,
          tags: q.tags,
          snapshot: {
            sectionTitle: sec.title,
            prompt: q.prompt,
            promptBn: q.promptBn,
            imageUrl: q.imageUrl,
            audioUrl: q.audioUrl || q.group?.mediaUrl || null,
            options: sanitizeSnapshotOptions(q.content),
          },
        });
      }
    }
    if (items.length) await prisma.attemptItem.createMany({ data: items });

    return NextResponse.json({
      success: true,
      attemptId: attempt.id,
      startedAt: attempt.startedAt.toISOString(),
      expiresAt: attempt.expiresAt.toISOString(),
      candidateName: attempt.candidateName,
    });
  } catch (err: unknown) {
    const error = err as Error;
    console.error("[CBT Start Enrolled Error]:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
