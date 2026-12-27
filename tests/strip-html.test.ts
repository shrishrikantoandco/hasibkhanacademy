import { describe, expect, it } from "vitest";
import { sanitizeRubyHtml, stripHtmlTags } from "@/lib/strip-html";

describe("stripHtmlTags", () => {
  it("decodes common HTML entities", () => {
    expect(stripHtmlTags("A&nbsp;B &amp; C &lt; D &gt; E &quot;F&quot; &#39;G&#39;")).toBe(
      "A B & C < D > E \"F\" 'G'"
    );
  });

  it("strips formatting tags and preserves line breaks", () => {
    expect(
      stripHtmlTags("<p>Hello<br>World</p><b>Bold</b> <strong>Strong</strong> <span>Span</span> <u>Under</u>")
    ).toBe("Hello\nWorld\nBold Strong Span Under");
  });

  it("removes furigana and romaji annotations while keeping the base text", () => {
    expect(stripHtmlTags("<ruby>漢字<rp>(</rp><rt>かんじ</rt><rp>)</rp></ruby>です")).toBe("漢字です");
    expect(stripHtmlTags("{ありがとう|arigatou} ございます")).toBe("ありがとう ございます");
    expect(stripHtmlTags("食[た]べて 漢字[kanji]")).toBe("食べて 漢字");
  });

  it("cleans HTML-escaped tags", () => {
    expect(stripHtmlTags("A&lt;br&gt;B &lt;b&gt;Bold&lt;/b&gt;")).toBe("A\nB Bold");
  });

  it("normalizes repeated blank lines and trims", () => {
    expect(stripHtmlTags("  <div>One</div><div></div><div></div><div>Two</div>  ")).toBe("One\n\nTwo");
  });

  it("handles empty input", () => {
    expect(stripHtmlTags(null)).toBe("");
    expect(stripHtmlTags(undefined)).toBe("");
    expect(stripHtmlTags("")).toBe("");
  });
});

describe("sanitizeRubyHtml", () => {
  it("keeps ruby, rt and rp markup while stripping other tags", () => {
    expect(
      sanitizeRubyHtml('<p><ruby>漢字<rp>(</rp><rt>かんじ</rt><rp>)</rp></ruby><br/><span class="x">です</span></p>')
    ).toBe("<ruby>漢字<rp>(</rp><rt>かんじ</rt><rp>)</rp></ruby>\nです");
  });

  it("removes every non-ruby tag", () => {
    expect(sanitizeRubyHtml("<b>bold</b> <div>block</div> <img src='x.png' />")).toBe("bold block");
  });

  it("preserves line breaks between adjacent block tags", () => {
    expect(sanitizeRubyHtml("<p><ruby>漢字<rt>かんじ</rt></ruby></p><p>次の行</p>")).toBe(
      "<ruby>漢字<rt>かんじ</rt></ruby>\n次の行"
    );
  });

  it("preserves safe <u> tags while stripping attributes and unsafe tags", () => {
    expect(
      sanitizeRubyHtml('<u onclick="alert(1)" class="x">下線</u> <script>evil()</script> <u>語</u>')
    ).toBe("<u>下線</u> evil() <u>語</u>");
  });

  it("preserves multi-line conversation line breaks", () => {
    expect(sanitizeRubyHtml("A: こんにちは。\nB: こんにちは。")).toBe("A: こんにちは。\nB: こんにちは。");
  });

  it("handles empty input", () => {
    expect(sanitizeRubyHtml(null)).toBe("");
    expect(sanitizeRubyHtml(undefined)).toBe("");
    expect(sanitizeRubyHtml("")).toBe("");
  });
});
