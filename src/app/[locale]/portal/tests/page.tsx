import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { evaluateTestAccess } from "@/lib/test-access";
import { Clock, Play, Lock, BookOpen, CheckCircle2, ShieldAlert } from "lucide-react";
import { PageGuidedTour } from "@/components/page-guided-tour";
import type { TourStep } from "@/components/admin/admin-guided-tour";

const TESTS_TOUR_STEPS: TourStep[] = [
  {
    target: "portal-tests-grid",
    titleBn: "আপনার মক টেস্টসমূহ",
    titleEn: "Your Available Mock Tests",
    bodyBn: "এখানে সব ফ্রি, এনরোল্ড এবং আপনাকে সরাসরি অ্যাক্সেস দেওয়া মক টেস্ট দেখতে পাবেন।",
    bodyEn: "See all free tests, course tests, and mock tests directly granted to your account.",
  },
  {
    target: "portal-nav-portal-results",
    titleBn: "আগের রেজাল্ট দেখুন",
    titleEn: "Review Past Results",
    bodyBn: "পরীক্ষা শেষ হলে এই মেনু থেকে যেকোনো সময় আপনার স্কোর ও ব্যাখ্যা দেখতে পারবেন।",
    bodyEn: "Check your scores and answer explanations anytime from Result History.",
  },
];

export default async function StudentTestsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const isBn = locale === "bn";
  const session = await auth();

  if (!session?.user?.id) return null;

  // Fetch student's verified enrollments, direct TestAccess grants/holds, and role
  const [enrollments, testAccesses, dbUser, tests] = await Promise.all([
    prisma.enrollment.findMany({
      where: { userId: session.user.id, status: "VERIFIED" },
      select: { courseId: true },
    }),
    prisma.testAccess.findMany({
      where: { userId: session.user.id },
      select: { testId: true, status: true },
    }),
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    }),
    prisma.test.findMany({
      where: { status: "PUBLISHED" },
      include: {
        course: {
          select: { id: true, slug: true, titleBn: true, titleEn: true },
        },
        sections: {
          include: { questions: true },
        },
        attempts: {
          where: { userId: session.user.id },
          orderBy: { createdAt: "desc" },
        },
      },
      orderBy: { isFree: "desc" },
    }),
  ]);
  const enrolledCourseIds = new Set(enrollments.map((e) => e.courseId));
  const grantByTestId = new Map(testAccesses.map((g) => [g.testId, g.status]));
  const isAdmin = dbUser?.role === "ADMIN";

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[var(--foreground)]">
            {isBn ? "মক টেস্ট ও CBT পরীক্ষা" : "Available Mock Tests & CBT Exam"}
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            {isBn
              ? "আপনার কোর্সের সাথে যুক্ত আসল জাপান ফাউন্ডেশন CBT পরীক্ষার মতো মক টেস্ট দিন।"
              : "Practice under real Prometric Computer-Based Testing (CBT) conditions for your enrolled courses."}
          </p>
        </div>
        <PageGuidedTour
          locale={locale}
          storageKey="hka_tour_portal_tests_v1"
          steps={TESTS_TOUR_STEPS}
        />
      </div>

      <div data-tour="portal-tests-grid" className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {tests.map((test) => {
          const totalQ = test.sections.reduce((acc, s) => acc + s.questions.length, 0);
          const pastAttempts = test.attempts;
          const bestScore = pastAttempts.reduce(
            (max, a) => Math.max(max, Number(a.scaledScore || 0)),
            0
          );
          const access = evaluateTestAccess({
            isFree: test.isFree,
            isAdmin,
            grantStatus: grantByTestId.get(test.id) ?? null,
            hasVerifiedEnrollment: Boolean(test.courseId && enrolledCourseIds.has(test.courseId)),
          });
          const isUnlocked = access.allowed;
          const isHeld = access.source === "HELD";

          return (
            <div
              key={test.id}
              className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-4 shadow-sm flex flex-col justify-between hover:border-[var(--primary)]/40 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded text-[11px] font-bold ${
                      test.isFree
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                        : isUnlocked
                        ? "bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/20"
                        : isHeld
                        ? "bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20"
                        : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20"
                    }`}
                  >
                    {test.isFree
                      ? isBn
                        ? "🆓 ফ্রি ডেমো টেস্ট"
                        : "Free Demo"
                      : access.source === "GRANT"
                      ? isBn
                        ? "✓ সরাসরি অ্যাক্সেস"
                        : "Direct Access"
                      : isUnlocked
                      ? isBn
                        ? "আনলক করা টেস্ট"
                        : "Unlocked"
                      : isHeld
                      ? isBn
                        ? "⏸ অ্যাক্সেস হোল্ড করা হয়েছে"
                        : "On Hold"
                      : isBn
                      ? "🔒 কোর্সে ভর্তি হতে হবে"
                      : "Locked"}
                  </span>

                  <span className="text-xs text-[var(--muted-foreground)] flex items-center gap-1 font-semibold">
                    <Clock className="w-3.5 h-3.5" />
                    <span>
                      {test.durationMin} {isBn ? "মিনিট" : "min"}
                    </span>
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-bold text-[var(--foreground)]">
                    {isBn ? test.titleBn : test.titleEn}
                  </h3>
                  {test.course && (
                    <div className="flex items-center gap-1 mt-1 text-xs text-[var(--primary)] font-semibold">
                      <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      <span>{isBn ? test.course.titleBn : test.course.titleEn}</span>
                    </div>
                  )}
                </div>

                <div className="text-xs text-[var(--muted-foreground)] space-y-1">
                  <p>
                    • {test.sections.length} {isBn ? "টি সেকশন" : "Sections"} ({totalQ}{" "}
                    {isBn ? "টি প্রশ্ন" : "Questions"})
                  </p>
                  <p>
                    •{" "}
                    {isBn
                      ? `পাস মার্ক: ${test.passScore} (স্কেল ${test.scaleTo})`
                      : `Pass score: ${test.passScore} / ${test.scaleTo}`}
                  </p>
                  {pastAttempts.length > 0 && (
                    <p className="font-semibold text-emerald-600 flex items-center gap-1 mt-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>
                        {isBn
                          ? `দিয়েছেন ${pastAttempts.length} বার (সেরা স্কোর: ${bestScore})`
                          : `Attempts: ${pastAttempts.length} (Best: ${bestScore})`}
                      </span>
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-[var(--border)]">
                {isUnlocked ? (
                  <a
                    href={`/test?test=${test.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-slate-900 text-white dark:bg-emerald-600 text-xs font-bold shadow hover:opacity-95 transition-opacity"
                  >
                    <Play className="w-4 h-4 fill-emerald-400 dark:fill-white text-emerald-400 dark:text-white" />
                    <span>
                      {pastAttempts.length > 0
                        ? isBn
                          ? "CBT পরীক্ষা আবার দিন"
                          : "Retake in CBT"
                        : isBn
                        ? "CBT প্রমেট্রিক পরীক্ষা শুরু করুন"
                        : "Start CBT Exam"}
                    </span>
                  </a>
                ) : isHeld ? (
                  <div className="w-full inline-flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400 text-xs font-bold">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>
                      {isBn
                        ? "অ্যাক্সেস হোল্ড করা হয়েছে — সেন্সেই-এর সাথে যোগাযোগ করুন"
                        : "Access on hold — contact your instructor"}
                    </span>
                  </div>
                ) : (
                  <a
                    href={`/${locale}/courses/${test.course?.slug || "jft-pro-mock-test"}`}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400 text-xs font-bold hover:bg-amber-500/20 transition-colors"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>{isBn ? "কোর্সে ভর্তি হয়ে টেস্ট আনলক করুন" : "Enroll to Unlock Test"}</span>
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
