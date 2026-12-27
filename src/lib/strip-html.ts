// Small zero-dependency helpers for displaying admin-authored rich text as
// clean text in the result & explanation screens.

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

function decodeHtmlEntities(input: string): string {
  return input.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]+);/g, (match, code: string) => {
    if (code.startsWith("#")) {
      const isHex = code[1]?.toLowerCase() === "x";
      const value = Number.parseInt(code.slice(isHex ? 2 : 1), isHex ? 16 : 10);
      if (!Number.isFinite(value) || value < 0 || value > 0x10ffff) return match;
      try {
        return String.fromCodePoint(value);
      } catch {
        return match;
      }
    }
    return NAMED_ENTITIES[code.toLowerCase()] ?? match;
  });
}

/**
 * Converts rich HTML into readable plain text.
 * Preserves line breaks, drops furigana readings and decodes common entities.
 */
export function stripHtmlTags(input?: string | null): string {
  if (input == null) return "";
  let text = decodeHtmlEntities(String(input));

  text = text.replace(/<!--[\s\S]*?-->/g, "");
  text = text.replace(/<br\s*\/?>/gi, "\n");
  text = text.replace(/<\/(?:p|div|li|h[1-6]|tr|blockquote)>/gi, "\n");
  // In plain-text views the furigana/romaji reading would duplicate the base text.
  text = text.replace(/<rp\b[^>]*>[\s\S]*?<\/rp>/gi, "");
  text = text.replace(/<rt\b[^>]*>[\s\S]*?<\/rt>/gi, "");
  text = text.replace(/<\/?[a-zA-Z][^>]*>/g, "");
  text = text.replace(/\{([^{}|]+)\|[^{}|]+\}/g, "$1");
  text = text.replace(
    /([\u3041-\u30fa\u4e00-\u9fff\u3005\u3007]+)\[[ぁ-んァ-ヶーa-zA-Z0-9\s\-']+\]/g,
    "$1"
  );

  text = text.replace(/[ \t]+\n/g, "\n");
  text = text.replace(/\n{3,}/g, "\n\n");
  return text.trim();
}

/**
 * Keeps only safe inline formatting markup (ruby/rt/rp/u, with all attributes
 * stripped) and converts <br> / block endings into newlines. Everything else is
 * stripped.
 */
export function sanitizeRubyHtml(input?: string | null): string {
  if (input == null) return "";
  let text = decodeHtmlEntities(String(input));

  text = text.replace(/<!--[\s\S]*?-->/g, "");
  text = text.replace(/<br\s*\/?>/gi, "\n");
  text = text.replace(/<\/(?:p|div|li|h[1-6]|tr|blockquote)>/gi, "\n");
  text = text.replace(/<\/?(?!(?:ruby|rt|rp|u)\b)[a-zA-Z][^>]*>/gi, "");
  text = text.replace(
    /<(\/?)(ruby|rt|rp|u)\b[^>]*>/gi,
    (_match, slash: string, tag: string) => `<${slash}${tag.toLowerCase()}>`
  );

  text = text.replace(/[ \t]+\n/g, "\n");
  text = text.replace(/\n{3,}/g, "\n\n");
  return text.trim();
}
