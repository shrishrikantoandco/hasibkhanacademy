import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { sendStudentOnboardingEmail } from "@/lib/mailer";
import { claimGuestAttemptsForUser } from "@/lib/cbt-claim";
import { normalizeEmail, normalizePhone } from "@/lib/cbt-identity";
import { db } from "@/lib/firebase";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { uid, email, name, image, phone } = body;

    if (!uid) {
      return NextResponse.json({ success: false, error: "UID is required" }, { status: 400 });
    }

    const cleanEmail = normalizeEmail(email);
    const cleanName = name ? (name as string).trim() : "Student";
    const cleanImage = image ? (image as string).trim() : null;
    const cleanPhone = normalizePhone(phone);

    // Check if user exists by email or uid
    let user = null;
    if (cleanEmail) {
      user = await prisma.user.findFirst({
        where: { email: { equals: cleanEmail, mode: "insensitive" } },
      });
    }

    if (!user) {
      user = await prisma.user.findUnique({
        where: { id: uid },
      }).catch(() => null);
    }

    let isNewUser = false;

    if (user) {
      // Update image and verified date if provided
      const updateData: Record<string, unknown> = {};
      if (cleanImage && user.image !== cleanImage) {
        updateData.image = cleanImage;
      }
      if (!user.emailVerifiedAt && cleanEmail) {
        updateData.emailVerifiedAt = new Date();
      }
      if (cleanName && user.name === "Student") {
        updateData.name = cleanName;
      }
      if (cleanPhone && !user.phone) {
        updateData.phone = cleanPhone;
      }

      if (Object.keys(updateData).length > 0) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: updateData,
        });
      }
    } else {
      isNewUser = true;
      // Auto-provision brand new STUDENT in Neon PostgreSQL database
      const randomHash = await bcrypt.hash(uid + "hka_google_secure_salt", 10);
      user = await prisma.user.create({
        data: {
          id: uid,
          name: cleanName,
          email: cleanEmail,
          phone: cleanPhone || null,
          image: cleanImage,
          passwordHash: randomHash,
          role: "STUDENT",
          locale: "bn",
          emailVerifiedAt: new Date(),
        },
      });

      // Synchronize student into CRM Leads pipeline
      await prisma.lead.create({
        data: {
          name: cleanName,
          phone: phone || "Google Auth",
          email: cleanEmail,
          userId: user.id,
          source: "google-auth",
          status: "NEW",
        },
      }).catch(() => null);

      // Send personalized welcome notification directly to Firestore
      try {
        const welcomeNotifRef = doc(db, "users", user.id, "notifications", "welcome-" + Date.now());
        await setDoc(welcomeNotifRef, {
          title: "হাসিব খান একাডেমিতে স্বাগতম! 🇯🇵",
          message: `${cleanName}, আপনার শিক্ষার্থী অ্যাকাউন্ট সফলভাবে সক্রিয় হয়েছে। ফ্রি মক টেস্ট দিন এবং আপনার প্রয়োজনীয় জাপানি ভাষা কোর্স বেছে নিন।`,
          type: "announcement",
          link: "/portal",
          read: false,
          createdAt: serverTimestamp(),
        });
      } catch (e) {
        console.warn("Could not write Firestore welcome notification:", e);
      }

      // Send onboarding welcome email if email is present
      if (cleanEmail) {
        sendStudentOnboardingEmail({
          to: cleanEmail,
          name: cleanName,
        }).catch((err) => console.warn("Onboarding email error:", err));
      }
    }

    await claimGuestAttemptsForUser({ id: user.id, phone: user.phone || cleanPhone, email: user.email || cleanEmail }, "auth-sync").catch((err) => {
      console.warn("Failed to claim guest attempts on sync:", err);
    });

    return NextResponse.json({
      success: true,
      isNewUser,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        role: user.role,
      },
    });
  } catch (error: unknown) {
    console.error("Auth sync error:", error);
    return NextResponse.json(
      { success: false, error: (error as Error).message || "Sync failed" },
      { status: 500 }
    );
  }
}
