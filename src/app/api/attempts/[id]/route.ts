import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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
  return NextResponse.json({ success: true, attempt, serverNow: new Date().toISOString() });
}
EOF