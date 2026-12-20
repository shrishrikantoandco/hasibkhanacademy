import { prisma } from "@/lib/prisma";

export type TestAccessSource = "ADMIN" | "FREE" | "GRANT" | "ENROLLMENT" | "HELD" | "NONE";

export interface TestAccessResult {
  allowed: boolean;
  source: TestAccessSource;
}

/**
 * Pure access evaluation shared by single-test and batch-list views:
 * - free tests and admins always pass;
 * - an explicit HELD grant blocks the test even for course-enrolled students;
 * - an explicit ACTIVE grant allows a student without enrollment;
 * - otherwise a VERIFIED enrollment in the test's course is required.
 */
export function evaluateTestAccess({
  isFree,
  isAdmin,
  grantStatus,
  hasVerifiedEnrollment,
}: {
  isFree: boolean;
  isAdmin: boolean;
  grantStatus?: "ACTIVE" | "HELD" | null;
  hasVerifiedEnrollment: boolean;
}): TestAccessResult {
  if (isFree) return { allowed: true, source: "FREE" };
  if (isAdmin) return { allowed: true, source: "ADMIN" };
  if (grantStatus === "HELD") return { allowed: false, source: "HELD" };
  if (grantStatus === "ACTIVE") return { allowed: true, source: "GRANT" };
  if (hasVerifiedEnrollment) return { allowed: true, source: "ENROLLMENT" };
  return { allowed: false, source: "NONE" };
}

/**
 * Single source of truth for who may take a test.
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

  const [user, grant, enrollment] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { role: true } }),
    prisma.testAccess.findUnique({
      where: { testId_userId: { testId, userId } },
      select: { status: true },
    }),
    test.courseId
      ? prisma.enrollment.findUnique({
          where: { userId_courseId: { userId, courseId: test.courseId } },
          select: { status: true },
        })
      : Promise.resolve(null),
  ]);

  return evaluateTestAccess({
    isFree: test.isFree,
    isAdmin: user?.role === "ADMIN",
    grantStatus: grant?.status ?? null,
    hasVerifiedEnrollment: enrollment?.status === "VERIFIED",
  });
}
