import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { Link } from "@/i18n/routing";
import {
  ArrowLeft,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle,
  Clock,
  GraduationCap,
  PencilLine,
  Target,
  Users,
  XCircle,
  AlertTriangle,
} from "lucide-react";
import { stripHtmlTags } from "@/lib/strip-html";

function fmtScore(value: number | null | undefined): string {
  return value == null ? "—" : String(Math.round(value * 10) / 10);
}

function fmtDuration(sec: number | null | undefined): string {
  const s = Number(sec || 0);
  if (!s) return "—";
  const m = Math.floor(s / 60);
  const r = Math.round(s % 60);
  return `${m}m ${r}s`;
}

function fmtDate(value: Date | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  const p = (x: number) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export default async function AdminTestAnalyticsPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  const session = await auth();
  const userRole = (session?.user as unknown as { role?: string })?.role;
  if (!session?.user || userRole !== "ADMIN") {
    redirect(`/${locale}/login`);
  }
  const isBn = locale === "bn";

  const test = await prisma.test.findUnique({
    where: { id },
    include: {
      course: { select: { id: true, slug: true, titleBn: true, titleEn: true } },
      sections: {
        orderBy: { order: "asc" },
        include: { _count: { select: { questions: true } } },
      },
      accessGrants: { select: { status: true } },
      attempts: {
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { id: true, name: true, email: true, phone: true } },
        },
      },
    },
  });

  if (!test) redirect(`/${locale}/admin/tests`);

  const enrolledCount = test.courseId
    ? await prisma.enrollment.count({ where: { courseId: test.courseId, status: "VERIFIED" } })
    : 0;

  const attempts = test.attempts;
  const submitted = attempts.filter((a) => a.status === "SUBMITTED");
  const inProgress = attempts.filter((a) => a.status === "IN_PROGRESS");
  const passed = submitted.filter((a) => a.passed);
  const scored = submitted.filter((a) => a.scaledScore != null);
  const avgScaled = scored.length
    ? scored.reduce((acc, a) => acc + Number(a.scaledScore), 0) / scored.length
    : null;
  const bestScaled = scored.length ? Math.max(...scored.map((a) => Number(a.scaledScore))) : null;
  const avgTime = submitted.length
    ? submitted.reduce((acc, a) => acc + Number(a.timeSpentSec || 0), 0) / submitted.length
    : null;

  const candidateKey = (a: (typeof attempts)[number]) =>
    a.userId || a.candidateEmail || a.candidatePhone || a.candidateName || a.id;
  const uniqueCandidates = new Set(attempts.map(candidateKey)).size;
  const leadAttempts = attempts.filter((a) => !a.userId).length;

  const bandCounts = {
    a22: submitted.filter((a) => Number(a.scaledScore || 0) >= 200).length,
    a21: submitted.filter((a) => Number(a.scaledScore || 0) >= 175 && Number(a.scaledScore || 0) < 200).length,
    a1: submitted.filter((a) => Number(a.scaledScore || 0) >= 145 && Number(a.scaledScore || 0) < 175).length,
    fail: submitted.filter((a) => Number(a.scaledScore || 0) < 145).length,
  };

  // Aggregate per-section performance from stored attempt sectionStats.
  const sectionAgg = new Map<string, { title: string; earned: number; total: number; attempts: number }>();
  for (const attempt of submitted) {
    const stats = (attempt.sectionStats as Record<string, { title?: string; earned?: number; total?: number }> | null) || {};
    for (const [sectionId, s] of Object.entries(stats)) {
      const entry = sectionAgg.get(sectionId) || {
        title: s.title || sectionId,
        earned: 0,
        total: 0,
        attempts: 0,
      };
      entry.earned += Number(s.earned || 0);
      entry.total += Number(s.total || 0);
      entry.attempts += 1;
      sectionAgg.set(sectionId, entry);
    }
  }
  const sectionRows = [...sectionAgg.entries()].map(([sectionId, s]) => ({
    sectionId,
    ...s,
    percentage: s.total > 0 ? Math.round((s.earned / s.total) * 100) : 0,
  }));

  // Hardest questions across submitted attempts.
  const itemGroups = await prisma.attemptItem.groupBy({
    by: ["questionId", "isCorrect"],
    where: { attempt: { testId: test.id, status: "SUBMITTED" } },
    _count: { _all: true },
  });
  const itemAgg = new Map<string, { right: number; wrong: number }>();
  for (const g of itemGroups) {
    const entry = itemAgg.get(g.questionId) || { right: 0, wrong: 0 };
    if (g.isCorrect) entry.right += g._count._all;
    else entry.wrong += g._count._all;
    itemAgg.set(g.questionId, entry);
  }
  const hardestIds = [...itemAgg.entries()]
    .filter(([, v]) => v.right + v.wrong >= 3)
    .sort((a, b) => b[1].wrong / (b[1].wrong + b[1].right) - a[1].wrong / (a[1].wrong + a[1].right))
    .slice(0, 8);
  const hardestQuestions = hardestIds.length
    ? await prisma.question.findMany({
        where: { id: { in: hardestIds.map(([qid]) => qid) } },
        select: { id: true, prompt: true, skill: true },
      })
    : [];
  const hardestMap = new Map(hardestQuestions.map((q) => [q.id, q]));

  const heldCount = test.accessGrants.filter((g) => g.status === "HELD").length;
  const activeGrantCount = test.accessGrants.filter((g) => g.status === "ACTIVE").length;

  const summary = [
    {
      label: isBn ? "মোট অ্যাটেম্পট" : "Total attempts",
      value: String(attempts.length),
      sub: `${submitted.length} ${isBn ? "জমা" : "submitted"} · ${inProgress.length} ${isBn ? "চলমান" : "in progress"}`,
      icon: <Target className="w-4 h-4" />,
      tone: "text-blue-600 bg-blue-500/10 border-blue-500/20",
    },
    {
      label: isBn ? "ইউনিক পরীক্ষার্থী" : "Unique candidates",
      value: String(uniqueCandidates),
      sub: `${leadAttempts} ${isBn ? "লিড/গেস্ট অ্যাটেম্পট" : "lead/guest attempts"}`,
      icon: <Users className="w-4 h-4" />,
      tone: "text-indigo-600 bg-indigo-500/10 border-indigo-500/20",
    },
    {
      label: isBn ? "পাস রেট" : "Pass rate",
      value: submitted.length ? `${Math.round((passed.length / submitted.length) * 100)}%` : "—",
      sub: `${passed.length}/${submitted.length} ${isBn ? "পাস" : "passed"}`,
      icon: <Award className="w-4 h-4" />,
      tone: "text-emerald-600 bg-emerald-500/10 border-emerald-500/20",
    },
    {
      label: isBn ? "গড় স্কোর" : "Avg. scaled score",
      value: fmtScore(avgScaled),
      sub: `${isBn ? "সর্বোচ্চ" : "best"}: ${fmtScore(bestScaled)} / ${test.scaleTo}`,
      icon: <BarChart3 className="w-4 h-4" />,
      tone: "text-fuchsia-600 bg-fuchsia-500/10 border-fuchsia-500/20",
    },
    {
      label: isBn ? "গড় সময়" : "Avg. time",
      value: fmtDuration(avgTime),
      sub: `${test.durationMin} ${isBn ? "মিনিটের পরীক্ষা" : "min exam"}`,
      icon: <Clock className="w-4 h-4" />,
      tone: "text-amber-600 bg-amber-500/10 border-amber-500/20",
    },
    {
      label: isBn ? "এনরোল্ড / অ্যাক্সেস" : "Enrolled / access",
      value: `${enrolledCount} / ${activeGrantCount}`,
      sub: `${heldCount} ${isBn ? "হোল্ডে" : "on hold"}`,
      icon: <GraduationCap className="w-4 h-4" />,
      tone: "text-cyan-600 bg-cyan-500/10 border-cyan-500/20",
    },
  ];

  const bands = [
    { key: "a22", label: "A2.2 (200+)", count: bandCounts.a22, color: "bg-emerald-500" },
    { key: "a21", label: "A2.1 (175–199)", count: bandCounts.a21, color: "bg-lime-500" },
    { key: "a1", label: "A1 (145–174)", count: bandCounts.a1, color: "bg-amber-500" },
    { key: "fail", label: "Fail (<145)", count: bandCounts.fail, color: "bg-rose-500" },
  ];
  const bandMax = Math.max(1, ...bands.map((b) => b.count));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Link
            href="/admin/tests"
            className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> {isBn ? "সব মক টেস্ট" : "All mock tests"}
          </Link>
          <h1 className="text-xl sm:text-2xl font-black text-[var(--foreground)] mt-1 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[var(--primary)]" />
            {isBn ? test.titleBn : test.titleEn}
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1 flex flex-wrap items-center gap-2">
            <span className="font-mono">{test.id}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <BookOpen className="w-3 h-3" />
              {test.course ? (isBn ? test.course.titleBn : test.course.titleEn) : isBn ? "কোনো কোর্স নেই" : "No course"}
            </span>
            <span>·</span>
            <span className="uppercase font-bold">{test.status}</span>
            {test.isFree && (
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 text-[10px] font-bold">
                {isBn ? "ফ্রি" : "FREE"}
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href={`/admin/tests/${test.id}`}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-bold text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
          >
            <PencilLine className="w-3.5 h-3.5" /> {isBn ? "টেস্ট এডিট" : "Edit test"}
          </Link>
          <a
            href={`/test?test=${test.id}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--primary)] text-white text-xs font-bold hover:opacity-95"
          >
            <Target className="w-3.5 h-3.5" /> {isBn ? "পরীক্ষা প্রিভিউ" : "Open exam"}
          </a>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {summary.map((s) => (
          <div key={s.label} className="p-3.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-1.5">
            <span className={`inline-flex items-center justify-center w-7 h-7 rounded-lg border ${s.tone}`}>{s.icon}</span>
            <p className="text-[10px] font-semibold text-[var(--muted-foreground)]">{s.label}</p>
            <p className="text-lg font-black text-[var(--foreground)] leading-none">{s.value}</p>
            <p className="text-[10px] text-[var(--muted-foreground)]">{s.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Score bands */}
        <div className="p-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-3">
          <h2 className="text-sm font-black text-[var(--foreground)] flex items-center gap-1.5">
            <BarChart3 className="w-4 h-4 text-[var(--primary)]" /> {isBn ? "স্কোর ব্যান্ড" : "Score bands"}
          </h2>
          {submitted.length ? (
            bands.map((b) => (
              <div key={b.key} className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="text-[var(--foreground)]">{b.label}</span>
                  <span className="text-[var(--muted-foreground)]">{b.count}</span>
                </div>
                <div className="h-2 rounded-full bg-[var(--surface-muted)] overflow-hidden">
                  <div className={`h-full ${b.color}`} style={{ width: `${(b.count / bandMax) * 100}%` }} />
                </div>
              </div>
            ))
          ) : (
            <p className="text-xs text-[var(--muted-foreground)]">{isBn ? "এখনো কোনো সাবমিটেড অ্যাটেম্পট নেই।" : "No submitted attempts yet."}</p>
          )}
        </div>

        {/* Section performance */}
        <div className="p-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-3">
          <h2 className="text-sm font-black text-[var(--foreground)] flex items-center gap-1.5">
            <CheckCircle className="w-4 h-4 text-[var(--primary)]" /> {isBn ? "সেকশন পারফরম্যান্স" : "Section performance"}
          </h2>
          {sectionRows.length ? (
            sectionRows.map((s) => (
              <div key={s.sectionId} className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-semibold gap-2">
                  <span className="text-[var(--foreground)] truncate">{s.title}</span>
                  <span className="text-[var(--muted-foreground)] shrink-0">
                    {Math.round(s.earned * 100) / 100}/{Math.round(s.total * 100) / 100} · {s.percentage}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[var(--surface-muted)] overflow-hidden">
                  <div className="h-full bg-[var(--primary)]" style={{ width: `${s.percentage}%` }} />
                </div>
              </div>
            ))
          ) : (
            <p className="text-xs text-[var(--muted-foreground)]">{isBn ? "সেকশন ডেটা নেই।" : "No section data yet."}</p>
          )}
          <div className="pt-2 border-t border-[var(--border)] grid grid-cols-4 gap-2 text-center">
            {test.sections.map((s) => (
              <div key={s.id}>
                <p className="text-[10px] text-[var(--muted-foreground)] truncate">{s.title.split(" ")[0]}</p>
                <p className="text-xs font-black text-[var(--foreground)]">{s._count.questions}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Hardest questions */}
      <div className="p-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-3">
        <h2 className="text-sm font-black text-[var(--foreground)] flex items-center gap-1.5">
          <AlertTriangle className="w-4 h-4 text-amber-500" /> {isBn ? "সবচেয়ে কঠিন প্রশ্ন" : "Hardest questions"}
          <span className="text-[10px] font-semibold text-[var(--muted-foreground)]">
            ({isBn ? "কমপক্ষে ৩টি উত্তর" : "min. 3 responses"})
          </span>
        </h2>
        {hardestIds.length ? (
          <div className="space-y-2">
            {hardestIds.map(([qid, v], i) => {
              const q = hardestMap.get(qid);
              const total = v.right + v.wrong;
              const wrongPct = Math.round((v.wrong / total) * 100);
              return (
                <div key={qid} className="flex items-center gap-3 p-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)]">
                  <span className="w-6 h-6 rounded-lg bg-amber-500/10 text-amber-600 border border-amber-500/20 flex items-center justify-center text-[11px] font-black shrink-0">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold text-[var(--foreground)] truncate">
                      {stripHtmlTags(q?.prompt || qid).slice(0, 110)}
                    </p>
                    <p className="text-[10px] text-[var(--muted-foreground)]">
                      {q?.skill} · {total} {isBn ? "উত্তর" : "responses"}
                    </p>
                  </div>
                  <div className="w-24 shrink-0">
                    <div className="h-1.5 rounded-full bg-[var(--surface-muted)] overflow-hidden">
                      <div className="h-full bg-rose-500" style={{ width: `${wrongPct}%` }} />
                    </div>
                    <p className="text-[10px] text-rose-500 font-bold text-right mt-0.5">{wrongPct}% {isBn ? "ভুল" : "wrong"}</p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-[var(--muted-foreground)]">
            {isBn ? "পর্যাপ্ত উত্তর জমা হলে এখানে কঠিন প্রশ্নগুলো দেখাবে।" : "Hardest questions appear once enough answers are submitted."}
          </p>
        )}
      </div>

      {/* Attempts table */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
        <div className="p-4 border-b border-[var(--border)] flex items-center justify-between gap-2">
          <h2 className="text-sm font-black text-[var(--foreground)] flex items-center gap-1.5">
            <Users className="w-4 h-4 text-[var(--primary)]" /> {isBn ? "সকল অ্যাটেম্পট" : "All attempts"}
          </h2>
          <span className="text-[10px] font-bold text-[var(--muted-foreground)]">
            {attempts.length} {isBn ? "রেকর্ড" : "records"}
          </span>
        </div>
        {attempts.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px]">
              <thead className="bg-[var(--surface-muted)] text-[var(--muted-foreground)] uppercase text-[9px] tracking-wide">
                <tr>
                  <th className="px-3 py-2.5 font-bold">#</th>
                  <th className="px-3 py-2.5 font-bold">{isBn ? "পরীক্ষার্থী" : "Candidate"}</th>
                  <th className="px-3 py-2.5 font-bold">{isBn ? "ধরন" : "Type"}</th>
                  <th className="px-3 py-2.5 font-bold">{isBn ? "স্ট্যাটাস" : "Status"}</th>
                  <th className="px-3 py-2.5 font-bold text-right">{isBn ? "স্কোর" : "Score"}</th>
                  <th className="px-3 py-2.5 font-bold">{isBn ? "ব্যান্ড" : "Band"}</th>
                  <th className="px-3 py-2.5 font-bold">{isBn ? "সময়" : "Time"}</th>
                  <th className="px-3 py-2.5 font-bold">{isBn ? "শুরু" : "Started"}</th>
                  <th className="px-3 py-2.5 font-bold">{isBn ? "জমা" : "Submitted"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {attempts.map((a, idx) => {
                  const name = a.user?.name || a.candidateName || "Guest candidate";
                  const contact = a.user?.email || a.candidateEmail || a.user?.phone || a.candidatePhone || "—";
                  return (
                    <tr key={a.id} className="hover:bg-[var(--surface-muted)]/50">
                      <td className="px-3 py-2.5 text-[var(--muted-foreground)] font-mono">{attempts.length - idx}</td>
                      <td className="px-3 py-2.5">
                        <p className="font-bold text-[var(--foreground)]">{name}</p>
                        <p className="text-[10px] text-[var(--muted-foreground)]">{contact}</p>
                      </td>
                      <td className="px-3 py-2.5">
                        {a.userId ? (
                          <span className="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 border border-blue-500/20 text-[9px] font-bold">
                            {isBn ? "রেজিস্টার্ড" : "Registered"}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 border border-amber-500/20 text-[9px] font-bold">
                            {isBn ? "লিড/গেস্ট" : "Lead/Guest"}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${
                            a.status === "SUBMITTED"
                              ? a.passed
                                ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                                : "bg-rose-500/10 text-rose-600 border-rose-500/20"
                              : a.status === "IN_PROGRESS"
                              ? "bg-amber-500/10 text-amber-600 border-amber-500/20"
                              : "bg-slate-500/10 text-slate-600 border-slate-500/20"
                          }`}
                        >
                          {a.status === "SUBMITTED" ? (a.passed ? (isBn ? "পাস" : "PASS") : isBn ? "ফেল" : "FAIL") : a.status}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold text-[var(--foreground)]">
                        {a.scaledScore != null ? `${Number(a.scaledScore)}/${test.scaleTo}` : "—"}
                      </td>
                      <td className="px-3 py-2.5 text-[var(--muted-foreground)]">{a.cefrBand || "—"}</td>
                      <td className="px-3 py-2.5 text-[var(--muted-foreground)]">{fmtDuration(a.timeSpentSec)}</td>
                      <td className="px-3 py-2.5 text-[var(--muted-foreground)]">{fmtDate(a.startedAt)}</td>
                      <td className="px-3 py-2.5 text-[var(--muted-foreground)]">{fmtDate(a.submittedAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-10 text-center space-y-2">
            <XCircle className="w-7 h-7 mx-auto text-[var(--muted-foreground)]" />
            <p className="text-sm font-bold text-[var(--foreground)]">{isBn ? "এখনো কোনো অ্যাটেম্পট নেই" : "No attempts yet"}</p>
            <p className="text-xs text-[var(--muted-foreground)]">
              {isBn ? "শিক্ষার্থীরা পরীক্ষা শুরু করলে এখানে সব অ্যানালিটিক্স দেখাবে।" : "Analytics will appear once students start the test."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
