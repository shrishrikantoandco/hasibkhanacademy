import { prisma } from "@/lib/prisma";

export type TestAccessSource = "ADMIN" | "FREE" | "GRANT" | "ENROLLMENT" | "HELD" | "NONE";

export interface TestAccessResult {
  allowed: boolean;
  source: TestAccessSource;
}

/**
 * Single source of truth for who may take a test:
 * - admins and free tests always pass;
 * - an explicit TestAccess grant can allow a student;
 * - an explicit HELD grant blocks the test even for course-enrolled students;
 * - otherwise a VERIFIED enrollment in the test's course is required.
 */
export async function resolveTestAccess({
  testId,
  userId,
}: {
  testId: string;
  userId?: string | null;
}): Promise<TestAccessResult> {
  const test = await prisma.test.findUnique({
    where: { id: testId },
    select: { isFree: true, courseId: true },
  });
  if (!test) return { allowed: false, source: "NONE" };
  if (test.isFree) return { allowed: true, source: "FREE" };
  if (!userId) return { allowed: false, source: "NONE" };

  const [user, grant] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { role: true } }),
    prisma.testAccess.findUnique({
      where: { testId_userId: { testId, userId } },
      select: { status: true },
    }),
  ]);

  if (user?.role === "ADMIN") return { allowed: true, source: "ADMIN" };
  if (grant?.status === "HELD") return { allowed: false, source: "HELD" };
  if (grant?.status === "ACTIVE") return { allowed: true, source: "GRANT" };

  if (test.courseId) {
    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId: test.courseId } },
      select: { status: true },
    });
    if (enrollment?.status === "VERIFIED") return { allowed: true, source: "ENROLLMENT" };
  }

  return { allowed: false, source: "NONE" };
}
