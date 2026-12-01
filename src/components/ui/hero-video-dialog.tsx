"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Play, XIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export type AnimationStyle =
  | "from-bottom"
  | "from-center"
  | "from-top"
  | "from-left"
  | "from-right"
  | "fade"
  | "top-in-bottom-out"
  | "left-in-right-out";

export function extractYouTubeId(url: string): string {
  if (!url) return "";
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|shorts\/|watch\?v=|watch\?.+&v=))([\w-]{11})/
  );
  return match ? match[1] : "";
}

export function toYouTubeEmbedUrl(url: string): string {
  const id = extractYouTubeId(url);
  if (id) {
    return `https://www.youtube.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`;
  }
  return url;
}

const animationVariants = {
  "from-bottom": {
    initial: { y: "100%", opacity: 0 },
    animate: { y: 0, opacity: 1 },
    exit: { y: "100%", opacity: 0 },
  },
  "from-center": {
    initial: { scale: 0.5, opacity: 0 },
    animate: { scale: 1, opacity: 1 },
    exit: { scale: 0.5, opacity: 0 },
  },
  "from-top": {
    initial: { y: "-100%", opacity: 0 },
    animate: { y: 0, opacity: 1 },
    exit: { y: "-100%", opacity: 0 },
  },
  "from-left": {
    initial: { x: "-100%", opacity: 0 },
    animate: { x: 0, opacity: 1 },
    exit: { x: "-100%", opacity: 0 },
  },
  "from-right": {
    initial: { x: "100%", opacity: 0 },
    animate: { x: 0, opacity: 1 },
    exit: { x: "100%", opacity: 0 },
  },
  fade: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
  },
  "top-in-bottom-out": {
    initial: { y: "-100%", opacity: 0 },
    animate: { y: 0, opacity: 1 },
    exit: { y: "100%", opacity: 0 },
  },
  "left-in-right-out": {
    initial: { x: "-100%", opacity: 0 },
    animate: { x: 0, opacity: 1 },
    exit: { x: "100%", opacity: 0 },
  },
};

export interface HeroVideoDialogProps {
  animationStyle?: AnimationStyle;
  videoSrc: string;
  thumbnailSrc?: string;
  thumbnailAlt?: string;
  title?: string;
  description?: string;
  className?: string;
  triggerClassName?: string;
  children?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const emptySubscribe = () => () => {};

export function HeroVideoDialog({
  animationStyle = "from-center",
  videoSrc,
  thumbnailSrc,
  thumbnailAlt = "Video thumbnail",
  title,
  description,
  className,
  triggerClassName,
  children,
  open: controlledOpen,
  onOpenChange,
}: HeroVideoDialogProps) {
  const [internalOpen, setInternalOpen] = React.useState(false);
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const isControlled = controlledOpen !== undefined;
  const isVideoOpen = isControlled ? controlledOpen : internalOpen;

  const setIsVideoOpen = React.useCallback(
    (next: boolean) => {
      if (!isControlled) {
        setInternalOpen(next);
      }
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange]
  );

  React.useEffect(() => {
    if (!isVideoOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsVideoOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isVideoOpen, setIsVideoOpen]);

  const selectedAnimation = animationVariants[animationStyle];
  const embedSrc = React.useMemo(() => toYouTubeEmbedUrl(videoSrc), [videoSrc]);

  const modalContent = (
    <AnimatePresence>
      {isVideoOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-label={title || thumbnailAlt}
          onClick={() => setIsVideoOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/50 backdrop-blur-md"
        >
          <motion.div
            {...selectedAnimation}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl mx-auto"
          >
            <motion.button
              type="button"
              onClick={() => setIsVideoOpen(false)}
              aria-label="Close video"
              className="absolute -top-12 right-0 sm:-top-14 text-white text-xl bg-neutral-900/70 hover:bg-neutral-900 ring-1 ring-white/25 backdrop-blur-md rounded-full p-2 transition-colors cursor-pointer"
            >
              <XIcon className="size-5" />
            </motion.button>

            <div className="w-full rounded-2xl overflow-hidden border-2 border-white/80 dark:border-white/20 bg-black shadow-2xl">
              <div className="relative aspect-video w-full isolate overflow-hidden bg-black">
                <iframe
                  src={embedSrc}
                  title={title || thumbnailAlt}
                  className="size-full border-0"
                  allowFullScreen
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                />
              </div>
              {(title || description) && (
                <div className="bg-[var(--surface)] text-[var(--foreground)] px-5 py-3.5 border-t border-[var(--border)]">
                  {title && (
                    <h4 className="text-sm sm:text-base font-bold truncate">
                      {title}
                    </h4>
                  )}
                  {description && (
                    <p className="mt-1 text-xs sm:text-sm text-[var(--muted-foreground)] leading-relaxed max-h-32 overflow-y-auto">
                      {description}
                    </p>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <div className={cn("relative", className)}>
      {children ? (
        <button
          type="button"
          onClick={() => setIsVideoOpen(true)}
          className={cn("cursor-pointer text-left", triggerClassName)}
        >
          {children}
        </button>
      ) : !isControlled && thumbnailSrc ? (
        <button
          type="button"
          aria-label={title || thumbnailAlt}
          className={cn(
            "relative cursor-pointer group border-0 bg-transparent p-0 w-full",
            triggerClassName
          )}
          onClick={() => setIsVideoOpen(true)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={thumbnailSrc}
            alt={thumbnailAlt}
            width={1920}
            height={1080}
            className="w-full transition-all duration-200 group-hover:brightness-[0.8] ease-out rounded-md shadow-lg border"
          />
          <div className="absolute inset-0 flex items-center justify-center group-hover:scale-100 scale-[0.9] transition-all duration-200 ease-out rounded-2xl">
            <div className="bg-[var(--primary)]/10 flex items-center justify-center rounded-full backdrop-blur-md size-28">
              <div className="flex items-center justify-center bg-gradient-to-b from-[var(--primary)]/30 to-[var(--primary)] shadow-md rounded-full size-20 transition-all ease-out duration-200 relative group-hover:scale-[1.2] scale-100">
                <Play
                  className="size-8 text-white fill-white group-hover:scale-105 scale-100 transition-transform duration-200 ease-out"
                  style={{
                    filter:
                      "drop-shadow(0 4px 3px rgb(0 0 0 / 0.07)) drop-shadow(0 2px 2px rgb(0 0 0 / 0.06))",
                  }}
                />
              </div>
            </div>
          </div>
        </button>
      ) : null}

      {mounted ? createPortal(modalContent, document.body) : null}
    </div>
  );
}
