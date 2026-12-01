import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const createSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  locale: z.enum(["bn", "en"]).optional().default("bn"),
});

export async function GET() {
  const session = await auth();
  const userId = (session?.user as unknown as { id?: string })?.id;
  if (!userId) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const sessions = await prisma.aiChatSession.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    take: 25,
    select: {
      id: true,
      title: true,
      locale: true,
      updatedAt: true,
      _count: { select: { messages: true } },
    },
  });

  return NextResponse.json({ success: true, sessions });
}

export async function POST(req: Request) {
  const session = await auth();
  const userId = (session?.user as unknown as { id?: string })?.id;
  if (!userId) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = createSchema.parse(await req.json().catch(() => ({})));
    const created = await prisma.aiChatSession.create({
      data: {
        userId,
        title: body.title || "New Chat",
        locale: body.locale,
      },
      select: {
        id: true,
        title: true,
        locale: true,
        updatedAt: true,
        _count: { select: { messages: true } },
      },
    });

    return NextResponse.json({ success: true, session: created });
  } catch (err: unknown) {
    const error = err as Error;
    const status = error.name === "ZodError" ? 400 : 500;
    return NextResponse.json(
      { success: false, error: status === 400 ? "Invalid request." : "Failed to create session." },
      { status },
    );
  }
}
