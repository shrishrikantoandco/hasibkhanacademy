import { prisma } from "@/lib/prisma";
import { attemptIdentityWhere, normalizeEmail, normalizePhone } from "@/lib/cbt-identity";

export async function claimEmailInvitesForUser(user: { id: string; email?: string | null }) {
  const email = normalizeEmail(user.email);
  if (!email) return { count: 0 };

  const invites = await prisma.testEmailInvite.findMany({
    where: { email, claimedUserId: null },
    select: { id: true, testId: true, status: true, note: true, grantedById: true },
  });
  if (invites.length === 0) return { count: 0 };

  const now = new Date();
  let claimed = 0;

  for (const invite of invites) {
    const existingGrant = await prisma.testAccess.findUnique({
      where: { testId_userId: { testId: invite.testId, userId: user.id } },
      select: { status: true },
    });
    if (!existingGrant) {
      await prisma.testAccess.create({
        data: {
          testId: invite.testId,
          userId: user.id,
          status: invite.status,
          note: invite.note,
          grantedById: invite.grantedById,
        },
      });
    }
    await prisma.testEmailInvite.update({
      where: { id: invite.id },
      data: { claimedUserId: user.id, claimedAt: now },
    });
    claimed++;
  }

  return { count: claimed };
}

export async function claimGuestAttemptsForUser(
  user: { id: string; phone?: string | null; email?: string | null },
  source: string
) {
  const phone = normalizePhone(user.phone);
  const email = normalizeEmail(user.email);
  const ors = attemptIdentityWhere(phone, email);

  const [attemptResult] = await Promise.all([
    ors.length === 0
      ? Promise.resolve({ count: 0 })
      : prisma.attempt.updateMany({
          where: { OR: ors },
          data: {
            userId: user.id,
            claimedAt: new Date(),
            claimSource: source,
            ...(phone ? { candidatePhone: phone } : {}),
            ...(email ? { candidateEmail: email } : {}),
          },
        }),
    email ? claimEmailInvitesForUser({ id: user.id, email }).catch(() => ({ count: 0 })) : Promise.resolve({ count: 0 }),
  ]);

  return attemptResult;
}
