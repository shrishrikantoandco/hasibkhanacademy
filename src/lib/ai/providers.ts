export type AIProvider = "gemini" | "groq" | "openrouter";

export type AIResult = { provider: AIProvider; model: string; text: string };

const DEFAULT_TIMEOUT = 25000;

export async function callGemini(prompt: string, model?: string, system?: string): Promise<AIResult> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY missing");
  const m = model || "gemini-flash-lite-latest";
  const contents: Array<{ role: string; parts: Array<{ text: string }> }> = [];
  if (system) contents.push({ role: "user", parts: [{ text: `System instruction:\n${system}` }] }, { role: "model", parts: [{ text: "Understood." }] });
  contents.push({ role: "user", parts: [{ text: prompt }] });
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${key}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents, generationConfig: { temperature: 0.5, maxOutputTokens: 1024 } }),
    signal: AbortSignal.timeout(DEFAULT_TIMEOUT),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `Gemini failed (${res.status})`);
  const text = (data?.candidates?.[0]?.content?.parts as Array<{ text?: string }> | undefined)?.map((p) => p.text || "").join("\n").trim();
  if (!text) throw new Error("Gemini returned empty response");
  return { provider: "gemini", model: m, text };
}

export async function callOpenAICompatible(provider: "groq" | "openrouter", prompt: string, model?: string, system?: string): Promise<AIResult> {
  const cfg = provider === "groq"
    ? { key: process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY, url: "https://api.groq.com/openai/v1/chat/completions", model: model || "openai/gpt-oss-120b", env: "GROQ_API_KEY" }
    : { key: process.env.OPENROUTER_API_KEY, url: "https://openrouter.ai/api/v1/chat/completions", model: model || "google/gemini-2.5-flash", env: "OPENROUTER_API_KEY" };
  if (!cfg.key) throw new Error(`${cfg.env} missing`);
  const messages: Array<{ role: string; content: string }> = [];
  if (system) messages.push({ role: "system", content: system });
  messages.push({ role: "user", content: prompt });
  const res = await fetch(cfg.url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cfg.key}`,
      ...(provider === "openrouter" ? { "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "https://hasibkhanacademy.vercel.app", "X-Title": "Hasib Khan Academy" } : {}),
    },
    body: JSON.stringify({ model: cfg.model, temperature: 0.5, max_tokens: 1024, messages }),
    signal: AbortSignal.timeout(DEFAULT_TIMEOUT),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `${provider} failed (${res.status})`);
  const text = data?.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error(`${provider} returned empty response`);
  return { provider, model: cfg.model, text };
}

export async function generateWithFallback(prompt: string, opts?: { system?: string; provider?: AIProvider; model?: string; order?: AIProvider[] }) {
  const order: AIProvider[] = opts?.provider ? [opts.provider] : (opts?.order || ["gemini", "groq", "openrouter"]);
  const errors: string[] = [];
  for (const provider of order) {
    try {
      const out = provider === "gemini"
        ? await callGemini(prompt, opts?.model, opts?.system)
        : await callOpenAICompatible(provider, prompt, opts?.model, opts?.system);
      return { ok: true as const, ...out };
    } catch (e: unknown) {
      errors.push(`${provider}: ${(e as Error).message}`);
    }
  }
  return { ok: false as const, error: "All AI providers failed or are unconfigured.", details: errors };
}

export function extractJson(text: string) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : text.trim();
  try { return JSON.parse(candidate); } catch {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try { return JSON.parse(candidate.slice(start, end + 1)); } catch { return null; }
    }
    return null;
  }
}
