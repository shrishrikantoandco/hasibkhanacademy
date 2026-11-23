import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Link } from "@/i18n/routing";
import { formatDate } from "@/lib/utils";
import {
  GraduationCap,
  Video,
  Calendar,
  FileText,
  Clock,
  ArrowRight,
  Award,
  AlertCircle,
  MessageCircle,
} from "lucide-react";

export default async function StudentPortalPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const isBn = locale === "bn";
  const session = await auth();

  if (!session?.user?.id) return null;

  // Fetch student enrollments
  const enrollments = await prisma.enrollment.findMany({
    where: { userId: session.user.id },
    include: {
      course: true,
      batch: true,
    },
    orderBy: { createdAt: "desc" },
  });

  // Fetch recent attempts
  const recentAttempts = await prisma.attempt.findMany({
    where: { userId: session.user.id },
    include: {
      test: true,
    },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  // Fetch available tests
  const availableTests = await prisma.test.findMany({
    where: { status: "PUBLISHED" },
    include: {
      sections: true,
    },
    orderBy: { isFree: "desc" },
    take: 4,
  });

  const verifiedEnrollments = enrollments.filter((e) => e.status === "VERIFIED");
  const pendingEnrollments = enrollments.filter((e) => e.status === "PENDING");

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
              ? "হাসিব খান একাডেমি স্টুডেন্ট পোর্টালে আপনার কোর্সের বিস্তারিত ও পরীক্ষা ব্যবস্থাপনা করুন।"
              : "Access your enrolled courses, Google Meet classes, study materials, and tests."}
          </p>
        </div>

        <a
          href="https://wa.me/8801764874338?text=Hello%20Sensei,%20I%20am%20logged%20into%20student%20portal"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 text-white font-bold text-xs shadow hover:bg-emerald-700 transition-colors"
        >
          <MessageCircle className="w-4 h-4" />
          <span>{isBn ? "সেন্সেই-এর সাথে যোগাযোগ" : "Sensei WhatsApp"}</span>
        </a>
      </div>

      {/* Pending Enrollment Notice */}
      {pendingEnrollments.length > 0 && (
        <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-50 dark:bg-amber-950/20 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="font-bold block">
              {isBn ? "পেমেন্ট ভেরিফিকেশন প্রক্রিয়াধীন রয়েছে" : "Payment Verification in Progress"}
            </span>
            <p>
              {isBn
                ? `আপনি ${pendingEnrollments[0].course.titleBn} এ ভর্তির আবেদন করেছেন। অ্যাডমিন আপনার পেমেন্ট যাচাই করার সাথে সাথে সম্পূর্ণ ক্লাস অ্যাক্সেস ও ম্যাটেরিয়ালস উন্মুক্ত হবে।`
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
            <span>{isBn ? "আমার সক্রিয় কোর্সসমূহ" : "My Active Courses"}</span>
          </h2>
        </div>

        {verifiedEnrollments.length === 0 ? (
          <div className="p-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-center space-y-4">
            <p className="text-sm text-[var(--muted-foreground)]">
              {isBn
                ? "আপনি এখনও কোনো পেইড কোর্সে ভর্তি হননি। আপনি সম্পূর্ণ ফ্রিতে ডেমো মক টেস্ট দিতে পারেন অথবা আমাদের নতুন ব্যাচে ভর্তি হতে পারেন।"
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
                    {isBn ? "ভর্তি সক্রিয় (Verified)" : "Enrolled"}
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

      {/* Recent Attempts History Preview */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
            <Award className="w-5 h-5 text-[var(--primary)]" />
            <span>{isBn ? "সাম্প্রতিক টেস্টের ফলাফল" : "Recent Test Attempts"}</span>
          </h2>
          {recentAttempts.length > 0 && (
            <Link
              href="/portal/results"
              className="text-xs font-bold text-[var(--primary)] hover:underline"
            >
              {isBn ? "সকল ফলাফল →" : "View All →"}
            </Link>
          )}
        </div>

        {recentAttempts.length === 0 ? (
          <div className="p-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-center text-xs text-[var(--muted-foreground)]">
            {isBn ? "আপনি এখনও কোনো টেস্ট দেননি।" : "You have not attempted any tests yet."}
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
                    {formatDate(att.createdAt, locale)} • {isBn ? `চেষ্টা নং ${att.attemptNo}` : `Attempt #${att.attemptNo}`}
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
