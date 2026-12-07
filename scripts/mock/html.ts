/* eslint-disable @typescript-eslint/no-explicit-any */
// HTML builders for scraped JFT-Basic questions.
//
// Everything is self-contained inline markup: QuestionGroup.passage is stored in
// the database and later injected with dangerouslySetInnerHTML, so Tailwind
// classes would not be guaranteed to exist in the compiled CSS. Inline styles
// render identically everywhere.

const INK = "#1f2329";
const NAVY = "#1a2b4a";
const GOLD = "#b8923a";
const ACCENT = "#c0392b";
const LINE = "#d8d3c5";
const PAPER = "#faf8f3";
const MUTED = "#6b7280";

export function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/\[/g, "&#91;")
    .replace(/\]/g, "&#93;");
}

export function nl2br(value: unknown): string {
  return esc(value).replace(/\r?\n/g, "<br/>");
}

/**
 * Collapses whitespace between tags. The CBT runner renders passages with
 * `whitespace-pre-line`, so pretty-printed markup would otherwise become
 * visible blank lines.
 */
export function compactHtml(html: string): string {
  return html.replace(/>\s+</g, "><").trim();
}

/** Keeps only harmless inline formatting tags from scraped explanation HTML. */
export function sanitizeInline(value: unknown): string {
  return esc(value).replace(
    /&lt;(\/?)(b|strong|i|em|u|br|ruby|rt|rp)(\s*\/?)&gt;/gi,
    "<$1$2$3>"
  );
}

const BLANK =
  '<span style="display:inline-block;min-width:64px;border-bottom:2px dashed ' +
  ACCENT +
  ';color:' +
  ACCENT +
  ';font-weight:700;text-align:center">（　）</span>';

/** Turns runs of underscores into a visible answer blank. Input must be escaped. */
export function blankify(escaped: string): string {
  return escaped.replace(/[＿_]{2,}/g, BLANK);
}

/** Renders ＜target＞ (the underlined word in scraped sentences) as real underline. */
export function renderMarkedSentence(sentence: string): string {
  return esc(sentence).replace(
    /＜([^＜＞]+)＞/g,
    '<u style="text-decoration-thickness:2px;text-underline-offset:3px">$1</u>'
  );
}

export interface DialogueLine {
  speaker?: string;
  text?: string;
}

export function renderDialogue(lines: DialogueLine[]): string {
  return lines
    .map((line) => {
      const sp = esc(line.speaker ?? "");
      const text = blankify(esc(line.text ?? ""));
      const left = sp
        ? `<span style="flex:0 0 auto;min-width:20px;font-weight:700;color:${NAVY}">${sp}：</span>`
        : "";
      return `<div style="display:flex;gap:8px;margin:6px 0;align-items:baseline">${left}<span style="flex:1 1 auto">${text}</span></div>`;
    })
    .join("");
}

// ---------------------------------------------------------------------------
// Reading passage cards
// ---------------------------------------------------------------------------

function titleBar(title: string, bg = NAVY, color = "#fff"): string {
  return `<div style="background:${bg};color:${color};font-size:12px;font-weight:700;letter-spacing:.06em;padding:7px 14px">${esc(
    title
  )}</div>`;
}

function plainPassageCard(kind: string, passage?: string): string {
  const text = nl2br(passage);
  const base = `border:1px solid ${LINE};border-radius:6px;overflow:hidden;background:#fff;font-size:14.5px;line-height:1.9;color:${INK}`;
  switch (kind) {
    case "diary":
      return `<div style="background:#fffdf5;border:1px solid #e3dcc0;border-radius:4px;padding:14px 16px;box-shadow:0 1px 4px rgba(0,0,0,.08);font-size:14.5px;line-height:1.9">
        <div style="font-size:12px;font-weight:700;color:${GOLD};margin-bottom:6px;letter-spacing:.05em">日記</div>
        <div>${text}</div></div>`;
    case "memo":
      return `<div style="${base}">${titleBar("メモ")}<div style="padding:14px 16px">${text}</div></div>`;
    case "letter":
      return `<div style="background:#fbf9f4;border:1px solid ${LINE};border-left:4px solid ${NAVY};border-radius:6px;padding:16px 18px;font-size:14.5px;line-height:1.9">${text}</div>`;
    case "signboard":
      return `<div style="background:${NAVY};border:3px solid #101c30;border-radius:8px;overflow:hidden">
        <div style="background:${GOLD};color:#101c30;font-weight:800;text-align:center;padding:6px;font-size:13px;letter-spacing:.08em">案内板</div>
        <div style="padding:12px 16px;color:#fff;font-size:14px;line-height:1.9">${text}</div></div>`;
    case "flyer":
      return `<div style="border:2px dashed ${GOLD};border-radius:8px;padding:14px 16px;background:#fff">
        <div style="background:${ACCENT};color:#fff;font-weight:700;text-align:center;padding:6px 10px;border-radius:6px;font-size:13px;margin-bottom:10px">お知らせ</div>
        <div style="font-size:14.5px;line-height:1.9">${text}</div></div>`;
    case "menu":
      return `<div style="background:#fffaf0;border:1px solid #e6cf9a;border-radius:8px;padding:14px 16px">
        <div style="font-weight:700;font-size:14px;color:${ACCENT};border-bottom:2px solid ${GOLD};padding-bottom:7px;margin-bottom:8px">メニュー</div>
        <div style="font-size:14.5px;line-height:1.9">${text}</div></div>`;
    case "notice":
      return `<div style="${base}">${titleBar("お知らせ")}<div style="padding:14px 16px">${text}</div></div>`;
    case "timetable":
      return `<div style="${base}">${titleBar("時刻表")}<div style="padding:14px 16px">${text}</div></div>`;
    default:
      return `<div style="background:${PAPER};border-left:3px solid ${GOLD};border-radius:0 6px 6px 0;padding:12px 16px;font-size:14.5px;line-height:1.9;white-space:pre-wrap">${text}</div>`;
  }
}

function socialCard(data: any): string {
  const platform = String(data?.platform || "generic").toLowerCase();
  const badge: Record<string, string> = {
    twitter: "𝕏 Twitter",
    x: "𝕏",
    instagram: "Instagram",
    line: "LINE",
    facebook: "Facebook",
    generic: "SNS",
  };
  const label = badge[platform] || platform.toUpperCase();
  return `<div style="border:1px solid ${LINE};border-radius:10px;background:#fff;overflow:hidden;max-width:100%">
    <div style="display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid #eef0f3">
      <div style="width:34px;height:34px;border-radius:50%;background:${NAVY};color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px">${esc(
        String(data?.handle || "?").slice(0, 1)
      )}</div>
      <div style="line-height:1.3">
        <div style="font-weight:700;font-size:13.5px;color:${INK}">${esc(data?.handle)}</div>
        <div style="font-size:11px;color:${MUTED}">${esc(label)} ・ ${esc(data?.time)}</div>
      </div>
    </div>
    <div style="padding:12px 14px;font-size:14.5px;line-height:1.85;white-space:pre-wrap">${nl2br(data?.text)}</div>
  </div>`;
}

function noticeCard(data: any): string {
  const rules: unknown[] = Array.isArray(data?.rules) ? data.rules : [];
  return `<div style="border:1px solid ${LINE};border-radius:8px;overflow:hidden;background:#fff">
    ${titleBar(String(data?.title || "お知らせ"))}
    <ol style="margin:0;padding:12px 16px 12px 36px;font-size:14.5px;line-height:1.9">
      ${rules.map((r) => `<li style="margin:4px 0">${nl2br(r)}</li>`).join("")}
    </ol></div>`;
}

function ticketCard(data: any): string {
  const row = (label: string, value: unknown) =>
    value
      ? `<div style="display:flex;justify-content:space-between;gap:12px;padding:3px 0"><span style="color:${MUTED};font-size:11.5px">${esc(
          label
        )}</span><span style="font-weight:600">${esc(value)}</span></div>`
      : "";
  return `<div style="border:2px solid ${NAVY};border-radius:8px;background:#fffdf7;overflow:hidden">
    <div style="background:${NAVY};color:#fff;text-align:center;font-weight:700;padding:7px;font-size:13px;letter-spacing:.06em">${esc(
      data?.title || "きっぷ"
    )}</div>
    <div style="display:flex;align-items:center;justify-content:center;gap:14px;padding:12px 10px;border-bottom:1px dashed ${LINE};font-size:18px;font-weight:700;color:${NAVY}">
      <span>${esc(data?.from)}</span><span style="color:${GOLD}">→</span><span>${esc(data?.to)}</span>
    </div>
    <div style="padding:8px 14px 12px;font-size:12.5px">
      ${row("日付", data?.date)}
      ${row("出発", data?.departTime)}
      ${row("到着", data?.arriveTime)}
      ${row("列車", data?.trainName)}
      ${row("号車", data?.car)}
      ${row("席", data?.seat)}
      ${row("料金", data?.price)}
    </div></div>`;
}

function weatherCard(data: any): string {
  const icon = (v: unknown) => {
    const s = String(v || "");
    if (/thunder/.test(s)) return "⛈️";
    if (/snow/.test(s)) return "❄️";
    if (/rain/.test(s)) return "🌧️";
    if (/sunny/.test(s) && /cloud/.test(s)) return "⛅";
    if (/sunny/.test(s)) return "☀️";
    if (/cloud/.test(s)) return "☁️";
    return "🌤️";
  };
  const day = (label: string, d: any) =>
    d
      ? `<div style="flex:1;border:1px solid ${LINE};border-radius:6px;padding:8px 10px;background:#fff">
          <div style="font-size:11px;color:${MUTED};font-weight:700">${esc(label)} ・ ${esc(d.date)}</div>
          <div style="font-size:22px;line-height:1.3">${icon(d.icon)} <span style="font-size:13px">${esc(d.condition)}</span></div>
          <div style="font-size:12px">☔ ${esc(d.rainPct)}</div>
          <div style="font-size:12px"><span style="color:${ACCENT}">↑ ${esc(d.tempHigh)}</span> <span style="color:#2563eb">↓ ${esc(d.tempLow)}</span></div>
        </div>`
      : "";
  const hourly: any[] = Array.isArray(data?.hourly) ? data.hourly : [];
  return `<div style="border:1px solid ${LINE};border-radius:8px;background:#f4f9ff;overflow:hidden">
    ${titleBar("天気予報", "#2563eb")}
    <div style="display:flex;gap:8px;padding:10px 12px">${day("今日", data?.today)}${day("明日", data?.tomorrow)}</div>
    ${
      hourly.length
        ? `<div style="padding:0 12px 12px;overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:11.5px;text-align:center;background:#fff">
            <thead><tr style="background:#e8f1fb;color:${NAVY}">
              <th style="padding:4px;border:1px solid ${LINE}">時</th>
              ${hourly.map((h) => `<th style="padding:4px;border:1px solid ${LINE}">${esc(h.h)}時</th>`).join("")}
            </tr></thead>
            <tbody>
              <tr><td style="padding:4px;border:1px solid ${LINE};font-weight:700">天気</td>${hourly
                .map((h) => `<td style="padding:4px;border:1px solid ${LINE}">${icon(h.icon)}</td>`)
                .join("")}</tr>
              <tr><td style="padding:4px;border:1px solid ${LINE};font-weight:700">気温</td>${hourly
                .map((h) => `<td style="padding:4px;border:1px solid ${LINE}">${esc(h.temp)}</td>`)
                .join("")}</tr>
              <tr><td style="padding:4px;border:1px solid ${LINE};font-weight:700">雨</td>${hourly
                .map((h) => `<td style="padding:4px;border:1px solid ${LINE};color:#2563eb">${esc(h.rain)}</td>`)
                .join("")}</tr>
            </tbody></table></div>`
        : ""
    }
  </div>`;
}

function mapCard(data: any): string {
  const areas: any[] = Array.isArray(data?.areas) ? data.areas : [];
  return `<div style="border:1px solid ${LINE};border-radius:8px;overflow:hidden;background:#fff">
    ${titleBar("町の案内マップ", "#15803d")}
    <div style="padding:10px 12px">
      ${areas
        .map(
          (a) => `<div style="display:flex;gap:10px;padding:8px 0;border-bottom:1px dashed #e5e7eb">
            <div style="flex:0 0 auto;background:#dcfce7;color:#166534;border:1px solid #86efac;border-radius:999px;font-size:11px;font-weight:700;padding:2px 9px;height:fit-content">${esc(
              a?.name
            )}</div>
            <div style="font-size:13px;line-height:1.75">${nl2br(a?.desc)}</div>
          </div>`
        )
        .join("")}
    </div></div>`;
}

function memoNoteCard(data: any): string {
  return `<div style="background:#fffbeb;border:1px solid #e6cf9a;border-radius:6px;padding:14px 16px;font-size:14.5px;line-height:1.9">
    <div style="font-weight:700;border-bottom:1px solid #e6cf9a;padding-bottom:6px;margin-bottom:8px">${esc(data?.to)}</div>
    <div>${nl2br(data?.body)}</div>
    <div style="display:flex;justify-content:space-between;margin-top:10px;font-size:12px;color:${MUTED}">
      <span>${esc(data?.date)}</span><span>${esc(data?.from)}</span>
    </div></div>`;
}

function receiptCard(data: any): string {
  const items: any[] = Array.isArray(data?.items) ? data.items : [];
  const line = (v: unknown, bold = false) =>
    `<div style="display:flex;justify-content:space-between;font-family:ui-monospace,monospace;font-size:12.5px;${
      bold ? "font-weight:700" : ""
    }">${nl2br(v)}</div>`;
  return `<div style="background:#fff;border:1px solid ${LINE};border-radius:4px;padding:14px 16px;max-width:100%">
    <div style="text-align:center;font-weight:700;font-size:15px">${esc(data?.shopName)}</div>
    <div style="text-align:center;font-size:11px;color:${MUTED}">${esc(data?.address)}<br/>${esc(data?.phone)}<br/>${esc(
      data?.hours
    )}</div>
    <div style="text-align:center;font-size:11.5px;margin:6px 0 8px">${esc(data?.date)}</div>
    <div style="border-top:1px dashed ${LINE};border-bottom:1px dashed ${LINE};padding:6px 0;margin-bottom:6px">
      ${items
        .map(
          (it) =>
            `<div style="display:flex;justify-content:space-between;font-family:ui-monospace,monospace;font-size:12.5px"><span>${esc(
              it?.name
            )}</span><span>${esc(it?.price)}</span></div>`
        )
        .join("")}
    </div>
    ${line(data?.subtotal)}
    ${line(data?.total, true)}
    ${line(data?.paid)}
    ${line(data?.change)}
  </div>`;
}

function timetableCard(data: any): string {
  const legs: any[] = Array.isArray(data?.legs) ? data.legs : [];
  return `<div style="border:1px solid ${LINE};border-radius:8px;overflow:hidden;background:#fff">
    <div style="background:#0f766e;color:#fff;padding:8px 14px;display:flex;justify-content:space-between;align-items:center;font-size:13px;font-weight:700">
      <span>${esc(data?.fromStation)} → ${esc(data?.toStation)}</span><span>${esc(data?.duration)}</span>
    </div>
    <div style="padding:10px 14px 12px">
      <div style="font-size:11px;color:${MUTED};margin-bottom:6px">${esc(data?.departTime)} 発 ・ ${esc(
        data?.arriveTime
      )} 着</div>
      ${legs
        .map(
          (l) => `<div style="display:flex;gap:10px;padding:6px 0;border-bottom:1px dashed #e5e7eb">
            <div style="flex:0 0 52px;font-weight:700;font-family:ui-monospace,monospace;color:#0f766e">${esc(l?.time)}</div>
            <div style="flex:0 0 auto"><span style="background:#ccfbf1;color:#115e59;border-radius:4px;font-size:10.5px;font-weight:700;padding:1px 6px">${esc(
              l?.label
            )}</span></div>
            <div style="font-size:12.5px;line-height:1.6"><strong>${esc(l?.station)}</strong>${
              l?.line ? ` ・ ${esc(l.line)}` : ""
            }${l?.note ? `<div style="color:${MUTED};font-size:11px">${esc(l.note)}</div>` : ""}</div>
          </div>`
        )
        .join("")}
    </div></div>`;
}

export interface ReadingLike {
  passageType?: string;
  passage?: string;
  socialData?: any;
  noticeData?: any;
  ticketData?: any;
  weatherData?: any;
  mapData?: any;
  memoData?: any;
  receiptData?: any;
  timetableData?: any;
}

/** Renders any scraped reading question into a single self-contained HTML card. */
export function renderReadingCard(q: ReadingLike): string {
  let html = "";
  switch (q.passageType) {
    case "social":
      html = q.socialData ? socialCard(q.socialData) : "";
      break;
    case "notice":
      html = q.noticeData ? noticeCard(q.noticeData) : "";
      break;
    case "ticket":
      html = q.ticketData ? ticketCard(q.ticketData) : "";
      break;
    case "weather":
      html = q.weatherData ? weatherCard(q.weatherData) : "";
      break;
    case "map":
      html = q.mapData ? mapCard(q.mapData) : "";
      break;
    case "memo-note":
      html = q.memoData ? memoNoteCard(q.memoData) : "";
      break;
    case "receipt":
      html = q.receiptData ? receiptCard(q.receiptData) : "";
      break;
    case "timetable":
      html = q.timetableData ? timetableCard(q.timetableData) : "";
      break;
    default:
      break;
  }
  if (!html) html = plainPassageCard(String(q.passageType || "text"), q.passage);
  return compactHtml(html);
}
