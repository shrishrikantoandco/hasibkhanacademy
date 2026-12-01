import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { getTestEditorPayload } from "@/lib/admin-test-editor";
import { TestEditorClient } from "./test-editor-client";

export default async function AdminTestEditorPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  const session = await auth();
  const userRole = (session?.user as unknown as { role?: string })?.role;
  if (!session?.user || userRole !== "ADMIN") {
    redirect(`/${locale}/login`);
  }

  const [test, courses] = await Promise.all([
    getTestEditorPayload(id),
    prisma.course.findMany({
      select: { id: true, slug: true, titleBn: true, titleEn: true },
      orderBy: { order: "asc" },
    }),
  ]);

  if (!test) {
    redirect(`/${locale}/admin/tests`);
  }

  return <TestEditorClient locale={locale} initialTest={test} courses={courses} />;
}
