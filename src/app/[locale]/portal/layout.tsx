import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Link } from "@/i18n/routing";
import {
  LayoutDashboard,
  FileText,
  Award,
  History,
  User,
  ShieldAlert,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { MustChangePasswordRedirect } from "@/components/portal/must-change-password-redirect";

export default async function PortalLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const session = await auth();

  if (!session?.user?.id) {
    const loginUrl = locale === "bn" ? "/login?callbackUrl=/portal" : `/${locale}/login?callbackUrl=/${locale}/portal`;
    redirect(loginUrl);
  }

  const isBn = locale === "bn";

  // Check email verification and temporary password status
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { email: true, emailVerifiedAt: true, mustChangePassword: true },
  });

  const showVerificationBanner = user?.email && !user.emailVerifiedAt;
  const allowUnverified =
    process.env.NODE_ENV !== "production" &&
    user?.email?.endsWith?.("@example.com");
  if (showVerificationBanner && !allowUnverified) {
    const verifyUrl = locale === "bn" ? "/verify-email" : `/${locale}/verify-email`;
    redirect(verifyUrl);
  }

  const navItems = [
    { href: "/portal", label: isBn ? "ড্যাশবোর্ড" : "Dashboard", icon: LayoutDashboard },
    { href: "/portal/materials", label: isBn ? "ক্লাস ম্যাটেরিয়াল" : "Class Materials", icon: FileText },
    { href: "/portal/tests", label: isBn ? "মক টেস্ট" : "Mock Tests", icon: Award },
    { href: "/portal/results", label: isBn ? "আগের রেজাল্ট" : "Result History", icon: History },
    { href: "/portal/profile", label: isBn ? "প্রোফাইল" : "Profile", icon: User },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <MustChangePasswordRedirect mustChangePassword={Boolean(user?.mustChangePassword)} />
      {/* Email Verification Banner */}
      {showVerificationBanner && (
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs font-semibold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 text-amber-600" />
            <span>
              {isBn
                ? `আপনার ইমেইল (${user.email}) এখনো ভেরিফাই করা হয়নি। ইনবক্স চেক করে লিংকটিতে ক্লিক করুন।`
                : `Your email (${user.email}) is not verified yet. Please check your inbox and verify.`}
            </span>
          </div>
        </div>
      )}

      {/* Portal Top Bar */}
      <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-[var(--border)] overflow-x-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              data-tour={`portal-nav-${item.href.replace(/\//g, "-").replace(/^-/, "")}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-[var(--foreground)] hover:bg-[var(--surface-muted)] border border-[var(--border)] transition-colors whitespace-nowrap"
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
