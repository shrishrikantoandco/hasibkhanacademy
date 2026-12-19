"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { formatDate, formatPrice } from "@/lib/utils";
import {
  Users,
  Search,
  Filter,
  UserPlus,
  GraduationCap,
  CheckCircle2,
  Clock,
  Award,
  MessageCircle,
  Mail,
  Phone,
  ShieldCheck,
  ChevronRight,
  X,
  ExternalLink,
  PlusCircle,
  Key,
  Calendar,
  AlertCircle,
  ArrowRight,
  RefreshCw,
  Trash2,
  Lock,
  Unlock,
} from "lucide-react";

interface EnrollmentItem {
  id: string;
  courseId: string;
  courseTitleBn: string;
  courseTitleEn: string;
  courseFee: number;
  discountFee: number | null;
  batchId: string | null;
  batchName: string | null;
  meetLink: string | null;
  status: "PENDING" | "VERIFIED" | "REJECTED";
  createdAt: string;
  payment: {
    id: string;
    amount: number;
    method: string;
    status: string;
    verifiedAt: string | null;
  } | null;
}

interface StudentItem {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  createdAt: string;
  emailVerifiedAt: string | null;
  activeCoursesCount: number;
  hasFullAccess: boolean;
  isPending: boolean;
  enrollments: EnrollmentItem[];
  attemptsCount: number;
  latestAttempt: {
    testTitleBn: string;
    scaledScore: number;
    passed: boolean | null;
    date: string;
  } | null;
  bestScore: number | null;
}

interface BatchItem {
  id: string;
  name: string;
  meetLink: string | null;
}

interface CourseItem {
  id: string;
  titleBn: string;
  titleEn: string;
  fee: number;
  discountFee: number | null;
  batches: BatchItem[];
}

interface StudentsClientProps {
  locale: string;
  initialStudents: StudentItem[];
  courses: CourseItem[];
}

export function StudentsClient({
  locale,
  initialStudents,
  courses,
}: StudentsClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isBn = locale === "bn";

  const [students, setStudents] = React.useState<StudentItem[]>(initialStudents);
  const [search, setSearch] = React.useState(searchParams.get("search") || "");
  const [selectedCourseFilter, setSelectedCourseFilter] = React.useState<string>("ALL");
  const [selectedStatusFilter, setSelectedStatusFilter] = React.useState<"ALL" | "ACTIVE" | "PENDING" | "NONE">("ALL");

  // Modals state
  const [createModalOpen, setCreateModalOpen] = React.useState(
    searchParams.get("action") === "create"
  );
  const [enrollModalOpen, setEnrollModalOpen] = React.useState(
    searchParams.get("action") === "enroll"
  );
  const [activeStudentForDrawer, setActiveStudentForDrawer] = React.useState<StudentItem | null>(null);

  // Create-Only Student Form State
  const [createName, setCreateName] = React.useState("");
  const [createPhone, setCreatePhone] = React.useState("");
  const [createEmail, setCreateEmail] = React.useState("");
  const [createPassword, setCreatePassword] = React.useState("");
  const [createSendEmail, setCreateSendEmail] = React.useState(true);

  // Enrollment Form State
  const [studentMode, setStudentMode] = React.useState<"new" | "existing">("new");
  const [formName, setFormName] = React.useState("");
  const [formPhone, setFormPhone] = React.useState("");
  const [formEmail, setFormEmail] = React.useState("");
  const [formExistingUserId, setFormExistingUserId] = React.useState(students[0]?.id || "");
  const [formCourseId, setFormCourseId] = React.useState(courses[0]?.id || "");
  const [formBatchId, setFormBatchId] = React.useState("");
  const [formAccessType, setFormAccessType] = React.useState<"FULL_ACCESS" | "PENDING" | "SCHOLARSHIP">("FULL_ACCESS");
  const [formPaymentMethod, setFormPaymentMethod] = React.useState("bKash");
  const [formPaymentAmount, setFormPaymentAmount] = React.useState<string>("");
  const [formSendEmail, setFormSendEmail] = React.useState(true);
  const [formNote, setFormNote] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [notification, setNotification] = React.useState<{ message: string; type: "success" | "error" } | null>(null);

  // Selected course details for form
  const selectedCourseObj = courses.find((c) => c.id === formCourseId) || courses[0];

  React.useEffect(() => {
    if (selectedCourseObj) {
      const defaultAmount =
        formAccessType === "SCHOLARSHIP"
          ? "0"
          : selectedCourseObj.discountFee
          ? String(selectedCourseObj.discountFee)
          : String(selectedCourseObj.fee);
      setFormPaymentAmount(defaultAmount);

      if (selectedCourseObj.batches.length > 0) {
        setFormBatchId(selectedCourseObj.batches[0].id);
      } else {
        setFormBatchId("");
      }
    }
  }, [formCourseId, formAccessType]);

  // Filter students
  const filteredStudents = React.useMemo(() => {
    return students.filter((s) => {
      // Search
      const q = search.toLowerCase().trim();
      const matchSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        (s.phone && s.phone.toLowerCase().includes(q)) ||
        (s.email && s.email.toLowerCase().includes(q));

      // Course Filter
      const matchCourse =
        selectedCourseFilter === "ALL" ||
        s.enrollments.some((e) => e.courseId === selectedCourseFilter);

      // Status Filter
      let matchStatus = true;
      if (selectedStatusFilter === "ACTIVE") matchStatus = s.hasFullAccess;
      if (selectedStatusFilter === "PENDING") matchStatus = s.isPending;
      if (selectedStatusFilter === "NONE") matchStatus = s.enrollments.length === 0;

      return matchSearch && matchCourse && matchStatus;
    });
  }, [students, search, selectedCourseFilter, selectedStatusFilter]);

  // Metrics
  const totalStudentsCount = students.length;
  const activeStudentsCount = students.filter((s) => s.hasFullAccess).length;
  const pendingStudentsCount = students.filter((s) => s.isPending).length;
  const noCourseStudentsCount = students.filter((s) => s.enrollments.length === 0).length;

  // Handle Standalone Student Creation (without course or payment)
  const handleCreateStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setNotification(null);

    try {
      const res = await fetch("/api/admin/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          createOnly: true,
          name: createName,
          phone: createPhone || undefined,
          email: createEmail || undefined,
          password: createPassword || undefined,
          sendEmail: createSendEmail,
        }),
      });

      const data = await res.json();
      if (!data.success) throw new Error(data.error || "Failed to create student");

      setNotification({
        message: data.message + (data.tempPassword ? ` [অস্থায়ী পাসওয়ার্ড: ${data.tempPassword}]` : ""),
        type: "success",
      });

      setCreateModalOpen(false);
      setCreateName("");
      setCreatePhone("");
      setCreateEmail("");
      setCreatePassword("");
      router.refresh();

      const fetchRes = await fetch("/api/admin/students");
      const fetchData = await fetchRes.json();
      if (fetchData.success) {
        setStudents(fetchData.students);
      }
    } catch (err: unknown) {
      const error = err as Error;
      setNotification({ message: error.message, type: "error" });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Enrollment Submission
  const handleEnrollSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setNotification(null);

    try {
      const payload = {
        studentType: studentMode,
        userId: studentMode === "existing" ? formExistingUserId : undefined,
        name: studentMode === "new" ? formName : undefined,
        phone: studentMode === "new" ? formPhone : undefined,
        email: studentMode === "new" ? formEmail : undefined,
        courseId: formCourseId,
        batchId: formBatchId || undefined,
        accessType: formAccessType,
        paymentMethod: formPaymentMethod,
        paymentAmount: formPaymentAmount ? Number(formPaymentAmount) : undefined,
        note: formNote,
        sendEmail: formSendEmail,
      };

      const res = await fetch("/api/admin/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!data.success) throw new Error(data.error || "Enrollment failed");

      setNotification({
        message: data.message + (data.tempPassword ? ` [অস্থায়ী পাসওয়ার্ড: ${data.tempPassword}]` : ""),
        type: "success",
      });

      setEnrollModalOpen(false);
      // Reset form
      setFormName("");
      setFormPhone("");
      setFormEmail("");
      router.refresh();

      // Refresh local list
      const fetchRes = await fetch("/api/admin/students");
      const fetchData = await fetchRes.json();
      if (fetchData.success) {
        setStudents(fetchData.students);
      }
    } catch (err: unknown) {
      const error = err as Error;
      setNotification({ message: error.message, type: "error" });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Full Course Access Action (Grant / Revoke / Switch Batch)
  const handleCourseAccessAction = async ({
    action,
    studentId,
    courseId,
    enrollmentId,
    batchId,
  }: {
    action: "GRANT_FULL_ACCESS" | "REVOKE_ACCESS" | "SWITCH_BATCH" | "DELETE_ENROLLMENT";
    studentId: string;
    courseId?: string;
    enrollmentId?: string;
    batchId?: string;
  }) => {
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/admin/students/${studentId}/access`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          courseId,
          enrollmentId,
          batchId,
          sendEmail: true,
        }),
      });

      const data = await res.json();
      if (!data.success) throw new Error(data.error || "Action failed");

      setNotification({ message: data.message, type: "success" });

      // Refresh list
      const fetchRes = await fetch("/api/admin/students");
      const fetchData = await fetchRes.json();
      if (fetchData.success) {
        setStudents(fetchData.students);
        // Update active drawer student
        const updatedStudent = fetchData.students.find((s: StudentItem) => s.id === studentId);
        if (updatedStudent) {
          setActiveStudentForDrawer(updatedStudent);
        }
      }
      router.refresh();
    } catch (err: unknown) {
      const error = err as Error;
      setNotification({ message: error.message, type: "error" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {notification && (
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-xs font-semibold animate-in slide-in-from-top-2 duration-200 ${
            notification.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-300"
              : "bg-rose-500/10 border-rose-500/30 text-rose-800 dark:text-rose-300"
          }`}
        >
          <div className="flex items-center gap-2">
            {notification.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{notification.message}</span>
          </div>
          <button
            onClick={() => setNotification(null)}
            className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header & Quick Action */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-[var(--foreground)] tracking-tight flex items-center gap-2">
            <GraduationCap className="w-6 h-6 text-[var(--primary)]" />
            <span>{isBn ? "শিক্ষার্থী ও পূর্ণ কোর্স অ্যাক্সেস" : "Students & Full Course Access"}</span>
          </h2>
          <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
            {isBn
              ? "শিক্ষার্থীদের ভর্তি নিবন্ধন, লাইভ ক্লাস অ্যাক্সেস প্রদান, ব্যাচ বরাদ্দ এবং ফলাফল পর্যালোচনা।"
              : "Manage student enrollments, grant full course access, switch batches, and review test performances."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setCreateModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--primary)]/50 text-[var(--foreground)] text-xs font-bold shadow-xs transition-all"
          >
            <UserPlus className="w-4 h-4 text-[var(--primary)]" />
            <span>{isBn ? "নতুন শিক্ষার্থী তৈরি" : "Create Student"}</span>
          </button>

          <button
            onClick={() => setEnrollModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs font-bold shadow-sm transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{isBn ? "নতুন শিক্ষার্থী ভর্তি করান" : "Enroll New Student"}</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          onClick={() => setSelectedStatusFilter("ALL")}
          className={`p-4 rounded-2xl border text-left transition-all ${
            selectedStatusFilter === "ALL"
              ? "border-[var(--primary)] bg-[var(--surface)] ring-2 ring-[var(--primary)]/10"
              : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--primary)]/40"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-[var(--muted-foreground)]">
            <span>{isBn ? "মোট শিক্ষার্থী" : "Total Students"}</span>
            <Users className="w-4 h-4 text-blue-500" />
          </div>
          <span className="text-2xl font-black text-[var(--foreground)] mt-2 block">
            {totalStudentsCount}
          </span>
        </button>

        <button
          onClick={() => setSelectedStatusFilter("ACTIVE")}
          className={`p-4 rounded-2xl border text-left transition-all ${
            selectedStatusFilter === "ACTIVE"
              ? "border-emerald-500 bg-[var(--surface)] ring-2 ring-emerald-500/10"
              : "border-[var(--border)] bg-[var(--surface)] hover:border-emerald-500/40"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-[var(--muted-foreground)]">
            <span>{isBn ? "সক্রিয় পূর্ণ অ্যাক্সেস" : "Active Full Access"}</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <span className="text-2xl font-black text-emerald-600 mt-2 block">
            {activeStudentsCount}
          </span>
        </button>

        <button
          onClick={() => setSelectedStatusFilter("PENDING")}
          className={`p-4 rounded-2xl border text-left transition-all ${
            selectedStatusFilter === "PENDING"
              ? "border-amber-500 bg-[var(--surface)] ring-2 ring-amber-500/10"
              : "border-[var(--border)] bg-[var(--surface)] hover:border-amber-500/40"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-[var(--muted-foreground)]">
            <span>{isBn ? "ভর্তি ভেরিফিকেশন বাকি" : "Pending Approval"}</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <span className="text-2xl font-black text-amber-600 mt-2 block">
            {pendingStudentsCount}
          </span>
        </button>

        <button
          onClick={() => setSelectedStatusFilter("NONE")}
          className={`p-4 rounded-2xl border text-left transition-all ${
            selectedStatusFilter === "NONE"
              ? "border-indigo-500 bg-[var(--surface)] ring-2 ring-indigo-500/10"
              : "border-[var(--border)] bg-[var(--surface)] hover:border-indigo-500/40"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-[var(--muted-foreground)]">
            <span>{isBn ? "কোর্স বরাদ্দহীন" : "No Active Course"}</span>
            <AlertCircle className="w-4 h-4 text-indigo-500" />
          </div>
          <span className="text-2xl font-black text-[var(--foreground)] mt-2 block">
            {noCourseStudentsCount}
          </span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--muted-foreground)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isBn ? "শিক্ষার্থীর নাম, ফোন বা ইমেইল দিয়ে খুঁজুন..." : "Search by name, phone or email..."}
            className="w-full pl-10 pr-4 py-2 rounded-xl text-xs bg-[var(--background)] border border-[var(--border)] text-[var(--foreground)] placeholder-[var(--muted-foreground)] focus:outline-hidden focus:border-[var(--primary)]"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Course Filter Dropdown */}
        <div className="flex items-center gap-2">
          <select
            value={selectedCourseFilter}
            onChange={(e) => setSelectedCourseFilter(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs bg-[var(--background)] border border-[var(--border)] text-[var(--foreground)] font-medium focus:outline-hidden focus:border-[var(--primary)]"
          >
            <option value="ALL">{isBn ? "সকল কোর্স" : "All Courses"}</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.titleBn}
              </option>
            ))}
          </select>

          {/* Reset Filters */}
          {(search || selectedCourseFilter !== "ALL" || selectedStatusFilter !== "ALL") && (
            <button
              onClick={() => {
                setSearch("");
                setSelectedCourseFilter("ALL");
                setSelectedStatusFilter("ALL");
              }}
              className="px-3 py-2 rounded-xl text-xs font-bold text-[var(--muted-foreground)] hover:text-[var(--primary)] border border-[var(--border)] hover:bg-[var(--surface-muted)] transition-colors whitespace-nowrap"
            >
              {isBn ? "রিসেট" : "Reset"}
            </button>
          )}
        </div>
      </div>

      {/* Students Table / Grid */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
        {filteredStudents.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Users className="w-8 h-8 text-[var(--muted-foreground)] mx-auto opacity-50" />
            <p className="text-sm font-bold text-[var(--foreground)]">
              {isBn ? "কোনো শিক্ষার্থী পাওয়া যায়নি।" : "No students matched your search."}
            </p>
            <p className="text-xs text-[var(--muted-foreground)]">
              {isBn ? "অনুসন্ধান ফিল্টার পরিবর্তন করুন অথবা নতুন শিক্ষার্থী ভর্তি করান।" : "Try adjusting filters or enroll a new student."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--surface-muted)]/70 text-[var(--muted-foreground)] uppercase tracking-wider font-bold text-[10px] border-b border-[var(--border)]">
                <tr>
                  <th className="py-3 px-4">{isBn ? "শিক্ষার্থী" : "Student"}</th>
                  <th className="py-3 px-4">{isBn ? "যোগাযোগ" : "Contact"}</th>
                  <th className="py-3 px-4">{isBn ? "কোর্স ও অ্যাক্সেস স্থিতি" : "Course & Access Status"}</th>
                  <th className="py-3 px-4">{isBn ? "মক টেস্ট পারফরম্যান্স" : "Mock Performance"}</th>
                  <th className="py-3 px-4 text-right">{isBn ? "অ্যাকশন" : "Actions"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredStudents.map((student) => (
                  <tr
                    key={student.id}
                    className="hover:bg-[var(--surface-muted)]/40 transition-colors"
                  >
                    {/* Student Info */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-[var(--primary)] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                          {student.name.charAt(0)}
                        </div>
                        <div>
                          <span className="font-bold text-[var(--foreground)] block text-sm">
                            {student.name}
                          </span>
                          <span className="text-[10px] text-[var(--muted-foreground)] flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {formatDate(student.createdAt, locale)}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Contact details */}
                    <td className="py-3.5 px-4 space-y-1">
                      {student.phone ? (
                        <div className="flex items-center gap-1.5">
                          <Phone className="w-3 h-3 text-[var(--muted-foreground)] shrink-0" />
                          <span className="font-semibold text-[var(--foreground)]">{student.phone}</span>
                          <a
                            href={`https://wa.me/${student.phone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                              `হ্যালো ${student.name}, হাসিব খান একাডেমি থেকে সেন্সেই বলছি।`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1 rounded bg-emerald-600/10 text-emerald-600 hover:bg-emerald-600/20 transition-colors"
                            title="WhatsApp"
                          >
                            <MessageCircle className="w-3 h-3" />
                          </a>
                        </div>
                      ) : (
                        <span className="text-[11px] text-[var(--muted-foreground)]">No phone</span>
                      )}

                      {student.email ? (
                        <div className="flex items-center gap-1.5 text-[11px] text-[var(--muted-foreground)]">
                          <Mail className="w-3 h-3 shrink-0" />
                          <a
                            href={`mailto:${student.email}`}
                            className="hover:text-[var(--primary)] truncate max-w-[150px]"
                          >
                            {student.email}
                          </a>
                        </div>
                      ) : null}
                    </td>

                    {/* Course & Access Status */}
                    <td className="py-3.5 px-4">
                      {student.enrollments.length === 0 ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-[var(--surface-muted)] text-[var(--muted-foreground)]">
                          <AlertCircle className="w-3 h-3" />
                          <span>{isBn ? "কোর্স বরাদ্দ নেই" : "No Enrollment"}</span>
                        </span>
                      ) : (
                        <div className="space-y-1.5">
                          {student.enrollments.map((enr) => (
                            <div
                              key={enr.id}
                              className="flex items-center gap-2 flex-wrap"
                            >
                              <span className="font-semibold text-[var(--foreground)]">
                                {enr.courseTitleBn}
                              </span>

                              {enr.status === "VERIFIED" ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/10 text-emerald-600">
                                  <Unlock className="w-2.5 h-2.5" />
                                  <span>{isBn ? "পূর্ণ অ্যাক্সেস" : "Full Access"}</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/10 text-amber-700">
                                  <Lock className="w-2.5 h-2.5" />
                                  <span>{isBn ? "যাচাই বাকি" : "Pending"}</span>
                                </span>
                              )}

                              {enr.batchName && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--surface-muted)] text-[var(--muted-foreground)]">
                                  {enr.batchName}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </td>

                    {/* Performance */}
                    <td className="py-3.5 px-4">
                      {student.attemptsCount === 0 ? (
                        <span className="text-[11px] text-[var(--muted-foreground)]">
                          {isBn ? "কোনো টেস্ট দেয়নি" : "No tests taken"}
                        </span>
                      ) : (
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-[var(--foreground)]">
                              {student.attemptsCount} {isBn ? "টি টেস্ট" : "attempts"}
                            </span>
                            {student.bestScore !== null && (
                              <span className="text-[10px] font-bold text-[var(--primary)] bg-[var(--primary-tint)] px-1.5 py-0.5 rounded">
                                {isBn ? "সর্বোচ্চ:" : "Best:"} {student.bestScore}/250
                              </span>
                            )}
                          </div>
                          {student.latestAttempt && (
                            <span className="text-[10px] text-[var(--muted-foreground)] block">
                              {student.latestAttempt.passed ? "✓ পাস" : "✗ ফেল"} (
                              {student.latestAttempt.scaledScore} পয়েন্ট)
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    {/* Action */}
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => setActiveStudentForDrawer(student)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--background)] hover:border-[var(--primary)] hover:text-[var(--primary)] text-xs font-bold text-[var(--foreground)] transition-all shadow-2xs"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-[var(--primary)]" />
                        <span>{isBn ? "অ্যাক্সেস কন্ট্রোল" : "Course Access"}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODAL 0: CREATE STUDENT ONLY (NO COURSE / NO PAYMENT)                    */}
      {/* ========================================================================= */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[var(--primary-tint)] text-[var(--primary)] flex items-center justify-center font-bold">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-[var(--foreground)]">
                    {isBn ? "নতুন শিক্ষার্থী অ্যাকাউন্ট তৈরি" : "Create Student Account"}
                  </h3>
                  <span className="text-xs text-[var(--muted-foreground)]">
                    {isBn
                      ? "কোর্স এনরোলমেন্ট বা পেমেন্ট ছাড়াই শিক্ষার্থী তৈরি করুন"
                      : "Create a student anytime without course enrollment or payment"}
                  </span>
                </div>
              </div>

              <button
                onClick={() => setCreateModalOpen(false)}
                className="p-1.5 rounded-lg text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateStudentSubmit} className="space-y-4">
              <div className="space-y-3 p-4 rounded-2xl bg-[var(--background)] border border-[var(--border)]">
                <div>
                  <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
                    {isBn ? "শিক্ষার্থীর নাম *" : "Student Name *"}
                  </label>
                  <input
                    type="text"
                    required
                    value={createName}
                    onChange={(e) => setCreateName(e.target.value)}
                    placeholder="e.g. Tanvir Hasan"
                    className="w-full px-3 py-2 rounded-xl text-xs bg-[var(--surface)] border border-[var(--border)] text-[var(--foreground)] focus:border-[var(--primary)] focus:outline-hidden"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
                      {isBn ? "ফোন নম্বর (হোয়াটসঅ্যাপ)" : "Phone (WhatsApp)"}
                    </label>
                    <input
                      type="tel"
                      value={createPhone}
                      onChange={(e) => setCreatePhone(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="w-full px-3 py-2 rounded-xl text-xs bg-[var(--surface)] border border-[var(--border)] text-[var(--foreground)] focus:border-[var(--primary)] focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
                      {isBn ? "ইমেইল" : "Email"}
                    </label>
                    <input
                      type="email"
                      value={createEmail}
                      onChange={(e) => setCreateEmail(e.target.value)}
                      placeholder="student@example.com"
                      className="w-full px-3 py-2 rounded-xl text-xs bg-[var(--surface)] border border-[var(--border)] text-[var(--foreground)] focus:border-[var(--primary)] focus:outline-hidden"
                    />
                  </div>
                </div>

                <p className="text-[11px] text-[var(--muted-foreground)]">
                  {isBn
                    ? "ফোন নম্বর অথবা ইমেইল — অন্তত একটি প্রদান করা বাধ্যতামূলক।"
                    : "Provide at least a phone number or an email address."}
                </p>

                <div>
                  <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
                    {isBn ? "পাসওয়ার্ড (ঐচ্ছিক)" : "Password (Optional)"}
                  </label>
                  <input
                    type="text"
                    value={createPassword}
                    onChange={(e) => setCreatePassword(e.target.value)}
                    placeholder={isBn ? "খালি রাখলে অস্থায়ী পাসওয়ার্ড তৈরি হবে" : "Leave blank to auto-generate"}
                    className="w-full px-3 py-2 rounded-xl text-xs bg-[var(--surface)] border border-[var(--border)] text-[var(--foreground)] focus:border-[var(--primary)] focus:outline-hidden"
                  />
                </div>

                <div className="pt-1">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[var(--foreground)]">
                    <input
                      type="checkbox"
                      checked={createSendEmail}
                      onChange={(e) => setCreateSendEmail(e.target.checked)}
                      className="rounded border-[var(--border)] text-[var(--primary)] focus:ring-[var(--primary)]"
                    />
                    <span>
                      {isBn
                        ? "ইমেইল থাকলে অনবোর্ডিং ইমেইল পাঠান"
                        : "Send onboarding email (if email is provided)"}
                    </span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[var(--border)] text-xs font-bold text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors"
                >
                  {isBn ? "বাতিল" : "Cancel"}
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting || !createName.trim() || (!createPhone.trim() && !createEmail.trim())}
                  className="px-5 py-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs font-bold shadow-sm transition-all disabled:opacity-50"
                >
                  {isSubmitting
                    ? isBn
                      ? "তৈরি হচ্ছে..."
                      : "Creating..."
                    : isBn
                    ? "শিক্ষার্থী তৈরি করুন"
                    : "Create Student"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: ENROLLMENT FLOW MODAL (NEW OR EXISTING STUDENT)                   */}
      {/* ========================================================================= */}
      {enrollModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-6 shadow-2xl animate-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[var(--primary-tint)] text-[var(--primary)] flex items-center justify-center font-bold">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-[var(--foreground)]">
                    {isBn ? "শিক্ষার্থী ভর্তি ও পূর্ণ অ্যাক্সেস ফ্লো" : "Student Enrollment & Access Flow"}
                  </h3>
                  <span className="text-xs text-[var(--muted-foreground)]">
                    {isBn ? "তাত্ক্ষণিক পূর্ণ অ্যাক্সেস বা ভেরিফিকেশন সহ ভর্তি করান" : "Enroll student with immediate access or pending payment"}
                  </span>
                </div>
              </div>

              <button
                onClick={() => setEnrollModalOpen(false)}
                className="p-1.5 rounded-lg text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEnrollSubmit} className="space-y-4">
              {/* Student Mode Selector */}
              <div className="grid grid-cols-2 p-1 rounded-xl bg-[var(--surface-muted)] border border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setStudentMode("new")}
                  className={`py-1.5 text-xs font-bold rounded-lg transition-all ${
                    studentMode === "new"
                      ? "bg-[var(--surface)] text-[var(--foreground)] shadow-xs"
                      : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                  }`}
                >
                  {isBn ? "নতুন শিক্ষার্থী নিবন্ধন" : "New Student"}
                </button>
                <button
                  type="button"
                  onClick={() => setStudentMode("existing")}
                  className={`py-1.5 text-xs font-bold rounded-lg transition-all ${
                    studentMode === "existing"
                      ? "bg-[var(--surface)] text-[var(--foreground)] shadow-xs"
                      : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                  }`}
                >
                  {isBn ? "বিদ্যমান শিক্ষার্থী নির্বাচন" : "Existing Student"}
                </button>
              </div>

              {/* Student Details Fields */}
              {studentMode === "new" ? (
                <div className="space-y-3 p-4 rounded-2xl bg-[var(--background)] border border-[var(--border)]">
                  <div>
                    <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
                      {isBn ? "শিক্ষার্থীর নাম *" : "Student Name *"}
                    </label>
                    <input
                      type="text"
                      required
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="e.g. Tanvir Hasan"
                      className="w-full px-3 py-2 rounded-xl text-xs bg-[var(--surface)] border border-[var(--border)] text-[var(--foreground)] focus:border-[var(--primary)] focus:outline-hidden"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
                        {isBn ? "ফোন নম্বর (হোয়াটসঅ্যাপ) *" : "Phone (WhatsApp) *"}
                      </label>
                      <input
                        type="tel"
                        required
                        value={formPhone}
                        onChange={(e) => setFormPhone(e.target.value)}
                        placeholder="017XXXXXXXX"
                        className="w-full px-3 py-2 rounded-xl text-xs bg-[var(--surface)] border border-[var(--border)] text-[var(--foreground)] focus:border-[var(--primary)] focus:outline-hidden"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
                        {isBn ? "ইমেইল (অ্যাক্সেস ও রসিদের জন্য)" : "Email (For login & welcome email)"}
                      </label>
                      <input
                        type="email"
                        value={formEmail}
                        onChange={(e) => setFormEmail(e.target.value)}
                        placeholder="student@example.com"
                        className="w-full px-3 py-2 rounded-xl text-xs bg-[var(--surface)] border border-[var(--border)] text-[var(--foreground)] focus:border-[var(--primary)] focus:outline-hidden"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-[var(--background)] border border-[var(--border)]">
                  <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
                    {isBn ? "নিবন্ধিত শিক্ষার্থী বেছে নিন *" : "Select Registered Student *"}
                  </label>
                  <select
                    value={formExistingUserId}
                    onChange={(e) => setFormExistingUserId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl text-xs bg-[var(--surface)] border border-[var(--border)] text-[var(--foreground)] focus:border-[var(--primary)] focus:outline-hidden"
                  >
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.phone || s.email || "No contact"})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Course & Batch Selection */}
              <div className="space-y-3 p-4 rounded-2xl bg-[var(--background)] border border-[var(--border)]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
                      {isBn ? "কোর্স নির্বাচন *" : "Select Course *"}
                    </label>
                    <select
                      value={formCourseId}
                      onChange={(e) => setFormCourseId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl text-xs bg-[var(--surface)] border border-[var(--border)] text-[var(--foreground)] focus:border-[var(--primary)] focus:outline-hidden"
                    >
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.titleBn} (৳{c.discountFee || c.fee})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
                      {isBn ? "ব্যাচ বরাদ্দ *" : "Assign Batch *"}
                    </label>
                    <select
                      value={formBatchId}
                      onChange={(e) => setFormBatchId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl text-xs bg-[var(--surface)] border border-[var(--border)] text-[var(--foreground)] focus:border-[var(--primary)] focus:outline-hidden"
                    >
                      {selectedCourseObj?.batches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                      {(!selectedCourseObj || selectedCourseObj.batches.length === 0) && (
                        <option value="">{isBn ? "কোনো ব্যাচ তৈরি নেই" : "Default Batch"}</option>
                      )}
                    </select>
                  </div>
                </div>

                {/* Access Level Selector */}
                <div>
                  <label className="block text-xs font-bold text-[var(--foreground)] mb-1.5">
                    {isBn ? "কোর্স অ্যাক্সেস ধরন *" : "Course Access Level *"}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setFormAccessType("FULL_ACCESS")}
                      className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                        formAccessType === "FULL_ACCESS"
                          ? "border-emerald-500 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 font-bold ring-1 ring-emerald-500"
                          : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted-foreground)]"
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{isBn ? "পূর্ণ অ্যাক্সেস" : "Full Access"}</span>
                      </div>
                      <span className="text-[10px] opacity-80 block mt-0.5">
                        {isBn ? "তাত্ক্ষণিক সক্রিয়" : "Instant Active"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setFormAccessType("SCHOLARSHIP")}
                      className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                        formAccessType === "SCHOLARSHIP"
                          ? "border-blue-500 bg-blue-500/10 text-blue-800 dark:text-blue-300 font-bold ring-1 ring-blue-500"
                          : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted-foreground)]"
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5 text-blue-600" />
                        <span>{isBn ? "স্কলারশিপ / ফ্রি" : "Scholarship"}</span>
                      </div>
                      <span className="text-[10px] opacity-80 block mt-0.5">
                        {isBn ? "০ ফি অ্যাক্সেস" : "100% Free"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setFormAccessType("PENDING")}
                      className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                        formAccessType === "PENDING"
                          ? "border-amber-500 bg-amber-500/10 text-amber-800 dark:text-amber-300 font-bold ring-1 ring-amber-500"
                          : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted-foreground)]"
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        <span>{isBn ? "পেন্ডিং ভেরিফিকেশন" : "Pending"}</span>
                      </div>
                      <span className="text-[10px] opacity-80 block mt-0.5">
                        {isBn ? "পেমেন্ট যাচাই বাকি" : "Awaiting payment"}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Payment Info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
                      {isBn ? "পরিশোধিত ফি (৳)" : "Fee Amount (BDT)"}
                    </label>
                    <input
                      type="number"
                      value={formPaymentAmount}
                      onChange={(e) => setFormPaymentAmount(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl text-xs bg-[var(--surface)] border border-[var(--border)] text-[var(--foreground)] focus:border-[var(--primary)] focus:outline-hidden font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
                      {isBn ? "পেমেন্ট মেথড" : "Payment Method"}
                    </label>
                    <select
                      value={formPaymentMethod}
                      onChange={(e) => setFormPaymentMethod(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl text-xs bg-[var(--surface)] border border-[var(--border)] text-[var(--foreground)] focus:border-[var(--primary)] focus:outline-hidden"
                    >
                      <option value="bKash">bKash (বিকাশ)</option>
                      <option value="Nagad">Nagad (নগদ)</option>
                      <option value="Rocket">Rocket (রকেট)</option>
                      <option value="Bank">Bank Transfer</option>
                      <option value="Cash">Cash (নগদ গ্রহণ)</option>
                      <option value="Scholarship">Scholarship / Free</option>
                      <option value="Admin Override">Admin Manual Override</option>
                    </select>
                  </div>
                </div>

                {/* Send Email Checkbox */}
                <div className="pt-2">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[var(--foreground)]">
                    <input
                      type="checkbox"
                      checked={formSendEmail}
                      onChange={(e) => setFormSendEmail(e.target.checked)}
                      className="rounded border-[var(--border)] text-[var(--primary)] focus:ring-[var(--primary)]"
                    />
                    <span>
                      {isBn
                        ? "শিক্ষার্থীকে স্বাগতম ইমেইল ও ক্লাসের লিঙ্ক পাঠান (Custom SMTP)"
                        : "Send welcome email with credentials & Google Meet link"}
                    </span>
                  </label>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setEnrollModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[var(--border)] text-xs font-bold text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors"
                >
                  {isBn ? "বাতিল" : "Cancel"}
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs font-bold shadow-sm transition-all disabled:opacity-50"
                >
                  {isSubmitting
                    ? isBn
                      ? "সংরক্ষণ হচ্ছে..."
                      : "Processing..."
                    : isBn
                    ? "ভর্তি নিশ্চিত ও অ্যাক্সেস দিন"
                    : "Confirm & Grant Access"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* DRAWER 2: FULL COURSE ACCESS FLOW DRAWER (STUDENT DETAILS & ACCESS)       */}
      {/* ========================================================================= */}
      {activeStudentForDrawer && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-end animate-in fade-in duration-150"
          onClick={() => setActiveStudentForDrawer(null)}
        >
          <div
            className="w-full max-w-xl h-full bg-[var(--surface)] border-l border-[var(--border)] p-6 overflow-y-auto space-y-6 shadow-2xl animate-in slide-in-from-right duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between pb-4 border-b border-[var(--border)]">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-[var(--primary)] text-white flex items-center justify-center font-black text-base shadow-sm">
                  {activeStudentForDrawer.name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-lg font-black text-[var(--foreground)]">
                    {activeStudentForDrawer.name}
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
                    <span>{activeStudentForDrawer.phone || "No phone"}</span>
                    {activeStudentForDrawer.email && (
                      <>
                        <span>•</span>
                        <span>{activeStudentForDrawer.email}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <button
                onClick={() => setActiveStudentForDrawer(null)}
                className="p-1.5 rounded-lg text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Contact & WhatsApp Launcher */}
            {activeStudentForDrawer.phone && (
              <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5">
                  <span className="font-bold text-emerald-800 dark:text-emerald-300 block">
                    {isBn ? "সেন্সেই সরাসরি হোয়াটসঅ্যাপ" : "Sensei Direct WhatsApp"}
                  </span>
                  <span className="text-[11px] text-emerald-700 dark:text-emerald-400">
                    {isBn ? "কোর্স অ্যাক্সেস কনফার্মেশন ও ক্লাস নোটিশ পাঠান" : "Send course activation message"}
                  </span>
                </div>

                <a
                  href={`https://wa.me/${activeStudentForDrawer.phone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                    `স্বাগতম ${activeStudentForDrawer.name}! হাসিব খান একাডেমি-তে আপনার কোর্স অ্যাক্সেস সক্রিয় হয়েছে। স্টুডেন্ট পোর্টাল: ${typeof window !== "undefined" ? window.location.origin : process.env.NEXT_PUBLIC_APP_URL || "https://hasibkhanacademy.vercel.app"}/portal`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5 shadow-xs transition-colors shrink-0"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>{isBn ? "মেসেজ পাঠান" : "WhatsApp"}</span>
                </a>
              </div>
            )}

            {/* Course Access Matrix */}
            <div className="space-y-3">
              <h4 className="text-xs font-black uppercase tracking-wider text-[var(--muted-foreground)] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[var(--primary)]" />
                <span>{isBn ? "কোর্স অ্যাক্সেস ও ব্যাচ ব্যবস্থাপনা" : "Course Access & Batches"}</span>
              </h4>

              <div className="space-y-3">
                {courses.map((course) => {
                  const existingEnrollment = activeStudentForDrawer.enrollments.find(
                    (e) => e.courseId === course.id
                  );
                  const isVerified = existingEnrollment?.status === "VERIFIED";
                  const isPending = existingEnrollment?.status === "PENDING";

                  return (
                    <div
                      key={course.id}
                      className={`p-4 rounded-2xl border transition-all ${
                        isVerified
                          ? "border-emerald-500/30 bg-emerald-500/5 dark:bg-emerald-950/10"
                          : isPending
                          ? "border-amber-500/30 bg-amber-500/5"
                          : "border-[var(--border)] bg-[var(--background)]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="font-bold text-sm text-[var(--foreground)] block">
                            {course.titleBn}
                          </span>
                          <span className="text-[11px] text-[var(--muted-foreground)] block">
                            {course.titleEn} • ৳{course.discountFee || course.fee}
                          </span>
                        </div>

                        {/* Status badge */}
                        <div>
                          {isVerified ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>{isBn ? "পূর্ণ অ্যাক্সেস সক্রিয়" : "Full Access Active"}</span>
                            </span>
                          ) : isPending ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-700 dark:text-amber-300">
                              <Clock className="w-3 h-3" />
                              <span>{isBn ? "পেমেন্ট যাচাই বাকি" : "Pending Verification"}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-[var(--surface-muted)] text-[var(--muted-foreground)]">
                              <span>{isBn ? "অ্যাক্সেস নেই" : "Not Enrolled"}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Batch Assignment Selector (if enrolled) */}
                      {existingEnrollment && (
                        <div className="mt-3 pt-3 border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-[var(--muted-foreground)] font-semibold">
                              {isBn ? "নির্ধারিত ব্যাচ:" : "Batch:"}
                            </span>
                            <select
                              value={existingEnrollment.batchId || ""}
                              onChange={(e) =>
                                handleCourseAccessAction({
                                  action: "SWITCH_BATCH",
                                  studentId: activeStudentForDrawer.id,
                                  enrollmentId: existingEnrollment.id,
                                  batchId: e.target.value,
                                })
                              }
                              className="px-2 py-1 rounded-lg text-xs bg-[var(--surface)] border border-[var(--border)] font-bold text-[var(--foreground)]"
                            >
                              <option value="">{isBn ? "কোনো ব্যাচ নেই" : "No batch"}</option>
                              {course.batches.map((b) => (
                                <option key={b.id} value={b.id}>
                                  {b.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          {existingEnrollment.meetLink && (
                            <a
                              href={existingEnrollment.meetLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[11px] font-bold text-blue-600 hover:underline flex items-center gap-1"
                            >
                              <span>Google Meet</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          )}
                        </div>
                      )}

                      {/* Course Access Actions Buttons */}
                      <div className="mt-3 flex items-center gap-2 flex-wrap">
                        {!existingEnrollment ? (
                          <button
                            onClick={() =>
                              handleCourseAccessAction({
                                action: "GRANT_FULL_ACCESS",
                                studentId: activeStudentForDrawer.id,
                                courseId: course.id,
                              })
                            }
                            disabled={isSubmitting}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs"
                          >
                            <Unlock className="w-3.5 h-3.5" />
                            <span>{isBn ? "তাত্ক্ষণিক পূর্ণ অ্যাক্সেস দিন" : "Grant Full Course Access"}</span>
                          </button>
                        ) : isPending ? (
                          <button
                            onClick={() =>
                              handleCourseAccessAction({
                                action: "GRANT_FULL_ACCESS",
                                studentId: activeStudentForDrawer.id,
                                enrollmentId: existingEnrollment.id,
                                courseId: course.id,
                              })
                            }
                            disabled={isSubmitting}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{isBn ? "পেমেন্ট নিশ্চিত ও পূর্ণ অ্যাক্সেস দিন" : "Verify Payment & Unlock Access"}</span>
                          </button>
                        ) : (
                          <>
                            <button
                              onClick={() =>
                                handleCourseAccessAction({
                                  action: "REVOKE_ACCESS",
                                  studentId: activeStudentForDrawer.id,
                                  enrollmentId: existingEnrollment.id,
                                })
                              }
                              disabled={isSubmitting}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-amber-500/40 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10 text-xs font-bold transition-colors"
                            >
                              <Lock className="w-3.5 h-3.5" />
                              <span>{isBn ? "অ্যাক্সেস স্থগিত করুন" : "Suspend Access"}</span>
                            </button>

                            <button
                              onClick={() => {
                                if (confirm(isBn ? "আপনি কি নিশ্চিতভাবে এই শিক্ষার্থীর কোর্স এনরোলমেন্ট মুছে ফেলতে চান?" : "Are you sure you want to remove this enrollment?")) {
                                  handleCourseAccessAction({
                                    action: "DELETE_ENROLLMENT",
                                    studentId: activeStudentForDrawer.id,
                                    enrollmentId: existingEnrollment.id,
                                  });
                                }
                              }}
                              disabled={isSubmitting}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-rose-500/40 text-rose-700 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-bold transition-colors ml-auto"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>{isBn ? "মুছুন" : "Remove"}</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Mock Test Performance Section in Drawer */}
            <div className="space-y-3 pt-3 border-t border-[var(--border)]">
              <h4 className="text-xs font-black uppercase tracking-wider text-[var(--muted-foreground)] flex items-center gap-1.5">
                <Award className="w-4 h-4 text-[var(--primary)]" />
                <span>{isBn ? "মক টেস্ট হিস্টোরি" : "Mock Exam Activity"}</span>
              </h4>

              {activeStudentForDrawer.attemptsCount === 0 ? (
                <div className="p-4 rounded-xl bg-[var(--background)] border border-[var(--border)] text-center text-xs text-[var(--muted-foreground)]">
                  {isBn ? "এই শিক্ষার্থী এখনও কোনো মক টেস্ট দেয়নি।" : "No mock test attempts recorded yet."}
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[var(--foreground)]">
                      {isBn ? "সর্বোচ্চ স্কোর:" : "Best Score:"}
                    </span>
                    <span className="font-black text-sm text-[var(--primary)]">
                      {activeStudentForDrawer.bestScore} / 250
                    </span>
                  </div>
                  {activeStudentForDrawer.latestAttempt && (
                    <div className="flex items-center justify-between text-[11px] text-[var(--muted-foreground)] pt-1 border-t border-[var(--border)]">
                      <span>{activeStudentForDrawer.latestAttempt.testTitleBn}</span>
                      <span className="font-bold">
                        {activeStudentForDrawer.latestAttempt.passed ? "পাস (Pass)" : "ফেল (Fail)"}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
