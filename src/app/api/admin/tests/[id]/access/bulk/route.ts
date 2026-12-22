import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { prisma } from "@/lib/prisma";
import { normalizeEmail } from "@/lib/cbt-identity";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type AccessStatus = "ACTIVE" | "HELD";

function isAccessStatus(value: unknown): value is AccessStatus {
  return value === "ACTIVE" || value === "HELD";
}

function parseEmailInputs(raw: unknown): { valid: string[]; invalid: string[]; duplicates: number } {
  const parts: string[] = [];

  if (Array.isArray(raw)) {
    for (const item of raw) {
      parts.push(...String(item || "").split(/[\s,;]+/));
    }
  } else {
    parts.push(...String(raw || "").split(/[\s,;]+/));
  }

  const seen = new Set<string>();
  const valid: string[] = [];
  const invalid: string[] = [];
  let duplicates = 0;

  for (const part of parts) {
    const trimmed = part.trim().replace(/^["'<]+|["'>]+$/g, "");
    if (!trimmed) continue;
    const normalized = normalizeEmail(trimmed);
    if (!normalized || !EMAIL_REGEX.test(normalized)) {
      invalid.push(trimmed);
      continue;
    }
    if (seen.has(normalized)) {
      duplicates++;
      continue;
    }
    seen.add(normalized);
    valid.push(normalized);
  }

  return { valid, invalid, duplicates };
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    if (!admin.ok) return admin.response;

    const { id: testId } = await params;
    const body = await req.json();
    const status: AccessStatus = isAccessStatus(body.status) ? body.status : "ACTIVE";
    const note = body.note ? String(body.note).trim() || null : null;

    const test = await prisma.test.findUnique({ where: { id: testId }, select: { id: true } });
    if (!test) return NextResponse.json({ success: false, error: "Test not found" }, { status: 404 });

    const { valid, invalid, duplicates } = parseEmailInputs(body.emails);
    if (valid.length === 0) {
      return NextResponse.json(
        { success: false, error: "No valid email addresses found.", invalid, duplicates },
        { status: 400 }
      );
    }

    const grantedById = admin.session.user?.id ?? null;

    const [existingInvites, existingUsers] = await Promise.all([
      prisma.testEmailInvite.findMany({
        where: { testId, email: { in: valid } },
        select: { email: true },
      }),
      prisma.user.findMany({
        where: { email: { in: valid } },
        select: { id: true, email: true },
      }),
    ]);

    const existingInviteSet = new Set(existingInvites.map((i) => i.email));
    const userByEmail = new Map<string, string>();
    for (const u of existingUsers) {
      const e = normalizeEmail(u.email);
      if (e) userByEmail.set(e, u.id);
    }

    const now = new Date();
    let added = 0;
    let updated = 0;
    let existingUsersGranted = 0;

    await prisma.$transaction(async (tx) => {
      for (const email of valid) {
        const matchedUserId = userByEmail.get(email) ?? null;

        await tx.testEmailInvite.upsert({
          where: { testId_email: { testId, email } },
          update: {
            status,
            ...(note !== null ? { note } : {}),
            grantedById,
            ...(matchedUserId ? { claimedUserId: matchedUserId, claimedAt: now } : {}),
          },
          create: {
            testId,
            email,
            status,
            note,
            grantedById,
            claimedUserId: matchedUserId,
            claimedAt: matchedUserId ? now : null,
          },
        });

        if (existingInviteSet.has(email)) updated++;
        else added++;

        if (matchedUserId) {
          await tx.testAccess.upsert({
            where: { testId_userId: { testId, userId: matchedUserId } },
            update: {
              status,
              ...(note !== null ? { note } : {}),
              grantedById,
            },
            create: {
              testId,
              userId: matchedUserId,
              status,
              note,
              grantedById,
            },
          });
          existingUsersGranted++;
        }
      }
    });

    return NextResponse.json({
      success: true,
      message: `${valid.length}টি ইমেইলে অ্যাক্সেস আপডেট করা হয়েছে।`,
      added,
      updated,
      existingUsersGranted,
      invalid,
      duplicates,
      total: valid.length,
    });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    if (!admin.ok) return admin.response;

    const { id: testId } = await params;
    const body = await req.json();
    const email = normalizeEmail(body.email);
    const status: AccessStatus = isAccessStatus(body.status) ? body.status : "ACTIVE";
    if (!email) return NextResponse.json({ success: false, error: "Valid email is required" }, { status: 400 });

    const invite = await prisma.testEmailInvite.update({
      where: { testId_email: { testId, email } },
      data: { status, grantedById: admin.session.user?.id ?? null },
    });

    if (invite.claimedUserId) {
      await prisma.testAccess.upsert({
        where: { testId_userId: { testId, userId: invite.claimedUserId } },
        update: { status, grantedById: admin.session.user?.id ?? null },
        create: {
          testId,
          userId: invite.claimedUserId,
          status,
          note: invite.note,
          grantedById: admin.session.user?.id ?? null,
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: status === "HELD" ? "ইমেইল অ্যাক্সেস হোল্ড করা হয়েছে।" : "ইমেইল অ্যাক্সেস ফিরিয়ে দেওয়া হয়েছে।",
      invite,
    });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    if (!admin.ok) return admin.response;

    const { id: testId } = await params;
    const url = new URL(req.url);
    const inviteId = url.searchParams.get("inviteId") || "";
    const email = normalizeEmail(url.searchParams.get("email"));

    if (!inviteId && !email) {
      return NextResponse.json({ success: false, error: "inviteId or email is required" }, { status: 400 });
    }

    await prisma.testEmailInvite.deleteMany({
      where: {
        testId,
        ...(inviteId ? { id: inviteId } : { email: email! }),
      },
    });

    return NextResponse.json({ success: true, message: "ইমেইল ইনভাইটটি মুছে ফেলা হয়েছে।" });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
