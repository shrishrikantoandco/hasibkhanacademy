/* eslint-disable @typescript-eslint/no-explicit-any */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import type { MediaManifest, MediaManifestEntry } from "./types";

export const PROJECT_ROOT = process.cwd();
export const CACHE_DIR = path.join(PROJECT_ROOT, ".cache", "mock-assets");
export const SOURCE_DIR = path.join(CACHE_DIR, "source");
export const IMAGE_DIR = path.join(CACHE_DIR, "images");
export const AUDIO_DIR = path.join(CACHE_DIR, "audio");
export const AUDIO_PART_DIR = path.join(CACHE_DIR, "audio-parts");
export const DATA_DIR = path.join(PROJECT_ROOT, "prisma", "seeds", "data");
export const MANIFEST_PATH = path.join(DATA_DIR, "media-manifest.json");

export const TEST_NUMBERS = [22, 23, 24, 25, 26, 27, 28] as const;

export function sourceUrl(n: number): string {
  return `https://${n}-mocktest-irodorivai.netlify.app/`;
}

export function ensureDir(dir: string): void {
  fs.mkdirSync(dir, { recursive: true });
}

export function loadEnv(): void {
  const envPath = path.join(PROJECT_ROOT, ".env");
  if (fs.existsSync(envPath)) {
    try {
      process.loadEnvFile(envPath);
    } catch {
      // tsx may already have loaded it; ignore duplicate-load errors
    }
  }
}

export function readManifest(): MediaManifest {
  if (!fs.existsSync(MANIFEST_PATH)) {
    return { generatedAt: new Date(0).toISOString(), assets: {} };
  }
  return JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8")) as MediaManifest;
}

export function writeManifest(manifest: MediaManifest): void {
  ensureDir(DATA_DIR);
  manifest.generatedAt = new Date().toISOString();
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + "\n");
}

export function upsertManifestEntry(relPath: string, entry: MediaManifestEntry): void {
  const manifest = readManifest();
  manifest.assets[relPath] = { ...manifest.assets[relPath], ...entry };
  writeManifest(manifest);
}

export function readJson<T>(file: string): T {
  return JSON.parse(fs.readFileSync(file, "utf8")) as T;
}

export function writeJson(file: string, value: unknown): void {
  ensureDir(path.dirname(file));
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2) + "\n");
  fs.renameSync(tmp, file);
}

export function mockDataPath(n: number): string {
  return path.join(DATA_DIR, `mock_test_${n}.json`);
}

// ---------------------------------------------------------------------------
// Source fetching & parsing
// ---------------------------------------------------------------------------

export async function loadSourceHtml(n: number, refresh = false): Promise<string> {
  ensureDir(SOURCE_DIR);
  const file = path.join(SOURCE_DIR, `test${n}.html`);
  if (!refresh && fs.existsSync(file) && fs.statSync(file).size > 1000) {
    return fs.readFileSync(file, "utf8");
  }
  let lastError: unknown = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(sourceUrl(n));
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const html = await res.text();
      if (html.length < 1000) throw new Error("suspiciously short response");
      fs.writeFileSync(file, html);
      return html;
    } catch (err) {
      lastError = err;
      await new Promise((r) => setTimeout(r, attempt * 1500));
    }
  }
  throw new Error(`Failed to fetch ${sourceUrl(n)}: ${String(lastError)}`);
}

function scriptBlocks(html: string): string[] {
  return [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
}

/** Extracts a balanced JS object/array literal assigned after `marker`. */
export function extractValueLiteral(code: string, marker: string): string {
  const markerIdx = code.indexOf(marker);
  if (markerIdx < 0) throw new Error(`Marker not found: ${marker}`);
  const eq = code.indexOf("=", markerIdx);
  if (eq < 0) throw new Error(`Assignment not found for: ${marker}`);
  let i = eq + 1;
  while (i < code.length && /\s/.test(code[i])) i++;
  const open = code[i];
  if (open !== "{" && open !== "[") throw new Error(`Unexpected value start for ${marker}: ${open}`);
  const close = open === "{" ? "}" : "]";
  let depth = 0;
  let inStr: string | null = null;
  let inLineComment = false;
  let inBlockComment = false;
  let escaped = false;
  for (let j = i; j < code.length; j++) {
    const c = code[j];
    const next = code[j + 1];
    if (inLineComment) {
      if (c === "\n") inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      if (c === "*" && next === "/") {
        inBlockComment = false;
        j++;
      }
      continue;
    }
    if (inStr) {
      if (escaped) escaped = false;
      else if (c === "\\") escaped = true;
      else if (c === inStr) inStr = null;
      continue;
    }
    if (c === "/" && next === "/") {
      inLineComment = true;
      j++;
      continue;
    }
    if (c === "/" && next === "*") {
      inBlockComment = true;
      j++;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") {
      inStr = c;
      continue;
    }
    if (c === open) depth++;
    else if (c === close) {
      depth--;
      if (depth === 0) return code.slice(i, j + 1);
    }
  }
  throw new Error(`Unbalanced literal for ${marker}`);
}

export function parseFormatA(html: string): any[] {
  const code = scriptBlocks(html).join("\n");
  const literal = extractValueLiteral(code, "const TEST_DATA");
  const sandbox: any = {};
  vm.createContext(sandbox);
  vm.runInContext(`globalThis.TEST_DATA = ${literal};`, sandbox, { timeout: 5000 });
  const parts = sandbox.TEST_DATA?.parts;
  if (!Array.isArray(parts)) throw new Error("TEST_DATA.parts missing");
  return parts;
}

export function parseFormatB(html: string): any[] {
  const code = scriptBlocks(html).join("\n");
  const renderIdx = code.indexOf("// ---------- RENDERING ----------");
  const prefix = renderIdx > 0 ? code.slice(0, renderIdx) : code;
  const sandbox: any = {};
  vm.createContext(sandbox);
  vm.runInContext(`${prefix}\n;globalThis.__SECTIONS = SECTIONS;`, sandbox, { timeout: 5000 });
  const sections = sandbox.__SECTIONS;
  if (!Array.isArray(sections)) throw new Error("SECTIONS missing");
  return sections;
}

// ---------------------------------------------------------------------------
// Asset extraction
// ---------------------------------------------------------------------------

export function sanitizeSvg(svg: string): string {
  let out = svg
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/\son[a-z]+\s*=\s*"[^"]*"/gi, "")
    .replace(/\son[a-z]+\s*=\s*'[^']*'/gi, "")
    .trim();
  if (!/\sxmlns=/.test(out.slice(0, out.indexOf(">") + 1))) {
    out = out.replace(/^<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  return out + "\n";
}

export function saveSvg(relPath: string, svg: string): void {
  const full = path.join(CACHE_DIR, relPath);
  ensureDir(path.dirname(full));
  fs.writeFileSync(full, sanitizeSvg(svg));
}

const MIME_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/svg+xml": ".svg",
};

/** Saves a data: URI. Returns the extension used. */
export function saveDataUri(relPathWithoutExt: string, dataUri: string): string {
  const match = /^data:(image\/[a-z0-9.+-]+);base64,([\s\S]+)$/i.exec(dataUri.trim());
  if (!match) throw new Error("Unsupported data URI");
  const mime = match[1].toLowerCase();
  const ext = MIME_EXT[mime] || ".bin";
  const rel = relPathWithoutExt + ext;
  const full = path.join(CACHE_DIR, rel);
  ensureDir(path.dirname(full));
  fs.writeFileSync(full, Buffer.from(match[2], "base64"));
  return ext;
}

export function cachePath(relPath: string): string {
  return path.join(CACHE_DIR, relPath);
}
