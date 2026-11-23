"use client";

import * as React from "react";
import Image from "next/image";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { useTranslations } from "next-intl";
import { useSession, signOut as nextAuthSignOut } from "next-auth/react";
import { ThemeToggle } from "./theme-toggle";
import { LocaleToggle } from "./locale-toggle";
import { Menu, X, GraduationCap, User, LogOut, ShieldCheck } from "lucide-react";
import { useFirebaseAuth } from "@/context/firebase-auth-context";
import { NotificationBell } from "./notifications/notification-bell";

export function Navbar() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const { user: firebaseUser, profile, logOut: firebaseLogOut } = useFirebaseAuth();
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

  // Derive active user info from either Firebase Auth or NextAuth
  const currentUser = firebaseUser || session?.user;
  const currentRole =
    profile?.role ||
    (session?.user as unknown as { role?: string })?.role ||
    "STUDENT";
  const displayName =
    profile?.name ||
    firebaseUser?.displayName ||
    session?.user?.name ||
    firebaseUser?.email?.split("@")[0] ||
    "User";
  const userPhoto =
    firebaseUser?.photoURL ||
    (session?.user as unknown as { image?: string })?.image;

  const handleLogout = async () => {
    try {
      await firebaseLogOut();
    } catch {
      // Continue next-auth logout
    }
    await nextAuthSignOut({ callbackUrl: "/" });
    router.refresh();
  };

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
        <div className="hidden sm:flex items-center gap-2.5">
          <LocaleToggle />
          <ThemeToggle />

          {/* Realtime Notification Center */}
          {currentUser && <NotificationBell />}

          {currentUser ? (
            <div className="flex items-center gap-2.5 pl-2 border-l border-[var(--border)]">
              {/* User Avatar & Name */}
              <div className="flex items-center gap-2 max-w-[140px]" title={displayName}>
                {userPhoto ? (
                  <div className="relative w-8 h-8 rounded-full overflow-hidden ring-2 ring-[var(--primary)]/40 shrink-0">
                    <Image
                      src={userPhoto}
                      alt={displayName}
                      width={32}
                      height={32}
                      unoptimized
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="w-8 h-8 rounded-full bg-[var(--primary-tint)] text-[var(--primary)] flex items-center justify-center font-bold text-xs shrink-0 ring-1 ring-[var(--primary)]/30">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="text-xs font-bold text-[var(--foreground)] truncate hidden lg:inline-block">
                  {displayName}
                </span>
              </div>

              {currentRole === "ADMIN" ? (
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
                onClick={handleLogout}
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

        {/* Mobile menu button & quick triggers */}
        <div className="flex sm:hidden items-center gap-2">
          {currentUser && <NotificationBell />}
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
          {currentUser && (
            <div className="flex items-center gap-3 p-2 rounded-xl bg-[var(--surface-muted)] border border-[var(--border)]">
              {userPhoto ? (
                <div className="relative w-10 h-10 rounded-full overflow-hidden ring-2 ring-[var(--primary)]/40 shrink-0">
                  <Image
                    src={userPhoto}
                    alt={displayName}
                    width={40}
                    height={40}
                    unoptimized
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="w-10 h-10 rounded-full bg-[var(--primary-tint)] text-[var(--primary)] flex items-center justify-center font-bold text-sm shrink-0">
                  {displayName.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-[var(--foreground)] truncate">{displayName}</p>
                <span className="text-[10px] font-semibold text-[var(--primary)] uppercase tracking-wider">
                  {currentRole === "ADMIN" ? "Sensei / Admin" : "Student"}
                </span>
              </div>
            </div>
          )}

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
            {currentUser ? (
              <>
                <Link
                  href={currentRole === "ADMIN" ? "/admin" : "/portal"}
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center px-4 py-2 text-sm font-medium rounded-md bg-[var(--primary)] text-white"
                >
                  {currentRole === "ADMIN" ? t("admin") : t("portal")}
                </Link>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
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
