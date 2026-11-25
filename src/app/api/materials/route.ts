import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await auth();
  const userId = (session?.user as unknown as { id?: string })?.id;
  if (!userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const courseId = searchParams.get("courseId");
  // Only materials for courses the user is enrolled in (VERIFIED) or free/public
  const enrollments = await prisma.enrollment.findMany({ where: { userId, status: "VERIFIED" }, select: { courseId: true } });
  const allowedCourseIds = enrollments.map((e) => e.courseId);
  if (courseId && !allowedCourseIds.includes(courseId)) {
    return NextResponse.json({ success: false, error: "Not enrolled" }, { status: 403 });
  }
  const materials = await prisma.material.findMany({
    where: courseId ? { courseId } : { courseId: { in: allowedCourseIds } },
    orderBy: { order: "asc" },
  });
  return NextResponse.json({ success: true, materials });
}
EOF