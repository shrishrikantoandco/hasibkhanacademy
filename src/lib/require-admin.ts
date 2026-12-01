import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function requireAdmin() {
  const session = await auth();
  const userId = session?.user?.id;
  const role = (session?.user as unknown as { role?: string })?.role;
  if (!userId || role !== "ADMIN") {
    return {
      ok: false as const,
      response: NextResponse.json(
        { success: false, error: "Admin access required" },
        { status: 403 }
      ),
    };
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });

  if (dbUser?.role !== "ADMIN") {
    return {
      ok: false as const,
      response: NextResponse.json(
        { success: false, error: "Admin access required" },
        { status: 403 }
      ),
    };
  }

  return { ok: true as const, session };
}
