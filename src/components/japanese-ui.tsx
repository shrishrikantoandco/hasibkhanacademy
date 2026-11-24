"use client";

import * as React from "react";

/**
 * Japanese UI Component Kit
 * Inspired by modern Japanese minimalist web design (MUUUUU, Choooodoii, Awwwards Japan)
 * 100% compatible with Light & Dark themes.
 */

// 1. Traditional Hanko Seal Stamp (判子 / 印鑑)
export interface HankoStampProps {
  kanji: string;           // e.g. "合格", "認定", "公式", "指導"
  caption?: string;        // e.g. "JLPT N5", "VERIFIED", "SENSEI"
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function HankoStamp({
  kanji = "合格",
  caption,
  size = "md",
  className = "",
}: HankoStampProps) {
  const sizeMap = {
    sm: "w-9 h-9 text-[11px] border-[1.5px]",
    md: "w-12 h-12 text-xs border-2",
    lg: "w-16 h-16 text-sm border-[2.5px]",
  };

  return (
    <div className={`inline-flex flex-col items-center gap-1 select-none ${className}`}>
      <div
        className={`relative ${sizeMap[size]} rounded-md border-[#BC002D] dark:border-[#E5384F] text-[#BC002D] dark:text-[#E5384F] flex items-center justify-center font-bold rotate-[-6deg] hover:rotate-0 transition-transform duration-300 bg-red-50/60 dark:bg-red-950/25 shadow-xs`}
        style={{
          boxShadow: "inset 0 0 6px rgba(188, 0, 45, 0.12)",
        }}
      >
        {/* Double Inner Frame (Traditional Hanko Etching) */}
        <div className="absolute inset-0.5 rounded-[3px] border border-[#BC002D]/40 dark:border-[#E5384F]/40 pointer-events-none" />

        <span className="font-serif tracking-widest leading-none text-center">
          {kanji}
        </span>
      </div>

      {caption && (
        <span className="text-[10px] uppercase font-mono tracking-wider text-muted-foreground">
          {caption}
        </span>
      )}
    </div>
  );
}

// 2. Vertical Japanese Text Title Ribbon (縦書き - Tategaki)
export interface VerticalJapaneseHeadingProps {
  kanjiTitle: string;        // e.g. "日本語アカデミー"
  furigana?: string;         // e.g. "にほんご"
  englishSubtitle?: string;  // e.g. "EXCELLENCE IN PEDAGOGY"
  className?: string;
}

export function VerticalJapaneseHeading({
  kanjiTitle,
  furigana,
  englishSubtitle,
  className = "",
}: VerticalJapaneseHeadingProps) {
  return (
    <div className={`flex items-start gap-3 select-none ${className}`}>
      {/* Traditional Vertical Column */}
      <div
        className="text-foreground/90 font-serif text-lg tracking-[0.22em] py-1 border-r border-border/80 pr-2.5"
        style={{
          writingMode: "vertical-rl",
          textOrientation: "upright",
        }}
      >
        {kanjiTitle}
      </div>

      {/* Bilingual Metadata */}
      <div className="flex flex-col justify-between py-0.5">
        {furigana && (
          <span className="text-xs text-primary font-mono font-medium">
            {furigana}
          </span>
        )}
        {englishSubtitle && (
          <span className="text-[10px] font-mono tracking-widest uppercase text-muted-foreground mt-2">
            {englishSubtitle}
          </span>
        )}
      </div>
    </div>
  );
}

// 3. Wabi-Sabi Asymmetric Card (侘寂 カード)
export interface WabiSabiCardProps {
  kanjiWatermark?: string; // e.g. "道", "学", "夢", "力"
  title: string;
  badge?: string;
  children: React.ReactNode;
  className?: string;
}

export function WabiSabiCard({
  kanjiWatermark = "道",
  title,
  badge,
  children,
  className = "",
}: WabiSabiCardProps) {
  return (
    <div
      className={`group relative overflow-hidden rounded-xl bg-surface border border-border hover:border-primary/40 transition-all duration-300 p-6 shadow-xs hover:shadow-md ${className}`}
    >
      {/* Subtle Japanese Watermark */}
      <div className="absolute -right-3 -bottom-5 text-7xl font-serif text-foreground/[0.04] dark:text-foreground/[0.06] select-none pointer-events-none group-hover:scale-105 transition-transform duration-500">
        {kanjiWatermark}
      </div>

      {/* Top Hairline Crimson Accent */}
      <div className="absolute top-0 left-6 right-6 h-[2px] bg-gradient-to-r from-transparent via-primary/40 to-transparent" />

      {/* Header */}
      <div className="flex items-center justify-between gap-4 mb-3">
        <h3 className="font-serif text-lg font-semibold text-foreground group-hover:text-primary transition-colors">
          {title}
        </h3>
        {badge && (
          <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
            {badge}
          </span>
        )}
      </div>

      {/* Content */}
      <div className="relative z-10 text-sm text-muted-foreground leading-relaxed">
        {children}
      </div>
    </div>
  );
}

// 4. Seigaiha (青海波) Traditional Japanese Wave Divider
export function SeigaihaDivider({ className = "" }: { className?: string }) {
  return (
    <div
      className={`w-full overflow-hidden flex items-center justify-center opacity-30 dark:opacity-20 my-6 ${className}`}
    >
      <svg
        viewBox="0 0 600 30"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full max-w-xl h-5 text-foreground"
      >
        <pattern
          id="seigaiha"
          x="0"
          y="0"
          width="40"
          height="20"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="20" cy="20" r="18" stroke="currentColor" strokeWidth="1" fill="none" />
          <circle cx="20" cy="20" r="12" stroke="currentColor" strokeWidth="1" fill="none" />
          <circle cx="20" cy="20" r="6" stroke="currentColor" strokeWidth="1" fill="none" />
          <circle cx="0" cy="20" r="18" stroke="currentColor" strokeWidth="1" fill="none" />
          <circle cx="40" cy="20" r="18" stroke="currentColor" strokeWidth="1" fill="none" />
        </pattern>
        <rect width="600" height="30" fill="url(#seigaiha)" />
      </svg>
    </div>
  );
}

// 5. Japanese Furigana / Ruby Tooltip Display
export interface JapaneseRubyProps {
  kanji: string;
  furigana: string;
  meaning?: string;
  className?: string;
}

export function JapaneseRuby({
  kanji,
  furigana,
  meaning,
  className = "",
}: JapaneseRubyProps) {
  return (
    <span
      className={`inline-flex flex-col items-center group cursor-help ${className}`}
      title={meaning}
    >
      <ruby className="text-foreground font-serif">
        {kanji}
        <rt className="text-[10px] text-primary font-mono select-none">
          {furigana}
        </rt>
      </ruby>
    </span>
  );
}
