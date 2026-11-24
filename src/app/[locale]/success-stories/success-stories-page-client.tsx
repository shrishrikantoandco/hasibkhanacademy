"use client";

import * as React from "react";
import { Link } from "@/i18n/routing";
import { useTheme } from "next-themes";
import DriftWall, { DriftWallItem } from "@/components/react-bits/DriftWall";
import {
  Trophy,
  Sparkles,
  Layers,
  ArrowRight,
  X,
  ZoomIn,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Award,
  ShieldCheck,
  CheckCircle2,
  GraduationCap,
} from "lucide-react";

export function SuccessStoriesPageClient({
  locale,
  items,
}: {
  locale: string;
  items: DriftWallItem[];
}) {
  const isBn = locale === "bn";
  const [previewIndex, setPreviewIndex] = React.useState<number | null>(null);
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted
    ? resolvedTheme === "dark"
    : typeof document !== "undefined" &&
      document.documentElement.classList.contains("dark");

  const bgColor = isDark ? "#0D0B0A" : "#F5F1E9";
  const overlay = isDark
    ? "rgba(13, 11, 10, 0.45)"
    : "rgba(245, 241, 233, 0.25)";
  const tileBackground = isDark ? "#1D1B1A" : "#FFFFFF";
  const tileBorder = isDark
    ? "1px solid rgba(255, 255, 255, 0.08)"
    : "1px solid rgba(0, 0, 0, 0.08)";

  const handleOpenPreview = React.useCallback(
    (item: DriftWallItem) => {
      const idx = items.findIndex((i) => i.image === item.image);
      setPreviewIndex(idx !== -1 ? idx : 0);
    },
    [items]
  );

  const handleNext = React.useCallback(() => {
    if (previewIndex === null || items.length === 0) return;
    setPreviewIndex((prev) => (prev !== null ? (prev + 1) % items.length : 0));
  }, [previewIndex, items.length]);

  const handlePrev = React.useCallback(() => {
    if (previewIndex === null || items.length === 0) return;
    setPreviewIndex((prev) =>
      prev !== null ? (prev - 1 + items.length) % items.length : 0
    );
  }, [previewIndex, items.length]);

  // Keyboard navigation & body overflow lock
  React.useEffect(() => {
    if (previewIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreviewIndex(null);
      if (e.key === "ArrowRight") handleNext();
      if (e.key === "ArrowLeft") handlePrev();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [previewIndex, handleNext, handlePrev]);

  const activePreview = previewIndex !== null ? items[previewIndex] : null;

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] pb-24">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden pt-14 pb-16 border-b border-[var(--border)] bg-gradient-to-b from-rose-500/5 via-[var(--surface)] to-[var(--background)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-4xl mx-auto space-y-5">
            {/* Trust Pill */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-bold uppercase tracking-wider shadow-sm">
              <Award className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              <span>
                {isBn
                  ? "জাপান দূতাবাস ও ইমিগ্রেশন কর্তৃক স্বীকৃত সাফল্য"
                  : "Verified Japan Visa & Exam Milestones"}
              </span>
            </div>

            {/* Main Headline */}
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-[var(--foreground)] leading-[1.18]">
              {isBn ? (
                <>
                  আমাদের শিক্ষার্থীদের{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-600 via-amber-600 to-rose-600">
                    সাফল্যের গৌরবগাঁথা
                  </span>
                </>
              ) : (
                <>
                  Student{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-600 via-amber-600 to-rose-600">
                    Wall of Fame
                  </span>
                </>
              )}
            </h1>

            {/* Subtitle with High-Trust Academic Copy */}
            <p className="text-base sm:text-lg text-[var(--muted-foreground)] leading-relaxed max-w-3xl mx-auto font-normal">
              {isBn
                ? "জাপানি ভাষা পরীক্ষায় (JLPT, JFT-Basic, NAT-TEST) অভাবনীয় সাফল্য এবং জাপান সরকারের সিওই (COE) ও ভিসা অর্জনকারী শিক্ষার্থীদের শতভাগ আসল সনদপত্র। প্রতিটি দলিল আমাদের একাগ্র দিকনির্দেশনা ও শিক্ষার্থীদের কঠোর সাধনার জীবন্ত প্রমাণ।"
                : "Authentic score sheets, Certificates of Eligibility (COE), and Japanese Visa approvals earned by our students. Each document stands as living testament to structured preparation and relentless dedication."}
            </p>

            {/* Institutional Trust Badges */}
            <div className="pt-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-xs text-[var(--muted-foreground)]">
              <div className="inline-flex items-center gap-1.5 font-semibold text-[var(--foreground)]/80">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>{isBn ? "১৫০+ ভেরিফায়েড সনদ" : "150+ Verified Credentials"}</span>
              </div>
              <span className="hidden sm:inline text-[var(--border)]">•</span>
              <div className="inline-flex items-center gap-1.5 font-semibold text-[var(--foreground)]/80">
                <ShieldCheck className="w-4 h-4 text-blue-500 shrink-0" />
                <span>{isBn ? "১০০% অকৃত্রিম সাফল্যের রেকর্ড" : "100% Genuine Track Record"}</span>
              </div>
              <span className="hidden sm:inline text-[var(--border)]">•</span>
              <div className="inline-flex items-center gap-1.5 font-semibold text-[var(--foreground)]/80">
                <GraduationCap className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{isBn ? "JLPT • JFT-Basic • NAT-TEST" : "JLPT • JFT-Basic • NAT-TEST"}</span>
              </div>
              <span className="hidden sm:inline text-[var(--border)]">•</span>
              <div className="inline-flex items-center gap-1.5 font-semibold text-rose-600 dark:text-rose-400">
                <ZoomIn className="w-4 h-4 shrink-0" />
                <span>{isBn ? "উচ্চ রেজোলিউশনে দেখতে ক্লিক করুন" : "Click to Inspect High-Res"}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FULL-WIDTH CERTIFICATES SHOWCASE CONTAINER */}
      <section className="w-full relative py-6">
        {/* Subtle Live Gallery Status Bar */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--muted-foreground)]">
          <div className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-semibold text-[var(--foreground)]/90">
              {isBn
                ? `অফিসিয়াল গ্যালারি: মোট ${items.length}টি অর্জনের দলিল`
                : `Official Gallery: ${items.length} Verified Records`}
            </span>
          </div>
          <div className="inline-flex items-center gap-1.5 text-[var(--muted-foreground)]">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>
              {isBn
                ? "যেকোনো সনদে ক্লিক করে পূর্ণাঙ্গ সার্টিফিকেট যাচাই করুন"
                : "Click any document to inspect full certificate"}
            </span>
          </div>
        </div>
        <div
          style={{
            height: "80vh",
            minHeight: 680,
            maxHeight: 920,
            backgroundColor: bgColor,
          }}
          className="w-full relative overflow-hidden border-y border-[var(--border)] transition-colors duration-300 shadow-2xl"
        >
          <DriftWall
            items={items}
            columns={7}
            tileWidth={230}
            tileHeight={152}
            gap={20}
            tilt={16}
            turn={-12}
            perspective={1300}
            depth={110}
            speed={40}
            direction="up"
            variance={0.45}
            parallax={0.65}
            lift={70}
            fade={0.55}
            dim={isDark ? 0.65 : 0.88}
            overlayColor={overlay}
            tileBg={tileBackground}
            tileBorder={tileBorder}
            tileShadow={
              isDark
                ? "0 8px 24px -6px rgba(0, 0, 0, 0.5)"
                : "0 6px 20px -4px rgba(0, 0, 0, 0.08)"
            }
            activeShadow={
              isDark
                ? "0 24px 60px -18px rgba(0, 0, 0, 0.85)"
                : "0 20px 40px -10px rgba(0, 0, 0, 0.18)"
            }
            onTileClick={handleOpenPreview}
          />
        </div>
      </section>

      {/* IMAGE PREVIEW LIGHTBOX MODAL */}
      {activePreview && previewIndex !== null && (
        <div
          onClick={() => setPreviewIndex(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/90 backdrop-blur-md animate-in fade-in select-none"
        >
          {/* Top Control Bar */}
          <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-50 pointer-events-auto">
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md text-white text-xs font-semibold border border-white/10 shadow-lg">
              <Award className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>{isBn ? "অফিসিয়াল সনদ নথি" : "Official Credential"}</span>
              <span className="text-white/40">•</span>
              <span>
                {previewIndex + 1} / {items.length}
              </span>
              {activePreview.title && (
                <>
                  <span className="text-white/40">•</span>
                  <span className="text-white/80">{activePreview.title}</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              <a
                href={activePreview.image}
                target="_blank"
                rel="noreferrer noopener"
                onClick={(e) => e.stopPropagation()}
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                title={isBn ? "মূল সনদ দেখুন" : "View original certificate"}
              >
                <ExternalLink className="w-5 h-5" />
              </a>
              <button
                onClick={() => setPreviewIndex(null)}
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                aria-label="Close Preview"
                title={isBn ? "বন্ধ করুন (Esc)" : "Close (Esc)"}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Navigation - Prev Button */}
          {items.length > 1 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                handlePrev();
              }}
              className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 p-2.5 sm:p-3 rounded-full bg-black/40 hover:bg-black/70 text-white border border-white/10 backdrop-blur-sm transition-all hover:scale-105 active:scale-95 z-50 pointer-events-auto"
              aria-label="Previous Image"
              title="Previous (←)"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
          )}

          {/* Center Image Container */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-5xl max-h-[85vh] w-full h-full flex flex-col items-center justify-center p-2"
          >
            <img
              src={activePreview.image}
              alt={activePreview.title || "Success Story Certificate"}
              className="max-w-full max-h-[80vh] object-contain rounded-xl shadow-2xl border border-white/10 transition-all duration-200"
            />
            {/* Keyboard shortcut hint */}
            <div className="mt-3 hidden sm:flex items-center gap-4 text-xs text-white/50">
              <span>← {isBn ? "পূর্ববর্তী" : "Previous"}</span>
              <span>•</span>
              <span>{isBn ? "পরবর্তী" : "Next"} →</span>
              <span>•</span>
              <span>Esc {isBn ? "বন্ধ করতে" : "to close"}</span>
            </div>
          </div>

          {/* Navigation - Next Button */}
          {items.length > 1 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleNext();
              }}
              className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 p-2.5 sm:p-3 rounded-full bg-black/40 hover:bg-black/70 text-white border border-white/10 backdrop-blur-sm transition-all hover:scale-105 active:scale-95 z-50 pointer-events-auto"
              aria-label="Next Image"
              title="Next (→)"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          )}
        </div>
      )}

      {/* BOTTOM ENROLLMENT CTA */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-20">
        <div className="p-8 sm:p-12 rounded-3xl bg-gradient-to-r from-rose-600 via-rose-700 to-amber-700 text-white shadow-xl relative overflow-hidden text-center space-y-6">
          <div className="relative z-10 max-w-2xl mx-auto space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/20 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-amber-200" />
              {isBn ? "আপনার সাফল্যের পালা" : "Your Journey Starts Here"}
            </span>
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
              {isBn
                ? "পরবর্তী সফলতার মুখটি হতে পারে আপনার!"
                : "The Next Success Story Could Be Yours!"}
            </h2>
            <p className="text-sm sm:text-base text-white/90 leading-relaxed">
              {isBn
                ? "হাসিব খান সেনসেই-এর নিবিড় তত্ত্বাবধানে পরিকল্পিত প্রস্তুতি নিয়ে আপনার জাপান যাত্রার স্বপ্নকে বাস্তবে রূপ দিন।"
                : "Join Hasib Khan Academy, master Japanese step-by-step, and prepare your pathway to Japan with proven excellence."}
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              href="/courses"
              className="px-6 py-3 rounded-xl bg-white text-rose-700 font-bold text-sm shadow-lg hover:bg-rose-50 transition-all active:scale-95"
            >
              {isBn ? "আমাদের কোর্সসমূহ দেখুন" : "Explore Courses"}
            </Link>
            <Link
              href="/free-mock-test"
              className="px-6 py-3 rounded-xl bg-black/30 hover:bg-black/50 text-white font-bold text-sm border border-white/20 transition-all active:scale-95"
            >
              {isBn ? "ফ্রি মক টেস্ট দিন" : "Take Free Mock Test"}
            </Link>
          </div>

          <div className="absolute -left-10 -bottom-10 w-48 h-48 rounded-full bg-white/10 blur-2xl pointer-events-none" />
          <div className="absolute -right-10 -top-10 w-48 h-48 rounded-full bg-amber-400/20 blur-2xl pointer-events-none" />
        </div>
      </section>
    </div>
  );
}
