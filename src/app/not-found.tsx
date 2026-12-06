import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Home, GraduationCap, FileCheck2, Mail, MessageCircle } from "lucide-react";

export const metadata: Metadata = {
  title: "404 - পেজ পাওয়া যায়নি | Page Not Found — Hasib Khan Academy",
  description: "The page you are looking for could not be found.",
};

export default function RootNotFound() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-[var(--background)] text-[var(--foreground)] px-4 sm:px-6 py-16">
      <div className="w-full max-w-lg rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 sm:p-10 shadow-xl text-center">
        <div className="flex flex-col items-center gap-3 mb-6">
          <div className="w-14 h-14 rounded-full overflow-hidden ring-2 ring-[var(--primary)]/30 bg-white">
            <Image
              src="/images/hasib-khan-logo.png"
              alt="Hasib Khan Academy"
              width={56}
              height={56}
              className="w-full h-full object-cover"
            />
          </div>
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold tracking-widest uppercase bg-[var(--primary-tint)] text-[var(--primary)]">
            404 • Not Found
          </span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-black tracking-tight mb-2">
          পেজটি খুঁজে পাওয়া যায়নি
        </h1>
        <p className="text-sm font-semibold text-[var(--muted-foreground)] mb-3">
          This page could not be found.
        </p>
        <p className="text-sm text-[var(--muted-foreground)] max-w-md mx-auto mb-8 leading-relaxed">
          আপনি যে লিংকটি খুঁজছেন তা সরিয়ে ফেলা হয়েছে অথবা ভুল হতে পারে। নিচ থেকে হোম পেজ, কোর্স বা ফ্রি মক টেস্টে যান।
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--primary)] text-white font-semibold text-sm shadow hover:opacity-95 transition-opacity"
          >
            <Home className="w-4 h-4" />
            <span>হোম পেজে যান</span>
          </Link>
          <Link
            href="/courses"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] font-semibold text-sm hover:bg-[var(--surface-muted)] transition-colors"
          >
            <GraduationCap className="w-4 h-4" />
            <span>কোর্সগুলো দেখুন</span>
          </Link>
          <Link
            href="/free-mock-test"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] font-semibold text-sm hover:bg-[var(--surface-muted)] transition-colors"
          >
            <FileCheck2 className="w-4 h-4" />
            <span>ফ্রি মক টেস্ট</span>
          </Link>
        </div>

        <div className="mt-8 pt-6 border-t border-[var(--border)] flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-[var(--muted-foreground)]">
          <a
            href="https://wa.me/8801764874338?text=Hello%20Sensei,%20I%20reached%20a%20404%20page"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[var(--primary)] font-semibold hover:underline"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>WhatsApp: 01764-874338</span>
          </a>
          <a
            href="mailto:hasibkhan.jpl@gmail.com"
            className="inline-flex items-center gap-1.5 hover:text-[var(--primary)] transition-colors"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>hasibkhan.jpl@gmail.com</span>
          </a>
        </div>
      </div>
    </main>
  );
}
