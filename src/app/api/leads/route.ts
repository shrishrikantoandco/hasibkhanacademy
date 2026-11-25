import { NextResponse } from "next/server";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const leadSchema = z.object({
  name: z.string().min(2, "Name is required"),
  phone: z.string().min(10, "Valid phone number is required"),
  email: z.string().email().optional().or(z.literal("")),
  courseId: z.string().optional(),
  notes: z.string().optional(),
  source: z.string().default("enroll-form"),
});

export async function POST(req: Request) {
  const rl = rateLimit(`leads:${clientIp(req)}`, 20, 10 * 60_000);
  if (!rl.ok) return NextResponse.json({ success: false, error: "Too many requests. Try again later." }, { status: 429 });
  try {
    const body = await req.json();
    const parsed = leadSchema.parse(body);

    const lead = await prisma.lead.create({
      data: {
        name: parsed.name,
        phone: parsed.phone,
        email: parsed.email || null,
        courseId: parsed.courseId || null,
        notes: parsed.notes || null,
        source: parsed.source,
        status: "NEW",
      },
      include: {
        course: true,
      },
    });

    // Generate WhatsApp redirect text
    const courseName = lead.course ? lead.course.titleBn : "জাপানি ভাষা কোর্স";
    const waText = encodeURIComponent(
      `হ্যালো হাসিব সেন্সেই, আমি ${lead.name} (${lead.phone})। আমি "${courseName}" এ ভর্তি হতে চাই।`
    );
    const waUrl = `https://wa.me/8801764874338?text=${waText}`;

    return NextResponse.json({
      success: true,
      leadId: lead.id,
      waUrl,
    });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 400 }
    );
  }
}
