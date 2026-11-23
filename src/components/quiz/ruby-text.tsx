"use client";

import React from "react";

export function RubyText({ html }: { html: string }) {
  // Renders string containing <ruby>Kanji<rt>furigana</rt></ruby> safely
  return (
    <span
      className="inline-block leading-loose tracking-wide text-lg sm:text-xl font-medium"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
