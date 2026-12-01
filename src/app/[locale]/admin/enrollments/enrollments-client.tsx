"use client";

import * as React from "react";
import { formatPrice, formatDate } from "@/lib/utils";
import { CheckCircle, PlusCircle, CreditCard, Clock, MessageCircle, AlertCircle, X } from "lucide-react";

interface EnrollmentItem {
  id: string;
  userName: string;
  userPhone: string | null;
  userEmail: string | null;
  courseTitle: string;
  courseFee: number;
  batchName: string | null;
  status: string;
  createdAt: string;
  payment: {
    id: string;
    amount: number;
    method: string;
    note: string | null;
    status: string;
    verifiedAt: string | null;
  } | null;
}

interface AdminEnrollmentsClientProps {
  locale: string;
  enrollments: EnrollmentItem[];
  courses: Array<{
    id: string;
    titleBn: string;
    fee: number;
    discountFee: number | null;
    batches: Array<{ id: string; name: string }>;
  }>;
  users: Array<{ id: string; name: string; phone: string | null; email: string | null }>;
}

export function EnrollmentsClient({
  locale,
  enrollments: initialEnrollments,
  courses,
  users,
}: AdminEnrollmentsClientProps) {
  const isBn = locale === "bn";
  const [enrollments, setEnrollments] = React.useState<EnrollmentItem[]>(initialEnrollments);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [verifyingId, setVerifyingId] = React.useState<string | null>(null);

  // New enrollment form
  const [selectedUserId, setSelectedUserId] = React.useState(users[0]?.id || "");
  const [selectedCourseId, setSelectedCourseId] = React.useState(courses[0]?.id || "");
  const [selectedBatchId, setSelectedBatchId] = React.useState("");
  const [amount, setAmount] = React.useState(String(courses[0]?.discountFee || courses[0]?.fee || 8000));
  const [method, setMethod] = React.useState("bKash");
  const [note, setNote] = React.useState("WhatsApp Confirmation");
  const [autoVerify, setAutoVerify] = React.useState(true);
  const [loading, setLoading] = React.useState(false);

  const selectedCourse = courses.find((c) => c.id === selectedCourseId);

  const handleCourseChange = (cId: string) => {
    setSelectedCourseId(cId);
    const crs = courses.find((c) => c.id === cId);
    if (crs) {
      setAmount(String(crs.discountFee || crs.fee));
    }
  };

  const handleVerifyPayment = async (paymentId: string) => {
    setVerifyingId(paymentId);
    try {
      const res = await fetch(`/api/admin/payments/${paymentId}/verify`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Verification failed");
      }

      setEnrollments((prev) =>
        prev.map((e) =>
          e.payment?.id === paymentId
            ? {
                ...e,
                status: "VERIFIED",
                payment: { ...e.payment, status: "VERIFIED", verifiedAt: new Date().toISOString() },
              }
            : e
        )
      );
    } catch (err: unknown) {
      const error = err as Error;
      alert(`Error: ${error.message}`);
    } finally {
      setVerifyingId(null);
    }
  };

  const handleCreateEnrollment = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/admin/enrollments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: selectedUserId,
          courseId: selectedCourseId,
          batchId: selectedBatchId || undefined,
          amount: Number(amount),
          method,
          note,
          autoVerify,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to create enrollment");
      }

      window.location.reload();
    } catch (err: unknown) {
      const error = err as Error;
      alert(`Error: ${error.message}`);
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[var(--foreground)]">
            {isBn ? "ভর্তি ও পেমেন্ট ভেরিফিকেশন" : "Enrollments & Payments"}
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
            {isBn
              ? "WhatsApp বা Messenger-এ পাওয়া পেমেন্টগুলো এখানে লিখে রাখুন এবং ভেরিফাই করে স্টুডেন্ট অ্যাকাউন্ট চালু করুন।"
              : "Record manual payments collected via WhatsApp/Messenger and activate student accounts."}
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-xs font-bold shadow hover:opacity-95"
        >
          <PlusCircle className="w-4 h-4" />
          <span>{isBn ? "নতুন পেমেন্ট রেকর্ড করুন" : "Record New Payment"}</span>
        </button>
      </div>

      {/* Enrollments table */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--surface-muted)] text-[var(--foreground)] font-bold border-b border-[var(--border)]">
              <tr>
                <th className="p-3.5">শিক্ষার্থীর তথ্য</th>
                <th className="p-3.5">কোর্স ও ব্যাচ</th>
                <th className="p-3.5">পেমেন্ট বিবরণ</th>
                <th className="p-3.5">তারিখ</th>
                <th className="p-3.5">স্ট্যাটাস</th>
                <th className="p-3.5 text-right">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {enrollments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-[var(--muted-foreground)]">
                    {isBn ? "কোনো ভর্তি পাওয়া যায়নি।" : "No enrollments found."}
                  </td>
                </tr>
              ) : (
                enrollments.map((enr) => {
                  const isVerified = enr.status === "VERIFIED";

                  return (
                    <tr key={enr.id} className="hover:bg-[var(--surface-muted)]/50 transition-colors">
                      <td className="p-3.5">
                        <span className="font-bold text-[var(--foreground)] block text-sm">{enr.userName}</span>
                        <span className="text-[11px] text-[var(--muted-foreground)]">
                          {enr.userPhone || enr.userEmail || "No contact"}
                        </span>
                      </td>

                      <td className="p-3.5">
                        <span className="font-semibold text-[var(--foreground)] block">{enr.courseTitle}</span>
                        <span className="text-[11px] text-[var(--muted-foreground)]">
                          {enr.batchName ? `ব্যাচ: ${enr.batchName}` : (isBn ? "ব্যাচ ছাড়া" : "No batch")}
                        </span>
                      </td>

                      <td className="p-3.5">
                        {enr.payment ? (
                          <div>
                            <span className="font-bold font-mono text-[var(--primary)] text-sm">
                              {formatPrice(enr.payment.amount, locale)}
                            </span>
                            <span className="text-[11px] text-[var(--muted-foreground)] block">
                              {enr.payment.method} {enr.payment.note ? `• ${enr.payment.note}` : ""}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[var(--muted-foreground)]">—</span>
                        )}
                      </td>

                      <td className="p-3.5 text-[var(--muted-foreground)]">
                        {formatDate(enr.createdAt, locale)}
                      </td>

                      <td className="p-3.5">
                        <span
                          className={`px-2.5 py-1 rounded text-[11px] font-bold ${
                            isVerified
                              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                              : "bg-amber-500/10 text-amber-700 dark:text-amber-400"
                          }`}
                        >
                          {isVerified ? (isBn ? "ভেরিফাইড" : "VERIFIED") : (isBn ? "পেন্ডিং" : "PENDING")}
                        </span>
                      </td>

                      <td className="p-3.5 text-right">
                        {!isVerified && enr.payment ? (
                          <button
                            onClick={() => handleVerifyPayment(enr.payment!.id)}
                            disabled={verifyingId === enr.payment.id}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold hover:bg-emerald-700 disabled:opacity-50 transition-colors shadow-sm"
                          >
                            <CheckCircle className="w-3.5 h-3.5" />
                            <span>{verifyingId === enr.payment.id ? "যাচাই হচ্ছে..." : (isBn ? "ভেরিফাই করুন" : "Verify")}</span>
                          </button>
                        ) : (
                          <span className="text-[11px] font-semibold text-emerald-600 flex items-center justify-end gap-1">
                            <CheckCircle className="w-3.5 h-3.5" />
                            <span>{isBn ? "অ্যাক্টিভ" : "Active"}</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Payment Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl space-y-4">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-[var(--foreground)]">
              {isBn ? "নতুন পেমেন্ট ও ভর্তি রেকর্ড করুন" : "Record Payment & Enrollment"}
            </h3>

            <form onSubmit={handleCreateEnrollment} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-[var(--foreground)] mb-1">
                  {isBn ? "শিক্ষার্থী নির্বাচন করুন *" : "Select Student *"}
                </label>
                <select
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)]"
                  required
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.phone || u.email || "No contact"})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-[var(--foreground)] mb-1">
                  {isBn ? "কোর্স নির্বাচন করুন *" : "Select Course *"}
                </label>
                <select
                  value={selectedCourseId}
                  onChange={(e) => handleCourseChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)]"
                  required
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.titleBn} (ফি: ৳{c.discountFee || c.fee})
                    </option>
                  ))}
                </select>
              </div>

              {selectedCourse && selectedCourse.batches.length > 0 && (
                <div>
                  <label className="block font-bold text-[var(--foreground)] mb-1">
                    {isBn ? "ব্যাচ (ঐচ্ছিক)" : "Batch (Optional)"}
                  </label>
                  <select
                    value={selectedBatchId}
                    onChange={(e) => setSelectedBatchId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)]"
                  >
                    <option value="">{isBn ? "কোনো নির্দিষ্ট ব্যাচ নেই (ঐচ্ছিক)" : "No specific batch"}</option>
                    {selectedCourse.batches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[var(--foreground)] mb-1">
                    {isBn ? "পরিশোধিত টাকার পরিমাণ (৳) *" : "Amount (৳) *"}
                  </label>
                  <input
                    type="number"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[var(--foreground)] mb-1">
                    {isBn ? "পেমেন্ট মাধ্যম *" : "Payment Method *"}
                  </label>
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)]"
                  >
                    <option value="bKash">bKash</option>
                    <option value="Nagad">Nagad</option>
                    <option value="Bank">Bank Transfer</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-[var(--foreground)] mb-1">
                  {isBn ? "নোট / রেফারেন্স (e.g. WhatsApp TrxID)" : "Note / TrxID"}
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. TrxID 9KJS82K or WhatsApp reference"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)]"
                />
              </div>

              <div className="pt-2">
                <label className="flex items-center gap-2 cursor-pointer font-bold text-[var(--foreground)]">
                  <input
                    type="checkbox"
                    checked={autoVerify}
                    onChange={(e) => setAutoVerify(e.target.checked)}
                    className="rounded text-[var(--primary)]"
                  />
                  <span>
                    {isBn
                      ? "পেমেন্ট সাথে সাথে ভেরিফাই করুন এবং ওয়েলকাম ইমেইল পাঠান"
                      : "Instantly verify and send welcome email via SMTP"}
                  </span>
                </label>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[var(--border)] font-bold text-[var(--foreground)]"
                >
                  {isBn ? "বাতিল" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 rounded-lg bg-[var(--primary)] text-white font-bold shadow hover:opacity-95 disabled:opacity-50"
                >
                  {loading ? "সংরক্ষণ হচ্ছে..." : (isBn ? "পেমেন্ট সংরক্ষণ করুন" : "Save Payment")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
