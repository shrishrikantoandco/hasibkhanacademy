"use client";

import * as React from "react";
import { HelpCircle } from "lucide-react";
import { AdminGuidedTour, type TourStep } from "@/components/admin/admin-guided-tour";

export function PageGuidedTour({
  locale,
  storageKey,
  steps,
  autoStart = true,
  className = "",
}: {
  locale: string;
  storageKey: string;
  steps: TourStep[];
  autoStart?: boolean;
  className?: string;
}) {
  const isBn = locale === "bn";
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    if (!autoStart) return;
    try {
      if (!localStorage.getItem(storageKey)) {
        const timer = setTimeout(() => setOpen(true), 350);
        return () => clearTimeout(timer);
      }
    } catch {
      // ignore storage errors
    }
  }, [autoStart, storageKey]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[11px] font-bold text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors ${className}`}
        title={isBn ? "গাইড দেখুন" : "View Guide"}
      >
        <HelpCircle className="w-3.5 h-3.5 text-[var(--primary)]" />
        <span>{isBn ? "গাইড" : "Tour"}</span>
      </button>

      <AdminGuidedTour
        open={open}
        locale={locale}
        steps={steps}
        storageKey={storageKey}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
