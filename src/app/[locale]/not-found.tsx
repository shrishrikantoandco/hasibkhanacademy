import { Link } from "@/i18n/routing";
import { getLocale } from "next-intl/server";
import { Home, GraduationCap, Phone, Sparkles } from "lucide-react";

export const metadata = {
  title: "404 - পেজ পাওয়া যায়নি | Page Not Found",
};

export default async function NotFoundPage(props?: {
  params?: Promise<{ locale?: string }>;
}) {
  const resolvedParams = props?.params ? await props.params : undefined;
  const locale = resolvedParams?.locale || (await getLocale().catch(() => "bn"));
  const isBn = locale === "bn";

  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-[var(--background)] text-[var(--foreground)] px-4 sm:px-6 pb-20 sm:pb-32">
      <div className="relative inline-block">
        <div className="absolute -inset-0.5 rounded-3xl bg-gradient-to-br from-[var(--primary)] to-[var(--destructive)] blur opacity-30 animate-pulse" />
        <div className="relative rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 sm:p-12 shadow-xl shadow-[var(--primary)]/10">
          <div className="flex items-center justify-center gap-2 mb-6">
            <div className="w-12 h-12 rounded-full bg-[var(--primary-tint)] flex items-center justify-center text-[var(--primary)]">
              <Sparkles className="w-6 h-6" />
            </div>
            <span className="text-3xl sm:text-4xl font-black tracking-tight text-[var(--foreground)]">
              404
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black mb-3 text-center">
            {isBn ? "পেজটি খুঁজে পাওয়া যায়নি।" : "This page couldn't be found."}
          </h1>
          <p className="text-[var(--muted-foreground)] text-sm sm:text-base text-center max-w-md mx-auto mb-8 leading-relaxed">
            {isBn
              ? "আপনি যে পেজটি খুঁজছেন তা এখানে নেই। নিচে থেকে হোম পেজে ফিরে যান অথবা আমাদের কোর্সগুলো দেখুন।"
              : "The page you're looking for doesn't exist. Return home or browse our courses below."}
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--primary)] text-white font-semibold text-sm sm:text-base shadow hover:opacity-95 transition-colors"
            >
              <Home className="w-4 h-4" />
              <span>{isBn ? "হোম পেজে ফিরে যান" : "Return to Home"}</span>
            </Link>
            <Link
              href="/courses"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] font-semibold text-sm sm:text-base hover:bg-[var(--surface-muted)] transition-colors"
            >
              <GraduationCap className="w-4 h-4" />
              <span>{isBn ? "কোর্সগুলো দেখুন" : "Browse Courses"}</span>
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-[var(--muted-foreground)]">
            <span className="inline-flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5" />
              {isBn ? "সাহায্য লাগবে?" : "Need help?"}&nbsp;
              <a
                href="https://wa.me/8801764874338?text=Hello%20Sensei,%20I%20reached%20a%20404%20page"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--primary)] font-semibold underline underline-offset-2 hover:opacity-90"
              >
                {isBn ? "WhatsApp করুন" : "WhatsApp us"}
              </a>
            </span>
            <a
              href="mailto:hasibkhan.jpl@gmail.com"
              className="hover:text-[var(--primary)] underline underline-offset-2 transition-colors"
            >
              hasibkhan.jpl@gmail.com
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}
