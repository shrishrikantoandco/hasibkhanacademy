import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { success: false, error: "Use /api/admin/ai/generate for admin-only AI assist." },
    { status: 410 }
  );
}
