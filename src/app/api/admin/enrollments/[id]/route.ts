import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({ status: z.enum(["PENDING", "VERIFIED", "REJECTED"]) });

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin.ok) return admin.response;
  const { id } = await params;
  const body = await req.json();
  const { status } = schema.parse(body);
  const enrollment = await prisma.enrollment.update({ where: { id }, data: { status } });
  return NextResponse.json({ success: true, enrollment });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin.ok) return admin.response;const { id } = await params;
  await prisma.enrollment.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
