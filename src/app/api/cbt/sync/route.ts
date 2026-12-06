import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authorizeAttemptAccess } from "@/lib/cbt-auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { attemptId, answers = {}, flaggedIds = [], timeSpentSec, audit, itemStats = {} } = body;
    if (!attemptId) return NextResponse.json({ success: false, error: "Attempt ID required" }, { status: 400 });

    const attempt = await prisma.attempt.findUnique({
      where: { id: attemptId },
      select: { id: true, userId: true, status: true, expiresAt: true, audit: true },
    });
    if (!attempt) return NextResponse.json({ success: false, error: "Attempt not found" }, { status: 404 });

    const authorized = await authorizeAttemptAccess(req, attempt);
    if (!authorized) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }
    if (attempt.status === "SUBMITTED") return NextResponse.json({ success: true, submitted: true });
    if (new Date() > attempt.expiresAt) return NextResponse.json({ success: false, expired: true, error: "Attempt expired" }, { status: 409 });

    const flagged = new Set(Array.isArray(flaggedIds) ? flaggedIds.filter((id: unknown): id is string => typeof id === "string") : []);
    const flaggedList = Array.from(flagged);
    const answerEntries = Object.entries(answers || {}).filter(([k, v]) => typeof k === "string" && typeof v === "string");
    const statKeys = Object.keys(itemStats || {}).filter((k) => typeof k === "string");
    const questionIds = Array.from(new Set([...answerEntries.map(([k]) => k), ...flaggedList, ...statKeys]));

    // Clear stale flags on items that were unflagged and aren't otherwise touched in this sync.
    await prisma.attemptItem.updateMany({
      where: {
        attemptId,
        flagged: true,
        ...(flaggedList.length ? { questionId: { notIn: flaggedList } } : {}),
      },
      data: { flagged: false },
    });

    if (questionIds.length) {
      const items = await prisma.attemptItem.findMany({ where: { attemptId, questionId: { in: questionIds } }, select: { id: true, questionId: true, response: true, answerChanges: true, firstAnsweredMs: true } });
      const byQ = new Map(items.map((i) => [i.questionId, i]));
      const updates = questionIds.map((qid) => {
        const item = byQ.get(qid);
        if (!item) return null;
        const selected = (answers as any)[qid];
        const prevSelected = (item.response as any)?.selectedOptionId;
        const stats = (itemStats as any)[qid] || {};
        const changed = typeof selected === "string" && prevSelected && prevSelected !== selected;
        return prisma.attemptItem.update({
          where: { id: item.id },
          data: {
            ...(typeof selected === "string" ? { response: { selectedOptionId: selected } } : {}),
            flagged: flagged.has(qid),
            ...(Number.isFinite(stats.timeSpentMs) ? { timeSpentMs: Math.max(0, Number(stats.timeSpentMs)) } : {}),
            ...(Number.isFinite(stats.firstAnsweredMs) && !item.firstAnsweredMs ? { firstAnsweredMs: Math.max(0, Number(stats.firstAnsweredMs)) } : {}),
            ...(changed ? { answerChanges: { increment: 1 } } : {}),
          },
        });
      }).filter(Boolean) as any[];
      if (updates.length) await prisma.$transaction(updates);
    }

    const mergedAudit = audit && typeof audit === "object" ? { ...((attempt.audit as any) || {}), ...audit } : attempt.audit || undefined;
    await prisma.attempt.update({ where: { id: attemptId }, data: { timeSpentSec: Math.max(0, Number(timeSpentSec || 0)), ...(mergedAudit ? { audit: mergedAudit } : {}) } });
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
