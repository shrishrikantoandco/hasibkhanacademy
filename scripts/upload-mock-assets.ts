/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Uploads every extracted image/SVG and synthesized MP3 to Cloudinary and
 * records the permanent secure_url values in prisma/seeds/data/media-manifest.json.
 *
 * Uses Cloudinary's signed upload REST API directly (no SDK dependency).
 *
 * Run: pnpm upload:mocks [--force]
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  AUDIO_DIR,
  CACHE_DIR,
  IMAGE_DIR,
  MANIFEST_PATH,
  PROJECT_ROOT,
  ensureDir,
  loadEnv,
  readManifest,
  writeManifest,
} from "./mock/source";

const CONCURRENCY = 3;

const MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".mp3": "audio/mpeg",
};

function walk(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) =>
      entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)]
    );
}

function cloudinarySignature(params: Record<string, string>, apiSecret: string): string {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return crypto.createHash("sha1").update(toSign + apiSecret).digest("hex");
}

async function uploadOne(
  file: string,
  cloudName: string,
  apiKey: string,
  apiSecret: string
): Promise<{ rel: string; url: string; bytes: number; type: "image" | "audio" }> {
  const rel = path.relative(CACHE_DIR, file).split(path.sep).join("/");
  const ext = path.extname(file).toLowerCase();
  const type: "image" | "audio" = rel.startsWith("audio/") ? "audio" : "image";
  const resourceType = type === "audio" ? "video" : "image";
  const testDir = rel.split("/")[1]; // test22 ... test28
  const stem = rel.replace(/^[^/]+\/[^/]+\//, "").replace(/\.[^.]+$/, "");
  const publicId = `hasib-khan-academy/mock-tests/${testDir}/${rel.split("/")[0]}/${stem}`;

  const timestamp = String(Math.floor(Date.now() / 1000));
  const signed: Record<string, string> = { overwrite: "true", public_id: publicId, timestamp };
  const signature = cloudinarySignature(signed, apiSecret);

  const form = new FormData();
  form.append("file", new Blob([fs.readFileSync(file)], { type: MIME[ext] || "application/octet-stream" }), path.basename(file));
  form.append("api_key", apiKey);
  form.append("timestamp", timestamp);
  form.append("public_id", publicId);
  form.append("overwrite", "true");
  form.append("signature", signature);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`, {
    method: "POST",
    body: form,
  });
  const body = (await res.json()) as any;
  if (!res.ok || !body.secure_url) {
    throw new Error(`Cloudinary upload failed for ${rel} (HTTP ${res.status}): ${JSON.stringify(body).slice(0, 300)}`);
  }
  return { rel, url: body.secure_url as string, bytes: Number(body.bytes || 0), type };
}

async function main() {
  loadEnv();
  const force = process.argv.includes("--force");
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME || "";
  const apiKey = process.env.CLOUDINARY_API_KEY || "";
  const apiSecret = process.env.CLOUDINARY_API_SECRET || "";
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET must be set in .env");
  }

  const files = [...walk(IMAGE_DIR), ...walk(AUDIO_DIR)].filter((f) => MIME[path.extname(f).toLowerCase()]);
  if (!files.length) {
    console.log("Nothing to upload. Run pnpm scrape:mocks and pnpm audio:mocks first.");
    return;
  }

  const manifest = readManifest();
  const pending = files.filter((file) => {
    const rel = path.relative(CACHE_DIR, file).split(path.sep).join("/");
    return force || !manifest.assets[rel]?.url;
  });
  console.log(
    `${files.length} assets, ${pending.length} to upload (${files.length - pending.length} already in manifest).`
  );

  let cursor = 0;
  let uploaded = 0;
  let failed = 0;
  const results: Array<{ rel: string; url: string; bytes: number; type: "image" | "audio" }> = [];
  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, pending.length) }, async () => {
      while (cursor < pending.length) {
        const file = pending[cursor++];
        try {
          const result = await uploadOne(file, cloudName, apiKey, apiSecret);
          results.push(result);
          uploaded++;
          console.log(`  uploaded ${result.rel} -> ${result.url}`);
        } catch (err) {
          failed++;
          console.error(`  FAILED ${path.relative(CACHE_DIR, file)}: ${String((err as Error)?.message || err)}`);
        }
      }
    })
  );

  // Merge once at the end so concurrent workers cannot clobber each other's entries.
  if (results.length) {
    const fresh = readManifest();
    for (const result of results) {
      fresh.assets[result.rel] = {
        type: result.type,
        url: result.url,
        bytes: result.bytes,
        uploadedAt: new Date().toISOString(),
      };
    }
    writeManifest(fresh);
  }

  // Keep the manifest file present even when everything was skipped.
  if (!fs.existsSync(MANIFEST_PATH)) {
    ensureDir(path.dirname(MANIFEST_PATH));
    writeManifest(readManifest());
  }
  console.log(`\nUpload done: ${uploaded} uploaded, ${failed} failed. Manifest: ${path.relative(PROJECT_ROOT, MANIFEST_PATH)}`);
  if (failed) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
