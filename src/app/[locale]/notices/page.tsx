import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/utils";
import { Megaphone, Calendar } from "lucide-react";

export default async function NoticesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const isBn = locale === "bn";

  const notices = await prisma.notice.findMany({
    orderBy: [{ isPinned: "desc" }, { publishedAt: "desc" }],
  });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      <div className="text-center max-w-xl mx-auto">
        <span className="text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
          {isBn ? "জরুরি ঘোষণা" : "Announcements"}
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-[var(--foreground)] tracking-tight mt-1">
          {isBn ? "একাডেমি নোটিশ বোর্ড" : "Academy Notice Board"}
        </h1>
        <p className="mt-2 text-sm text-[var(--muted-foreground)]">
          {isBn ? "ক্লাস শিডিউল, নতুন ব্যাচ এবং পরীক্ষার সকল গুরুত্বপূর্ণ আপডেট" : "Important updates regarding classes, batches, and exams"}
        </p>
      </div>

      <div className="space-y-4">
        {notices.length === 0 ? (
          <div className="text-center py-12 text-sm text-[var(--muted-foreground)] border border-[var(--border)] rounded-xl bg-[var(--surface)]">
            {isBn ? "বর্তমানে কোনো নোটিশ নেই।" : "No notices available right now."}
          </div>
        ) : (
          notices.map((notice) => (
            <div
              key={notice.id}
              className={`rounded-xl border p-6 bg-[var(--surface)] transition-all ${
                notice.isPinned
                  ? "border-[var(--primary)] shadow-sm"
                  : "border-[var(--border)]"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  {notice.isPinned && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-bold bg-[var(--primary-tint)] text-[var(--primary)]">
                      <Megaphone className="w-3 h-3" />
                      <span>{isBn ? "পিন করা নোটিশ" : "Pinned"}</span>
                    </span>
                  )}
                  <h3 className="text-lg font-bold text-[var(--foreground)]">
                    {isBn ? notice.titleBn : notice.titleEn}
                  </h3>
                </div>

                <div className="flex items-center gap-1 text-xs text-[var(--muted-foreground)]">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{formatDate(notice.publishedAt, locale)}</span>
                </div>
              </div>

              <p className="text-sm text-[var(--foreground)]/80 leading-relaxed whitespace-pre-line mt-2">
                {isBn ? notice.bodyBn : notice.bodyEn}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
