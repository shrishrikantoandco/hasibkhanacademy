import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function stripAnswerKeyFromSnapshot(snapshot: unknown): unknown {
  if (!snapshot || typeof snapshot !== "object") return snapshot;
  const obj = { ...(snapshot as Record<string, unknown>) };
  delete obj.answerKey;
  delete obj.correctOptionId;
  delete obj.correctOptionIds;
  delete obj.explanation;
  if (Array.isArray(obj.options)) {
    obj.options = obj.options.map((opt) => {
      if (!opt || typeof opt !== "object") return opt;
      const rest = { ...(opt as Record<string, unknown>) };
      delete rest.isCorrect;
      return rest;
    });
  }
  return obj;
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const attempt = await prisma.attempt.findUnique({
    where: { id },
    include: { test: true, items: true },
  });
  if (!attempt || attempt.userId !== session.user.id) {
    return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
  }

  const hideAnswers =
    attempt.status === "IN_PROGRESS" ||
    attempt.test.reviewPolicy === "NEVER";

  const sanitizedAttempt = hideAnswers
    ? {
        ...attempt,
        items: attempt.items.map((item) => ({
          ...item,
          isCorrect: attempt.status === "IN_PROGRESS" ? null : item.isCorrect,
          snapshot: stripAnswerKeyFromSnapshot(item.snapshot),
        })),
      }
    : attempt;

  return NextResponse.json({
    success: true,
    attempt: sanitizedAttempt,
    serverNow: new Date().toISOString(),
  });
}