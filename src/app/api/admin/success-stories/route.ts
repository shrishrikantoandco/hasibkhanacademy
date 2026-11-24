import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search");

    const where: any = {};
    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { studentName: { contains: search, mode: "insensitive" } },
        { currentStatus: { contains: search, mode: "insensitive" } },
        { jlptLevel: { contains: search, mode: "insensitive" } },
      ];
    }

    const stories = await prisma.successStory.findMany({
      where,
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
      orderBy: [{ order: "asc" }, { createdAt: "desc" }],
    });

    return NextResponse.json({ success: true, stories });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    const userRole = (session?.user as unknown as { role?: string })?.role;
    if (userRole !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 403 });
    }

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

    if (!title || !story || !imageUrl) {
      return NextResponse.json(
        { success: false, error: "Title, story details, and image are required." },
        { status: 400 }
      );
    }

    // If studentId is provided, resolve student's name if studentName is empty
    let finalStudentName = studentName?.trim();
    if (!finalStudentName && studentId) {
      const studentUser = await prisma.user.findUnique({
        where: { id: studentId },
        select: { name: true },
      });
      if (studentUser) finalStudentName = studentUser.name;
    }

    if (!finalStudentName) {
      finalStudentName = "সফল শিক্ষার্থী";
    }

    const createdStory = await prisma.successStory.create({
      data: {
        title: title.trim(),
        story: story.trim(),
        studentName: finalStudentName,
        studentId: studentId || null,
        imageUrl: imageUrl.trim(),
        publicId: publicId?.trim() || null,
        batchName: batchName?.trim() || null,
        jlptLevel: jlptLevel?.trim() || null,
        currentStatus: currentStatus?.trim() || null,
        quote: quote?.trim() || null,
        featured: featured !== undefined ? Boolean(featured) : true,
        order: typeof order === "number" ? order : 0,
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

    return NextResponse.json({ success: true, story: createdStory }, { status: 201 });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
