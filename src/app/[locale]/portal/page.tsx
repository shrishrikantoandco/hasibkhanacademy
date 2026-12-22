import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { evaluateTestAccess } from "@/lib/test-access";
import { Link } from "@/i18n/routing";
import { formatDate } from "@/lib/utils";
import {
  GraduationCap,
  Video,
  Calendar,
  BookOpen,
  Clock,
  ArrowRight,
  Award,
  AlertCircle,
  MessageCircle,
  Play,
} from "lucide-react";
import { PageGuidedTour } from "@/components/page-guided-tour";
import type { TourStep } from "@/components/admin/admin-guided-tour";

const PORTAL_HOME_TOUR_STEPS: TourStep[] = [
  {
    target: "portal-nav-portal-tests",
    titleBn: "মক টেস্ট শুরু করুন",
    titleEn: "Start Mock Tests",
    bodyBn: "আপনার অ্যাক্সেস দেওয়া সব CBT মক টেস্ট এখানে পাবেন।",
    bodyEn: "Find all CBT mock tests assigned to your account right here.",
  },
  {
    target: "portal-nav-portal-results",
    titleBn: "রেজাল্ট হিস্ট্রি",
    titleEn: "Result History",
    bodyBn: "আপনার দেওয়া প্রতিটি পরীক্ষার স্কোর ও বিশ্লেষণ দেখুন।",
    bodyEn: "View scores and detailed breakdowns for every test you take.",
  },
  {
    target: "portal-nav-portal-profile",
    titleBn: "প্রোফাইল ও পাসওয়ার্ড",
    titleEn: "Profile & Password",
    bodyBn: "এখান থেকে যেকোনো সময় আপনার অ্যাকাউন্ট তথ্য দেখতে ও পাসওয়ার্ড পরিবর্তন করতে পারবেন।",
    bodyEn: "View your account details or change your password anytime here.",
  },
];

export default async function StudentPortalPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const isBn = locale === "bn";
  const session = await auth();

  if (!session?.user?.id) return null;

  const [enrollments, recentAttempts, publishedTests, testAccesses, dbUser] = await Promise.all([
    prisma.enrollment.findMany({
      where: { userId: session.user.id },
      include: {
        course: true,
        batch: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.attempt.findMany({
      where: { userId: session.user.id },
      include: {
        test: true,
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.test.findMany({
      where: { status: "PUBLISHED" },
      include: {
        course: {
          select: { id: true, titleBn: true, titleEn: true },
        },
        sections: {
          include: {
            _count: { select: { questions: true } },
          },
        },
      },
      orderBy: [{ isFree: "desc" }, { createdAt: "desc" }],
    }),
    prisma.testAccess.findMany({
      where: { userId: session.user.id },
      select: { testId: true, status: true },
    }),
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    }),
  ]);

  const verifiedEnrollments = enrollments.filter((e) => e.status === "VERIFIED");
  const pendingEnrollments = enrollments.filter((e) => e.status === "PENDING");
  const enrolledCourseIds = new Set(verifiedEnrollments.map((e) => e.courseId));
  const grantByTestId = new Map(testAccesses.map((g) => [g.testId, g.status]));
  const isAdmin = dbUser?.role === "ADMIN";

  const accessibleTests = publishedTests
    .map((test) => {
      const access = evaluateTestAccess({
        isFree: test.isFree,
        isAdmin,
        grantStatus: grantByTestId.get(test.id) ?? null,
        hasVerifiedEnrollment: Boolean(test.courseId && enrolledCourseIds.has(test.courseId)),
      });
      return { test, access };
    })
    .filter(({ access }) => access.allowed);

  return (
    <div className="space-y-8">
      {/* Welcome Greeting */}
      <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-black text-[var(--foreground)]">
            {isBn ? `স্বাগতম, ${session.user.name}!` : `Welcome back, ${session.user.name}!`}
          </h1>
          <p className="text-xs text-[var(--muted-foreground)]">
            {isBn
              ? "আপনার কোর্সের ক্লাস, ম্যাটেরিয়াল ও মক টেস্ট এখান থেকেই দেখুন।"
              : "Access your enrolled courses, Google Meet classes, study materials, and tests."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <PageGuidedTour
            locale={locale}
            storageKey="hka_tour_portal_home_v1"
            steps={PORTAL_HOME_TOUR_STEPS}
          />
          <a
            href="https://wa.me/8801764874338?text=Hello%20Sensei,%20I%20am%20logged%20into%20student%20portal"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 text-white font-bold text-xs shadow hover:bg-emerald-700 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{isBn ? "সেন্সেই-কে মেসেজ দিন" : "Sensei WhatsApp"}</span>
          </a>
        </div>
      </div>

      {/* Pending Enrollment Notice */}
      {pendingEnrollments.length > 0 && (
        <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-50 dark:bg-amber-950/20 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="font-bold block">
              {isBn ? "পেমেন্ট যাচাই চলছে" : "Payment Verification in Progress"}
            </span>
            <p>
              {isBn
                ? `আপনি ${pendingEnrollments[0].course.titleBn} কোর্সে ভর্তির আবেদন করেছেন। পেমেন্ট ভেরিফাই হলেই ক্লাস ও ম্যাটেরিয়াল চালু হয়ে যাবে।`
                : `Your enrollment is awaiting admin payment verification.`}
            </p>
          </div>
        </div>
      )}

      {/* Active Enrolled Courses */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-[var(--primary)]" />
            <span>{isBn ? "আমার কোর্সসমূহ" : "My Active Courses"}</span>
          </h2>
        </div>

        {verifiedEnrollments.length === 0 ? (
          <div className="p-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-center space-y-4">
            <p className="text-sm text-[var(--muted-foreground)]">
              {isBn
                ? "আপনি এখনো কোনো পেইড কোর্সে ভর্তি হননি। চাইলে ফ্রি ডেমো মক টেস্ট দিতে পারেন অথবা নতুন ব্যাচে ভর্তি হতে পারেন।"
                : "You are not enrolled in any active course yet. You can try our free mock tests or enroll in a batch."}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Link
                href="/courses"
                className="px-5 py-2.5 rounded-lg bg-[var(--primary)] text-white text-xs font-bold shadow hover:opacity-95"
              >
                {isBn ? "কোর্সসমূহ দেখুন" : "Browse Courses"}
              </Link>
              <Link
                href="/free-mock-test"
                className="px-5 py-2.5 rounded-lg border border-[var(--border)] text-xs font-bold text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
              >
                {isBn ? "ফ্রি মক টেস্ট দিন" : "Take Free Mock Test"}
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {verifiedEnrollments.map((enr) => (
              <div
                key={enr.id}
                className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-4 shadow-sm"
              >
                <div>
                  <span className="text-[11px] font-bold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded">
                    {isBn ? "ভর্তি চালু (Verified)" : "Enrolled"}
                  </span>
                  <h3 className="text-lg font-bold text-[var(--foreground)] mt-2">
                    {isBn ? enr.course.titleBn : enr.course.titleEn}
                  </h3>
                  {enr.batch && (
                    <span className="text-xs text-[var(--muted-foreground)] block mt-0.5">
                      <strong>{isBn ? "ব্যাচ:" : "Batch:"}</strong> {enr.batch.name}
                    </span>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2 text-xs">
                  <div className="flex items-start gap-2 text-[var(--foreground)]">
                    <Calendar className="w-3.5 h-3.5 text-[var(--primary)] shrink-0 mt-0.5" />
                    <span>{isBn ? enr.course.scheduleTextBn : enr.course.scheduleTextEn}</span>
                  </div>

                  {enr.batch?.meetLink ? (
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
                      <span className="font-semibold text-xs flex items-center gap-1.5 text-emerald-600">
                        <Video className="w-4 h-4" />
                        <span>Google Meet</span>
                      </span>
                      <a
                        href={enr.batch.meetLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-md bg-[var(--primary)] text-white text-xs font-bold hover:opacity-90"
                      >
                        {isBn ? "ক্লাসে যোগ দিন" : "Join Class"}
                      </a>
                    </div>
                  ) : (
                    <p className="text-[11px] text-[var(--muted-foreground)] pt-1">
                      {isBn ? "ক্লাস শুরুর আগে মিট লিংক আপডেট করা হবে।" : "Google Meet link will be provided before class."}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs pt-2">
                  <Link
                    href="/portal/materials"
                    className="font-bold text-[var(--primary)] hover:underline flex items-center gap-1"
                  >
                    <span>{isBn ? "ক্লাস ম্যাটেরিয়ালস দেখুন" : "View Materials"}</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>

                  <Link
                    href="/portal/tests"
                    className="font-bold text-[var(--foreground)] hover:text-[var(--primary)] flex items-center gap-1"
                  >
                    <span>{isBn ? "মক টেস্ট দিন" : "Take Tests"}</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Accessible Mock Tests */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
            <Award className="w-5 h-5 text-[var(--primary)]" />
            <span>{isBn ? "অ্যাক্সেসযোগ্য মক টেস্টসমূহ" : "Accessible Mock Tests"}</span>
          </h2>
          <Link
            href="/portal/tests"
            className="text-xs font-bold text-[var(--primary)] hover:underline"
          >
            {isBn ? "সব মক টেস্ট দেখুন →" : "View All Tests →"}
          </Link>
        </div>

        {accessibleTests.length === 0 ? (
          <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-center space-y-3">
            <p className="text-xs text-[var(--muted-foreground)]">
              {isBn
                ? "এই মুহূর্তে আপনার জন্য কোনো অ্যাক্সেসযোগ্য মক টেস্ট নেই।"
                : "No accessible mock tests available right now."}
            </p>
            <Link
              href="/portal/tests"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[var(--border)] text-xs font-bold text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
            >
              <span>{isBn ? "মক টেস্ট তালিকা দেখুন" : "Browse Mock Tests"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {accessibleTests.map(({ test, access }) => {
              const totalQ = test.sections.reduce((acc, s) => acc + s._count.questions, 0);
              const badgeLabel =
                access.source === "FREE"
                  ? isBn
                    ? "🆓 ফ্রি ডেমো"
                    : "Free Demo"
                  : access.source === "GRANT"
                  ? isBn
                    ? "✓ সরাসরি অ্যাক্সেস"
                    : "Direct Access"
                  : isBn
                  ? "✓ কোর্স অ্যাক্সেস"
                  : "Enrolled";

              return (
                <div
                  key={test.id}
                  className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] flex flex-col justify-between gap-4 shadow-sm hover:border-[var(--primary)]/40 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded text-[11px] font-bold ${
                          access.source === "FREE"
                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                            : "bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/20"
                        }`}
                      >
                        {badgeLabel}
                      </span>
                      <span className="text-xs text-[var(--muted-foreground)] flex items-center gap-1 font-semibold">
                        <Clock className="w-3.5 h-3.5" />
                        <span>
                          {test.durationMin} {isBn ? "মিনিট" : "min"}
                        </span>
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-[var(--foreground)]">
                      {isBn ? test.titleBn : test.titleEn}
                    </h3>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--muted-foreground)]">
                      {test.course && (
                        <span className="flex items-center gap-1 text-[var(--primary)] font-semibold">
                          <BookOpen className="w-3.5 h-3.5 shrink-0" />
                          <span>{isBn ? test.course.titleBn : test.course.titleEn}</span>
                        </span>
                      )}
                      <span>
                        • {totalQ} {isBn ? "টি প্রশ্ন" : "Questions"}
                      </span>
                    </div>
                  </div>

                  <a
                    href={`/test?test=${test.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-900 text-white dark:bg-emerald-600 text-xs font-bold shadow hover:opacity-95 transition-opacity"
                  >
                    <Play className="w-3.5 h-3.5 fill-emerald-400 dark:fill-white text-emerald-400 dark:text-white" />
                    <span>{isBn ? "CBT পরীক্ষা শুরু করুন" : "Start CBT Exam"}</span>
                  </a>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Attempts History Preview */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
            <Award className="w-5 h-5 text-[var(--primary)]" />
            <span>{isBn ? "সাম্প্রতিক টেস্টের রেজাল্ট" : "Recent Test Attempts"}</span>
          </h2>
          {recentAttempts.length > 0 && (
            <Link
              href="/portal/results"
              className="text-xs font-bold text-[var(--primary)] hover:underline"
            >
              {isBn ? "সব রেজাল্ট →" : "View All →"}
            </Link>
          )}
        </div>

        {recentAttempts.length === 0 ? (
          <div className="p-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-center text-xs text-[var(--muted-foreground)]">
            {isBn ? "আপনি এখনো কোনো টেস্ট দেননি।" : "You have not attempted any tests yet."}
          </div>
        ) : (
          <div className="space-y-2">
            {recentAttempts.map((att) => (
              <div
                key={att.id}
                className="p-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
              >
                <div>
                  <h4 className="font-bold text-sm text-[var(--foreground)]">
                    {isBn ? att.test.titleBn : att.test.titleEn}
                  </h4>
                  <span className="text-[11px] text-[var(--muted-foreground)]">
                    {formatDate(att.createdAt, locale)} • {isBn ? `টেস্ট #${att.attemptNo}` : `Attempt #${att.attemptNo}`}
                  </span>
                </div>

                <div className="flex items-center gap-4">
                  {att.status === "SUBMITTED" ? (
                    <div className="flex items-center gap-3">
                      <span
                        className={`px-2.5 py-1 rounded font-bold ${
                          att.passed
                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                            : "bg-rose-500/10 text-rose-700 dark:text-rose-400"
                        }`}
                      >
                        {att.passed ? (isBn ? "পাস" : "Pass") : (isBn ? "ফেল" : "Fail")}
                      </span>

                      <div className="text-right">
                        <span className="font-black text-sm text-[var(--primary)]">
                          {Number(att.scaledScore || 0)}
                        </span>
                        <span className="text-[11px] text-[var(--muted-foreground)]"> / 250</span>
                      </div>

                      <Link
                        href={`/portal/results/${att.id}`}
                        className="px-3 py-1.5 rounded-lg border border-[var(--border)] font-semibold hover:border-[var(--primary)] transition-colors"
                      >
                        {isBn ? "রিভিউ" : "Review"}
                      </Link>
                    </div>
                  ) : (
                    <Link
                      href={`/portal/tests/${att.testId}/runner?attemptId=${att.id}`}
                      className="px-3 py-1.5 rounded-lg bg-[var(--primary)] text-white font-bold"
                    >
                      {isBn ? "চালু রাখুন" : "Resume"}
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
