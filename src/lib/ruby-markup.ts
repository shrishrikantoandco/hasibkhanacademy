import { sanitizeRubyHtml } from "@/lib/strip-html";

export interface RubyToken {
  start: number;
  end: number;
  surface: string;
  reading: string;
  raw: string;
}

const RUBY_TOKEN_REGEX = /\{([^{}|]+)\|([^{}|]+)\}/g;
const BRACKET_RUBY_REGEX =
  /([\u3041-\u30fa\u4e00-\u9fff\u3005\u3007]+)\[([ぁ-んァ-ヶーa-zA-Z0-9\s\-']+)\]/g;

/**
 * Converts a single <ruby>...</ruby> inner body into one or more {surface|reading}
 * tokens. Handles both single-pair (<ruby>見<rt>み</rt></ruby>) and multi-pair
 * HTML5 ruby (<ruby>日本<rt>にほん</rt>語<rt>ご</rt></ruby>).
 */
function convertRubyBlockToEditable(inner: string): string {
  const withoutRp = inner.replace(/<rp\b[^>]*>[\s\S]*?<\/rp>/gi, "");
  const rtRegex = /([\s\S]*?)<rt\b[^>]*>([\s\S]*?)<\/rt>/gi;
  let result = "";
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = rtRegex.exec(withoutRp)) !== null) {
    const rawSurface = match[1];
    const rawReading = match[2].trim();
    if (rawSurface && rawReading) {
      const cleanSurface = rawSurface.replace(/[{}|]/g, "");
      const cleanReading = rawReading.replace(/[{}|]/g, "");
      result += `{${cleanSurface}|${cleanReading}}`;
    } else {
      result += rawSurface;
    }
    lastIndex = rtRegex.lastIndex;
  }

  if (lastIndex < withoutRp.length) {
    result += withoutRp.slice(lastIndex);
  }
  return result;
}

/**
 * Normalizes stored HTML / shorthand ruby into clean editable text where every
 * ruby/romaji annotation uses the uniform `{word|reading}` format, while
 * preserving `<u>...</u>` underlines and `\n` line breaks.
 */
export function normalizeRubyToEditable(value?: string | null): string {
  if (!value) return "";
  const cleaned = sanitizeRubyHtml(value);
  if (!cleaned) return "";

  const convertedHtml = cleaned.replace(
    /<ruby\b[^>]*>([\s\S]*?)<\/ruby>/gi,
    (_full, inner: string) => convertRubyBlockToEditable(inner)
  );

  return convertedHtml.replace(
    BRACKET_RUBY_REGEX,
    (_match, surface: string, reading: string) => `{${surface}|${reading.trim()}}`
  );
}

/**
 * Extracts all `{surface|reading}` tokens with their character offsets.
 */
export function parseRubyTokens(draft: string): RubyToken[] {
  if (!draft) return [];
  const tokens: RubyToken[] = [];
  const regex = new RegExp(RUBY_TOKEN_REGEX.source, "g");
  let match: RegExpExecArray | null;
  while ((match = regex.exec(draft)) !== null) {
    tokens.push({
      start: match.index,
      end: match.index + match[0].length,
      surface: match[1],
      reading: match[2],
      raw: match[0],
    });
  }
  return tokens;
}

/**
 * Finds the first `{surface|reading}` token that contains the cursor or
 * overlaps the given `[start, end]` selection range.
 */
export function findRubyTokenAtSelection(
  draft: string,
  start: number,
  end: number
): RubyToken | null {
  const lo = Math.min(start, end);
  const hi = Math.max(start, end);
  const tokens = parseRubyTokens(draft);

  for (const token of tokens) {
    if (lo === hi) {
      // Caret inside or directly on the boundary of a token
      if (lo >= token.start && lo <= token.end) return token;
    } else {
      // Any overlap between [lo, hi) and [token.start, token.end)
      if (lo < token.end && hi > token.start) return token;
    }
  }
  return null;
}

/**
 * Inserts, updates, or removes a `{surface|reading}` annotation at `range`.
 * - If `reading.trim()` is empty, unwraps back to plain `surface`.
 * - Strips stray `{`, `}`, `|` from surface and reading to prevent malformed nested syntax.
 */
export function upsertRubyToken(
  draft: string,
  range: { start: number; end: number },
  surface: string,
  reading: string
): { nextDraft: string; cursor: number } {
  const cleanSurface = surface.replace(/[{}|]/g, "").trim();
  const cleanReading = reading.replace(/[{}|]/g, "").trim();
  const lo = Math.max(0, Math.min(range.start, draft.length));
  const hi = Math.max(lo, Math.min(range.end, draft.length));

  if (!cleanSurface) {
    return { nextDraft: draft, cursor: hi };
  }

  const replacement = cleanReading ? `{${cleanSurface}|${cleanReading}}` : cleanSurface;
  const nextDraft = draft.slice(0, lo) + replacement + draft.slice(hi);
  return {
    nextDraft,
    cursor: lo + replacement.length,
  };
}

/**
 * Removes a `{surface|reading}` token's annotation, keeping its plain base text.
 */
export function removeRubyToken(draft: string, token: RubyToken): string {
  return draft.slice(0, token.start) + token.surface + draft.slice(token.end);
}
