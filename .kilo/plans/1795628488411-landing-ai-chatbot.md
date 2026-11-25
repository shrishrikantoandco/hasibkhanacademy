# Landing Page Japan-Themed AI Chatbot Plan

## Goal
Add a Japan-themed floating AI chatbot on the landing page. It opens as a popup/overlay, answers student queries about courses, academy details, Japanese language questions, translations, and related topics, grounded in live public site data.

## Confirmed Decisions
- **Scope**: landing page only for now; implement as reusable component for future site-wide mount.
- **Grounding**: live public data injected server-side (published courses, FAQ, pinned notice, demo/free test, contact/enrollment CTAs). No private/admin/user PII.
- **AI providers**: server-side fallback `GEMINI_API_KEY` -> `GROQ_API_KEY` -> `OPENROUTER_API_KEY`; env-only, never client-exposed. Keys shared in chat must be rotated before production.
- **Existing plan**: admin test management plan remains at `.kilo/plans/1795628488410-admin-test-management.md`; this is a separate feature.

## Implementation Tasks

### 1. Server-side chat API
- Add `src/app/api/ai/chat/route.ts` (public, POST).
- Validate input with Zod: `{ messages: {role:'user'|'assistant', content:string}[], locale?: 'bn'|'en' }`, cap messages (e.g. last 10) and content length (e.g. 1000 chars).
- Rate limit by IP using `src/lib/rate-limit.ts` (stricter than auth; e.g. 10/min).
- Build compact public context via `src/lib/ai/public-context.ts`: query published courses, hero/teacher/faq site content, pinned notice, demo/free test summary, contact/enrollment paths. Cache briefly (e.g. 5 min in-memory) to reduce DB load.
- System prompt: bilingual-friendly academy assistant; answer course/Japanese/translation questions; use provided context for facts/prices/dates; if unknown, say so and point to contact/enrollment; no admin actions, no secrets, no fabricated payment confirmation.
- Provider adapter: reuse/refactor pattern from `src/app/api/ai/generate/route.ts` into `src/lib/ai/providers.ts`; Gemini first, then Groq OpenAI-compatible, then OpenRouter. Timeout + fallback on 429/5xx/network. Return `{success, reply, provider}`.
- Do not log raw secrets; log metadata only.

### 2. Reusable chatbot UI
- Add `src/components/chat/japan-ai-chatbot.tsx` ("use client").
- Floating trigger button: Japan theme (red circle/sakura accent, subtle pulse), accessible label, fixed bottom-right above mobile CTA.
- Overlay/popup: chat panel with header ("Hasib Khan AI Sensei" / localized), close/minimize, message list, input, send, loading state, quick prompt chips (course info, JLPT/JFT, translation, mock test, enrollment).
- Message rendering: user/assistant bubbles, simple markdown/link support, auto-scroll, disable send while pending, error retry.
- Persist session messages in component state only (no PII storage); optional `sessionStorage` for tab persistence.
- Visual theme: red/white/slate, subtle torii/sakura/seigaiha motif, matches existing Zen/Japan aesthetic; responsive mobile full-height sheet, desktop popup.

### 3. Landing page integration
- Mount `<JapanAiChatbot locale={locale} />` in `src/app/[locale]/landing-client.tsx`.
- Pass only locale; chatbot fetches from `/api/ai/chat`. No private props.
- Ensure z-index cooperates with `mobile-cta`, modals, navbar; avoid covering critical CTAs on small screens.

### 4. Safety & UX guardrails
- Display disclaimer: AI can make mistakes; verify important enrollment/payment info.
- Sanitize rendered assistant output (no raw HTML injection).
- Handle provider/key-missing errors with friendly fallback message.
- Keep responses concise; include links to `/courses`, `/free-mock-test`, `/contact`, `/register` when relevant.

### 5. Validation
- `pnpm typecheck` and `pnpm test`.
- Manual: open landing page, toggle chat, send BN/EN/Japanese/translation queries, verify course facts match DB, verify rate limit, verify mobile layout and CTA overlap, verify no console secrets/network key leaks.
- Confirm `/api/ai/chat` rejects oversized payloads and returns graceful errors when providers unavailable.

## Risks / Follow-ups
- **Key exposure**: rotate Gemini/Groq/OpenRouter keys shared in chat.
- **Hallucinated facts**: mitigate with live context + system prompt + "unknown/contact" fallback.
- **Cost/abuse**: rate limit, short context, max tokens, cheap default model.
- **Site-wide rollout**: move mount to `src/app/[locale]/layout.tsx` after landing validation.
- **Deferred**: conversation persistence/accounts, admin-configurable prompts, streaming, analytics, human handoff.