"use client";

import * as React from "react";
import {
  Megaphone,
  Send,
  Users,
  GraduationCap,
  BookOpen,
  Award,
  Tag,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  History,
  Clock,
  Sparkles,
  Info,
  Radio,
  FileText,
  Volume2,
} from "lucide-react";
import { BroadcastType, BroadcastTarget } from "@/app/api/admin/notifications/broadcast/route";
import { playNotificationTone } from "@/lib/notifications";

interface CourseItem {
  id: string;
  slug: string;
  title: string;
  enrolledCount: number;
}

interface BroadcastLog {
  id: string;
  title: string;
  message: string;
  type: BroadcastType;
  target: BroadcastTarget;
  courseId?: string | null;
  link?: string | null;
  recipientCount: number;
  sentBy: string;
  createdAt?: { seconds: number; nanoseconds: number } | string | null;
}

interface NotificationsClientProps {
  locale: string;
  initialMetrics: {
    totalStudents: number;
    totalEnrolledStudents: number;
  };
  initialCourses: CourseItem[];
}

export function NotificationsClient({
  locale,
  initialMetrics,
  initialCourses,
}: NotificationsClientProps) {
  const isBn = locale === "bn";

  const [title, setTitle] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [type, setType] = React.useState<BroadcastType>("announcement");
  const [target, setTarget] = React.useState<BroadcastTarget>("ALL");
  const [courseId, setCourseId] = React.useState<string>(initialCourses[0]?.id || "");
  const [link, setLink] = React.useState("");
  const [publishPublicNotice, setPublishPublicNotice] = React.useState(false);

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ success: boolean; text: string } | null>(null);
  const [broadcastLogs, setBroadcastLogs] = React.useState<BroadcastLog[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = React.useState(true);

  // Fetch recent broadcast logs on mount
  const fetchLogs = React.useCallback(async () => {
    try {
      setIsLoadingLogs(true);
      const res = await fetch("/api/admin/notifications/broadcast");
      if (res.ok) {
        const data = await res.json();
        if (data.recentBroadcasts) {
          setBroadcastLogs(data.recentBroadcasts);
        }
      }
    } catch (err) {
      console.warn("Could not load broadcast logs:", err);
    } finally {
      setIsLoadingLogs(false);
    }
  }, []);

  React.useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  // Estimate recipients based on target selector
  const estimatedRecipients = React.useMemo(() => {
    if (target === "ALL") return initialMetrics.totalStudents;
    if (target === "ENROLLED") return initialMetrics.totalEnrolledStudents;
    if (target === "COURSE") {
      const found = initialCourses.find((c) => c.id === courseId);
      return found ? found.enrolledCount : 0;
    }
    return 0;
  }, [target, courseId, initialMetrics, initialCourses]);

  const handleApplyPreset = (presetTitle: string, presetMessage: string, presetType: BroadcastType, presetLink: string) => {
    setTitle(presetTitle);
    setMessage(presetMessage);
    setType(presetType);
    setLink(presetLink);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      setFeedback({
        success: false,
        text: isBn ? "অনুগ্রহ করে শিরোনাম ও বিস্তারিত বার্তা প্রদান করুন।" : "Title and message are required.",
      });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/notifications/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          message,
          type,
          target,
          courseId: target === "COURSE" ? courseId : undefined,
          link: link.trim() || undefined,
          publishPublicNotice,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Broadcast delivery failed.");
      }

      setFeedback({
        success: true,
        text: data.message || (isBn ? "বিজ্ঞপ্তি সফলভাবে পাঠানো হয়েছে!" : "Broadcast sent successfully!"),
      });

      // Play chime tone to confirm dispatch
      playNotificationTone();

      // Reset form
      setTitle("");
      setMessage("");
      setLink("");
      setPublishPublicNotice(false);

      // Refresh log
      fetchLogs();
    } catch (err: unknown) {
      const errText = err instanceof Error ? err.message : "Error sending broadcast.";
      setFeedback({ success: false, text: errText });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getTypeColor = (t: BroadcastType) => {
    switch (t) {
      case "offer":
        return "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20";
      case "course":
        return "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20";
      case "quiz":
        return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20";
      default:
        return "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20";
    }
  };

  const getTypeIcon = (t: BroadcastType) => {
    switch (t) {
      case "offer":
        return <Tag className="w-3.5 h-3.5" />;
      case "course":
        return <BookOpen className="w-3.5 h-3.5" />;
      case "quiz":
        return <Award className="w-3.5 h-3.5" />;
      default:
        return <Megaphone className="w-3.5 h-3.5" />;
    }
  };

  const getTypeName = (t: BroadcastType) => {
    switch (t) {
      case "offer":
        return isBn ? "অফার ও ডিসকাউন্ট" : "Offer / Discount";
      case "course":
        return isBn ? "কোর্স ও ক্লাস আপডেট" : "Course / Class Update";
      case "quiz":
        return isBn ? "মক টেস্ট নোটিশ" : "Mock Test Notice";
      default:
        return isBn ? "সাধারণ ঘোষণা" : "Announcement";
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Banner & Overview */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-[var(--primary-tint)] via-transparent to-transparent border border-[var(--border)]">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--primary)] text-white text-xs font-bold shadow-xs">
            <Megaphone className="w-3.5 h-3.5" />
            <span>{isBn ? "নোটিফিকেশন ও অফার সেন্টার" : "Notification & Offer Center"}</span>
          </div>
          <h1 className="text-2xl font-black text-[var(--foreground)] tracking-tight">
            {isBn ? "শিক্ষার্থীদের জন্য নোটিফিকেশন ব্রডকাস্ট" : "Student Notification Broadcaster"}
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] max-w-2xl">
            {isBn
              ? "শিক্ষার্থীদের ইনবক্স ও পুশ নোটিফিকেশনে বিশেষ অফার, ব্যাচ নোটিশ, লাইভ ক্লাস লিংক বা মক টেস্টের বার্তা তাৎক্ষণিকভাবে সরাসরি পাঠান।"
              : "Instantly broadcast course notices, discounts, live class links, or exam updates to students' notification bells and devices."}
          </p>
        </div>

        {/* Quick Audience Counter Badges */}
        <div className="flex items-center gap-3">
          <div className="p-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-xs text-center min-w-[110px]">
            <span className="block text-xl font-black text-[var(--foreground)]">
              {initialMetrics.totalStudents}
            </span>
            <span className="text-[10px] text-[var(--muted-foreground)] font-semibold flex items-center justify-center gap-1">
              <Users className="w-3 h-3 text-blue-500" />
              {isBn ? "মোট শিক্ষার্থী" : "Total Students"}
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-xs text-center min-w-[110px]">
            <span className="block text-xl font-black text-emerald-600 dark:text-emerald-400">
              {initialMetrics.totalEnrolledStudents}
            </span>
            <span className="text-[10px] text-[var(--muted-foreground)] font-semibold flex items-center justify-center gap-1">
              <GraduationCap className="w-3 h-3 text-emerald-500" />
              {isBn ? "ভর্তি হওয়া শিক্ষার্থী" : "Enrolled Students"}
            </span>
          </div>
        </div>
      </div>

      {/* Main Grid: Composer & Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form Column */}
        <div className="lg:col-span-7 space-y-6">
          {/* Quick Presets */}
          <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] space-y-3">
            <span className="text-xs font-bold text-[var(--foreground)] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              {isBn ? "দ্রুত ব্যবহারের জন্য রেডিমেড টেমপ্লেট" : "Quick Announcement Presets"}
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  handleApplyPreset(
                    "🇯🇵 বিশেষ ছাড়! JLPT N5 নতুন ব্যাচে ভর্তি ফি ২০% ছাড়",
                    "আসন্ন JLPT পরীক্ষার নতুন লাইভ ব্যাচে সীমিত সময়ের জন্য ২০% বিশেষ ছাড় চলছে। এখনই আপনার আসন নিশ্চিত করুন!",
                    "offer",
                    "/courses/jlpt-n5"
                  )
                }
                className="px-2.5 py-1.5 rounded-lg border border-rose-500/20 bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 text-xs font-semibold transition-colors flex items-center gap-1.5"
              >
                <Tag className="w-3 h-3" />
                <span>{isBn ? "২০% ছাড় অফার" : "20% Discount Offer"}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  handleApplyPreset(
                    "📝 নতুন JLPT N5 Kanji & Vocab মক টেস্ট প্রকাশিত!",
                    "আপনার সাম্প্রতিক পড়া যাচাই করতে নতুন মক টেস্টটি সম্পন্ন করুন এবং তাৎক্ষণিক স্কোর ও বিশ্লেষণ দেখুন।",
                    "quiz",
                    "/portal/tests"
                  )
                }
                className="px-2.5 py-1.5 rounded-lg border border-emerald-500/20 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs font-semibold transition-colors flex items-center gap-1.5"
              >
                <Award className="w-3 h-3" />
                <span>{isBn ? "মক টেস্ট নোটিশ" : "Mock Test Notice"}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  handleApplyPreset(
                    "📚 আজকের লাইভ ক্লাস শিডিউল ও ম্যাটেরিয়ালস আপডেট",
                    "আজ রাত ৯টায় হাসিব খান স্যারের স্পেশাল গ্রামার ক্লাস অনুষ্ঠিত হবে। ক্লাস ম্যাটেরিয়ালস পোর্টাল থেকে ডাউনলোড করে নিন।",
                    "course",
                    "/portal/materials"
                  )
                }
                className="px-2.5 py-1.5 rounded-lg border border-blue-500/20 bg-blue-500/10 hover:bg-blue-500/20 text-blue-700 dark:text-blue-300 text-xs font-semibold transition-colors flex items-center gap-1.5"
              >
                <BookOpen className="w-3 h-3" />
                <span>{isBn ? "লাইভ ক্লাস নোটিশ" : "Live Class Notice"}</span>
              </button>
            </div>
          </div>

          {/* Form Card */}
          <form
            onSubmit={handleSubmit}
            className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs space-y-6"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
              <h2 className="text-base font-black text-[var(--foreground)] flex items-center gap-2">
                <Send className="w-4 h-4 text-[var(--primary)]" />
                <span>{isBn ? "নতুন বিজ্ঞপ্তি রচনা করুন" : "Compose Notification"}</span>
              </h2>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                {isBn ? `প্রাপক সংখ্যা: ~${estimatedRecipients} জন` : `Recipients: ~${estimatedRecipients}`}
              </span>
            </div>

            {/* Target Audience Selector */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-[var(--foreground)] block">
                {isBn ? "বিজ্ঞপ্তি প্রাপক নির্বাচন (Target Audience)" : "Target Audience"}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setTarget("ALL")}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    target === "ALL"
                      ? "border-[var(--primary)] bg-[var(--primary-tint)] ring-1 ring-[var(--primary)]"
                      : "border-[var(--border)] bg-[var(--background)] hover:border-[var(--muted-foreground)]/40"
                  }`}
                >
                  <span className="block font-bold text-xs text-[var(--foreground)]">
                    {isBn ? "সকল শিক্ষার্থী" : "All Students"}
                  </span>
                  <span className="text-[11px] text-[var(--muted-foreground)]">
                    {initialMetrics.totalStudents} {isBn ? "জন রেজিস্টার্ড" : "registered"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setTarget("ENROLLED")}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    target === "ENROLLED"
                      ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500"
                      : "border-[var(--border)] bg-[var(--background)] hover:border-[var(--muted-foreground)]/40"
                  }`}
                >
                  <span className="block font-bold text-xs text-[var(--foreground)]">
                    {isBn ? "ভর্তি হওয়া শিক্ষার্থী" : "Enrolled Students"}
                  </span>
                  <span className="text-[11px] text-[var(--muted-foreground)]">
                    {initialMetrics.totalEnrolledStudents} {isBn ? "জন অ্যাক্টিভ" : "active"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setTarget("COURSE")}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    target === "COURSE"
                      ? "border-blue-500 bg-blue-500/10 ring-1 ring-blue-500"
                      : "border-[var(--border)] bg-[var(--background)] hover:border-[var(--muted-foreground)]/40"
                  }`}
                >
                  <span className="block font-bold text-xs text-[var(--foreground)]">
                    {isBn ? "নির্দিষ্ট কোর্স ব্যাচ" : "Specific Course"}
                  </span>
                  <span className="text-[11px] text-[var(--muted-foreground)]">
                    {isBn ? "কোর্স ভিত্তিক" : "Per course"}
                  </span>
                </button>
              </div>

              {/* Course Selector Dropdown if COURSE is selected */}
              {target === "COURSE" && (
                <div className="pt-2 animate-in fade-in duration-150">
                  <label className="text-[11px] font-semibold text-[var(--muted-foreground)] block mb-1">
                    {isBn ? "কোর্স নির্বাচন করুন:" : "Select Course:"}
                  </label>
                  <select
                    value={courseId}
                    onChange={(e) => setCourseId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-xs text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                  >
                    {initialCourses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title} ({c.enrolledCount} {isBn ? "জন শিক্ষার্থী" : "students"})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Notification Type Selector */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-[var(--foreground)] block">
                {isBn ? "বিজ্ঞপ্তির ধরন (Category)" : "Notification Category"}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: "announcement" as BroadcastType, label: isBn ? "ঘোষণা" : "Notice", icon: Megaphone },
                  { id: "offer" as BroadcastType, label: isBn ? "অফার / ছাড়" : "Offer", icon: Tag },
                  { id: "course" as BroadcastType, label: isBn ? "ক্লাস আপডেট" : "Course", icon: BookOpen },
                  { id: "quiz" as BroadcastType, label: isBn ? "মক টেস্ট" : "Mock Test", icon: Award },
                ].map((item) => {
                  const Icon = item.icon;
                  const isSelected = type === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setType(item.id)}
                      className={`p-2.5 rounded-xl border flex items-center justify-center gap-2 text-xs font-bold transition-all ${
                        isSelected
                          ? "border-[var(--primary)] bg-[var(--primary-tint)] text-[var(--primary)] ring-1 ring-[var(--primary)]"
                          : "border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Title Input */}
            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-[var(--foreground)]">
                  {isBn ? "বিজ্ঞপ্তির শিরোনাম *" : "Title *"}
                </label>
                <span className="text-[10px] text-[var(--muted-foreground)] font-mono">
                  {title.length}/100
                </span>
              </div>
              <input
                type="text"
                maxLength={100}
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={isBn ? "যেমন: জাপানি ভাষা ক্লাসের নতুন সময়সূচী..." : "e.g. Special Discount on JLPT N5..."}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-xs text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] font-medium"
              />
            </div>

            {/* Message Body Input */}
            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-[var(--foreground)]">
                  {isBn ? "বিস্তারিত বার্তা *" : "Message Details *"}
                </label>
                <span className="text-[10px] text-[var(--muted-foreground)] font-mono">
                  {message.length}/500
                </span>
              </div>
              <textarea
                rows={4}
                maxLength={500}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  isBn
                    ? "বিস্তারিত বর্ণনা লিখুন যা শিক্ষার্থীরা নোটিফিকেশনে দেখতে পাবে..."
                    : "Enter detailed message that students will read in their notification..."
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-xs text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] resize-none"
              />
            </div>

            {/* Destination Link */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[var(--foreground)] flex items-center justify-between">
                <span>{isBn ? "ক্লিক করলে কোন পেজে যাবে (ঐচ্ছিক Action Link)" : "Target URL (Optional)"}</span>
              </label>
              <input
                type="text"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="/courses/jlpt-n5 অথবা /portal/tests"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-xs text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] font-mono"
              />
              <div className="flex flex-wrap gap-1.5 pt-1">
                {["/portal", "/portal/materials", "/portal/tests", "/courses/jlpt-n5", "/notices"].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setLink(p)}
                    className="px-2 py-0.5 rounded-md bg-[var(--surface-muted)] hover:bg-[var(--surface-hover)] text-[10px] text-[var(--muted-foreground)] font-mono transition-colors"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Public Notice Sync Checkbox */}
            <div className="p-3 rounded-xl bg-[var(--surface-muted)]/50 border border-[var(--border)] flex items-center gap-3">
              <input
                type="checkbox"
                id="publishNotice"
                checked={publishPublicNotice}
                onChange={(e) => setPublishPublicNotice(e.target.checked)}
                className="w-4 h-4 rounded text-[var(--primary)] focus:ring-[var(--primary)] cursor-pointer"
              />
              <label htmlFor="publishNotice" className="text-xs text-[var(--foreground)] font-medium cursor-pointer select-none">
                {isBn
                  ? "সাইটের পাবলিক নোটিশ বোর্ডেও (/notices) এই নোটিশটি স্বয়ংক্রিয়ভাবে প্রকাশ করুন"
                  : "Also publish this announcement to the public Notice Board (/notices)"}
              </label>
            </div>

            {/* Feedback Alert */}
            {feedback && (
              <div
                className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2.5 animate-in fade-in duration-200 ${
                  feedback.success
                    ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-400"
                    : "bg-red-500/10 border-red-500/20 text-red-600 dark:text-red-400"
                }`}
              >
                {feedback.success ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>
                {isSubmitting
                  ? isBn
                    ? "নোটিফিকেশন পাঠানো হচ্ছে..."
                    : "Sending Broadcast..."
                  : isBn
                  ? `বিজ্ঞপ্তি পাঠান (~${estimatedRecipients} জনের কাছে)`
                  : `Send Broadcast (~${estimatedRecipients} Students)`}
              </span>
            </button>
          </form>
        </div>

        {/* Live Preview Column */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <span className="text-xs font-bold text-[var(--foreground)] flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 text-red-500 animate-pulse" />
                {isBn ? "শিক্ষার্থীর স্ক্রিনে লাইভ প্রিভিউ" : "Student Live Preview"}
              </span>
              <button
                type="button"
                onClick={playNotificationTone}
                className="text-[11px] font-semibold text-[var(--primary)] hover:underline flex items-center gap-1"
                title="টোন শুনুন"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{isBn ? "সাউন্ড শুনুন" : "Play Chime"}</span>
              </button>
            </div>

            <p className="text-[11px] text-[var(--muted-foreground)]">
              {isBn
                ? "শিক্ষার্থী তার নেভবারের প্রোফাইল মেনু বা নোটিফিকেশন বেলে যেভাবে এই বার্তাটি দেখতে পাবেন:"
                : "This is exactly how this notice will appear in the student's navbar notification inbox:"}
            </p>

            {/* Simulated Notification Bell Item */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 shadow-sm space-y-3">
              <div className="flex items-start gap-3">
                <div className={`p-2 rounded-xl shrink-0 ${getTypeColor(type)}`}>
                  {getTypeIcon(type)}
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-xs text-[var(--foreground)] leading-tight">
                      {title.trim() || (isBn ? "বিজ্ঞপ্তির শিরোনাম এখানে প্রদর্শিত হবে" : "Notice title will appear here")}
                    </span>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[var(--primary)] text-white shrink-0">
                      NEW
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--muted-foreground)] leading-relaxed line-clamp-3">
                    {message.trim() ||
                      (isBn
                        ? "বিস্তারিত বার্তার প্রিভিউ এখানে দেখা যাবে। শিক্ষার্থীরা ক্লিক করে সরাসরি নির্দিষ্ট লিংকে যেতে পারবেন।"
                        : "Detailed message text will be displayed here for students.")}
                  </p>
                  <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]/60 text-[10px] text-[var(--muted-foreground)]">
                    <span className="font-semibold">{getTypeName(type)}</span>
                    <span className="flex items-center gap-1 text-[var(--primary)] font-bold">
                      {link.trim() ? link : "/portal"}
                      <ExternalLink className="w-2.5 h-2.5" />
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Informational Note */}
            <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-700 dark:text-blue-300 text-[11px] space-y-1">
              <span className="font-bold flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 shrink-0" />
                {isBn ? "তাৎক্ষণিক রিয়েলটাইম সিঙ্ক" : "Instant Realtime Sync"}
              </span>
              <p className="text-[10px] leading-relaxed text-blue-800 dark:text-blue-200">
                {isBn
                  ? "Firestore রিয়েলটাইম লিসেনারের মাধ্যমে শিক্ষার্থী অনলাইনে থাকলে রিফ্রেশ করা ছাড়াই নোটিফিকেশন বেল তৎক্ষণাৎ বেজে উঠবে এবং স্ক্রিনের কোণায় পপআপ অ্যালার্ট আসবে।"
                  : "Via Firestore realtime listeners, active students receive the chime and foreground toast alert immediately without refreshing the page."}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Broadcast History Log */}
      <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
          <h2 className="text-base font-black text-[var(--foreground)] flex items-center gap-2">
            <History className="w-4 h-4 text-[var(--primary)]" />
            <span>{isBn ? "সাম্প্রতিক ব্রডকাস্ট ইতিহাস" : "Recent Broadcast History"}</span>
          </h2>
          <span className="text-xs text-[var(--muted-foreground)] font-semibold">
            {broadcastLogs.length} {isBn ? "টি রেকর্ড" : "records"}
          </span>
        </div>

        {isLoadingLogs ? (
          <div className="py-8 text-center text-xs text-[var(--muted-foreground)]">
            {isBn ? "ইতিহাস লোড হচ্ছে..." : "Loading broadcast logs..."}
          </div>
        ) : broadcastLogs.length === 0 ? (
          <div className="py-8 text-center space-y-1">
            <Megaphone className="w-8 h-8 text-[var(--muted-foreground)]/30 mx-auto" />
            <p className="text-xs font-semibold text-[var(--muted-foreground)]">
              {isBn ? "এখনো কোনো ব্রডকাস্ট বিজ্ঞপ্তি পাঠানো হয়নি।" : "No notifications broadcasted yet."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border)] text-[var(--muted-foreground)] text-[11px]">
                  <th className="py-2.5 px-3 font-semibold">{isBn ? "ক্যাটাগরি" : "Type"}</th>
                  <th className="py-2.5 px-3 font-semibold">{isBn ? "শিরোনাম ও বার্তা" : "Title & Details"}</th>
                  <th className="py-2.5 px-3 font-semibold">{isBn ? "প্রাপক লক্ষ্য" : "Target"}</th>
                  <th className="py-2.5 px-3 font-semibold text-center">{isBn ? "প্রাপক সংখ্যা" : "Recipients"}</th>
                  <th className="py-2.5 px-3 font-semibold">{isBn ? "প্রেরক" : "Sender"}</th>
                  <th className="py-2.5 px-3 font-semibold text-right">{isBn ? "অ্যাকশন লিংক" : "Link"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {broadcastLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[var(--surface-muted)]/50 transition-colors">
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${getTypeColor(
                          log.type
                        )}`}
                      >
                        {getTypeIcon(log.type)}
                        <span>{getTypeName(log.type)}</span>
                      </span>
                    </td>
                    <td className="py-3 px-3 max-w-sm">
                      <span className="block font-bold text-[var(--foreground)] truncate">
                        {log.title}
                      </span>
                      <span className="block text-[11px] text-[var(--muted-foreground)] truncate">
                        {log.message}
                      </span>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-md bg-[var(--surface-muted)] text-[10px] font-bold text-[var(--foreground)]">
                        {log.target === "ALL"
                          ? isBn
                            ? "সকল শিক্ষার্থী"
                            : "All Students"
                          : log.target === "ENROLLED"
                          ? isBn
                            ? "ভর্তি হওয়া"
                            : "Enrolled"
                          : isBn
                          ? "নির্দিষ্ট কোর্স"
                          : "Course"}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <span className="font-mono font-bold text-xs text-[var(--foreground)]">
                        {log.recipientCount}
                      </span>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap text-[11px] text-[var(--muted-foreground)]">
                      {log.sentBy || "Admin"}
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      {log.link ? (
                        <a
                          href={log.link}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] font-mono text-[var(--primary)] hover:underline inline-flex items-center gap-1"
                        >
                          <span className="max-w-[120px] truncate">{log.link}</span>
                          <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                        </a>
                      ) : (
                        <span className="text-[11px] text-[var(--muted-foreground)]">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
