import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PUT(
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

    const {
      title,
      story,
      studentName,
      studentId,
      imageUrl,
      publicId,
      batchName,
      jlptLevel,
      currentStatus,
      quote,
      featured,
      order,
    } = body;

    const updated = await prisma.successStory.update({
      where: { id },
      data: {
        ...(title !== undefined && { title: title.trim() }),
        ...(story !== undefined && { story: story.trim() }),
        ...(studentName !== undefined && { studentName: studentName.trim() }),
        ...(studentId !== undefined && { studentId: studentId || null }),
        ...(imageUrl !== undefined && { imageUrl: imageUrl.trim() }),
        ...(publicId !== undefined && { publicId: publicId?.trim() || null }),
        ...(batchName !== undefined && { batchName: batchName?.trim() || null }),
        ...(jlptLevel !== undefined && { jlptLevel: jlptLevel?.trim() || null }),
        ...(currentStatus !== undefined && { currentStatus: currentStatus?.trim() || null }),
        ...(quote !== undefined && { quote: quote?.trim() || null }),
        ...(featured !== undefined && { featured: Boolean(featured) }),
        ...(order !== undefined && { order: Number(order) }),
      },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            image: true,
          },
        },
      },
    });

    return NextResponse.json({ success: true, story: updated });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    const userRole = (session?.user as unknown as { role?: string })?.role;
    if (userRole !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 403 });
    }

    const { id } = await params;
    await prisma.successStory.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: "Story deleted successfully." });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
