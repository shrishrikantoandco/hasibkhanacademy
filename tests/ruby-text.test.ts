import { describe, expect, it } from "vitest";
import { toRubyHtml } from "@/components/quiz/ruby-text";

describe("toRubyHtml", () => {
  it("converts {word|romaji} annotations for any script or phrase", () => {
    expect(toRubyHtml("{ありがとう|arigatou} ございます")).toBe(
      "<ruby>ありがとう<rt>arigatou</rt></ruby> ございます"
    );
    expect(toRubyHtml("{東京駅|Tokyo Station} に着いた")).toBe(
      "<ruby>東京駅<rt>Tokyo Station</rt></ruby> に着いた"
    );
  });

  it("supports both kana and romaji readings in word[reading] shorthand", () => {
    expect(toRubyHtml("漢字[かんじ] と 日本語[nihongo]")).toBe(
      "<ruby>漢字<rt>かんじ</rt></ruby> と <ruby>日本語<rt>nihongo</rt></ruby>"
    );
  });

  it("preserves exam-style underlines around plain and annotated words", () => {
    expect(toRubyHtml("これは<u>大切</u>です")).toBe("これは<u>大切</u>です");
    expect(toRubyHtml("<u>{食べる|taberu}</u>こと")).toBe(
      "<u><ruby>食べる<rt>taberu</rt></ruby></u>こと"
    );
  });

  it("allows mixing legacy <ruby> tags with new {word|romaji} syntax", () => {
    expect(
      toRubyHtml("<ruby>昨日<rt>きのう</rt></ruby>、{学校|gakkou}へ行った。")
    ).toBe("<ruby>昨日<rt>きのう</rt></ruby>、<ruby>学校<rt>gakkou</rt></ruby>へ行った。");
  });

  it("preserves multi-line conversation prompts", () => {
    expect(
      toRubyHtml("A: {元気|genki}ですか。\nB: はい、<u>元気</u>です。")
    ).toBe("A: <ruby>元気<rt>genki</rt></ruby>ですか。\nB: はい、<u>元気</u>です。");
  });

  it("strips unsafe attributes and tags", () => {
    expect(toRubyHtml('<u onclick="alert(1)">語</u><img src="x" onerror="bad()" />')).toBe(
      "<u>語</u>"
    );
  });
});
