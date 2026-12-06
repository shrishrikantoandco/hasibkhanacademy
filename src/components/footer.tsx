"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/routing";
import { MessageCircle, Phone, Mail, MapPin } from "lucide-react";

export function Footer() {
  const pathname = usePathname();
  const t = useTranslations("common");
  const navT = useTranslations("nav");

  if (pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <footer className="relative z-30 border-t border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] mt-auto shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Col 1: Brand */}
          <div className="space-y-4 md:col-span-1">
            <div className="flex items-center gap-2.5">
              <div className="relative w-8 h-8 rounded-full overflow-hidden ring-2 ring-[var(--primary)]/30 shrink-0">
                <Image
                  src="/images/hasib-khan-logo.png"
                  alt="Hasib Khan Academy"
                  width={32}
                  height={32}
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="text-lg font-bold">Hasib Khan Academy</span>
            </div>
            <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
              {t("tagline")}
            </p>
            <div className="pt-2">
              <a
                href="https://wa.me/8801764874338?text=Hello%20Sensei,%20I%20want%20to%20know%20more%20about%20your%20courses"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 text-xs font-semibold hover:bg-emerald-600/20 transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-emerald-600" />
                <span>WhatsApp: 01764874338</span>
              </a>
            </div>
          </div>

          {/* Col 2: Navigation Links */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold uppercase tracking-wider text-[var(--primary)]">
              কুইক লিংকস
            </h4>
            <ul className="space-y-2 text-sm text-[var(--muted-foreground)]">
              <li><Link href="/" className="hover:text-[var(--primary)] transition-colors">{navT("home")}</Link></li>
              <li><Link href="/courses" className="hover:text-[var(--primary)] transition-colors">{navT("courses")}</Link></li>
              <li><Link href="/free-mock-test" className="hover:text-[var(--primary)] transition-colors text-[var(--primary)] font-medium">{navT("freeMockTest")}</Link></li>
              <li><Link href="/teacher" className="hover:text-[var(--primary)] transition-colors">{navT("teacher")}</Link></li>
              <li><Link href="/notices" className="hover:text-[var(--primary)] transition-colors">{navT("notices")}</Link></li>
            </ul>
          </div>

          {/* Col 3: Courses */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold uppercase tracking-wider text-[var(--primary)]">
              জনপ্রিয় কোর্সসমূহ
            </h4>
            <ul className="space-y-2 text-sm text-[var(--muted-foreground)]">
              <li><Link href="/courses/n5-jft" className="hover:text-[var(--primary)] transition-colors">N5 + JFT অনলাইন কোর্স</Link></li>
              <li><Link href="/courses/jft-full" className="hover:text-[var(--primary)] transition-colors">JFT ফুল কোর্স</Link></li>
              <li><Link href="/courses/jft-pro-mock-test" className="hover:text-[var(--primary)] transition-colors">JFT Pro মক টেস্ট কোর্স</Link></li>
            </ul>
          </div>

          {/* Col 4: Contact details */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold uppercase tracking-wider text-[var(--primary)]">
              {navT("contact")}
            </h4>
            <ul className="space-y-2 text-sm text-[var(--muted-foreground)]">
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[var(--primary)] shrink-0" />
                <span>+880 1764-874338</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[var(--primary)] shrink-0" />
                <a href="mailto:hasibkhan.jpl@gmail.com" className="hover:text-[var(--primary)] transition-colors">
                  hasibkhan.jpl@gmail.com
                </a>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[var(--primary)] shrink-0 mt-0.5" />
                <span>ঢাকা, বাংলাদেশ (অনলাইন লাইভ ক্লাস)</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-[var(--border)] mt-8 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-[var(--muted-foreground)] gap-2">
          <p>© {new Date().getFullYear()} Hasib Khan Academy. {t("allRightsReserved")}</p>
          <p>Designed for aspiring students preparing for Japan.</p>
        </div>
      </div>
    </footer>
  );
}
