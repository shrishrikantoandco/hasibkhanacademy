import crypto from "crypto";
import { auth } from "@/lib/auth";

export const CBT_GUEST_COOKIE = "hka_cbt_guest";

const EPHEMERAL_FALLBACK = crypto.randomBytes(32).toString("hex");

function getSigningSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    EPHEMERAL_FALLBACK
  );
}

export function signGuestAttemptId(attemptId: string): string {
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(attemptId)
    .digest("hex");
  return `${attemptId}.${sig}`;
}

function parseCookieHeader(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

export function verifyGuestAttemptCookie(req: Request, attemptId: string): boolean {
  const raw = parseCookieHeader(req.headers.get("cookie"), CBT_GUEST_COOKIE);
  if (!raw) return false;
  const dotIdx = raw.lastIndexOf(".");
  if (dotIdx <= 0) return false;

  const cookieAttemptId = raw.slice(0, dotIdx);
  const providedSig = raw.slice(dotIdx + 1);
  if (cookieAttemptId !== attemptId) return false;

  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(attemptId)
    .digest("hex");

  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function authorizeAttemptAccess(
  req: Request,
  attempt: { id: string; userId: string | null }
): Promise<boolean> {
  if (attempt.userId) {
    const session = await auth();
    return Boolean(session?.user?.id && session.user.id === attempt.userId);
  }
  return verifyGuestAttemptCookie(req, attempt.id);
}

export function sanitizeSnapshotOptions(content: unknown): unknown {
  if (!Array.isArray(content)) return content;
  return content.map((opt) => {
    if (!opt || typeof opt !== "object") return opt;
    const copy = { ...(opt as Record<string, unknown>) };
    delete copy.isCorrect;
    return copy;
  });
}
