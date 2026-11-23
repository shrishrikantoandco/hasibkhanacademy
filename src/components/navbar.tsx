"use client";

import * as React from "react";
import Image from "next/image";
import { Link, usePathname } from "@/i18n/routing";
import { useTranslations } from "next-intl";
import { useSession, signOut } from "next-auth/react";
import { ThemeToggle } from "./theme-toggle";
import { LocaleToggle } from "./locale-toggle";
import { Menu, X, GraduationCap, User, LogOut, ShieldCheck } from "lucide-react";

export function Navbar() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const { data: session } = useSession();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const navLinks = [
    { href: "/", label: t("home") },
    { href: "/courses", label: t("courses") },
    { href: "/free-mock-test", label: t("freeMockTest"), highlight: true },
    { href: "/teacher", label: t("teacher") },
    { href: "/notices", label: t("notices") },
    { href: "/faq", label: t("faq") },
    { href: "/contact", label: t("contact") },
  ];

  const userRole = (session?.user as unknown as { role?: string })?.role;

  if (pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[var(--border)] bg-[var(--background)]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2.5 font-bold tracking-tight text-lg group">
          <div className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full overflow-hidden shadow-sm ring-2 ring-[var(--primary)]/30 group-hover:ring-[var(--primary)] transition-all shrink-0">
            <Image
              src="/images/hasib-khan-logo.png"
              alt="Hasib Khan Academy"
              width={40}
              height={40}
              className="w-full h-full object-cover"
              priority
            />
          </div>
          <div className="flex flex-col">
            <span className="leading-tight text-[var(--foreground)] font-bold text-sm sm:text-base group-hover:text-[var(--primary)] transition-colors">
              Hasib Khan Academy
            </span>
            <span className="text-[10px] uppercase tracking-wider text-[var(--primary)] font-semibold">
              ハシブ カーン先生 • জাপানি একাডেমি
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`transition-colors py-1 ${
                  isActive
                    ? "text-[var(--primary)] font-bold border-b-2 border-[var(--primary)]"
                    : "text-[var(--foreground)]/80 hover:text-[var(--primary)]"
                } ${link.highlight ? "text-[var(--primary)] font-semibold" : ""}`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="hidden sm:flex items-center gap-3">
          <LocaleToggle />
          <ThemeToggle />

          {session?.user ? (
            <div className="flex items-center gap-2 pl-2 border-l border-[var(--border)]">
              {userRole === "ADMIN" ? (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[var(--secondary)] text-white hover:opacity-95 shadow-sm"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{t("admin")}</span>
                </Link>
              ) : (
                <Link
                  href="/portal"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[var(--primary)] text-white hover:opacity-95 shadow-sm"
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>{t("portal")}</span>
                </Link>
              )}

              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="p-1.5 text-[var(--muted-foreground)] hover:text-[var(--destructive)] rounded-md hover:bg-[var(--surface-muted)] transition-colors"
                title={t("logout")}
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 pl-2 border-l border-[var(--border)]">
              <Link
                href="/login"
                className="px-3 py-1.5 text-xs font-semibold rounded-md text-[var(--foreground)] hover:bg-[var(--surface-muted)] border border-[var(--border)] transition-colors"
              >
                {t("login")}
              </Link>
              <Link
                href="/register"
                className="px-3 py-1.5 text-xs font-semibold rounded-md bg-[var(--primary)] text-white hover:opacity-95 shadow-sm transition-opacity"
              >
                {t("register")}
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <div className="flex sm:hidden items-center gap-2">
          <LocaleToggle />
          <ThemeToggle />
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-md text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile menu dropdown */}
      {mobileMenuOpen && (
        <div className="sm:hidden border-b border-[var(--border)] bg-[var(--surface)] px-4 py-4 space-y-3">
          <div className="flex flex-col space-y-2">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`px-3 py-2 rounded-md text-sm font-medium ${
                  pathname === link.href
                    ? "bg-[var(--primary-tint)] text-[var(--primary)] font-bold"
                    : "text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="pt-3 border-t border-[var(--border)] flex flex-col gap-2">
            {session?.user ? (
              <>
                <Link
                  href={userRole === "ADMIN" ? "/admin" : "/portal"}
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center px-4 py-2 text-sm font-medium rounded-md bg-[var(--primary)] text-white"
                >
                  {userRole === "ADMIN" ? t("admin") : t("portal")}
                </Link>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    signOut({ callbackUrl: "/" });
                  }}
                  className="w-full text-center px-4 py-2 text-sm font-medium rounded-md text-[var(--destructive)] border border-[var(--border)]"
                >
                  {t("logout")}
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center px-4 py-2 text-sm font-medium rounded-md border border-[var(--border)] text-[var(--foreground)]"
                >
                  {t("login")}
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center px-4 py-2 text-sm font-medium rounded-md bg-[var(--primary)] text-white"
                >
                  {t("register")}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
