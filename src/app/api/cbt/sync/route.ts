import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { attemptId, answers = {}, flaggedIds = [], timeSpentSec } = body;
    if (!attemptId) return NextResponse.json({ success: false, error: "Attempt ID required" }, { status: 400 });

    const attempt = await prisma.attempt.findUnique({ where: { id: attemptId }, select: { id: true, status: true, expiresAt: true } });
    if (!attempt) return NextResponse.json({ success: false, error: "Attempt not found" }, { status: 404 });
    if (attempt.status === "SUBMITTED") return NextResponse.json({ success: true, submitted: true });
    if (new Date() > attempt.expiresAt) return NextResponse.json({ success: false, expired: true, error: "Attempt expired" }, { status: 409 });

    const flagged = new Set(Array.isArray(flaggedIds) ? flaggedIds : []);
    const answerEntries = Object.entries(answers || {}).filter(([k, v]) => typeof k === "string" && typeof v === "string");
    const questionIds = Array.from(new Set([...answerEntries.map(([k]) => k), ...Array.from(flagged)]));

    if (questionIds.length) {
      const items = await prisma.attemptItem.findMany({ where: { attemptId, questionId: { in: questionIds } }, select: { id: true, questionId: true } });
      const byQ = new Map(items.map((i) => [i.questionId, i.id]));
      const updates = questionIds.map((qid) => {
        const id = byQ.get(qid);
        if (!id) return null;
        const selected = (answers as any)[qid];
        return prisma.attemptItem.update({
          where: { id },
          data: {
            ...(typeof selected === "string" ? { response: { selectedOptionId: selected } } : {}),
            flagged: flagged.has(qid),
          },
        });
      }).filter(Boolean) as any[];
      if (updates.length) await prisma.$transaction(updates);
    }

    await prisma.attempt.update({ where: { id: attemptId }, data: { timeSpentSec: Math.max(0, Number(timeSpentSec || 0)) } });
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
