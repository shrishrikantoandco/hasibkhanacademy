import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".mp3": "audio/mpeg",
};

export function mimeForFile(file: string): string {
  return MIME_BY_EXT[path.extname(file).toLowerCase()] || "application/octet-stream";
}

export function cloudinarySignature(params: Record<string, string>, apiSecret: string): string {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return crypto.createHash("sha1").update(toSign + apiSecret).digest("hex");
}

export interface CloudinaryUploadResult {
  /** Versioned secure URL returned by Cloudinary. */
  secureUrl: string;
  /** Version-less delivery URL, stable across overwrites. */
  deliveryUrl: string;
  publicId: string;
  bytes: number;
}

export async function uploadToCloudinary({
  filePath,
  publicId,
  resourceType,
  cloudName,
  apiKey,
  apiSecret,
}: {
  filePath: string;
  publicId: string;
  resourceType: "image" | "video";
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}): Promise<CloudinaryUploadResult> {
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signed: Record<string, string> = { overwrite: "true", public_id: publicId, timestamp };
  const signature = cloudinarySignature(signed, apiSecret);

  const form = new FormData();
  form.append(
    "file",
    new Blob([fs.readFileSync(filePath)], { type: mimeForFile(filePath) }),
    path.basename(filePath)
  );
  form.append("api_key", apiKey);
  form.append("timestamp", timestamp);
  form.append("public_id", publicId);
  form.append("overwrite", "true");
  form.append("signature", signature);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`, {
    method: "POST",
    body: form,
  });
  const body = (await res.json()) as {
    secure_url?: string;
    public_id?: string;
    bytes?: number;
    error?: { message?: string };
  };
  if (!res.ok || !body.secure_url) {
    throw new Error(
      `Cloudinary upload failed for ${publicId} (HTTP ${res.status}): ${body.error?.message || JSON.stringify(body).slice(0, 200)}`
    );
  }
  return {
    secureUrl: body.secure_url,
    deliveryUrl: `https://res.cloudinary.com/${cloudName}/${resourceType}/upload/${body.public_id}`,
    publicId: body.public_id || publicId,
    bytes: Number(body.bytes || 0),
  };
}
