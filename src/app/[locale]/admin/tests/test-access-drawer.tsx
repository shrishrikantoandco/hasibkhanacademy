"use client";

import * as React from "react";
import {
  X,
  Users,
  Search,
  ShieldCheck,
  ShieldOff,
  ShieldAlert,
  Loader2,
  UserPlus,
  RotateCcw,
  Trash2,
  Clock,
  Mail,
  HelpCircle,
  Copy,
  Check,
  KeyRound,
} from "lucide-react";
import { AdminGuidedTour, type TourStep } from "@/components/admin/admin-guided-tour";

const TOUR_STORAGE_KEY = "hka_tour_test_email_access_v2";

const ACCESS_TOUR_STEPS: TourStep[] = [
  {
    target: "access-tabs",
    titleBn: "অ্যাক্সেস ম্যানেজমেন্টে স্বাগতম!",
    titleEn: "Welcome to Test Access Management!",
    bodyBn:
      "এখান থেকে আপনি কোর্সে এনরোল্ড শিক্ষার্থী, সরাসরি অ্যাক্সেস, এবং ইমেইল ইনভাইট — সবকিছু এক জায়গা থেকে পরিচালনা করতে পারবেন।",
    bodyEn:
      "Manage enrolled students, direct grants, and email-only invites for this mock test all in one place.",
  },
  {
    target: "bulk-tab",
    titleBn: "ইমেইল বাল্ক ট্যাব",
    titleEn: "Bulk Email Tab",
    bodyBn:
      "আলাদা স্টুডেন্ট আইডি না বানিয়ে শুধু ইমেইল দিয়েই শিক্ষার্থীদের টেস্ট অ্যাক্সেস দিতে এই ট্যাবটি ব্যবহার করুন।",
    bodyEn:
      "Use this tab to grant test access by email alone — no need to create student accounts one by one.",
  },
  {
    target: "bulk-textarea",
    titleBn: "একসাথে একাধিক ইমেইল পেস্ট করুন",
    titleEn: "Paste Multiple Emails",
    bodyBn:
      "প্রতি লাইনে একটি ইমেইল অথবা কমা/স্পেস দিয়ে পেস্ট করুন। সিস্টেম সাথে সাথে সঠিক, ডুপ্লিকেট ও ভুল ইমেইল আলাদা করে দেখাবে।",
    bodyEn:
      "Paste emails one per line, or separated by commas/spaces. Valid, duplicate, and invalid emails are counted automatically.",
  },
  {
    target: "bulk-submit",
    titleBn: "এক ক্লিকে অ্যাক্সেস দিন",
    titleEn: "Grant Access in One Click",
    bodyBn:
      "বাটনে ক্লিক করলেই নতুন ইমেইলের জন্য অটোমেটিক স্টুডেন্ট অ্যাকাউন্ট তৈরি হবে এবং একটি ব্যাচ পাসওয়ার্ডসহ ইমেইল পাঠানো হবে। বিদ্যমান অ্যাকাউন্টে পাসওয়ার্ড না বদলেই টেস্ট অ্যাক্সেস ইমেইল যাবে।",
    bodyEn:
      "Click to auto-create student accounts for new emails and send them a shared batch temporary password. Existing accounts receive an access email without changing their password.",
  },
  {
    target: "access-list-content",
    titleBn: "হোল্ড, রিস্টোর বা রিমুভ করুন",
    titleEn: "Hold, Restore, or Remove Anytime",
    bodyBn:
      "এই তালিকায় সব ইমেইল ইনভাইট ও তাদের অ্যাটেম্পট সংখ্যা দেখা যাবে। যেকোনো সময় অ্যাক্সেস হোল্ড, রিস্টোর বা মুছে ফেলতে পারবেন।",
    bodyEn:
      "See every invited email, whether a student claimed it with an account, and their attempt count. Hold, restore, or remove access anytime.",
  },
];

export interface TestAccessTarget {
  id: string;
  titleBn: string;
  titleEn: string;
  isFree: boolean;
  course: { id: string; slug: string; titleBn: string; titleEn: string } | null;
}

interface StudentRow {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  createdAt: string;
  enrolled: boolean;
  grantStatus: "ACTIVE" | "HELD" | null;
  attemptCount: number;
  lastAttemptAt: string | null;
  batchName?: string | null;
  enrolledAt?: string;
  accessId?: string;
  note?: string | null;
  updatedAt?: string;
}

interface EmailInviteRow {
  id: string;
  email: string;
  name: string | null;
  status: "ACTIVE" | "HELD";
  note: string | null;
  claimedUserId: string | null;
  claimedAt: string | null;
  attemptCount: number;
  lastAttemptAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface AccessPayload {
  test: {
    id: string;
    titleBn: string;
    titleEn: string;
    isFree: boolean;
    course: { id: string; titleBn: string; titleEn: string } | null;
  };
  enrolled: StudentRow[];
  grants: StudentRow[];
  invites?: EmailInviteRow[];
  searchResults: StudentRow[];
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parseEmailPreview(raw: string): { valid: string[]; invalid: string[]; duplicates: number } {
  const parts = raw.split(/[\s,;]+/);
  const seen = new Set<string>();
  const valid: string[] = [];
  const invalid: string[] = [];
  let duplicates = 0;

  for (const part of parts) {
    const trimmed = part.trim().replace(/^["'<]+|["'>]+$/g, "");
    if (!trimmed) continue;
    const normalized = trimmed.toLowerCase();
    if (!EMAIL_RE.test(normalized)) {
      invalid.push(trimmed);
      continue;
    }
    if (seen.has(normalized)) {
      duplicates++;
      continue;
    }
    seen.add(normalized);
    valid.push(normalized);
  }

  return { valid, invalid, duplicates };
}

function initials(name: string): string {
  return name.trim().charAt(0).toUpperCase() || "?";
}

function formatDate(value: string | null | undefined, locale: string): string {
  if (!value) return "—";
  try {
    return new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  } catch {
    return new Date(value).toLocaleString();
  }
}

function StatusBadge({ status }: { status: "ACTIVE" | "HELD" | null }) {
  if (status === "ACTIVE") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
        <ShieldCheck className="w-3 h-3" /> Direct Access
      </span>
    );
  }
  if (status === "HELD") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-600 border border-amber-500/20">
        <ShieldAlert className="w-3 h-3" /> On Hold
      </span>
    );
  }
  return null;
}

export function TestAccessDrawer({
  locale,
  test,
  open,
  onClose,
}: {
  locale: string;
  test: TestAccessTarget | null;
  open: boolean;
  onClose: () => void;
}) {
  const isBn = locale === "bn";
  const [payload, setPayload] = React.useState<AccessPayload | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [tab, setTab] = React.useState<"access" | "add" | "bulk">("access");
  const [search, setSearch] = React.useState("");
  const [bulkEmails, setBulkEmails] = React.useState("");
  const [bulkNote, setBulkNote] = React.useState("");
  const [bulkSubmitting, setBulkSubmitting] = React.useState(false);
  const [bulkResult, setBulkResult] = React.useState<{
    total: number;
    accountsCreated: number;
    existingUsersGranted: number;
    emailsSent: number;
    emailsFailed: string[];
    batchTempPassword: string | null;
  } | null>(null);
  const [copiedPass, setCopiedPass] = React.useState(false);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [tourOpen, setTourOpen] = React.useState(false);

  // Auto-open the guided tour once for first-time admins
  React.useEffect(() => {
    if (!open) {
      setTourOpen(false);
      return;
    }
    try {
      if (!localStorage.getItem(TOUR_STORAGE_KEY)) {
        const timer = setTimeout(() => setTourOpen(true), 250);
        return () => clearTimeout(timer);
      }
    } catch {
      // ignore storage errors
    }
  }, [open]);

  const handleTourStepChange = React.useCallback((index: number) => {
    if (index === 2 || index === 3) {
      setTab("bulk");
    } else if (index === 4) {
      setTab("access");
    }
  }, []);

  const testId = test?.id || null;
  const requestRef = React.useRef(0);

  const load = React.useCallback(
    async (query: string) => {
      if (!testId) return;
      const requestId = ++requestRef.current;
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/admin/tests/${encodeURIComponent(testId)}/access${
            query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ""
          }`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.error || "Failed to load access list");
        if (requestId === requestRef.current) setPayload(data as AccessPayload);
      } catch (err: unknown) {
        if (requestId === requestRef.current) setError((err as Error).message);
      } finally {
        if (requestId === requestRef.current) setLoading(false);
      }
    },
    [testId]
  );

  React.useEffect(() => {
    if (!open) return;
    const timer = setTimeout(
      () => {
        void load(search);
      },
      search.trim() ? 350 : 0
    );
    return () => clearTimeout(timer);
  }, [search, open, load]);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !test) return null;

  const setAccess = async (userId: string, status: "ACTIVE" | "HELD") => {
    setBusy(userId);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/tests/${encodeURIComponent(test.id)}/access`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, status }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Update failed");
      setNotice(data.message || "Updated");
      await load(search);
    } catch (err: unknown) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const removeAccess = async (userId: string) => {
    if (!confirm(isBn ? "সরাসরি অ্যাক্সেসটি মুছে ফেলবেন?" : "Remove the direct access grant?")) return;
    setBusy(userId);
    setNotice(null);
    try {
      const res = await fetch(
        `/api/admin/tests/${encodeURIComponent(test.id)}/access?userId=${encodeURIComponent(userId)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Delete failed");
      setNotice(data.message || "Removed");
      await load(search);
    } catch (err: unknown) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const submitBulkEmails = async (e: React.FormEvent) => {
    e.preventDefault();
    const preview = parseEmailPreview(bulkEmails);
    if (preview.valid.length === 0) {
      setError(isBn ? "কমপক্ষে একটি সঠিক ইমেইল দিন।" : "Enter at least one valid email address.");
      return;
    }
    setBulkSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/tests/${encodeURIComponent(test.id)}/access/bulk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          emails: bulkEmails,
          status: "ACTIVE",
          note: bulkNote.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Bulk grant failed");
      setBulkResult({
        total: data.total ?? 0,
        accountsCreated: data.accountsCreated ?? 0,
        existingUsersGranted: data.existingUsersGranted ?? 0,
        emailsSent: data.emailsSent ?? 0,
        emailsFailed: Array.isArray(data.emailsFailed) ? data.emailsFailed : [],
        batchTempPassword: data.batchTempPassword || null,
      });
      setCopiedPass(false);
      setNotice(
        isBn
          ? `${data.total}টি ইমেইলে অ্যাক্সেস দেওয়া হয়েছে (নতুন অ্যাকাউন্ট: ${data.accountsCreated ?? 0}, বিদ্যমান: ${data.existingUsersGranted ?? 0}, ইমেইল পাঠানো: ${data.emailsSent ?? 0})।`
          : `Granted access to ${data.total} email(s) (new accounts: ${data.accountsCreated ?? 0}, existing: ${data.existingUsersGranted ?? 0}, emails sent: ${data.emailsSent ?? 0}).`
      );
      setBulkEmails("");
      setBulkNote("");
      await load(search);
    } catch (err: unknown) {
      setError((err as Error).message);
    } finally {
      setBulkSubmitting(false);
    }
  };

  const setInviteStatus = async (email: string, status: "ACTIVE" | "HELD") => {
    setBusy(`invite:${email}`);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/tests/${encodeURIComponent(test.id)}/access/bulk`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, status }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Update failed");
      setNotice(data.message || "Updated");
      await load(search);
    } catch (err: unknown) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const removeInvite = async (invite: EmailInviteRow) => {
    if (!confirm(isBn ? "এই ইমেইল ইনভাইটটি মুছে ফেলবেন?" : "Remove this email invite?")) return;
    setBusy(`invite:${invite.email}`);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/tests/${encodeURIComponent(test.id)}/access/bulk?inviteId=${encodeURIComponent(invite.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Delete failed");
      setNotice(data.message || "Removed");
      await load(search);
    } catch (err: unknown) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const rowsById = new Map<string, StudentRow>();
  for (const row of payload?.grants || []) rowsById.set(row.id, row);
  for (const row of payload?.enrolled || []) {
    const existing = rowsById.get(row.id);
    rowsById.set(row.id, existing ? { ...existing, enrolled: true, batchName: row.batchName, enrolledAt: row.enrolledAt } : row);
  }
  const accessRows = [...rowsById.values()].sort((a, b) => {
    const rank = (r: StudentRow) => (r.grantStatus === "HELD" ? 0 : r.grantStatus === "ACTIVE" ? 1 : 2);
    return rank(a) - rank(b) || a.name.localeCompare(b.name);
  });

  const existingUserEmails = new Set(
    accessRows.map((r) => r.email?.trim().toLowerCase()).filter(Boolean)
  );
  const inviteRows = (payload?.invites || []).filter(
    (inv) => !existingUserEmails.has(inv.email.trim().toLowerCase())
  );
  const bulkPreview = parseEmailPreview(bulkEmails);

  const heldCount =
    accessRows.filter((r) => r.grantStatus === "HELD").length +
    inviteRows.filter((i) => i.status === "HELD").length;
  const activeGrantCount =
    accessRows.filter((r) => r.grantStatus === "ACTIVE").length +
    inviteRows.filter((i) => i.status === "ACTIVE").length;

  const renderActions = (row: StudentRow) => {
    const isBusy = busy === row.id;
    return (
      <div className="flex items-center gap-1.5 shrink-0">
        {row.grantStatus === "ACTIVE" ? (
          <button
            onClick={() => setAccess(row.id, "HELD")}
            disabled={isBusy}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-300 text-[11px] font-bold text-amber-700 hover:bg-amber-50 disabled:opacity-50"
            title={isBn ? "অ্যাক্সেস হোল্ড করুন" : "Hold access"}
          >
            {isBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <ShieldAlert className="w-3 h-3" />}
            {isBn ? "হোল্ড" : "Hold"}
          </button>
        ) : row.grantStatus === "HELD" ? (
          <button
            onClick={() => setAccess(row.id, "ACTIVE")}
            disabled={isBusy}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-emerald-300 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
            title={isBn ? "অ্যাক্সেস ফিরিয়ে দিন" : "Restore access"}
          >
            {isBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <RotateCcw className="w-3 h-3" />}
            {isBn ? "রিস্টোর" : "Restore"}
          </button>
        ) : row.enrolled ? (
          <button
            onClick={() => setAccess(row.id, "HELD")}
            disabled={isBusy}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-300 text-[11px] font-bold text-amber-700 hover:bg-amber-50 disabled:opacity-50"
            title={isBn ? "এনরোলমেন্ট সত্ত্বেও এই টেস্ট হোল্ড করুন" : "Hold this test despite enrollment"}
          >
            {isBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <ShieldAlert className="w-3 h-3" />}
            {isBn ? "হোল্ড" : "Hold"}
          </button>
        ) : (
          <button
            onClick={() => setAccess(row.id, "ACTIVE")}
            disabled={isBusy}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--primary)]/40 text-[11px] font-bold text-[var(--primary)] hover:bg-[var(--primary-tint)] disabled:opacity-50"
            title={isBn ? "টেস্ট অ্যাক্সেস দিন" : "Grant access"}
          >
            {isBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <UserPlus className="w-3 h-3" />}
            {isBn ? "অ্যাক্সেস দিন" : "Grant"}
          </button>
        )}

        {row.grantStatus && (
          <button
            onClick={() => removeAccess(row.id)}
            disabled={isBusy}
            className="p-1.5 rounded-lg border border-[var(--border)] text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 disabled:opacity-50"
            title={isBn ? "সরাসরি অ্যাক্সেস মুছুন" : "Remove direct access"}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    );
  };

  const renderStudentCard = (row: StudentRow) => (
    <div
      key={row.id}
      className="p-3 rounded-xl border border-[var(--border)] bg-[var(--background)] space-y-2"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-full bg-[var(--primary-tint)] text-[var(--primary)] flex items-center justify-center text-xs font-black shrink-0">
            {initials(row.name)}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[var(--foreground)] truncate">{row.name}</p>
            <p className="text-[10px] text-[var(--muted-foreground)] truncate">
              {row.email || row.phone || (isBn ? "কোনো ইমেইল/ফোন নেই" : "No email/phone")}
            </p>
            {row.phone && row.email && (
              <p className="text-[10px] text-[var(--muted-foreground)] truncate">{row.phone}</p>
            )}
          </div>
        </div>
        {renderActions(row)}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {row.enrolled && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/10 text-blue-600 border border-blue-500/20">
            <Users className="w-3 h-3" /> {isBn ? "কোর্সে এনরোল্ড" : "Enrolled"}
            {row.batchName ? ` · ${row.batchName}` : ""}
          </span>
        )}
        <StatusBadge status={row.grantStatus} />
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--surface-muted)] text-[var(--muted-foreground)] border border-[var(--border)]">
          <Clock className="w-3 h-3" /> {row.attemptCount} {isBn ? "অ্যাটেম্পট" : "attempts"}
        </span>
        {row.lastAttemptAt && (
          <span className="text-[10px] text-[var(--muted-foreground)]">
            {isBn ? "শেষ" : "last"}: {formatDate(row.lastAttemptAt, locale)}
          </span>
        )}
      </div>
    </div>
  );

  const renderInviteCard = (inv: EmailInviteRow) => {
    const isBusy = busy === `invite:${inv.email}`;
    return (
      <div
        key={inv.id}
        className="p-3 rounded-xl border border-[var(--border)] bg-[var(--background)] space-y-2"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-full bg-indigo-500/10 text-indigo-600 flex items-center justify-center shrink-0">
              <Mail className="w-3.5 h-3.5" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[var(--foreground)] truncate">{inv.email}</p>
              {inv.note && (
                <p className="text-[10px] text-[var(--muted-foreground)] truncate">{inv.note}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {inv.status === "ACTIVE" ? (
              <button
                onClick={() => setInviteStatus(inv.email, "HELD")}
                disabled={isBusy}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-300 text-[11px] font-bold text-amber-700 hover:bg-amber-50 disabled:opacity-50"
              >
                {isBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <ShieldAlert className="w-3 h-3" />}
                {isBn ? "হোল্ড" : "Hold"}
              </button>
            ) : (
              <button
                onClick={() => setInviteStatus(inv.email, "ACTIVE")}
                disabled={isBusy}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-emerald-300 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
              >
                {isBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <RotateCcw className="w-3 h-3" />}
                {isBn ? "রিস্টোর" : "Restore"}
              </button>
            )}
            <button
              onClick={() => removeInvite(inv)}
              disabled={isBusy}
              className="p-1.5 rounded-lg border border-[var(--border)] text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 disabled:opacity-50"
              title={isBn ? "ইনভাইট মুছুন" : "Remove invite"}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/10 text-indigo-600 border border-indigo-500/20">
            <Mail className="w-3 h-3" /> {isBn ? "ইমেইল ইনভাইট" : "Email Invite"}
          </span>
          {inv.status === "HELD" && <StatusBadge status="HELD" />}
          {inv.claimedUserId && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
              {isBn ? "ক্লেইমড" : "Claimed"}
            </span>
          )}
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--surface-muted)] text-[var(--muted-foreground)] border border-[var(--border)]">
            <Clock className="w-3 h-3" /> {inv.attemptCount} {isBn ? "অ্যাটেম্পট" : "attempts"}
          </span>
          {inv.lastAttemptAt && (
            <span className="text-[10px] text-[var(--muted-foreground)]">
              {isBn ? "শেষ" : "last"}: {formatDate(inv.lastAttemptAt, locale)}
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs" onClick={onClose} role="presentation">
      <div
        className="absolute right-0 top-0 h-full w-full max-w-xl bg-[var(--surface)] border-l border-[var(--border)] shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="p-4 border-b border-[var(--border)] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-sm font-black text-[var(--foreground)] flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[var(--primary)]" />
              {isBn ? "টেস্ট অ্যাক্সেস ম্যানেজমেন্ট" : "Test Access Management"}
            </h2>
            <p className="text-[11px] text-[var(--muted-foreground)] truncate mt-0.5">
              {isBn ? test.titleBn : test.titleEn}
            </p>
            <p className="text-[10px] text-[var(--muted-foreground)] mt-0.5">
              {test.isFree
                ? isBn ? "ফ্রি টেস্ট (সবার জন্য খোলা)" : "Free test (open to all)"
                : test.course
                ? `${isBn ? test.course.titleBn : test.course.titleEn} · ${isBn ? "কোর্স এনরোলমেন্ট বা সরাসরি অ্যাক্সেস" : "Course enrollment or direct access"}`
                : isBn ? "কোনো কোর্স ছাড়া টেস্ট" : "Standalone test"}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setTourOpen(true)}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--surface-muted)] text-[11px] font-bold text-[var(--primary)]"
              title={isBn ? "টিউটোরিয়াল দেখুন" : "Show guided tour"}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>{isBn ? "গাইড" : "Tour"}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-[var(--surface-muted)] text-[var(--muted-foreground)]"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-4 pt-3 grid grid-cols-3 gap-2 text-center">
          <div className="p-2 rounded-xl border border-[var(--border)] bg-[var(--background)]">
            <p className="text-[10px] text-[var(--muted-foreground)] font-semibold">{isBn ? "এনরোল্ড" : "Enrolled"}</p>
            <p className="text-sm font-black text-blue-600">{payload?.enrolled.length ?? "…"}</p>
          </div>
          <div className="p-2 rounded-xl border border-[var(--border)] bg-[var(--background)]">
            <p className="text-[10px] text-[var(--muted-foreground)] font-semibold">{isBn ? "সরাসরি অ্যাক্সেস" : "Direct access"}</p>
            <p className="text-sm font-black text-emerald-600">{activeGrantCount}</p>
          </div>
          <div className="p-2 rounded-xl border border-[var(--border)] bg-[var(--background)]">
            <p className="text-[10px] text-[var(--muted-foreground)] font-semibold">{isBn ? "হোল্ডে" : "On hold"}</p>
            <p className="text-sm font-black text-amber-600">{heldCount}</p>
          </div>
        </div>

        <div data-tour="access-tabs" className="px-4 pt-3 flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setTab("access")}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
              tab === "access"
                ? "bg-[var(--primary)] text-white"
                : "border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
            }`}
          >
            {isBn ? "অ্যাক্সেস তালিকা" : "Access list"} ({accessRows.length + inviteRows.length})
          </button>
          <button
            data-tour="bulk-tab"
            onClick={() => setTab("bulk")}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors inline-flex items-center gap-1 ${
              tab === "bulk"
                ? "bg-[var(--primary)] text-white"
                : "border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
            }`}
          >
            <Mail className="w-3 h-3" />
            {isBn ? "ইমেইল বাল্ক" : "Bulk Email"}
          </button>
          <button
            onClick={() => setTab("add")}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
              tab === "add"
                ? "bg-[var(--primary)] text-white"
                : "border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
            }`}
          >
            {isBn ? "নতুন শিক্ষার্থী" : "Add students"}
          </button>
        </div>

        <div data-tour="access-list-content" className="flex-1 overflow-y-auto p-4 space-y-3">
          {tab === "add" && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--muted-foreground)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isBn ? "নাম, ইমেইল বা ফোন দিয়ে শিক্ষার্থী খুঁজুন..." : "Search students by name, email or phone..."}
                className="w-full text-xs pl-8 pr-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)]"
              />
            </div>
          )}

          {notice && (
            <div className="p-2.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 text-[11px] font-bold dark:bg-emerald-950/20 dark:border-emerald-900">
              {notice}
            </div>
          )}
          {test.isFree && (
            <div className="p-2.5 rounded-xl border border-blue-200 bg-blue-50 text-blue-700 text-[11px] font-bold dark:bg-blue-950/20 dark:border-blue-900">
              {isBn
                ? "এটি একটি ফ্রি টেস্ট — সবাই অ্যাক্সেস পায়, তাই হোল্ড এখানে কার্যকর নয়।"
                : "This is a free test — everyone already has access, so holds have no effect."}
            </div>
          )}
          {error && (
            <div className="p-2.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-[11px] font-bold dark:bg-rose-950/20 dark:border-rose-900">
              {error}
            </div>
          )}

          {loading && !payload ? (
            <div className="p-8 text-center text-[var(--muted-foreground)]">
              <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2" />
              <p className="text-xs">{isBn ? "লোড হচ্ছে..." : "Loading..."}</p>
            </div>
          ) : tab === "bulk" ? (
            <form onSubmit={submitBulkEmails} className="space-y-3">
              <div className="p-3 rounded-xl border border-indigo-200 bg-indigo-50/70 dark:bg-indigo-950/20 dark:border-indigo-900 text-[11px] text-indigo-800 dark:text-indigo-200 space-y-1">
                <p className="font-bold">
                  {isBn
                    ? "একসাথে একাধিক ইমেইল দিয়ে এই টেস্টের অ্যাক্সেস দিন"
                    : "Grant access to multiple emails at once"}
                </p>
                <p className="opacity-90">
                  {isBn
                    ? "নতুন ইমেইলের জন্য অটোমেটিক স্টুডেন্ট অ্যাকাউন্ট ও একটি ব্যাচ পাসওয়ার্ড তৈরি করে ইমেইল পাঠানো হবে। বিদ্যমান অ্যাকাউন্টে পাসওয়ার্ড পরিবর্তন না করেই অ্যাক্সেস ইমেইল যাবে।"
                    : "New emails automatically get a student account with a shared batch temporary password emailed to them. Existing accounts get an access email without changing their password."}
                </p>
              </div>

              {bulkResult && (
                <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/80 dark:bg-emerald-950/20 dark:border-emerald-900 space-y-2 text-[11px]">
                  <div className="font-bold text-emerald-800 dark:text-emerald-200">
                    {isBn
                      ? `সফল! মোট ${bulkResult.total}টি ইমেইল প্রক্রিয়া করা হয়েছে`
                      : `Done! Processed ${bulkResult.total} email(s)`}
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                    <span className="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20">
                      {bulkResult.accountsCreated} {isBn ? "নতুন অ্যাকাউন্ট" : "new accounts"}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-500/10 text-slate-700 dark:text-slate-300 border border-slate-500/20">
                      {bulkResult.existingUsersGranted} {isBn ? "বিদ্যমান অ্যাকাউন্ট" : "existing accounts"}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                      {bulkResult.emailsSent} {isBn ? "ইমেইল পাঠানো" : "emails sent"}
                    </span>
                  </div>

                  {bulkResult.batchTempPassword && (
                    <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[10px] text-[var(--muted-foreground)] font-semibold flex items-center gap-1">
                          <KeyRound className="w-3 h-3 text-emerald-600" />
                          <span>{isBn ? "এই ব্যাচের অস্থায়ী পাসওয়ার্ড (সংরক্ষণ করুন)" : "Batch Temp Password (save for later)"}</span>
                        </div>
                        <code className="text-sm font-black tracking-wider text-rose-700 dark:text-rose-400">
                          {bulkResult.batchTempPassword}
                        </code>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(bulkResult.batchTempPassword || "");
                          setCopiedPass(true);
                          setTimeout(() => setCopiedPass(false), 2000);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border)] text-[10px] font-bold hover:bg-[var(--surface-muted)] shrink-0"
                      >
                        {copiedPass ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedPass ? (isBn ? "কপি হয়েছে" : "Copied") : (isBn ? "কপি" : "Copy")}</span>
                      </button>
                    </div>
                  )}

                  {bulkResult.emailsFailed.length > 0 && (
                    <div className="text-[10px] text-rose-700 dark:text-rose-300 font-semibold">
                      {isBn
                        ? `ইমেইল পাঠানো যায়নি (${bulkResult.emailsFailed.length}): ${bulkResult.emailsFailed.join(", ")}`
                        : `Failed to email (${bulkResult.emailsFailed.length}): ${bulkResult.emailsFailed.join(", ")}`}
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-[var(--foreground)] mb-1">
                  {isBn ? "ইমেইল তালিকা" : "Email addresses"}
                </label>
                <textarea
                  data-tour="bulk-textarea"
                  rows={8}
                  value={bulkEmails}
                  onChange={(e) => setBulkEmails(e.target.value)}
                  placeholder={"student1@gmail.com\nstudent2@gmail.com\nstudent3@yahoo.com"}
                  className="w-full text-xs p-3 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] font-mono focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
                />
              </div>

              {bulkEmails.trim() && (
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                    {bulkPreview.valid.length} {isBn ? "সঠিক" : "valid"}
                  </span>
                  {bulkPreview.duplicates > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 border border-amber-500/20">
                      {bulkPreview.duplicates} {isBn ? "ডুপ্লিকেট" : "duplicate"}
                    </span>
                  )}
                  {bulkPreview.invalid.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-600 border border-rose-500/20">
                      {bulkPreview.invalid.length} {isBn ? "ভুল" : "invalid"}
                    </span>
                  )}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-[var(--foreground)] mb-1">
                  {isBn ? "নোট (ঐচ্ছিক)" : "Note (optional)"}
                </label>
                <input
                  value={bulkNote}
                  onChange={(e) => setBulkNote(e.target.value)}
                  placeholder={isBn ? "যেমন: ফ্রি মক টেস্ট ব্যাচ" : "e.g. Mock test batch Dec 2026"}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)]"
                />
              </div>

              <button
                data-tour="bulk-submit"
                type="submit"
                disabled={bulkSubmitting || bulkPreview.valid.length === 0}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--primary)] text-white text-xs font-bold hover:opacity-90 disabled:opacity-50"
              >
                {bulkSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
                {isBn
                  ? `সবাইকে অ্যাক্সেস দিন (${bulkPreview.valid.length})`
                  : `Grant Access to All (${bulkPreview.valid.length})`}
              </button>
            </form>
          ) : tab === "access" ? (
            accessRows.length || inviteRows.length ? (
              <>
                {accessRows.map(renderStudentCard)}
                {inviteRows.map(renderInviteCard)}
              </>
            ) : (
              <div className="p-8 text-center border border-dashed border-[var(--border)] rounded-xl">
                <ShieldOff className="w-6 h-6 mx-auto text-[var(--muted-foreground)] mb-2" />
                <p className="text-xs font-bold text-[var(--foreground)]">
                  {isBn ? "এখনো কোনো শিক্ষার্থী নেই" : "No students yet"}
                </p>
                <p className="text-[11px] text-[var(--muted-foreground)]">
                  {isBn ? "নতুন শিক্ষার্থী ট্যাব থেকে অ্যাক্সেস দিন।" : "Grant access from the Add students tab."}
                </p>
              </div>
            )
          ) : !search.trim() ? (
            <div className="p-8 text-center border border-dashed border-[var(--border)] rounded-xl">
              <Search className="w-6 h-6 mx-auto text-[var(--muted-foreground)] mb-2" />
              <p className="text-xs font-bold text-[var(--foreground)]">
                {isBn ? "শিক্ষার্থী খুঁজুন" : "Search for a student"}
              </p>
              <p className="text-[11px] text-[var(--muted-foreground)]">
                {isBn ? "নাম, ইমেইল বা ফোন নম্বর লিখুন।" : "Type a name, email or phone number."}
              </p>
            </div>
          ) : loading ? (
            <div className="p-6 text-center text-[var(--muted-foreground)]">
              <Loader2 className="w-4 h-4 animate-spin mx-auto" />
            </div>
          ) : payload?.searchResults.length ? (
            payload.searchResults.map(renderStudentCard)
          ) : (
            <div className="p-8 text-center border border-dashed border-[var(--border)] rounded-xl">
              <Users className="w-6 h-6 mx-auto text-[var(--muted-foreground)] mb-2" />
              <p className="text-xs font-bold text-[var(--foreground)]">
                {isBn ? "কোনো শিক্ষার্থী পাওয়া যায়নি" : "No student found"}
              </p>
              <p className="text-[11px] text-[var(--muted-foreground)]">
                {isBn ? "অন্য নাম, ইমেইল বা ফোন দিয়ে চেষ্টা করুন।" : "Try another name, email or phone."}
              </p>
            </div>
          )}
        </div>

        <div className="p-3 border-t border-[var(--border)] text-[10px] text-[var(--muted-foreground)] flex items-center justify-between gap-2">
          <span>
            {isBn
              ? "হোল্ড করলে কোর্স এনরোলমেন্ট থাকলেও টেস্ট বন্ধ থাকবে।"
              : "Held access blocks the test even for enrolled students."}
          </span>
          <button
            onClick={() => void load(search)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--border)] font-bold hover:bg-[var(--surface-muted)]"
          >
            <RotateCcw className="w-3 h-3" /> {isBn ? "রিফ্রেশ" : "Refresh"}
          </button>
        </div>
      </div>

      <AdminGuidedTour
        open={tourOpen}
        locale={locale}
        steps={ACCESS_TOUR_STEPS}
        storageKey={TOUR_STORAGE_KEY}
        onStepChange={handleTourStepChange}
        onClose={() => setTourOpen(false)}
      />
    </div>
  );
}
