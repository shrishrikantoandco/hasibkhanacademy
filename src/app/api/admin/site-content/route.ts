import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin.ok) return admin.response;

    const { key, valueBn, valueEn } = await req.json();

    const content = await prisma.siteContent.upsert({
      where: { key },
      update: {
        valueBn,
        valueEn,
      },
      create: {
        key,
        valueBn,
        valueEn,
      },
    });

    return NextResponse.json({ success: true, content });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
