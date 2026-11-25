"use client";

import React from "react";

export function RubyText({ html, className = "", showFurigana = true }: { html: string; className?: string; showFurigana?: boolean }) {
  return (
    <span
      className={`inline-block leading-loose tracking-wide ${showFurigana ? "" : "[&_rt]:hidden"} ${className}`.trim()}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
