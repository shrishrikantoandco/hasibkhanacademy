import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { id: attemptId } = await params;
    const body = await req.json();
    const { itemId, selectedOptionId, selectedOptionIds, flagged, timeSpentMs } = body;

    const attempt = await prisma.attempt.findUnique({
      where: { id: attemptId },
    });

    if (!attempt || attempt.userId !== session.user.id) {
      return NextResponse.json({ success: false, error: "Attempt not found" }, { status: 404 });
    }

    if (attempt.status !== "IN_PROGRESS") {
      return NextResponse.json({ success: false, error: "Attempt already submitted" }, { status: 400 });
    }

    // 60-second grace period for clock skew / network latency
    const graceTime = new Date(attempt.expiresAt.getTime() + 60000);
    if (new Date() > graceTime) {
      // Auto mark expired
      await prisma.attempt.update({
        where: { id: attemptId },
        data: { status: "EXPIRED" },
      });
      return NextResponse.json({ success: false, error: "Test time has expired" }, { status: 400 });
    }

    // Verify item belongs to this attempt before updating
    const existingItem = await prisma.attemptItem.findFirst({
      where: { id: itemId, attemptId },
      select: { id: true },
    });
    if (!existingItem) {
      return NextResponse.json({ success: false, error: "Item not found for this attempt" }, { status: 404 });
    }

    // Update item
    const updateData: Prisma.AttemptItemUpdateInput = {};
    if (selectedOptionId !== undefined || selectedOptionIds !== undefined) {
      updateData.response = {
        selectedOptionId: selectedOptionId ?? null,
        selectedOptionIds: selectedOptionIds ?? null,
      } as Prisma.InputJsonValue;
    }
    if (flagged !== undefined) {
      updateData.flagged = Boolean(flagged);
    }
    if (timeSpentMs !== undefined) {
      updateData.timeSpentMs = Number(timeSpentMs);
    }

    const updatedItem = await prisma.attemptItem.update({
      where: { id: existingItem.id },
      data: updateData,
    });

    return NextResponse.json({ success: true, item: updatedItem });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
