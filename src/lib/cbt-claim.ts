import { prisma } from "@/lib/prisma";
import { attemptIdentityWhere, normalizeEmail, normalizePhone } from "@/lib/cbt-identity";

export async function claimGuestAttemptsForUser(user: { id: string; phone?: string | null; email?: string | null }, source: string) {
  const phone = normalizePhone(user.phone);
  const email = normalizeEmail(user.email);
  const ors = attemptIdentityWhere(phone, email);
  if (ors.length === 0) return { count: 0 };
  const result = await prisma.attempt.updateMany({
    where: { OR: ors },
    data: { userId: user.id, claimedAt: new Date(), claimSource: source, ...(phone ? { candidatePhone: phone } : {}), ...(email ? { candidateEmail: email } : {}) },
  });
  return result;
}
