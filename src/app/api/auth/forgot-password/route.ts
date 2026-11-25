import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";
import { sendVerificationEmail } from "@/lib/mailer";
import { z } from "zod";

const schema = z.object({
  email: z.string().email(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email } = schema.parse(body);
    const user = await prisma.user.findUnique({ where: { email } });
    // Always respond success to avoid enumeration
    if (!user || !user.email) {
      return NextResponse.json({ success: true, message: "If the email exists, a reset link was sent." });
    }
    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetExpires = new Date(Date.now() + 60 * 60 * 1000);
    await prisma.user.update({
      where: { id: user.id },
      data: { resetToken, resetExpires },
    });
    // reuse mailer? send reset email via nodemailer inline
    const { sendResetEmail } = await import("@/lib/mailer");
    await sendResetEmail(user.email, user.name, resetToken).catch((e) => console.error(e));
    return NextResponse.json({ success: true, message: "If the email exists, a reset link was sent." });
  } catch (err) {
    const error = err as Error;
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
EOF