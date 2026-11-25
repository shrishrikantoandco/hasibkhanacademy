import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { sendWelcomeEmail } from "@/lib/mailer";

export async function GET(req: Request) {
  const session = await auth();
  const userRole = (session?.user as unknown as { role?: string })?.role;
  if (userRole !== "ADMIN") {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 403 });
  }
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const enrollments = await prisma.enrollment.findMany({
    where: status ? { status: status as any } : undefined,
    include: { user: true, course: true, batch: true, payments: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ success: true, enrollments });
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    const userRole = (session?.user as unknown as { role?: string })?.role;
    if (userRole !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 403 });
    }

    const body = await req.json();
    let { userId, name, phone, email, courseId, batchId, amount, method, note, autoVerify } = body;

    // If userId not provided, create user or find existing by phone/email
    if (!userId) {
      if (!phone && !email) {
        return NextResponse.json({ success: false, error: "Either phone or email required" }, { status: 400 });
      }

      let existing = await prisma.user.findFirst({
        where: {
          OR: [
            ...(phone ? [{ phone }] : []),
            ...(email ? [{ email }] : []),
          ],
        },
      });

      if (existing) {
        userId = existing.id;
      } else {
        const tempPassword = Math.random().toString(36).slice(-8);
        const passwordHash = await bcrypt.hash(tempPassword, 10);

        const newUser = await prisma.user.create({
          data: {
            name: name || "Student",
            phone: phone || null,
            email: email || null,
            passwordHash,
            role: "STUDENT",
            emailVerifiedAt: email ? new Date() : null,
          },
        });
        userId = newUser.id;
      }
    }

    // Upsert enrollment
    const enrollment = await prisma.enrollment.upsert({
      where: {
        userId_courseId: {
          userId,
          courseId,
        },
      },
      update: {
        batchId: batchId || null,
        status: autoVerify ? "VERIFIED" : "PENDING",
      },
      create: {
        userId,
        courseId,
        batchId: batchId || null,
        status: autoVerify ? "VERIFIED" : "PENDING",
      },
      include: {
        user: true,
        course: true,
        batch: true,
      },
    });

    // Create payment
    const payment = await prisma.payment.create({
      data: {
        enrollmentId: enrollment.id,
        amount: Number(amount || enrollment.course.discountFee || enrollment.course.fee),
        method: method || "bKash",
        note: note || "Recorded by Admin",
        status: autoVerify ? "VERIFIED" : "PENDING",
        verifiedAt: autoVerify ? new Date() : null,
      },
    });

    // If auto verified, handle seats and welcome email
    if (autoVerify) {
      if (enrollment.course.autoDecrementSeats && enrollment.course.earlyBirdSeatsLeft && enrollment.course.earlyBirdSeatsLeft > 0) {
        await prisma.course.update({
          where: { id: enrollment.courseId },
          data: { earlyBirdSeatsLeft: enrollment.course.earlyBirdSeatsLeft - 1 },
        });
      }

      if (enrollment.user.email) {
        sendWelcomeEmail({
          to: enrollment.user.email,
          name: enrollment.user.name,
          courseTitle: enrollment.course.titleBn,
          batchName: enrollment.batch?.name,
          meetLink: enrollment.batch?.meetLink || undefined,
        }).catch((err) => console.error("Welcome email error:", err));
      }
    }

    return NextResponse.json({
      success: true,
      enrollment,
      payment,
      message: autoVerify
        ? "Enrollment activated and payment recorded!"
        : "Enrollment recorded with pending payment.",
    });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
