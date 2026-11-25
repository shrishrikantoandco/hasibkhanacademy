import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

export async function requireAdmin() {
  const session = await auth();
  const role = (session?.user as unknown as { role?: string })?.role;
  if (role !== "ADMIN") {
    return { ok: false as const, response: NextResponse.json({ success: false, error: "Admin access required" }, { status: 403 }) };
  }
  return { ok: true as const, session };
}
