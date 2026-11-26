"use client";

import * as React from "react";
import { MessageCircle, X, Send, Sparkles, Bot, User, Loader2, Languages, BookOpen, GraduationCap, Phone } from "lucide-react";

type Msg = { role: "user" | "assistant"; content: string };

function renderSimple(text: string) {
  const escaped = text
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const withLinks = escaped.replace(/(https?:\/\/[^\s]+|\/[a-zA-Z0-9\-\/]+)/g, (m) => {
    const href = m.startsWith("http") ? m : m;
    return `<a href="${href}" class="text-red-600 underline underline-offset-2" target="${m.startsWith("http") ? "_blank" : "_self"}" rel="noopener noreferrer">${m}</a>`;
  });
  const withBold = withLinks.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  return withBold.split("\n").map((l) => `<div>${l || "&nbsp;"}</div>`).join("");
}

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
  const [robotIconFailed, setRobotIconFailed] = React.useState(false);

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
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={isBn ? "AI চ্যাট খুলুন" : "Open AI chat"}
        className="fixed right-4 bottom-20 sm:bottom-6 z-[60] w-14 h-14 rounded-full bg-gradient-to-br from-red-600 to-red-700 text-white shadow-xl shadow-red-600/30 flex items-center justify-center hover:scale-105 transition-transform border border-red-400/30"
      >
        {open ? <X className="w-6 h-6" /> : <MessageCircle className="w-6 h-6" />}
        {!open && <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-400 border-2 border-white animate-pulse" />}
      </button>

      {open && (
        <div className="fixed inset-x-3 bottom-36 sm:inset-auto sm:right-4 sm:bottom-24 sm:w-[390px] z-[60] rounded-2xl border border-red-100 bg-white/95 backdrop-blur-xl shadow-2xl shadow-slate-900/15 overflow-hidden flex flex-col max-h-[70vh] sm:max-h-[600px]">
          <div className="px-4 py-3 bg-gradient-to-r from-red-600 via-red-600 to-rose-500 text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center border border-white/20">
                {!robotIconFailed ? (
                  <img
                    src="/icons/japan-robot.png"
                    alt="Japanese robot assistant"
                    className="w-4 h-4 object-contain"
                    onError={() => setRobotIconFailed(true)}
                  />
                ) : (
                  <Sparkles className="w-4 h-4 text-[var(--primary)]" />
                )}
              </div>
              <div>
                <div className="text-sm font-bold leading-tight">Hikari Sensei AI</div>
                <div className="text-[11px] text-red-100">{isBn ? "জাপানি একাডেমি সহকারী" : "Japanese Academy Assistant"}</div>
              </div>
            </div>
            <button onClick={() => setOpen(false)} className="p-1.5 rounded-lg hover:bg-white/10" aria-label="Close chat">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="px-3 py-2 border-b border-red-100 bg-red-50/50 flex gap-2 overflow-x-auto">
            {quickPrompts.map((p) => (
              <button key={p.label} onClick={() => send(p.text)} className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white border border-red-100 text-[11px] font-semibold text-slate-700 hover:border-red-300 hover:text-red-700">
                <p.icon className="w-3 h-3" />{p.label}
              </button>
            ))}
          </div>

          <div ref={listRef} className="flex-1 overflow-y-auto p-3 space-y-3 bg-[radial-gradient(circle_at_top,#fff1f2,transparent_45%),linear-gradient(#fff,#fff)]">
            {messages.map((m, i) => (
              <div key={i} className={`flex gap-2 ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                {m.role === "assistant" && <div className="w-7 h-7 rounded-full bg-red-100 text-red-700 flex items-center justify-center shrink-0"><Bot className="w-4 h-4" /></div>}
                <div className={`max-w-[85%] px-3 py-2 rounded-2xl text-sm leading-relaxed ${m.role === "user" ? "bg-red-600 text-white rounded-br-md" : "bg-white border border-red-100 text-slate-700 rounded-bl-md shadow-sm"}`}>
                  {m.role === "assistant" ? <div dangerouslySetInnerHTML={{ __html: renderSimple(m.content) }} /> : <div className="whitespace-pre-wrap">{m.content}</div>}
                </div>
                {m.role === "user" && <div className="w-7 h-7 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center shrink-0"><User className="w-4 h-4" /></div>}
              </div>
            ))}
            {loading && (
              <div className="flex gap-2 items-center text-slate-500 text-sm">
                <div className="w-7 h-7 rounded-full bg-red-100 text-red-700 flex items-center justify-center"><Bot className="w-4 h-4" /></div>
                <div className="px-3 py-2 rounded-2xl bg-white border border-red-100"><Loader2 className="w-4 h-4 animate-spin" /></div>
              </div>
            )}
          </div>

          <div className="p-3 border-t border-red-100 bg-white">
            <div className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
                placeholder={isBn ? "আপনার প্রশ্ন লিখুন..." : "Ask anything..."}
                className="flex-1 px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-red-200 focus:border-red-400"
                maxLength={1000}
                disabled={loading}
              />
              <button onClick={() => send(input)} disabled={loading || !input.trim()} className="px-3 py-2.5 rounded-xl bg-red-600 text-white disabled:opacity-50 hover:bg-red-700 transition-colors">
                <Send className="w-4 h-4" />
              </button>
            </div>
            <p className="mt-2 text-[10px] text-slate-400 leading-tight">
              {isBn ? "AI ভুল করতে পারে। ভর্তি/পেমেন্ট তথ্য যাচাই করুন।" : "AI can make mistakes. Verify important enrollment/payment info."}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
