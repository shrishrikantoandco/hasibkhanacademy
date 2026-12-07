/**
 * Synthesizes multi-speaker Japanese listening audio for tests 22-28.
 *
 * Primary provider: Microsoft Edge Neural TTS (free, native ja-JP voices).
 * Fallback: OpenAI TTS, only when a real OpenAI key (sk-...) is configured.
 *
 * Each speaker turn is cached by (voice, rate, text) so the run is resumable.
 * Turns are stitched together with ~450ms of silence into one MP3 per script.
 *
 * Run: pnpm audio:mocks [--force]
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import type { Mp3Encoder as Mp3EncoderType } from "@breezystack/lamejs";
import {
  AUDIO_PART_DIR,
  CACHE_DIR,
  TEST_NUMBERS,
  ensureDir,
  loadEnv,
  mockDataPath,
  readJson,
} from "./mock/source";
import type { MockTest, MockTranscriptLine } from "./mock/types";

const RATE = "-8%";
const VOICES = {
  male: "ja-JP-KeitaNeural",
  female: "ja-JP-NanamiNeural",
} as const;

type Gender = keyof typeof VOICES;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function genderForSpeaker(sp: string): Gender {
  const s = sp.trim();
  if (["M", "男", "男性", "A", "a"].includes(s)) return "male";
  return "female";
}

interface Turn {
  sp: string;
  gender: Gender;
  text: string;
}

/** Merges consecutive lines from the same speaker; drops untagged metadata. */
function turnsFromTranscript(lines: MockTranscriptLine[]): Turn[] {
  const turns: Turn[] = [];
  for (const line of lines) {
    const text = String(line.jp || "").trim();
    if (!text || !String(line.sp || "").trim()) continue;
    const gender = genderForSpeaker(line.sp);
    const last = turns[turns.length - 1];
    if (last && last.gender === gender && last.sp === line.sp) {
      last.text += /[。！？!?]$/.test(last.text) ? "" : " ";
      last.text += text;
    } else {
      turns.push({ sp: line.sp, gender, text });
    }
  }
  return turns;
}

async function synthEdge(text: string, voice: string): Promise<Buffer> {
  const tts = new MsEdgeTTS();
  try {
    await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = await tts.toStream(text, { rate: RATE });
    const chunks: Buffer[] = [];
    for await (const chunk of audioStream) chunks.push(Buffer.from(chunk as Uint8Array));
    const buf = Buffer.concat(chunks);
    if (buf.length < 500) throw new Error(`suspiciously small audio (${buf.length} bytes)`);
    return buf;
  } finally {
    try {
      tts.close();
    } catch {
      // ignore
    }
  }
}

async function synthOpenAI(text: string, gender: Gender): Promise<Buffer> {
  const key = process.env.OPENAI_API_KEY || "";
  const res = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "tts-1",
      voice: gender === "male" ? "onyx" : "nova",
      input: text,
      response_format: "mp3",
    }),
  });
  if (!res.ok) throw new Error(`OpenAI TTS HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return Buffer.from(await res.arrayBuffer());
}

function cacheKey(text: string, voice: string): string {
  return crypto.createHash("sha1").update(`${voice}|${RATE}|${text}`).digest("hex").slice(0, 24);
}

async function synthTurn(text: string, voice: string, gender: Gender): Promise<Buffer> {
  ensureDir(AUDIO_PART_DIR);
  const cacheFile = path.join(AUDIO_PART_DIR, `${cacheKey(text, voice)}.mp3`);
  if (fs.existsSync(cacheFile) && fs.statSync(cacheFile).size > 500) {
    return fs.readFileSync(cacheFile);
  }

  let lastError: unknown = null;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const buf = await synthEdge(text, voice);
      fs.writeFileSync(cacheFile, buf);
      return buf;
    } catch (err) {
      lastError = err;
      console.warn(`  edge attempt ${attempt}/4 failed: ${String((err as Error)?.message || err)}`);
      await sleep(attempt * 1500);
    }
  }

  if ((process.env.OPENAI_API_KEY || "").startsWith("sk-")) {
    console.warn("  falling back to OpenAI TTS");
    const buf = await synthOpenAI(text, gender);
    fs.writeFileSync(cacheFile, buf);
    return buf;
  }

  throw new Error(`TTS failed for "${text.slice(0, 40)}...": ${String(lastError)}`);
}

let silenceCache: Buffer | null = null;
let Mp3EncoderCtor: typeof Mp3EncoderType | null = null;

async function getMp3Encoder(): Promise<typeof Mp3EncoderType> {
  if (!Mp3EncoderCtor) {
    // The package's CommonJS entry is an IIFE with no exports, so load the ESM
    // build dynamically even when this script runs as CJS through tsx.
    const mod = await import("@breezystack/lamejs");
    Mp3EncoderCtor = mod.Mp3Encoder;
  }
  return Mp3EncoderCtor;
}

/** 400ms of MP3 silence (~450ms after encoder delay). */
async function silenceMp3(ms = 400): Promise<Buffer> {
  if (silenceCache) return silenceCache;
  const Mp3Encoder = await getMp3Encoder();
  const encoder = new Mp3Encoder(1, 24000, 48);
  const samples = Math.round((24000 * ms) / 1000);
  const pcm = new Int16Array(samples);
  const chunks: Buffer[] = [];
  for (let i = 0; i < samples; i += 1152) {
    const chunk = encoder.encodeBuffer(pcm.subarray(i, Math.min(samples, i + 1152)));
    if (chunk.length) chunks.push(Buffer.from(chunk));
  }
  const tail = encoder.flush();
  if (tail.length) chunks.push(Buffer.from(tail));
  silenceCache = Buffer.concat(chunks);
  return silenceCache;
}

function assemble(turnBuffers: Buffer[], silence: Buffer): Buffer {
  const parts: Buffer[] = [];
  turnBuffers.forEach((buf, i) => {
    parts.push(buf);
    if (i < turnBuffers.length - 1) parts.push(silence);
  });
  return Buffer.concat(parts);
}

async function main() {
  loadEnv();
  const force = process.argv.includes("--force");
  let generated = 0;
  let skipped = 0;

  for (const n of TEST_NUMBERS) {
    const test = readJson<MockTest>(mockDataPath(n));
    const audioGroups = test.groups.filter((g) => g.kind === "AUDIO" && g.audio);
    console.log(`\ntest${n}: ${audioGroups.length} listening scripts`);
    for (const group of audioGroups) {
      const rel = group.audio!;
      const outFile = path.join(CACHE_DIR, rel);
      if (!force && fs.existsSync(outFile) && fs.statSync(outFile).size > 5000) {
        skipped++;
        continue;
      }
      const turns = turnsFromTranscript(group.transcripts || []);
      if (!turns.length) {
        console.warn(`  ${group.id}: no spoken transcript, skipping`);
        continue;
      }
      const buffers: Buffer[] = [];
      for (const turn of turns) {
        buffers.push(await synthTurn(turn.text, VOICES[turn.gender], turn.gender));
      }
      const audio = assemble(buffers, await silenceMp3());
      ensureDir(path.dirname(outFile));
      fs.writeFileSync(outFile, audio);
      generated++;
      console.log(`  ${group.id}: ${turns.length} turns -> ${(audio.length / 1024).toFixed(1)} KB`);
    }
  }

  console.log(`\nAudio done: ${generated} generated, ${skipped} already present.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
