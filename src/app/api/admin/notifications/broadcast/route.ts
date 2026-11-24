import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { db } from "@/lib/firebase";
import {
  collection,
  doc,
  writeBatch,
  serverTimestamp,
  getDocs,
  query,
  orderBy,
  limit,
  setDoc,
} from "firebase/firestore";

export type BroadcastType = "offer" | "course" | "quiz" | "announcement" | "system";
export type BroadcastTarget = "ALL" | "ENROLLED" | "COURSE";

// GET /api/admin/notifications/broadcast - Get audience counts, courses, and past broadcast logs
export async function GET() {
  try {
    const session = await auth();
    const userRole = (session?.user as unknown as { role?: string })?.role;
    if (userRole !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 403 });
    }

    // 1. Audience metrics
    const [totalStudents, totalEnrolledStudents, courses] = await Promise.all([
      prisma.user.count({ where: { role: "STUDENT" } }),
      prisma.user.count({
        where: {
          role: "STUDENT",
          enrollments: { some: { status: "VERIFIED" } },
        },
      }),
      prisma.course.findMany({
        select: {
          id: true,
          slug: true,
          titleBn: true,
          titleEn: true,
          _count: {
            select: { enrollments: true },
          },
        },
        orderBy: { order: "asc" },
      }),
    ]);

    // 2. Fetch past broadcast logs from Firestore /broadcasts collection
    let recentBroadcasts: Array<Record<string, unknown>> = [];
    try {
      const bCol = collection(db, "broadcasts");
      const bQuery = query(bCol, orderBy("createdAt", "desc"), limit(25));
      const bSnap = await getDocs(bQuery);
      recentBroadcasts = bSnap.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }));
    } catch (fsErr) {
      console.warn("Could not fetch broadcast history from Firestore:", fsErr);
    }

    return NextResponse.json({
      success: true,
      metrics: {
        totalStudents,
        totalEnrolledStudents,
      },
      courses: courses.map((c) => ({
        id: c.id,
        slug: c.slug,
        title: c.titleBn || c.titleEn,
        enrolledCount: c._count.enrollments,
      })),
      recentBroadcasts,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// POST /api/admin/notifications/broadcast - Send notification / offer broadcast to students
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
      message,
      type = "announcement",
      target = "ALL",
      courseId,
      link,
      publishPublicNotice = false,
    } = body;

    if (!title?.trim() || !message?.trim()) {
      return NextResponse.json(
        { success: false, error: "বিজ্ঞপ্তির শিরোনাম এবং বিস্তারিত বার্তা আবশ্যক।" },
        { status: 400 }
      );
    }

    // 1. Resolve target students from PostgreSQL database
    let targetStudents: Array<{ id: string; name: string; email: string | null }> = [];

    if (target === "COURSE" && courseId) {
      targetStudents = await prisma.user.findMany({
        where: {
          role: "STUDENT",
          enrollments: {
            some: { courseId },
          },
        },
        select: { id: true, name: true, email: true },
      });
    } else if (target === "ENROLLED") {
      targetStudents = await prisma.user.findMany({
        where: {
          role: "STUDENT",
          enrollments: {
            some: { status: "VERIFIED" },
          },
        },
        select: { id: true, name: true, email: true },
      });
    } else {
      // ALL students
      targetStudents = await prisma.user.findMany({
        where: { role: "STUDENT" },
        select: { id: true, name: true, email: true },
      });
    }

    const recipientCount = targetStudents.length;

    // 2. Batch dispatch into Firestore under `/users/{studentId}/notifications`
    // Firestore batch limit is 500 operations per batch
    const CHUNK_SIZE = 400;
    for (let i = 0; i < targetStudents.length; i += CHUNK_SIZE) {
      const chunk = targetStudents.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);

      for (const student of chunk) {
        const notifRef = doc(collection(db, "users", student.id, "notifications"));
        batch.set(notifRef, {
          title: title.trim(),
          message: message.trim(),
          type: type as BroadcastType,
          link: link?.trim() || null,
          read: false,
          createdAt: serverTimestamp(),
        });
      }

      await batch.commit();
    }

    // 3. Record broadcast in `/broadcasts` collection for admin logging & analytics
    const broadcastId = `bcast_${Date.now()}`;
    await setDoc(doc(db, "broadcasts", broadcastId), {
      id: broadcastId,
      title: title.trim(),
      message: message.trim(),
      type: type as BroadcastType,
      target,
      courseId: courseId || null,
      link: link?.trim() || null,
      recipientCount,
      sentBy: session?.user?.name || "Admin",
      createdAt: serverTimestamp(),
    });

    // 4. Optionally also publish as a public Notice in Prisma
    if (publishPublicNotice) {
      await prisma.notice.create({
        data: {
          titleBn: title.trim(),
          titleEn: title.trim(),
          bodyBn: message.trim(),
          bodyEn: message.trim(),
          isPinned: type === "offer",
          publishedAt: new Date(),
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: `বিজ্ঞপ্তি সফলভাবে ${recipientCount} জন শিক্ষার্থীর কাছে পাঠানো হয়েছে।`,
      recipientCount,
      broadcastId,
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Notification broadcast failed";
    console.error("Broadcast notification error:", err);
    return NextResponse.json({ success: false, error: errorMsg }, { status: 500 });
  }
}
