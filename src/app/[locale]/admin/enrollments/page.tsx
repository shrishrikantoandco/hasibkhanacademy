import { prisma } from "@/lib/prisma";
import { EnrollmentsClient } from "./enrollments-client";

export default async function AdminEnrollmentsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  const enrollments = await prisma.enrollment.findMany({
    include: {
      user: true,
      course: true,
      batch: true,
      payments: {
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const courses = await prisma.course.findMany({
    where: { isPublished: true },
    include: {
      batches: {
        where: { isActive: true },
      },
    },
  });

  const users = await prisma.user.findMany({
    select: { id: true, name: true, phone: true, email: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <EnrollmentsClient
      locale={locale}
      enrollments={enrollments.map((e) => ({
        id: e.id,
        userName: e.user.name,
        userPhone: e.user.phone,
        userEmail: e.user.email,
        courseTitle: e.course.titleBn,
        courseFee: Number(e.course.fee),
        batchName: e.batch?.name || null,
        status: e.status,
        createdAt: e.createdAt.toISOString(),
        payment: e.payments[0]
          ? {
              id: e.payments[0].id,
              amount: Number(e.payments[0].amount),
              method: e.payments[0].method,
              note: e.payments[0].note,
              status: e.payments[0].status,
              verifiedAt: e.payments[0].verifiedAt?.toISOString() || null,
            }
          : null,
      }))}
      courses={courses.map((c) => ({
        id: c.id,
        titleBn: c.titleBn,
        fee: Number(c.fee),
        discountFee: c.discountFee ? Number(c.discountFee) : null,
        batches: c.batches.map((b) => ({ id: b.id, name: b.name })),
      }))}
      users={users}
    />
  );
}
