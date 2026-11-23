"use client";

import * as React from "react";
import { Link } from "@/i18n/routing";
import { CourseCard, CourseCardData } from "@/components/course-card";
import { EnrollModal } from "@/components/enroll-modal";
import {
  Sparkles,
  ArrowRight,
  MessageCircle,
  CheckCircle2,
  BookOpen,
  Award,
  Clock,
  PlayCircle,
  HelpCircle,
  ChevronDown,
  Megaphone,
} from "lucide-react";

interface LandingClientProps {
  locale: string;
  courses: CourseCardData[];
  heroContent: any;
  teacherContent: any;
  faqContent: any;
  demoTest: {
    id: string;
    titleBn: string;
    titleEn: string;
    durationMin: number;
    questionCount: number;
  } | null;
  pinnedNotice: {
    id: string;
    titleBn: string;
    titleEn: string;
    bodyBn: string;
    bodyEn: string;
  } | null;
}

export function LandingClient({
  locale,
  courses,
  heroContent,
  teacherContent,
  faqContent,
  demoTest,
  pinnedNotice,
}: LandingClientProps) {
  const isBn = locale === "bn";
  const [modalOpen, setModalOpen] = React.useState(false);
  const [selectedCourseId, setSelectedCourseId] = React.useState<string | undefined>(undefined);
  const [openFaqIndex, setOpenFaqIndex] = React.useState<number | null>(0);

  const heroData = isBn
    ? (heroContent?.valueBn as any) || {}
    : (heroContent?.valueEn as any) || {};

  const teacherData = isBn
    ? (teacherContent?.valueBn as any) || {}
    : (teacherContent?.valueEn as any) || {};

  const faqList: Array<{ q: string; a: string }> = isBn
    ? (faqContent?.valueBn as any) || []
    : (faqContent?.valueEn as any) || [];

  const handleEnrollClick = (courseId?: string) => {
    setSelectedCourseId(courseId);
    setModalOpen(true);
  };

  return (
    <div className="space-y-16 sm:space-y-24 pb-12">
      {/* Pinned Notice Banner */}
      {pinnedNotice && (
        <div className="bg-[var(--primary-tint)] border-b border-[var(--primary)]/20 py-2.5 px-4">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 text-xs sm:text-sm">
            <div className="flex items-center gap-2 text-[var(--primary)] font-semibold truncate">
              <Megaphone className="w-4 h-4 shrink-0" />
              <span>{isBn ? pinnedNotice.titleBn : pinnedNotice.titleEn}</span>
            </div>
            <Link
              href="/notices"
              className="shrink-0 text-xs font-bold text-[var(--primary)] hover:underline flex items-center gap-1"
            >
              <span>{isBn ? "বিস্তারিত" : "Details"}</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-10 sm:pt-16 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--primary)] shadow-sm mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isBn ? "নতুন ব্যাচে ভর্তি চলছে • সীমিত আসন" : "New Batch Enrollment Open • Limited Seats"}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-[var(--foreground)] tracking-tight max-w-4xl mx-auto leading-[1.25]">
            {heroData.headline || (isBn
              ? "জাপানি ভাষা শিখুন ও JFT-Basic পরীক্ষায় সেরা প্রস্তুতি নিন"
              : "Master Japanese & Ace Your JFT-Basic Exam")}
          </h1>

          <p className="mt-6 text-base sm:text-lg text-[var(--muted-foreground)] max-w-2xl mx-auto leading-relaxed">
            {heroData.subline || (isBn
              ? "হাসিব খান সেন্সেই-এর তত্ত্বাবধানে N5 থেকে JFT-Basic পর্যন্ত সহজ ও ফলপ্রসূ অনলাইন ক্লাস। আসল পরীক্ষার আদলে তৈরি ডায়নামিক মক টেস্টের সাথে প্রস্তুতি নিশ্চিত করুন।"
              : "Personalized online classes from N5 to JFT-Basic mentored by Hasib Khan Sensei. Realistic dynamic mock tests with section-by-section analytics.")}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => handleEnrollClick()}
              className="px-6 py-3.5 rounded-lg bg-[var(--primary)] text-white font-bold text-sm shadow-md hover:opacity-95 transition-all flex items-center gap-2"
            >
              <span>{isBn ? "কোর্সে ভর্তি হন" : "Enroll in a Course"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <Link
              href="/free-mock-test"
              className="px-6 py-3.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] font-bold text-sm hover:border-[var(--primary)] shadow-sm transition-all flex items-center gap-2"
            >
              <span>{isBn ? "ফ্রি মক টেস্ট দিন" : "Take Free Mock Test"}</span>
              <span className="w-2 h-2 rounded-full bg-[var(--primary)] animate-pulse" />
            </Link>

            <a
              href="https://wa.me/8801764874338?text=Hello%20Sensei,%20I%20want%20to%20know%20about%20your%20courses"
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-3.5 rounded-lg bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 font-bold text-sm border border-emerald-600/20 hover:bg-emerald-600/20 transition-all flex items-center gap-2"
            >
              <MessageCircle className="w-4 h-4 text-emerald-600" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      </section>

      {/* Courses Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
            {isBn ? "আমাদের বিশেষায়িত কোর্সসমূহ" : "Specialized Courses"}
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-[var(--foreground)] tracking-tight mt-1">
            {isBn ? "আপনার লক্ষ্য অনুযায়ী সঠিক কোর্স বেছে নিন" : "Choose the Right Course for Your Japan Journey"}
          </h2>
          <p className="mt-2 text-sm text-[var(--muted-foreground)]">
            {isBn
              ? "প্রতিটি কোর্সে লাইভ ক্লাস, রেকর্ডিং, পিডিএফ স্টাডি ম্যাটেরিয়াল এবং ডায়নামিক মক টেস্ট অন্তর্ভুক্ত।"
              : "Every course includes live classes on Google Meet, study PDFs, class recordings, and mock tests."}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {courses.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              locale={locale}
              onEnrollClick={handleEnrollClick}
            />
          ))}
        </div>
      </section>

      {/* How it Works Roadmap */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 sm:p-12 shadow-sm">
          <div className="text-center max-w-xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
              {isBn ? "ভর্তি ও ক্লাসের নিয়মাবলী" : "Process Roadmap"}
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-[var(--foreground)] tracking-tight mt-1">
              {isBn ? "কীভাবে শুরু করবেন আপনার প্রস্তুতি?" : "How Hasib Khan Academy Works"}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                step: "১",
                stepEn: "1",
                titleBn: "কোর্স নির্বাচন ও আবেদন",
                titleEn: "Choose Course",
                descBn: "আপনার প্রয়োজনীয় কোর্স সিলেক্ট করে সাধারণ তথ্য দিয়ে ভর্তি আবেদন জমা দিন।",
                descEn: "Select your desired course and submit the simple enrollment request.",
                icon: BookOpen,
              },
              {
                step: "২",
                stepEn: "2",
                titleBn: "পেমেন্ট নিশ্চিতকরণ",
                titleEn: "Confirm Payment",
                descBn: "হোয়াটসঅ্যাপে যোগাযোগ করে bKash/Nagad এ ফি প্রদান করুন। অ্যাডমিন আপনার অ্যাকাউন্ট সক্রিয় করবে।",
                descEn: "Pay via bKash/Nagad over WhatsApp. Admin activates your student portal.",
                icon: MessageCircle,
              },
              {
                step: "৩",
                stepEn: "3",
                titleBn: "লাইভ ক্লাস ও ম্যাটেরিয়াল",
                titleEn: "Live Classes & Study PDFs",
                descBn: "স্টুডেন্ট পোর্টালে গুগল মিট লিংক, শিডিউল এবং বইয়ের পিডিএফ পেয়ে লাইভ ক্লাসে অংশ নিন।",
                descEn: "Access Google Meet links, class schedules, and downloadable PDFs on portal.",
                icon: PlayCircle,
              },
              {
                step: "৪",
                stepEn: "4",
                titleBn: "ডায়নামিক মক টেস্ট",
                titleEn: "Dynamic Mock Tests",
                descBn: "আসল পরীক্ষার ইন্টারফেসে মক টেস্ট দিন এবং সেকশন ভিত্তিক অ্যানালিটিক্স দেখে স্কোর বাড়ান।",
                descEn: "Take realistic mock tests with timers, audio, and see deep score analytics.",
                icon: Award,
              },
            ].map((s, idx) => {
              const Icon = s.icon;
              return (
                <div
                  key={idx}
                  className="relative flex flex-col items-start p-5 rounded-xl border border-[var(--border)] bg-[var(--background)]"
                >
                  <div className="w-10 h-10 rounded-lg bg-[var(--primary-tint)] flex items-center justify-center text-[var(--primary)] font-bold mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold text-[var(--primary)] mb-1">
                    {isBn ? `ধাপ ${s.step}` : `Step ${s.stepEn}`}
                  </span>
                  <h4 className="text-base font-bold text-[var(--foreground)] mb-2">
                    {isBn ? s.titleBn : s.titleEn}
                  </h4>
                  <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
                    {isBn ? s.descBn : s.descEn}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Free Mock Test Teaser Card */}
      {demoTest && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-2xl border-2 border-[var(--primary)] bg-[var(--surface)] p-8 sm:p-12 shadow-lg">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
              <div className="lg:col-span-2 space-y-4">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--primary-tint)] text-[var(--primary)] text-xs font-bold">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{isBn ? `${demoTest.durationMin} মিনিটের ফ্রি ডেমো টেস্ট` : `${demoTest.durationMin} Min Free Demo Test`}</span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-black text-[var(--foreground)]">
                  {isBn ? demoTest.titleBn : demoTest.titleEn}
                </h3>

                <p className="text-sm text-[var(--muted-foreground)] leading-relaxed max-w-2xl">
                  {isBn
                    ? "জাপান ফাউন্ডেশন টেস্ট (JFT-Basic) এর অফিসিয়াল প্রশ্ন বিন্যাস: অক্ষর ও শব্দার্থ, কথোপকথন, অডিও লিসেনিং এবং রিডিং প্যাসেজ। আপনার প্রস্তুতি যাচাই করতে এখনই বিনামূল্যে টেস্ট দিন!"
                    : "Simulates the exact JFT-Basic exam format: Vocab, Conversation, Audio Listening, and Reading Passages. Test your skills for free today!"}
                </p>

                <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[var(--foreground)]/80 pt-1">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    {isBn ? "কোনো পেমেন্ট প্রয়োজন নেই" : "100% Free"}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    {isBn ? "তাৎক্ষণিক মূল্যায়ন ও স্কোর" : "Instant Scoring"}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    {isBn ? "সঠিক উত্তরের ব্যাখ্যা" : "Detailed Explanations"}
                  </span>
                </div>
              </div>

              <div className="flex flex-col items-center lg:items-end justify-center">
                <Link
                  href={`/free-mock-test/${demoTest.id}`}
                  className="w-full sm:w-auto px-8 py-4 rounded-xl bg-[var(--primary)] text-white font-black text-center text-sm shadow-md hover:opacity-95 transition-all"
                >
                  {isBn ? "এখনই টেস্ট শুরু করুন" : "Start Test Now"}
                </Link>
                <span className="text-[11px] text-[var(--muted-foreground)] mt-2">
                  {isBn ? "১ মিনিটে সাইন-আপ করে টেস্ট শুরু করুন" : "1-minute signup to start"}
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Teacher Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 sm:p-12 shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Sensei Avatar / Image showcase */}
            <div className="lg:col-span-4 flex flex-col items-center text-center">
              <div className="w-40 h-40 sm:w-48 sm:h-48 rounded-full bg-[var(--surface-muted)] border-4 border-[var(--primary)] flex items-center justify-center shadow-lg overflow-hidden relative">
                <span className="text-4xl sm:text-5xl font-black text-[var(--primary)]">ハシブ</span>
              </div>
              <h3 className="mt-4 text-xl font-bold text-[var(--foreground)]">
                {teacherData.name || "Hasib Khan Sensei"}
              </h3>
              <p className="text-xs text-[var(--primary)] font-semibold mt-0.5">
                {teacherData.title || (isBn ? "প্রধান জাপানি ভাষা প্রশিক্ষক" : "Lead Japanese Instructor")}
              </p>
            </div>

            {/* Sensei Bio & Credentials */}
            <div className="lg:col-span-8 space-y-4">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
                {isBn ? "শিক্ষক পরিচিতি" : "Teacher Profile"}
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-[var(--foreground)] tracking-tight">
                {isBn ? "অভিজ্ঞ ও নিবেদিত শিক্ষকতার মাধ্যমে আপনার স্বপ্নপূরণ" : "Dedicated Mentorship for Your Japanese Dream"}
              </h2>
              <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
                {teacherData.bio || (isBn
                  ? "বিগত ৫ বছর ধরে জাপানি ভাষা শিক্ষা ও ক্যারিয়ার মেন্টরিং-এ সক্রিয়। শত শত বাংলাদেশি শিক্ষার্থীকে N5 এবং JFT-Basic পরীক্ষায় ভালো স্কোর নিয়ে জাপানে যাওয়ার স্বপ্ন পূরণে সরাসরি নির্দেশনা দিয়ে আসছেন।"
                  : "With over 5 years of mentoring experience, Hasib Khan Sensei has personally trained hundreds of Bangladeshi students to achieve top scores in JLPT and JFT-Basic exams.")}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                {[
                  isBn ? "১০০% এক্সাম-ওরিয়েন্টেড লাইভ ক্লাস" : "100% Exam-Oriented Live Classes",
                  isBn ? "লিসেনিং অডিও ও কাঞ্জি স্পেশাল কৌশল" : "Special Listening & Kanji Drills",
                  isBn ? "নিয়মিত মক টেস্ট ও ফলাফল পর্যালোচনা" : "Regular Mock Tests & Feedback",
                  isBn ? "ভর্তি পরবর্তী সার্বক্ষণিক সাপোর্ট" : "24/7 Dedicated Student Support",
                ].map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-xs font-semibold text-[var(--foreground)]">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              <div className="pt-4 flex flex-wrap items-center gap-3">
                <Link
                  href="/teacher"
                  className="px-5 py-2.5 rounded-lg border border-[var(--border)] text-xs font-semibold text-[var(--foreground)] hover:border-[var(--primary)] transition-colors"
                >
                  {isBn ? "শিক্ষকের পূর্ণাঙ্গ প্রোফাইল দেখুন" : "View Full Profile"}
                </Link>

                <a
                  href="https://youtu.be/aQlJqvl9GZ4"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--primary-tint)] text-[var(--primary)] text-xs font-semibold hover:opacity-90 transition-opacity"
                >
                  <PlayCircle className="w-4 h-4" />
                  <span>{isBn ? "ডেমো ক্লাস ভিডিও দেখুন" : "Watch Demo Class"}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
            {isBn ? "জিজ্ঞাসা ও উত্তর" : "FAQ"}
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-[var(--foreground)] tracking-tight mt-1">
            {isBn ? "সচরাচর জিজ্ঞাসিত প্রশ্নসমূহ" : "Frequently Asked Questions"}
          </h2>
        </div>

        <div className="space-y-3">
          {faqList.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div
                key={idx}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden transition-colors"
              >
                <button
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className="w-full text-left p-4 sm:p-5 flex items-center justify-between gap-4 font-bold text-sm sm:text-base text-[var(--foreground)] hover:text-[var(--primary)] transition-colors"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[var(--muted-foreground)] transition-transform duration-200 shrink-0 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 sm:px-5 sm:pb-5 text-xs sm:text-sm text-[var(--muted-foreground)] leading-relaxed border-t border-[var(--border)]/50 pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Enroll Modal Dialog */}
      <EnrollModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        courses={courses}
        selectedCourseId={selectedCourseId}
        locale={locale}
      />
    </div>
  );
}
