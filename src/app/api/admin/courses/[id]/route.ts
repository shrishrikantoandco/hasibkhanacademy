import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    if (!admin.ok) return admin.response;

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
        ...(body.image !== undefined ? { image: body.image } : {}),
        ...(body.isPublished !== undefined ? { isPublished: Boolean(body.isPublished) } : {}),
      },
    });

    return NextResponse.json({ success: true, course });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
