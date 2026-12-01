"use client";

import * as React from "react";
import Image from "next/image";
import { Link } from "@/i18n/routing";
import { CourseCard, CourseCardData } from "@/components/course-card";
import { EnrollModal } from "@/components/enroll-modal";
import { BannerSlider } from "@/components/banner-slider";
import { ZenJapanBackground } from "@/components/zen-japan-background";
import { SuccessStoriesSlider, SuccessImageItem } from "@/components/success-stories-slider";
import { JapanAiChatbot } from "@/components/chat/japan-ai-chatbot";
import { HeroVideoDialog } from "@/components/ui/hero-video-dialog";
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
  Star,
  Users,
  GraduationCap,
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
  successImages?: SuccessImageItem[];
}

export function LandingClient({
  locale,
  courses,
  heroContent,
  teacherContent,
  faqContent,
  demoTest,
  pinnedNotice,
  successImages = [],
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
    <div className="relative min-h-screen">
      {/* Minimal Zen Japan Background (Mount Fuji outline, Hinomaru Sun aura & Sakura drift) */}
      <ZenJapanBackground />

      {/* Foreground Content Components */}
      <div className="relative z-10 space-y-16 sm:space-y-24 pb-12">
      {/* Two-Column Hero Banner Section */}
      <section className="relative overflow-hidden pt-12 sm:pt-16 lg:pt-20 pb-12 sm:pb-16 min-h-[75vh] lg:min-h-[82vh] flex items-center">
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 xl:gap-12 items-center">
            
            {/* Left Column: Institution Details & CTAs (7 Cols on LG) */}
            <div className="lg:col-span-7 space-y-6 text-left">
              {/* Badge */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[var(--border)]/80 bg-[var(--surface)]/85 dark:bg-[var(--surface)]/80 backdrop-blur-md text-xs font-semibold text-[var(--primary)] shadow-xs">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>
                  {isBn
                    ? "হাসিব খান একাডেমি • জাপানি ভাষা ও JFT-Basic প্রশিক্ষণ"
                    : "Hasib Khan Academy • Japanese Language & JFT Specialist"}
                </span>
              </div>

              {/* Main Headline */}
              <h1 className="text-3xl sm:text-4xl md:text-5xl xl:text-5xl font-black text-[var(--foreground)] tracking-tight leading-[1.2]">
                {heroData.headline || (isBn
                  ? "সহজ বাংলায় জাপানি ভাষা শিখুন ও JFT-Basic পাশ করুন"
                  : "Master Japanese & Ace Your JFT-Basic Exam")}
              </h1>

              {/* Subtitle / Institution Intro */}
              <p className="text-base sm:text-lg text-[var(--foreground)]/80 dark:text-[var(--foreground)]/80 font-medium leading-relaxed max-w-2xl">
                {heroData.subline || (isBn
                  ? "হাসিব খান সেন্সেই-এর সরাসরি ক্লাসে N5 থেকে JFT-Basic পর্যন্ত পরিপূর্ণ প্রস্তুতি নিন। সাথে থাকছে আসল পরীক্ষার মতো ডায়নামিক CBT মক টেস্ট।"
                  : "Personalized online live classes from N5 to JFT-Basic mentored by Hasib Khan Sensei. Practice on authentic Prometric-style CBT mock tests with instant section analytics.")}
              </p>

              {/* Institution Key Highlights Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 pb-1">
                <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[var(--surface)]/85 dark:bg-[var(--surface)]/80 backdrop-blur-md border border-[var(--border)]/80 shadow-xs">
                  <div className="p-1 rounded-lg bg-[var(--primary)]/10 text-[var(--primary)] mt-0.5 shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-[var(--foreground)]">
                      {isBn ? "লাইভ Google Meet ক্লাস" : "Live Google Meet Classes"}
                    </h3>
                    <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                      {isBn ? "সরাসরি ক্লাস ও সাথে সাথে প্রশ্ন করার সুযোগ" : "Interactive sessions & instant doubt solving"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[var(--surface)]/85 dark:bg-[var(--surface)]/80 backdrop-blur-md border border-[var(--border)]/80 shadow-xs">
                  <div className="p-1 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-400 mt-0.5 shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-[var(--foreground)]">
                      {isBn ? "আসল CBT মক টেস্ট" : "Prometric CBT Mock System"}
                    </h3>
                    <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                      {isBn ? "মূল পরীক্ষার মতো স্ক্রিন, টাইমার ও স্কোর" : "Real exam interface & score breakdowns"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[var(--surface)]/85 dark:bg-[var(--surface)]/80 backdrop-blur-md border border-[var(--border)]/80 shadow-xs">
                  <div className="p-1 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 mt-0.5 shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-[var(--foreground)]">
                      {isBn ? "ক্লাস রেকর্ডিং ও PDF" : "Class Recordings & PDFs"}
                    </h3>
                    <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                      {isBn ? "সব ক্লাসের ভিডিও আর পড়ার নোটস" : "Full library of lessons & study materials"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[var(--surface)]/85 dark:bg-[var(--surface)]/80 backdrop-blur-md border border-[var(--border)]/80 shadow-xs">
                  <div className="p-1 rounded-lg bg-blue-500/10 text-blue-700 dark:text-blue-400 mt-0.5 shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-[var(--foreground)]">
                      {isBn ? "সেন্সেই-এর সরাসরি গাইডলাইন" : "Direct Sensei Mentorship"}
                    </h3>
                    <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                      {isBn ? "সবার দিকে আলাদা খেয়াল ও নিয়মিত ফিডব্যাক" : "Personalized feedback & exam tactics"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => handleEnrollClick()}
                  className="px-6 py-3.5 rounded-xl bg-[var(--primary)] text-white font-bold text-sm shadow-md hover:opacity-95 hover:shadow-lg transition-all flex items-center gap-2 group"
                >
                  <span>{isBn ? "কোর্সে ভর্তি হোন" : "Enroll in a Course"}</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </button>

                <Link
                  href="/free-mock-test"
                  className="px-5 py-3.5 rounded-xl border border-[var(--border)]/80 bg-[var(--surface)]/85 dark:bg-[var(--surface)]/80 backdrop-blur-md text-[var(--foreground)] font-bold text-sm hover:border-[var(--primary)] shadow-xs transition-all flex items-center gap-2"
                >
                  <span>{isBn ? "ফ্রি মক টেস্ট দিন" : "Take Free Mock Test"}</span>
                  <span className="w-2 h-2 rounded-full bg-[var(--primary)] animate-pulse" />
                </Link>

                <a
                  href="https://wa.me/8801764874338?text=Hello%20Sensei,%20I%20want%20to%20know%20about%20your%20courses"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-3.5 rounded-xl bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 font-bold text-sm border border-emerald-600/20 hover:bg-emerald-600/20 transition-all flex items-center gap-2"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-600" />
                  <span>WhatsApp</span>
                </a>
              </div>

              {/* Trust Metric Badges */}
              <div className="pt-2 flex flex-wrap items-center gap-6 border-t border-[var(--border)]/60 text-xs text-[var(--muted-foreground)]">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-[var(--primary)]/10 text-[var(--primary)] flex items-center justify-center font-bold">
                    <Users className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <span className="font-extrabold text-[var(--foreground)] text-sm">500+</span>
                    <span className="ml-1">{isBn ? "সফল শিক্ষার্থী" : "Students"}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                    <GraduationCap className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <span className="font-extrabold text-[var(--foreground)] text-sm">95%+</span>
                    <span className="ml-1">{isBn ? "JFT পাস রেট" : "JFT Pass Rate"}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold">
                    <Star className="w-3.5 h-3.5 fill-current" />
                  </div>
                  <div>
                    <span className="font-extrabold text-[var(--foreground)] text-sm">4.9/5</span>
                    <span className="ml-1">{isBn ? "স্টুডেন্ট রেটিং" : "Student Rating"}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Interactive Banner Slider with Video Overlay (5 Cols on LG) */}
            <div className="lg:col-span-5 w-full max-w-lg lg:max-w-none mx-auto">
              <BannerSlider locale={locale} />
            </div>

          </div>
        </div>
      </section>

      {/* Courses Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
            {isBn ? "আমাদের কোর্সসমূহ" : "Specialized Courses"}
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-[var(--foreground)] tracking-tight mt-1">
            {isBn ? "আপনার লক্ষ্য অনুযায়ী সঠিক কোর্স বেছে নিন" : "Choose the Right Course for Your Japan Journey"}
          </h2>
          <p className="mt-2 text-sm text-[var(--muted-foreground)]">
            {isBn
              ? "প্রতিটি কোর্সেই থাকছে লাইভ ক্লাস, ক্লাস রেকর্ডিং, PDF শিট এবং ডায়নামিক মক টেস্ট।"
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
        <div className="rounded-2xl border border-[var(--border)]/80 bg-[var(--surface)]/85 dark:bg-[var(--surface)]/80 backdrop-blur-md p-8 sm:p-12 shadow-sm">
          <div className="text-center max-w-xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
              {isBn ? "ভর্তি ও ক্লাস পদ্ধতি" : "Process Roadmap"}
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-[var(--foreground)] tracking-tight mt-1">
              {isBn ? "কীভাবে শুরু করবেন?" : "How Hasib Khan Academy Works"}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                step: "১",
                stepEn: "1",
                titleBn: "কোর্স বাছাই ও আবেদন",
                titleEn: "Choose Course",
                descBn: "আপনার পছন্দের কোর্সটি বেছে নিয়ে সাধারণ তথ্য দিয়ে ভর্তির ফর্ম পূরণ করুন।",
                descEn: "Select your desired course and submit the simple enrollment request.",
                icon: BookOpen,
              },
              {
                step: "২",
                stepEn: "2",
                titleBn: "পেমেন্ট নিশ্চিত করা",
                titleEn: "Confirm Payment",
                descBn: "WhatsApp-এ যোগাযোগ করে bKash বা Nagad-এ ফি জমা দিন। এরপর আপনার পোর্টাল চালু করে দেওয়া হবে।",
                descEn: "Pay via bKash/Nagad over WhatsApp. Admin activates your student portal.",
                icon: MessageCircle,
              },
              {
                step: "৩",
                stepEn: "3",
                titleBn: "লাইভ ক্লাস ও ম্যাটেরিয়াল",
                titleEn: "Live Classes & Study PDFs",
                descBn: "স্টুডেন্ট পোর্টালে Google Meet লিংক, ক্লাস রুটিন আর বইয়ের PDF নিয়ে লাইভ ক্লাস করুন।",
                descEn: "Access Google Meet links, class schedules, and downloadable PDFs on portal.",
                icon: PlayCircle,
              },
              {
                step: "৪",
                stepEn: "4",
                titleBn: "ডায়নামিক মক টেস্ট",
                titleEn: "Dynamic Mock Tests",
                descBn: "আসল পরীক্ষার মতো মক টেস্ট দিন আর কোথায় উন্নতি দরকার তা দেখে স্কোর বাড়ান।",
                descEn: "Take realistic mock tests with timers, audio, and see deep score analytics.",
                icon: Award,
              },
            ].map((s, idx) => {
              const Icon = s.icon;
              return (
                <div
                  key={idx}
                  className="relative flex flex-col items-start p-5 rounded-xl border border-[var(--border)]/70 bg-[var(--background)]/75 dark:bg-[var(--surface-muted)]/70 backdrop-blur-sm shadow-xs"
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
          <div className="relative overflow-hidden rounded-2xl border-2 border-[var(--primary)] bg-[var(--surface)]/90 dark:bg-[var(--surface)]/85 backdrop-blur-md p-8 sm:p-12 shadow-lg">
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
                    ? "জাপান ফাউন্ডেশন টেস্ট (JFT-Basic)-এর আসল পরীক্ষার মতোই শব্দ, গ্রামার, কথোপকথন, লিসেনিং ও রিডিং প্রশ্ন। নিজের প্রস্তুতি যাচাই করতে এখনই ফ্রি টেস্ট দিন!"
                    : "Simulates the exact JFT-Basic exam format: Vocab, Conversation, Audio Listening, and Reading Passages. Test your skills for free today!"}
                </p>

                <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[var(--foreground)]/80 pt-1">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    {isBn ? "একদম ফ্রি" : "100% Free"}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    {isBn ? "সাথে সাথে রেজাল্ট ও স্কোর" : "Instant Scoring"}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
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
                  {isBn ? "১ মিনিটে সাইন-আপ করেই টেস্ট শুরু" : "1-minute signup to start"}
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Teacher Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[var(--border)]/80 bg-[var(--surface)]/85 dark:bg-[var(--surface)]/80 backdrop-blur-md p-8 sm:p-12 shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Sensei Avatar / Image showcase */}
            <div className="lg:col-span-4 flex flex-col items-center text-center">
              <div className="w-40 h-40 sm:w-48 sm:h-48 rounded-full bg-[var(--surface-muted)] border-4 border-[var(--primary)] flex items-center justify-center shadow-lg overflow-hidden relative">
                <Image
                  src="/images/hasib-khan-sensei.jpg"
                  alt={teacherData.name || "Hasib Khan Sensei"}
                  fill
                  sizes="(min-width: 640px) 192px, 160px"
                  className="object-cover object-top"
                />
              </div>
              <h3 className="mt-4 text-xl font-bold text-[var(--foreground)]">
                {teacherData.name || "Hasib Khan Sensei"}
              </h3>
              <p className="text-xs text-[var(--primary)] font-semibold mt-0.5">
                {teacherData.title || (isBn ? "প্রতিষ্ঠাতা ও প্রধান প্রশিক্ষক" : "Lead Japanese Instructor")}
              </p>
            </div>

            {/* Sensei Bio & Credentials */}
            <div className="lg:col-span-8 space-y-4">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
                {isBn ? "শিক্ষক পরিচিতি" : "Teacher Profile"}
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-[var(--foreground)] tracking-tight">
                {isBn ? "অভিজ্ঞ মেন্টরের গাইডেন্সে জাপান যাওয়ার প্রস্তুতি" : "Dedicated Mentorship for Your Japanese Dream"}
              </h2>
              <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
                {teacherData.bio || (isBn
                  ? "গত ৫ বছর ধরে জাপানি ভাষা শেখানো ও শিক্ষার্থীদের জাপানে যাওয়ার গাইডলাইন দিয়ে আসছেন। শত শত বাংলাদেশি শিক্ষার্থীকে N5 ও JFT-Basic পরীক্ষায় ভালো স্কোর করে জাপান যেতে সাহায্য করেছেন।"
                  : "With over 5 years of mentoring experience, Hasib Khan Sensei has personally trained hundreds of Bangladeshi students to achieve top scores in JLPT and JFT-Basic exams.")}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                {[
                  isBn ? "১০০% পরীক্ষা-কেন্দ্রিক লাইভ ক্লাস" : "100% Exam-Oriented Live Classes",
                  isBn ? "লিসেনিং ও কাঞ্জি শেখার সহজ কৌশল" : "Special Listening & Kanji Drills",
                  isBn ? "নিয়মিত মক টেস্ট ও রেজাল্ট ফিডব্যাক" : "Regular Mock Tests & Feedback",
                  isBn ? "ভর্তির পর সবসময় সাপোর্ট ও গাইডলাইন" : "24/7 Dedicated Student Support",
                ].map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-xs font-semibold text-[var(--foreground)]">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              <div className="pt-4 flex flex-wrap items-center gap-3">
                <Link
                  href="/teacher"
                  className="px-5 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)]/70 backdrop-blur-xs text-xs font-semibold text-[var(--foreground)] hover:border-[var(--primary)] transition-colors"
                >
                  {isBn ? "শিক্ষকের পুরো প্রোফাইল দেখুন" : "View Full Profile"}
                </Link>

                <HeroVideoDialog
                  videoSrc="https://youtu.be/aQlJqvl9GZ4"
                  title={isBn ? "ডেমো ক্লাস ভিডিও" : "Demo Class Video"}
                  triggerClassName="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--primary-tint)] text-[var(--primary)] text-xs font-semibold hover:opacity-90 transition-opacity"
                >
                  <PlayCircle className="w-4 h-4" />
                  <span>{isBn ? "ডেমো ক্লাস ভিডিও দেখুন" : "Watch Demo Class"}</span>
                </HeroVideoDialog>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Success Stories Slider */}
      {successImages && successImages.length > 0 && (
        <SuccessStoriesSlider images={successImages} locale={locale} />
      )}

      {/* FAQ Section */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
            {isBn ? "প্রশ্ন ও উত্তর" : "FAQ"}
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-[var(--foreground)] tracking-tight mt-1">
            {isBn ? "সাধারণ প্রশ্ন ও উত্তর" : "Frequently Asked Questions"}
          </h2>
        </div>

        <div className="space-y-3">
          {faqList.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div
                key={idx}
                className="rounded-xl border border-[var(--border)]/80 bg-[var(--surface)]/85 dark:bg-[var(--surface)]/80 backdrop-blur-md overflow-hidden transition-colors"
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
      <JapanAiChatbot locale={locale} />
      </div>
    </div>
  );
}
