import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({ status: z.enum(["PENDING", "VERIFIED", "REJECTED"]) });

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const userRole = (session?.user as unknown as { role?: string })?.role;
  if (userRole !== "ADMIN") return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 403 });
  const { id } = await params;
  const body = await req.json();
  const { status } = schema.parse(body);
  const enrollment = await prisma.enrollment.update({ where: { id }, data: { status } });
  return NextResponse.json({ success: true, enrollment });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const userRole = (session?.user as unknown as { role?: string })?.role;
  if (userRole !== "ADMIN") return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 403 });
  const { id } = await params;
  await prisma.enrollment.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
