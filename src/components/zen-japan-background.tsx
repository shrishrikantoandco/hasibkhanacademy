"use client";

import React, { useEffect, useRef } from "react";

interface ZenJapanBackgroundProps {
  className?: string;
}

interface BlossomParticle {
  x: number;
  y: number;
  size: number;
  speedX: number;
  speedY: number;
  rotation: number;
  rotationSpeed: number;
  opacity: number;
  flip: number;
  flipSpeed: number;
  isFlower: boolean;
}

export function ZenJapanBackground({ className = "" }: ZenJapanBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const targetX = useRef(0);
  const targetY = useRef(0);
  const currentX = useRef(0);
  const currentY = useRef(0);
  const animFrameId = useRef<number | null>(null);

  const sceneryRef = useRef<HTMLDivElement>(null);
  const sunRef = useRef<HTMLDivElement>(null);

  // 1. Mouse & Gyro Parallax Tracking
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    const handleMouseMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      targetX.current = Math.max(-1, Math.min(1, nx));
      targetY.current = Math.max(-1, Math.min(1, ny));
    };

    const handleDeviceOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma !== null && e.beta !== null) {
        targetX.current = Math.max(-1, Math.min(1, e.gamma / 30));
        targetY.current = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
      }
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    if (window.DeviceOrientationEvent) {
      window.addEventListener("deviceorientation", handleDeviceOrientation, { passive: true });
    }

    const loop = () => {
      currentX.current += (targetX.current - currentX.current) * 0.04;
      currentY.current += (targetY.current - currentY.current) * 0.04;

      const x = currentX.current;
      const y = currentY.current;

      if (sceneryRef.current) {
        sceneryRef.current.style.transform = `translate3d(${x * 9}px, ${y * 6}px, 0)`;
      }

      if (sunRef.current) {
        sunRef.current.style.transform = `translate3d(${x * -6}px, ${y * -4}px, 0)`;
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

  // 2. Interactive Sakura (Cherry Blossom) Petals & Flowers Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener("resize", handleResize);

    // Pool of authentic Japanese cherry blossom petals and full 5-petal flowers
    const PARTICLE_COUNT = 28;
    const particles: BlossomParticle[] = [];

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 7 + 7,
        speedX: Math.random() * 0.7 + 0.4,
        speedY: Math.random() * 0.9 + 0.5,
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 1.5,
        opacity: Math.random() * 0.35 + 0.3,
        flip: Math.random(),
        flipSpeed: Math.random() * 0.025 + 0.015,
        // ~25% full cherry blossom flower, ~75% single slender elongated petal
        isFlower: Math.random() < 0.25,
      });
    }

    let animationId: number;

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Detect dark mode
      const isDark = document.documentElement.classList.contains("dark");
      const windInfluence = targetX.current * 0.6;

      particles.forEach((p) => {
        p.x += p.speedX + windInfluence;
        p.y += p.speedY;
        p.rotation += p.rotationSpeed;
        p.flip += p.flipSpeed;

        // Wrap around viewport boundaries
        if (p.y > height + 25) {
          p.y = -25;
          p.x = Math.random() * width;
        }
        if (p.x > width + 25) {
          p.x = -25;
        } else if (p.x < -25) {
          p.x = width + 25;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.scale(Math.sin(p.flip), 1);

        const fillAlpha = isDark ? p.opacity * 0.85 : p.opacity * 0.75;
        const color = isDark
          ? `rgba(240, 85, 105, ${fillAlpha})`
          : `rgba(205, 45, 75, ${fillAlpha})`;

        if (p.isFlower) {
          // Draw Authentic 5-Petal Japanese Cherry Blossom Flower (桜の花)
          const petalRadius = p.size * 0.65;
          for (let k = 0; k < 5; k++) {
            const angle = (k * Math.PI * 2) / 5;
            ctx.save();
            ctx.rotate(angle);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.bezierCurveTo(
              petalRadius * 0.45,
              -petalRadius * 0.4,
              petalRadius * 0.4,
              -petalRadius * 0.95,
              0,
              -petalRadius * 1.05
            );
            ctx.bezierCurveTo(
              -petalRadius * 0.4,
              -petalRadius * 0.95,
              -petalRadius * 0.45,
              -petalRadius * 0.4,
              0,
              0
            );
            ctx.fillStyle = color;
            ctx.fill();
            ctx.restore();
          }

          // Center delicate pistil/stamen
          ctx.beginPath();
          ctx.arc(0, 0, petalRadius * 0.22, 0, Math.PI * 2);
          ctx.fillStyle = isDark ? "rgba(255, 215, 220, 0.7)" : "rgba(188, 0, 45, 0.45)";
          ctx.fill();
        } else {
          // Draw Authentic Elongated Cherry Blossom Petal (NO heart lobes)
          const pw = p.size * 0.5;
          const ph = p.size * 1.35;

          ctx.beginPath();
          // Stem base point
          ctx.moveTo(0, ph * 0.5);
          // Right gentle curved flank
          ctx.bezierCurveTo(pw * 0.9, ph * 0.2, pw * 1.05, -ph * 0.25, pw * 0.35, -ph * 0.48);
          // Subtle tip curve (not a deep heart cleft)
          ctx.quadraticCurveTo(0, -ph * 0.42, -pw * 0.35, -ph * 0.48);
          // Left gentle curved flank down to stem base
          ctx.bezierCurveTo(-pw * 1.05, -ph * 0.25, -pw * 0.9, ph * 0.2, 0, ph * 0.5);
          ctx.closePath();

          ctx.fillStyle = color;
          ctx.fill();
        }

        ctx.restore();
      });

      animationId = requestAnimationFrame(render);
    };

    animationId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animationId);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 pointer-events-none select-none overflow-hidden z-0 ${className}`}
    >
      {/* 1. Subtle Zen Ambient Radiant Sun (Hinomaru / Enso Disc) */}
      <div
        ref={sunRef}
        className="absolute top-10 sm:top-14 right-[6%] sm:right-[12%] w-60 h-60 sm:w-80 sm:h-80 rounded-full pointer-events-none will-change-transform transition-transform duration-100 ease-out"
      >
        <div className="w-full h-full rounded-full bg-gradient-to-br from-[var(--primary)]/15 via-[var(--primary)]/5 to-transparent blur-2xl dark:from-[var(--primary)]/20 dark:via-[var(--primary)]/5 dark:to-transparent" />
        <div className="absolute inset-8 rounded-full bg-[var(--primary)]/10 dark:bg-[var(--primary)]/15 blur-xl" />
        <div className="absolute inset-14 rounded-full border border-[var(--primary)]/20 dark:border-[var(--primary)]/30 opacity-70" />
      </div>

      {/* 2. Minimalist Japanese Architectural Structure + Mount Fuji (Clean Zen Vector Lines) */}
      <div
        ref={sceneryRef}
        className="absolute bottom-0 right-0 sm:right-6 lg:right-12 w-full max-w-4xl h-72 sm:h-96 pointer-events-none will-change-transform transition-transform duration-100 ease-out opacity-25 dark:opacity-30"
      >
        <svg
          viewBox="0 0 1000 400"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full object-contain object-bottom"
        >
          <defs>
            {/* Fuji mountain gradient */}
            <linearGradient id="zenFujiGrad" x1="650" y1="60" x2="650" y2="400" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.08" />
              <stop offset="60%" stopColor="var(--foreground)" stopOpacity="0.04" />
              <stop offset="100%" stopColor="var(--background)" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="zenStroke" x1="500" y1="40" x2="500" y2="400" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.4" />
              <stop offset="65%" stopColor="var(--border)" stopOpacity="0.3" />
              <stop offset="100%" stopColor="var(--border)" stopOpacity="0.05" />
            </linearGradient>

            {/* Structure subtle fill */}
            <linearGradient id="zenStructureFill" x1="200" y1="120" x2="200" y2="400" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.06" />
              <stop offset="100%" stopColor="var(--background)" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* =========================================================================
              A. MOUNT FUJI BACKGROUND SILHOUETTE
              ========================================================================= */}
          <path
            d="M 380 400 C 510 330 590 220 625 90 L 675 90 C 710 220 790 330 920 400 Z"
            fill="url(#zenFujiGrad)"
            stroke="url(#zenStroke)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Snowy Peak Ridge Lines */}
          <path
            d="M 625 90 L 638 120 L 648 110 L 656 125 L 666 114 L 675 90"
            fill="none"
            stroke="var(--primary)"
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />

          {/* =========================================================================
              B. MINIMALIST JAPANESE ARCHITECTURAL STRUCTURE:
                 Classical Torii Gate & Pagoda Pavilion in Understated Zen Lines
              ========================================================================= */}
          
          {/* 1. Torii Gate (Left-Midground Gateway) */}
          <g className="torii-structure" stroke="url(#zenStroke)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            {/* Upper curved lintel (Kasagi / 笠木) with upturned tips */}
            <path d="M 120 185 Q 210 178 300 185 L 305 178 Q 210 170 115 178 Z" fill="url(#zenStructureFill)" />
            {/* Secondary tie beam (Shimaki & Nuki / 貫) */}
            <path d="M 132 196 L 288 196" strokeWidth="2" />
            <path d="M 138 214 L 282 214" strokeWidth="1.8" />
            {/* Tablet plaque in center (Gakuzuka / 額束) */}
            <rect x="204" y="196" width="12" height="18" fill="var(--primary)" fillOpacity="0.15" stroke="var(--primary)" strokeWidth="1" strokeOpacity="0.4" />
            {/* Two Main Pillars (Hashira / 柱) with slight inward taper */}
            <line x1="160" y1="196" x2="155" y2="390" strokeWidth="2.5" />
            <line x1="260" y1="196" x2="265" y2="390" strokeWidth="2.5" />
            {/* Stone Pedestal Bases (Daiishi / 台石) */}
            <rect x="148" y="385" width="14" height="10" rx="1.5" fill="var(--border)" fillOpacity="0.3" stroke="var(--border)" strokeWidth="1" />
            <rect x="258" y="385" width="14" height="10" rx="1.5" fill="var(--border)" fillOpacity="0.3" stroke="var(--border)" strokeWidth="1" />
          </g>

          {/* 2. Classical Japanese Pagoda Silhouette (Five-Story / 五重塔) in distance */}
          <g className="pagoda-structure" stroke="var(--border)" strokeWidth="1.2" strokeOpacity="0.3" strokeLinecap="round" strokeLinejoin="round">
            {/* Spire / Sōrin (相輪) */}
            <line x1="88" y1="120" x2="88" y2="160" strokeWidth="1.5" stroke="var(--primary)" strokeOpacity="0.35" />
            <circle cx="88" cy="125" r="2.5" stroke="var(--primary)" strokeOpacity="0.35" />
            <circle cx="88" cy="133" r="2" stroke="var(--primary)" strokeOpacity="0.3" />
            <circle cx="88" cy="141" r="1.5" stroke="var(--primary)" strokeOpacity="0.3" />

            {/* Roof 1 (Top) */}
            <path d="M 72 165 Q 88 160 104 165" />
            <rect x="79" y="165" width="18" height="12" fill="none" />
            {/* Roof 2 */}
            <path d="M 67 182 Q 88 176 109 182" />
            <rect x="77" y="182" width="22" height="14" fill="none" />
            {/* Roof 3 */}
            <path d="M 62 202 Q 88 195 114 202" />
            <rect x="74" y="202" width="28" height="16" fill="none" />
            {/* Roof 4 */}
            <path d="M 57 225 Q 88 217 119 225" />
            <rect x="71" y="225" width="34" height="18" fill="none" />
            {/* Roof 5 (Base) */}
            <path d="M 52 250 Q 88 241 124 250" />
            <rect x="68" y="250" width="40" height="24" fill="none" />
          </g>

          {/* =========================================================================
              C. ZEN WATER RIPPLES & MIST LINES
              ========================================================================= */}
          {/* Subtle Horizontal Zen Mist Lines */}
          <line x1="40" y1="360" x2="380" y2="360" stroke="var(--border)" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="6 8" />
          <line x1="320" y1="375" x2="680" y2="375" stroke="var(--border)" strokeOpacity="0.3" strokeWidth="1" strokeDasharray="8 10" />
          <line x1="720" y1="385" x2="960" y2="385" stroke="var(--border)" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="6 8" />

          {/* Subtle concentric water ripple arcs under the Torii */}
          <path d="M 180 395 C 195 392 225 392 240 395" stroke="var(--primary)" strokeOpacity="0.25" strokeWidth="1" />
          <path d="M 165 398 C 190 394 230 394 255 398" stroke="var(--primary)" strokeOpacity="0.15" strokeWidth="1" />
        </svg>
      </div>

      {/* 3. Interactive Falling Cherry Blossom (Petals & Flowers) Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 pointer-events-none select-none w-full h-full"
      />

      {/* 4. Elegant Subtle Bottom Fade into Page Background */}
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[var(--background)] to-transparent pointer-events-none" />
    </div>
  );
}
