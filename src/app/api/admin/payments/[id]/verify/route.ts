import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendWelcomeEmail } from "@/lib/mailer";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    const userRole = (session?.user as unknown as { role?: string })?.role;

    if (userRole !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Admin access required" }, { status: 403 });
    }

    const { id: paymentId } = await params;

    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        enrollment: {
          include: {
            user: true,
            course: true,
            batch: true,
          },
        },
      },
    });

    if (!payment) {
      return NextResponse.json({ success: false, error: "Payment not found" }, { status: 404 });
    }

    const now = new Date();

    // 1. Update Payment status
    const updatedPayment = await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: "VERIFIED",
        verifiedAt: now,
      },
    });

    // 2. Activate Enrollment
    await prisma.enrollment.update({
      where: { id: payment.enrollmentId },
      data: { status: "VERIFIED" },
    });

    // 3. Update Lead status to ENROLLED if lead exists for this user/phone
    const user = payment.enrollment.user;
    if (user.phone || user.email) {
      await prisma.lead.updateMany({
        where: {
          OR: [
            ...(user.phone ? [{ phone: user.phone }] : []),
            ...(user.email ? [{ email: user.email }] : []),
          ],
        },
        data: { status: "ENROLLED" },
      });
    }

    // 4. Auto-decrement early bird seats if course toggle is ON
    const course = payment.enrollment.course;
    if (course.autoDecrementSeats && course.earlyBirdSeatsLeft && course.earlyBirdSeatsLeft > 0) {
      await prisma.course.update({
        where: { id: course.id },
        data: { earlyBirdSeatsLeft: course.earlyBirdSeatsLeft - 1 },
      });
    }

    // 5. Send Welcome Email via Custom SMTP
    if (user.email) {
      sendWelcomeEmail({
        to: user.email,
        name: user.name,
        courseTitle: course.titleBn,
        batchName: payment.enrollment.batch?.name,
        meetLink: payment.enrollment.batch?.meetLink || undefined,
      }).catch((err) => console.error("Welcome email error:", err));
    }

    return NextResponse.json({
      success: true,
      payment: updatedPayment,
      message: "Payment successfully verified and enrollment activated!",
    });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
