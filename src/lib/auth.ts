import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { verifyFirebaseIdToken } from "@/lib/firebase-token";

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  providers: [
    Credentials({
      id: "credentials",
      name: "Phone or Email",
      credentials: {
        identifier: { label: "Phone or Email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.identifier || !credentials?.password) {
          return null;
        }

        const identifier = (credentials.identifier as string).trim();
        const password = credentials.password as string;

        const isEmail = identifier.includes("@");
        const user = await prisma.user.findFirst({
          where: isEmail
            ? { email: { equals: identifier, mode: "insensitive" } }
            : { phone: identifier },
        });

        if (!user || !user.passwordHash) {
          return null;
        }

        const isValid = await bcrypt.compare(password, user.passwordHash);
        if (!isValid) {
          return null;
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          locale: user.locale,
          image: user.image,
        };
      },
    }),
    Credentials({
      id: "firebase-auth",
      name: "Firebase Auth",
      credentials: {
        idToken: { label: "Firebase ID Token", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.idToken || typeof credentials.idToken !== "string") {
          return null;
        }

        const verified = await verifyFirebaseIdToken(credentials.idToken);
        if (!verified) {
          return null;
        }

        const uid = verified.uid;
        const email = verified.email?.trim().toLowerCase() || null;
        const name = verified.name?.trim() || email?.split("@")[0] || "Student";
        const image = verified.picture?.trim() || null;

        // Find existing user in Prisma by email or ID
        let user = null;
        if (email) {
          user = await prisma.user.findFirst({
            where: { email: { equals: email, mode: "insensitive" } },
          });
        }
        if (!user) {
          user = await prisma.user.findUnique({
            where: { id: uid },
          }).catch(() => null);
        }

        // If user exists, ensure avatar image is updated if Google provides one
        if (user) {
          if (image && user.image !== image) {
            user = await prisma.user.update({
              where: { id: user.id },
              data: { image },
            });
          }
        } else {
          // If user does not exist in Prisma, provision their student record
          const randomHash = await bcrypt.hash(uid + "hka_firebase_secure", 10);
          user = await prisma.user.create({
            data: {
              id: uid,
              name,
              email,
              image,
              passwordHash: randomHash,
              role: "STUDENT",
              locale: "bn",
              emailVerifiedAt: verified.emailVerified ? new Date() : null,
            },
          });
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          locale: user.locale,
          image: user.image || image,
        };
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
    updateAge: 24 * 60 * 60,
  },
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.role = (user as unknown as { role: string }).role;
        token.phone = (user as unknown as { phone?: string }).phone;
        token.locale = (user as unknown as { locale?: string }).locale;
        token.picture = (user as unknown as { image?: string })?.image;
      }
      if (trigger === "update" && session?.user?.image) {
        token.picture = session.user.image;
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string;
        (session.user as unknown as { role: string }).role = token.role as string;
        (session.user as unknown as { phone?: string }).phone = token.phone as string | undefined;
        (session.user as unknown as { locale?: string }).locale = token.locale as string | undefined;
        if (token.picture) {
          session.user.image = token.picture as string;
        }
      }
      return session;
    },
  },
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
});
