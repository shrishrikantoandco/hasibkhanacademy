"use client";

import * as React from "react";
import Image from "next/image";
import { Play, ChevronLeft, ChevronRight, X, Sparkles } from "lucide-react";

export interface BannerSlide {
  id: string;
  image: string;
  titleBn: string;
  titleEn: string;
  descriptionBn?: string;
  descriptionEn?: string;
  videoUrl: string;
  badgeBn?: string;
  badgeEn?: string;
}

export const DEFAULT_BANNER_SLIDES: BannerSlide[] = [
  {
    id: "n5-jft",
    image: "/images/banners/n5-jft.jpeg",
    titleBn: "N5 থেকে JFT-Basic পূর্ণাঙ্গ প্রস্তুতি কোর্স",
    titleEn: "N5 to JFT-Basic Comprehensive Prep Course",
    badgeBn: "জনপ্রিয় কোর্স",
    badgeEn: "Popular Course",
    videoUrl: "https://youtu.be/G4-kOFsU2O8",
  },
  {
    id: "jft-course-demo",
    image: "/images/banners/jft-course.jpeg",
    titleBn: "JFT কোর্সের ডেমো ক্লাস ও প্রস্তুতি গাইড",
    titleEn: "JFT Course Demo Class & Preparation Guide",
    badgeBn: "ক্লাস ডেমো",
    badgeEn: "Class Demo",
    descriptionBn:
      "এটি JFT কোর্সের প্রথম ক্লাসের recorded ভিডিও, এই ভিডিওটি সম্পূর্ণ দেখলে আমাদের JFT ক্লাসের ধরন, ক্লাস গুলো কেমন হয় সেই সম্পর্কে ধারণা পাবেন আশা করছি এবং কোর্সে ভর্তি হবার ব্যাপারে সিদ্ধান্ত গ্রহণ করতে পারবেন।",
    descriptionEn:
      "This is the recorded video of the first class of our JFT course. Watching this completely will give you a clear understanding of our class format, teaching method, and help you make an informed enrollment decision.",
    videoUrl: "https://youtu.be/pmRVq-ec6Q8?si=EjZChwfQV1vxUIqP",
  },
  {
    id: "jft-pro-mock-test",
    image: "/images/banners/jft-pro-mock-test.jpeg",
    titleBn: "আসল CBT ইন্টারফেসে JFT প্রো মক টেস্ট",
    titleEn: "JFT Pro Dynamic CBT Mock Test System",
    badgeBn: "রিয়েল এক্সাম সিমুলেটর",
    badgeEn: "Real Exam Simulator",
    descriptionBn:
      "প্রোমেট্রিক আসল পরীক্ষার হুবহু স্ক্রিন, সেকশন টাইমার এবং স্কোর রিপোর্ট সহ রিয়েল-টাইম মক টেস্ট।",
    descriptionEn:
      "Real-time CBT mock tests mirroring the Prometric testing environment with instant section scores.",
    videoUrl: "https://youtu.be/lQhE_S3BHOM",
  },
];

interface BannerSliderProps {
  slides?: BannerSlide[];
  locale: string;
  className?: string;
}

function extractYouTubeId(url: string): string {
  if (!url) return "";
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/
  );
  return match ? match[1] : url;
}

export function BannerSlider({
  slides = DEFAULT_BANNER_SLIDES,
  locale,
  className = "",
}: BannerSliderProps) {
  const isBn = locale === "bn";
  const activeSlides = slides && slides.length > 0 ? slides : DEFAULT_BANNER_SLIDES;
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [isHovered, setIsHovered] = React.useState(false);
  const [activeVideo, setActiveVideo] = React.useState<BannerSlide | null>(null);

  const total = activeSlides.length;

  const nextSlide = React.useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % total);
  }, [total]);

  const prevSlide = React.useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  // Auto-slide effect every 5 seconds (paused on hover or when video is open)
  React.useEffect(() => {
    if (isHovered || activeVideo || total <= 1) return;
    const interval = setInterval(nextSlide, 5000);
    return () => clearInterval(interval);
  }, [isHovered, activeVideo, nextSlide, total]);

  // Keyboard navigation & escape to close modal
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeVideo) {
        if (e.key === "Escape") setActiveVideo(null);
        return;
      }
      if (e.key === "ArrowLeft") prevSlide();
      if (e.key === "ArrowRight") nextSlide();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeVideo, nextSlide, prevSlide]);

  const currentVideoId = activeVideo ? extractYouTubeId(activeVideo.videoUrl) : "";

  return (
    <div className={`relative w-full ${className}`}>
      {/* Decorative Outer Glow */}
      <div className="absolute -inset-1.5 rounded-3xl bg-gradient-to-r from-[var(--primary)]/20 via-amber-500/15 to-[var(--primary)]/20 blur-xl opacity-75 group-hover:opacity-100 transition duration-1000 -z-10" />

      {/* Main Slider Box */}
      <div
        className="relative group w-full rounded-2xl sm:rounded-3xl overflow-hidden border border-[var(--border)] bg-black shadow-2xl transition-all"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Aspect Square Container (1:1 Ratio for uncropped square banners) */}
        <div className="relative w-full aspect-square overflow-hidden select-none">
          {activeSlides.map((slide, index) => {
            const isActive = index === currentIndex;
            return (
              <div
                key={slide.id}
                className={`absolute inset-0 transition-opacity duration-700 ease-in-out cursor-pointer ${
                  isActive
                    ? "opacity-100 z-10 pointer-events-auto"
                    : "opacity-0 z-0 pointer-events-none"
                }`}
                onClick={() => setActiveVideo(slide)}
              >
                {/* Banner Image */}
                <Image
                  src={slide.image}
                  alt={isBn ? slide.titleBn : slide.titleEn}
                  fill
                  priority={index === 0}
                  className="object-cover object-center transform transition-transform duration-700 group-hover:scale-[1.02]"
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 600px"
                />

                {/* Ambient Soft Overlay */}
                <div className="absolute inset-0 bg-black/15 group-hover:bg-black/30 transition-colors duration-300" />

                {/* Badge (Top-Left) */}
                {(slide.badgeBn || slide.badgeEn) && (
                  <div className="absolute top-3.5 left-3.5 z-20">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-black/75 text-white backdrop-blur-md border border-white/20 shadow-lg">
                      <Sparkles className="w-3 h-3 text-amber-400" />
                      <span>{isBn ? slide.badgeBn : slide.badgeEn}</span>
                    </span>
                  </div>
                )}

                {/* Middle Play Button */}
                <div className="absolute inset-0 flex flex-col items-center justify-center z-20 pointer-events-none">
                  <div className="relative flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[var(--primary)] text-white shadow-2xl transition-all duration-300 transform group-hover:scale-110 shadow-red-950/60">
                    {/* Pulsing Ripple Rings */}
                    <span className="absolute inset-0 rounded-full bg-[var(--primary)] animate-ping opacity-35" />
                    <span className="absolute -inset-2.5 rounded-full border-2 border-white/40 animate-pulse" />

                    {/* Play Icon */}
                    <Play className="w-7 h-7 sm:w-9 sm:h-9 fill-current ml-1 text-white drop-shadow-lg" />
                  </div>

                  {/* Play Label */}
                  <span className="mt-3 px-3 py-1 rounded-full text-xs font-bold bg-black/70 text-white/95 backdrop-blur-sm border border-white/10 shadow-md">
                    {isBn ? "ভিডিও দেখতে ক্লিক করুন" : "Click to Watch Video"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Previous Button (Hover reveal) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            prevSlide();
          }}
          aria-label="Previous Slide"
          className="absolute left-3 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-black/60 hover:bg-[var(--primary)] text-white flex items-center justify-center backdrop-blur-md border border-white/20 opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-xl hover:scale-110"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        {/* Next Button (Hover reveal) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            nextSlide();
          }}
          aria-label="Next Slide"
          className="absolute right-3 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-black/60 hover:bg-[var(--primary)] text-white flex items-center justify-center backdrop-blur-md border border-white/20 opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-xl hover:scale-110"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Centered Pagination Indicator Dots */}
        <div className="absolute bottom-3.5 inset-x-0 z-30 flex items-center justify-center gap-2">
          {activeSlides.map((_, dotIndex) => (
            <button
              key={dotIndex}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setCurrentIndex(dotIndex);
              }}
              aria-label={`Go to slide ${dotIndex + 1}`}
              className={`h-2.5 rounded-full transition-all duration-300 drop-shadow-md ${
                dotIndex === currentIndex
                  ? "w-8 bg-[var(--primary)] shadow-sm"
                  : "w-2.5 bg-white/70 hover:bg-white"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Video Modal Overlay */}
      {activeVideo && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setActiveVideo(null)}
        >
          <div
            className="relative w-full max-w-4xl rounded-2xl overflow-hidden bg-[var(--surface)] border border-[var(--border)] shadow-2xl text-[var(--foreground)] space-y-0"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-3.5 bg-[var(--surface)] border-b border-[var(--border)]">
              <div className="flex items-center gap-2.5 truncate pr-4">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--primary)] animate-pulse shrink-0" />
                <h4 className="text-sm sm:text-base font-bold text-[var(--foreground)] truncate">
                  {isBn ? activeVideo.titleBn : activeVideo.titleEn}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                aria-label="Close Video"
                className="p-1.5 rounded-lg bg-[var(--surface-muted)] hover:bg-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Responsive 16:9 Video Player */}
            <div className="relative w-full aspect-video bg-black">
              {currentVideoId ? (
                <iframe
                  src={`https://www.youtube.com/embed/${currentVideoId}?autoplay=1&rel=0&modestbranding=1`}
                  title={isBn ? activeVideo.titleBn : activeVideo.titleEn}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-sm text-[var(--muted-foreground)]">
                  {isBn ? "ভিডিও লোড করা যাচ্ছে না" : "Could not load video"}
                </div>
              )}
            </div>

            {/* Video Description Note Footer */}
            {activeVideo.descriptionBn && (
              <div className="p-4 sm:p-5 bg-[var(--surface)] border-t border-[var(--border)] max-h-48 overflow-y-auto">
                <p className="text-xs sm:text-sm text-[var(--muted-foreground)] leading-relaxed font-medium">
                  {isBn
                    ? activeVideo.descriptionBn
                    : activeVideo.descriptionEn || activeVideo.descriptionBn}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
