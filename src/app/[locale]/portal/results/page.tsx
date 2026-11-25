import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Link } from "@/i18n/routing";
import { formatDate } from "@/lib/utils";
import { ArrowRight } from "lucide-react";
import { claimGuestAttemptsForUser } from "@/lib/cbt-claim";

export default async function ResultsHistoryPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const isBn = locale === "bn";
  const session = await auth();

  if (!session?.user?.id) return null;

  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { id: true, phone: true, email: true } });
  if (user) await claimGuestAttemptsForUser(user, "portal_results").catch(() => {});

  const attempts = await prisma.attempt.findMany({
    where: { userId: session.user.id },
    include: { test: { select: { id: true, titleBn: true, titleEn: true, scaleTo: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-[var(--foreground)]">
          {isBn ? "আমার মক টেস্ট ইতিহাস" : "My Test Attempt History"}
        </h1>
        <p className="text-xs text-[var(--muted-foreground)] mt-1">
          {isBn
            ? "আপনার বিগত সকল টেস্টের ফলাফল, স্কোর ও রিভিউ বিস্তারিত।"
            : "Detailed scores, pass status, and question explanations for all your past attempts."}
        </p>
      </div>

      {attempts.length === 0 ? (
        <div className="p-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-center space-y-3">
          <p className="text-sm text-[var(--muted-foreground)]">
            {isBn ? "আপনি এখনও কোনো টেস্ট দেননি।" : "No attempts recorded yet."}
          </p>
          <Link
            href="/portal/tests"
            className="inline-block px-5 py-2.5 rounded-lg bg-[var(--primary)] text-white text-xs font-bold shadow hover:opacity-95"
          >
            {isBn ? "মক টেস্ট দিন" : "Take a Mock Test"}
          </Link>
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--surface-muted)] text-[var(--foreground)] font-bold border-b border-[var(--border)]">
                <tr>
                  <th className="p-3.5">টেস্টের নাম</th>
                  <th className="p-3.5">তারিখ</th>
                  <th className="p-3.5">চেষ্টা নং</th>
                  <th className="p-3.5">স্ট্যাটাস</th>
                  <th className="p-3.5">স্কেল স্কোর</th>
                  <th className="p-3.5 text-right">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {attempts.map((att) => (
                  <tr key={att.id} className="hover:bg-[var(--surface-muted)]/50 transition-colors">
                    <td className="p-3.5 font-bold text-[var(--foreground)]">
                      {isBn ? att.test.titleBn : att.test.titleEn}
                    </td>
                    <td className="p-3.5 text-[var(--muted-foreground)]">
                      {formatDate(att.createdAt, locale)}
                    </td>
                    <td className="p-3.5 font-mono font-bold">
                      #{att.attemptNo}
                    </td>
                    <td className="p-3.5">
                      {att.status === "SUBMITTED" ? (
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                            att.passed
                              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                              : "bg-rose-500/10 text-rose-700 dark:text-rose-400"
                          }`}
                        >
                          {att.passed ? (isBn ? "পাস" : "Pass") : (isBn ? "ফেল" : "Fail")}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-500/10 text-amber-700">
                          {att.status}
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 font-bold font-mono text-[var(--primary)] text-sm">
                      {Number(att.scaledScore || 0)} / {att.test.scaleTo || 250}
                    </td>
                    <td className="p-3.5 text-right">
                      {att.status === "SUBMITTED" ? (
                        <Link
                          href={`/portal/results/${att.id}`}
                          className="px-3 py-1.5 rounded-md border border-[var(--border)] font-bold hover:border-[var(--primary)] text-[var(--foreground)] transition-colors inline-flex items-center gap-1"
                        >
                          <span>{isBn ? "রিভিউ" : "Review"}</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      ) : (
                        <Link
                          href={`/portal/tests/${att.testId}/runner?attemptId=${att.id}`}
                          className="px-3 py-1.5 rounded-md bg-[var(--primary)] text-white font-bold"
                        >
                          {isBn ? "চালু রাখুন" : "Resume"}
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
