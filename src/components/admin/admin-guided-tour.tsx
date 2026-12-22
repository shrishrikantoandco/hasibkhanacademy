"use client";

import * as React from "react";
import { X, ChevronLeft, ChevronRight, Sparkles, Check } from "lucide-react";

export interface TourStep {
  target: string; // matches [data-tour="..."]
  titleBn: string;
  titleEn: string;
  bodyBn: string;
  bodyEn: string;
}

interface AdminGuidedTourProps {
  open: boolean;
  locale: string;
  steps: TourStep[];
  storageKey?: string;
  onStepChange?: (index: number) => void;
  onClose: (completed: boolean) => void;
}

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

const PAD = 6;
const POPOVER_WIDTH = 300;
const GAP = 12;

export function AdminGuidedTour({
  open,
  locale,
  steps,
  storageKey,
  onStepChange,
  onClose,
}: AdminGuidedTourProps) {
  const isBn = locale === "bn";
  const [stepIndex, setStepIndex] = React.useState(0);
  const [rect, setRect] = React.useState<Rect | null>(null);
  const [viewport, setViewport] = React.useState({ w: 1280, h: 800 });

  const currentStep = steps[stepIndex];

  const finish = React.useCallback(
    (completed: boolean) => {
      if (storageKey) {
        try {
          localStorage.setItem(storageKey, "1");
        } catch {
          // ignore storage errors
        }
      }
      onClose(completed);
    },
    [storageKey, onClose]
  );

  // Reset to step 0 when opened
  React.useEffect(() => {
    if (open) {
      setStepIndex(0);
    }
  }, [open]);

  // Notify parent when step changes so it can switch tabs/views
  React.useEffect(() => {
    if (!open) return;
    onStepChange?.(stepIndex);
  }, [open, stepIndex, onStepChange]);

  // Measure target element after step change / tab render / resize / scroll
  React.useEffect(() => {
    if (!open || !currentStep) return;

    let rafId = 0;
    let timerId: ReturnType<typeof setTimeout> | null = null;

    const updateRect = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
      const el = document.querySelector<HTMLElement>(`[data-tour="${currentStep.target}"]`);
      if (!el) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      setRect({
        top: Math.max(4, r.top - PAD),
        left: Math.max(4, r.left - PAD),
        width: r.width + PAD * 2,
        height: r.height + PAD * 2,
      });
    };

    // Wait briefly for parent tab switch to render, then scroll target into view
    timerId = setTimeout(() => {
      const el = document.querySelector<HTMLElement>(`[data-tour="${currentStep.target}"]`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
      }
      rafId = requestAnimationFrame(updateRect);
      setTimeout(updateRect, 220);
    }, 60);

    window.addEventListener("resize", updateRect);
    window.addEventListener("scroll", updateRect, true);
    return () => {
      if (timerId) clearTimeout(timerId);
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", updateRect);
      window.removeEventListener("scroll", updateRect, true);
    };
  }, [open, currentStep]);

  // Keyboard navigation
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        finish(false);
      } else if (e.key === "ArrowRight" || e.key === "Enter") {
        e.preventDefault();
        if (stepIndex < steps.length - 1) setStepIndex((i) => i + 1);
        else finish(true);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (stepIndex > 0) setStepIndex((i) => i - 1);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, stepIndex, steps.length, finish]);

  if (!open || !currentStep) return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;

  // Position popover safely inside viewport (prefer below target, else above, else centered)
  const popoverStyle: React.CSSProperties = (() => {
    const width = Math.min(POPOVER_WIDTH, viewport.w - 24);
    if (!rect) {
      return {
        width,
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
      };
    }

    const left = Math.min(
      Math.max(12, rect.left + rect.width / 2 - width / 2),
      viewport.w - width - 12
    );

    const spaceBelow = viewport.h - (rect.top + rect.height);
    const spaceAbove = rect.top;

    if (spaceBelow >= 210) {
      return {
        width,
        top: Math.min(rect.top + rect.height + GAP, viewport.h - 210),
        left,
      };
    }
    if (spaceAbove >= 210) {
      return {
        width,
        bottom: viewport.h - rect.top + GAP,
        left,
      };
    }
    return {
      width,
      bottom: 16,
      left,
    };
  })();

  return (
    <div
      className="fixed inset-0 z-[70]"
      onClick={(e) => {
        e.stopPropagation();
      }}
      role="presentation"
    >
      {/* Backdrop click closes tour */}
      {!rect && (
        <div
          className="absolute inset-0 bg-black/60 backdrop-blur-[1px]"
          onClick={() => finish(false)}
        />
      )}

      {/* Spotlight ring with large outer shadow creates a crisp cutout */}
      {rect && (
        <>
          <div
            className="absolute inset-0"
            onClick={() => finish(false)}
            aria-hidden="true"
          />
          <div
            className="fixed rounded-xl ring-2 ring-[var(--primary)] pointer-events-none transition-all duration-200"
            style={{
              top: rect.top,
              left: rect.left,
              width: rect.width,
              height: rect.height,
              boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.58)",
            }}
          />
        </>
      )}

      {/* Tooltip / Popover card */}
      <div
        className="fixed rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] shadow-2xl p-4 space-y-3 transition-all duration-200"
        style={popoverStyle}
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[var(--primary)]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {isBn ? "ধাপ" : "Step"} {stepIndex + 1} / {steps.length}
            </span>
          </div>
          <button
            type="button"
            onClick={() => finish(false)}
            className="p-1 rounded-lg hover:bg-[var(--surface-muted)] text-[var(--muted-foreground)]"
            aria-label={isBn ? "গাইড বন্ধ করুন" : "Close guide"}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-1">
          <h3 className="text-xs font-black text-[var(--foreground)]">
            {isBn ? currentStep.titleBn : currentStep.titleEn}
          </h3>
          <p className="text-[11px] leading-relaxed text-[var(--muted-foreground)]">
            {isBn ? currentStep.bodyBn : currentStep.bodyEn}
          </p>
        </div>

        {/* Progress dots */}
        <div className="flex items-center gap-1">
          {steps.map((s, idx) => (
            <button
              key={s.target}
              type="button"
              onClick={() => setStepIndex(idx)}
              className={`h-1.5 rounded-full transition-all ${
                idx === stepIndex
                  ? "w-5 bg-[var(--primary)]"
                  : "w-1.5 bg-[var(--border)] hover:bg-[var(--muted-foreground)]/50"
              }`}
              aria-label={`${isBn ? "ধাপ" : "Step"} ${idx + 1}`}
            />
          ))}
        </div>

        {/* Controls */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => finish(false)}
            className="text-[11px] font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          >
            {isBn ? "বাদ দিন" : "Skip"}
          </button>

          <div className="flex items-center gap-1.5">
            {!isFirst && (
              <button
                type="button"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-0.5 px-2.5 py-1.5 rounded-lg border border-[var(--border)] text-[11px] font-bold hover:bg-[var(--surface-muted)]"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                {isBn ? "পেছনে" : "Back"}
              </button>
            )}
            <button
              type="button"
              onClick={() => (isLast ? finish(true) : setStepIndex((i) => i + 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--primary)] text-white text-[11px] font-bold hover:opacity-90"
            >
              {isLast ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  {isBn ? "সম্পন্ন" : "Done"}
                </>
              ) : (
                <>
                  {isBn ? "পরবর্তী" : "Next"}
                  <ChevronRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
