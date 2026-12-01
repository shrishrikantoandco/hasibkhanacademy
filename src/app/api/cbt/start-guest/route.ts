import { NextResponse } from "next/server";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";
import { normalizeEmail, normalizePhone } from "@/lib/cbt-identity";
import {
  CBT_GUEST_COOKIE,
  sanitizeSnapshotOptions,
  signGuestAttemptId,
} from "@/lib/cbt-auth";

export async function POST(req: Request) {
  const rl = rateLimit(`cbt-guest:${clientIp(req)}`, 15, 10 * 60_000);
  if (!rl.ok) return NextResponse.json({ success: false, error: "Too many requests. Try again later." }, { status: 429 });
  try {
    const body = await req.json();
    const { testId, name, whatsapp, email } = body;
    const candidatePhone = normalizePhone(whatsapp);
    const candidateEmail = normalizeEmail(email);

    if (!testId || !name || !candidatePhone) {
      return NextResponse.json(
        { success: false, error: "Test ID, candidate name, and valid WhatsApp number are required" },
        { status: 400 }
      );
    }

    const test = await prisma.test.findUnique({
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
    });

    if (!test || !test.isFree) {
      return NextResponse.json(
        { success: false, error: "Guest start is only permitted for Free Demo tests" },
        { status: 403 }
      );
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + (test.durationMin || 60) * 60 * 1000);

    const items: any[] = [];
    let orderIndex = 1;
    for (const sec of test.sections) {
      for (const tq of sec.questions) {
        const q = tq.question;
        items.push({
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
            audioUrl: q.audioUrl || q.group?.mediaUrl || null,
            options: sanitizeSnapshotOptions(q.content),
          },
        });
      }
    }

    const [, attempt] = await Promise.all([
      prisma.lead.create({
        data: {
          name: String(name).trim(),
          phone: candidatePhone,
          email: candidateEmail,
          courseId: test.courseId || null,
          source: "free-mock-test",
          notes: `Free mock test attempted: ${test.titleEn} (${test.id})`,
        },
      }),
      prisma.attempt.create({
        data: {
          testId: test.id,
          candidateName: String(name).trim(),
          candidatePhone,
          candidateEmail,
          status: "IN_PROGRESS",
          startedAt: now,
          expiresAt,
          ...(items.length ? { items: { createMany: { data: items } } } : {}),
        },
      }),
    ]);

    const res = NextResponse.json({
      success: true,
      attemptId: attempt.id,
      startedAt: attempt.startedAt.toISOString(),
      expiresAt: attempt.expiresAt.toISOString(),
      candidateName: attempt.candidateName,
      candidatePhone: attempt.candidatePhone,
    });
    res.cookies.set(CBT_GUEST_COOKIE, signGuestAttemptId(attempt.id), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: Math.max(3600, (test.durationMin || 60) * 60 + 3600),
    });
    return res;
  } catch (err: unknown) {
    const error = err as Error;
    console.error("[CBT Start Guest Error]:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
