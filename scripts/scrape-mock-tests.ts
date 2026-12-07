/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Scrapes the seven JFT-Basic mock-test sites (tests 22-28), normalizes both
 * source schemas into prisma/seeds/data/mock_test_<N>.json and extracts every
 * question illustration (inline SVG / base64 raster) into .cache/mock-assets.
 *
 * Run: pnpm scrape:mocks [--refresh]
 */
import fs from "node:fs";
import path from "node:path";
import {
  CACHE_DIR,
  TEST_NUMBERS,
  loadSourceHtml,
  mockDataPath,
  parseFormatA,
  parseFormatB,
  saveDataUri,
  saveSvg,
  sourceUrl,
  writeJson,
} from "./mock/source";
import {
  blankify,
  esc,
  renderDialogue,
  renderMarkedSentence,
  renderReadingCard,
  sanitizeInline,
} from "./mock/html";
import type {
  MockGroup,
  MockOption,
  MockQuestion,
  MockSection,
  MockSectionKey,
  MockTest,
  MockTranscriptLine,
} from "./mock/types";

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const SECTION_TOTAL_HUNDREDTHS = 6250; // 62.50 marks x 4 sections = 250.00

const SECTION_SPECS: Record<
  MockSectionKey,
  { suffix: string; title: string; instructions: string }
> = {
  vocabulary: {
    suffix: "vocab",
    title: "文字と語彙 (Script & Vocabulary)",
    instructions:
      "イラストや文章を見て、最も適当なものを1・2・3・4から一つ選んでください。(ছবি ও বাক্য দেখে সবচেয়ে সঠিক উত্তরটি নির্বাচন করুন।)",
  },
  conversation: {
    suffix: "conv",
    title: "会話と表現 (Conversation & Expression)",
    instructions:
      "会話の（　）に入れるのに最もよいものを1・2・3・4から一つ選んでください。(কথোপকথনের শূন্যস্থানে সবচেয়ে উপযুক্ত বাক্যটি বেছে নিন।)",
  },
  listening: {
    suffix: "listen",
    title: "聴解 (Listening Comprehension)",
    instructions:
      "音声を聞いて、質問に答えてください。音声は2回聞くことができます。(অডিও শুনে প্রশ্নের উত্তর দিন। অডিওটি সর্বোচ্চ ২ বার শুনতে পারবেন।)",
  },
  reading: {
    suffix: "read",
    title: "読解 (Reading Comprehension)",
    instructions:
      "文章や案内を読んで、質問に答えてください。(নোটিশ বা লেখাটি পড়ে সঠিক উত্তরটি বেছে নিন।)",
  },
};

const SOURCE_KEY_TO_SECTION: Record<string, MockSectionKey> = {
  vocab: "vocabulary",
  convo: "conversation",
  listening: "listening",
  reading: "reading",
  voc: "vocabulary",
  conv: "conversation",
  listen: "listening",
  read: "reading",
};

function toBnDigits(value: number): string {
  return String(value)
    .split("")
    .map((d) => (/\d/.test(d) ? BN_DIGITS[Number(d)] : d))
    .join("");
}

function pad(value: number, length = 2): string {
  return String(value).padStart(length, "0");
}

function sectionId(n: number, key: MockSectionKey): string {
  return `sec_${SECTION_SPECS[key].suffix}_${n}`;
}

function optionList(rawOptions: unknown, where: string): MockOption[] {
  if (!Array.isArray(rawOptions) || rawOptions.length === 0) {
    throw new Error(`${where}: missing options`);
  }
  return rawOptions.map((text, i) => ({
    id: String.fromCharCode(65 + i),
    text: esc(text),
  }));
}

function correctOptionId(index: unknown, options: MockOption[], where: string): string {
  const idx = Number(index);
  if (!Number.isInteger(idx) || idx < 0 || idx >= options.length) {
    throw new Error(`${where}: correct index ${String(index)} out of range 0..${options.length - 1}`);
  }
  return options[idx].id;
}

function hashString(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The source sites shuffle options client-side, so their raw data almost always
 * lists the correct answer first. Reproduce the shuffle deterministically from
 * the question id: stable across runs, but not guessable by position.
 */
function shuffleOptions(
  options: MockOption[],
  answerId: string,
  seedKey: string
): { options: MockOption[]; answerId: string } {
  const items = options.map((o) => ({ text: o.text, correct: o.id === answerId }));
  const random = mulberry32(hashString(seedKey));
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  const shuffled = items.map((item, i) => ({ id: String.fromCharCode(65 + i), text: item.text }));
  const correctIdx = items.findIndex((item) => item.correct);
  return { options: shuffled, answerId: shuffled[correctIdx].id };
}

/** Each section is worth exactly 62.50; remainder hundredths go on the last item. */
function assignMarks(questions: MockQuestion[]): void {
  if (!questions.length) return;
  const base = Math.floor(SECTION_TOTAL_HUNDREDTHS / questions.length);
  const remainder = SECTION_TOTAL_HUNDREDTHS - base * questions.length;
  questions.forEach((q, i) => {
    const hundredths = base + (i === questions.length - 1 ? remainder : 0);
    q.marks = (hundredths / 100).toFixed(2);
  });
}

function pushGroup(groups: MockGroup[], group: MockGroup): string {
  if (!groups.some((g) => g.id === group.id)) groups.push(group);
  return group.id;
}

function takeImage(relBase: string, value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const v = value.trim();
  if (v.startsWith("data:image")) return relBase + saveDataUri(relBase, v);
  if (v.startsWith("<svg")) {
    const rel = relBase + ".svg";
    saveSvg(rel, v);
    return rel;
  }
  return null;
}

function firstAsset(values: unknown[]): string | null {
  for (const v of values) if (typeof v === "string" && v.trim()) return v;
  return null;
}

function prepareOptions(
  rawOptions: unknown,
  rawAnswer: unknown,
  questionId: string,
  where: string
): { options: MockOption[]; answerId: string } {
  const options = optionList(rawOptions, where);
  const answerId = correctOptionId(rawAnswer, options, where);
  return shuffleOptions(options, answerId, questionId);
}

function formatATranscript(lines: unknown): MockTranscriptLine[] | null {
  if (!Array.isArray(lines)) return null;
  const rows = lines.map((l: any) => ({
    sp: l?.s === "M" ? "男性" : l?.s === "F" ? "女性" : String(l?.s ?? ""),
    jp: String(l?.t ?? ""),
  }));
  return rows.some((r) => r.jp) ? rows : null;
}

function formatBTranscript(lines: unknown): MockTranscriptLine[] | null {
  if (!Array.isArray(lines)) return null;
  const rows = lines.map((l: any) => ({
    sp: l?.sp === "N" ? "ナレーション" : String(l?.sp ?? ""),
    jp: String(l?.text ?? ""),
  }));
  return rows.some((r) => r.jp) ? rows : null;
}

function readingKey(raw: any): string {
  const card =
    raw.socialData ||
    raw.noticeData ||
    raw.ticketData ||
    raw.weatherData ||
    raw.mapData ||
    raw.memoData ||
    raw.receiptData ||
    raw.timetableData ||
    null;
  return [raw.passageType || "", raw.passage || "", card ? JSON.stringify(card) : ""].join("|");
}

function makeTest(n: number, groups: MockGroup[], sections: MockSection[]): MockTest {
  return {
    id: `JFT_MOCK_${n}`,
    number: n,
    titleBn: `JFT-Basic A2 পূর্ণাঙ্গ প্র্যাকটিস মক টেস্ট ${toBnDigits(n)}`,
    titleEn: `JFT-Basic A2 Full Mock Test ${n}`,
    kind: "FULL_MOCK",
    durationMin: 60,
    scaleTo: 250,
    passScore: 200,
    courseSlug: "jft-pro-mock-test",
    sourceUrl: sourceUrl(n),
    groups,
    sections,
  };
}

function newSection(n: number, key: MockSectionKey): MockSection {
  const spec = SECTION_SPECS[key];
  return { id: sectionId(n, key), key, title: spec.title, instructions: spec.instructions, questions: [] };
}

// ---------------------------------------------------------------------------
// Format A (tests 22-27): TEST_DATA.parts
// ---------------------------------------------------------------------------

function normalizeFormatA(n: number, parts: any[]): MockTest {
  const groups: MockGroup[] = [];
  const sections: MockSection[] = [];
  let order = 0;

  for (const part of parts) {
    const sectionKey = SOURCE_KEY_TO_SECTION[String(part.key)];
    if (!sectionKey) throw new Error(`test${n}: unknown part key ${String(part.key)}`);
    const section = newSection(n, sectionKey);
    let listenCount = 0;
    let readCount = 0;
    const readGroupByKey = new Map<string, number>();

    for (const raw of part.questions || []) {
      order++;
      const questionId = `q_mock${n}_${pad(order, 3)}`;
      const where = `test${n} ${sectionKey} ${String(raw.id || order)}`;
      const { options, answerId } = prepareOptions(raw.options, raw.correct, questionId, where);
      let groupId: string | null = null;
      let prompt = "";
      let promptBn: string | null = null;
      let image: string | null = null;

      if (sectionKey === "vocabulary") {
        image = takeImage(`images/test${n}/q${order}`, raw.illustration);
        const sentence = raw.sentence
          ? `<div style="font-size:1.05em;margin-bottom:8px">${renderMarkedSentence(String(raw.sentence))}</div>`
          : "";
        prompt = sentence + (raw.askJa ? `<div>${esc(raw.askJa)}</div>` : "");
      } else if (sectionKey === "conversation") {
        const lines = Array.isArray(raw.dialogue)
          ? raw.dialogue.map((l: any) => ({ speaker: l?.s, text: l?.t }))
          : [];
        prompt =
          renderDialogue(lines) +
          (raw.askJa ? `<div style="margin-top:10px;font-weight:600">${esc(raw.askJa)}</div>` : "");
      } else if (sectionKey === "listening") {
        listenCount++;
        groupId = pushGroup(groups, {
          id: `grp_mock${n}_listen_${pad(listenCount)}`,
          kind: "AUDIO",
          passage: null,
          audio: `audio/test${n}/listen_${listenCount}.mp3`,
          transcripts: formatATranscript(raw.scriptLines),
        });
        prompt = raw.askJa ? esc(raw.askJa) : "";
        promptBn = raw.askBn ? esc(raw.askBn) : null;
      } else {
        const key = readingKey(raw);
        if (!readGroupByKey.has(key)) readGroupByKey.set(key, ++readCount);
        const gIdx = readGroupByKey.get(key)!;
        groupId = pushGroup(groups, {
          id: `grp_mock${n}_read_${pad(gIdx)}`,
          kind: "PASSAGE",
          passage: renderReadingCard(raw),
          audio: null,
          transcripts: null,
        });
        prompt = raw.askJa ? esc(raw.askJa) : "";
        promptBn = raw.askBn ? esc(raw.askBn) : null;
      }

      section.questions.push({
        id: questionId,
        sourceId: String(raw.id || order),
        order,
        marks: "0.00",
        prompt,
        promptBn,
        image,
        groupId,
        options,
        correctOptionId: answerId,
        explanationBn: raw.explainBn ? sanitizeInline(raw.explainBn) : null,
      });
    }

    assignMarks(section.questions);
    sections.push(section);
  }

  return makeTest(n, groups, sections);
}

// ---------------------------------------------------------------------------
// Format B (test 28): SECTIONS
// ---------------------------------------------------------------------------

function normalizeFormatB(n: number, rawSections: any[]): MockTest {
  const groups: MockGroup[] = [];
  const sections: MockSection[] = [];
  let order = 0;

  for (const rawSection of rawSections) {
    const sectionKey = SOURCE_KEY_TO_SECTION[String(rawSection.key)];
    if (!sectionKey) throw new Error(`test${n}: unknown section key ${String(rawSection.key)}`);
    const section = newSection(n, sectionKey);
    let listenCount = 0;
    let readCount = 0;

    (rawSection.questions || []).forEach((raw: any, entryIdx: number) => {
      const where = `test${n} ${sectionKey} #${entryIdx + 1}`;
      const assetBase = `images/test${n}/${SECTION_SPECS[sectionKey].suffix}_${entryIdx + 1}`;
      const image = takeImage(
        assetBase,
        firstAsset([raw.svg, raw.illust, raw.mapImg, raw.cardSvg, raw.cardImg])
      );

      if (sectionKey === "vocabulary") {
        order++;
        const questionId = `q_mock${n}_${pad(order, 3)}`;
        const prompt = String(raw.type) === "illust" ? esc(raw.label) : blankify(esc(raw.jp));
        const { options, answerId } = prepareOptions(raw.options, raw.answer, questionId, where);
        section.questions.push({
          id: questionId,
          sourceId: String(raw.id || `voc${entryIdx + 1}`),
          order,
          marks: "0.00",
          prompt,
          promptBn: null,
          image,
          groupId: null,
          options,
          correctOptionId: answerId,
          explanationBn: raw.explain ? sanitizeInline(raw.explain) : null,
        });
      } else if (sectionKey === "conversation") {
        order++;
        const questionId = `q_mock${n}_${pad(order, 3)}`;
        const lines = Array.isArray(raw.lines)
          ? raw.lines.map((l: any) => ({ speaker: l?.sp, text: l?.text }))
          : [];
        const { options, answerId } = prepareOptions(raw.options, raw.answer, questionId, where);
        section.questions.push({
          id: questionId,
          sourceId: String(raw.id || `conv${entryIdx + 1}`),
          order,
          marks: "0.00",
          prompt: renderDialogue(lines),
          promptBn: null,
          image,
          groupId: null,
          options,
          correctOptionId: answerId,
          explanationBn: raw.explain ? sanitizeInline(raw.explain) : null,
        });
      } else if (sectionKey === "listening") {
        listenCount++;
        const transcripts = formatBTranscript(raw.lines) || [];
        if (raw.summaryLabel) transcripts.unshift({ sp: "", jp: `【${String(raw.summaryLabel)}】` });
        const groupId = pushGroup(groups, {
          id: `grp_mock${n}_listen_${pad(listenCount)}`,
          kind: "AUDIO",
          passage: null,
          audio: `audio/test${n}/listen_${listenCount}.mp3`,
          transcripts: transcripts.length ? transcripts : null,
        });
        const subs: any[] = Array.isArray(raw.multi) && raw.multi.length ? raw.multi : [raw];
        for (const sub of subs) {
          order++;
          const questionId = `q_mock${n}_${pad(order, 3)}`;
          const subWhere = `${where} sub${order}`;
          const { options, answerId } = prepareOptions(sub.options, sub.answer, questionId, subWhere);
          section.questions.push({
            id: questionId,
            sourceId: `listen${listenCount}_${order}`,
            order,
            marks: "0.00",
            prompt: sub.q ? esc(sub.q) : "",
            promptBn: sub.qbn ? esc(sub.qbn) : null,
            image,
            groupId,
            options,
            correctOptionId: answerId,
            explanationBn: sub.explain ? sanitizeInline(sub.explain) : null,
          });
        }
      } else {
        readCount++;
        const passage = raw.passage
          ? renderReadingCard({ passageType: "text", passage: String(raw.passage) })
          : null;
        const groupId = pushGroup(groups, {
          id: `grp_mock${n}_read_${pad(readCount)}`,
          kind: "PASSAGE",
          passage,
          audio: null,
          transcripts: null,
        });
        const subs: any[] = Array.isArray(raw.multi) && raw.multi.length ? raw.multi : [raw];
        for (const sub of subs) {
          order++;
          const questionId = `q_mock${n}_${pad(order, 3)}`;
          const subWhere = `${where} sub${order}`;
          const { options, answerId } = prepareOptions(sub.options, sub.answer, questionId, subWhere);
          section.questions.push({
            id: questionId,
            sourceId: `read${readCount}_${order}`,
            order,
            marks: "0.00",
            prompt: sub.q ? esc(sub.q) : "",
            promptBn: sub.qbn ? esc(sub.qbn) : null,
            image,
            groupId,
            options,
            correctOptionId: answerId,
            explanationBn: sub.explain ? sanitizeInline(sub.explain) : null,
          });
        }
      }
    });

    assignMarks(section.questions);
    sections.push(section);
  }

  return makeTest(n, groups, sections);
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

function validate(n: number, test: MockTest): void {
  const questions = test.sections.flatMap((s) => s.questions);
  const ids = new Set<string>();
  for (const q of questions) {
    if (ids.has(q.id)) throw new Error(`test${n}: duplicate question id ${q.id}`);
    ids.add(q.id);
    if (!q.options.some((o) => o.id === q.correctOptionId)) {
      throw new Error(`test${n}: ${q.id} answer ${q.correctOptionId} not in options`);
    }
    if (q.image && !fs.existsSync(path.join(CACHE_DIR, q.image))) {
      throw new Error(`test${n}: missing image asset ${q.image}`);
    }
  }
  const groupIds = new Set(test.groups.map((g) => g.id));
  for (const q of questions) {
    if (q.groupId && !groupIds.has(q.groupId)) throw new Error(`test${n}: dangling group ${q.groupId}`);
  }
  for (const section of test.sections) {
    const total = section.questions.reduce((acc, q) => acc + Math.round(Number(q.marks) * 100), 0);
    if (total !== SECTION_TOTAL_HUNDREDTHS) {
      throw new Error(`test${n}: section ${section.id} marks total ${total / 100} != 62.50`);
    }
    if (!section.questions.length) throw new Error(`test${n}: empty section ${section.id}`);
  }
  const grand = test.sections.reduce(
    (acc, s) => acc + s.questions.reduce((a, q) => a + Math.round(Number(q.marks) * 100), 0),
    0
  );
  if (grand !== 25000) throw new Error(`test${n}: grand total ${grand / 100} != 250.00`);
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const refresh = process.argv.includes("--refresh");
  let grandQuestions = 0;
  let grandGroups = 0;
  let grandAudio = 0;
  let grandImages = 0;

  for (const n of TEST_NUMBERS) {
    const html = await loadSourceHtml(n, refresh);
    const test = n < 28 ? normalizeFormatA(n, parseFormatA(html)) : normalizeFormatB(n, parseFormatB(html));
    validate(n, test);
    writeJson(mockDataPath(n), test);

    const questions = test.sections.flatMap((s) => s.questions);
    const audio = test.groups.filter((g) => g.audio).length;
    const images = questions.filter((q) => q.image).length;
    grandQuestions += questions.length;
    grandGroups += test.groups.length;
    grandAudio += audio;
    grandImages += images;
    console.log(
      `test${n}: ${questions.length} questions, ${test.groups.length} groups, ${audio} listening scripts, ${images} images -> ${path.relative(
        process.cwd(),
        mockDataPath(n)
      )}`
    );
  }

  console.log(
    `\nDone: ${grandQuestions} questions, ${grandGroups} groups, ${grandAudio} listening scripts, ${grandImages} images across ${TEST_NUMBERS.length} tests.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
