"use client";

import * as React from "react";
import Image from "next/image";
import { Link } from "@/i18n/routing";
import {
  ChevronLeft,
  ChevronRight,
  X,
  Sparkles,
  ArrowRight,
  ZoomIn,
} from "lucide-react";

export interface SuccessImageItem {
  id: string;
  img: string;
  width?: number;
  height?: number;
  title?: string;
  alt?: string;
}

interface SuccessStoriesSliderProps {
  images: SuccessImageItem[];
  locale: string;
}

export function SuccessStoriesSlider({
  images,
  locale,
}: SuccessStoriesSliderProps) {
  const isBn = locale === "bn";
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [isPaused, setIsPaused] = React.useState(false);
  const [previewImage, setPreviewImage] = React.useState<SuccessImageItem | null>(null);

  const total = images?.length || 0;

  const nextSlide = React.useCallback(() => {
    if (total === 0) return;
    setCurrentIndex((prev) => (prev + 1) % total);
  }, [total]);

  const prevSlide = React.useCallback(() => {
    if (total === 0) return;
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  // Autoplay
  React.useEffect(() => {
    if (isPaused || previewImage || total <= 1) return;
    const interval = setInterval(nextSlide, 4500);
    return () => clearInterval(interval);
  }, [isPaused, previewImage, nextSlide, total]);

  // Close preview on Escape key
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreviewImage(null);
    };
    if (previewImage) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [previewImage]);

  if (!images || images.length === 0) {
    return null;
  }

  return (
    <section className="relative overflow-hidden py-16 sm:py-20 bg-gradient-to-b from-[var(--background)] via-[var(--primary)]/[0.02] to-[var(--background)] border-y border-[var(--border)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--primary-tint)] border border-[var(--primary)]/20 text-[var(--primary)] text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>{isBn ? "আসল সাফল্য" : "Success Records"}</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[var(--foreground)]">
              {isBn ? (
                <>
                  আমাদের শিক্ষার্থীদের{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--primary)] to-amber-600 dark:to-amber-400">
                    সাফল্যের গল্প
                  </span>
                </>
              ) : (
                <>
                  Student{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--primary)] to-amber-600 dark:to-amber-400">
                    Success Highlights
                  </span>
                </>
              )}
            </h2>
            <p className="text-sm text-[var(--muted-foreground)]">
              {isBn
                ? "জাপানি ভাষা পরীক্ষায় পাশ ও জাপানের ভিসা পাওয়া শিক্ষার্থীদের সার্টিফিকেট ও ছবির গ্যালারি।"
                : "Real test results, JLPT/JFT certificates, and visa milestone moments."}
            </p>
          </div>

          {/* Controls & Full Gallery CTA */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/success-stories"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--primary)]/30 hover:border-[var(--primary)] text-xs font-bold text-[var(--primary)] hover:bg-[var(--primary-tint)] transition-all shadow-sm"
            >
              <span>{isBn ? "সব সাফল্যের ছবি দেখুন" : "View Full Gallery"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>

            <div className="flex items-center gap-2">
              <button
                onClick={prevSlide}
                aria-label="Previous image"
                className="p-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[var(--foreground)] hover:border-[var(--primary)] hover:text-[var(--primary)] shadow-sm transition-all active:scale-95"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={nextSlide}
                aria-label="Next image"
                className="p-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[var(--foreground)] hover:border-[var(--primary)] hover:text-[var(--primary)] shadow-sm transition-all active:scale-95"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Carousel: Clean Image Cards Only */}
        <div
          className="relative"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {[0, 1, 2, 3].map((offset) => {
              const itemIndex = (currentIndex + offset) % total;
              const item = images[itemIndex];
              if (!item) return null;

              return (
                <div
                  key={item.id + "-" + offset}
                  onClick={() => setPreviewImage(item)}
                  className={`group relative aspect-[3/4] sm:aspect-[4/5] rounded-2xl overflow-hidden cursor-pointer bg-slate-900 shadow-md hover:shadow-2xl border border-[var(--border)] hover:border-[var(--primary)] transition-all duration-300 transform hover:-translate-y-1 ${
                    offset === 2 ? "hidden md:block" : ""
                  } ${offset === 3 ? "hidden lg:block" : ""}`}
                >
                  <Image
                    src={item.img}
                    alt={item.alt || "Success Story Image"}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                    <div className="p-3 rounded-full bg-white/20 backdrop-blur-md text-white shadow-lg transform scale-75 group-hover:scale-100 transition-transform">
                      <ZoomIn className="w-5 h-5" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Indicators */}
          <div className="flex items-center justify-center gap-1.5 mt-8">
            {images.slice(0, Math.min(images.length, 12)).map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`h-2 rounded-full transition-all duration-300 ${
                  currentIndex % Math.min(images.length, 12) === idx
                    ? "w-7 bg-[var(--primary)]"
                    : "w-2 bg-[var(--border)] hover:bg-[var(--muted-foreground)]"
                }`}
              />
            ))}
          </div>

          {/* Mobile Gallery Button */}
          <div className="mt-6 text-center sm:hidden">
            <Link
              href="/success-stories"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--primary)]/40 text-[var(--primary)] font-bold text-xs"
            >
              <span>{isBn ? "সকল সফলতার ছবি গ্যালারিতে দেখুন" : "View All Success Photos"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* CLEAN IMAGE PREVIEW MODAL */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 bg-black/90 backdrop-blur-md animate-in fade-in"
        >
          <button
            onClick={() => setPreviewImage(null)}
            className="absolute top-4 right-4 sm:top-6 sm:right-6 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors z-50"
            aria-label="Close Preview"
          >
            <X className="w-6 h-6" />
          </button>

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl max-h-[90vh] w-full h-full flex items-center justify-center"
          >
            <img
              src={previewImage.img}
              alt="Success Story Preview"
              className="max-w-full max-h-[85vh] object-contain rounded-xl shadow-2xl"
            />
          </div>
        </div>
      )}
    </section>
  );
}
