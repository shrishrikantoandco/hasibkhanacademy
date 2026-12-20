"use client";

import * as React from "react";
import { formatPrice } from "@/lib/utils";
import { Save, Users, Calendar, Video, BookOpen, Check, AlertCircle, Upload, Loader2, Trash2, ImageIcon } from "lucide-react";

interface CourseAdminItem {
  id: string;
  slug: string;
  titleBn: string;
  titleEn: string;
  durationMonths: number;
  fee: number;
  discountFee: number | null;
  earlyBirdSeatsLeft: number | null;
  autoDecrementSeats: boolean;
  scheduleTextBn: string;
  scheduleTextEn: string;
  startInfoBn: string | null;
  demoVideoUrl: string | null;
  whatsappGroupUrl: string | null;
  image: string | null;
  enrolledCount: number;
  batches: Array<{
    id: string;
    name: string;
    startDate: string;
    meetLink: string | null;
    seatLimit: number | null;
    isActive: boolean;
  }>;
  materials: Array<{
    id: string;
    title: string;
    url: string;
    type: string;
  }>;
}

export function CoursesAdminClient({
  locale,
  courses: initialCourses,
}: {
  locale: string;
  courses: CourseAdminItem[];
}) {
  const isBn = locale === "bn";
  const [courses, setCourses] = React.useState<CourseAdminItem[]>(initialCourses);
  const [savingId, setSavingId] = React.useState<string | null>(null);
  const [savedSuccessId, setSavedSuccessId] = React.useState<string | null>(null);
  const [uploadingCourseId, setUploadingCourseId] = React.useState<string | null>(null);
  const [uploadError, setUploadError] = React.useState<{ id: string; message: string } | null>(null);

  const handleFieldChange = (id: string, field: keyof CourseAdminItem, val: any) => {
    setCourses((prev) =>
      prev.map((c) => (c.id === id ? { ...c, [field]: val } : c))
    );
  };

  const handleUploadCourseImage = async (courseId: string, file: File) => {
    setUploadingCourseId(courseId);
    setUploadError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("purpose", "course-cover");
      fd.append("folder", "hasib-khan-academy/courses");
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success || !data.url) {
        throw new Error(data.error || "Upload failed");
      }
      handleFieldChange(courseId, "image", data.url);
    } catch (err: unknown) {
      const error = err as Error;
      setUploadError({ id: courseId, message: error.message || "Failed to upload image" });
    } finally {
      setUploadingCourseId(null);
    }
  };

  const handleSaveCourse = async (course: CourseAdminItem) => {
    setSavingId(course.id);
    setSavedSuccessId(null);

    try {
      const res = await fetch(`/api/admin/courses/${course.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          earlyBirdSeatsLeft: course.earlyBirdSeatsLeft,
          autoDecrementSeats: course.autoDecrementSeats,
          fee: course.fee,
          discountFee: course.discountFee,
          scheduleTextBn: course.scheduleTextBn,
          scheduleTextEn: course.scheduleTextEn,
          startInfoBn: course.startInfoBn,
          demoVideoUrl: course.demoVideoUrl,
          whatsappGroupUrl: course.whatsappGroupUrl,
          image: course.image,
        }),
      });

      if (!res.ok) throw new Error("Save failed");
      setSavedSuccessId(course.id);
      setTimeout(() => setSavedSuccessId(null), 2500);
    } catch (err: unknown) {
      const error = err as Error;
      alert(`Save error: ${error.message}`);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-[var(--foreground)]">
          {isBn ? "কোর্স, ব্যাচ ও আসন ব্যবস্থাপনা" : "Courses & Early-Bird Seats Management"}
        </h1>
        <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
          {isBn
            ? "আর্লি-বার্ড ডিসকাউন্ট আসন সংখ্যা যেকোনো সময় পরিবর্তন করুন। ইচ্ছা করলে অটো-ডিক্রিমেন্ট চালু বা বন্ধ রাখুন।"
            : "Directly control early-bird seat displays and automatic decrements upon enrollment."}
        </p>
      </div>

      <div className="space-y-6">
        {courses.map((course) => (
          <div
            key={course.id}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-6 shadow-sm"
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
              <div>
                <span className="text-[11px] font-bold text-[var(--primary)] uppercase tracking-wider">
                  Slug: {course.slug}
                </span>
                <h2 className="text-lg font-bold text-[var(--foreground)] mt-0.5">
                  {course.titleBn}
                </h2>
              </div>

              <div className="flex items-center gap-2">
                {savedSuccessId === course.id && (
                  <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                    <Check className="w-4 h-4" />
                    <span>সংরক্ষিত হয়েছে!</span>
                  </span>
                )}

                <button
                  onClick={() => handleSaveCourse(course)}
                  disabled={savingId === course.id}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-xs font-bold shadow hover:opacity-95 disabled:opacity-50 transition-opacity"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingId === course.id ? "সংরক্ষণ হচ্ছে..." : "আপডেট সেভ করুন"}</span>
                </button>
              </div>
            </div>

            {/* Editable Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              {/* Early bird seat counter */}
              <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--background)] space-y-2">
                <label className="block font-bold text-[var(--foreground)] flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[var(--primary)]" />
                  <span>আর্লি-বার্ড আসন সংখ্যা</span>
                </label>
                <input
                  type="number"
                  value={course.earlyBirdSeatsLeft ?? 0}
                  onChange={(e) =>
                    handleFieldChange(course.id, "earlyBirdSeatsLeft", parseInt(e.target.value) || 0)
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] font-bold text-base text-[var(--primary)]"
                />
                <span className="text-[10px] text-[var(--muted-foreground)] block">
                  এটি ওয়েবসাইটে প্রদর্শিত হয়।
                </span>
              </div>

              {/* Auto decrement toggle */}
              <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--background)] space-y-2">
                <span className="block font-bold text-[var(--foreground)]">
                  অটো-ডিক্রিমেন্ট (Auto-decrement)
                </span>
                <label className="flex items-center gap-2 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={course.autoDecrementSeats}
                    onChange={(e) =>
                      handleFieldChange(course.id, "autoDecrementSeats", e.target.checked)
                    }
                    className="rounded text-[var(--primary)] w-4 h-4"
                  />
                  <span className="font-semibold text-[var(--foreground)]">
                    {course.autoDecrementSeats ? "চালু (Active)" : "বন্ধ (Manual)"}
                  </span>
                </label>
                <span className="text-[10px] text-[var(--muted-foreground)] block">
                  পেমেন্ট ভেরিফাই হলে আসন ১ কমবে।
                </span>
              </div>

              {/* Fee */}
              <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--background)] space-y-2">
                <label className="block font-bold text-[var(--foreground)]">
                  রেগুলার ফি (৳)
                </label>
                <input
                  type="number"
                  value={course.fee}
                  onChange={(e) =>
                    handleFieldChange(course.id, "fee", parseFloat(e.target.value) || 0)
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] font-bold text-sm"
                />
              </div>

              {/* Discount Fee */}
              <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--background)] space-y-2">
                <label className="block font-bold text-[var(--foreground)]">
                  ছাড় পরবর্তী ফি (৳)
                </label>
                <input
                  type="number"
                  value={course.discountFee ?? ""}
                  onChange={(e) =>
                    handleFieldChange(
                      course.id,
                      "discountFee",
                      e.target.value ? parseFloat(e.target.value) : null
                    )
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] font-bold text-sm text-emerald-600"
                />
              </div>
            </div>

            {/* Schedule & Links */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-[var(--foreground)] mb-1">
                  ক্লাস শিডিউল (বাংলা)
                </label>
                <input
                  type="text"
                  value={course.scheduleTextBn}
                  onChange={(e) => handleFieldChange(course.id, "scheduleTextBn", e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)]"
                />
              </div>

              <div>
                <label className="block font-bold text-[var(--foreground)] mb-1">
                  ক্লাস শুরু সংক্রান্ত নোট
                </label>
                <input
                  type="text"
                  value={course.startInfoBn || ""}
                  onChange={(e) => handleFieldChange(course.id, "startInfoBn", e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)]"
                />
              </div>

              <div>
                <label className="block font-bold text-[var(--foreground)] mb-1">
                  ইউটিউব ডেমো ভিডিও URL
                </label>
                <input
                  type="url"
                  value={course.demoVideoUrl || ""}
                  onChange={(e) => handleFieldChange(course.id, "demoVideoUrl", e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)]"
                />
              </div>

              <div>
                <label className="block font-bold text-[var(--foreground)] mb-1">
                  হোয়াটসঅ্যাপ গ্রুপ লিঙ্ক
                </label>
                <input
                  type="url"
                  value={course.whatsappGroupUrl || ""}
                  onChange={(e) => handleFieldChange(course.id, "whatsappGroupUrl", e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)]"
                />
              </div>

              <div>
                <label className="block font-bold text-[var(--foreground)] mb-1">
                  {isBn ? "কোর্স কভার ইমেজ (WhatsApp preview)" : "Course Cover Image (WhatsApp preview)"}
                </label>
                <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[var(--border)] bg-[var(--background)] p-2.5">
                  {course.image ? (
                    <img
                      src={course.image}
                      alt={course.titleEn || "Course cover"}
                      className="h-14 w-24 rounded-md object-cover border border-[var(--border)] shrink-0"
                    />
                  ) : (
                    <div className="h-14 w-24 rounded-md border border-dashed border-[var(--border)] flex items-center justify-center text-[var(--muted-foreground)] shrink-0">
                      <ImageIcon className="w-5 h-5" />
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--primary)]/10 px-3 py-1.5 text-xs font-semibold text-[var(--primary)] hover:bg-[var(--primary)]/20 transition-colors">
                      {uploadingCourseId === course.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {uploadingCourseId === course.id
                          ? isBn
                            ? "আপলোড হচ্ছে..."
                            : "Uploading..."
                          : course.image
                          ? isBn
                            ? "ছবি পরিবর্তন করুন"
                            : "Replace Image"
                          : isBn
                          ? "ছবি আপলোড করুন"
                          : "Upload Image"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploadingCourseId === course.id}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (file) await handleUploadCourseImage(course.id, file);
                        }}
                      />
                    </label>
                    {course.image && (
                      <button
                        type="button"
                        onClick={() => handleFieldChange(course.id, "image", null)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-800 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        {isBn ? "মুছুন" : "Remove"}
                      </button>
                    )}
                  </div>
                </div>
                {uploadError?.id === course.id && (
                  <p className="mt-1 text-xs text-rose-600">{uploadError.message}</p>
                )}
              </div>
            </div>

            {/* Batches Preview */}
            <div className="pt-2 border-t border-[var(--border)]">
              <h4 className="font-bold text-xs text-[var(--muted-foreground)] uppercase mb-2">
                বর্তমান ব্যাচসমূহ ({course.batches.length})
              </h4>
              <div className="flex flex-wrap gap-2">
                {course.batches.length === 0 ? (
                  <span className="text-xs text-[var(--muted-foreground)]">কোনো ব্যাচ তৈরি করা নেই (ব্যাচ ঐচ্ছিক)।</span>
                ) : (
                  course.batches.map((b) => (
                    <div key={b.id} className="p-2.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-xs">
                      <span className="font-bold text-[var(--foreground)]">{b.name}</span>
                      {b.meetLink && <span className="text-[10px] text-emerald-600 block">Meet Link set</span>}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
