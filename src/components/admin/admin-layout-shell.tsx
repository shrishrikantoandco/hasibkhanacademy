"use client";

import * as React from "react";
import Image from "next/image";
import { Link, usePathname } from "@/i18n/routing";
import { signOut } from "next-auth/react";
import { ThemeToggle } from "@/components/theme-toggle";
import { LocaleToggle } from "@/components/locale-toggle";
import {
  LayoutDashboard,
  Users,
  CreditCard,
  BookOpen,
  FileEdit,
  HelpCircle,
  BarChart3,
  GraduationCap,
  ExternalLink,
  LogOut,
  Menu,
  X,
  UserCheck,
  ChevronRight,
  ShieldCheck,
  PlusCircle,
  Sparkles,
  Megaphone,
  Trophy,
  Award,
} from "lucide-react";

import { UserAvatar } from "@/components/user-avatar";

interface AdminLayoutShellProps {
  children: React.ReactNode;
  locale: string;
  adminUser: {
    name: string;
    email?: string | null;
    role: string;
    image?: string | null;
  };
  metrics: {
    totalStudents: number;
    pendingEnrollments: number;
    newLeads: number;
  };
}

export function AdminLayoutShell({
  children,
  locale,
  adminUser,
  metrics,
}: AdminLayoutShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const isBn = locale === "bn";

  // Full-screen Prometric CBT-style workspace for individual test editor (/admin/tests/[id])
  if (/^\/admin\/tests\/[^/]+$/.test(pathname)) {
    return <>{children}</>;
  }

  const navigationGroups = [
    {
      title: isBn ? "মূল নিয়ন্ত্রণ" : "Core",
      items: [
        {
          href: "/admin",
          label: isBn ? "ড্যাশবোর্ড" : "Dashboard",
          icon: LayoutDashboard,
        },
        {
          href: "/admin/analytics",
          label: isBn ? "অ্যানালিটিক্স" : "Analytics",
          icon: BarChart3,
        },
      ],
    },
    {
      title: isBn ? "শিক্ষার্থী ও শিক্ষা" : "Academic & Students",
      items: [
        {
          href: "/admin/students",
          label: isBn ? "শিক্ষার্থী ও অ্যাক্সেস" : "Students & Access",
          icon: GraduationCap,
          badge: metrics.totalStudents > 0 ? metrics.totalStudents : null,
          badgeColor: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
        },
        {
          href: "/admin/enrollments",
          label: isBn ? "ভর্তি ও পেমেন্ট" : "Enrollments",
          icon: CreditCard,
          badge: metrics.pendingEnrollments > 0 ? metrics.pendingEnrollments : null,
          badgeColor: "bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold",
        },
        {
          href: "/admin/courses",
          label: isBn ? "কোর্স ও ব্যাচ" : "Courses & Batches",
          icon: BookOpen,
        },
        {
          href: "/admin/tests",
          label: isBn ? "মক টেস্ট ও কোর্স রিসোর্স" : "Mock Tests Manager",
          icon: Award,
        },
        {
          href: "/admin/questions",
          label: isBn ? "প্রশ্ন ব্যাংক" : "Question Bank",
          icon: HelpCircle,
        },
      ],
    },
    {
      title: isBn ? "মার্কেটিং ও সাইট" : "Growth & Content",
      items: [
        {
          href: "/admin/notifications",
          label: isBn ? "নোটিফিকেশন ও অফার" : "Notification Broadcast",
          icon: Megaphone,
        },
        {
          href: "/admin/leads",
          label: isBn ? "আগ্রহী শিক্ষার্থী (Leads)" : "Leads CRM",
          icon: Users,
          badge: metrics.newLeads > 0 ? `+${metrics.newLeads}` : null,
          badgeColor: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
        },
        {
          href: "/admin/site-content",
          label: isBn ? "সাইট কনটেন্ট" : "Site Content",
          icon: FileEdit,
        },
        {
          href: "/admin/success-stories",
          label: isBn ? "সফলতার গল্প" : "Success Stories",
          icon: Trophy,
        },
      ],
    },
  ];

  const currentPageTitle = (() => {
    if (pathname === "/admin") return isBn ? "অ্যাডমিন ড্যাশবোর্ড" : "Admin Dashboard";
    if (pathname.includes("/admin/notifications")) return isBn ? "নোটিফিকেশন ও অফার" : "Notification & Offer Broadcaster";
    if (pathname.includes("/admin/students")) return isBn ? "শিক্ষার্থী ও কোর্স অ্যাক্সেস" : "Students & Course Access";
    if (pathname.includes("/admin/enrollments")) return isBn ? "ভর্তি ও পেমেন্ট ভেরিফিকেশন" : "Enrollment & Payment Verification";
    if (pathname.includes("/admin/courses")) return isBn ? "কোর্স ও ব্যাচ" : "Courses & Batches";
    if (pathname.includes("/admin/tests")) return isBn ? "মক টেস্ট ও রিসোর্স" : "Mock Tests & Course Resources";
    if (pathname.includes("/admin/questions")) return isBn ? "মক টেস্ট প্রশ্ন ব্যাংক" : "Question Bank & Import";
    if (pathname.includes("/admin/leads")) return isBn ? "আগ্রহী শিক্ষার্থী (Leads)" : "Leads CRM";
    if (pathname.includes("/admin/site-content")) return isBn ? "সাইট কনটেন্ট" : "Site Content CMS";
    if (pathname.includes("/admin/success-stories")) return isBn ? "সফলতার গল্প" : "Success Stories Manager";
    if (pathname.includes("/admin/analytics")) return isBn ? "অ্যানালিটিক্স" : "Performance Analytics";
    return isBn ? "অ্যাডমিন প্যানেল" : "Admin Panel";
  })();

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[var(--surface)] text-[var(--foreground)] border-r border-[var(--border)]">
      {/* Brand Header */}
      <div className="p-4 border-b border-[var(--border)] flex items-center justify-between">
        <Link
          href="/admin"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-3 group"
        >
          <div className="relative w-10 h-10 rounded-full overflow-hidden ring-2 ring-[var(--primary)]/30 group-hover:ring-[var(--primary)] shadow-sm shrink-0 transition-all">
            <Image
              src="/images/hasib-khan-logo.png"
              alt="Hasib Khan Sensei"
              width={42}
              height={42}
              className="w-full h-full object-cover"
              priority
            />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-black text-sm text-[var(--foreground)] tracking-tight truncate leading-tight group-hover:text-[var(--primary)] transition-colors">
              Hasib Khan Academy
            </span>
            <span className="text-[10px] text-[var(--primary)] font-bold uppercase tracking-wider flex items-center gap-1">
              <span>ハシブ先生</span>
              <span className="w-1 h-1 rounded-full bg-emerald-500 inline-block animate-pulse" />
              <span className="text-[9px] text-[var(--muted-foreground)] lowercase font-medium">admin</span>
            </span>
          </div>
        </Link>
      </div>

      {/* Quick Action Button */}
      <div className="p-3">
        <Link
          href="/admin/students?action=enroll"
          onClick={() => setMobileOpen(false)}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs font-bold shadow-sm transition-all"
        >
          <PlusCircle className="w-4 h-4" />
          <span>{isBn ? "+ শিক্ষার্থী ভর্তি করান" : "+ Enroll Student"}</span>
        </Link>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-5 slim-scrollbar">
        {navigationGroups.map((group, idx) => (
          <div key={idx} className="space-y-1">
            <div className="px-2.5 text-[10px] font-black uppercase tracking-wider text-[var(--muted-foreground)]">
              {group.title}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                      isActive
                        ? "bg-[var(--primary-tint)] text-[var(--primary)] font-bold shadow-xs"
                        : "text-[var(--foreground)]/80 hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 transition-transform ${
                          isActive ? "text-[var(--primary)] scale-110" : "text-[var(--muted-foreground)]"
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </div>

                    {item.badge !== null && item.badge !== undefined && (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-md font-bold shrink-0 ${
                          item.badgeColor || "bg-[var(--surface-muted)] text-[var(--foreground)]"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}

        {/* Shortcuts Section */}
        <div className="pt-2 border-t border-[var(--border)] space-y-1">
          <div className="px-2.5 text-[10px] font-black uppercase tracking-wider text-[var(--muted-foreground)]">
            {isBn ? "সরাসরি লিঙ্ক" : "Direct Views"}
          </div>
          <Link
            href="/portal"
            target="_blank"
            className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-[var(--foreground)]/80 hover:bg-[var(--surface-muted)] transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <UserCheck className="w-4 h-4 text-emerald-600" />
              <span>{isBn ? "স্টুডেন্ট পোর্টাল ভিউ" : "Student Portal"}</span>
            </div>
            <ExternalLink className="w-3 h-3 text-[var(--muted-foreground)]" />
          </Link>

          <Link
            href="/"
            target="_blank"
            className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-[var(--foreground)]/80 hover:bg-[var(--surface-muted)] transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>{isBn ? "লাইভ ওয়েবসাইট" : "Live Website"}</span>
            </div>
            <ExternalLink className="w-3 h-3 text-[var(--muted-foreground)]" />
          </Link>
        </div>
      </div>

      {/* Admin User Footer Profile */}
      <div className="p-3 border-t border-[var(--border)] bg-[var(--surface-muted)]/50">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <UserAvatar
              src={adminUser.image}
              name={adminUser.name}
              size={32}
              className="ring-1 ring-[var(--primary)]/30"
            />
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-bold text-[var(--foreground)] truncate">
                {adminUser.name}
              </span>
              <span className="text-[10px] text-[var(--muted-foreground)] truncate">
                {adminUser.email || "Admin"}
              </span>
            </div>
          </div>

          <button
            onClick={() => signOut({ callbackUrl: "/" })}
            className="p-1.5 rounded-lg text-[var(--muted-foreground)] hover:text-[var(--destructive)] hover:bg-[var(--surface)] transition-colors"
            title={isBn ? "লগআউট" : "Log out"}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--background)] flex flex-col lg:flex-row text-[var(--foreground)]">
      {/* Desktop Fixed Left Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen z-30">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs lg:hidden transition-opacity"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="fixed inset-y-0 left-0 w-72 max-w-[85vw] z-50 shadow-2xl animate-in slide-in-from-left duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navbar */}
        <header className="sticky top-0 z-20 w-full h-16 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors"
              aria-label="Open sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2">
              <span className="hidden sm:inline-block text-xs font-bold text-[var(--muted-foreground)]">
                {isBn ? "অ্যাডমিন" : "Admin"}
              </span>
              <ChevronRight className="hidden sm:inline-block w-3.5 h-3.5 text-[var(--muted-foreground)]" />
              <h1 className="text-sm sm:text-base font-black text-[var(--foreground)] tracking-tight">
                {currentPageTitle}
              </h1>
            </div>
          </div>

          {/* Right Header Quick Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/admin/students?action=enroll"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--primary-tint)] text-[var(--primary)] hover:bg-[var(--primary)] hover:text-white transition-all text-xs font-bold"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>{isBn ? "ভর্তি করান" : "Enroll"}</span>
            </Link>

            <Link
              href="/portal"
              target="_blank"
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border)] text-xs font-semibold hover:bg-[var(--surface-muted)] transition-colors"
              title={isBn ? "শিক্ষার্থী ভিউ" : "Student View"}
            >
              <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>{isBn ? "স্টুডেন্ট ভিউ" : "Portal"}</span>
            </Link>

            <div className="h-5 w-px bg-[var(--border)] hidden sm:block" />

            <LocaleToggle />
            <ThemeToggle />
          </div>
        </header>

        {/* Page Canvas */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
}
