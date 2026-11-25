import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  const userId = (session?.user as unknown as { id?: string })?.id;
  if (!userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  const enrollments = await prisma.enrollment.findMany({
    where: { userId },
    include: { course: true, batch: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ success: true, enrollments });
}
