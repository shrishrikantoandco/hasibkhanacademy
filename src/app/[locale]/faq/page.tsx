import { prisma } from "@/lib/prisma";
import { HelpCircle } from "lucide-react";

export default async function FaqPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const isBn = locale === "bn";

  const faqContent = await prisma.siteContent.findUnique({
    where: { key: "faq" },
  });

  const faqList: Array<{ q: string; a: string }> = isBn
    ? (faqContent?.valueBn as any) || []
    : (faqContent?.valueEn as any) || [];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      <div className="text-center max-w-xl mx-auto">
        <span className="text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
          {isBn ? "প্রশ্নোত্তর" : "FAQ"}
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-[var(--foreground)] tracking-tight mt-1">
          {isBn ? "সচরাচর জিজ্ঞাসিত প্রশ্নসমূহ" : "Frequently Asked Questions"}
        </h1>
        <p className="mt-2 text-sm text-[var(--muted-foreground)]">
          {isBn ? "ভর্তি, ক্লাস ও মক টেস্ট সম্পর্কিত সকল সাধারণ প্রশ্নের উত্তর" : "Answers to common questions about admissions, classes, and exams"}
        </p>
      </div>

      <div className="space-y-4">
        {faqList.map((faq, idx) => (
          <div key={idx} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-2">
            <h3 className="font-bold text-base text-[var(--foreground)] flex items-start gap-2">
              <span className="text-[var(--primary)] shrink-0">Q.</span>
              <span>{faq.q}</span>
            </h3>
            <p className="text-sm text-[var(--muted-foreground)] leading-relaxed pl-5">
              {faq.a}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
