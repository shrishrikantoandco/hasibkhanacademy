"use client";

import { useEffect, useRef } from "react";

export function MockTestLayout({ children }: { children: React.ReactNode }) {
  const blurred = useRef(false);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        blurred.current = true;
        console.warn("Tab switched during mock test");
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-background overflow-auto">
      {children}
    </div>
  );
}
EOF