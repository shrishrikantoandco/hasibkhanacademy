import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { sendStudentOnboardingEmail } from "@/lib/mailer";
import { claimGuestAttemptsForUser } from "@/lib/cbt-claim";
import { normalizeEmail, normalizePhone } from "@/lib/cbt-identity";
import { db } from "@/lib/firebase";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { verifyFirebaseIdToken } from "@/lib/firebase-token";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const authHeader = req.headers.get("authorization");
    const bearerToken = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : undefined;
    const idToken =
      bearerToken || (typeof body.idToken === "string" ? body.idToken : undefined);

    if (!idToken) {
      return NextResponse.json(
        { success: false, error: "Firebase ID token is required" },
        { status: 401 }
      );
    }

    const verified = await verifyFirebaseIdToken(idToken);
    if (!verified) {
      return NextResponse.json(
        { success: false, error: "Invalid or expired Firebase ID token" },
        { status: 401 }
      );
    }

    const uid = verified.uid;
    const { name, image, phone } = body;

    const cleanEmail = normalizeEmail(verified.email);
    const cleanName = name
      ? (name as string).trim()
      : verified.name?.trim() || "Student";
    const cleanImage = image
      ? (image as string).trim()
      : verified.picture?.trim() || null;
    const cleanPhone = normalizePhone(phone);

    // Check if user exists by email, phone, or uid
    let user = null;
    if (cleanEmail) {
      user = await prisma.user.findFirst({
        where: { email: { equals: cleanEmail, mode: "insensitive" } },
      });
    }

    if (!user && cleanPhone) {
      user = await prisma.user.findUnique({
        where: { phone: cleanPhone },
      }).catch(() => null);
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
      if (!user.emailVerifiedAt && cleanEmail && verified.emailVerified) {
        updateData.emailVerifiedAt = new Date();
      }
      if (cleanName && user.name === "Student") {
        updateData.name = cleanName;
      }
      if (cleanPhone && !user.phone) {
        const phoneOwner = await prisma.user.findUnique({ where: { phone: cleanPhone }, select: { id: true } }).catch(() => null);
        if (!phoneOwner || phoneOwner.id === user.id) {
          updateData.phone = cleanPhone;
        }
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
          emailVerifiedAt: verified.emailVerified ? new Date() : null,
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
          message: `${cleanName}, আপনার অ্যাকাউন্ট চালু হয়েছে। ফ্রি মক টেস্ট দিন অথবা আপনার পছন্দের কোর্স বেছে নিন।`,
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
