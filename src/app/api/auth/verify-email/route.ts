import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token");
  if (!token) return NextResponse.redirect(new URL("/login?error=missing-token", req.url));
  const user = await prisma.user.findFirst({ where: { verificationToken: token } });
  if (!user) return NextResponse.redirect(new URL("/login?error=invalid-token", req.url));
  await prisma.user.update({ where: { id: user.id }, data: { emailVerifiedAt: new Date(), verificationToken: null } });
  return NextResponse.redirect(new URL("/login?verified=true", req.url));
}

export async function POST(req: Request) {
  try {
    const { token } = await req.json();
    if (!token || typeof token !== "string") return NextResponse.json({ success: false, error: "Token required" }, { status: 400 });
    const user = await prisma.user.findFirst({ where: { verificationToken: token } });
    if (!user) return NextResponse.json({ success: false, error: "Invalid token" }, { status: 400 });
    await prisma.user.update({ where: { id: user.id }, data: { emailVerifiedAt: new Date(), verificationToken: null } });
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    return NextResponse.json({ success: false, error: (err as Error).message }, { status: 500 });
  }
}
