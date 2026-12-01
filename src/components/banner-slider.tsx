"use client";

import * as React from "react";
import Image from "next/image";
import { Play, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { HeroVideoDialog } from "@/components/ui/hero-video-dialog";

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
      "এটি JFT কোর্সের প্রথম ক্লাসের রেকর্ড করা ভিডিও। পুরো ভিডিওটি দেখলে আমাদের ক্লাস কেমন হয় সে সম্পর্কে পরিষ্কার ধারণা পাবেন এবং ভর্তি হওয়ার সিদ্ধান্ত নিতে পারবেন।",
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

  // Keyboard navigation
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeVideo) return;
      if (e.key === "ArrowLeft") prevSlide();
      if (e.key === "ArrowRight") nextSlide();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeVideo, nextSlide, prevSlide]);

  return (
    <div className={`relative w-full ${className}`}>
      {/* Main Slider Box */}
      <div
        className="relative group w-full rounded-2xl sm:rounded-3xl overflow-hidden border border-[var(--border)] bg-[var(--surface)] shadow-lg hover:shadow-xl transition-all"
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
                  <div className="relative flex items-center justify-center w-16 h-16 sm:w-18 sm:h-18 rounded-full bg-[var(--primary)] text-white shadow-xl transition-all duration-300 transform group-hover:scale-110">
                    {/* Play Icon */}
                    <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-current ml-1 text-white drop-shadow" />
                  </div>

                  {/* Play Label */}
                  <span className="mt-3 px-3 py-1 rounded-full text-xs font-bold bg-black/65 text-white/95 backdrop-blur-sm border border-white/10 shadow-md">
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

      {/* Magic UI Hero Video Dialog */}
      <HeroVideoDialog
        open={Boolean(activeVideo)}
        onOpenChange={(open) => {
          if (!open) setActiveVideo(null);
        }}
        animationStyle="from-center"
        videoSrc={activeVideo?.videoUrl || ""}
        title={activeVideo ? (isBn ? activeVideo.titleBn : activeVideo.titleEn) : undefined}
        description={
          activeVideo?.descriptionBn
            ? isBn
              ? activeVideo.descriptionBn
              : activeVideo.descriptionEn || activeVideo.descriptionBn
            : undefined
        }
      />
    </div>
  );
}
