"use client";

import * as React from "react";
import { X, Send, User, Loader2, Languages, BookOpen, GraduationCap, Phone } from "lucide-react";

type Msg = { role: "user" | "assistant"; content: string };

function renderSimple(text: string) {
  const escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const withLinks = escaped.replace(
    /(https?:\/\/[^\s]+|\/[a-zA-Z0-9\-\/]+)/g,
    (m) =>
      `<a href="${m.startsWith("http") ? m : m}" class="text-[var(--primary)] underline underline-offset-2" target="${m.startsWith("http") ? "_blank" : "_self"}" rel="noopener noreferrer">${m}</a>`,
  );
  const withBold = withLinks.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  return withBold.split("\n").map((l) => `<div>${l || "&nbsp;"}</div>`).join("");
}

const Robot = ({ className = "w-5 h-5" }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect width="12" height="12" x="6" y="6" rx="2" ry="2" />
    <circle cx="10" cy="9" r="1" fill="currentColor" />
    <circle cx="14" cy="9" r="1" fill="currentColor" />
    <line x1="9" y1="12" x2="15" y2="12" />
    <path d="M9 16h6l0.5 2H8.5z" />
  </svg>
);

export function JapanAiChatbot({ locale = "bn" }: { locale?: string }) {
  const isBn = locale === "bn";
  const [open, setOpen] = React.useState(false);
  const [input, setInput] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  const [messages, setMessages] = React.useState<Msg[]>([
    {
      role: "assistant",
      content: isBn
        ? "こんにちは! আমি Hikari Sensei। কোর্স, ভর্তি, JFT/JLPT, জাপানি ভাষা বা অনুবাদ—যেকোনো প্রশ্ন করুন।"
        : "こんにちは! I'm Hikari Sensei. Ask me about courses, enrollment, JFT/JLPT, Japanese language, or translations.",
    },
  ]);

  const listRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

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

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || loading) return;
    const next: Msg[] = [...messages, { role: "user" as const, content }].slice(-12);
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale, messages: next }),
      });
      const data = await res.json();
      const reply = data?.reply || data?.error || (isBn ? "দুঃখিত, এখন উত্তর দিতে পারছি না।" : "Sorry, I couldn't respond right now.");
      setMessages((m) => [...m, { role: "assistant" as const, content: String(reply) }].slice(-12));
    } catch {
      setMessages((m) => [...m, { role: "assistant" as const, content: isBn ? "নেটওয়ার্ক সমস্যা। আবার চেষ্টা করুন।" : "Network issue. Please try again." }].slice(-12));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Trigger */}
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={isBn ? "AI চ্যাট খুলুন" : "Open AI chat"}
        className={[
          "fixed right-4 bottom-20 sm:bottom-6 z-[60] w-14 h-14 rounded-full",
          "bg-[var(--primary)] text-[var(--surface)] shadow-lg flex items-center justify-center",
          "hover:bg-[var(--primary-hover)] active:scale-95 transition-all border border-[var(--primary)]/20",
        ].join(" ")}
      >
        {!open ? <Robot className="w-5 h-5" /> : <X className="w-5 h-5" />}
      </button>

      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-x-4 bottom-[110px] sm:inset-x-auto sm:right-4 sm:bottom-24 sm:w-[400px] z-[60] rounded-[2rem] border border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur-[16px] shadow-2xl overflow-hidden flex flex-col max-h-[72vh] sm:max-h-[640px] transition-all duration-300"
        >
          {/* Header */}
          <div className="px-4 py-3.5 bg-[var(--primary-tint)] text-[var(--foreground)] flex items-center justify-between border-b border-[var(--border)]">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-[var(--primary)] text-[var(--surface)] flex items-center justify-center">
                <Robot className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-bold tracking-tight leading-tight">Hikari Sensei</div>
                <div className="text-[10px] text-[var(--muted-foreground)] leading-tight">
                  {isBn ? "জাপানি একাডেমি সহকারী" : "Japanese Academy Assistant"}
                </div>
              </div>
            </div>
            <button onClick={() => setOpen(false)} className="p-1.5 rounded-lg hover:bg-[var(--surface-muted)] transition-colors" aria-label="Close chat">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Quick chips */}
          <div className="px-3 py-2 border-b border-[var(--border)]/50 bg-[var(--surface-muted)]/50 flex gap-1.5 overflow-x-auto">
            {quickPrompts.map((p) => (
              <button
                key={p.label}
                onClick={() => send(p.text)}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--muted-foreground)] text-[10.5px] font-medium shadow-sm hover:bg-[var(--primary-tint)] hover:text-[var(--primary)] transition-colors"
              >
                <p.icon className="w-3 h-3" />{p.label}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div ref={listRef} className="flex-1 overflow-y-auto p-3 space-y-3 pb-2 bg-[var(--background)]">
            {messages.map((m, i) => (
              <div key={i} className={`flex gap-2.5 ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                {m.role === "assistant" && (
                  <div className="w-7 h-7 rounded-xl bg-[var(--primary-tint)] text-[var(--primary)] flex items-center justify-center shrink-0 flex-shrink-0 mt-0.5">
                    <Robot className="w-4 h-4" />
                  </div>
                )}
                <div
                  className={`max-w-[86%] px-3.5 py-2.5 rounded-[1rem] text-sm leading-relaxed shadow-sm ${
                    m.role === "user"
                      ? "bg-[var(--primary)] text-[var(--surface)] rounded-br-[1rem] rounded-tr-[0.25rem]"
                      : "bg-[var(--surface)] border border-[var(--border)] text-[var(--foreground)] rounded-bl-[1rem] rounded-tl-[0.25rem]"
                  }`}
                >
                  {m.role === "assistant" ? (
                    <div dangerouslySetInnerHTML={{ __html: renderSimple(m.content) }} />
                  ) : (
                    <div className="whitespace-pre-wrap">{m.content}</div>
                  )}
                </div>
                {m.role === "user" && (
                  <div className="w-7 h-7 rounded-full bg-[var(--primary-tint)] text-[var(--primary)] flex items-center justify-center shrink-0 flex-shrink-0 mt-0.5">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex gap-2.5 justify-start">
                <div className="w-7 h-7 rounded-xl bg-[var(--primary-tint)] text-[var(--primary)] flex items-center justify-center shrink-0 flex-shrink-0 mt-0.5">
                  <Robot className="w-4 h-4" />
                </div>
                <div className="px-3 py-2.5 rounded-[1rem] bg-[var(--surface)] border border-[var(--border)] text-[var(--muted-foreground)] rounded-bl-[1rem] rounded-tl-[0.25rem] shadow-sm animate-pulse">
                  <Loader2 className="w-4 h-4 animate-spin text-[var(--muted-foreground)]" />
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="p-3 border-t border-[var(--border)] bg-[var(--surface)]">
            <div className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send(input);
                  }
                }}
                placeholder={isBn ? "আপনার প্রশ্ন লিখুন..." : "Ask anything..."}
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--foreground)] text-sm focus:outline-none focus:ring-1.5 focus:ring-[var(--primary)] focus:border-transparent disabled:opacity-60 disabled:cursor-not-allowed"
                maxLength={1000}
                disabled={loading}
              />
              <button
                onClick={() => send(input)}
                disabled={loading || !input.trim()}
                className="px-3.5 py-2.5 rounded-xl bg-[var(--primary)] text-[var(--surface)] disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[var(--primary-hover)] transition-all shadow-sm"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <p className="mt-1.5 text-[9.5px] text-[var(--muted-foreground)] leading-tight">
              {isBn ? "AI ভুল করতে পারে। ভর্তি/পেমেন্ট তথ্য যাচাই করুন।" : "AI can make mistakes. Verify important enrollment/payment info."}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
