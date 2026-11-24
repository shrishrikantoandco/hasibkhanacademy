"use client";

import React, { useEffect, useRef } from "react";

interface ZenJapanBackgroundProps {
  className?: string;
}

interface Petal {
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
}

export function ZenJapanBackground({ className = "" }: ZenJapanBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const targetX = useRef(0);
  const targetY = useRef(0);
  const currentX = useRef(0);
  const currentY = useRef(0);
  const animFrameId = useRef<number | null>(null);

  const fujiRef = useRef<HTMLDivElement>(null);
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

      if (fujiRef.current) {
        fujiRef.current.style.transform = `translate3d(${x * 8}px, ${y * 5}px, 0)`;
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

  // 2. Interactive Sakura (Cherry Blossom) Petals Canvas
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

    // Initial Petals pool (low count: 26 petals for exquisite minimalism)
    const PETAL_COUNT = 26;
    const petals: Petal[] = [];

    for (let i = 0; i < PETAL_COUNT; i++) {
      petals.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 8 + 7,
        speedX: Math.random() * 0.8 + 0.4,
        speedY: Math.random() * 1.0 + 0.6,
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 1.8,
        opacity: Math.random() * 0.35 + 0.25,
        flip: Math.random(),
        flipSpeed: Math.random() * 0.03 + 0.015,
      });
    }

    let animationId: number;

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Detect dark mode from document class
      const isDark = document.documentElement.classList.contains("dark");

      // Dynamic wind based on mouse position
      const windInfluence = targetX.current * 0.6;

      petals.forEach((p) => {
        p.x += p.speedX + windInfluence;
        p.y += p.speedY;
        p.rotation += p.rotationSpeed;
        p.flip += p.flipSpeed;

        // Wrap around boundaries
        if (p.y > height + 20) {
          p.y = -20;
          p.x = Math.random() * width;
        }
        if (p.x > width + 20) {
          p.x = -20;
        } else if (p.x < -20) {
          p.x = width + 20;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.scale(Math.sin(p.flip), 1);

        // Petal shape path (traditional notched Japanese sakura petal)
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(p.size / 2, -p.size / 2, p.size, -p.size / 4, p.size, p.size / 2);
        ctx.bezierCurveTo(p.size, p.size, p.size / 4, p.size * 1.2, 0, p.size * 1.5);
        ctx.bezierCurveTo(-p.size / 4, p.size * 1.2, -p.size, p.size, -p.size, p.size / 2);
        ctx.bezierCurveTo(-p.size, -p.size / 4, -p.size / 2, -p.size / 2, 0, 0);

        // Theme-aware petal color
        if (isDark) {
          ctx.fillStyle = `rgba(235, 75, 95, ${p.opacity * 0.9})`;
        } else {
          ctx.fillStyle = `rgba(205, 50, 75, ${p.opacity * 0.75})`;
        }

        ctx.fill();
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
      {/* 1. Subtle Zen Ambient Radiant Sun (Hinomaru / Enso) */}
      <div
        ref={sunRef}
        className="absolute top-12 sm:top-16 right-[8%] sm:right-[15%] w-64 h-64 sm:w-88 sm:h-88 rounded-full pointer-events-none will-change-transform transition-transform duration-100 ease-out"
      >
        <div className="w-full h-full rounded-full bg-gradient-to-br from-[var(--primary)]/15 via-[var(--primary)]/5 to-transparent blur-2xl dark:from-[var(--primary)]/20 dark:via-[var(--primary)]/5 dark:to-transparent" />
        {/* Soft Sun Disc Core */}
        <div className="absolute inset-8 rounded-full bg-[var(--primary)]/10 dark:bg-[var(--primary)]/15 blur-xl" />
        <div className="absolute inset-16 rounded-full border border-[var(--primary)]/20 dark:border-[var(--primary)]/30 opacity-70" />
      </div>

      {/* 2. Minimalist Mount Fuji Silhouette Vector (Clean Zen Lines) */}
      <div
        ref={fujiRef}
        className="absolute bottom-0 right-0 sm:right-6 lg:right-16 w-full max-w-3xl h-64 sm:h-80 pointer-events-none will-change-transform transition-transform duration-100 ease-out opacity-25 dark:opacity-30"
      >
        <svg
          viewBox="0 0 800 320"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full object-contain object-bottom"
        >
          {/* Subtle Mountain Gradient Fill */}
          <defs>
            <linearGradient id="fujiFill" x1="400" y1="40" x2="400" y2="320" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.08" />
              <stop offset="50%" stopColor="var(--foreground)" stopOpacity="0.05" />
              <stop offset="100%" stopColor="var(--background)" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="fujiStroke" x1="400" y1="40" x2="400" y2="320" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.35" />
              <stop offset="70%" stopColor="var(--border)" stopOpacity="0.25" />
              <stop offset="100%" stopColor="var(--border)" stopOpacity="0.05" />
            </linearGradient>
          </defs>

          {/* Mount Fuji Grand Slopes */}
          <path
            d="M 120 320 C 260 270 340 180 375 70 L 425 70 C 460 180 540 270 680 320 Z"
            fill="url(#fujiFill)"
            stroke="url(#fujiStroke)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Snowy Peak Ridge Lines */}
          <path
            d="M 375 70 L 388 98 L 398 88 L 406 102 L 416 92 L 425 70"
            fill="none"
            stroke="var(--primary)"
            strokeOpacity="0.4"
            strokeWidth="1.2"
          />

          {/* Subtle Horizontal Zen Mist Lines */}
          <line x1="80" y1="260" x2="280" y2="260" stroke="var(--border)" strokeOpacity="0.4" strokeWidth="1" strokeDasharray="6 8" />
          <line x1="520" y1="280" x2="740" y2="280" stroke="var(--border)" strokeOpacity="0.4" strokeWidth="1" strokeDasharray="8 10" />
          <line x1="220" y1="210" x2="360" y2="210" stroke="var(--border)" strokeOpacity="0.3" strokeWidth="1" strokeDasharray="4 6" />
        </svg>
      </div>

      {/* 3. Interactive Falling Sakura Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 pointer-events-none select-none w-full h-full"
      />

      {/* 4. Elegant Subtle Bottom Fade into Page Background */}
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[var(--background)] to-transparent pointer-events-none" />
    </div>
  );
}
