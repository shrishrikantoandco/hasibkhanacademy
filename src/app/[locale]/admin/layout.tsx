import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Link } from "@/i18n/routing";
import {
  LayoutDashboard,
  Users,
  CreditCard,
  BookOpen,
  FileEdit,
  HelpCircle,
  Award,
  BarChart3,
  ShieldCheck,
} from "lucide-react";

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

  const isBn = locale === "bn";

  const adminNav = [
    { href: "/admin", label: isBn ? "ড্যাশবোর্ড" : "Dashboard", icon: LayoutDashboard },
    { href: "/admin/leads", label: isBn ? "লিডস সিআরএম" : "Leads CRM", icon: Users },
    { href: "/admin/enrollments", label: isBn ? "ভর্তি ও পেমেন্ট" : "Enrollments", icon: CreditCard },
    { href: "/admin/courses", label: isBn ? "কোর্স ও ব্যাচ" : "Courses & Batches", icon: BookOpen },
    { href: "/admin/site-content", label: isBn ? "সাইট কনটেন্ট CMS" : "Site Content", icon: FileEdit },
    { href: "/admin/questions", label: isBn ? "প্রশ্ন ব্যাংক ও ইমপোর্ট" : "Questions Bank", icon: HelpCircle },
    { href: "/admin/analytics", label: isBn ? "অ্যানালিটিক্স" : "Analytics", icon: BarChart3 },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Admin header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border)]">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[var(--primary)] flex items-center justify-center text-white">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-black text-[var(--foreground)]">
              {isBn ? "হাসিব খান একাডেমি — অ্যাডমিন কন্ট্রোল" : "Admin Panel — Hasib Khan Academy"}
            </h1>
            <span className="text-xs text-[var(--muted-foreground)]">
              {isBn ? "কোর্স, শিক্ষার্থী, পেমেন্ট ও মক টেস্ট ব্যবস্থাপনা" : "Management of courses, students, payments, and tests"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/portal"
            className="px-3 py-1.5 rounded-lg border border-[var(--border)] text-xs font-bold text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
          >
            {isBn ? "স্টুডেন্ট ভিউ" : "Student View"}
          </Link>
        </div>
      </div>

      {/* Nav pill bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-[var(--border)]">
        {adminNav.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:border-[var(--primary)] hover:text-[var(--primary)] transition-all whitespace-nowrap"
            >
              <Icon className="w-3.5 h-3.5 text-[var(--primary)]" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>

      <div>{children}</div>
    </div>
  );
}
