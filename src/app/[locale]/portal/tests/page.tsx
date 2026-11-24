import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Link } from "@/i18n/routing";
import { Award, Clock, ArrowRight, Play, Lock, BookOpen, CheckCircle2 } from "lucide-react";

export default async function StudentTestsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const isBn = locale === "bn";
  const session = await auth();

  if (!session?.user?.id) return null;

  // Fetch student's verified enrollments
  const enrollments = await prisma.enrollment.findMany({
    where: { userId: session.user.id, status: "VERIFIED" },
    select: { courseId: true },
  });
  const enrolledCourseIds = new Set(enrollments.map((e) => e.courseId));

  // Fetch tests
  const tests = await prisma.test.findMany({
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
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-[var(--foreground)]">
          {isBn ? "মক টেস্ট তালিকা ও CBT এক্সাম" : "Available Mock Tests & CBT Exam"}
        </h1>
        <p className="text-xs text-[var(--muted-foreground)] mt-1">
          {isBn
            ? "আপনার এনরোল্ড কোর্স অনুযায়ী সম্পূর্ণ অফিসিয়াল জাপান ফাউন্ডেশন CBT প্রমেট্রিক পরিবেশে মক পরীক্ষা দিন।"
            : "Practice under real Prometric Computer-Based Testing (CBT) conditions for your enrolled courses."}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {tests.map((test) => {
          const totalQ = test.sections.reduce((acc, s) => acc + s.questions.length, 0);
          const pastAttempts = test.attempts;
          const bestScore = pastAttempts.reduce(
            (max, a) => Math.max(max, Number(a.scaledScore || 0)),
            0
          );
          const hasPassed = pastAttempts.some((a) => a.passed);
          const isUnlocked = test.isFree || (test.courseId && enrolledCourseIds.has(test.courseId));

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
                        : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20"
                    }`}
                  >
                    {test.isFree
                      ? isBn
                        ? "🆓 ফ্রি ডেমো টেস্ট"
                        : "Free Demo"
                      : isUnlocked
                      ? isBn
                        ? "আনলকড কোর্স টেস্ট"
                        : "Unlocked"
                      : isBn
                      ? "🔒 কোর্স এনরোলমেন্ট প্রয়োজন"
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
                          ? `অংশগ্রহণ করেছেন ${pastAttempts.length} বার (সর্বোচ্চ স্কোর: ${bestScore})`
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
