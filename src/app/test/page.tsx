import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { TestLauncherClient } from "./test-launcher-client";

export default async function CbtTestPage({
  searchParams,
}: {
  searchParams: Promise<{ test?: string; id?: string }>;
}) {
  const params = await searchParams;
  const testId = params.test || params.id;

  if (!testId) {
    notFound();
  }

  const [testRow] = await prisma.$queryRaw<
    Array<{ id: string; courseId: string | null; isFree: boolean; status: string }>
  >`
    SELECT id, "courseId", "isFree", status
    FROM "Test"
    WHERE id = ${testId}
    LIMIT 1
  `;
  const test = testRow ?? null;

  if (!test || test.status !== "PUBLISHED") {
    notFound();
  }

  const session = await auth();
  const userId = session?.user?.id;

  let isEnrolled = false;
  let isAdmin = false;

  if (userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, name: true, email: true, phone: true },
    });

    if (user?.role === "ADMIN") {
      isAdmin = true;
      isEnrolled = true;
    } else if (test.courseId) {
      const enrollment = await prisma.enrollment.findUnique({
        where: {
          userId_courseId: {
            userId,
            courseId: test.courseId,
          },
        },
      });
      if (enrollment && enrollment.status === "VERIFIED") {
        isEnrolled = true;
      }
    }
  }

  return (
    <TestLauncherClient
      testId={test.id}
      isLoggedIn={Boolean(userId)}
      user={
        session?.user
          ? {
              name: session.user.name,
              email: session.user.email,
              phone: (session.user as any)?.phone || null,
            }
          : null
      }
      isEnrolled={isEnrolled}
      isAdmin={isAdmin}
    />
  );
}
