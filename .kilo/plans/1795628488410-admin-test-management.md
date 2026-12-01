# Dedicated Admin Test Management Plan

## Goal
Deliver a dedicated admin test editor for full, micro-level CBT test management: test metadata, sections, question groups/passages/media, questions/options/answers/explanations/tags, ordering, publish state, and admin-only AI assist with provider fallback. Student AI chatbot is explicitly deferred.

## Confirmed Decisions
- **Surface**: dedicated `/admin/tests/[id]` editor (not bank+assembly split).
- **Question edit scope**: update underlying `Question` by default; show “Used in N tests”; offer explicit “Duplicate/Detach for this test”.
- **AI**: server-side admin-only task-based assist; draft-only output, never auto-publish. Provider fallback: `GEMINI_API_KEY` -> `GROQ_API_KEY` -> `OPENROUTER_API_KEY`. Keys must be env-only, never client-exposed/logged. **Rotate keys shared in chat before production use.**
- **Chatbot**: deferred.

## Current State
- Admin tests list/create/import: `src/app/[locale]/admin/tests/tests-admin-client.tsx`, `src/app/api/admin/tests/route.ts`.
- Test detail API: `src/app/api/admin/tests/[id]/route.ts` (GET includes sections/questions/group; PATCH top-level only; DELETE).
- Question bank/import: `src/app/[locale]/admin/questions/questions-client.tsx`, `src/app/api/admin/questions/import/route.ts` (creates new Question rows).
- AI stub: `src/app/api/ai/generate/route.ts` (Gemini-only, raw prompt).
- Upload: `src/app/api/admin/upload/route.ts` (Cloudinary image-only, hardcoded fallback creds - must move to env and support audio/image).
- Schema: `Test`, `TestSection`, `TestQuestion`, `Question`, `QuestionGroup`, `Attempt/AttemptItem` snapshots already capture question content at attempt time.

## Implementation Tasks

### 1. Security & config baseline
- Move Cloudinary/upload secrets to env only; remove hardcoded fallbacks from `src/app/api/admin/upload/route.ts`.
- Add env validation names for AI/upload (`GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`, Cloudinary vars) in `src/lib/env.ts` as optional-but-warned or required-by-feature; do not break local dev without keys, but surface clear admin errors.
- Ensure `.env` remains gitignored; do not write secrets to plan/code/docs.

### 2. Data/API contract for test editor
- Add admin APIs (all `requireAdmin`):
  - `GET /api/admin/tests/[id]` - expand to include full question/group/content/answerKey/explanations/tags/media/usage counts.
  - `PATCH /api/admin/tests/[id]` - top-level test fields + `practiceMode`, `reviewPolicy`, `kind`, `scaleTo`, `passScore`, `durationMin`, `status`, `courseId`, `isFree`.
  - `POST /api/admin/tests/[id]/sections` / `PATCH .../sections/[sectionId]` / `DELETE .../sections/[sectionId]` / reorder endpoint.
  - `POST .../sections/[sectionId]/questions` (create new Question+TestQuestion), `PATCH .../questions/[questionId]` (update Question; include detach option), `DELETE .../test-questions/[testQuestionId]` (unlink from test; optional delete orphan question).
  - `POST/PATCH/DELETE` for QuestionGroup/passage/media attached to section or question as schema supports.
  - Reorder endpoints for sections/questions (`order` swap or bulk order array, transactional).
- Validate with Zod; enforce ownership/shape: MCQ options, correct option in options, marks >= 0, duration/pass/scale sane, order contiguous after reorder.
- Use Prisma transactions for reorder/detach/create+link operations.

### 3. Question editing semantics
- Default save: update `Question` and related `QuestionGroup` fields.
- Before save, return `usageCount` (TestQuestion/AttemptItem references as appropriate; at minimum test count).
- “Detach/Duplicate for this test”: create new `Question` (+ clone group if needed), repoint `TestQuestion.questionId`, preserve old question for other tests.
- Deleting from test removes `TestQuestion`; only delete `Question` when explicitly requested and unused, otherwise unlink.

### 4. Dedicated editor UI
- Add route `src/app/[locale]/admin/tests/[id]/page.tsx` + `test-editor-client.tsx`.
- Layout: test metadata panel; section accordion/list; per-section instructions/passage/media/group settings; per-question card with prompt, promptBn, image/audio URL/upload, options editor, correct answer selector, marks, tags, explanationBn/En, status/preview.
- Micro-controls: add/remove/reorder sections/questions/options; duplicate question; detach shared question; inline validation errors; unsaved-changes guard.
- Media: image/audio upload via admin upload API; also allow manual URL paste. Support audio preview and image preview.
- Keep existing `/admin/tests` list page; add “Edit” link to dedicated editor.

### 5. Admin AI assist
- Replace stub with `src/app/api/admin/ai/generate/route.ts` (or keep path but harden): admin auth, rate limit, request schema `{task, input, context, locale, provider?, model?}`.
- Tasks: `improve_prompt`, `generate_explanation_bn`, `generate_explanation_en`, `translate_bn_en`, `generate_distractors`, `generate_question_draft`, `generate_section_draft`, `generate_tags`.
- Provider adapter layer: Gemini, Groq (OpenAI-compatible), OpenRouter; timeout/retry next provider on 5xx/429/network; normalize response to `{text|json, provider, model}`.
- UI: “Generate with AI” buttons per field; preview modal/diff; admin accepts/edits before save; show provider used/errors. No auto-save/publish.
- Prompt templates include CBT/JFT context, preserve Japanese/ruby markers where present, and request structured JSON for options/drafts.

### 6. Audit, permissions, and safety
- All new routes behind `requireAdmin`; edge middleware already guards `/api/admin`.
- Rate limit AI endpoint separately (stricter than normal admin reads).
- Do not log prompts/responses containing secrets; log only metadata (task, provider, status, latency).
- Snapshot behavior unchanged: attempts already store `AttemptItem.snapshot`; editing questions affects future attempts only.

### 7. Validation / smoke checks
- `pnpm typecheck` and `pnpm test`.
- Manual admin flow: create test -> add section/group/passage/audio -> add/edit/reorder questions/options -> upload image/audio -> AI draft/explanation -> detach shared question -> publish -> verify `/test` runner loads updated content.
- Verify non-admin cannot access editor/APIs; verify missing AI keys return actionable error; verify fallback provider path.
- Verify question edits do not mutate submitted attempt snapshots.

## Risks / Follow-ups
- **Shared-question mutation**: mitigated by usage count + detach action.
- **Large editor payloads**: use section/question-level saves or debounced autosave with conflict indicator; avoid sending whole test on every keystroke.
- **Hardcoded Cloudinary creds in existing upload route**: fix before extending media support.
- **AI key exposure in chat**: rotate all three keys; treat as compromised.
- **Deferred**: student AI chatbot, analytics UI/reporting, broader multilingual instruction boxes, full e2e CI smoke beyond smoke test.
