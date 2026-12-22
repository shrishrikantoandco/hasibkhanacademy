import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { User, Phone, Mail, ShieldCheck, ShieldAlert } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { UserAvatar } from "@/components/user-avatar";
import { ChangePasswordForm } from "@/components/portal/change-password-form";
import { PageGuidedTour } from "@/components/page-guided-tour";
import type { TourStep } from "@/components/admin/admin-guided-tour";

const PROFILE_TOUR_STEPS: TourStep[] = [
  {
    target: "profile-card",
    titleBn: "আপনার অ্যাকাউন্ট তথ্য",
    titleEn: "Your Account Details",
    bodyBn: "এখানে আপনার নাম, ইমেইল এবং অ্যাকাউন্টের ভেরিফিকেশন স্ট্যাটাস দেখা যাবে।",
    bodyEn: "View your name, email address, and account verification status here.",
  },
  {
    target: "profile-password-form",
    titleBn: "নতুন পাসওয়ার্ড সেট করুন",
    titleEn: "Set Your Own Password",
    bodyBn: "ইমেইলে পাওয়া অস্থায়ী পাসওয়ার্ডটি উপরে লিখে নিচে আপনার পছন্দমতো নতুন পাসওয়ার্ড দিন (কমপক্ষে ৮ অক্ষর)।",
    bodyEn: "Enter the temporary password from your email above, then choose your own password (at least 8 characters).",
  },
  {
    target: "profile-password-save",
    titleBn: "সেভ করে টেস্ট শুরু করুন",
    titleEn: "Save & Start Your Test",
    bodyBn: "এই বাটনে ক্লিক করে পাসওয়ার্ড সেভ করলেই আপনি মক টেস্ট ও পোর্টালের সব ফিচার ব্যবহার করতে পারবেন।",
    bodyEn: "Click here to save your password and unlock your mock tests and full student portal.",
  },
];

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const isBn = locale === "bn";
  const session = await auth();

  if (!session?.user?.id) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
  });

  if (!user) return null;

  return (
    <div className="max-w-2xl mx-auto py-6 space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[var(--foreground)]">
            {isBn ? "আমার প্রোফাইল" : "My Profile"}
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            {isBn ? "আপনার অ্যাকাউন্টের তথ্য ও পাসওয়ার্ড।" : "Your account credentials and password."}
          </p>
        </div>
        <PageGuidedTour
          locale={locale}
          storageKey="hka_tour_portal_profile_v1"
          steps={PROFILE_TOUR_STEPS}
        />
      </div>

      <div data-tour="profile-card" className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="flex items-center gap-4">
          <UserAvatar
            src={user.image}
            name={user.name}
            size={56}
            className="ring-2 ring-[var(--primary)]/30"
          />
          <div>
            <h2 className="text-lg font-bold text-[var(--foreground)]">{user.name}</h2>
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[var(--surface-muted)] text-[var(--muted-foreground)]">
              {user.role}
            </span>
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t border-[var(--border)] text-xs">
          <div className="flex items-center justify-between py-2 border-b border-[var(--border)]">
            <span className="text-[var(--muted-foreground)] flex items-center gap-2">
              <Phone className="w-4 h-4 text-[var(--primary)]" />
              <span>{isBn ? "ফোন নম্বর:" : "Phone:"}</span>
            </span>
            <span className="font-semibold text-[var(--foreground)]">{user.phone || (isBn ? "দেওয়া হয়নি" : "None")}</span>
          </div>

          <div className="flex items-center justify-between py-2 border-b border-[var(--border)]">
            <span className="text-[var(--muted-foreground)] flex items-center gap-2">
              <Mail className="w-4 h-4 text-[var(--primary)]" />
              <span>{isBn ? "ইমেইল অ্যাড্রেস:" : "Email:"}</span>
            </span>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-[var(--foreground)]">{user.email || (isBn ? "দেওয়া হয়নি" : "None")}</span>
              {user.email && (
                user.emailVerifiedAt ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded">
                    <ShieldCheck className="w-3 h-3" />
                    <span>ভেরিফাইড</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 bg-amber-500/10 px-2 py-0.5 rounded">
                    <ShieldAlert className="w-3 h-3" />
                    <span>আনভেরিফাইড</span>
                  </span>
                )
              )}
            </div>
          </div>

          <div className="flex items-center justify-between py-2">
            <span className="text-[var(--muted-foreground)]">{isBn ? "যোগদানের তারিখ:" : "Member Since:"}</span>
            <span className="font-semibold text-[var(--foreground)]">{formatDate(user.createdAt, locale)}</span>
          </div>
        </div>
      </div>

      <ChangePasswordForm
        locale={locale}
        mustChangePassword={Boolean(user.mustChangePassword)}
      />
    </div>
  );
}
