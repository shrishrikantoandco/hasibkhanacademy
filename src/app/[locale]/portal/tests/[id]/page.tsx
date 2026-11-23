import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import { Clock, ShieldCheck, Award, ArrowRight } from "lucide-react";
import { LaunchButton } from "./launch-button";

export default async function TestInstructionsPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id: testId } = await params;
  const isBn = locale === "bn";
  const session = await auth();

  if (!session?.user?.id) {
    redirect(`/${locale}/login?callbackUrl=/${locale}/portal/tests/${testId}`);
  }

  const test = await prisma.test.findUnique({
    where: { id: testId },
    include: {
      sections: {
        include: { questions: true },
      },
    },
  });

  if (!test || test.status !== "PUBLISHED") {
    notFound();
  }

  const totalQuestions = test.sections.reduce(
    (acc, s) => acc + s.questions.length,
    0
  );

  return (
    <div className="max-w-2xl mx-auto py-10 space-y-6">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 shadow-sm space-y-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
            {isBn ? "মক টেস্ট নির্দেশিকা" : "Test Instructions"}
          </span>
          <h1 className="text-2xl font-black text-[var(--foreground)] mt-1">
            {isBn ? test.titleBn : test.titleEn}
          </h1>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)]">
            <span className="text-[var(--muted-foreground)] block">{isBn ? "সময়সীমা" : "Duration"}</span>
            <span className="font-bold text-base text-[var(--foreground)]">{test.durationMin} {isBn ? "মিনিট" : "min"}</span>
          </div>

          <div className="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)]">
            <span className="text-[var(--muted-foreground)] block">{isBn ? "পাস মার্ক" : "Pass Mark"}</span>
            <span className="font-bold text-base text-[var(--primary)]">{test.passScore} / {test.scaleTo}</span>
          </div>
        </div>

        <div className="space-y-2 text-xs text-[var(--foreground)]/90 pt-2 border-t border-[var(--border)]">
          <h4 className="font-bold text-sm text-[var(--foreground)]">{isBn ? "গুরুত্বপূর্ণ নিয়মাবলী:" : "Rules:"}</h4>
          <p>• {isBn ? "একবার টেস্ট শুরু করার পর টাইমার থামানো যাবে না।" : "Timer cannot be paused once started."}</p>
          <p>• {isBn ? "ইন্টারনেট বিচ্ছিন্ন হলেও আপনার উত্তরগুলো লোকাল স্টোরেজে সংরক্ষিত থাকবে।" : "Answers are safely autosaved."}</p>
          <p>• {isBn ? "টাইমার শেষ হলে স্বয়ংক্রিয়ভাবে টেস্ট সাবমিট হবে।" : "Auto-submits when time expires."}</p>
          <p>• {isBn ? "লিসেনিং অডিও সর্বোচ্চ ২ বার বাজানো যাবে।" : "Listening audio can be played up to 2 times."}</p>
        </div>

        <div className="pt-4 border-t border-[var(--border)]">
          <LaunchButton testId={test.id} locale={locale} />
        </div>
      </div>
    </div>
  );
}
