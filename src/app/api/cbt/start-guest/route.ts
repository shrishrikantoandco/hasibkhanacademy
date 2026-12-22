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
    const { testId, name, email, phone, whatsapp } = body;
    const rawPhone = phone ?? whatsapp;
    const candidateName = String(name || "").trim();
    const candidateEmail = normalizeEmail(email);
    const candidatePhone = normalizePhone(rawPhone);

    if (!testId || !candidateName) {
      return NextResponse.json(
        { success: false, error: "Test ID and your name are required" },
        { status: 400 }
      );
    }

    if (!candidateEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidateEmail)) {
      return NextResponse.json(
        { success: false, error: "A valid email address is required" },
        { status: 400 }
      );
    }

    if (String(rawPhone || "").trim() && !candidatePhone) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid phone number or leave it empty" },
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

    if (!test || test.status !== "PUBLISHED") {
      return NextResponse.json(
        { success: false, error: "Test not found or not published" },
        { status: 404 }
      );
    }

    if (!test.isFree) {
      const invite = await prisma.testEmailInvite.findUnique({
        where: { testId_email: { testId: test.id, email: candidateEmail } },
        select: { status: true },
      });
      if (!invite) {
        return NextResponse.json(
          {
            success: false,
            error: "এই ইমেইলে এই মক টেস্টের অ্যাক্সেস নেই। অনুগ্রহ করে অ্যাডমিনের সাথে যোগাযোগ করুন।",
          },
          { status: 403 }
        );
      }
      if (invite.status === "HELD") {
        return NextResponse.json(
          {
            success: false,
            error: "এই ইমেইলের টেস্ট অ্যাক্সেস বর্তমানে হোল্ড করা আছে।",
          },
          { status: 403 }
        );
      }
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

    // Guest attempts are intentionally unowned (userId stays null). They are only
    // claimed later if the visitor registers/logs in with the same email.
    const attempt = await prisma.attempt.create({
      data: {
        testId: test.id,
        candidateName,
        candidateEmail,
        candidatePhone,
        status: "IN_PROGRESS",
        startedAt: now,
        expiresAt,
        ...(items.length ? { items: { createMany: { data: items } } } : {}),
      },
    });

    const res = NextResponse.json({
      success: true,
      attemptId: attempt.id,
      startedAt: attempt.startedAt.toISOString(),
      expiresAt: attempt.expiresAt.toISOString(),
      candidateName: attempt.candidateName,
      candidateEmail: attempt.candidateEmail,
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
