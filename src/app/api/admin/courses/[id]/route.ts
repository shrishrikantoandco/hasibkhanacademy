import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    const userRole = (session?.user as unknown as { role?: string })?.role;
    if (userRole !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 403 });
    }

    const { id } = await params;
    const body = await req.json();

    const course = await prisma.course.update({
      where: { id },
      data: {
        ...(body.earlyBirdSeatsLeft !== undefined ? { earlyBirdSeatsLeft: Number(body.earlyBirdSeatsLeft) } : {}),
        ...(body.autoDecrementSeats !== undefined ? { autoDecrementSeats: Boolean(body.autoDecrementSeats) } : {}),
        ...(body.fee !== undefined ? { fee: Number(body.fee) } : {}),
        ...(body.discountFee !== undefined ? { discountFee: body.discountFee ? Number(body.discountFee) : null } : {}),
        ...(body.titleBn ? { titleBn: body.titleBn } : {}),
        ...(body.titleEn ? { titleEn: body.titleEn } : {}),
        ...(body.scheduleTextBn ? { scheduleTextBn: body.scheduleTextBn } : {}),
        ...(body.scheduleTextEn ? { scheduleTextEn: body.scheduleTextEn } : {}),
        ...(body.startInfoBn !== undefined ? { startInfoBn: body.startInfoBn } : {}),
        ...(body.demoVideoUrl !== undefined ? { demoVideoUrl: body.demoVideoUrl } : {}),
        ...(body.whatsappGroupUrl !== undefined ? { whatsappGroupUrl: body.whatsappGroupUrl } : {}),
        ...(body.isPublished !== undefined ? { isPublished: Boolean(body.isPublished) } : {}),
      },
    });

    return NextResponse.json({ success: true, course });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
