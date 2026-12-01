"use client";

import * as React from "react";
import { Link } from "@/i18n/routing";
import { formatPrice, formatDate } from "@/lib/utils";
import { HeroVideoDialog } from "@/components/ui/hero-video-dialog";
import {
  Clock,
  Calendar,
  Users,
  MessageCircle,
  PlayCircle,
  FileText,
  CheckCircle,
  Send,
  Video,
  Play,
  Award,
} from "lucide-react";

interface CourseDetailClientProps {
  locale: string;
  course: {
    id: string;
    slug: string;
    titleBn: string;
    titleEn: string;
    descriptionBn: string;
    descriptionEn: string;
    durationMonths: number;
    fee: number;
    discountFee: number | null;
    earlyBirdSeatsLeft: number | null;
    scheduleTextBn: string;
    scheduleTextEn: string;
    startInfoBn: string | null;
    startInfoEn: string | null;
    demoVideoUrl: string | null;
    whatsappGroupUrl: string | null;
    batches: Array<{
      id: string;
      name: string;
      startDate: string;
      meetLink: string | null;
      seatLimit: number | null;
    }>;
    materials: Array<{
      id: string;
      title: string;
      type: string;
    }>;
    freeTests?: Array<{
      id: string;
      titleBn: string;
      titleEn: string;
      durationMin: number;
      scaleTo: number;
      passScore: number;
    }>;
  };
  allCourses: Array<{
    id: string;
    titleBn: string;
    titleEn: string;
    fee: number;
    discountFee: number | null;
  }>;
}

export function CourseDetailClient({ locale, course, allCourses }: CourseDetailClientProps) {
  const isBn = locale === "bn";
  const title = isBn ? course.titleBn : course.titleEn;
  const description = isBn ? course.descriptionBn : course.descriptionEn;
  const schedule = isBn ? course.scheduleTextBn : course.scheduleTextEn;
  const startInfo = isBn ? course.startInfoBn : course.startInfoEn;

  // Form states
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [successWaUrl, setSuccessWaUrl] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState("");

  const regularFee = course.fee;
  const discountFee = course.discountFee;
  const hasDiscount = discountFee !== null && discountFee < regularFee;
  const discountAmount = hasDiscount ? regularFee - discountFee : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          email: email || undefined,
          courseId: course.id,
          notes: notes || undefined,
          source: `course-detail-${course.slug}`,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to submit");
      }

      setSuccessWaUrl(data.waUrl);
      if (typeof window !== "undefined" && data.waUrl) {
        window.open(data.waUrl, "_blank");
      }
    } catch (err: unknown) {
      const error = err as Error;
      setErrorMsg(error.message || "Failed to submit enrollment");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      {/* Breadcrumb */}
      <div className="mb-6 flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
        <Link href="/" className="hover:text-[var(--primary)]">{isBn ? "হোম" : "Home"}</Link>
        <span>/</span>
        <Link href="/courses" className="hover:text-[var(--primary)]">{isBn ? "কোর্সসমূহ" : "Courses"}</Link>
        <span>/</span>
        <span className="text-[var(--foreground)] font-semibold truncate">{title}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Col: Course Info & Syllabus */}
        <div className="lg:col-span-7 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-[var(--primary-tint)] text-[var(--primary)]">
                <Clock className="w-3.5 h-3.5" />
                <span>{isBn ? `${course.durationMonths} মাস মেয়াদী` : `${course.durationMonths} Months`}</span>
              </span>

              {course.earlyBirdSeatsLeft !== null && course.earlyBirdSeatsLeft > 0 && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">
                  <Users className="w-3.5 h-3.5" />
                  <span>{isBn ? `প্রথম ব্যাচে আসন বাকি: ${course.earlyBirdSeatsLeft}টি` : `${course.earlyBirdSeatsLeft} early-bird seats left`}</span>
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-4xl font-black text-[var(--foreground)] tracking-tight">
              {title}
            </h1>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--primary)]">
              {isBn ? "কোর্সের বিবরণ" : "Course Description"}
            </h3>
            <p className="text-sm sm:text-base text-[var(--foreground)]/90 leading-relaxed whitespace-pre-line">
              {description}
            </p>

            <div className="pt-4 border-t border-[var(--border)] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
              <div className="flex items-start gap-2.5">
                <Calendar className="w-4 h-4 text-[var(--primary)] shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block text-[var(--foreground)]">{isBn ? "ক্লাস শিডিউল" : "Schedule"}</span>
                  <span className="text-[var(--muted-foreground)]">{schedule}</span>
                </div>
              </div>

              {startInfo && (
                <div className="flex items-start gap-2.5">
                  <Video className="w-4 h-4 text-[var(--primary)] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block text-[var(--foreground)]">{isBn ? "ক্লাস শুরু" : "Start Date"}</span>
                    <span className="text-[var(--muted-foreground)]">{startInfo}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Free CBT Mock Tests under this Course */}
          {course.freeTests && course.freeTests.length > 0 && (
            <div className="rounded-2xl border-2 border-emerald-500/30 bg-gradient-to-br from-emerald-950/20 via-[var(--surface)] to-[var(--surface)] p-6 space-y-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center font-bold text-xs shadow-md">
                    CBT
                  </span>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider font-extrabold text-emerald-600 dark:text-emerald-400 block">
                      {isBn ? "ফ্রি প্র্যাকটিস" : "Free CBT Mock Test"}
                    </span>
                    <h3 className="text-base font-black text-[var(--foreground)]">
                      {isBn ? "কোর্সের ফ্রি মক টেস্ট দিয়ে নিজেকে যাচাই করুন" : "Free CBT Mock Test Available"}
                    </h3>
                  </div>
                </div>

                <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold border border-emerald-500/20">
                  {isBn ? "১০০% ফ্রি" : "100% Free"}
                </span>
              </div>

              <div className="space-y-3">
                {course.freeTests.map((ft) => (
                  <div
                    key={ft.id}
                    className="p-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:border-emerald-500/50 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <h4 className="font-bold text-sm text-[var(--foreground)]">
                        {isBn ? ft.titleBn : ft.titleEn}
                      </h4>
                      <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs text-[var(--muted-foreground)]">
                        <span className="flex items-center gap-1 font-semibold text-[var(--foreground)]">
                          <Clock className="w-3.5 h-3.5 text-emerald-500" />
                          <span>{ft.durationMin} {isBn ? "মিনিট" : "min"}</span>
                        </span>
                        <span>•</span>
                        <span>{isBn ? `পাস মার্ক: ${ft.passScore}/${ft.scaleTo}` : `Pass: ${ft.passScore}/${ft.scaleTo}`}</span>
                        <span>•</span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                          {isBn ? "পাসওয়ার্ড ছাড়া Name + WhatsApp দিয়ে শুরু" : "Instant Access with Name + WhatsApp"}
                        </span>
                      </div>
                    </div>

                    <a
                      href={`/test?test=${ft.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-950/30 transition-all shrink-0"
                    >
                      <Play className="w-4 h-4 fill-white" />
                      <span>{isBn ? "ফ্রি পরীক্ষা দিন" : "Start Free Test"}</span>
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Batches (optional per course) */}
          {course.batches.length > 0 && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--primary)]">
                {isBn ? "বর্তমান অ্যাক্টিভ ব্যাচ" : "Active Batches"}
              </h3>
              <div className="space-y-2">
                {course.batches.map((batch) => (
                  <div key={batch.id} className="p-3 rounded-lg border border-[var(--border)] bg-[var(--background)] flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-[var(--foreground)] block">{batch.name}</span>
                      <span className="text-[var(--muted-foreground)]">
                        {isBn ? "শুরু:" : "Starts:"} {formatDate(batch.startDate, locale)}
                      </span>
                    </div>
                    {batch.seatLimit && (
                      <span className="px-2 py-0.5 rounded bg-[var(--surface-muted)] text-[var(--muted-foreground)] font-semibold">
                        {isBn ? `সীট: ${batch.seatLimit}` : `Capacity: ${batch.seatLimit}`}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Demo Video Section */}
          {course.demoVideoUrl && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--primary)] flex items-center gap-2">
                <PlayCircle className="w-4 h-4" />
                <span>{isBn ? "কোর্স ডেমো ভিডিও" : "Course Demo Video"}</span>
              </h3>
              <p className="text-xs text-[var(--muted-foreground)]">
                {isBn ? "আমাদের ক্লাস কেমন হয় তা দেখতে ডেমো ভিডিওটি দেখুন:" : "Watch a recorded class demo to see the teaching style:"}
              </p>
              <div className="pt-2">
                <HeroVideoDialog
                  videoSrc={course.demoVideoUrl}
                  title={isBn ? "কোর্স ডেমো ভিডিও" : "Course Demo Video"}
                  triggerClassName="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[var(--primary-tint)] text-[var(--primary)] font-bold text-xs hover:opacity-90 transition-opacity"
                >
                  <PlayCircle className="w-4 h-4" />
                  <span>{isBn ? "ডেমো ক্লাস দেখুন" : "Watch Demo Class"}</span>
                </HeroVideoDialog>
              </div>
            </div>
          )}

          {/* WhatsApp Group Link */}
          {course.whatsappGroupUrl && (
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-50/50 dark:bg-emerald-950/20 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="space-y-1 text-center sm:text-left">
                <h4 className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
                  {isBn ? "কোর্সের ডেমো হোয়াটসঅ্যাপ গ্রুপ" : "Course Demo WhatsApp Group"}
                </h4>
                <p className="text-xs text-emerald-700/80 dark:text-emerald-400">
                  {isBn ? "ডেমো ক্লাস এবং ব্যাচ সংক্রান্ত আপডেট পেতে গ্রুপে যুক্ত হন।" : "Join the group for demo updates and batch notices."}
                </p>
              </div>
              <a
                href={course.whatsappGroupUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 text-white font-bold text-xs shadow hover:bg-emerald-700 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{isBn ? "গ্রুপে যুক্ত হন" : "Join WhatsApp Group"}</span>
              </a>
            </div>
          )}
        </div>

        {/* Right Col: Pricing & Direct Enrollment Form */}
        <div className="lg:col-span-5 sticky top-20">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 shadow-md space-y-6">
            {/* Price block */}
            <div className="pb-5 border-b border-[var(--border)]">
              <span className="text-xs font-semibold text-[var(--muted-foreground)] block mb-1">
                {isBn ? "কোর্স ফি (এককালীন / Advance)" : "Course Fee"}
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl sm:text-4xl font-black text-[var(--primary)]">
                  {formatPrice(discountFee || regularFee, locale)}
                </span>
                {hasDiscount && (
                  <>
                    <span className="text-base line-through text-[var(--muted-foreground)]">
                      {formatPrice(regularFee, locale)}
                    </span>
                    <span className="text-xs font-bold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded">
                      {isBn ? `৳${discountAmount.toLocaleString()} ছাড়` : `Save ৳${discountAmount}`}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Direct Form */}
            {successWaUrl ? (
              <div className="text-center py-6 space-y-4">
                <div className="w-12 h-12 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center text-emerald-600">
                  <CheckCircle className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-[var(--foreground)]">
                  {isBn ? "ভর্তি আবেদন জমা হয়েছে!" : "Application Submitted!"}
                </h3>
                <p className="text-xs text-[var(--muted-foreground)]">
                  {isBn
                    ? "পেমেন্ট কনফার্ম করে ক্লাস অ্যাক্সেস পেতে WhatsApp-এ মেসেজ দিন।"
                    : "Confirm your payment details over WhatsApp to activate your student account."}
                </p>
                <a
                  href={successWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-emerald-600 text-white font-bold text-xs shadow hover:bg-emerald-700 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{isBn ? "WhatsApp-এ মেসেজ দিন" : "Open WhatsApp"}</span>
                </a>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h3 className="text-base font-bold text-[var(--foreground)]">
                  {isBn ? "এই কোর্সে ভর্তি হওয়ার ফর্ম" : "Enroll in this Course"}
                </h3>

                {errorMsg && (
                  <div className="p-3 rounded-md bg-[var(--primary-tint)] text-[var(--destructive)] text-xs font-medium">
                    {errorMsg}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[var(--foreground)] mb-1">
                    {isBn ? "আপনার নাম *" : "Your Full Name *"}
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={isBn ? "যেমন: তানভীর আহমেদ" : "e.g. Tanvir Ahmed"}
                    className="w-full px-3 py-2 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--foreground)] mb-1">
                    {isBn ? "ফোন নম্বর (WhatsApp) *" : "Phone (WhatsApp) *"}
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full px-3 py-2 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--foreground)] mb-1">
                    {isBn ? "ইমেইল (ঐচ্ছিক)" : "Email (Optional)"}
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@example.com"
                    className="w-full px-3 py-2 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--foreground)] mb-1">
                    {isBn ? "কিছু জানার থাকলে লিখুন (ঐচ্ছিক)" : "Notes (Optional)"}
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={isBn ? "কোনো প্রশ্ন থাকলে এখানে লিখুন..." : "Any queries..."}
                    className="w-full px-3 py-2 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)] resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-[var(--primary)] text-white font-bold text-sm shadow hover:opacity-95 transition-opacity disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span>{loading ? (isBn ? "জমা হচ্ছে..." : "Submitting...") : (isBn ? "ভর্তি আবেদন জমা দিন" : "Submit Enrollment")}</span>
                </button>

                <p className="text-[11px] text-[var(--muted-foreground)] text-center">
                  {isBn
                    ? "ফর্ম জমা দেওয়ার পর আপনাকে আমাদের WhatsApp-এ নিয়ে যাওয়া হবে।"
                    : "You will be redirected to WhatsApp to confirm your seat."}
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
