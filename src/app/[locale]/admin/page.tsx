import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { Link } from "@/i18n/routing";
import { formatDate, formatPrice } from "@/lib/utils";
import {
  Users,
  CreditCard,
  Award,
  UserPlus,
  ArrowRight,
  MessageCircle,
  GraduationCap,
  PlusCircle,
  CheckCircle2,
  Clock,
  Sparkles,
  ExternalLink,
} from "lucide-react";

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

  const verifiedEnrollmentsCount = await prisma.enrollment.count({
    where: { status: "VERIFIED" },
  });
  const pendingEnrollmentsCount = await prisma.enrollment.count({
    where: { status: "PENDING" },
  });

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
    include: { user: true, course: true, batch: true },
    orderBy: { updatedAt: "desc" },
    take: 5,
  });

  // Recent test attempts
  const recentAttempts = await prisma.attempt.findMany({
    where: { status: "SUBMITTED" },
    include: { user: true, test: true },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  return (
    <div className="space-y-8">
      {/* Sensei Academy Hero Welcome Banner with Logo */}
      <div className="relative overflow-hidden rounded-3xl border border-[var(--border)] bg-gradient-to-r from-[var(--surface)] via-[var(--surface)] to-[var(--primary-tint)]/40 p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            {/* Sensei Official Logo */}
            <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden ring-4 ring-[var(--primary)]/20 shadow-md shrink-0">
              <Image
                src="/images/hasib-khan-logo.png"
                alt="Hasib Khan Sensei Official Logo"
                width={80}
                height={80}
                className="w-full h-full object-cover"
                priority
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--primary)] text-white uppercase tracking-wider">
                  Sensei Dashboard
                </span>
                <span className="text-xs font-semibold text-[var(--muted-foreground)]">
                  ハシブ カーン先生
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-[var(--foreground)] tracking-tight">
                {isBn ? "স্বাগতম, হাসিব খান সেন্সেই!" : "Welcome back, Hasib Khan Sensei!"}
              </h2>
              <p className="text-xs text-[var(--muted-foreground)] max-w-xl">
                {isBn
                  ? "হাসিব খান একাডেমি ম্যানেজমেন্ট কন্ট্রোল — শিক্ষার্থী ভর্তি, কোর্স অ্যাক্সেস, পেমেন্ট ও মক টেস্ট এক পলকে।"
                  : "Central control for student enrollments, full course access, payments, and mock exam results."}
              </p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/admin/students?action=enroll"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs font-bold shadow-sm transition-all"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{isBn ? "নতুন শিক্ষার্থী ভর্তি" : "New Enrollment"}</span>
            </Link>

            <Link
              href="/admin/students"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] text-[var(--foreground)] text-xs font-bold transition-all"
            >
              <GraduationCap className="w-4 h-4 text-[var(--primary)]" />
              <span>{isBn ? "কোর্স অ্যাক্সেস কন্ট্রোল" : "Course Access Flow"}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Students */}
        <Link
          href="/admin/students"
          className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-2 hover:border-[var(--primary)] transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--muted-foreground)]">
              {isBn ? "নিবন্ধিত শিক্ষার্থী" : "Registered Students"}
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-600">
              <UserPlus className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-[var(--foreground)] group-hover:text-[var(--primary)] transition-colors">
              {totalStudents}
            </span>
            <span className="text-[11px] font-bold text-blue-600">
              {isBn ? "তালিকা দেখুন →" : "View →"}
            </span>
          </div>
        </Link>

        {/* Active Full Access Enrollments */}
        <Link
          href="/admin/students?status=ACTIVE"
          className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-2 hover:border-emerald-500 transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--muted-foreground)]">
              {isBn ? "সক্রিয় কোর্স অ্যাক্সেস" : "Active Access"}
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-emerald-600">
              {verifiedEnrollmentsCount}
            </span>
            <span className="text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded">
              {isBn ? "পূর্ণ অ্যাক্সেস" : "Full Access"}
            </span>
          </div>
        </Link>

        {/* Pending Enrollments */}
        <Link
          href="/admin/enrollments"
          className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-2 hover:border-amber-500 transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--muted-foreground)]">
              {isBn ? "ভর্তি ভেরিফিকেশন বাকি" : "Pending Approvals"}
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-600">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-amber-600">
              {pendingEnrollmentsCount}
            </span>
            {pendingEnrollmentsCount > 0 && (
              <span className="text-[10px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded">
                {isBn ? "যাচাই করুন" : "Review"}
              </span>
            )}
          </div>
        </Link>

        {/* Total Revenue */}
        <div className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--muted-foreground)]">
              {isBn ? "মোট রাজস্ব (ভেরিফাইড)" : "Verified Revenue"}
            </span>
            <div className="w-8 h-8 rounded-lg bg-[var(--primary-tint)] flex items-center justify-center text-[var(--primary)]">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <span className="text-2xl font-black text-[var(--primary)]">
            {formatPrice(totalRevenue, locale)}
          </span>
        </div>

        {/* Total Leads */}
        <Link
          href="/admin/leads"
          className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-2 hover:border-[var(--primary)] transition-all group"
        >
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
        </Link>
      </div>

      {/* Main Tables Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Enrollments with Direct Access Trigger */}
        <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-[var(--primary)]" />
              <h3 className="font-bold text-sm text-[var(--foreground)]">
                {isBn ? "সাম্প্রতিক শিক্ষার্থী ভর্তি ও কোর্স অ্যাক্সেস" : "Recent Course Enrollments"}
              </h3>
            </div>
            <Link
              href="/admin/students"
              className="text-xs font-bold text-[var(--primary)] hover:underline flex items-center gap-1"
            >
              <span>{isBn ? "সকল শিক্ষার্থী" : "All Students"}</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="space-y-2.5">
            {recentEnrollments.length === 0 ? (
              <div className="text-center py-8 text-xs text-[var(--muted-foreground)]">
                {isBn ? "কোনো ভর্তি রেকর্ড নেই।" : "No enrollments found."}
              </div>
            ) : (
              recentEnrollments.map((enr) => (
                <div
                  key={enr.id}
                  className="p-3.5 rounded-xl border border-[var(--border)] bg-[var(--background)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[var(--foreground)] truncate">
                        {enr.user.name}
                      </span>
                      {enr.status === "VERIFIED" ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-600">
                          {isBn ? "পূর্ণ অ্যাক্সেস" : "Full Access"}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-700">
                          {isBn ? "পেন্ডিং" : "Pending"}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-[var(--muted-foreground)] block mt-0.5 truncate">
                      {enr.course.titleBn} {enr.batch ? `• ${enr.batch.name}` : ""}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                    {enr.user.phone && (
                      <a
                        href={`https://wa.me/${enr.user.phone.replace(/[^0-9]/g, "")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-lg bg-emerald-600/10 text-emerald-600 hover:bg-emerald-600/20 transition-colors"
                        title="WhatsApp"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <Link
                      href={`/admin/students?search=${encodeURIComponent(enr.user.name)}`}
                      className="px-2.5 py-1 rounded-lg border border-[var(--border)] hover:border-[var(--primary)] text-[11px] font-semibold text-[var(--foreground)]"
                    >
                      {isBn ? "অ্যাক্সেস কন্ট্রোল" : "Access Flow"}
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Leads */}
        <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[var(--primary)]" />
              <h3 className="font-bold text-sm text-[var(--foreground)]">
                {isBn ? "সাম্প্রতিক লিডস (CRM)" : "Recent Leads"}
              </h3>
            </div>
            <Link
              href="/admin/leads"
              className="text-xs font-bold text-[var(--primary)] hover:underline flex items-center gap-1"
            >
              <span>{isBn ? "সকল লিডস" : "View All"}</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="space-y-2.5">
            {recentLeads.length === 0 ? (
              <div className="text-center py-8 text-xs text-[var(--muted-foreground)]">
                {isBn ? "কোনো নতুন লিড নেই।" : "No leads found."}
              </div>
            ) : (
              recentLeads.map((lead) => (
                <div
                  key={lead.id}
                  className="p-3.5 rounded-xl border border-[var(--border)] bg-[var(--background)] flex items-center justify-between text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-[var(--foreground)] block truncate">
                      {lead.name}
                    </span>
                    <span className="text-[11px] text-[var(--muted-foreground)] truncate block">
                      {lead.phone} • {lead.course ? lead.course.titleBn : "General Inquiry"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={`https://wa.me/${lead.phone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                        `হ্যালো ${lead.name}, হাসিব খান একাডেমি থেকে সেন্সেই বলছি।`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-lg bg-emerald-600/10 text-emerald-600 hover:bg-emerald-600/20 transition-colors"
                      title="WhatsApp"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                    </a>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        lead.status === "NEW"
                          ? "bg-amber-500/10 text-amber-700"
                          : lead.status === "ENROLLED"
                          ? "bg-emerald-500/10 text-emerald-600"
                          : "bg-[var(--surface-muted)] text-[var(--muted-foreground)]"
                      }`}
                    >
                      {lead.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Mock Test Submissions */}
      <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-[var(--primary)]" />
            <h3 className="font-bold text-sm text-[var(--foreground)]">
              {isBn ? "শিক্ষার্থীদের সাম্প্রতিক মক টেস্ট ফলাফল" : "Recent Mock Test Attempts by Students"}
            </h3>
          </div>
          <span className="text-xs text-[var(--muted-foreground)]">
            {isBn ? `মোট সম্পন্ন টেস্ট: ${totalAttempts}` : `Total Submitted: ${totalAttempts}`}
          </span>
        </div>

        <div className="space-y-2">
          {recentAttempts.length === 0 ? (
            <div className="text-center py-6 text-xs text-[var(--muted-foreground)]">
              {isBn ? "কোনো মক টেস্ট সাবমিশন পাওয়া যায়নি।" : "No mock test submissions yet."}
            </div>
          ) : (
            recentAttempts.map((att) => (
              <div
                key={att.id}
                className="p-3.5 rounded-xl border border-[var(--border)] bg-[var(--background)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[var(--foreground)]">{att.user?.name || "Student"}</span>
                    <span className="text-[11px] text-[var(--muted-foreground)]">
                      ({att.user?.phone || att.user?.email || "No contact"})
                    </span>
                  </div>
                  <span className="text-[11px] text-[var(--muted-foreground)]">
                    {isBn ? att.test.titleBn : att.test.titleEn} • {formatDate(att.createdAt, locale)}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`px-2.5 py-0.5 rounded text-[10px] font-bold ${
                      att.passed
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                        : "bg-rose-500/10 text-rose-700 dark:text-rose-400"
                    }`}
                  >
                    {att.passed ? (isBn ? "পাস (Pass)" : "Passed") : (isBn ? "ফেল (Fail)" : "Failed")}
                  </span>
                  <div className="text-right">
                    <span className="font-black text-sm text-[var(--primary)]">
                      {Number(att.scaledScore || 0)}
                    </span>
                    <span className="text-[11px] text-[var(--muted-foreground)]"> / 250</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
