import { NextResponse } from "next/server";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { sendVerificationEmail } from "@/lib/mailer";
import { claimGuestAttemptsForUser } from "@/lib/cbt-claim";
import { normalizeEmail, normalizePhone } from "@/lib/cbt-identity";
import { z } from "zod";

const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  phone: z.string().optional().or(z.literal("")),
  email: z.string().email().optional().or(z.literal("")),
  password: z.string().min(6, "Password must be at least 6 characters"),
  source: z.string().optional().default("web-register"),
}).refine((data) => !!data.phone || !!data.email, {
  message: "Either phone or email must be provided",
  path: ["phone"],
});

export async function POST(req: Request) {
  const rl = rateLimit(`register:${clientIp(req)}`, 10, 10 * 60_000);
  if (!rl.ok) return NextResponse.json({ success: false, error: "Too many requests. Try again later." }, { status: 429 });
  try {
    const body = await req.json();
    const data = registerSchema.parse(body);

    const phone = normalizePhone(data.phone);
    const email = normalizeEmail(data.email);

    // Check duplicate phone
    if (phone) {
      const existingPhone = await prisma.user.findUnique({
        where: { phone },
      });
      if (existingPhone) {
        return NextResponse.json(
          { success: false, error: "এই ফোন নম্বর দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট রয়েছে। অনুগ্রহ করে লগইন করুন।" },
          { status: 400 }
        );
      }
    }

    // Check duplicate email
    if (email) {
      const existingEmail = await prisma.user.findUnique({
        where: { email },
      });
      if (existingEmail) {
        return NextResponse.json(
          { success: false, error: "এই ইমেইল দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট রয়েছে। অনুগ্রহ করে লগইন করুন।" },
          { status: 400 }
        );
      }
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const verificationToken = email ? crypto.randomBytes(32).toString("hex") : null;

    const user = await prisma.user.create({
      data: {
        name: data.name,
        phone,
        email,
        passwordHash,
        role: "STUDENT",
        locale: "bn",
        verificationToken,
      },
    });

    // Create lead entry if signed up from free mock test or web
    await prisma.lead.create({
      data: {
        name: data.name,
        phone: phone || "No Phone",
        email: email || null,
        userId: user.id,
        source: data.source,
        status: "NEW",
      },
    });

    await claimGuestAttemptsForUser({ id: user.id, phone, email }, "register").catch((err) => {
      console.error("Failed to claim guest attempts:", err);
    });

    // Send verification email asynchronously if email was provided
    if (email && verificationToken) {
      sendVerificationEmail(email, data.name, verificationToken).catch((err) => {
        console.error("Failed to send verification email:", err);
      });
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
      message: email
        ? "রেজিস্ট্রেশন সফল হয়েছে! আপনার ইমেইল যাচাই করার জন্য একটি লিংক পাঠানো হয়েছে।"
        : "রেজিস্ট্রেশন সফল হয়েছে! আপনি এখন লগইন করতে পারেন।",
    });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 400 }
    );
  }
}
