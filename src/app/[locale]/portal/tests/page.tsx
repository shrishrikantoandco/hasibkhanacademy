import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Link } from "@/i18n/routing";
import { Award, Clock, ArrowRight, CheckCircle2 } from "lucide-react";

export default async function StudentTestsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const isBn = locale === "bn";
  const session = await auth();

  if (!session?.user?.id) return null;

  // Fetch tests (free tests + tests assigned to enrolled courses)
  const tests = await prisma.test.findMany({
    where: { status: "PUBLISHED" },
    include: {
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
          {isBn ? "মক টেস্ট তালিকা" : "Available Mock Tests"}
        </h1>
        <p className="text-xs text-[var(--muted-foreground)] mt-1">
          {isBn
            ? "আপনার দক্ষতার প্রস্তুতি যাচাই করতে যেকোনো টেস্ট শুরু করুন।"
            : "Select any mock test to practice under exam conditions."}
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

          return (
            <div
              key={test.id}
              className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-4 shadow-sm flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded text-[11px] font-bold ${
                      test.isFree
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                        : "bg-[var(--primary-tint)] text-[var(--primary)]"
                    }`}
                  >
                    {test.isFree ? (isBn ? "ফ্রি ডেমো টেস্ট" : "Free Demo") : (isBn ? "কোর্স মক টেস্ট" : "Course Mock Test")}
                  </span>

                  <span className="text-xs text-[var(--muted-foreground)] flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{test.durationMin} {isBn ? "মিনিট" : "min"}</span>
                  </span>
                </div>

                <h3 className="text-base font-bold text-[var(--foreground)]">
                  {isBn ? test.titleBn : test.titleEn}
                </h3>

                <div className="text-xs text-[var(--muted-foreground)] space-y-1">
                  <p>• {test.sections.length} {isBn ? "টি সেকশন" : "Sections"} ({totalQ} {isBn ? "টি প্রশ্ন" : "Questions"})</p>
                  <p>• {isBn ? `পাস মার্ক: ${test.passScore} (স্কেল ${test.scaleTo})` : `Pass score: ${test.passScore} / ${test.scaleTo}`}</p>
                  {pastAttempts.length > 0 && (
                    <p className="font-semibold text-emerald-600">
                      • {isBn ? `অংশগ্রহণ করেছেন ${pastAttempts.length} বার (সর্বোচ্চ স্কোর: ${bestScore})` : `Attempts: ${pastAttempts.length} (Best: ${bestScore})`}
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between">
                <Link
                  href={`/portal/tests/${test.id}`}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[var(--primary)] text-white text-xs font-bold shadow hover:opacity-95 transition-opacity"
                >
                  <span>{pastAttempts.length > 0 ? (isBn ? "আবার টেস্ট দিন" : "Retake Test") : (isBn ? "টেস্ট শুরু করুন" : "Start Test")}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
