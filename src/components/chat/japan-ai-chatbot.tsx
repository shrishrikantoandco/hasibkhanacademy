"use client";

import * as React from "react";
import { X, Send, Sparkles, Bot as BotIcon, User, Loader2, Languages, BookOpen, GraduationCap, Phone } from "lucide-react";

type Msg = { role: "user" | "assistant"; content: string };

function renderSimple(text: string) {
  const escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const withLinks = escaped.replace(
    /(https?:\/\/[^\s]+|\/[a-zA-Z0-9\-\/]+)/g,
    (m) =>
      `<a href="${m.startsWith("http") ? m : m}" class="text-red-600 underline underline-offset-2" target="${m.startsWith("http") ? "_blank" : "_self"}" rel="noopener noreferrer">${m}</a>`,
  );
  const withBold = withLinks.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  return withBold.split("\n").map((l) => `<div>${l || "&nbsp;"}</div>`).join("");
}

export function JapanAiChatbot({ locale = "bn" }: { locale?: string }) {
  const isBn = locale === "bn";
  const [open, setOpen] = React.useState(false);
  const [input, setInput] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [robotIconFailed, setRobotIconFailed] = React.useState(false);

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
          "bg-gradient-to-br from-red-600 to-rose-700 text-white",
          "shadow-xl shadow-red-600/30 flex items-center justify-center",
          "hover:scale-105 active:scale-95 transition-all border border-red-400/20",
        ].join(" ")}
      >
        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-amber-400 border-2 border-white animate-pulse" />
        {!open ? (
          <img
            src="/icons/japan-robot.png"
            alt="Japanese robot assistant"
            className="w-5 h-5 object-contain rotate-0 transition-transform hover:-rotate-12 duration-300"
            onError={() => setRobotIconFailed(true)}
          />
        ) : (
          <X className="w-5 h-5" />
        )}
        {robotIconFailed && !open && <Sparkles className="w-5 h-5 text-white" />}
      </button>

      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-x-4 bottom-[110px] sm:inset-x-auto sm:right-4 sm:bottom-20 sm:w-[400px] z-[60] rounded-[2rem] border border-red-100/80 bg-white/90 backdrop-blur-[16px] shadow-2xl overflow-hidden flex flex-col max-h-[72vh] sm:max-h-[640px] transition-all duration-300"
        >
          {/* Header */}
          <div className="px-4 py-3.5 bg-gradient-to-r from-red-600 via-red-600 to-rose-500 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center border border-white/20 overflow-hidden">
                {!robotIconFailed ? (
                  <img
                    src="/icons/japan-robot.png"
                    alt="Japanese robot assistant"
                    className="w-5 h-5 object-contain"
                    onError={() => setRobotIconFailed(true)}
                  />
                ) : (
                  <Sparkles className="w-5 h-5 text-[var(--primary)]" />
                )}
              </div>
              <div>
                <div className="text-sm font-bold tracking-tight leading-tight">Hikari Sensei</div>
                <div className="text-[10px] text-red-100 opacity-90 leading-tight">
                  {isBn ? "জাপানি একাডেমি সহকারী" : "Japanese Academy Assistant"}
                </div>
              </div>
            </div>
            <button onClick={() => setOpen(false)} className="p-1.5 rounded-lg hover:bg-white/10 transition-colors" aria-label="Close chat">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Quick chips */}
          <div className="px-3 py-2 border-b border-red-100/60 bg-red-50/40 flex gap-1.5 overflow-x-auto">
            {quickPrompts.map((p) => (
              <button
                key={p.label}
                onClick={() => send(p.text)}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-red-100 text-[10.5px] font-semibold text-slate-700 shadow-sm hover:border-red-200 hover:bg-red-50 transition-colors"
              >
                <p.icon className="w-3 h-3 text-slate-500" />{p.label}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div ref={listRef} className="flex-1 overflow-y-auto p-3 space-y-3 pb-2 bg-[radial-gradient(circle_at_top_right,#fff1f3,transparent_50%)]">
            {messages.map((m, i) => (
              <div key={i} className={`flex gap-2.5 ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                {m.role === "assistant" && (
                  <div className="w-7 h-7 rounded-full bg-red-50 text-red-600 flex items-center justify-center shrink-0 flex-shrink-0 mt-0.5">
                    <BotIcon className="w-4 h-4" />
                  </div>
                )}
                <div
                  className={`max-w-[86%] px-3.5 py-2.5 rounded-[1rem] text-sm leading-relaxed shadow-sm ${
                    m.role === "user" ? "bg-red-600 text-white rounded-br-[1rem] rounded-tr-[0.25rem]" : "bg-white border border-red-100/50 text-slate-700 rounded-bl-[1rem] rounded-tl-[0.25rem]"
                  }`}
                >
                  {m.role === "assistant" ? (
                    <div dangerouslySetInnerHTML={{ __html: renderSimple(m.content) }} />
                  ) : (
                    <div className="whitespace-pre-wrap">{m.content}</div>
                  )}
                </div>
                {m.role === "user" && (
                  <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0 flex-shrink-0 mt-0.5">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex gap-2.5 justify-start">
                <div className="w-7 h-7 rounded-full bg-red-50 text-red-600 flex items-center justify-center shrink-0 flex-shrink-0 mt-0.5">
                  <BotIcon className="w-4 h-4" />
                </div>
                <div className="px-3 py-2.5 rounded-[1rem] bg-white border border-red-100/50 text-slate-700 rounded-bl-[1rem] rounded-tl-[0.25rem] shadow-sm animate-pulse">
                  <Loader2 className="w-4 h-4 animate-spin text-red-600" />
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="p-3 border-t border-red-100/60 bg-white/80 backdrop-blur-sm">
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
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-1.5 focus:ring-red-400 focus:border-transparent disabled:opacity-60 disabled:cursor-not-allowed"
                maxLength={1000}
                disabled={loading}
              />
              <button
                onClick={() => send(input)}
                disabled={loading || !input.trim()}
                className="px-3.5 py-2.5 rounded-xl bg-red-600 text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-red-700 transition-all shadow-sm shadow-red-600/20"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <p className="mt-1.5 text-[9.5px] text-slate-400 leading-tight">
              {isBn ? "AI ভুল করতে পারে। ভর্তি/পেমেন্ট তথ্য যাচাই করুন।" : "AI can make mistakes. Verify important enrollment/payment info."}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
