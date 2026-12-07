"use client";

import * as React from "react";
import { Link } from "@/i18n/routing";
import {
  Award,
  Plus,
  Play,
  Upload,
  Clock,
  BookOpen,
  CheckCircle,
  HelpCircle,
  Sparkles,
  Search,
  Filter,
  Check,
  Trash2,
  Users,
  BarChart3,
} from "lucide-react";
import { TestAccessDrawer } from "./test-access-drawer";

interface AdminTestItem {
  id: string;
  courseId: string | null;
  course: { id: string; slug: string; titleBn: string; titleEn: string } | null;
  titleBn: string;
  titleEn: string;
  kind: string;
  durationMin: number;
  scaleTo: number;
  passScore: number;
  isFree: boolean;
  status: string;
  createdAt: string;
  sectionCount: number;
  questionCount: number;
  attemptCount: number;
  passRate: number;
  accessCount: number;
  heldCount: number;
}

interface CourseOption {
  id: string;
  slug: string;
  titleBn: string;
  titleEn: string;
}

export function TestsAdminClient({
  locale,
  initialTests,
  courses,
}: {
  locale: string;
  initialTests: AdminTestItem[];
  courses: CourseOption[];
}) {
  const isBn = locale === "bn";
  const [tests, setTests] = React.useState<AdminTestItem[]>(initialTests);
  const [courseFilter, setCourseFilter] = React.useState<string>("ALL");
  const [search, setSearch] = React.useState("");
  const [accessTest, setAccessTest] = React.useState<AdminTestItem | null>(null);

  // Create Modal
  const [createModalOpen, setCreateModalOpen] = React.useState(false);
  const [creating, setCreating] = React.useState(false);
  const [newTitleBn, setNewTitleBn] = React.useState("");
  const [newTitleEn, setNewTitleEn] = React.useState("");
  const [newCourseId, setNewCourseId] = React.useState<string>("");
  const [newDuration, setNewDuration] = React.useState(60);
  const [newScaleTo, setNewScaleTo] = React.useState(250);
  const [newPassScore, setNewPassScore] = React.useState(200);
  const [newIsFree, setNewIsFree] = React.useState(false);

  // Import Modal
  const [importModalOpen, setImportModalOpen] = React.useState(false);
  const [importCourseId, setImportCourseId] = React.useState<string>("");
  const [importJson, setImportJson] = React.useState("");
  const [importLoading, setImportLoading] = React.useState(false);
  const [importMsg, setImportMsg] = React.useState<{ text: string; error?: boolean } | null>(null);

  const filteredTests = tests.filter((t) => {
    const matchCourse =
      courseFilter === "ALL" ||
      (courseFilter === "FREE" && t.isFree) ||
      (courseFilter === "UNASSIGNED" && !t.courseId && !t.isFree) ||
      t.courseId === courseFilter;

    const matchSearch =
      t.titleBn.toLowerCase().includes(search.toLowerCase()) ||
      t.titleEn.toLowerCase().includes(search.toLowerCase()) ||
      (t.course && t.course.titleBn.toLowerCase().includes(search.toLowerCase()));

    return matchCourse && matchSearch;
  });

  const handleCreateTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitleBn.trim() || !newTitleEn.trim()) return;

    setCreating(true);
    try {
      const res = await fetch("/api/admin/tests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titleBn: newTitleBn.trim(),
          titleEn: newTitleEn.trim(),
          courseId: newCourseId || null,
          durationMin: newDuration,
          scaleTo: newScaleTo,
          passScore: newPassScore,
          isFree: newIsFree,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Create failed");

      // Reload list
      const updatedList = [
        {
          id: data.test.id,
          courseId: data.test.courseId,
          course: courses.find((c) => c.id === data.test.courseId) || null,
          titleBn: data.test.titleBn,
          titleEn: data.test.titleEn,
          kind: data.test.kind,
          durationMin: data.test.durationMin,
          scaleTo: data.test.scaleTo,
          passScore: data.test.passScore,
          isFree: data.test.isFree,
          status: data.test.status,
          createdAt: new Date().toISOString(),
          sectionCount: 0,
          questionCount: 0,
          attemptCount: 0,
          passRate: 0,
          accessCount: 0,
          heldCount: 0,
        },
        ...tests,
      ];
      setTests(updatedList);
      setCreateModalOpen(false);
      setNewTitleBn("");
      setNewTitleEn("");
    } catch (err: unknown) {
      const error = err as Error;
      alert(`Error: ${error.message}`);
    } finally {
      setCreating(false);
    }
  };

  const handleImportJson = async () => {
    if (!importJson.trim()) return;
    setImportLoading(true);
    setImportMsg(null);

    try {
      const parsed = JSON.parse(importJson);
      const res = await fetch("/api/admin/questions/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...parsed,
          courseId: importCourseId || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Import failed");

      setImportMsg({ text: data.message || "Imported successfully!" });
      setTimeout(() => {
        window.location.reload();
      }, 1200);
    } catch (err: unknown) {
      const error = err as Error;
      setImportMsg({ text: error.message, error: true });
    } finally {
      setImportLoading(false);
    }
  };

  const handleDeleteTest = async (testId: string) => {
    if (!confirm(isBn ? "আপনি কি নিশ্চিত এই মক টেস্টটি মুছে ফেলতে চান?" : "Are you sure you want to delete this test?")) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/tests/${testId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      setTests((prev) => prev.filter((t) => t.id !== testId));
    } catch (err: unknown) {
      const error = err as Error;
      alert(`Error: ${error.message}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-[var(--primary-tint)] text-[var(--primary)] flex items-center justify-center font-bold">
              <Award className="w-4 h-4" />
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-[var(--foreground)]">
              {isBn ? "মক টেস্ট ও কোর্স রিসোর্স" : "Mock Tests & Course Resources"}
            </h1>
          </div>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            {isBn
              ? "কোর্সের অধীনে মক টেস্ট তৈরি করুন, প্রশ্ন রিসোর্স সাজান এবং সরাসরি CBT প্রমেট্রিক এক্সাম ইন্টারফেসে প্রিভিউ করুন।"
              : "Create mock tests under courses, manage question resources, and test directly in the CBT exam engine."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setImportModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-bold text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors"
          >
            <Upload className="w-3.5 h-3.5 text-indigo-500" />
            <span>{isBn ? "JSON ইমপোর্ট" : "Import JSON"}</span>
          </button>

          <button
            onClick={() => setCreateModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-xs font-bold shadow hover:opacity-95 transition-opacity"
          >
            <Plus className="w-4 h-4" />
            <span>{isBn ? "নতুন মক টেস্ট" : "New Mock Test"}</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[var(--muted-foreground)] flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" />
            <span>{isBn ? "কোর্স ফিল্টার:" : "Course:"}</span>
          </span>

          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-hidden focus:ring-1 focus:ring-[var(--primary)]"
          >
            <option value="ALL">{isBn ? "সকল মক টেস্ট (All)" : "All Mock Tests"}</option>
            <option value="FREE">{isBn ? "🆓 ফ্রি ডেমো টেস্ট (Free)" : "Free Demos"}</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {isBn ? c.titleBn : c.titleEn}
              </option>
            ))}
            <option value="UNASSIGNED">{isBn ? "কোর্স ছাড়া (Unassigned)" : "Unassigned"}</option>
          </select>
        </div>

        <div className="relative min-w-[240px]">
          <Search className="w-3.5 h-3.5 text-[var(--muted-foreground)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={isBn ? "টেস্টের নাম দিয়ে খুঁজুন..." : "Search tests..."}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full text-xs pl-8 pr-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-hidden focus:ring-1 focus:ring-[var(--primary)]"
          />
        </div>
      </div>

      {/* Tests Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredTests.map((test) => (
          <div
            key={test.id}
            className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs flex flex-col justify-between space-y-4 hover:border-[var(--primary)]/50 transition-colors"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    test.isFree
                      ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                      : "bg-blue-500/10 text-blue-600 border border-blue-500/20"
                  }`}
                >
                  {test.isFree ? (isBn ? "ফ্রি ডেমো (Name+WA)" : "Free Demo") : (isBn ? "এনরোল্ড কোর্স টেস্ট" : "Enrolled Only")}
                </span>

                <span className="text-xs text-[var(--muted-foreground)] flex items-center gap-1 font-semibold">
                  <Clock className="w-3 h-3" />
                  <span>{test.durationMin} {isBn ? "মি." : "min"}</span>
                </span>
              </div>

              <div>
                <h3 className="text-base font-bold text-[var(--foreground)] leading-snug">
                  {isBn ? test.titleBn : test.titleEn}
                </h3>
                {test.course && (
                  <div className="flex items-center gap-1 mt-1 text-xs text-[var(--primary)] font-semibold">
                    <BookOpen className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{isBn ? test.course.titleBn : test.course.titleEn}</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-4 gap-2 py-2 border-y border-[var(--border)] text-center text-xs">
                <div>
                  <span className="text-[10px] text-[var(--muted-foreground)] block">{isBn ? "প্রশ্ন" : "Questions"}</span>
                  <span className="font-bold text-[var(--foreground)]">{test.questionCount}</span>
                </div>
                <div>
                  <span className="text-[10px] text-[var(--muted-foreground)] block">{isBn ? "স্কেল/পাস" : "Scale/Pass"}</span>
                  <span className="font-bold text-[var(--foreground)]">{test.passScore}/{test.scaleTo}</span>
                </div>
                <div>
                  <span className="text-[10px] text-[var(--muted-foreground)] block">{isBn ? "অংশগ্রহণ" : "Attempts"}</span>
                  <span className="font-bold text-emerald-600">{test.attemptCount}</span>
                </div>
                <div>
                  <span className="text-[10px] text-[var(--muted-foreground)] block">{isBn ? "অ্যাক্সেস" : "Access"}</span>
                  <span className="font-bold text-blue-600">
                    {test.accessCount}
                    {test.heldCount > 0 && <span className="text-amber-600"> · {test.heldCount}H</span>}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <a
                href={`/test?test=${test.id}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 min-w-[110px] inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-900 text-white dark:bg-slate-800 text-xs font-bold hover:bg-slate-800 transition-colors shadow-xs"
                title="Launch in CBT Prometric Runner"
              >
                <Play className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400" />
                <span>{isBn ? "CBT প্রিভিউ" : "CBT Test"}</span>
              </a>

              <button
                onClick={() => setAccessTest(test)}
                className="p-2 rounded-xl border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors"
                title={isBn ? "শিক্ষার্থী অ্যাক্সেস" : "Student access"}
              >
                <Users className="w-4 h-4" />
              </button>

              <Link
                href={`/admin/tests/${test.id}/analytics`}
                className="p-2 rounded-xl border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors"
                title={isBn ? "অ্যানালিটিক্স" : "Analytics"}
              >
                <BarChart3 className="w-4 h-4" />
              </Link>

              <Link
                href={`/admin/tests/${test.id}`}
                className="p-2 rounded-xl border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors text-xs font-bold"
                title={isBn ? "এডিট" : "Edit"}
              >
                {isBn ? "এডিট" : "Edit"}
              </Link>

              <button
                onClick={() => handleDeleteTest(test.id)}
                className="p-2 rounded-xl border border-[var(--border)] text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors"
                title="Delete Test"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredTests.length === 0 && (
        <div className="p-12 text-center border border-dashed border-[var(--border)] rounded-2xl space-y-2">
          <HelpCircle className="w-8 h-8 text-[var(--muted-foreground)] mx-auto" />
          <h3 className="font-bold text-sm text-[var(--foreground)]">{isBn ? "কোনো মক টেস্ট পাওয়া যায়নি" : "No Mock Tests Found"}</h3>
          <p className="text-xs text-[var(--muted-foreground)]">
            {isBn ? "নতুন মক টেস্ট তৈরি করুন বা JSON ইমপোর্ট করুন।" : "Create a new mock test or import from JSON."}
          </p>
        </div>
      )}

      {/* Modal: Create Mock Test */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
              <h3 className="text-base font-bold text-[var(--foreground)]">
                {isBn ? "নতুন মক টেস্ট তৈরি করুন" : "Create New Mock Test"}
              </h3>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateTest} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-[var(--foreground)] block mb-1">
                  {isBn ? "মক টেস্টের নাম (বাংলা)" : "Test Title (Bengali)"}
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. JFT-Basic A2 পূর্ণাঙ্গ মক টেস্ট ৩৮"
                  value={newTitleBn}
                  onChange={(e) => setNewTitleBn(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)]"
                />
              </div>

              <div>
                <label className="font-bold text-[var(--foreground)] block mb-1">
                  {isBn ? "মক টেস্টের নাম (ইংরেজি)" : "Test Title (English)"}
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. JFT-Basic A2 Full Mock Test 38"
                  value={newTitleEn}
                  onChange={(e) => setNewTitleEn(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)]"
                />
              </div>

              <div>
                <label className="font-bold text-[var(--foreground)] block mb-1">
                  {isBn ? "কোর্সের অধীনে যুক্ত করুন (Course Link)" : "Assign to Course"}
                </label>
                <select
                  value={newCourseId}
                  onChange={(e) => setNewCourseId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)]"
                >
                  <option value="">{isBn ? "-- কোনো কোর্স ছাড়া (Global / Unassigned) --" : "-- None / Standalone --"}</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {isBn ? c.titleBn : c.titleEn}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-bold text-[var(--foreground)] block mb-1">
                    {isBn ? "সময় (মিনিট)" : "Duration (min)"}
                  </label>
                  <input
                    type="number"
                    value={newDuration}
                    onChange={(e) => setNewDuration(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)]"
                  />
                </div>
                <div>
                  <label className="font-bold text-[var(--foreground)] block mb-1">
                    {isBn ? "মোট স্কেল" : "Scale To"}
                  </label>
                  <input
                    type="number"
                    value={newScaleTo}
                    onChange={(e) => setNewScaleTo(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)]"
                  />
                </div>
                <div>
                  <label className="font-bold text-[var(--foreground)] block mb-1">
                    {isBn ? "পাস মার্ক" : "Pass Mark"}
                  </label>
                  <input
                    type="number"
                    value={newPassScore}
                    onChange={(e) => setNewPassScore(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="isFreeDemo"
                  checked={newIsFree}
                  onChange={(e) => setNewIsFree(e.target.checked)}
                  className="rounded text-[var(--primary)]"
                />
                <label htmlFor="isFreeDemo" className="font-bold text-[var(--foreground)] cursor-pointer">
                  {isBn ? "এটি একটি ফ্রি ডেমো টেস্ট (Name + WhatsApp দিয়ে যেকেউ দিতে পারবে)" : "Free Demo Test (Open to anyone with Name + WhatsApp)"}
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--surface-muted)] font-bold"
                >
                  {isBn ? "বাতিল" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2 rounded-xl bg-[var(--primary)] text-white font-bold shadow hover:opacity-95 disabled:opacity-50"
                >
                  {creating ? (isBn ? "তৈরি হচ্ছে..." : "Creating...") : (isBn ? "মক টেস্ট সংরক্ষণ" : "Create Test")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Import JSON Blueprint */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
              <div>
                <h3 className="text-base font-bold text-[var(--foreground)]">
                  {isBn ? "JSON ব্লুপ্রিন্ট থেকে পূর্ণাঙ্গ মক টেস্ট ইমপোর্ট" : "Import Full Mock Test from JSON"}
                </h3>
                <p className="text-[11px] text-[var(--muted-foreground)]">
                  {isBn ? "৪৬টি প্রশ্ন, অডিও, প্যাসেজ, রুবী ও বাংলা ব্যাখ্যাসহ সম্পূর্ণ টেস্ট তৈরি হবে।" : "Imports full 46-question structure with audio, passages, ruby, and translations."}
                </p>
              </div>
              <button
                onClick={() => setImportModalOpen(false)}
                className="text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-[var(--foreground)] block mb-1">
                  {isBn ? "কোন কোর্সের সাথে যুক্ত করবেন?" : "Target Course"}
                </label>
                <select
                  value={importCourseId}
                  onChange={(e) => setImportCourseId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)]"
                >
                  <option value="">{isBn ? "-- কোনো কোর্স ছাড়া (Global / Demo) --" : "-- Standalone / Free Demo --"}</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {isBn ? c.titleBn : c.titleEn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-[var(--foreground)] block mb-1">
                  {isBn ? "JSON পেস্ট করুন" : "Paste JSON"}
                </label>
                <textarea
                  rows={10}
                  value={importJson}
                  onChange={(e) => setImportJson(e.target.value)}
                  placeholder='{ "testTitleBn": "JFT-Basic ফুল মক...", "durationMin": 60, "scaleTo": 250, "passScore": 200, "sections": [...] }'
                  className="w-full font-mono text-[11px] p-3 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-hidden"
                />
              </div>

              {importMsg && (
                <div
                  className={`p-3 rounded-xl border text-xs font-bold ${
                    importMsg.error
                      ? "bg-rose-50 border-rose-200 text-rose-600 dark:bg-rose-950/20"
                      : "bg-emerald-50 border-emerald-200 text-emerald-600 dark:bg-emerald-950/20"
                  }`}
                >
                  {importMsg.text}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setImportModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--surface-muted)] font-bold"
                >
                  {isBn ? "বন্ধ করুন" : "Close"}
                </button>
                <button
                  type="button"
                  onClick={handleImportJson}
                  disabled={importLoading || !importJson.trim()}
                  className="px-5 py-2 rounded-xl bg-[var(--primary)] text-white font-bold shadow hover:opacity-95 disabled:opacity-50"
                >
                  {importLoading ? (isBn ? "ইমপোর্ট হচ্ছে..." : "Importing...") : (isBn ? "ইমপোর্ট শুরু করুন" : "Start Import")}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Drawer: per-test student access */}
      {accessTest && (
        <TestAccessDrawer
          locale={locale}
          test={accessTest}
          open
          onClose={() => setAccessTest(null)}
        />
      )}
    </div>
  );
}
