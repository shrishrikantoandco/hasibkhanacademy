import { prisma } from "@/lib/prisma";
import { Link } from "@/i18n/routing";
import { Clock, HelpCircle, CheckCircle, ArrowRight, Sparkles } from "lucide-react";

export default async function FreeMockTestListPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const isBn = locale === "bn";

  const freeTests = await prisma.test.findMany({
    where: { isFree: true, status: "PUBLISHED" },
    include: {
      sections: {
        include: {
          questions: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      <div className="text-center max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--primary-tint)] text-[var(--primary)] text-xs font-bold mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{isBn ? "সম্পূর্ণ বিনামূল্যে" : "100% Free Demo Tests"}</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-[var(--foreground)] tracking-tight">
          {isBn ? "বিনামূল্যে JFT ডেমো মক টেস্ট" : "Free JFT-Basic Demo Mock Tests"}
        </h1>
        <p className="mt-2 text-sm text-[var(--muted-foreground)] leading-relaxed">
          {isBn
            ? "আসল জাপান ফাউন্ডেশন টেস্টের আদলে তৈরি প্রশ্ন, অডিও লিসেনিং, রিডিং প্যাসেজ এবং তাৎক্ষণিক ফলাফল। নিজের স্কোর যাচাই করতে এখনই টেস্ট দিন।"
            : "Simulates the official exam format with timer, audio listening, and instant score reports. Experience the test environment free of charge."}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {freeTests.map((test) => {
          const totalQuestions = test.sections.reduce(
            (acc, s) => acc + s.questions.length,
            0
          );

          return (
            <div
              key={test.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm hover:border-[var(--primary)] transition-all"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                    {isBn ? "ফ্রি অ্যাক্সেস" : "Free Access"}
                  </span>
                  <div className="flex items-center gap-1 text-xs text-[var(--muted-foreground)]">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{test.durationMin} {isBn ? "মিনিট" : "min"}</span>
                  </div>
                </div>

                <h3 className="text-xl font-bold text-[var(--foreground)]">
                  {isBn ? test.titleBn : test.titleEn}
                </h3>

                <div className="space-y-1.5 text-xs text-[var(--muted-foreground)]">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                    <span>{test.sections.length} {isBn ? "টি সেকশন (শব্দার্থ, বাক্য, লিসেনিং, রিডিং)" : "Sections"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                    <span>{totalQuestions} {isBn ? "টি প্রশ্ন ও অডিও ড্রিল" : "Questions & Audio Drills"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                    <span>{isBn ? "স্কেল স্কোর: ২৫০ (পাস মার্ক: ২০০)" : "Score scale: 250 (Pass: 200)"}</span>
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-[var(--border)] mt-6">
                <Link
                  href={`/free-mock-test/${test.id}`}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[var(--primary)] text-white font-bold text-sm shadow hover:opacity-95 transition-opacity"
                >
                  <span>{isBn ? "টেস্ট শুরু করুন" : "Start Mock Test"}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
