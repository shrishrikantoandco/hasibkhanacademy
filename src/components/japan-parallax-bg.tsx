"use client";

import React, { useEffect, useRef } from "react";

interface JapanParallaxBgProps {
  className?: string;
}

export function JapanParallaxBg({ className = "" }: JapanParallaxBgProps) {
  // Target coordinates (-1 to +1 normalized from viewport center)
  const targetX = useRef(0);
  const targetY = useRef(0);
  const currentX = useRef(0);
  const currentY = useRef(0);
  const animFrameId = useRef<number | null>(null);

  // References to animated layers
  const toriiRef = useRef<HTMLDivElement>(null);
  const torii1Ref = useRef<HTMLDivElement>(null);
  const torii2Ref = useRef<HTMLDivElement>(null);
  const torii3Ref = useRef<HTMLDivElement>(null);
  const linkLeftRef = useRef<HTMLDivElement>(null);
  const linkRightRef = useRef<HTMLDivElement>(null);
  const linkLeftBackRef = useRef<HTMLDivElement>(null);
  const linkRightBackRef = useRef<HTMLDivElement>(null);
  const pontoonBoxRef = useRef<HTMLDivElement>(null);
  const hillLeftRef = useRef<HTMLDivElement>(null);
  const hillRightRef = useRef<HTMLDivElement>(null);
  const mtFujiRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Check user preference for reduced motion
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    const handleMouseMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      targetX.current = Math.max(-1, Math.min(1, nx));
      targetY.current = Math.max(-1, Math.min(1, ny));
    };

    // Mobile gyroscope orientation tilt
    const handleDeviceOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma !== null && e.beta !== null) {
        const nx = Math.max(-1, Math.min(1, e.gamma / 25));
        const ny = Math.max(-1, Math.min(1, (e.beta - 45) / 25));
        targetX.current = nx;
        targetY.current = ny;
      }
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    if (window.DeviceOrientationEvent) {
      window.addEventListener("deviceorientation", handleDeviceOrientation, { passive: true });
    }

    const startTime = performance.now();

    const loop = () => {
      const elapsed = (performance.now() - startTime) / 1000;

      // Gentle ambient wave motion for idle or touchscreens
      const ambientX = Math.sin(elapsed * 0.45) * 0.04;
      const ambientY = Math.cos(elapsed * 0.35) * 0.03;

      const destX = targetX.current + ambientX;
      const destY = targetY.current + ambientY;

      // Smooth lerp (0.04 factor creates luxurious momentum matching Webflow IX2 99% smoothing)
      currentX.current += (destX - currentX.current) * 0.04;
      currentY.current += (destY - currentY.current) * 0.04;

      const x = currentX.current;
      const y = currentY.current;

      // Webflow exact parallax keyframe formulas:
      if (toriiRef.current) {
        toriiRef.current.style.transform = `translate3d(${-x * 10}%, ${y * 12}px, 0)`;
      }

      if (torii1Ref.current) {
        torii1Ref.current.style.transform = `translate3d(${x * 3}%, 0, 0)`;
      }

      if (torii2Ref.current) {
        torii2Ref.current.style.transform = `translate3d(${x * 5}%, 0, 0)`;
      }

      if (torii3Ref.current) {
        torii3Ref.current.style.transform = `translate3d(${x * 15}%, 0, 0)`;
      }

      if (linkLeftRef.current) {
        const scaleX = 1 + x * 0.25;
        linkLeftRef.current.style.transform = `translate3d(${x * 35}%, 0, 0) scale3d(${scaleX}, 1, 1)`;
      }

      if (linkRightRef.current) {
        const scaleX = 1 - x * 0.15;
        linkRightRef.current.style.transform = `translate3d(${x * 35}%, 0, 0) scale3d(${scaleX}, 1, 1)`;
      }

      if (linkLeftBackRef.current) {
        const scaleX = 1 + x * 0.25;
        linkLeftBackRef.current.style.transform = `translate3d(${x * 55}%, 0, 0) scale3d(${scaleX}, 1, 1)`;
      }

      if (linkRightBackRef.current) {
        const scaleX = 1 - x * 0.15;
        linkRightBackRef.current.style.transform = `translate3d(${x * 50}%, 0, 0) scale3d(${scaleX}, 1, 1)`;
      }

      if (pontoonBoxRef.current) {
        pontoonBoxRef.current.style.transform = `translate3d(0, 0, 0) rotateY(${-x * 10}deg)`;
      }

      if (hillLeftRef.current) {
        hillLeftRef.current.style.transform = `translate3d(${-x * 1}%, ${y * 6}px, 0)`;
      }

      if (hillRightRef.current) {
        hillRightRef.current.style.transform = `translate3d(${-x * 1}%, ${y * 6}px, 0)`;
      }

      if (mtFujiRef.current) {
        mtFujiRef.current.style.transform = `translate3d(${-x * 0.8}%, ${y * 4}px, 0)`;
      }

      animFrameId.current = requestAnimationFrame(loop);
    };

    animFrameId.current = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      if (window.DeviceOrientationEvent) {
        window.removeEventListener("deviceorientation", handleDeviceOrientation);
      }
      if (animFrameId.current) {
        cancelAnimationFrame(animFrameId.current);
      }
    };
  }, []);

  return (
    <div
      className={`absolute inset-0 pointer-events-none select-none overflow-hidden z-0 ${className}`}
      aria-hidden="true"
    >
      {/* =========================================================================
          BASE CANVAS: Native theme background
          ========================================================================= */}
      <div className="absolute inset-0 bg-[var(--background)] transition-colors duration-700" />

      {/* =========================================================================
          1. AUTHENTIC JAPANESE WASHI PAPER TEXTURE
          Natural mulberry fiber texture: multiply in Light, soft overlay in Dark
          ========================================================================= */}
      <div
        className="absolute inset-0 opacity-55 dark:opacity-20 mix-blend-multiply dark:mix-blend-overlay transition-opacity duration-700 pointer-events-none"
        style={{
          backgroundImage: 'url("/japan-hero/background-texture.jpg")',
          backgroundPosition: "50% 50%",
          backgroundRepeat: "repeat",
          backgroundSize: "600px auto",
        }}
      />

      {/* =========================================================================
          2. THE PARALLAX SCENERY
          ========================================================================= */}
      <div className="absolute inset-0 overflow-hidden">
        {/* SKY: Warm Edo-period Woodblock sky (Light) vs Deep midnight twilight in Dark Mode */}
        <div
          className="absolute inset-0 transition-all duration-700 opacity-90 dark:opacity-25 dark:brightness-50 dark:contrast-125"
          style={{
            backgroundImage: 'url("/japan-hero/sky.jpg")',
            backgroundPosition: "50% 0",
            backgroundSize: "100% 100%",
            inset: "0% -1.5% 50%",
            filter: "sepia(22%) saturate(85%) contrast(105%) brightness(102%)",
          }}
        />
        {/* Dark Mode Twilight / Night Sky Gradient Overlay */}
        <div
          className="absolute inset-0 opacity-0 dark:opacity-100 transition-opacity duration-700 pointer-events-none"
          style={{
            background: "linear-gradient(to bottom, #080B12 0%, #0F1420 50%, #141312 100%)",
            inset: "0% -1.5% 50%",
          }}
        />

        {/* AMBIENT LIGHT FLARE: Warm Golden Sun (Light) vs Silver Lunar Beam (Dark) */}
        <div
          className="absolute transition-all duration-700"
          style={{
            width: "100vh",
            inset: "0% 0% 0% auto",
          }}
        >
          {/* Light Mode Sun Flare */}
          <div
            className="w-full h-full dark:opacity-0 transition-opacity duration-700"
            style={{
              backgroundImage: "linear-gradient(45deg, transparent 45%, rgba(255, 250, 235, 0.8) 100%)",
            }}
          />
          {/* Dark Mode Moon Flare */}
          <div
            className="w-full h-full opacity-0 dark:opacity-100 transition-opacity duration-700"
            style={{
              backgroundImage: "linear-gradient(45deg, transparent 40%, rgba(147, 197, 253, 0.15) 100%)",
            }}
          />
        </div>

        {/* MOUNT FUJI: Sunlit Snowy Peak (Light) vs Moonlit Silhouette (Dark) */}
        <div
          ref={mtFujiRef}
          className="absolute will-change-transform transition-[filter] duration-700 dark:brightness-55 dark:contrast-125 dark:opacity-85"
          style={{
            backgroundImage: 'linear-gradient(transparent, #c8bcaf), url("/japan-hero/fuji.png")',
            backgroundPosition: "0 0, 50% 0",
            backgroundRepeat: "repeat, no-repeat",
            backgroundSize: "auto, 750px",
            inset: "38% 0% 50%",
            filter: "sepia(18%) saturate(85%)",
          }}
        />

        {/* WATER SURFACE: Indigo Lake Wash (Light) vs Dark Reflective Moonlit Lake (Dark) */}
        <div
          className="absolute transition-[filter] duration-700 dark:brightness-35 dark:contrast-130 dark:opacity-85"
          style={{
            backgroundImage: 'url("/japan-hero/water.jpg")',
            backgroundPosition: "50% 100%",
            backgroundRepeat: "no-repeat",
            backgroundSize: "100% 50vh",
            inset: "0%",
            filter: "sepia(15%) saturate(88%) brightness(98%)",
          }}
        />

        {/* RIGHT MOUNTAIN: Woodblock Pine Mountain (Light) vs Night Shadow (Dark) */}
        <div
          ref={hillRightRef}
          className="absolute will-change-transform transition-[filter] duration-700 dark:brightness-30 dark:contrast-120 dark:opacity-75"
          style={{
            backgroundImage: 'url("/japan-hero/hill-right.png")',
            backgroundPosition: "100% 100%",
            backgroundRepeat: "no-repeat",
            backgroundSize: "100%",
            width: "60vw",
            height: "50vh",
            marginRight: "-1%",
            inset: "0% 0% 0% auto",
            filter: "sepia(15%) saturate(90%)",
          }}
        />

        {/* LEFT MOUNTAIN: Woodblock Pine Mountain (Light) vs Night Shadow (Dark) */}
        <div
          ref={hillLeftRef}
          className="absolute will-change-transform transition-[filter] duration-700 dark:brightness-30 dark:contrast-120 dark:opacity-75"
          style={{
            backgroundImage: 'url("/japan-hero/hill-left.png")',
            backgroundPosition: "0 100%",
            backgroundRepeat: "no-repeat",
            backgroundSize: "88%",
            width: "60vw",
            height: "50vh",
            marginTop: "10px",
            marginLeft: "-0.75%",
            top: 0,
            left: 0,
            filter: "sepia(15%) saturate(90%)",
          }}
        />

        {/* DISTANT FOG: Light Warm Mist vs Dark Night Fog */}
        <div
          className="absolute transition-all duration-700 dark:opacity-60"
          style={{
            backgroundImage: "linear-gradient(transparent, #b3a398)",
            inset: "40% 0% 50%",
          }}
        />
        <div
          className="absolute opacity-0 dark:opacity-80 transition-opacity duration-700"
          style={{
            backgroundImage: "linear-gradient(transparent, #0D121B)",
            inset: "40% 0% 50%",
          }}
        />

        {/* NEAR FOG: Ivory Haze vs Indigo Night Mist */}
        <div
          className="absolute transition-all duration-700 dark:opacity-0"
          style={{
            backgroundImage: "linear-gradient(transparent, rgba(191, 169, 153, 0.75) 50%, transparent)",
            inset: "40% 0% 33%",
          }}
        />
        <div
          className="absolute opacity-0 dark:opacity-80 transition-opacity duration-700"
          style={{
            backgroundImage: "linear-gradient(transparent, rgba(14, 20, 32, 0.85) 50%, transparent)",
            inset: "40% 0% 33%",
          }}
        />

        {/* =========================================================================
            3. 3D TORII GATE COMPLEX (With 3D Pontoon Walkway)
            Iconic vermilion red is preserved, illuminated for day or night!
            ========================================================================= */}
        <div
          ref={toriiRef}
          className="torii-container flex items-center justify-center absolute will-change-transform transition-[filter] duration-700 dark:brightness-85 dark:contrast-115"
          style={{
            width: "100vh",
            height: "100vh",
            marginTop: "-41vh",
            marginLeft: "-50vh",
            inset: "50% 0% 0% 50%",
          }}
        >
          {/* Torii Gate 3 (Back) */}
          <div
            ref={torii3Ref}
            className="absolute will-change-transform"
            style={{
              backgroundImage: 'url("/japan-hero/torii-back.png")',
              backgroundPosition: "50%",
              backgroundRepeat: "no-repeat",
              backgroundSize: "95%",
              width: "40%",
              height: "40%",
              marginTop: "-14%",
              marginLeft: "-20%",
              inset: "50% auto auto 50%",
            }}
          />

          {/* Right Back Link */}
          <div
            ref={linkRightBackRef}
            className="absolute will-change-transform"
            style={{
              backgroundImage: 'url("/japan-hero/torii-link-right.png")',
              backgroundPosition: "50%",
              backgroundRepeat: "no-repeat",
              backgroundSize: "70%",
              width: "10%",
              height: "10%",
              top: "35%",
              left: "auto",
              right: "24.5%",
            }}
          />

          {/* Left Back Link */}
          <div
            ref={linkLeftBackRef}
            className="absolute will-change-transform"
            style={{
              backgroundImage: 'url("/japan-hero/torii-link-left.png")',
              backgroundPosition: "50%",
              backgroundRepeat: "no-repeat",
              backgroundSize: "71%",
              width: "10%",
              height: "10%",
              top: "35%",
              left: "25%",
              right: "auto",
            }}
          />

          {/* Torii Gate 2 (Middle) */}
          <div
            ref={torii2Ref}
            className="absolute will-change-transform"
            style={{
              backgroundImage: 'url("/japan-hero/torii-main.png")',
              backgroundPosition: "50% 0",
              backgroundRepeat: "no-repeat",
              backgroundSize: "100%",
              inset: "0% 5% 0% 6%",
            }}
          />

          {/* Left Front Link */}
          <div
            ref={linkLeftRef}
            className="absolute will-change-transform"
            style={{
              backgroundImage: 'url("/japan-hero/torii-link-left.png")',
              backgroundPosition: "50%",
              backgroundRepeat: "no-repeat",
              backgroundSize: "90%",
              width: "10%",
              height: "10%",
              top: "33.5%",
              bottom: "auto",
              right: "71.75%",
            }}
          />

          {/* Right Front Link */}
          <div
            ref={linkRightRef}
            className="absolute will-change-transform"
            style={{
              backgroundImage: 'url("/japan-hero/torii-link-right.png")',
              backgroundPosition: "50%",
              backgroundRepeat: "no-repeat",
              backgroundSize: "90%",
              width: "10%",
              height: "10%",
              top: "33.5%",
              bottom: "auto",
              left: "72.55%",
            }}
          />

          {/* Torii Gate 1 (Front Arch) */}
          <div
            ref={torii1Ref}
            className="absolute will-change-transform"
            style={{
              backgroundImage: 'url("/japan-hero/torii-front.png")',
              backgroundPosition: "50% 83%",
              backgroundRepeat: "no-repeat",
              backgroundSize: "100%",
              width: "81%",
              height: "100%",
              marginLeft: "-40%",
              inset: "0% auto auto 50%",
            }}
          />

          {/* 3D Perspective Floating Wooden Pontoon Bridge */}
          <div
            ref={pontoonBoxRef}
            className="absolute will-change-transform"
            style={{
              perspective: "500px",
              transformStyle: "preserve-3d",
              inset: "0%",
            }}
          >
            <div
              className="absolute will-change-transform"
              style={{
                transformStyle: "preserve-3d",
                backgroundImage: 'url("/japan-hero/pontoon.png")',
                backgroundPosition: "50% 0",
                backgroundRepeat: "no-repeat",
                backgroundSize: "cover",
                inset: "60% 30% 0% 35%",
                transform: "rotateX(75deg)",
              }}
            />
          </div>
        </div>

        {/* FOREGROUND ATMOSPHERIC FOG */}
        <div
          className="absolute transition-all duration-700 dark:opacity-0"
          style={{
            backgroundImage: "linear-gradient(transparent, transparent 40%, rgba(179, 143, 125, 0.45))",
            inset: "50% 0% 0%",
          }}
        />
        <div
          className="absolute opacity-0 dark:opacity-75 transition-opacity duration-700"
          style={{
            backgroundImage: "linear-gradient(transparent, transparent 35%, rgba(16, 20, 29, 0.75))",
            inset: "50% 0% 0%",
          }}
        />


      </div>

      {/* =========================================================================
          4. THEME-AWARE CALIBRATED COLOR OVERLAY
          Delicate blur and tint preserves vivid 3D parallax depth while keeping text
          100% WCAG AAA compliant in both Light and Dark themes.
          ========================================================================= */}
      <div className="absolute inset-0 pointer-events-none transition-colors duration-700 bg-[var(--background)]/35 dark:bg-[var(--background)]/50 backdrop-blur-[1.5px]" />

      {/* Traditional Japanese Mist Fade into the page canvas */}
      <div className="absolute inset-x-0 bottom-0 h-44 sm:h-64 bg-gradient-to-t from-[var(--background)] via-[var(--background)]/80 to-transparent pointer-events-none z-10" />

      {/* Soft side edge vignetting to frame the ceremonial gateway */}
      <div className="absolute inset-y-0 left-0 w-16 sm:w-36 bg-gradient-to-r from-[var(--background)]/50 to-transparent pointer-events-none z-10" />
      <div className="absolute inset-y-0 right-0 w-16 sm:w-36 bg-gradient-to-l from-[var(--background)]/50 to-transparent pointer-events-none z-10" />

      {/* Responsive mobile scaling */}
      <style jsx>{`
        @media (max-width: 991px) {
          .torii-container {
            width: 110vw !important;
            height: 110vw !important;
            margin-top: -35vh !important;
            margin-left: -55vw !important;
            top: 50vh !important;
          }
        }
      `}</style>
    </div>
  );
}
