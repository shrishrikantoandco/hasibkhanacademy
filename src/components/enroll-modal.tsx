"use client";

import * as React from "react";
import { X, CheckCircle, MessageCircle, Send } from "lucide-react";

interface CourseOption {
  id: string;
  titleBn: string;
  titleEn: string;
  fee: number | string;
  discountFee?: number | string | null;
}

interface EnrollModalProps {
  isOpen: boolean;
  onClose: () => void;
  courses: CourseOption[];
  selectedCourseId?: string;
  locale?: string;
}

export function EnrollModal({
  isOpen,
  onClose,
  courses,
  selectedCourseId,
  locale = "bn",
}: EnrollModalProps) {
  const [courseId, setCourseId] = React.useState(selectedCourseId || (courses[0]?.id || ""));
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [successWaUrl, setSuccessWaUrl] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState("");

  React.useEffect(() => {
    if (selectedCourseId) {
      setCourseId(selectedCourseId);
    } else if (courses.length > 0 && !courseId) {
      setCourseId(courses[0].id);
    }
  }, [selectedCourseId, courses, courseId]);

  if (!isOpen) return null;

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
          courseId: courseId || undefined,
          notes: notes || undefined,
          source: "enroll-modal",
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to submit");
      }

      setSuccessWaUrl(data.waUrl);
      // Auto open WhatsApp in new tab
      if (typeof window !== "undefined" && data.waUrl) {
        window.open(data.waUrl, "_blank");
      }
    } catch (err: unknown) {
      const error = err as Error;
      setErrorMsg(error.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const isBn = locale === "bn";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-lg rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors"
          aria-label="Close dialog"
        >
          <X className="w-5 h-5" />
        </button>

        {successWaUrl ? (
          <div className="text-center py-6 space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center text-emerald-600">
              <CheckCircle className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-[var(--foreground)]">
              {isBn ? "ভর্তি আবেদন সফলভাবে গৃহীত হয়েছে!" : "Enrollment Request Received!"}
            </h3>
            <p className="text-sm text-[var(--muted-foreground)] max-w-md mx-auto">
              {isBn
                ? "আমাদের টিম আপনার আবেদনটি গ্রহণ করেছে। পেমেন্ট সম্পন্ন করতে ও ক্লাসের শিডিউল নিশ্চিত করতে সরাসরি হোয়াটসঅ্যাপে যুক্ত হন।"
                : "We have received your enrollment request. Please proceed to WhatsApp to finalize payment and batch confirmation."}
            </p>
            <div className="pt-3">
              <a
                href={successWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-emerald-600 text-white font-semibold text-sm shadow-md hover:bg-emerald-700 transition-colors"
              >
                <MessageCircle className="w-5 h-5" />
                <span>{isBn ? "হোয়াটসঅ্যাপে চ্যাট করুন" : "Chat on WhatsApp"}</span>
              </a>
            </div>
          </div>
        ) : (
          <div>
            <div className="mb-5">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
                {isBn ? "ভর্তি আবেদন" : "Enrollment Form"}
              </span>
              <h3 className="text-xl font-bold text-[var(--foreground)] mt-1">
                {isBn ? "জাপানি ভাষা কোর্সে ভর্তি হন" : "Enroll in Japanese Course"}
              </h3>
              <p className="text-xs text-[var(--muted-foreground)] mt-1">
                {isBn
                  ? "ফর্মটি পূরণ করুন, আমরা আপনার সাথে যোগাযোগ করে পেমেন্ট ও ব্যাচ নিশ্চিত করব।"
                  : "Fill in the details. We will contact you to confirm payment and batch enrollment."}
              </p>
            </div>

            {errorMsg && (
              <div className="p-3 mb-4 rounded-md bg-[var(--primary-tint)] text-[var(--destructive)] text-xs font-medium">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--foreground)] mb-1">
                  {isBn ? "কোর্স নির্বাচন করুন *" : "Select Course *"}
                </label>
                <select
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                  required
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {isBn ? c.titleBn : c.titleEn} (৳{Number(c.discountFee || c.fee).toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--foreground)] mb-1">
                  {isBn ? "আপনার পুরো নাম *" : "Full Name *"}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={isBn ? "যেমন: তানভীর আহমেদ" : "e.g. Tanvir Ahmed"}
                  className="w-full px-3 py-2 text-sm rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                    className="w-full px-3 py-2 text-sm rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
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
                    placeholder="email@example.com"
                    className="w-full px-3 py-2 text-sm rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--foreground)] mb-1">
                  {isBn ? "কোনো প্রশ্ন বা বার্তা থাকলে লিখুন" : "Message or Notes (Optional)"}
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={isBn ? "আপনার পূর্ব অভিজ্ঞতা বা জিজ্ঞাস্য..." : "Any questions or previous background..."}
                  className="w-full px-3 py-2 text-sm rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)] resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-semibold rounded-md border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors"
                >
                  {isBn ? "বাতিল" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold rounded-md bg-[var(--primary)] text-white hover:opacity-95 shadow-sm transition-opacity disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{loading ? (isBn ? "পাঠানো হচ্ছে..." : "Submitting...") : (isBn ? "ভর্তি আবেদন জমা দিন" : "Submit Request")}</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
