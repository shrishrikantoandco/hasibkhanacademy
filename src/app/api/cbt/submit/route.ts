import { NextResponse } from "next/server";
import { submitAttempt } from "@/lib/cbt-attempt";
import { prisma } from "@/lib/prisma";
import { authorizeAttemptAccess } from "@/lib/cbt-auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { attemptId, answers = {}, flaggedIds = [], timeSpentSec, audit, itemStats } = body;
    if (!attemptId) return NextResponse.json({ success: false, error: "Attempt ID is required" }, { status: 400 });

    const attempt = await prisma.attempt.findUnique({
      where: { id: attemptId },
      select: { id: true, userId: true },
    });
    if (!attempt) return NextResponse.json({ success: false, error: "Attempt not found" }, { status: 404 });

    const authorized = await authorizeAttemptAccess(req, attempt);
    if (!authorized) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const out = await submitAttempt({ attemptId, answers, flaggedIds, timeSpentSec, audit, itemStats });
    if (!out.ok) return NextResponse.json({ success: false, error: out.error }, { status: out.status });
    return NextResponse.json({ success: true, ...out.result, alreadySubmitted: out.alreadySubmitted, expired: out.expired });
  } catch (err: unknown) {
    const error = err as Error;
    console.error("[CBT Submit Error]:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
