import { prisma } from "@/lib/prisma";
import * as fs from "fs";
import * as path from "path";
import { SuccessStoriesClient } from "./success-stories-client";

export default async function AdminSuccessStoriesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  // Fetch all success stories with student relation
  const stories = await prisma.successStory.findMany({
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

  // Fetch registered students for optional student selector
  const students = await prisma.user.findMany({
    where: { role: "STUDENT" },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      image: true,
    },
    orderBy: { name: "asc" },
  });

  // Load Cloudinary hosted images from json
  let hostedImages: any[] = [];
  try {
    const jsonPath = path.join(process.cwd(), "public", "success-images.json");
    if (fs.existsSync(jsonPath)) {
      hostedImages = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));
    }
  } catch (err) {
    console.error("Error reading success-images.json:", err);
  }

  // Format stories for client
  const formattedStories = stories.map((s) => ({
    id: s.id,
    title: s.title,
    story: s.story,
    studentName: s.studentName,
    studentId: s.studentId,
    student: s.student,
    imageUrl: s.imageUrl,
    publicId: s.publicId,
    batchName: s.batchName,
    jlptLevel: s.jlptLevel,
    currentStatus: s.currentStatus,
    quote: s.quote,
    featured: s.featured,
    order: s.order,
    createdAt: s.createdAt.toISOString(),
  }));

  return (
    <SuccessStoriesClient
      locale={locale}
      initialStories={formattedStories}
      students={students}
      hostedImages={hostedImages}
    />
  );
}
