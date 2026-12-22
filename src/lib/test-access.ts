import { prisma } from "@/lib/prisma";
import { normalizeEmail } from "@/lib/cbt-identity";

export type TestAccessSource =
  | "ADMIN"
  | "FREE"
  | "GRANT"
  | "EMAIL_INVITE"
  | "ENROLLMENT"
  | "HELD"
  | "NONE";

export interface TestAccessResult {
  allowed: boolean;
  source: TestAccessSource;
}

/**
 * Pure access evaluation shared by single-test and batch-list views:
 * - free tests and admins always pass;
 * - an explicit HELD grant blocks the test even for course-enrolled students;
 * - an explicit ACTIVE grant allows a student without enrollment;
 * - a HELD email invite blocks the test unless overridden by an ACTIVE direct grant;
 * - an ACTIVE email invite allows access without course enrollment;
 * - otherwise a VERIFIED enrollment in the test's course is required.
 */
export function evaluateTestAccess({
  isFree,
  isAdmin,
  grantStatus,
  inviteStatus,
  hasVerifiedEnrollment,
}: {
  isFree: boolean;
  isAdmin: boolean;
  grantStatus?: "ACTIVE" | "HELD" | null;
  inviteStatus?: "ACTIVE" | "HELD" | null;
  hasVerifiedEnrollment: boolean;
}): TestAccessResult {
  if (isFree) return { allowed: true, source: "FREE" };
  if (isAdmin) return { allowed: true, source: "ADMIN" };
  if (grantStatus === "HELD") return { allowed: false, source: "HELD" };
  if (grantStatus === "ACTIVE") return { allowed: true, source: "GRANT" };
  if (inviteStatus === "HELD") return { allowed: false, source: "HELD" };
  if (inviteStatus === "ACTIVE") return { allowed: true, source: "EMAIL_INVITE" };
  if (hasVerifiedEnrollment) return { allowed: true, source: "ENROLLMENT" };
  return { allowed: false, source: "NONE" };
}

/**
 * Single source of truth for who may take a test.
 */
export async function resolveTestAccess({
  testId,
  userId,
  email,
}: {
  testId: string;
  userId?: string | null;
  email?: string | null;
}): Promise<TestAccessResult> {
  const test = await prisma.test.findUnique({
    where: { id: testId },
    select: { isFree: true, courseId: true },
  });
  if (!test) return { allowed: false, source: "NONE" };
  if (test.isFree) return { allowed: true, source: "FREE" };

  const providedEmail = normalizeEmail(email);

  if (!userId) {
    if (!providedEmail) return { allowed: false, source: "NONE" };
    const invite = await prisma.testEmailInvite.findUnique({
      where: { testId_email: { testId, email: providedEmail } },
      select: { status: true },
    });
    return evaluateTestAccess({
      isFree: test.isFree,
      isAdmin: false,
      grantStatus: null,
      inviteStatus: invite?.status ?? null,
      hasVerifiedEnrollment: false,
    });
  }

  const [user, grant, enrollment] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { role: true, email: true } }),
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

  const effectiveEmail = normalizeEmail(user?.email) || providedEmail;
  const invite = effectiveEmail
    ? await prisma.testEmailInvite.findUnique({
        where: { testId_email: { testId, email: effectiveEmail } },
        select: { status: true },
      })
    : null;

  return evaluateTestAccess({
    isFree: test.isFree,
    isAdmin: user?.role === "ADMIN",
    grantStatus: grant?.status ?? null,
    inviteStatus: invite?.status ?? null,
    hasVerifiedEnrollment: enrollment?.status === "VERIFIED",
  });
}
