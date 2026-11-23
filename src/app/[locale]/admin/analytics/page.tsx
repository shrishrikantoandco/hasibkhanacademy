import { prisma } from "@/lib/prisma";
import { BarChart3, Award, Users, CheckCircle, AlertTriangle } from "lucide-react";

export default async function AdminAnalyticsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const isBn = locale === "bn";

  const attempts = await prisma.attempt.findMany({
    where: { status: "SUBMITTED" },
    include: {
      test: true,
      items: true,
    },
  });

  const totalAttempts = attempts.length;
  const passedAttempts = attempts.filter((a) => a.passed).length;
  const passRate = totalAttempts > 0 ? Math.round((passedAttempts / totalAttempts) * 100) : 0;
  
  const avgScaledScore = totalAttempts > 0
    ? Math.round(
        attempts.reduce((sum, a) => sum + Number(a.scaledScore || 0), 0) / totalAttempts
      )
    : 0;

  // Group by test
  const testMap = new Map();
  for (const a of attempts) {
    if (!testMap.has(a.testId)) {
      testMap.set(a.testId, {
        title: a.test.titleBn,
        attemptsCount: 0,
        passedCount: 0,
        totalScore: 0,
      });
    }
    const t = testMap.get(a.testId);
    t.attemptsCount += 1;
    if (a.passed) t.passedCount += 1;
    t.totalScore += Number(a.scaledScore || 0);
  }

  const testStats = Array.from(testMap.values()).map((t) => ({
    ...t,
    passRate: Math.round((t.passedCount / t.attemptsCount) * 100),
    avgScore: Math.round(t.totalScore / t.attemptsCount),
  }));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-[var(--foreground)]">
          {isBn ? "মক টেস্ট অ্যানালিটিক্স ও ফলাফল মেট্রিক্স" : "Mock Test Analytics & Performance"}
        </h1>
        <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
          {isBn
            ? "শিক্ষার্থীদের পরীক্ষার সামগ্রিক গড় স্কোর, পাসের হার এবং টেস্ট ভিত্তিক পারফরম্যান্স বিশ্লেষণ।"
            : "Aggregated score distributions, pass rates, and item-level test analytics."}
        </p>
      </div>

      {/* KPI stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-1">
          <span className="text-xs font-bold text-[var(--muted-foreground)]">
            {isBn ? "মোট জমাকৃত টেস্ট" : "Total Submissions"}
          </span>
          <span className="text-3xl font-black text-[var(--foreground)] block">
            {totalAttempts}
          </span>
        </div>

        <div className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-1">
          <span className="text-xs font-bold text-[var(--muted-foreground)]">
            {isBn ? "সামগ্রিক পাসের হার" : "Overall Pass Rate"}
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-emerald-600 block">
              {passRate}%
            </span>
            <span className="text-xs text-[var(--muted-foreground)] font-semibold">
              ({passedAttempts} / {totalAttempts})
            </span>
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-1">
          <span className="text-xs font-bold text-[var(--muted-foreground)]">
            {isBn ? "গড় স্কেল স্কোর" : "Average Scaled Score"}
          </span>
          <span className="text-3xl font-black text-[var(--primary)] block">
            {avgScaledScore} <span className="text-sm font-semibold text-[var(--muted-foreground)]">/ 250</span>
          </span>
        </div>
      </div>

      {/* Test Performance Table */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-sm">
        <h3 className="font-bold text-base text-[var(--foreground)] flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-[var(--primary)]" />
          <span>{isBn ? "টেস্ট অনুযায়ী ফলাফল" : "Performance By Test"}</span>
        </h3>

        {testStats.length === 0 ? (
          <p className="text-xs text-[var(--muted-foreground)] py-4 text-center">
            {isBn ? "এখনও কোনো টেস্ট সম্পন্ন হয়নি।" : "No completed test submissions yet."}
          </p>
        ) : (
          <div className="space-y-3">
            {testStats.map((stat, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl border border-[var(--border)] bg-[var(--background)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div>
                  <h4 className="font-bold text-sm text-[var(--foreground)]">{stat.title}</h4>
                  <span className="text-[11px] text-[var(--muted-foreground)]">
                    {isBn ? `মোট এটেম্পট: ${stat.attemptsCount}` : `Attempts: ${stat.attemptsCount}`}
                  </span>
                </div>

                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <span className="text-[11px] text-[var(--muted-foreground)] block">গড় স্কোর</span>
                    <span className="font-black text-sm text-[var(--primary)]">{stat.avgScore} / 250</span>
                  </div>

                  <div className="text-right">
                    <span className="text-[11px] text-[var(--muted-foreground)] block">পাস রেট</span>
                    <span className="font-black text-sm text-emerald-600">{stat.passRate}%</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
