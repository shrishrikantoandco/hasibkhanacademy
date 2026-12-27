"use client";

import React from "react";
import { sanitizeRubyHtml } from "@/lib/strip-html";

/**
 * Converts admin-authored rich text into sanitized HTML supporting:
 * - Multi-line text (\n, rendered via whitespace-pre-line)
 * - Word-level underlining (<u>...</u>)
 * - Word-level Romaji or Furigana via {word|reading} (any script/phrase)
 * - Kana/Romaji shorthand via 漢字[かんじ] or 漢字[kanji]
 * - Legacy raw <ruby>...</ruby> markup (can be mixed with the above)
 */
export function toRubyHtml(input?: string | null): string {
  if (!input) return "";
  const sanitized = sanitizeRubyHtml(input);
  if (!sanitized) return "";

  const segments = sanitized.split(/(<ruby>[\s\S]*?<\/ruby>)/gi);
  return segments
    .map((segment) => {
      if (/^<ruby>[\s\S]*<\/ruby>$/i.test(segment)) {
        return segment;
      }
      let out = segment.replace(
        /\{([^{}|]+)\|([^{}|]+)\}/g,
        (_match, surface: string, reading: string) =>
          `<ruby>${surface}<rt>${reading.trim()}</rt></ruby>`
      );
      out = out.replace(
        /([\u3041-\u30fa\u4e00-\u9fff\u3005\u3007]+)\[([ぁ-んァ-ヶーa-zA-Z0-9\s\-']+)\]/g,
        (_match, surface: string, reading: string) =>
          `<ruby>${surface}<rt>${reading.trim()}</rt></ruby>`
      );
      return out;
    })
    .join("");
}

export function RubyText({
  html,
  className = "",
  showFurigana = true,
}: {
  html: string;
  className?: string;
  showFurigana?: boolean;
}) {
  return (
    <span
      className={`cbt-rich-text inline-block whitespace-pre-line leading-loose tracking-wide ${
        showFurigana ? "" : "no-furigana"
      } ${className}`.trim()}
      dangerouslySetInnerHTML={{ __html: toRubyHtml(html) }}
    />
  );
}
