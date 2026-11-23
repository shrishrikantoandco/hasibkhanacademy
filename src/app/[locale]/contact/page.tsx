"use client";

import * as React from "react";
import { MessageCircle, Phone, Mail, MapPin, Send, CheckCircle } from "lucide-react";
import { useLocale } from "next-intl";

export default function ContactPage() {
  const locale = useLocale();
  const isBn = locale === "bn";

  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [success, setSuccess] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          email: email || undefined,
          notes: message || undefined,
          source: "contact-page",
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Submission failed");
      }

      setSuccess(true);
      if (typeof window !== "undefined" && data.waUrl) {
        window.open(data.waUrl, "_blank");
      }
    } catch (err: unknown) {
      const error = err as Error;
      setErrorMsg(error.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
      <div className="text-center max-w-xl mx-auto">
        <span className="text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
          {isBn ? "যোগাযোগ" : "Contact Us"}
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-[var(--foreground)] tracking-tight mt-1">
          {isBn ? "আমাদের সাথে যুক্ত হন" : "Get In Touch With Sensei"}
        </h1>
        <p className="mt-2 text-sm text-[var(--muted-foreground)]">
          {isBn
            ? "কোর্স সংক্রান্ত যেকোনো তথ্য বা জাপানি ভাষা শেখার পরামর্শের জন্য সরাসরি যোগাযোগ করুন।"
            : "Reach out for course inquiries, study guidance, or JFT test preparations."}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        {/* Contact Info Cards */}
        <div className="md:col-span-5 space-y-4">
          <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600">
              <MessageCircle className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-[var(--foreground)]">
              {isBn ? "সরাসরি WhatsApp" : "Direct WhatsApp"}
            </h3>
            <p className="text-xs text-[var(--muted-foreground)]">
              {isBn ? "দ্রুততম উত্তরের জন্য সেন্সেই-এর হোয়াটসঅ্যাপে বার্তা দিন।" : "Message Sensei directly on WhatsApp for fastest reply."}
            </p>
            <div className="pt-2">
              <a
                href="https://wa.me/8801764874338?text=Hello%20Sensei,%20I%20have%20an%20inquiry"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white font-bold text-xs shadow hover:bg-emerald-700 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>01764874338</span>
              </a>
            </div>
          </div>

          <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-3">
            <div className="w-10 h-10 rounded-lg bg-[var(--primary-tint)] flex items-center justify-center text-[var(--primary)]">
              <Mail className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-[var(--foreground)]">
              {isBn ? "ইমেইল যোগাযোগ" : "Email Support"}
            </h3>
            <p className="text-xs text-[var(--muted-foreground)]">
              {isBn ? "অফিসিয়াল যোগাযোগ ও ইমেইল সংক্রান্ত জিজ্ঞাস্য।" : "Official inquiries and academic communications."}
            </p>
            <p className="text-xs font-semibold text-[var(--foreground)]">
              hka@growwithowl.com
            </p>
          </div>

          <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-3">
            <div className="w-10 h-10 rounded-lg bg-[var(--surface-muted)] flex items-center justify-center text-[var(--secondary)]">
              <MapPin className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-[var(--foreground)]">
              {isBn ? "ক্লাসরুম মাধ্যম" : "Class Delivery"}
            </h3>
            <p className="text-xs text-[var(--muted-foreground)]">
              {isBn ? "সকল ক্লাস অনলাইন Google Meet-এর মাধ্যমে লাইভ পরিচালিত হয়।" : "All classes are held live online via Google Meet."}
            </p>
          </div>
        </div>

        {/* Message form */}
        <div className="md:col-span-7">
          <div className="p-6 sm:p-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
            {success ? (
              <div className="text-center py-8 space-y-3">
                <div className="w-12 h-12 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center text-emerald-600">
                  <CheckCircle className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-lg text-[var(--foreground)]">
                  {isBn ? "বার্তা সফলভাবে পাঠানো হয়েছে!" : "Message Sent Successfully!"}
                </h3>
                <p className="text-xs text-[var(--muted-foreground)]">
                  {isBn ? "আমরা দ্রুতই আপনার সাথে যোগাযোগ করব।" : "We will get back to you shortly."}
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h3 className="font-bold text-lg text-[var(--foreground)]">
                  {isBn ? "মেসেজ পাঠান" : "Send Us a Message"}
                </h3>

                {errorMsg && (
                  <div className="p-3 rounded-md bg-[var(--primary-tint)] text-[var(--destructive)] text-xs font-medium">
                    {errorMsg}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[var(--foreground)] mb-1">
                    {isBn ? "আপনার নাম *" : "Full Name *"}
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={isBn ? "আপনার পুরো নাম লিখুন" : "Enter your full name"}
                    className="w-full px-3 py-2 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--foreground)] mb-1">
                      {isBn ? "ফোন নম্বর *" : "Phone Number *"}
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="w-full px-3 py-2 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--foreground)] mb-1">
                      {isBn ? "ইমেইল (ঐচ্ছিক)" : "Email (Optional)"}
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="email@example.com"
                      className="w-full px-3 py-2 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--foreground)] mb-1">
                    {isBn ? "আপনার বার্তা বা জিজ্ঞাসা *" : "Your Message *"}
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={isBn ? "আপনি কীভাবে জাপানি ভাষা শুরু করতে চান বা আপনার প্রশ্ন লিখুন..." : "Your questions or goals..."}
                    className="w-full px-3 py-2 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)] resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-[var(--primary)] text-white font-bold text-sm shadow hover:opacity-95 transition-opacity disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span>{loading ? (isBn ? "পাঠানো হচ্ছে..." : "Sending...") : (isBn ? "মেসেজ পাঠান" : "Send Message")}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
