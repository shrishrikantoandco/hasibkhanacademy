import { requireAdmin } from "@/lib/require-admin";
import { NextResponse } from "next/server";
import * as fs from "fs";
import * as path from "path";

export async function GET() {
  try {
    const jsonPath = path.join(process.cwd(), "public", "success-images.json");
    if (!fs.existsSync(jsonPath)) {
      return NextResponse.json({ success: true, images: [] });
    }

    const data = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));
    return NextResponse.json({ success: true, total: data.length, images: data });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
