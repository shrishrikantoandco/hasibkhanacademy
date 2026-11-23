"use client";

import * as React from "react";
import { Save, Check, FileEdit } from "lucide-react";

interface SiteContentClientProps {
  locale: string;
  initialHero: { valueBn: any; valueEn: any };
  initialTeacher: { valueBn: any; valueEn: any };
  initialFaq: { valueBn: any; valueEn: any };
}

export function SiteContentClient({
  locale,
  initialHero,
  initialTeacher,
  initialFaq,
}: SiteContentClientProps) {
  const isBn = locale === "bn";

  const [heroBn, setHeroBn] = React.useState(initialHero.valueBn.headline || "");
  const [heroSubBn, setHeroSubBn] = React.useState(initialHero.valueBn.subline || "");
  const [heroEn, setHeroEn] = React.useState(initialHero.valueEn.headline || "");
  const [heroSubEn, setHeroSubEn] = React.useState(initialHero.valueEn.subline || "");

  const [teacherNameBn, setTeacherNameBn] = React.useState(initialTeacher.valueBn.name || "");
  const [teacherBioBn, setTeacherBioBn] = React.useState(initialTeacher.valueBn.bio || "");
  const [teacherNameEn, setTeacherNameEn] = React.useState(initialTeacher.valueEn.name || "");
  const [teacherBioEn, setTeacherBioEn] = React.useState(initialTeacher.valueEn.bio || "");

  const [savingKey, setSavingKey] = React.useState<string | null>(null);
  const [successKey, setSuccessKey] = React.useState<string | null>(null);

  const saveContent = async (key: string, valueBn: any, valueEn: any) => {
    setSavingKey(key);
    setSuccessKey(null);

    try {
      const res = await fetch("/api/admin/site-content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, valueBn, valueEn }),
      });

      if (!res.ok) throw new Error("Save failed");
      setSuccessKey(key);
      setTimeout(() => setSuccessKey(null), 2500);
    } catch (err: unknown) {
      const error = err as Error;
      alert(`Save error: ${error.message}`);
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-[var(--foreground)]">
          {isBn ? "সাইট কনটেন্ট CMS (Bilingual)" : "Site Content CMS (Bilingual)"}
        </h1>
        <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
          {isBn
            ? "ওয়েবসাইটের সমস্ত হেডলাইন, পরিচিতি ও তথ্য কোড পরিবর্তন ছাড়াই এখান থেকে এডিট করুন।"
            : "Edit homepage copy, teacher bio, and FAQs in Bengali and English without redeploying."}
        </p>
      </div>

      {/* Hero section editor */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-sm">
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
          <h2 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
            <FileEdit className="w-4 h-4 text-[var(--primary)]" />
            <span>{isBn ? "হিরো সেকশন (Hero Banner)" : "Hero Banner Copy"}</span>
          </h2>

          <div className="flex items-center gap-2">
            {successKey === "hero" && (
              <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                <Check className="w-4 h-4" />
                <span>সেভ হয়েছে!</span>
              </span>
            )}
            <button
              onClick={() =>
                saveContent(
                  "hero",
                  { headline: heroBn, subline: heroSubBn },
                  { headline: heroEn, subline: heroSubEn }
                )
              }
              disabled={savingKey === "hero"}
              className="px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-xs font-bold shadow hover:opacity-95 disabled:opacity-50"
            >
              {savingKey === "hero" ? "সেভ হচ্ছে..." : "হিরো সেভ করুন"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-3 p-4 rounded-xl border border-[var(--border)] bg-[var(--background)]">
            <span className="font-bold text-[var(--primary)] block">বাংলা ভার্সন (Required)</span>
            <div>
              <label className="block font-bold text-[var(--foreground)] mb-1">হেডলাইন (Headline)</label>
              <textarea
                rows={2}
                value={heroBn}
                onChange={(e) => setHeroBn(e.target.value)}
                className="w-full p-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] font-medium"
              />
            </div>
            <div>
              <label className="block font-bold text-[var(--foreground)] mb-1">সাব-হেডলাইন (Subline)</label>
              <textarea
                rows={3}
                value={heroSubBn}
                onChange={(e) => setHeroSubBn(e.target.value)}
                className="w-full p-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
              />
            </div>
          </div>

          <div className="space-y-3 p-4 rounded-xl border border-[var(--border)] bg-[var(--background)]">
            <span className="font-bold text-[var(--secondary)] block">English Version</span>
            <div>
              <label className="block font-bold text-[var(--foreground)] mb-1">Headline</label>
              <textarea
                rows={2}
                value={heroEn}
                onChange={(e) => setHeroEn(e.target.value)}
                className="w-full p-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] font-medium"
              />
            </div>
            <div>
              <label className="block font-bold text-[var(--foreground)] mb-1">Subline</label>
              <textarea
                rows={3}
                value={heroSubEn}
                onChange={(e) => setHeroSubEn(e.target.value)}
                className="w-full p-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Teacher bio editor */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-sm">
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
          <h2 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
            <FileEdit className="w-4 h-4 text-[var(--primary)]" />
            <span>{isBn ? "শিক্ষক পরিচিতি (Teacher Bio)" : "Teacher Bio Copy"}</span>
          </h2>

          <div className="flex items-center gap-2">
            {successKey === "teacher" && (
              <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                <Check className="w-4 h-4" />
                <span>সেভ হয়েছে!</span>
              </span>
            )}
            <button
              onClick={() =>
                saveContent(
                  "teacher",
                  { name: teacherNameBn, bio: teacherBioBn },
                  { name: teacherNameEn, bio: teacherBioEn }
                )
              }
              disabled={savingKey === "teacher"}
              className="px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-xs font-bold shadow hover:opacity-95 disabled:opacity-50"
            >
              {savingKey === "teacher" ? "সেভ হচ্ছে..." : "শিক্ষক তথ্য সেভ করুন"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-3 p-4 rounded-xl border border-[var(--border)] bg-[var(--background)]">
            <span className="font-bold text-[var(--primary)] block">বাংলা ভার্সন</span>
            <div>
              <label className="block font-bold text-[var(--foreground)] mb-1">নাম</label>
              <input
                type="text"
                value={teacherNameBn}
                onChange={(e) => setTeacherNameBn(e.target.value)}
                className="w-full p-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
              />
            </div>
            <div>
              <label className="block font-bold text-[var(--foreground)] mb-1">বায়ো (Bio)</label>
              <textarea
                rows={4}
                value={teacherBioBn}
                onChange={(e) => setTeacherBioBn(e.target.value)}
                className="w-full p-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
              />
            </div>
          </div>

          <div className="space-y-3 p-4 rounded-xl border border-[var(--border)] bg-[var(--background)]">
            <span className="font-bold text-[var(--secondary)] block">English Version</span>
            <div>
              <label className="block font-bold text-[var(--foreground)] mb-1">Name</label>
              <input
                type="text"
                value={teacherNameEn}
                onChange={(e) => setTeacherNameEn(e.target.value)}
                className="w-full p-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
              />
            </div>
            <div>
              <label className="block font-bold text-[var(--foreground)] mb-1">Bio</label>
              <textarea
                rows={4}
                value={teacherBioEn}
                onChange={(e) => setTeacherBioEn(e.target.value)}
                className="w-full p-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
