import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const session = await auth();
    const userRole = (session?.user as unknown as { role?: string })?.role;
    if (userRole !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 403 });
    }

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
