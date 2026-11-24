import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import crypto from "crypto";
import fs from "fs";
import path from "path";

export async function POST(req: Request) {
  try {
    const session = await auth();
    const userRole = (session?.user as unknown as { role?: string })?.role;
    if (userRole !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 403 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ success: false, error: "No file provided" }, { status: 400 });
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME || "dklikxmpm";
    const apiKey = process.env.CLOUDINARY_API_KEY || "262364441674455";
    const apiSecret = process.env.CLOUDINARY_API_SECRET || "zn3Pa45dO3oN_lxN9AcD4mVG2Gg";
    const folder = "hasib-khan-academy/success";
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

    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: "POST",
      body: uploadFormData,
    });

    const data = await res.json();
    if (!res.ok || data.error) {
      return NextResponse.json(
        { success: false, error: data.error?.message || "Cloudinary upload failed" },
        { status: 500 }
      );
    }

    // Append to public/success-images.json if exists
    try {
      const jsonPath = path.join(process.cwd(), "public", "success-images.json");
      let imagesList: any[] = [];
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
      console.error("Error updating success-images.json manifest:", saveErr);
    }

    return NextResponse.json({
      success: true,
      url: data.secure_url,
      publicId: data.public_id,
      width: data.width,
      height: data.height,
      bytes: data.bytes,
      filename: file.name,
    });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
