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
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 403 });
    }

    const { id: userId } = await params;
    const body = await req.json();
    const {
      action, // "GRANT_FULL_ACCESS" | "REVOKE_ACCESS" | "SWITCH_BATCH" | "DELETE_ENROLLMENT" | "ENROLL_NEW_COURSE"
      enrollmentId,
      courseId,
      batchId,
      paymentAmount,
      paymentMethod = "Admin Override",
      sendEmail = false,
    } = body;

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) {
      return NextResponse.json({ success: false, error: "Student not found" }, { status: 404 });
    }

    if (action === "GRANT_FULL_ACCESS") {
      let enrollment = null;

      if (enrollmentId) {
        enrollment = await prisma.enrollment.findUnique({
          where: { id: enrollmentId },
          include: { course: true, batch: true },
        });
      } else if (courseId) {
        enrollment = await prisma.enrollment.findUnique({
          where: { userId_courseId: { userId, courseId } },
          include: { course: true, batch: true },
        });
      }

      if (!enrollment) {
        // Create new enrollment with full access
        if (!courseId) {
          return NextResponse.json({ success: false, error: "courseId required" }, { status: 400 });
        }
        const course = await prisma.course.findUnique({
          where: { id: courseId },
          include: { batches: true },
        });
        if (!course) {
          return NextResponse.json({ success: false, error: "Course not found" }, { status: 404 });
        }

        enrollment = await prisma.enrollment.create({
          data: {
            userId,
            courseId,
            batchId: batchId || course.batches[0]?.id || null,
            status: "VERIFIED",
          },
          include: { course: true, batch: true },
        });
      } else {
        // Update existing enrollment to VERIFIED
        enrollment = await prisma.enrollment.update({
          where: { id: enrollment.id },
          data: {
            status: "VERIFIED",
            ...(batchId ? { batchId } : {}),
          },
          include: { course: true, batch: true },
        });
      }

      // Record / update payment
      await prisma.payment.create({
        data: {
          enrollmentId: enrollment.id,
          amount: paymentAmount !== undefined ? Number(paymentAmount) : Number(enrollment.course.fee),
          method: paymentMethod || "Admin Override",
          note: "Full course access granted by Admin",
          status: "VERIFIED",
          verifiedAt: new Date(),
        },
      });

      // Update early bird seats
      if (
        enrollment.course.autoDecrementSeats &&
        enrollment.course.earlyBirdSeatsLeft &&
        enrollment.course.earlyBirdSeatsLeft > 0
      ) {
        await prisma.course.update({
          where: { id: enrollment.courseId },
          data: { earlyBirdSeatsLeft: enrollment.course.earlyBirdSeatsLeft - 1 },
        });
      }

      // Update lead status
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

      // Send Welcome Email if requested
      if (sendEmail && user.email) {
        sendWelcomeEmail({
          to: user.email,
          name: user.name,
          courseTitle: enrollment.course.titleBn,
          batchName: enrollment.batch?.name || undefined,
          meetLink: enrollment.batch?.meetLink || undefined,
        }).catch((err) => console.error("Welcome email error:", err));
      }

      return NextResponse.json({
        success: true,
        message: `${enrollment.course.titleBn} কোর্সে পূর্ণ অ্যাক্সেস সক্রিয় করা হয়েছে!`,
        enrollment,
      });
    }

    if (action === "REVOKE_ACCESS") {
      if (!enrollmentId) {
        return NextResponse.json({ success: false, error: "enrollmentId is required" }, { status: 400 });
      }

      const updated = await prisma.enrollment.update({
        where: { id: enrollmentId },
        data: { status: "PENDING" },
      });

      return NextResponse.json({
        success: true,
        message: "কোর্সের পূর্ণ অ্যাক্সেস সাময়িকভাবে স্থগিত করা হয়েছে।",
        enrollment: updated,
      });
    }

    if (action === "SWITCH_BATCH") {
      if (!enrollmentId) {
        return NextResponse.json({ success: false, error: "enrollmentId is required" }, { status: 400 });
      }

      const updated = await prisma.enrollment.update({
        where: { id: enrollmentId },
        data: { batchId: batchId || null },
        include: { course: true, batch: true },
      });

      return NextResponse.json({
        success: true,
        message: `ব্যাচ পরিবর্তন সম্পন্ন হয়েছে (${updated.batch?.name || "কোনো ব্যাচ নির্ধারিত নেই"})`,
        enrollment: updated,
      });
    }

    if (action === "DELETE_ENROLLMENT") {
      if (!enrollmentId) {
        return NextResponse.json({ success: false, error: "enrollmentId is required" }, { status: 400 });
      }

      // Delete payments first
      await prisma.payment.deleteMany({
        where: { enrollmentId },
      });

      await prisma.enrollment.delete({
        where: { id: enrollmentId },
      });

      return NextResponse.json({
        success: true,
        message: "এনরোলমেন্ট ও কোর্স অ্যাক্সেস সফলভাবে মুছে ফেলা হয়েছে।",
      });
    }

    return NextResponse.json({ success: false, error: "Unknown action" }, { status: 400 });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
