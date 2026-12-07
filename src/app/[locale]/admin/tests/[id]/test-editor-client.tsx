"use client";

import * as React from "react";
import { Link } from "@/i18n/routing";
import { RubyText } from "@/components/quiz/ruby-text";
import {
  ArrowLeft, Plus, Save, Trash2, ChevronUp, ChevronDown, Copy, Sparkles, Upload,
  AlertCircle, CheckCircle2, ChevronRight, Pencil, Layers, ListChecks, BadgeCheck,
  ImageIcon, Music2, X, Loader2, BarChart3,
} from "lucide-react";

type CourseOption = { id: string; slug: string; titleBn: string; titleEn: string };
type Group = { id: string; kind: string; passage: string | null; mediaUrl: string | null; playLimit: number; transcripts: string | null } | null;
type Question = {
  id: string; type: string; skill: string; difficulty: number; tags: string[]; groupId: string | null; group: Group;
  prompt: string; promptBn: string | null; imageUrl: string | null; audioUrl: string | null;
  content: { options: Array<{ id: string; text: string; romaji?: string | null; bn?: string | null; imageUrl?: string | null }> };
  answerKey: { correctOptionId: string | null }; explanationBn: string | null; explanationEn: string | null;
  defaultMarks: number; status: string; usageCount: number; attemptCount: number;
};
type TestQuestion = { testQuestionId: string; sectionId: string; order: number; marks: number; question: Question };
type Section = { id: string; testId: string; title: string; order: number; skill: string | null; instructions: string | null; questions: TestQuestion[] };
type TestPayload = {
  id: string; courseId: string | null; course: CourseOption | null; titleBn: string; titleEn: string; kind: string;
  durationMin: number; scaleTo: number; passScore: number; isFree: boolean; practiceMode: boolean; reviewPolicy: string;
  status: string; sections: Section[];
};

const SKILLS = ["VOCABULARY", "GRAMMAR", "CONVERSATION", "LISTENING", "READING", "KANJI"];

async function api(path: string, init?: RequestInit) {
  const res = await fetch(path, { ...init, headers: { "Content-Type": "application/json", ...(init?.headers || {}) } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) throw new Error(data.error || data.details?.join?.("; ") || `Request failed (${res.status})`);
  return data;
}
function newOption(id: string) { return { id, text: "" }; }

export function TestEditorClient({ locale, initialTest, courses }: { locale: string; initialTest: TestPayload; courses: CourseOption[] }) {
  const isBn = locale === "bn";
  const [test, setTest] = React.useState<TestPayload>(initialTest);
  const [saving, setSaving] = React.useState<string | null>(null);
  const [msg, setMsg] = React.useState<{ text: string; error?: boolean } | null>(null);
  const [aiBusy, setAiBusy] = React.useState<string | null>(null);
  const [uploading, setUploading] = React.useState<string | null>(null);
  const [openSectionId, setOpenSectionId] = React.useState<string | null>(initialTest.sections[0]?.id ?? null);
  const [openQuestionId, setOpenQuestionId] = React.useState<string | null>(null);

  const setNotice = (text: string, error?: boolean) => { setMsg({ text, error }); window.setTimeout(() => setMsg(null), 3500); };
  const reload = async (keepSection?: string | null, keepQuestion?: string | null) => {
    const data = await api(`/api/admin/tests/${test.id}`);
    setTest(data.test);
    if (keepSection !== undefined) setOpenSectionId(keepSection);
    if (keepQuestion !== undefined) setOpenQuestionId(keepQuestion);
  };

  const updateSection = (sectionId: string, fn: (s: Section) => Section) =>
    setTest((prev) => ({ ...prev, sections: prev.sections.map((s) => (s.id === sectionId ? fn(s) : s)) }));
  const updateQuestion = (sectionId: string, tqId: string, fn: (tq: TestQuestion) => TestQuestion) =>
    updateSection(sectionId, (s) => ({ ...s, questions: s.questions.map((q) => (q.testQuestionId === tqId ? fn(q) : q)) }));

  const saveTest = async () => {
    setSaving("test");
    try {
      await api(`/api/admin/tests/${test.id}`, { method: "PATCH", body: JSON.stringify({
        titleBn: test.titleBn, titleEn: test.titleEn, courseId: test.courseId, kind: test.kind, durationMin: test.durationMin,
        scaleTo: test.scaleTo, passScore: test.passScore, isFree: test.isFree, practiceMode: test.practiceMode,
        reviewPolicy: test.reviewPolicy, status: test.status,
      }) });
      setNotice(isBn ? "টেস্ট সেভ হয়েছে" : "Test settings saved");
    } catch (e: any) { setNotice(e.message, true); } finally { setSaving(null); }
  };

  const addSection = async () => {
    setSaving("add-section");
    try {
      const data = await api(`/api/admin/tests/${test.id}/sections`, { method: "POST", body: JSON.stringify({ title: `Section ${test.sections.length + 1}` }) });
      await reload(data.section?.id ?? null, null);
      setNotice(isBn ? "নতুন সেকশন যোগ হয়েছে" : "Section added");
    } catch (e: any) { setNotice(e.message, true); } finally { setSaving(null); }
  };

  const saveSection = async (sec: Section) => {
    setSaving(sec.id);
    try {
      await api(`/api/admin/tests/${test.id}/sections/${sec.id}`, { method: "PATCH", body: JSON.stringify({ title: sec.title, skill: sec.skill, instructions: sec.instructions }) });
      setNotice(isBn ? "সেকশন সেভ হয়েছে" : "Section saved");
    } catch (e: any) { setNotice(e.message, true); } finally { setSaving(null); }
  };

  const deleteSection = async (sectionId: string) => {
    if (!confirm(isBn ? "এই সেকশন এবং এর প্রশ্ন লিংক মুছে যাবে। চালিয়ে যাবেন?" : "Delete this section and its question links?")) return;
    setSaving(sectionId);
    try { await api(`/api/admin/tests/${test.id}/sections/${sectionId}`, { method: "DELETE" }); await reload(openSectionId === sectionId ? null : openSectionId, null); }
    catch (e: any) { setNotice(e.message, true); } finally { setSaving(null); }
  };

  const moveSection = async (idx: number, dir: -1 | 1) => {
    const arr = [...test.sections]; const j = idx + dir; if (j < 0 || j >= arr.length) return;
    [arr[idx], arr[j]] = [arr[j], arr[idx]];
    setSaving("reorder-sections");
    try { await api(`/api/admin/tests/${test.id}/sections/reorder`, { method: "POST", body: JSON.stringify({ sectionIds: arr.map(s => s.id) }) }); await reload(openSectionId, openQuestionId); }
    catch (e: any) { setNotice(e.message, true); } finally { setSaving(null); }
  };

  const addQuestion = async (section: Section) => {
    setSaving(`add-q-${section.id}`);
    try {
      await api(`/api/admin/tests/${test.id}/sections/${section.id}/questions`, {
        method: "POST",
        body: JSON.stringify({
          question: {
            prompt: "New question", promptBn: "", skill: section.skill || "VOCABULARY", type: "MCQ_SINGLE", status: "PUBLISHED", difficulty: 1, tags: [],
            defaultMarks: 1, content: { options: [newOption("1"), newOption("2"), newOption("3"), newOption("4")] }, answerKey: { correctOptionId: "1" },
            explanationBn: "", explanationEn: "",
          },
          marks: 1,
        }),
      });
      await reload(section.id, null);
      setNotice(isBn ? "প্রশ্ন যোগ হয়েছে" : "Question added");
    } catch (e: any) { setNotice(e.message, true); } finally { setSaving(null); }
  };

  const saveQuestion = async (tq: TestQuestion, detach = false) => {
    setSaving(tq.testQuestionId);
    try {
      const q = tq.question;
      await api(`/api/admin/tests/${test.id}/questions/${q.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          detach, testQuestionId: tq.testQuestionId, marks: tq.marks,
          group: q.group ? { kind: q.group.kind, passage: q.group.passage, mediaUrl: q.group.mediaUrl, playLimit: q.group.playLimit, transcripts: q.group.transcripts } : null,
          question: {
            prompt: q.prompt, promptBn: q.promptBn, imageUrl: q.imageUrl, audioUrl: q.audioUrl, skill: q.skill, type: q.type, status: q.status,
            difficulty: q.difficulty, tags: q.tags, defaultMarks: q.defaultMarks, content: q.content, answerKey: q.answerKey,
            explanationBn: q.explanationBn, explanationEn: q.explanationEn,
          },
        }),
      });
      await reload(openSectionId, openQuestionId);
      setNotice(detach ? (isBn ? "কপি করে সেভ হয়েছে" : "Detached copy saved") : (isBn ? "প্রশ্ন সেভ হয়েছে" : "Question saved"));
    } catch (e: any) { setNotice(e.message, true); } finally { setSaving(null); }
  };

  const deleteQuestion = async (sectionId: string, tq: TestQuestion) => {
    if (!confirm(isBn ? "এই প্রশ্নটি টেস্ট থেকে সরাবেন?" : "Remove this question from the test?")) return;
    setSaving(tq.testQuestionId);
    try {
      await api(`/api/admin/tests/${test.id}/test-questions/${tq.testQuestionId}`, { method: "DELETE", body: JSON.stringify({ deleteQuestionIfUnused: false }) });
      await reload(sectionId, openQuestionId === tq.testQuestionId ? null : openQuestionId);
    } catch (e: any) { setNotice(e.message, true); } finally { setSaving(null); }
  };

  const moveQuestion = async (section: Section, idx: number, dir: -1 | 1) => {
    const arr = [...section.questions]; const j = idx + dir; if (j < 0 || j >= arr.length) return;
    [arr[idx], arr[j]] = [arr[j], arr[idx]];
    setSaving(`reorder-q-${section.id}`);
    try { await api(`/api/admin/tests/${test.id}/sections/${section.id}/reorder-questions`, { method: "POST", body: JSON.stringify({ testQuestionIds: arr.map(q => q.testQuestionId) }) }); await reload(section.id, openQuestionId); }
    catch (e: any) { setNotice(e.message, true); } finally { setSaving(null); }
  };

  const uploadMedia = async (file: File, purpose: string, key: string) => {
    setUploading(key);
    try {
      const fd = new FormData(); fd.append("file", file); fd.append("purpose", purpose); fd.append("folder", "hasib-khan-academy/tests");
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || "Upload failed");
      setNotice(isBn ? "ফাইল আপলোড হয়েছে" : "File uploaded");
      return data.url as string;
    } finally {
      setUploading(null);
    }
  };

  const runAi = async (task: string, input: Record<string, unknown>) => {
    setAiBusy(task);
    try {
      const data = await api("/api/admin/ai/generate", { method: "POST", body: JSON.stringify({ task, input }) });
      setNotice(`${isBn ? "AI প্রস্তুত" : "AI draft ready"}: ${data.provider || "provider"}`);
      return data.json || {};
    } catch (e: any) { setNotice(e.message, true); return null; } finally { setAiBusy(null); }
  };

  const totalQuestions = test.sections.reduce((a, s) => a + s.questions.length, 0);

  return (
    <div className="space-y-5 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/admin/tests" className="p-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)]"><ArrowLeft className="w-4 h-4" /></Link>
          <div>
            <h1 className="text-xl font-black text-[var(--foreground)]">{isBn ? "টেস্ট এডিটর" : "Test Editor"}</h1>
            <p className="text-xs text-[var(--muted-foreground)]">{test.titleEn} · {test.sections.length} sections · {totalQuestions} questions</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link href={`/admin/tests/${test.id}/analytics`} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-bold"><BarChart3 className="w-3.5 h-3.5" />{isBn ? "অ্যানালিটিক্স" : "Analytics"}</Link>
          <a href={`/test?test=${test.id}`} target="_blank" rel="noreferrer" className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-bold">CBT Preview</a>
          <button onClick={saveTest} disabled={saving === "test"} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-xs font-bold disabled:opacity-50"><Save className="w-4 h-4" />{saving === "test" ? (isBn ? "সেভ হচ্ছে..." : "Saving...") : (isBn ? "টেস্ট সেটিংস সেভ" : "Save Test Settings")}</button>
        </div>
      </div>

      {msg && (
        <div className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${msg.error ? "bg-rose-500/10 text-rose-600 border border-rose-500/20" : "bg-emerald-500/10 text-emerald-700 border border-emerald-500/20"}`}>
          {msg.error ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}<span>{msg.text}</span>
        </div>
      )}

      <details className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        <summary className="cursor-pointer list-none p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-black text-[var(--foreground)]">{isBn ? "টেস্ট সেটিংস" : "Test Settings"}</div>
            <div className="text-[11px] text-[var(--muted-foreground)]">{test.status} · {test.durationMin} min · {test.passScore}/{test.scaleTo} · {test.isFree ? "Free" : "Paid/Course"}</div>
          </div>
          <span className="text-xs font-bold text-[var(--primary)]">{isBn ? "খুলুন/সম্পাদনা" : "Open/Edit"}</span>
        </summary>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4 p-4 pt-0 border-t border-[var(--border)]">
          <label className="text-xs font-bold space-y-1"><span>Title BN</span><input className="w-full p-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)]" value={test.titleBn} onChange={e => setTest({ ...test, titleBn: e.target.value })} /></label>
          <label className="text-xs font-bold space-y-1"><span>Title EN</span><input className="w-full p-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)]" value={test.titleEn} onChange={e => setTest({ ...test, titleEn: e.target.value })} /></label>
          <label className="text-xs font-bold space-y-1"><span>Course</span><select className="w-full p-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)]" value={test.courseId || ""} onChange={e => setTest({ ...test, courseId: e.target.value || null })}><option value="">Unassigned</option>{courses.map(c => <option key={c.id} value={c.id}>{isBn ? c.titleBn : c.titleEn}</option>)}</select></label>
          <label className="text-xs font-bold space-y-1"><span>Status</span><select className="w-full p-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)]" value={test.status} onChange={e => setTest({ ...test, status: e.target.value })}><option value="DRAFT">DRAFT</option><option value="PUBLISHED">PUBLISHED</option></select></label>
          <label className="text-xs font-bold space-y-1"><span>Duration (min)</span><input type="number" className="w-full p-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)]" value={test.durationMin} onChange={e => setTest({ ...test, durationMin: Number(e.target.value) })} /></label>
          <label className="text-xs font-bold space-y-1"><span>Scale</span><input type="number" className="w-full p-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)]" value={test.scaleTo} onChange={e => setTest({ ...test, scaleTo: Number(e.target.value) })} /></label>
          <label className="text-xs font-bold space-y-1"><span>Pass Score</span><input type="number" className="w-full p-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)]" value={test.passScore} onChange={e => setTest({ ...test, passScore: Number(e.target.value) })} /></label>
          <label className="text-xs font-bold space-y-1"><span>Review Policy</span><select className="w-full p-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)]" value={test.reviewPolicy} onChange={e => setTest({ ...test, reviewPolicy: e.target.value })}><option value="AFTER_SUBMIT">AFTER_SUBMIT</option><option value="AFTER_WINDOW_CLOSE">AFTER_WINDOW_CLOSE</option><option value="NEVER">NEVER</option></select></label>
          <label className="text-xs font-bold flex items-center gap-2"><input type="checkbox" checked={test.isFree} onChange={e => setTest({ ...test, isFree: e.target.checked })} /> Free demo</label>
          <label className="text-xs font-bold flex items-center gap-2"><input type="checkbox" checked={test.practiceMode} onChange={e => setTest({ ...test, practiceMode: e.target.checked })} /> Practice mode</label>
        </div>
      </details>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-black text-[var(--foreground)]">{isBn ? "সেকশনসমূহ" : "Sections"}</h2>
          <p className="text-[11px] text-[var(--muted-foreground)]">{isBn ? "সেকশন খুলুন → প্রশ্ন যোগ করুন → ছবি/অডিও আপলোড করুন → সঠিক উত্তর বেছে Save চাপুন।" : "Open a section → add question → upload image/audio → pick correct answer → Save."}</p>
        </div>
        <button onClick={addSection} disabled={saving === "add-section"} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-bold hover:bg-[var(--surface-muted)]"><Plus className="w-4 h-4" />{isBn ? "নতুন সেকশন" : "Add Section"}</button>
      </div>

      <div className="space-y-3">
        {test.sections.map((section, sIdx) => {
          const open = openSectionId === section.id;
          const marks = section.questions.reduce((a, q) => a + Number(q.marks || 0), 0);
          return (
            <div key={section.id} className={`rounded-2xl border ${open ? "border-[var(--primary)]/40 shadow-sm" : "border-[var(--border)]"} bg-[var(--surface)] overflow-hidden`}>
              <div className="p-4 flex flex-wrap items-center gap-3 justify-between">
                <button className="flex-1 text-left min-w-[240px]" onClick={() => setOpenSectionId(open ? null : section.id)}>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="w-7 h-7 rounded-lg bg-[var(--primary-tint)] text-[var(--primary)] text-xs font-black inline-flex items-center justify-center">{sIdx + 1}</span>
                    <h3 className="font-bold text-[var(--foreground)]">{section.title || `Section ${sIdx + 1}`}</h3>
                    <span className="px-2 py-0.5 rounded-full bg-[var(--surface-muted)] text-[10px] font-bold text-[var(--muted-foreground)]">{section.skill || (isBn ? "মিক্সড স্কিল" : "Mixed skill")}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-[var(--muted-foreground)]">
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--background)] border border-[var(--border)]"><ListChecks className="w-3.5 h-3.5" />{section.questions.length} {isBn ? "প্রশ্ন" : "questions"}</span>
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--background)] border border-[var(--border)]"><BadgeCheck className="w-3.5 h-3.5" />{marks} {isBn ? "মার্কস" : "marks"}</span>
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--background)] border border-[var(--border)]"><Layers className="w-3.5 h-3.5" />{section.instructions ? (isBn ? "ইনস্ট্রাকশন আছে" : "Has instructions") : (isBn ? "ইনস্ট্রাকশন নেই" : "No instructions")}</span>
                  </div>
                </button>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => moveSection(sIdx, -1)} className="p-2 rounded-lg border border-[var(--border)] hover:bg-[var(--surface-muted)]" title="Move up"><ChevronUp className="w-4 h-4" /></button>
                  <button onClick={() => moveSection(sIdx, 1)} className="p-2 rounded-lg border border-[var(--border)] hover:bg-[var(--surface-muted)]" title="Move down"><ChevronDown className="w-4 h-4" /></button>
                  <button onClick={() => setOpenSectionId(open ? null : section.id)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--primary)] text-white text-xs font-bold"><Pencil className="w-3.5 h-3.5" />{open ? (isBn ? "বন্ধ করুন" : "Close") : (isBn ? "আপডেট/ম্যানেজ" : "Update / Manage")}</button>
                </div>
              </div>

              {open && (
                <div className="border-t border-[var(--border)] p-4 space-y-4 bg-[var(--background)]/30">
                  <div className="grid md:grid-cols-[1fr_180px_1fr_auto_auto] gap-2 items-end">
                    <label className="text-[11px] font-bold space-y-1"><span>{isBn ? "সেকশন নাম" : "Section title"}</span><input className="w-full p-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)]" value={section.title} onChange={e => updateSection(section.id, s => ({ ...s, title: e.target.value }))} /></label>
                    <label className="text-[11px] font-bold space-y-1"><span>Skill</span><select className="w-full p-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)]" value={section.skill || ""} onChange={e => updateSection(section.id, s => ({ ...s, skill: e.target.value || null }))}><option value="">Mixed/Optional</option>{SKILLS.map(sk => <option key={sk} value={sk}>{sk}</option>)}</select></label>
                    <label className="text-[11px] font-bold space-y-1"><span>{isBn ? "ইনস্ট্রাকশন" : "Instructions"}</span><input className="w-full p-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)]" value={section.instructions || ""} onChange={e => updateSection(section.id, s => ({ ...s, instructions: e.target.value }))} /></label>
                    <button onClick={() => saveSection(section)} disabled={saving === section.id} className="px-3 py-2.5 rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-xs font-bold disabled:opacity-50">{saving === section.id ? "Saving" : (isBn ? "সেকশন সেভ" : "Save Section")}</button>
                    <button onClick={() => deleteSection(section.id)} className="p-2.5 rounded-xl border border-rose-300 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20"><Trash2 className="w-4 h-4" /></button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold text-[var(--muted-foreground)]">{section.questions.length} {isBn ? "টি প্রশ্ন" : "questions"} · {marks} marks</div>
                    <button onClick={() => addQuestion(section)} disabled={saving === `add-q-${section.id}`} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-bold"><Plus className="w-4 h-4" />{isBn ? "প্রশ্ন যোগ করুন" : "Add Question"}</button>
                  </div>

                  <div className="space-y-2">
                    {section.questions.map((tq, qIdx) => {
                      const q = tq.question;
                      const qOpen = openQuestionId === tq.testQuestionId;
                      const correct = q.content.options.find(o => o.id === q.answerKey.correctOptionId)?.text;
                      return (
                        <div key={tq.testQuestionId} className={`rounded-xl border ${qOpen ? "border-[var(--primary)]/35 bg-[var(--surface)]" : "border-[var(--border)] bg-[var(--surface)]"}`}>
                          <button className="w-full p-3 text-left flex items-start gap-3" onClick={() => setOpenQuestionId(qOpen ? null : tq.testQuestionId)}>
                            <span className="mt-0.5 w-7 h-7 shrink-0 rounded-lg bg-[var(--surface-muted)] text-[11px] font-black inline-flex items-center justify-center">Q{qIdx + 1}</span>
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap gap-2 items-center">
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--primary-tint)] text-[var(--primary)]">{q.skill}</span>
                                <span className="text-[10px] text-[var(--muted-foreground)]">{tq.marks} marks</span>
                                {q.usageCount > 1 && <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700">Shared in {q.usageCount} tests</span>}
                              </div>
                              <p className="text-sm font-semibold text-[var(--foreground)] truncate mt-1">{q.prompt || (isBn ? "(খালি প্রশ্ন)" : "(Empty prompt)")}</p>
                              <p className="text-[11px] text-[var(--muted-foreground)] truncate">{correct ? `Correct: ${correct}` : "No correct option selected"}</p>
                            </div>
                            <ChevronRight className={`w-4 h-4 mt-2 text-[var(--muted-foreground)] transition-transform ${qOpen ? "rotate-90" : ""}`} />
                          </button>

                          {qOpen && (
                            <div className="px-3 pb-3 space-y-3 border-t border-[var(--border)] pt-3">
                              <div className="flex flex-wrap gap-1.5 justify-end">
                                <button onClick={() => moveQuestion(section, qIdx, -1)} className="p-1.5 rounded border border-[var(--border)]"><ChevronUp className="w-3.5 h-3.5" /></button>
                                <button onClick={() => moveQuestion(section, qIdx, 1)} className="p-1.5 rounded border border-[var(--border)]"><ChevronDown className="w-3.5 h-3.5" /></button>
                                <button onClick={() => saveQuestion(tq, false)} disabled={saving === tq.testQuestionId} className="px-2.5 py-1.5 rounded bg-[var(--primary)] text-white text-[11px] font-bold">{saving === tq.testQuestionId ? "Saving" : "Save"}</button>
                                <button onClick={() => saveQuestion(tq, true)} disabled={saving === tq.testQuestionId} className="px-2.5 py-1.5 rounded border border-[var(--border)] text-[11px] font-bold"><Copy className="w-3 h-3 inline mr-1" />Detach & Save</button>
                                <button onClick={() => deleteQuestion(section.id, tq)} className="p-1.5 rounded border border-rose-300 text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
                              </div>

                              <div className="grid md:grid-cols-4 gap-2">
                                <label className="text-[11px] font-bold md:col-span-2 space-y-1">
                                  <span>Prompt (JP/EN)</span>
                                  <textarea className="w-full p-2 rounded-lg border border-[var(--border)] bg-[var(--background)]" rows={3} value={q.prompt} onChange={e => updateQuestion(section.id, tq.testQuestionId, x => ({ ...x, question: { ...x.question, prompt: e.target.value } }))} />
                                  <span className="block text-[10px] font-normal text-[var(--muted-foreground)]">{isBn ? "ফুরিগানা যোগ করুন: কানজির পর [পড়ুন] লিখুন — যেমন 見[み]て" : "Add furigana: write 漢字[かんじ] after the kanji — e.g. 見[み]て"}</span>
                                  <span className="block p-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-xs font-normal"><RubyText html={q.prompt} /></span>
                                </label>
                                <label className="text-[11px] font-bold md:col-span-2 space-y-1"><span>Prompt BN</span><textarea className="w-full p-2 rounded-lg border border-[var(--border)] bg-[var(--background)]" rows={3} value={q.promptBn || ""} onChange={e => updateQuestion(section.id, tq.testQuestionId, x => ({ ...x, question: { ...x.question, promptBn: e.target.value } }))} /></label>
                                <label className="text-[11px] font-bold space-y-1"><span>Skill</span><select className="w-full p-2 rounded-lg border border-[var(--border)] bg-[var(--background)]" value={q.skill} onChange={e => updateQuestion(section.id, tq.testQuestionId, x => ({ ...x, question: { ...x.question, skill: e.target.value } }))}>{SKILLS.map(sk => <option key={sk}>{sk}</option>)}</select></label>
                                <label className="text-[11px] font-bold space-y-1"><span>Marks</span><input type="number" className="w-full p-2 rounded-lg border border-[var(--border)] bg-[var(--background)]" value={tq.marks} onChange={e => updateQuestion(section.id, tq.testQuestionId, x => ({ ...x, marks: Number(e.target.value) }))} /></label>
                                <label className="text-[11px] font-bold space-y-1"><span>Tags</span><input className="w-full p-2 rounded-lg border border-[var(--border)] bg-[var(--background)]" value={q.tags.join(", ")} onChange={e => updateQuestion(section.id, tq.testQuestionId, x => ({ ...x, question: { ...x.question, tags: e.target.value.split(",").map(t => t.trim()).filter(Boolean) } }))} /></label>
                                <label className="text-[11px] font-bold space-y-1"><span>Status</span><select className="w-full p-2 rounded-lg border border-[var(--border)] bg-[var(--background)]" value={q.status} onChange={e => updateQuestion(section.id, tq.testQuestionId, x => ({ ...x, question: { ...x.question, status: e.target.value } }))}><option>DRAFT</option><option>PUBLISHED</option><option>ARCHIVED</option></select></label>
                              </div>

                              <div className="grid md:grid-cols-2 gap-3">
                                <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-3 space-y-2">
                                  <div className="flex items-center justify-between">
                                    <div className="text-[11px] font-bold flex items-center gap-1.5"><ImageIcon className="w-3.5 h-3.5" />{isBn ? "প্রশ্নের ছবি (Cloudinary)" : "Question Image (Cloudinary)"}</div>
                                    {q.imageUrl && <button className="text-[11px] text-rose-600 font-bold inline-flex items-center gap-1" onClick={() => updateQuestion(section.id, tq.testQuestionId, x => ({ ...x, question: { ...x.question, imageUrl: "" } }))}><X className="w-3 h-3" />Remove</button>}
                                  </div>
                                  {q.imageUrl ? <img src={q.imageUrl} alt="" className="max-h-36 w-full rounded-lg border border-[var(--border)] object-contain bg-white" /> : <div className="h-28 rounded-lg border border-dashed border-[var(--border)] flex items-center justify-center text-[11px] text-[var(--muted-foreground)]">{isBn ? "কোনো ছবি নেই" : "No image uploaded"}</div>}
                                  <label className={`inline-flex items-center justify-center gap-2 w-full px-3 py-2 rounded-lg text-xs font-bold cursor-pointer ${uploading === `${tq.testQuestionId}-image` ? "bg-slate-200 text-slate-500" : "bg-[var(--primary)] text-white"}`}>
                                    {uploading === `${tq.testQuestionId}-image` ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                                    {uploading === `${tq.testQuestionId}-image` ? (isBn ? "আপলোড হচ্ছে..." : "Uploading...") : (isBn ? "ছবি আপলোড করুন" : "Upload Image")}
                                    <input type="file" accept="image/*" className="hidden" disabled={uploading === `${tq.testQuestionId}-image`} onChange={async e => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; try { const url = await uploadMedia(f, "test-image", `${tq.testQuestionId}-image`); updateQuestion(section.id, tq.testQuestionId, x => ({ ...x, question: { ...x.question, imageUrl: url } })); } catch (err: any) { setNotice(err.message, true); } }} />
                                  </label>
                                  <details className="text-[11px] text-[var(--muted-foreground)]"><summary className="cursor-pointer">Advanced: image URL</summary><input className="mt-1 w-full p-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs" value={q.imageUrl || ""} placeholder="https://..." onChange={e => updateQuestion(section.id, tq.testQuestionId, x => ({ ...x, question: { ...x.question, imageUrl: e.target.value } }))} /></details>
                                </div>
                                <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-3 space-y-2">
                                  <div className="flex items-center justify-between">
                                    <div className="text-[11px] font-bold flex items-center gap-1.5"><Music2 className="w-3.5 h-3.5" />{isBn ? "অডিও (Cloudinary)" : "Audio (Cloudinary)"}</div>
                                    {q.audioUrl && <button className="text-[11px] text-rose-600 font-bold inline-flex items-center gap-1" onClick={() => updateQuestion(section.id, tq.testQuestionId, x => ({ ...x, question: { ...x.question, audioUrl: "" } }))}><X className="w-3 h-3" />Remove</button>}
                                  </div>
                                  {q.audioUrl ? <audio controls src={q.audioUrl} className="w-full h-10" /> : <div className="h-20 rounded-lg border border-dashed border-[var(--border)] flex items-center justify-center text-[11px] text-[var(--muted-foreground)]">{isBn ? "কোনো অডিও নেই" : "No audio uploaded"}</div>}
                                  <label className={`inline-flex items-center justify-center gap-2 w-full px-3 py-2 rounded-lg text-xs font-bold cursor-pointer ${uploading === `${tq.testQuestionId}-audio` ? "bg-slate-200 text-slate-500" : "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"}`}>
                                    {uploading === `${tq.testQuestionId}-audio` ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                                    {uploading === `${tq.testQuestionId}-audio` ? (isBn ? "আপলোড হচ্ছে..." : "Uploading...") : (isBn ? "অডিও আপলোড করুন" : "Upload Audio")}
                                    <input type="file" accept="audio/*" className="hidden" disabled={uploading === `${tq.testQuestionId}-audio`} onChange={async e => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; try { const url = await uploadMedia(f, "test-audio", `${tq.testQuestionId}-audio`); updateQuestion(section.id, tq.testQuestionId, x => ({ ...x, question: { ...x.question, audioUrl: url } })); } catch (err: any) { setNotice(err.message, true); } }} />
                                  </label>
                                  <details className="text-[11px] text-[var(--muted-foreground)]"><summary className="cursor-pointer">Advanced: audio URL</summary><input className="mt-1 w-full p-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs" value={q.audioUrl || ""} placeholder="https://..." onChange={e => updateQuestion(section.id, tq.testQuestionId, x => ({ ...x, question: { ...x.question, audioUrl: e.target.value } }))} /></details>
                                </div>
                              </div>

                              <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--background)] p-3">
                                <div className="flex items-center justify-between gap-2">
                                  <div>
                                    <div className="text-[11px] font-bold">{isBn ? "অপশন ও সঠিক উত্তর" : "Options & Correct Answer"}</div>
                                    <div className="text-[10px] text-[var(--muted-foreground)]">{isBn ? "যেটি সঠিক, সেটিতে ‘Correct’ নির্বাচন করুন। ফুরিগানা: 漢字[かんじ] যেমন 見[み]て" : "Pick the radio button beside the correct answer. Furigana: 漢字[かんじ], e.g. 見[み]て"}</div>
                                  </div>
                                  <button className="text-[11px] font-bold text-[var(--primary)]" onClick={() => updateQuestion(section.id, tq.testQuestionId, x => ({ ...x, question: { ...x.question, content: { options: [...x.question.content.options, newOption(String(x.question.content.options.length + 1))] } } }))}>+ {isBn ? "অপশন" : "Option"}</button>
                                </div>
                                {q.content.options.map((opt, oi) => {
                                  const selected = q.answerKey.correctOptionId === opt.id;
                                  return (
                                    <div key={`${tq.testQuestionId}-${oi}`} className={`rounded-lg border p-2 grid md:grid-cols-[72px_1fr_120px_40px] gap-2 items-center ${selected ? "border-emerald-400 bg-emerald-500/5" : "border-[var(--border)] bg-[var(--surface)]"}`}>
                                      <input className="p-2 rounded-md border border-[var(--border)] bg-[var(--background)] text-xs font-mono" value={opt.id} title="Option ID" onChange={e => updateQuestion(section.id, tq.testQuestionId, x => { const opts = [...x.question.content.options]; const oldId = opts[oi].id; opts[oi] = { ...opts[oi], id: e.target.value }; const correctId = x.question.answerKey.correctOptionId === oldId ? e.target.value : x.question.answerKey.correctOptionId; return { ...x, question: { ...x.question, content: { options: opts }, answerKey: { correctOptionId: correctId } } }; })} />
                                      <div className="space-y-1">
                                        <input className="w-full p-2 rounded-md border border-[var(--border)] bg-[var(--background)] text-xs" placeholder={isBn ? `অপশন ${oi + 1}` : `Option ${oi + 1}`} value={opt.text} onChange={e => updateQuestion(section.id, tq.testQuestionId, x => { const opts = [...x.question.content.options]; opts[oi] = { ...opts[oi], text: e.target.value }; return { ...x, question: { ...x.question, content: { options: opts } } }; })} />
                                        {opt.text.includes("[") && <div className="text-[10px] leading-tight text-[var(--muted-foreground)]"><RubyText html={opt.text} /></div>}
                                        <div className="grid sm:grid-cols-3 gap-1.5">
                                          <input className="w-full p-1.5 rounded-md border border-[var(--border)] bg-[var(--background)] text-[11px]" placeholder={isBn ? "বাংলা অর্থ (টেস্টের পর দেখাবে)" : "Bengali meaning (shown after test)"} value={opt.bn || ""} onChange={e => updateQuestion(section.id, tq.testQuestionId, x => { const opts = [...x.question.content.options]; opts[oi] = { ...opts[oi], bn: e.target.value || null }; return { ...x, question: { ...x.question, content: { options: opts } } }; })} />
                                          <input className="w-full p-1.5 rounded-md border border-[var(--border)] bg-[var(--background)] text-[11px] font-mono" placeholder="Romaji" value={opt.romaji || ""} onChange={e => updateQuestion(section.id, tq.testQuestionId, x => { const opts = [...x.question.content.options]; opts[oi] = { ...opts[oi], romaji: e.target.value || null }; return { ...x, question: { ...x.question, content: { options: opts } } }; })} />
                                          <input className="w-full p-1.5 rounded-md border border-[var(--border)] bg-[var(--background)] text-[11px]" placeholder="Option image URL" value={opt.imageUrl || ""} onChange={e => updateQuestion(section.id, tq.testQuestionId, x => { const opts = [...x.question.content.options]; opts[oi] = { ...opts[oi], imageUrl: e.target.value || null }; return { ...x, question: { ...x.question, content: { options: opts } } }; })} />
                                        </div>
                                      </div>
                                      <label className={`text-[11px] font-bold flex items-center gap-1 justify-center rounded-md border p-2 cursor-pointer ${selected ? "border-emerald-400 text-emerald-700" : "border-[var(--border)]"}`}><input type="radio" name={`correct-${tq.testQuestionId}`} checked={selected} onChange={() => updateQuestion(section.id, tq.testQuestionId, x => ({ ...x, question: { ...x.question, answerKey: { correctOptionId: opt.id } } }))} /> {isBn ? "সঠিক" : "Correct"}</label>
                                      <button className="p-2 rounded-md border border-rose-300 text-rose-600 hover:bg-rose-50" title="Remove option" onClick={() => updateQuestion(section.id, tq.testQuestionId, x => { const opts = x.question.content.options.filter((_, i) => i !== oi); const correctId = opts.some(o => o.id === x.question.answerKey.correctOptionId) ? x.question.answerKey.correctOptionId : (opts[0]?.id || ""); return { ...x, question: { ...x.question, content: { options: opts }, answerKey: { correctOptionId: correctId } } }; })}><Trash2 className="w-3.5 h-3.5" /></button>
                                    </div>
                                  );
                                })}
                              </div>

                              <div className="grid md:grid-cols-2 gap-2">
                                <label className="text-[11px] font-bold space-y-1"><span>Explanation BN</span><textarea rows={3} className="w-full p-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-xs" value={q.explanationBn || ""} onChange={e => updateQuestion(section.id, tq.testQuestionId, x => ({ ...x, question: { ...x.question, explanationBn: e.target.value } }))} /></label>
                                <label className="text-[11px] font-bold space-y-1"><span>Explanation EN</span><textarea rows={3} className="w-full p-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-xs" value={q.explanationEn || ""} onChange={e => updateQuestion(section.id, tq.testQuestionId, x => ({ ...x, question: { ...x.question, explanationEn: e.target.value } }))} /></label>
                              </div>

                              <div className="flex flex-wrap gap-2">
                                <button disabled={aiBusy !== null} className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-50" onClick={async () => { const json = await runAi("improve_prompt", { prompt: q.prompt, promptBn: q.promptBn }); if (json?.prompt) updateQuestion(section.id, tq.testQuestionId, x => ({ ...x, question: { ...x.question, prompt: json.prompt, promptBn: json.promptBn ?? x.question.promptBn } })); }}><Sparkles className="w-3 h-3" />AI Prompt</button>
                                <button disabled={aiBusy !== null} className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-50" onClick={async () => { const json = await runAi("generate_explanation_bn", { prompt: q.prompt, options: q.content.options, correctOptionId: q.answerKey.correctOptionId }); if (json?.explanationBn) updateQuestion(section.id, tq.testQuestionId, x => ({ ...x, question: { ...x.question, explanationBn: json.explanationBn } })); }}><Sparkles className="w-3 h-3" />AI BN Explain</button>
                                <button disabled={aiBusy !== null} className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-50" onClick={async () => { const json = await runAi("generate_tags", { prompt: q.prompt, skill: q.skill }); if (Array.isArray(json?.tags)) updateQuestion(section.id, tq.testQuestionId, x => ({ ...x, question: { ...x.question, tags: json.tags.map(String) } })); }}><Sparkles className="w-3 h-3" />AI Tags</button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {section.questions.length === 0 && <div className="p-4 rounded-xl border border-dashed border-[var(--border)] text-xs text-[var(--muted-foreground)] text-center">{isBn ? "এই সেকশনে এখনো কোনো প্রশ্ন নেই।" : "No questions in this section yet."}</div>}
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {test.sections.length === 0 && <div className="p-8 rounded-2xl border border-dashed border-[var(--border)] text-sm text-[var(--muted-foreground)] text-center">{isBn ? "কোনো সেকশন নেই। নতুন সেকশন যোগ করুন।" : "No sections yet. Add one to start building the test."}</div>}
      </div>
    </div>
  );
}
