import { prisma } from "@/lib/prisma";
import { Link } from "@/i18n/routing";
import { CheckCircle2, PlayCircle, Award, BookOpen, MessageCircle } from "lucide-react";

export default async function TeacherPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const isBn = locale === "bn";

  const teacherContent = await prisma.siteContent.findUnique({
    where: { key: "teacher" },
  });

  const teacherData = isBn
    ? (teacherContent?.valueBn as any) || {}
    : (teacherContent?.valueEn as any) || {};

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
      <div className="text-center max-w-2xl mx-auto">
        <span className="text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
          {isBn ? "প্রশিক্ষক পরিচিতি" : "Instructor Profile"}
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-[var(--foreground)] tracking-tight mt-1">
          {teacherData.name || "Hasib Khan Sensei"}
        </h1>
        <p className="text-sm font-semibold text-[var(--primary)] mt-1">
          {teacherData.title || (isBn ? "প্রধান জাপানি ভাষা প্রশিক্ষক ও প্রতিষ্ঠাতা" : "Lead Japanese Instructor & Founder")}
        </p>
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 sm:p-12 shadow-sm space-y-8">
        <div className="flex flex-col sm:flex-row items-center gap-8">
          <div className="w-40 h-40 sm:w-52 sm:h-52 rounded-2xl bg-[var(--surface-muted)] border-4 border-[var(--primary)] flex items-center justify-center shadow-lg shrink-0">
            <span className="text-5xl font-black text-[var(--primary)]">先生</span>
          </div>

          <div className="space-y-4">
            <h2 className="text-xl sm:text-2xl font-bold text-[var(--foreground)]">
              {isBn ? "জাপানি ভাষা ও ক্যারিয়ারে আপনার বিশ্বস্ত মেন্টর" : "Your Trusted Mentor for Japanese Language and Career"}
            </h2>
            <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
              {teacherData.bio || (isBn
                ? "বিগত ৫ বছর ধরে জাপানি ভাষা শিক্ষা ও ক্যারিয়ার মেন্টরিং-এ সক্রিয়। শত শত বাংলাদেশি শিক্ষার্থীকে N5 এবং JFT-Basic পরীক্ষায় ভালো স্কোর নিয়ে জাপানে যাওয়ার স্বপ্ন পূরণে সরাসরি নির্দেশনা দিয়ে আসছেন।"
                : "With over 5 years of mentoring experience, Hasib Khan Sensei has personally trained hundreds of Bangladeshi students to achieve high scores in JLPT and JFT-Basic exams.")}
            </p>

            <div className="pt-2">
              <a
                href="https://wa.me/8801764874338?text=Hello%20Sensei,%20I%20want%20to%20consult%20about%20my%20Japan%20plans"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 text-white font-bold text-xs shadow hover:bg-emerald-700 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{isBn ? "সেন্সেই-এর সাথে সরাসরি যোগাযোগ করুন" : "Direct WhatsApp Chat with Sensei"}</span>
              </a>
            </div>
          </div>
        </div>

        {/* Credentials / Key Highlights */}
        <div className="border-t border-[var(--border)] pt-8">
          <h3 className="text-base font-bold text-[var(--foreground)] mb-4">
            {isBn ? "শিক্ষাদানের বিশেষ দিকসমূহ:" : "Core Strengths & Pedagogy:"}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              {
                titleBn: "সহজ বাংলা ভাষায় জাপানি ব্যাকরণ",
                titleEn: "Japanese Grammar in Plain Bengali",
                descBn: "জাপানি ভাষার কঠিন গ্রামার প্যাটার্নগুলো সহজ বাংলা উদাহরণ দিয়ে প্রাঞ্জলভাবে ব্যাখ্যা।",
                descEn: "Complex grammar patterns simplified with contextual Bengali explanations.",
              },
              {
                titleBn: "পরীক্ষা ভিত্তিক স্পেশাল লিসেনিং কৌশল",
                titleEn: "Exam-oriented Listening Tactics",
                descBn: "JFT-Basic পরীক্ষার আদলে নিয়মিত অডিও ড্রিল ও প্র্যাকটিস সেশন।",
                descEn: "Standardized audio listening drills tailored for the JFT-Basic format.",
              },
              {
                titleBn: "কাঞ্জি ও ভোকাবুলারির বৈজ্ঞানিক পদ্ধতি",
                titleEn: "Scientific Kanji & Vocabulary Drills",
                descBn: "মুখস্থ করার বদলে রুট এবং ছবির মাধ্যমে কাঞ্জি মনে রাখার কৌশল।",
                descEn: "Mastering kanji radicals and everyday vocabulary without rote memorization.",
              },
              {
                titleBn: "ব্যক্তিগত ফিডব্যাক ও মক টেস্ট পর্যালোচনা",
                titleEn: "Personal Feedback & Score Review",
                descBn: "প্রতিটি মক টেস্টের পর দুর্বলতা চিহ্নিত করে স্কোর উন্নয়নের পরামর্শ।",
                descEn: "Pinpointing weak skill areas after every mock test to maximize scores.",
              },
            ].map((item, idx) => (
              <div key={idx} className="p-4 rounded-xl border border-[var(--border)] bg-[var(--background)] space-y-1">
                <div className="flex items-center gap-2 font-bold text-sm text-[var(--foreground)]">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{isBn ? item.titleBn : item.titleEn}</span>
                </div>
                <p className="text-xs text-[var(--muted-foreground)] pl-6 leading-relaxed">
                  {isBn ? item.descBn : item.descEn}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Recorded Video Classes */}
        <div className="border-t border-[var(--border)] pt-8 space-y-4">
          <h3 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
            <PlayCircle className="w-5 h-5 text-[var(--primary)]" />
            <span>{isBn ? "সেন্সেই-এর ডেমো ক্লাস ভিডিওসমূহ" : "Demo Classes by Sensei"}</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <a
              href="https://youtu.be/aQlJqvl9GZ4"
              target="_blank"
              rel="noopener noreferrer"
              className="p-4 rounded-xl border border-[var(--border)] bg-[var(--background)] hover:border-[var(--primary)] transition-colors flex items-center justify-between"
            >
              <div>
                <span className="font-bold text-sm text-[var(--foreground)] block">
                  {isBn ? "N5 থেকে JFT পর্যন্ত ভাষা শেখা ও জাপান যাওয়ার গাইডলাইন" : "Roadmap from N5 to JFT & Career in Japan"}
                </span>
                <span className="text-xs text-[var(--primary)] font-semibold mt-1 inline-block">
                  {isBn ? "ইউটিউবে দেখুন →" : "Watch on YouTube →"}
                </span>
              </div>
              <PlayCircle className="w-6 h-6 text-[var(--primary)] shrink-0 ml-2" />
            </a>

            <a
              href="https://youtu.be/pmRVq-ec6Q8"
              target="_blank"
              rel="noopener noreferrer"
              className="p-4 rounded-xl border border-[var(--border)] bg-[var(--background)] hover:border-[var(--primary)] transition-colors flex items-center justify-between"
            >
              <div>
                <span className="font-bold text-sm text-[var(--foreground)] block">
                  {isBn ? "JFT ফুল কোর্সের প্রথম লাইভ ক্লাসের রেকর্ডিং" : "JFT Full Course 1st Live Class Recording"}
                </span>
                <span className="text-xs text-[var(--primary)] font-semibold mt-1 inline-block">
                  {isBn ? "ইউটিউবে দেখুন →" : "Watch on YouTube →"}
                </span>
              </div>
              <PlayCircle className="w-6 h-6 text-[var(--primary)] shrink-0 ml-2" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
