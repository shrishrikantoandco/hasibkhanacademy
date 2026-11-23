"use client";

import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/routing";
import { Languages } from "lucide-react";

export function LocaleToggle() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  const toggleLocale = () => {
    const nextLocale = locale === "bn" ? "en" : "bn";
    router.replace(pathname, { locale: nextLocale });
  };

  return (
    <button
      onClick={toggleLocale}
      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--primary)] text-[var(--foreground)] transition-colors"
      title={locale === "bn" ? "Switch to English" : "বাংলায় দেখুন"}
    >
      <Languages className="w-3.5 h-3.5 text-[var(--primary)]" />
      <span>{locale === "bn" ? "EN" : "বাং"}</span>
    </button>
  );
}
