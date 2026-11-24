"use client";

import * as React from "react";
import Image from "next/image";
import { usePathname } from "@/i18n/routing";

/**
 * JapaneseSiteBackground
 *
 * Modern & Realistic Japanese Architectural Theme:
 * - Isolated 3D realistic Ryōbu Torii Gate (両部鳥居) with vermilion lacquer wood,
 *   gold-trimmed tablet plaque, dark slate roofs, and chiseled stone pedestals.
 * - Ambient Hinomaru sun disk & delicate radiating sunburst rays.
 * - Distant mountain ridge and serene water ripple reflections.
 * - 100% Light & Dark mode adaptive with GPU-accelerated scroll parallax.
 */
export function JapaneseSiteBackground() {
  const pathname = usePathname();
  const [scrollY, setScrollY] = React.useState(0);
  const [isClient, setIsClient] = React.useState(false);

  React.useEffect(() => {
    setIsClient(true);
    let ticking = false;

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setScrollY(window.scrollY);
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Omit on admin panel to keep workspace focused
  if (pathname?.startsWith("/admin")) {
    return null;
  }

  // Multi-tier parallax offsets
  const parallaxSkyY = scrollY * 0.05;
  const parallaxToriiY = scrollY * 0.12;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none select-none z-0 overflow-hidden"
    >
      {/* 1. Global Ambient Subtle Paper / Twilight Sky Gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-[var(--background)]/80 via-transparent to-background/95 dark:from-red-950/[0.15] dark:via-transparent dark:to-background/95 transition-colors duration-500" />

      {/* 2. Responsive Center Canvas (Max width 6xl, 1200x800 coordinate space) */}
      <div className="absolute left-1/2 -translate-x-1/2 top-0 sm:top-2 w-[98vw] max-w-5xl xl:max-w-6xl aspect-[1200/800]">
        
        {/* --- Background Vector Layer: Sun, Radiant Rays & Mountains --- */}
        <div
          className="absolute inset-0 will-change-transform transition-transform duration-75 ease-out"
          style={{
            transform: isClient
              ? `translate3d(0, -${parallaxSkyY}px, 0)`
              : "translate3d(0, 0, 0)",
          }}
        >
          <svg
            viewBox="0 0 1200 800"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-full object-contain"
          >
            <defs>
              {/* Soft Ambient Radiant Sun Glow */}
              <radialGradient id="toriiSunGlow" cx="600" cy="330" r="280" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#DC2626" stopOpacity="0.25" />
                <stop offset="45%" stopColor="#EA580C" stopOpacity="0.10" />
                <stop offset="75%" stopColor="#F59E0B" stopOpacity="0.03" />
                <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
              </radialGradient>

              {/* Watercolor Hinomaru Sun Wash Gradient (Light Mode) */}
              <radialGradient id="toriiSunWash" cx="600" cy="330" r="130" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#DC2626" stopOpacity="0.55" />
                <stop offset="70%" stopColor="#B91C1C" stopOpacity="0.40" />
                <stop offset="95%" stopColor="#991B1B" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#7F1D1D" stopOpacity="0.05" />
              </radialGradient>

              {/* Dark Mode Luminous Sun Glow */}
              <radialGradient id="toriiDarkSunWash" cx="600" cy="330" r="130" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#EF4444" stopOpacity="0.65" />
                <stop offset="65%" stopColor="#DC2626" stopOpacity="0.45" />
                <stop offset="90%" stopColor="#B91C1C" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#991B1B" stopOpacity="0.08" />
              </radialGradient>
            </defs>

            {/* Ambient Sun Glow */}
            <circle cx="600" cy="330" r="260" fill="url(#toriiSunGlow)" />

            {/* Hinomaru Sun Disk (Rising Sun Motif Behind Torii Portal) */}
            <circle
              cx="600"
              cy="330"
              r="125"
              fill="url(#toriiSunWash)"
              className="dark:hidden"
            />
            <circle
              cx="600"
              cy="330"
              r="125"
              fill="url(#toriiDarkSunWash)"
              className="hidden dark:block"
            />
            <circle
              cx="600"
              cy="330"
              r="125"
              stroke="#DC2626"
              strokeWidth="1.2"
              strokeDasharray="4 2"
              className="opacity-30 dark:opacity-50"
            />

            {/* Radiant Etched Sun Rays Expanding Across Sky */}
            <g className="text-slate-800/25 dark:text-stone-300/30">
              <line x1="470" y1="325" x2="150" y2="305" stroke="currentColor" strokeWidth="1.2" opacity="0.5" />
              <line x1="475" y1="300" x2="180" y2="215" stroke="currentColor" strokeWidth="1.2" opacity="0.5" />
              <line x1="490" y1="275" x2="230" y2="135" stroke="currentColor" strokeWidth="1.2" opacity="0.5" />
              <line x1="512" y1="255" x2="310" y2="65" stroke="currentColor" strokeWidth="1.2" opacity="0.5" />
              <line x1="542" y1="238" x2="410" y2="15" stroke="currentColor" strokeWidth="1.2" opacity="0.5" />
              <line x1="578" y1="228" x2="520" y2="-15" stroke="currentColor" strokeWidth="1.2" opacity="0.5" />
              <line x1="622" y1="228" x2="680" y2="-15" stroke="currentColor" strokeWidth="1.2" opacity="0.5" />
              <line x1="658" y1="238" x2="790" y2="15" stroke="currentColor" strokeWidth="1.2" opacity="0.5" />
              <line x1="688" y1="255" x2="890" y2="65" stroke="currentColor" strokeWidth="1.2" opacity="0.5" />
              <line x1="710" y1="275" x2="970" y2="135" stroke="currentColor" strokeWidth="1.2" opacity="0.5" />
              <line x1="725" y1="300" x2="1020" y2="215" stroke="currentColor" strokeWidth="1.2" opacity="0.5" />
              <line x1="730" y1="325" x2="1050" y2="305" stroke="currentColor" strokeWidth="1.2" opacity="0.5" />
            </g>

            {/* Distant Mountain Ridges */}
            <g className="text-slate-800/20 dark:text-stone-300/25">
              <path
                d="M 40 560 Q 180 505 320 540 Q 420 520 520 558"
                stroke="currentColor"
                strokeWidth="1.4"
                fill="none"
              />
              <path
                d="M 680 558 Q 780 515 920 535 Q 1060 495 1160 560"
                stroke="currentColor"
                strokeWidth="1.4"
                fill="none"
              />
            </g>

            {/* Serene Water Ripples (Sazanami 漣) */}
            <g className="text-slate-800/30 dark:text-stone-300/35">
              <path d="M 280 580 Q 600 584 920 580" stroke="currentColor" strokeWidth="1.2" opacity="0.4" fill="none" strokeLinecap="round" />
              <path d="M 220 600 Q 600 605 980 600" stroke="currentColor" strokeWidth="1.4" opacity="0.45" fill="none" strokeLinecap="round" />
              <path d="M 180 625 Q 600 630 1020 625" stroke="currentColor" strokeWidth="1.5" opacity="0.45" fill="none" strokeLinecap="round" />
              <path d="M 240 655 Q 600 660 960 655" stroke="currentColor" strokeWidth="1.3" opacity="0.35" fill="none" strokeLinecap="round" />
              <path d="M 190 690 Q 600 695 1010 690" stroke="currentColor" strokeWidth="1.4" opacity="0.3" fill="none" strokeLinecap="round" />
              <path d="M 310 730 Q 600 735 890 730" stroke="currentColor" strokeWidth="1.1" opacity="0.25" fill="none" strokeLinecap="round" />
            </g>

            {/* Soft Vermilion Reflection on Water */}
            <g>
              <ellipse cx="600" cy="585" rx="80" ry="4.5" fill="url(#toriiSunWash)" opacity="0.3" />
              <ellipse cx="600" cy="610" rx="95" ry="5.0" fill="url(#toriiSunWash)" opacity="0.32" />
              <ellipse cx="600" cy="640" rx="75" ry="4.0" fill="url(#toriiSunWash)" opacity="0.25" />
              <ellipse cx="600" cy="675" rx="55" ry="3.0" fill="url(#toriiSunWash)" opacity="0.2" />
            </g>
          </svg>
        </div>

        {/* --- Foreground Realistic 3D Torii Structure Layer --- */}
        <div
          className="absolute left-1/2 -translate-x-1/2 top-[12%] w-[58%] sm:w-[50%] md:w-[46%] lg:w-[42%] max-w-[490px] aspect-[513/537] will-change-transform transition-transform duration-75 ease-out"
          style={{
            transform: isClient
              ? `translate3d(-50%, -${parallaxToriiY}px, 0)`
              : "translate3d(-50%, 0, 0)",
          }}
        >
          {/* Subtle Ambient Backlight Glow Behind 3D Torii */}
          <div className="absolute inset-0 -inset-x-8 rounded-full bg-gradient-to-t from-red-600/15 via-amber-500/10 to-transparent blur-2xl opacity-60 dark:opacity-75 -z-10" />

          {/* 3D Realistic Isolated Ryōbu Torii Gate Asset */}
          <div className="relative w-full h-full drop-shadow-[0_12px_24px_rgba(0,0,0,0.18)] dark:drop-shadow-[0_16px_32px_rgba(220,38,38,0.22)]">
            <Image
              src="/images/japanese-theme/torii-3d-realistic.webp"
              alt="Authentic 3D Japanese Ryōbu Torii Gate"
              fill
              priority
              className="object-contain object-bottom transition-opacity duration-500"
              sizes="(max-width: 768px) 60vw, 490px"
            />
          </div>

          {/* Base Grounding Water Ripple Shadows beneath Stone Pedestals */}
          <div className="absolute -bottom-2 inset-x-4 h-6 flex justify-between items-center opacity-40 dark:opacity-60 px-6">
            {/* Left pedestal shadow */}
            <div className="w-20 h-3 rounded-full bg-slate-900/40 dark:bg-black/80 blur-xs" />
            {/* Right pedestal shadow */}
            <div className="w-20 h-3 rounded-full bg-slate-900/40 dark:bg-black/80 blur-xs" />
          </div>
        </div>

      </div>

      {/* 3. Soft Lateral Feathering Gradients (Preserves clean contrast on page sides) */}
      <div className="absolute inset-y-0 left-0 w-8 sm:w-16 bg-gradient-to-r from-[var(--background)]/40 to-transparent" />
      <div className="absolute inset-y-0 right-0 w-8 sm:w-16 bg-gradient-to-l from-[var(--background)]/40 to-transparent" />
    </div>
  );
}
