"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/routing";
import { MessageCircle, GraduationCap } from "lucide-react";

export function MobileCta() {
  const t = useTranslations("common");
  const pathname = usePathname();

  if (pathname.startsWith("/admin") || pathname.includes("/runner")) {
    return null;
  }

  return (
    <div className="sm:hidden fixed bottom-0 left-0 right-0 z-30 p-2.5 bg-[var(--surface)]/95 backdrop-blur-md border-t border-[var(--border)] shadow-lg flex items-center gap-2">
      <a
        href="https://wa.me/8801764874338?text=Hello%20Sensei,%20I%20want%20to%20enroll%20in%20a%20Japanese%20course"
        target="_blank"
        rel="noopener noreferrer"
        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-emerald-600 text-white font-semibold text-xs shadow-sm"
      >
        <MessageCircle className="w-4 h-4" />
        <span>WhatsApp</span>
      </a>

      <Link
        href="/courses"
        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-[var(--primary)] text-white font-semibold text-xs shadow-sm"
      >
        <GraduationCap className="w-4 h-4" />
        <span>{t("enrollNow")}</span>
      </Link>
    </div>
  );
}
