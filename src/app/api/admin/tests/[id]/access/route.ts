import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { prisma } from "@/lib/prisma";

const USER_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  createdAt: true,
} as const;

type AccessStatus = "ACTIVE" | "HELD";

function isAccessStatus(value: unknown): value is AccessStatus {
  return value === "ACTIVE" || value === "HELD";
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    if (!admin.ok) return admin.response;

    const { id: testId } = await params;
    const q = (new URL(req.url).searchParams.get("q") || "").trim();

    const test = await prisma.test.findUnique({
      where: { id: testId },
      select: {
        id: true,
        titleBn: true,
        titleEn: true,
        isFree: true,
        courseId: true,
        course: { select: { id: true, titleBn: true, titleEn: true } },
        accessGrants: {
          include: { user: { select: USER_SELECT } },
          orderBy: { updatedAt: "desc" },
        },
        emailInvites: {
          orderBy: { updatedAt: "desc" },
        },
      },
    });
    if (!test) return NextResponse.json({ success: false, error: "Test not found" }, { status: 404 });

    const enrolled = test.courseId
      ? await prisma.enrollment.findMany({
          where: { courseId: test.courseId, status: "VERIFIED" },
          select: {
            id: true,
            user: { select: USER_SELECT },
            batch: { select: { name: true } },
            createdAt: true,
          },
          orderBy: { createdAt: "desc" },
        })
      : [];

    const searchUsers = q
      ? await prisma.user.findMany({
          where: {
            role: "STUDENT",
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
              { phone: { contains: q } },
            ],
          },
          select: USER_SELECT,
          take: 20,
          orderBy: { createdAt: "desc" },
        })
      : [];

    const userIds = [
      ...new Set([
        ...enrolled.map((e) => e.user.id),
        ...test.accessGrants.map((g) => g.userId),
        ...searchUsers.map((u) => u.id),
      ]),
    ];

    const inviteEmails = test.emailInvites.map((i) => i.email);

    const [attemptCounts, maxAttempts, inviteAttemptCounts, inviteMaxAttempts] = await Promise.all([
      userIds.length
        ? prisma.attempt.groupBy({
            by: ["userId"],
            where: { testId, userId: { in: userIds } },
            _count: { _all: true },
          })
        : Promise.resolve([]),
      userIds.length
        ? prisma.attempt.groupBy({
            by: ["userId"],
            where: { testId, userId: { in: userIds } },
            _max: { createdAt: true },
          })
        : Promise.resolve([]),
      inviteEmails.length
        ? prisma.attempt.groupBy({
            by: ["candidateEmail"],
            where: { testId, candidateEmail: { in: inviteEmails } },
            _count: { _all: true },
          })
        : Promise.resolve([]),
      inviteEmails.length
        ? prisma.attempt.groupBy({
            by: ["candidateEmail"],
            where: { testId, candidateEmail: { in: inviteEmails } },
            _max: { createdAt: true },
          })
        : Promise.resolve([]),
    ]);

    const countByUser = new Map(attemptCounts.map((a) => [a.userId, a._count._all]));
    const lastByUser = new Map(maxAttempts.map((a) => [a.userId, a._max.createdAt]));
    const countByEmail = new Map(inviteAttemptCounts.map((a) => [a.candidateEmail, a._count._all]));
    const lastByEmail = new Map(inviteMaxAttempts.map((a) => [a.candidateEmail, a._max.createdAt]));
    const grantByUser = new Map(test.accessGrants.map((g) => [g.userId, g]));
    const enrolledIds = new Set(enrolled.map((e) => e.user.id));

    const decorate = (user: { id: string; name: string; email: string | null; phone: string | null; createdAt: Date }) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      createdAt: user.createdAt.toISOString(),
      enrolled: enrolledIds.has(user.id),
      grantStatus: grantByUser.get(user.id)?.status ?? null,
      attemptCount: countByUser.get(user.id) ?? 0,
      lastAttemptAt: lastByUser.get(user.id)?.toISOString() ?? null,
    });

    return NextResponse.json({
      success: true,
      test: {
        id: test.id,
        titleBn: test.titleBn,
        titleEn: test.titleEn,
        isFree: test.isFree,
        course: test.course,
      },
      enrolled: enrolled.map((e) => ({ ...decorate(e.user), batchName: e.batch?.name || null, enrolledAt: e.createdAt.toISOString() })),
      grants: test.accessGrants.map((g) => ({
        accessId: g.id,
        status: g.status,
        note: g.note,
        grantedAt: g.createdAt.toISOString(),
        updatedAt: g.updatedAt.toISOString(),
        ...decorate(g.user),
      })),
      invites: test.emailInvites.map((inv) => ({
        id: inv.id,
        email: inv.email,
        name: inv.name,
        status: inv.status,
        note: inv.note,
        claimedUserId: inv.claimedUserId,
        claimedAt: inv.claimedAt?.toISOString() ?? null,
        attemptCount: countByEmail.get(inv.email) ?? 0,
        lastAttemptAt: lastByEmail.get(inv.email)?.toISOString() ?? null,
        createdAt: inv.createdAt.toISOString(),
        updatedAt: inv.updatedAt.toISOString(),
      })),
      searchResults: searchUsers.map(decorate),
    });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    if (!admin.ok) return admin.response;

    const { id: testId } = await params;
    const body = await req.json();
    const userId = String(body.userId || "");
    const status: AccessStatus = isAccessStatus(body.status) ? body.status : "ACTIVE";
    const note = body.note ? String(body.note) : null;
    if (!userId) return NextResponse.json({ success: false, error: "userId is required" }, { status: 400 });

    const [test, user] = await Promise.all([
      prisma.test.findUnique({ where: { id: testId }, select: { id: true } }),
      prisma.user.findUnique({ where: { id: userId }, select: { id: true } }),
    ]);
    if (!test) return NextResponse.json({ success: false, error: "Test not found" }, { status: 404 });
    if (!user) return NextResponse.json({ success: false, error: "Student not found" }, { status: 404 });

    const grant = await prisma.testAccess.upsert({
      where: { testId_userId: { testId, userId } },
      update: { status, note, grantedById: admin.session.user?.id },
      create: { testId, userId, status, note, grantedById: admin.session.user?.id },
      include: { user: { select: USER_SELECT } },
    });

    return NextResponse.json({
      success: true,
      message: status === "HELD" ? "এই শিক্ষার্থীর টেস্ট অ্যাক্সেস হোল্ড করা হয়েছে।" : "টেস্ট অ্যাক্সেস দেওয়া হয়েছে।",
      grant: {
        accessId: grant.id,
        status: grant.status,
        note: grant.note,
        updatedAt: grant.updatedAt.toISOString(),
        id: grant.user.id,
        name: grant.user.name,
        email: grant.user.email,
        phone: grant.user.phone,
      },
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
    const userId = new URL(req.url).searchParams.get("userId") || "";
    if (!userId) return NextResponse.json({ success: false, error: "userId is required" }, { status: 400 });

    await prisma.testAccess.deleteMany({ where: { testId, userId } });
    return NextResponse.json({ success: true, message: "সরাসরি অ্যাক্সেসটি মুছে ফেলা হয়েছে।" });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
