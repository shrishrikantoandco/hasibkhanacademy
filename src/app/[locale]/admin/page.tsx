import { prisma } from "@/lib/prisma";
import { Link } from "@/i18n/routing";
import { formatDate, formatPrice } from "@/lib/utils";
import { Users, CreditCard, Award, UserPlus, ArrowRight, MessageCircle } from "lucide-react";

export default async function AdminDashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const isBn = locale === "bn";

  // KPIs
  const totalStudents = await prisma.user.count({ where: { role: "STUDENT" } });
  const totalLeads = await prisma.lead.count();
  const newLeads = await prisma.lead.count({ where: { status: "NEW" } });
  
  const payments = await prisma.payment.findMany({
    where: { status: "VERIFIED" },
    select: { amount: true },
  });
  const totalRevenue = payments.reduce((acc, p) => acc + Number(p.amount), 0);

  const totalAttempts = await prisma.attempt.count({ where: { status: "SUBMITTED" } });

  // Recent leads
  const recentLeads = await prisma.lead.findMany({
    include: { course: true },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  // Recent enrollments
  const recentEnrollments = await prisma.enrollment.findMany({
    where: { status: "VERIFIED" },
    include: { user: true, course: true, batch: true },
    orderBy: { updatedAt: "desc" },
    take: 5,
  });

  return (
    <div className="space-y-8">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--muted-foreground)]">
              {isBn ? "মোট লিডস (নতুন)" : "Total Leads (New)"}
            </span>
            <div className="w-8 h-8 rounded-lg bg-[var(--primary-tint)] flex items-center justify-center text-[var(--primary)]">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-[var(--foreground)]">{totalLeads}</span>
            {newLeads > 0 && (
              <span className="text-xs font-bold text-amber-600 bg-amber-500/10 px-2 py-0.5 rounded">
                +{newLeads} {isBn ? "নতুন" : "new"}
              </span>
            )}
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--muted-foreground)]">
              {isBn ? "নিবন্ধিত শিক্ষার্থী" : "Registered Students"}
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600">
              <UserPlus className="w-4 h-4" />
            </div>
          </div>
          <span className="text-2xl font-black text-[var(--foreground)]">{totalStudents}</span>
        </div>

        <div className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--muted-foreground)]">
              {isBn ? "মোট রাজস্ব (ভেরিফাইড)" : "Total Verified Revenue"}
            </span>
            <div className="w-8 h-8 rounded-lg bg-[var(--primary-tint)] flex items-center justify-center text-[var(--primary)]">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <span className="text-2xl font-black text-[var(--primary)]">
            {formatPrice(totalRevenue, locale)}
          </span>
        </div>

        <div className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--muted-foreground)]">
              {isBn ? "সম্পন্ন মক টেস্ট" : "Completed Mock Tests"}
            </span>
            <div className="w-8 h-8 rounded-lg bg-[var(--surface-muted)] flex items-center justify-center text-[var(--secondary)]">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <span className="text-2xl font-black text-[var(--foreground)]">{totalAttempts}</span>
        </div>
      </div>

      {/* Tables section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Leads */}
        <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-[var(--foreground)]">
              {isBn ? "সাম্প্রতিক লিডসমূহ" : "Recent Leads"}
            </h3>
            <Link
              href="/admin/leads"
              className="text-xs font-bold text-[var(--primary)] hover:underline flex items-center gap-1"
            >
              <span>{isBn ? "সকল লিডস" : "View All"}</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="space-y-2.5">
            {recentLeads.map((lead) => (
              <div
                key={lead.id}
                className="p-3 rounded-xl border border-[var(--border)] bg-[var(--background)] flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-bold text-[var(--foreground)] block">{lead.name}</span>
                  <span className="text-[11px] text-[var(--muted-foreground)]">
                    {lead.phone} • {lead.course ? lead.course.titleBn : "General Inquiry"}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={`https://wa.me/${lead.phone.replace(/[^0-9]/g, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 rounded-lg bg-emerald-600/10 text-emerald-600 hover:bg-emerald-600/20"
                    title="WhatsApp"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                  </a>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-700">
                    {lead.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Verified Enrollments */}
        <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-[var(--foreground)]">
              {isBn ? "সাম্প্রতিক ভর্তি (Verified)" : "Recent Enrolled Students"}
            </h3>
            <Link
              href="/admin/enrollments"
              className="text-xs font-bold text-[var(--primary)] hover:underline flex items-center gap-1"
            >
              <span>{isBn ? "ভর্তি ব্যবস্থাপনা" : "Manage"}</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="space-y-2.5">
            {recentEnrollments.map((enr) => (
              <div
                key={enr.id}
                className="p-3 rounded-xl border border-[var(--border)] bg-[var(--background)] flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-bold text-[var(--foreground)] block">{enr.user.name}</span>
                  <span className="text-[11px] text-[var(--muted-foreground)]">
                    {enr.course.titleBn} {enr.batch ? `(${enr.batch.name})` : ""}
                  </span>
                </div>

                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-600">
                  {isBn ? "সক্রিয়" : "Active"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
