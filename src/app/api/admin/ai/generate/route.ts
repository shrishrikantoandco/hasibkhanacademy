import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { z } from "zod";

const schema = z.object({
  task: z.enum([
    "improve_prompt",
    "generate_explanation_bn",
    "generate_explanation_en",
    "translate_bn_en",
    "generate_distractors",
    "generate_question_draft",
    "generate_section_draft",
    "generate_tags",
  ]),
  input: z.record(z.string(), z.any()).default({}),
  context: z.record(z.string(), z.any()).optional(),
  locale: z.string().optional(),
  provider: z.enum(["gemini", "groq", "openrouter"]).optional(),
  model: z.string().optional(),
});

type Provider = "gemini" | "groq" | "openrouter";

function buildPrompt(task: string, input: Record<string, unknown>, context?: Record<string, unknown>) {
  const base = `You are an admin-only CBT authoring assistant for Hasib's Japanese Academy (JFT/JLPT). Return only the requested output. Preserve Japanese text and option IDs when present. Write furigana in plain square-bracket notation 漢字[かんじ] (e.g. 見[み]て), never raw HTML. Do not publish or claim saved state.`;
  const payload = JSON.stringify({ task, input, context: context || {} });
  const taskInstruction: Record<string, string> = {
    improve_prompt: "Rewrite the question prompt for clarity and exam realism. Return JSON: {\"prompt\": string, \"promptBn\"?: string}.",
    generate_explanation_bn: "Write a concise Bengali explanation for the correct answer. Return JSON: {\"explanationBn\": string}.",
    generate_explanation_en: "Write a concise English explanation for the correct answer. Return JSON: {\"explanationEn\": string}.",
    translate_bn_en: "Translate between Bengali and English as requested by input.direction ('bn_to_en' or 'en_to_bn'). Return JSON: {\"text\": string}.",
    generate_distractors: "Generate plausible wrong MCQ options. Return JSON: {\"options\": [{\"id\": string, \"text\": string}]}. Keep IDs unique and do not include the correct answer.",
    generate_question_draft: "Generate one MCQ draft. Return JSON: {\"prompt\": string, \"promptBn\"?: string, \"options\": [{\"id\": string, \"text\": string}], \"answerKey\": {\"correctOptionId\": string}, \"explanationBn\"?: string, \"tags\"?: string[]}.",
    generate_section_draft: "Generate a section draft with questions. Return JSON: {\"title\": string, \"instructions\"?: string, \"questions\": [question draft objects]}.",
    generate_tags: "Generate 3-8 short tags. Return JSON: {\"tags\": string[]}.",
  };
  return `${base}\nTask: ${task}\nInstruction: ${taskInstruction[task] || "Return JSON."}\nInput JSON:\n${payload}`;
}

async function callGemini(prompt: string, model?: string) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY missing");
  const m = model || "gemini-flash-lite-latest";
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${key}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.4 } }),
    signal: AbortSignal.timeout(25000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `Gemini failed (${res.status})`);
  const text = (data?.candidates?.[0]?.content?.parts as Array<{ text?: string }> | undefined)?.map((p) => p.text || "").join("\n").trim();
  if (!text) throw new Error("Gemini returned empty response");
  return { provider: "gemini" as const, model: m, text };
}

async function callOpenAICompatible(provider: "groq" | "openrouter", prompt: string, model?: string) {
  const cfg = provider === "groq"
    ? { key: process.env.GROQ_API_KEY, url: "https://api.groq.com/openai/v1/chat/completions", model: model || "openai/gpt-oss-120b" }
    : { key: process.env.OPENROUTER_API_KEY, url: "https://openrouter.ai/api/v1/chat/completions", model: model || "google/gemini-2.5-flash" };
  if (!cfg.key) throw new Error(`${provider.toUpperCase()}_API_KEY missing`);
  const res = await fetch(cfg.url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cfg.key}`,
      ...(provider === "openrouter" ? { "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "https://hasibkhanacademy.vercel.app", "X-Title": "Hasib Khan Academy Admin" } : {}),
    },
    body: JSON.stringify({ model: cfg.model, temperature: 0.4, messages: [{ role: "user", content: prompt }] }),
    signal: AbortSignal.timeout(25000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `${provider} failed (${res.status})`);
  const text = data?.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error(`${provider} returned empty response`);
  return { provider, model: cfg.model, text };
}

function extractJson(text: string) {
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

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin.ok) return admin.response;
  const rl = rateLimit(`admin-ai:${clientIp(req)}`, 20, 10 * 60_000);
  if (!rl.ok) return NextResponse.json({ success: false, error: "Rate limit exceeded. Try again later." }, { status: 429 });

  try {
    const body = schema.parse(await req.json());
    const prompt = buildPrompt(body.task, body.input, body.context);
    const order: Provider[] = body.provider ? [body.provider] : ["gemini", "groq", "openrouter"];
    const errors: string[] = [];

    for (const provider of order) {
      try {
        const out = provider === "gemini"
          ? await callGemini(prompt, body.model)
          : await callOpenAICompatible(provider, prompt, body.model);
        const json = extractJson(out.text);
        return NextResponse.json({ success: true, ...out, json });
      } catch (e: unknown) {
        errors.push(`${provider}: ${(e as Error).message}`);
      }
    }

    return NextResponse.json(
      { success: false, error: "All AI providers failed or are unconfigured.", details: errors },
      { status: 503 }
    );
  } catch (err: unknown) {
    const error = err as Error;
    const status = error.name === "ZodError" ? 400 : 500;
    return NextResponse.json({ success: false, error: error.message }, { status });
  }
}
