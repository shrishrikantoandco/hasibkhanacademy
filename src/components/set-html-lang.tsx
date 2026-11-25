"use client";
import * as React from "react";
export function SetHtmlLang({ lang }: { lang: string }) {
  React.useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return null;
}
