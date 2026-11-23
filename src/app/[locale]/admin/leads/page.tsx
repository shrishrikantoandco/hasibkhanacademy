import { prisma } from "@/lib/prisma";
import { LeadsClient } from "./leads-client";

export default async function AdminLeadsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  const leads = await prisma.lead.findMany({
    include: {
      course: true,
      user: true,
    },
    orderBy: { createdAt: "desc" },
  });

  const formattedLeads = leads.map((l) => ({
    id: l.id,
    name: l.name,
    phone: l.phone,
    email: l.email,
    source: l.source,
    status: l.status,
    notes: l.notes,
    courseTitle: l.course ? l.course.titleBn : "General",
    createdAt: l.createdAt.toISOString(),
  }));

  return <LeadsClient locale={locale} initialLeads={formattedLeads} />;
}
