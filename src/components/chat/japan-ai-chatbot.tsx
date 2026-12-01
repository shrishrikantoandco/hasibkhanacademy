"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import {
  X,
  Send,
  User,
  Languages,
  BookOpen,
  GraduationCap,
  Phone,
  SquarePen,
  History,
  Trash2,
  MessageSquare,
  Cloud,
  HardDrive,
} from "lucide-react";

type Msg = { role: "user" | "assistant"; content: string };

type ChatSessionSummary = {
  id: string;
  title: string;
  updatedAt: string;
  messageCount?: number;
};

type GuestChatSession = ChatSessionSummary & {
  messages: Msg[];
};

const GUEST_STORAGE_KEY = "hka_ai_chat_sessions_v1";
const MAX_GUEST_SESSIONS = 20;
const MAX_STORED_MESSAGES = 50;

function readGuestSessions(): GuestChatSession[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (s): s is GuestChatSession =>
        Boolean(s && typeof s.id === "string" && typeof s.title === "string" && Array.isArray(s.messages)),
    );
  } catch {
    return [];
  }
}

function writeGuestSessions(sessions: GuestChatSession[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      GUEST_STORAGE_KEY,
      JSON.stringify(sessions.slice(0, MAX_GUEST_SESSIONS)),
    );
  } catch {
    // Ignore storage quota / private mode errors
  }
}

function formatSessionTime(iso: string, isBn: boolean) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const diffMin = Math.floor((Date.now() - date.getTime()) / 60_000);
  if (diffMin < 1) return isBn ? "এইমাত্র" : "Just now";
  if (diffMin < 60) return isBn ? `${diffMin} মি. আগে` : `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return isBn ? `${diffHr} ঘ. আগে` : `${diffHr}h ago`;
  return date.toLocaleDateString(isBn ? "bn-BD" : "en-US", {
    month: "short",
    day: "numeric",
  });
}

function renderSimple(text: string) {
  const escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const withLinks = escaped.replace(
    /(https?:\/\/[^\s]+|\/[a-zA-Z0-9\-\/]+)/g,
    (m) =>
      `<a href="${m}" class="text-[var(--primary)] underline underline-offset-2 font-medium" target="${m.startsWith("http") ? "_blank" : "_self"}" rel="noopener noreferrer">${m}</a>`,
  );
  const withBold = withLinks.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  return withBold.split("\n").map((l) => `<div>${l || "&nbsp;"}</div>`).join("");
}

/**
 * Expressive, animated robot mascot icon with no background container.
 */
const RobotIcon = ({
  className = "w-11 h-11",
  thinking = false,
}: {
  className?: string;
  thinking?: boolean;
}) => (
  <svg
    className={className}
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    {/* Antenna */}
    <line
      x1="24"
      y1="11"
      x2="24"
      y2="5.5"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
    <circle
      cx="24"
      cy="4.5"
      r="2.6"
      className={thinking ? "fill-[var(--primary)] animate-ping" : "fill-[var(--primary)]"}
    />
    <circle cx="24" cy="4.5" r="2.2" className="fill-[var(--primary)]" />

    {/* Side ear nodes */}
    <rect
      x="5"
      y="20"
      width="4"
      height="10"
      rx="2"
      className="fill-[var(--primary)]"
    />
    <rect
      x="39"
      y="20"
      width="4"
      height="10"
      rx="2"
      className="fill-[var(--primary)]"
    />

    {/* Robot head */}
    <rect
      x="9"
      y="11"
      width="30"
      height="26"
      rx="9"
      className="fill-[var(--surface)] stroke-current"
      strokeWidth="2.6"
    />

    {/* Inner visor */}
    <rect
      x="13"
      y="16"
      width="22"
      height="13"
      rx="5.5"
      className="fill-[var(--foreground)]"
    />

    {/* Blinking expressive eyes */}
    <g className="animate-robot-blink">
      <circle
        cx="19"
        cy="22.5"
        r={thinking ? "2.4" : "2.2"}
        className="fill-[var(--primary-hover)]"
      />
      <circle cx="19.7" cy="21.8" r="0.7" fill="#FFFFFF" />

      <circle
        cx="29"
        cy="22.5"
        r={thinking ? "2.4" : "2.2"}
        className="fill-[var(--primary-hover)]"
      />
      <circle cx="29.7" cy="21.8" r="0.7" fill="#FFFFFF" />
    </g>

    {/* Friendly mouth */}
    <path
      d={thinking ? "M20 32.5 Q24 31 28 32.5" : "M19.5 32 Q24 34.8 28.5 32"}
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      fill="none"
    />

    {/* Subtle neck / base */}
    <path
      d="M18 37.5H30L31.5 41.5C31.8 42.3 31.2 43 30.4 43H17.6C16.8 43 16.2 42.3 16.5 41.5L18 37.5Z"
      className="fill-[var(--primary)]"
    />
  </svg>
);

export function JapanAiChatbot({ locale = "bn" }: { locale?: string }) {
  const { status: authStatus } = useSession();
  const isAuthenticated = authStatus === "authenticated";
  const isBn = locale === "bn";
  const initialMessage = React.useMemo<Msg>(
    () => ({
      role: "assistant",
      content: isBn
        ? "こんにちは! আমি Hikari Sensei। কোর্স, ভর্তি, JFT/JLPT, জাপানি ভাষা বা অনুবাদ—যেকোনো প্রশ্ন করুন।"
        : "こんにちは! I'm Hikari Sensei. Ask me about courses, enrollment, JFT/JLPT, Japanese language, or translations.",
    }),
    [isBn],
  );

  const [open, setOpen] = React.useState(false);
  const [showHistory, setShowHistory] = React.useState(false);
  const [input, setInput] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [historyLoading, setHistoryLoading] = React.useState(false);
  const [sessions, setSessions] = React.useState<ChatSessionSummary[]>([]);
  const [activeSessionId, setActiveSessionId] = React.useState<string | null>(null);
  const [messages, setMessages] = React.useState<Msg[]>([initialMessage]);

  const listRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const loadAccountSessions = React.useCallback(async (restoreLatest = false, showSpinner = true) => {
    if (showSpinner) setHistoryLoading(true);
    try {
      const res = await fetch("/api/ai/sessions");
      if (!res.ok) return;
      const data = await res.json();
      const list: ChatSessionSummary[] = Array.isArray(data?.sessions)
        ? data.sessions.map((s: { id: string; title: string; updatedAt: string; _count?: { messages?: number } }) => ({
            id: s.id,
            title: s.title,
            updatedAt: s.updatedAt,
            messageCount: s._count?.messages ?? 0,
          }))
        : [];
      setSessions(list);

      if (restoreLatest && list.length > 0) {
        const latest = list[0];
        const detailRes = await fetch(`/api/ai/sessions/${latest.id}`);
        if (detailRes.ok) {
          const detail = await detailRes.json();
          const loadedMsgs: Msg[] = Array.isArray(detail?.session?.messages)
            ? detail.session.messages.map((m: { role: string; content: string }) => ({
                role: m.role === "user" ? "user" : "assistant",
                content: m.content,
              }))
            : [];
          if (loadedMsgs.length > 0) {
            setActiveSessionId(latest.id);
            setMessages(loadedMsgs);
          }
        }
      }
    } catch {
      // Ignore transient history fetch errors
    } finally {
      if (showSpinner) setHistoryLoading(false);
    }
  }, []);

  // Load saved sessions depending on auth state
  React.useEffect(() => {
    if (authStatus === "loading") return;

    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      if (isAuthenticated) {
        void loadAccountSessions(true, false);
      } else {
        const guestSessions = readGuestSessions();
        setSessions(
          guestSessions.map((s) => ({
            id: s.id,
            title: s.title,
            updatedAt: s.updatedAt,
            messageCount: s.messages.length,
          })),
        );
        if (guestSessions.length > 0 && guestSessions[0].messages.length > 0) {
          setActiveSessionId(guestSessions[0].id);
          setMessages(guestSessions[0].messages);
        } else {
          setActiveSessionId(null);
          setMessages([initialMessage]);
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, [authStatus, isAuthenticated, initialMessage, loadAccountSessions]);

  React.useEffect(() => {
    if (!showHistory) {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
    }
  }, [messages, open, loading, showHistory]);

  // Close on Escape and lock body scroll on mobile when sheet is open
  React.useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);

    const isMobile = window.innerWidth < 640;
    const prevOverflow = document.body.style.overflow;
    if (isMobile) {
      document.body.style.overflow = "hidden";
    }

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (isMobile) {
        document.body.style.overflow = prevOverflow;
      }
    };
  }, [open]);

  const quickPrompts = isBn
    ? [
        { label: "কোর্স তথ্য", icon: BookOpen, text: "আপনাদের কোর্সগুলো সম্পর্কে বলুন, ফি ও সময়সূচি সহ।" },
        { label: "JFT/Mock Test", icon: GraduationCap, text: "ফ্রি মক টেস্ট এবং JFT প্রস্তুতি সম্পর্কে বলুন।" },
        { label: "অনুবাদ", icon: Languages, text: "Translate to Japanese: I want to study in Japan." },
        { label: "যোগাযোগ", icon: Phone, text: "ভর্তি বা যোগাযোগ করতে কী করতে হবে?" },
      ]
    : [
        { label: "Courses", icon: BookOpen, text: "Tell me about your courses, fees, and schedules." },
        { label: "JFT/Mock Test", icon: GraduationCap, text: "How can I prepare for JFT and take a free mock test?" },
        { label: "Translate", icon: Languages, text: "Translate to Japanese: I want to learn Japanese for work." },
        { label: "Enroll", icon: Phone, text: "How can I enroll or contact Hasib Khan Academy?" },
      ];

  const persistGuestExchange = React.useCallback(
    (sessionId: string | null, nextMessages: Msg[], userContent: string) => {
      const existing = readGuestSessions();
      const nowIso = new Date().toISOString();
      const trimmedMessages = nextMessages.slice(-MAX_STORED_MESSAGES);
      const id = sessionId || `guest_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const idx = existing.findIndex((s) => s.id === id);
      const title =
        idx >= 0 && existing[idx].title
          ? existing[idx].title
          : userContent.replace(/\s+/g, " ").trim().slice(0, 60) || "New Chat";

      const updatedSession: GuestChatSession = {
        id,
        title,
        updatedAt: nowIso,
        messages: trimmedMessages,
        messageCount: trimmedMessages.length,
      };

      const nextList = [updatedSession, ...existing.filter((s) => s.id !== id)].slice(0, MAX_GUEST_SESSIONS);
      writeGuestSessions(nextList);
      setSessions(
        nextList.map((s) => ({
          id: s.id,
          title: s.title,
          updatedAt: s.updatedAt,
          messageCount: s.messages.length,
        })),
      );
      return id;
    },
    [],
  );

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || loading) return;
    setShowHistory(false);
    const next: Msg[] = [...messages, { role: "user" as const, content }];
    const apiMessages = next.slice(-12);
    setMessages(next);
    setInput("");
    setLoading(true);

    let currentSessionId = activeSessionId;
    if (!isAuthenticated) {
      currentSessionId = persistGuestExchange(currentSessionId, next, content);
      setActiveSessionId(currentSessionId);
    }

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locale,
          ...(isAuthenticated && currentSessionId ? { sessionId: currentSessionId } : {}),
          messages: apiMessages,
        }),
      });
      const data = await res.json();
      const reply =
        data?.reply ||
        data?.error ||
        (isBn ? "দুঃখিত, এখন উত্তর দিতে পারছি না।" : "Sorry, I couldn't respond right now.");
      const withReply: Msg[] = [...next, { role: "assistant" as const, content: String(reply) }];
      setMessages(withReply);

      if (isAuthenticated) {
        if (data?.sessionId) {
          setActiveSessionId(data.sessionId);
        }
        loadAccountSessions(false);
      } else {
        const savedId = persistGuestExchange(currentSessionId, withReply, content);
        setActiveSessionId(savedId);
      }
    } catch {
      const withErr: Msg[] = [
        ...next,
        {
          role: "assistant" as const,
          content: isBn ? "নেটওয়ার্ক সমস্যা। আবার চেষ্টা করুন।" : "Network issue. Please try again.",
        },
      ];
      setMessages(withErr);
      if (!isAuthenticated) {
        persistGuestExchange(currentSessionId, withErr, content);
      }
    } finally {
      setLoading(false);
    }
  };

  const resetChat = () => {
    if (loading) return;
    setActiveSessionId(null);
    setMessages([initialMessage]);
    setInput("");
    setShowHistory(false);
  };

  const selectSession = async (id: string) => {
    if (loading) return;
    if (!isAuthenticated) {
      const found = readGuestSessions().find((s) => s.id === id);
      if (found) {
        setActiveSessionId(found.id);
        setMessages(found.messages.length > 0 ? found.messages : [initialMessage]);
        setShowHistory(false);
      }
      return;
    }

    setHistoryLoading(true);
    try {
      const res = await fetch(`/api/ai/sessions/${id}`);
      if (!res.ok) return;
      const data = await res.json();
      const loaded: Msg[] = Array.isArray(data?.session?.messages)
        ? data.session.messages.map((m: { role: string; content: string }) => ({
            role: m.role === "user" ? "user" : "assistant",
            content: m.content,
          }))
        : [];
      setActiveSessionId(id);
      setMessages(loaded.length > 0 ? loaded : [initialMessage]);
      setShowHistory(false);
    } finally {
      setHistoryLoading(false);
    }
  };

  const deleteSession = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (loading) return;

    if (!isAuthenticated) {
      const nextList = readGuestSessions().filter((s) => s.id !== id);
      writeGuestSessions(nextList);
      setSessions(
        nextList.map((s) => ({
          id: s.id,
          title: s.title,
          updatedAt: s.updatedAt,
          messageCount: s.messages.length,
        })),
      );
      if (activeSessionId === id) {
        setActiveSessionId(null);
        setMessages([initialMessage]);
      }
      return;
    }

    const res = await fetch(`/api/ai/sessions/${id}`, { method: "DELETE" });
    if (res.ok) {
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (activeSessionId === id) {
        setActiveSessionId(null);
        setMessages([initialMessage]);
      }
    }
  };

  return (
    <>
      {/* Floating Trigger: Icon-only (no background) */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? (isBn ? "AI চ্যাট বন্ধ করুন" : "Close AI chat") : isBn ? "AI চ্যাট খুলুন" : "Open AI chat"}
        aria-expanded={open}
        className={[
          "fixed right-3.5 bottom-[72px] sm:right-6 sm:bottom-6 z-[60]",
          "bg-transparent border-0 shadow-none p-1 cursor-pointer",
          "items-center justify-center min-w-[48px] min-h-[48px]",
          "text-[var(--foreground)] transition-transform duration-200",
          "hover:scale-110 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] rounded-full",
          open ? "hidden sm:flex" : "flex",
        ].join(" ")}
      >
        {!open ? (
          <span className="relative inline-flex items-center justify-center animate-robot-float">
            <RobotIcon className="w-12 h-12 sm:w-13 sm:h-13 drop-shadow-[0_6px_14px_rgba(0,0,0,0.22)] dark:drop-shadow-[0_6px_16px_rgba(229,56,79,0.35)]" />
            <span
              className="absolute top-1 right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-[var(--background)] animate-pulse"
              aria-hidden="true"
            />
          </span>
        ) : (
          <X className="w-7 h-7 text-[var(--foreground)] drop-shadow-[0_4px_10px_rgba(0,0,0,0.2)] transition-transform duration-200 hover:rotate-90" />
        )}
      </button>

      {/* Mobile backdrop */}
      {open && (
        <div
          className="sm:hidden fixed inset-0 z-[65] bg-black/45 backdrop-blur-[2px]"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Chat Sheet (Mobile bottom-sheet, Desktop floating card) */}
      {open && (
        <div
          role="dialog"
          aria-label="Hikari Sensei AI Chat"
          className={[
            "fixed inset-x-0 bottom-0 z-[70] h-[88dvh] max-h-[88dvh] rounded-t-[1.75rem]",
            "sm:inset-x-auto sm:right-6 sm:bottom-24 sm:w-[400px] sm:h-[580px] sm:max-h-[80vh] sm:rounded-[1.75rem]",
            "border border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-xl shadow-2xl",
            "flex flex-col overflow-hidden animate-chat-in",
          ].join(" ")}
        >
          {/* Mobile drag-handle visual */}
          <div className="sm:hidden flex justify-center pt-2.5 pb-1 bg-[var(--primary-tint)]/60">
            <span className="w-10 h-1 rounded-full bg-[var(--border)]" />
          </div>

          {/* Header */}
          <div className="px-4 py-3 bg-[var(--primary-tint)]/60 text-[var(--foreground)] flex items-center justify-between border-b border-[var(--border)]">
            <div className="flex items-center gap-2.5">
              <RobotIcon className="w-9 h-9 shrink-0" thinking={loading} />
              <div>
                <div className="text-sm font-bold tracking-tight leading-tight flex items-center gap-1.5">
                  <span>Hikari Sensei</span>
                </div>
                <div className="text-[11px] text-[var(--muted-foreground)] leading-tight flex items-center gap-1.5 mt-0.5">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      loading ? "bg-[var(--primary)] animate-ping" : "bg-emerald-500 animate-pulse"
                    }`}
                  />
                  <span>
                    {loading
                      ? isBn
                        ? "উত্তর লিখছে..."
                        : "Thinking..."
                      : isBn
                        ? "একাডেমি অ্যাসিস্ট্যান্ট • অনলাইন"
                        : "Japanese Academy Assistant • Online"}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowHistory((v) => !v)}
                title={isBn ? "আগের চ্যাট" : "Chat history"}
                aria-label={isBn ? "আগের চ্যাট" : "Chat history"}
                aria-pressed={showHistory}
                className={`min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center transition-all active:scale-95 ${
                  showHistory
                    ? "bg-[var(--primary)] text-white"
                    : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface)]/70"
                }`}
              >
                <History className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={resetChat}
                disabled={loading}
                title={isBn ? "নতুন চ্যাট" : "New chat"}
                aria-label={isBn ? "নতুন চ্যাট" : "New chat"}
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface)]/70 active:scale-95 transition-all disabled:opacity-40"
              >
                <SquarePen className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={isBn ? "চ্যাট বন্ধ করুন" : "Close chat"}
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface)]/70 active:scale-95 transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {showHistory ? (
            <div className="flex-1 overflow-y-auto px-3.5 py-3.5 bg-[var(--background)] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--muted-foreground)]">
                  {isAuthenticated ? (
                    <>
                      <Cloud className="w-3.5 h-3.5 text-emerald-500" />
                      <span>{isBn ? "অ্যাকাউন্টে সেভ আছে" : "Synced to your account"}</span>
                    </>
                  ) : (
                    <>
                      <HardDrive className="w-3.5 h-3.5 text-[var(--primary)]" />
                      <span>{isBn ? "এই ডিভাইসে সেভ আছে" : "Saved on this device"}</span>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  onClick={resetChat}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--primary)] text-white text-xs font-medium hover:bg-[var(--primary-hover)] active:scale-95 transition-all"
                >
                  <SquarePen className="w-3.5 h-3.5" />
                  {isBn ? "নতুন চ্যাট" : "New chat"}
                </button>
              </div>

              {historyLoading ? (
                <div className="py-10 text-center text-xs text-[var(--muted-foreground)]">
                  {isBn ? "লোড হচ্ছে..." : "Loading history..."}
                </div>
              ) : sessions.length === 0 ? (
                <div className="py-10 text-center space-y-1.5">
                  <MessageSquare className="w-7 h-7 mx-auto text-[var(--muted-foreground)]/50" />
                  <p className="text-xs text-[var(--muted-foreground)]">
                    {isBn ? "এখনও কোনো চ্যাট সেভ নেই।" : "No saved chats yet."}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {sessions.map((s) => {
                    const isActive = s.id === activeSessionId;
                    return (
                      <div
                        key={s.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => selectSession(s.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            selectSession(s.id);
                          }
                        }}
                        className={`group flex items-center justify-between gap-2 px-3 py-2.5 rounded-2xl border cursor-pointer transition-all ${
                          isActive
                            ? "border-[var(--primary)] bg-[var(--primary-tint)]/50"
                            : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--primary)]/40"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-[var(--foreground)] truncate">
                            {s.title}
                          </div>
                          <div className="text-[11px] text-[var(--muted-foreground)] mt-0.5">
                            {formatSessionTime(s.updatedAt, isBn)}
                            {typeof s.messageCount === "number" && s.messageCount > 0
                              ? ` • ${s.messageCount} ${isBn ? "মেসেজ" : "msgs"}`
                              : ""}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => deleteSession(e, s.id)}
                          aria-label={isBn ? "চ্যাট মুছুন" : "Delete chat"}
                          className="min-w-[34px] min-h-[34px] rounded-xl flex items-center justify-center text-[var(--muted-foreground)] hover:text-red-500 hover:bg-red-500/10 transition-colors shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Quick chips */}
          <div className="px-3 py-2.5 border-b border-[var(--border)]/60 bg-[var(--surface-muted)]/40 flex gap-2 overflow-x-auto no-scrollbar touch-pan-x">
            {quickPrompts.map((p) => (
              <button
                key={p.label}
                type="button"
                disabled={loading}
                onClick={() => send(p.text)}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--muted-foreground)] text-xs font-medium shadow-xs hover:border-[var(--primary)]/40 hover:bg-[var(--primary-tint)] hover:text-[var(--primary)] active:scale-95 transition-all disabled:opacity-50"
              >
                <p.icon className="w-3.5 h-3.5" />
                {p.label}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div
            ref={listRef}
            className="flex-1 overflow-y-auto px-3.5 py-4 space-y-3.5 bg-[var(--background)] overscroll-contain"
          >
            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex gap-2 items-end animate-msg-in ${
                  m.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {m.role === "assistant" && (
                  <RobotIcon className="w-7 h-7 shrink-0 mb-0.5" />
                )}
                <div
                  className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-[14px] sm:text-sm leading-relaxed shadow-xs ${
                    m.role === "user"
                      ? "bg-[var(--primary)] text-white rounded-br-sm"
                      : "bg-[var(--surface)] border border-[var(--border)] text-[var(--foreground)] rounded-bl-sm"
                  }`}
                >
                  {m.role === "assistant" ? (
                    <div dangerouslySetInnerHTML={{ __html: renderSimple(m.content) }} />
                  ) : (
                    <div className="whitespace-pre-wrap">{m.content}</div>
                  )}
                </div>
                {m.role === "user" && (
                  <div className="w-7 h-7 rounded-full bg-[var(--primary-tint)] text-[var(--primary)] flex items-center justify-center shrink-0 mb-0.5">
                    <User className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex gap-2 items-end justify-start animate-msg-in">
                <RobotIcon className="w-7 h-7 shrink-0 mb-0.5" thinking />
                <div className="px-4 py-3 rounded-2xl rounded-bl-sm bg-[var(--surface)] border border-[var(--border)] shadow-xs flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--primary)] animate-typing-dot" />
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[var(--primary)] animate-typing-dot"
                    style={{ animationDelay: "0.18s" }}
                  />
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[var(--primary)] animate-typing-dot"
                    style={{ animationDelay: "0.36s" }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-[var(--border)] bg-[var(--surface)]">
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send(input);
                  }
                }}
                enterKeyHint="send"
                placeholder={isBn ? "আপনার প্রশ্ন লিখুন..." : "Ask anything..."}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--foreground)] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40 focus:border-[var(--primary)] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                maxLength={1000}
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => send(input)}
                disabled={loading || !input.trim()}
                aria-label={isBn ? "পাঠান" : "Send message"}
                className="min-w-[44px] min-h-[44px] rounded-full bg-[var(--primary)] text-white flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--primary-hover)] active:scale-95 transition-all shadow-sm shrink-0"
              >
                <Send className="w-4 h-4 translate-x-[-0.5px]" />
              </button>
            </div>
            <p className="mt-1.5 text-center text-[10px] text-[var(--muted-foreground)] leading-tight">
              {isBn
                ? "AI ভুল করতে পারে। ভর্তি/পেমেন্ট তথ্য যাচাই করুন।"
                : "AI can make mistakes. Verify important enrollment/payment info."}
            </p>
          </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
