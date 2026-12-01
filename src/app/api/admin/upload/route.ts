import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import crypto from "crypto";
import fs from "fs";
import path from "path";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);
const ALLOWED_AUDIO_TYPES = new Set([
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/ogg",
  "audio/mp4",
  "audio/aac",
  "audio/webm",
]);

function inferResourceType(file: File, requested?: string | null) {
  if (requested === "image" || requested === "video" || requested === "raw") {
    return requested;
  }
  if (ALLOWED_AUDIO_TYPES.has(file.type) || file.type.startsWith("audio/")) {
    return "video"; // Cloudinary uses video resource type for audio
  }
  return "image";
}

function sanitizeFolder(input: string | null) {
  const fallback = "hasib-khan-academy/uploads";
  if (!input) return fallback;
  const clean = input
    .trim()
    .replace(/[^a-zA-Z0-9/_-]/g, "")
    .replace(/\/+/g, "/")
    .replace(/^\/|\/$/g, "");
  if (!clean || clean.includes("..")) return fallback;
  return clean.slice(0, 120);
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin.ok) return admin.response;

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const purpose = String(formData.get("purpose") || "general");
    const requestedResourceType = formData.get("resourceType");
    const folderInput = formData.get("folder");

    if (!file) {
      return NextResponse.json({ success: false, error: "No file provided" }, { status: 400 });
    }

    const resourceType = inferResourceType(
      file,
      typeof requestedResourceType === "string" ? requestedResourceType : null
    );

    if (resourceType === "image" && !ALLOWED_IMAGE_TYPES.has(file.type) && !file.type.startsWith("image/")) {
      return NextResponse.json({ success: false, error: "Unsupported image type" }, { status: 400 });
    }
    if (resourceType === "video" && !ALLOWED_AUDIO_TYPES.has(file.type) && !file.type.startsWith("audio/") && !file.type.startsWith("video/")) {
      return NextResponse.json({ success: false, error: "Unsupported audio/media type" }, { status: 400 });
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;
    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.",
        },
        { status: 500 }
      );
    }

    const folder =
      purpose === "success-story"
        ? "hasib-khan-academy/success"
        : sanitizeFolder(typeof folderInput === "string" ? folderInput : null);
    const timestamp = Math.floor(Date.now() / 1000);

    const params: Record<string, string | number> = { folder, timestamp };
    const sortedParams = Object.keys(params)
      .sort()
      .map((k) => `${k}=${params[k]}`)
      .join("&");
    const signature = crypto
      .createHash("sha1")
      .update(sortedParams + apiSecret)
      .digest("hex");

    const uploadFormData = new FormData();
    uploadFormData.append("folder", folder);
    uploadFormData.append("timestamp", String(timestamp));
    uploadFormData.append("api_key", apiKey);
    uploadFormData.append("signature", signature);
    uploadFormData.append("file", file);

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
      {
        method: "POST",
        body: uploadFormData,
      }
    );

    const data = await res.json();
    if (!res.ok || data.error) {
      return NextResponse.json(
        { success: false, error: data.error?.message || "Cloudinary upload failed" },
        { status: 500 }
      );
    }

    if (purpose === "success-story" && process.env.NODE_ENV !== "production") {
      try {
        const jsonPath = path.join(process.cwd(), "public", "success-images.json");
        let imagesList: unknown[] = [];
        if (fs.existsSync(jsonPath)) {
          imagesList = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));
        }
        const newImageItem = {
          filename: file.name,
          public_id: data.public_id,
          secure_url: data.secure_url,
          width: data.width,
          height: data.height,
          bytes: data.bytes,
        };
        imagesList.unshift(newImageItem);
        fs.writeFileSync(jsonPath, JSON.stringify(imagesList, null, 2));
      } catch (saveErr) {
        console.warn("Skipping local success-images.json manifest update:", saveErr);
      }
    }

    return NextResponse.json({
      success: true,
      url: data.secure_url,
      publicId: data.public_id,
      width: data.width,
      height: data.height,
      bytes: data.bytes,
      filename: file.name,
      resourceType: data.resource_type || resourceType,
      format: data.format || null,
      duration: data.duration || null,
    });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
