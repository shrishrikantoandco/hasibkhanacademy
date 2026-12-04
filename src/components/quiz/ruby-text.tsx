"use client";

import React from "react";

// Admins enter furigana as 漢字[かんじ] — plain text, no HTML knowledge needed.
// Legacy raw <ruby>...</ruby> markup is still rendered as-is.
function toRubyHtml(input: string): string {
  if (input.includes("<ruby")) return input;
  return input.replace(
    /([\u3041-\u30fa\u4e00-\u9fff\u3005\u3007]+)\[([ぁ-んァ-ヶー]+)\]/g,
    (_match, surface: string, reading: string) => `<ruby>${surface}<rt>${reading}</rt></ruby>`
  );
}

export function RubyText({ html, className = "", showFurigana = true }: { html: string; className?: string; showFurigana?: boolean }) {
  return (
    <span
      className={`inline-block leading-loose tracking-wide ${showFurigana ? "" : "no-furigana"} ${className}`.trim()}
      dangerouslySetInnerHTML={{ __html: toRubyHtml(html) }}
    />
  );
}
