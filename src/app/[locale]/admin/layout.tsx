import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { AdminLayoutShell } from "@/components/admin/admin-layout-shell";

export default async function AdminLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const session = await auth();

  const userRole = (session?.user as unknown as { role?: string })?.role;
  if (!session?.user?.id || userRole !== "ADMIN") {
    redirect(`/${locale}/login?callbackUrl=/${locale}/admin`);
  }

  // Fetch real-time count metrics for badges
  const [totalStudents, pendingEnrollments, newLeads] = await Promise.all([
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.enrollment.count({ where: { status: "PENDING" } }),
    prisma.lead.count({ where: { status: "NEW" } }),
  ]);

  return (
    <AdminLayoutShell
      locale={locale}
      adminUser={{
        name: session.user.name || "Hasib Khan Sensei",
        email: session.user.email || "hasibkhan.jpl@gmail.com",
        role: userRole || "ADMIN",
        image: session.user.image,
      }}
      metrics={{
        totalStudents,
        pendingEnrollments,
        newLeads,
      }}
    >
      {children}
    </AdminLayoutShell>
  );
}
