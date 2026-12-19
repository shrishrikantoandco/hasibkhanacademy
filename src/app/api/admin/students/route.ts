import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { sendWelcomeEmail, sendStudentOnboardingEmail } from "@/lib/mailer";

// GET /api/admin/students - List students with filter and metrics
export async function GET(req: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin.ok) return admin.response;

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    const courseId = searchParams.get("courseId") || "";
    const status = searchParams.get("status") || "ALL"; // ALL | ACTIVE | PENDING | NONE

    const students = await prisma.user.findMany({
      where: {
        role: "STUDENT",
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { phone: { contains: search, mode: "insensitive" } },
                { email: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
        ...(courseId
          ? {
              enrollments: {
                some: { courseId },
              },
            }
          : {}),
        ...(status === "ACTIVE"
          ? {
              enrollments: {
                some: { status: "VERIFIED" },
              },
            }
          : status === "PENDING"
          ? {
              enrollments: {
                some: { status: "PENDING" },
              },
            }
          : status === "NONE"
          ? {
              enrollments: { none: {} },
            }
          : {}),
      },
      include: {
        enrollments: {
          include: {
            course: true,
            batch: true,
            payments: {
              orderBy: { createdAt: "desc" },
            },
          },
          orderBy: { createdAt: "desc" },
        },
        attempts: {
          where: { status: "SUBMITTED" },
          include: { test: true },
          orderBy: { createdAt: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const formattedStudents = students.map((s) => {
      const activeEnrollments = s.enrollments.filter((e) => e.status === "VERIFIED");
      const pendingEnrollments = s.enrollments.filter((e) => e.status === "PENDING");
      const bestAttempt = s.attempts.reduce(
        (best, curr) => (Number(curr.scaledScore || 0) > Number(best?.scaledScore || 0) ? curr : best),
        s.attempts[0] || null
      );

      return {
        id: s.id,
        name: s.name,
        phone: s.phone,
        email: s.email,
        createdAt: s.createdAt.toISOString(),
        emailVerifiedAt: s.emailVerifiedAt ? s.emailVerifiedAt.toISOString() : null,
        activeCoursesCount: activeEnrollments.length,
        hasFullAccess: activeEnrollments.length > 0,
        isPending: pendingEnrollments.length > 0,
        enrollments: s.enrollments.map((e) => ({
          id: e.id,
          courseId: e.courseId,
          courseTitleBn: e.course.titleBn,
          courseTitleEn: e.course.titleEn,
          courseFee: Number(e.course.fee),
          discountFee: e.course.discountFee ? Number(e.course.discountFee) : null,
          batchId: e.batchId,
          batchName: e.batch?.name || null,
          meetLink: e.batch?.meetLink || null,
          status: e.status,
          createdAt: e.createdAt.toISOString(),
          payment: e.payments[0]
            ? {
                id: e.payments[0].id,
                amount: Number(e.payments[0].amount),
                method: e.payments[0].method,
                status: e.payments[0].status,
                verifiedAt: e.payments[0].verifiedAt ? e.payments[0].verifiedAt.toISOString() : null,
              }
            : null,
        })),
        attemptsCount: s.attempts.length,
        latestAttempt: s.attempts[0]
          ? {
              testTitleBn: s.attempts[0].test.titleBn,
              scaledScore: Number(s.attempts[0].scaledScore || 0),
              passed: s.attempts[0].passed,
              date: s.attempts[0].createdAt.toISOString(),
            }
          : null,
        bestScore: bestAttempt ? Number(bestAttempt.scaledScore || 0) : null,
      };
    });

    // Counts for KPIs
    const totalStudents = await prisma.user.count({ where: { role: "STUDENT" } });
    const verifiedEnrollmentsCount = await prisma.enrollment.count({ where: { status: "VERIFIED" } });
    const pendingEnrollmentsCount = await prisma.enrollment.count({ where: { status: "PENDING" } });

    return NextResponse.json({
      success: true,
      students: formattedStudents,
      meta: {
        totalStudents,
        verifiedEnrollmentsCount,
        pendingEnrollmentsCount,
      },
    });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST /api/admin/students - Create a Student (Standalone or with Course Enrollment)
export async function POST(req: Request) {
  try {
  const admin = await requireAdmin();
  if (!admin.ok) return admin.response;

    const body = await req.json();
    const {
      createOnly = false,
      studentType, // "new" | "existing"
      userId: providedUserId,
      name,
      phone,
      email,
      password,
      courseId,
      batchId,
      accessType = "FULL_ACCESS", // "FULL_ACCESS" | "PENDING" | "SCHOLARSHIP"
      paymentMethod = "bKash",
      paymentAmount,
      note,
      sendEmail = true,
    } = body;

    const cleanName = typeof name === "string" ? name.trim() : "";
    const cleanPhone = typeof phone === "string" ? phone.trim() : "";
    const cleanEmail = typeof email === "string" ? email.trim() : "";
    const cleanPassword = typeof password === "string" ? password.trim() : "";

    // Standalone student creation without course enrollment or payment details
    if (createOnly || !courseId) {
      if (!cleanName || (!cleanPhone && !cleanEmail)) {
        return NextResponse.json(
          { success: false, error: "Student name and phone or email are required" },
          { status: 400 }
        );
      }

      const existingUser = await prisma.user.findFirst({
        where: {
          OR: [
            ...(cleanPhone ? [{ phone: cleanPhone }] : []),
            ...(cleanEmail ? [{ email: cleanEmail }] : []),
          ],
        },
      });

      if (existingUser) {
        return NextResponse.json(
          { success: false, error: "এই ফোন নম্বর বা ইমেইল দিয়ে ইতিমধ্যে শিক্ষার্থী নিবন্ধিত রয়েছে।" },
          { status: 409 }
        );
      }

      const tempPassword = cleanPassword ? "" : "HKA" + Math.floor(100000 + Math.random() * 900000);
      const passwordHash = await bcrypt.hash(cleanPassword || tempPassword, 10);

      const newUser = await prisma.user.create({
        data: {
          name: cleanName,
          phone: cleanPhone || null,
          email: cleanEmail || null,
          passwordHash,
          role: "STUDENT",
          emailVerifiedAt: cleanEmail ? new Date() : null,
        },
        select: {
          id: true,
          name: true,
          phone: true,
          email: true,
          createdAt: true,
        },
      });

      if (sendEmail && newUser.email) {
        sendStudentOnboardingEmail({
          to: newUser.email,
          name: newUser.name,
        }).catch((err) => console.error("Admin student creation email error:", err));
      }

      return NextResponse.json({
        success: true,
        message: `শিক্ষার্থী ${newUser.name}-এর অ্যাকাউন্ট তৈরি হয়েছে!`,
        student: newUser,
        tempPassword: tempPassword || null,
      });
    }

    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: { batches: true },
    });
    if (!course) {
      return NextResponse.json({ success: false, error: "Course not found" }, { status: 404 });
    }

    let finalUserId = providedUserId;
    let studentTempPassword = "";

    if (studentType === "new" || !finalUserId) {
      if (!cleanName || (!cleanPhone && !cleanEmail)) {
        return NextResponse.json(
          { success: false, error: "Student name and phone or email are required" },
          { status: 400 }
        );
      }

      // Check if user already exists
      const existingUser = await prisma.user.findFirst({
        where: {
          OR: [
            ...(cleanPhone ? [{ phone: cleanPhone }] : []),
            ...(cleanEmail ? [{ email: cleanEmail }] : []),
          ],
        },
      });

      if (existingUser) {
        finalUserId = existingUser.id;
      } else {
        studentTempPassword = "HKA" + Math.floor(100000 + Math.random() * 900000);
        const passwordHash = await bcrypt.hash(studentTempPassword, 10);

        const newUser = await prisma.user.create({
          data: {
            name: cleanName,
            phone: cleanPhone || null,
            email: cleanEmail || null,
            passwordHash,
            role: "STUDENT",
            emailVerifiedAt: cleanEmail ? new Date() : null,
          },
        });
        finalUserId = newUser.id;
      }
    }

    const isFullAccess = accessType === "FULL_ACCESS" || accessType === "SCHOLARSHIP";
    const enrollmentStatus = isFullAccess ? "VERIFIED" : "PENDING";
    const finalBatchId = batchId || course.batches[0]?.id || null;

    // Upsert Enrollment
    const enrollment = await prisma.enrollment.upsert({
      where: {
        userId_courseId: {
          userId: finalUserId,
          courseId,
        },
      },
      update: {
        batchId: finalBatchId,
        status: enrollmentStatus,
      },
      create: {
        userId: finalUserId,
        courseId,
        batchId: finalBatchId,
        status: enrollmentStatus,
      },
      include: {
        user: true,
        course: true,
        batch: true,
      },
    });

    // Record Payment
    const calculatedAmount =
      accessType === "SCHOLARSHIP"
        ? 0
        : paymentAmount !== undefined
        ? Number(paymentAmount)
        : Number(course.discountFee || course.fee);

    const payment = await prisma.payment.create({
      data: {
        enrollmentId: enrollment.id,
        amount: calculatedAmount,
        method: accessType === "SCHOLARSHIP" ? "SCHOLARSHIP" : paymentMethod || "bKash",
        note:
          note ||
          (isFullAccess
            ? `Admin granted full access (${accessType})`
            : "Admin pending enrollment"),
        status: isFullAccess ? "VERIFIED" : "PENDING",
        verifiedAt: isFullAccess ? new Date() : null,
      },
    });

    // If verified full access:
    if (isFullAccess) {
      // Auto-decrement early bird seat count
      if (course.autoDecrementSeats && course.earlyBirdSeatsLeft && course.earlyBirdSeatsLeft > 0) {
        await prisma.course.update({
          where: { id: course.id },
          data: { earlyBirdSeatsLeft: course.earlyBirdSeatsLeft - 1 },
        });
      }

      // Update lead status to ENROLLED if lead exists
      if (enrollment.user.phone || enrollment.user.email) {
        await prisma.lead.updateMany({
          where: {
            OR: [
              ...(enrollment.user.phone ? [{ phone: enrollment.user.phone }] : []),
              ...(enrollment.user.email ? [{ email: enrollment.user.email }] : []),
            ],
          },
          data: { status: "ENROLLED" },
        });
      }

      // Send Welcome Email if requested and email exists
      if (sendEmail && enrollment.user.email) {
        sendWelcomeEmail({
          to: enrollment.user.email,
          name: enrollment.user.name,
          courseTitle: course.titleBn,
          batchName: enrollment.batch?.name || undefined,
          meetLink: enrollment.batch?.meetLink || undefined,
          tempPassword: studentTempPassword || undefined,
        }).catch((err) => console.error("Admin enrollment welcome email error:", err));
      }
    }

    return NextResponse.json({
      success: true,
      message: isFullAccess
        ? `শিক্ষার্থী ${enrollment.user.name}-কে ${course.titleBn} কোর্সে পূর্ণ অ্যাক্সেস দেওয়া হয়েছে!`
        : `শিক্ষার্থী ${enrollment.user.name}-এর ভর্তি রেকর্ড সংরক্ষিত হয়েছে (ভেরিফিকেশন বাকি)।`,
      enrollment,
      payment,
      tempPassword: studentTempPassword || null,
    });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
