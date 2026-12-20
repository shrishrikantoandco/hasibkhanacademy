import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveTestAccess } from "@/lib/test-access";
import { notFound, redirect } from "next/navigation";
import { Lock, ShieldAlert } from "lucide-react";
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

  const [test, access] = await Promise.all([
    prisma.test.findUnique({
      where: { id: testId },
      include: {
        sections: {
          include: { questions: true },
        },
      },
    }),
    resolveTestAccess({ testId, userId: session.user.id }),
  ]);

  if (!test || test.status !== "PUBLISHED") {
    notFound();
  }

  return (
    <div className="max-w-2xl mx-auto py-10 space-y-6">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 shadow-sm space-y-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
            {isBn ? "মক টেস্টের নিয়ম" : "Test Instructions"}
          </span>
          <h1 className="text-2xl font-black text-[var(--foreground)] mt-1">
            {isBn ? test.titleBn : test.titleEn}
          </h1>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)]">
            <span className="text-[var(--muted-foreground)] block">{isBn ? "সময়" : "Duration"}</span>
            <span className="font-bold text-base text-[var(--foreground)]">{test.durationMin} {isBn ? "মিনিট" : "min"}</span>
          </div>

          <div className="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)]">
            <span className="text-[var(--muted-foreground)] block">{isBn ? "পাশ মার্ক" : "Pass Mark"}</span>
            <span className="font-bold text-base text-[var(--primary)]">{test.passScore} / {test.scaleTo}</span>
          </div>
        </div>

        <div className="space-y-2 text-xs text-[var(--foreground)]/90 pt-2 border-t border-[var(--border)]">
          <h4 className="font-bold text-sm text-[var(--foreground)]">{isBn ? "গুরুত্বপূর্ণ নিয়ম:" : "Rules:"}</h4>
          <p>• {isBn ? "টেস্ট শুরু করলে টাইমার আর থামানো যাবে না।" : "Timer cannot be paused once started."}</p>
          <p>• {isBn ? "নেট চলে গেলেও আপনার উত্তরগুলো ব্রাউজারে সেভ থাকবে।" : "Answers are safely autosaved."}</p>
          <p>• {isBn ? "সময় শেষ হলে টেস্ট অটোমেটিক জমা হয়ে যাবে।" : "Auto-submits when time expires."}</p>
          <p>• {isBn ? "লিসেনিং অডিও সর্বোচ্চ ২ বার শোনা যাবে।" : "Listening audio can be played up to 2 times."}</p>
        </div>

        <div className="pt-4 border-t border-[var(--border)]">
          {access.allowed ? (
            <LaunchButton testId={test.id} locale={locale} />
          ) : access.source === "HELD" ? (
            <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400 text-xs font-bold flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>
                {isBn
                  ? "এই মক টেস্টে আপনার অ্যাক্সেস বর্তমানে হোল্ড করা হয়েছে। বিস্তারিত জানতে সেন্সেই-এর সাথে যোগাযোগ করুন।"
                  : "Access to this mock test is currently on hold. Please contact your instructor."}
              </span>
            </div>
          ) : (
            <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400 text-xs font-bold flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              <span>
                {isBn
                  ? "এই মক টেস্টটি দিতে কোর্সে ভর্তি অথবা অ্যাডমিনের সরাসরি অ্যাক্সেস প্রয়োজন।"
                  : "Course enrollment or direct admin access is required to take this mock test."}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
