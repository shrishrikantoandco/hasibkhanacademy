import { describe, expect, it } from "vitest";
import {
  findRubyTokenAtSelection,
  normalizeRubyToEditable,
  parseRubyTokens,
  removeRubyToken,
  upsertRubyToken,
} from "@/lib/ruby-markup";

describe("normalizeRubyToEditable", () => {
  it("converts single-pair <ruby> HTML into {word|reading}", () => {
    expect(
      normalizeRubyToEditable("イラストを<ruby>見<rt>み</rt></ruby>て、ただしいものを<ruby>選<rt>えら</rt></ruby>んでください。")
    ).toBe("イラストを{見|み}て、ただしいものを{選|えら}んでください。");
  });

  it("preserves all pairs in multi-pair HTML5 <ruby> tags and strips <rp>", () => {
    expect(
      normalizeRubyToEditable("<ruby>日本<rp>(</rp><rt>にほん</rt><rp>)</rp>語<rp>(</rp><rt>ご</rt><rp>)</rp></ruby>です")
    ).toBe("{日本|にほん}{語|ご}です");
  });

  it("normalizes bracket shorthand word[reading] into {word|reading}", () => {
    expect(normalizeRubyToEditable("漢字[かんじ] と 食べる[taberu]")).toBe(
      "{漢字|かんじ} と {食べる|taberu}"
    );
  });

  it("preserves underlines and multi-line conversation line breaks", () => {
    expect(
      normalizeRubyToEditable("A: <u><ruby>元気<rt>genki</rt></ruby></u>ですか。\nB: はい。")
    ).toBe("A: <u>{元気|genki}</u>ですか。\nB: はい。");
  });
});

describe("parseRubyTokens & findRubyTokenAtSelection", () => {
  const sample = "毎朝、{７時|shichiji}に{起きます|okimasu}。";

  it("extracts all tokens with exact character ranges", () => {
    const tokens = parseRubyTokens(sample);
    expect(tokens).toHaveLength(2);
    expect(tokens[0]).toMatchObject({ surface: "７時", reading: "shichiji", raw: "{７時|shichiji}" });
    expect(sample.slice(tokens[0].start, tokens[0].end)).toBe("{７時|shichiji}");
    expect(tokens[1]).toMatchObject({ surface: "起きます", reading: "okimasu", raw: "{起きます|okimasu}" });
  });

  it("detects a token when the caret is inside it or only the surface word is selected", () => {
    const tokens = parseRubyTokens(sample);
    const second = tokens[1];
    // Caret right in the middle of the surface word
    expect(findRubyTokenAtSelection(sample, second.start + 2, second.start + 2)).toEqual(second);
    // Selection covering only "起きます" (excluding braces and reading)
    expect(findRubyTokenAtSelection(sample, second.start + 1, second.start + 5)).toEqual(second);
    // Selection outside any token
    expect(findRubyTokenAtSelection(sample, 0, 2)).toBeNull();
  });
});

describe("upsertRubyToken & removeRubyToken", () => {
  it("inserts a new {word|reading} token and returns cursor at end", () => {
    const draft = "私は食べる。";
    const { nextDraft, cursor } = upsertRubyToken(draft, { start: 2, end: 5 }, "食べる", "taberu");
    expect(nextDraft).toBe("私は{食べる|taberu}。");
    expect(cursor).toBe(2 + "{食べる|taberu}".length);
  });

  it("updates an existing token cleanly without nested braces", () => {
    const draft = "私は{食べる|たべる}。";
    const tok = parseRubyTokens(draft)[0];
    const { nextDraft } = upsertRubyToken(draft, { start: tok.start, end: tok.end }, "{食べる}", "taberu|extra");
    expect(nextDraft).toBe("私は{食べる|taberuextra}。");
  });

  it("unwraps back to plain surface text when reading is cleared", () => {
    const draft = "私は{食べる|taberu}。";
    const tok = parseRubyTokens(draft)[0];
    const { nextDraft } = upsertRubyToken(draft, { start: tok.start, end: tok.end }, "食べる", "   ");
    expect(nextDraft).toBe("私は食べる。");
  });

  it("removes a token cleanly with removeRubyToken", () => {
    const draft = "A: {元気|genki}ですか。";
    const tok = parseRubyTokens(draft)[0];
    expect(removeRubyToken(draft, tok)).toBe("A: 元気ですか。");
  });
});
