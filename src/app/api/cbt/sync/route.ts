import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { attemptId, answers, flaggedIds, timeSpentSec } = body;

    if (!attemptId) {
      return NextResponse.json({ success: false, error: "Attempt ID required" }, { status: 400 });
    }

    const attempt = await prisma.attempt.findUnique({
      where: { id: attemptId },
      include: { items: true },
    });

    if (!attempt || attempt.status === "SUBMITTED") {
      return NextResponse.json({ success: true, message: "Attempt already submitted or not found" });
    }

    // Update time spent
    await prisma.attempt.update({
      where: { id: attemptId },
      data: {
        timeSpentSec: Number(timeSpentSec || 0),
      },
    });

    // Update individual items if answers provided
    if (answers && typeof answers === "object") {
      for (const item of attempt.items) {
        const chosen = answers[item.questionId];
        const isFlagged = Array.isArray(flaggedIds) && flaggedIds.includes(item.questionId);

        if (chosen !== undefined || isFlagged !== undefined) {
          await prisma.attemptItem.update({
            where: { id: item.id },
            data: {
              response: chosen ? { selectedOptionId: chosen } : item.response || undefined,
              flagged: isFlagged !== undefined ? isFlagged : item.flagged,
            },
          });
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
