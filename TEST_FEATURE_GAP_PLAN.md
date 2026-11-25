# /test CBT Feature Gap Plan (vs freemocktestthherpajj.pages.dev)

Reference analyzed: `https://freemocktestthherpajj.pages.dev/` (static single-page JFT mock test, client-side data/rendering).  
Local system: Next.js App Router + Prisma/Postgres CBT under `/test`, APIs under `/api/cbt/*`, evaluator in `src/lib/cbt-evaluator.ts`.

## 1. Confirmed Reference Features

| Area | Reference behavior | Current `/test` status | Gap |
|---|---|---|---|
| Start gate | Candidate enters name; exam starts on explicit action | Implemented: start screen + Start Test, guest modal collects name/WhatsApp | Small gap: reference is lighter; ours requires WhatsApp for guest lead capture (product choice) |
| Section locking | `minAllowedPage` prevents going back after moving section; confirm modal before section change | Implemented: locked sections, confirm modal, answer-all-required rule | Parity mostly done; verify edge cases on refresh/resume |
| Timer | 60-min countdown, low-time style, auto submit at 0 | Implemented: expiry from `attempt.expiresAt`, auto-submit on 0, critical styling | Need server-side expiry enforcement on submit/sync |
| Question navigation | Left question panel, jump within allowed section, progress fill, answered state | Implemented: drawer palette, section tabs, answered/flagged counts | Gap: no always-visible desktop side nav like reference; palette is drawer only |
| Answer interaction | Selecting option locks question and immediately shows correct/wrong + explanation | Current: exam mode, no immediate reveal; review after submit | **Design difference**, not bug. Decide: exam mode vs practice mode toggle |
| Listening UX | TTS play, script toggle, speaker badges, multi-audio handling | Current: audio URL playback if present; no TTS/script-full toggle parity | Gap for listening-heavy tests |
| Language/furigana | Language modal, Your Language toggles, furigana toggle, multilingual instructions | Current: BN/EN toggle for UI labels/content fields; no furigana toggle or multilingual instruction system | Gap if multilingual audience needed |
| Review/scorecard | Detailed scorecard, section bars, grade/CEFR-like thresholds, review with explanations/options/transcripts | Implemented: scorecard + review, explanations/transcripts, section breakdown | Gap: visual/print polish and performance; reference is instant because client-side |
| Persistence | Static client-side; no account history | Current: DB attempts, localStorage backup, 20s sync; portal shows logged-in user attempts | Gap: guest attempts not linked to future account by phone/email |
| Mobile | Responsive exam layout | Recently improved; needs device QA | QA gap |

## 2. Main Performance Problem: Score Calculation / Submit Latency

### Observed causes in code
- `src/app/api/cbt/submit/route.ts` loads attempt with nested test sections/questions/groups/items, evaluates, updates attempt, then **updates each `AttemptItem` in a loop** (`await prisma.attemptItem.update` per item). This is N+1 write latency.
- `src/app/api/cbt/sync/route.ts` updates attempt then **loops over every item and updates** even when unchanged; runs every 20s from client.
- `src/app/api/cbt/start-guest/route.ts` and `start-enrolled/route.ts` create `AttemptItem` rows in loops.
- Client sends full `answers` map on submit; server re-reads full test graph.

### Performance plan
1. **Batch DB writes**
   - Replace per-item update loops with `prisma.$transaction` + `updateMany` grouped by same values where possible, or raw SQL/`CASE` batch update for item responses/correctness.
   - For create paths, use `createMany` for `AttemptItem`.
2. **Reduce submit payload/work**
   - Store authoritative score snapshot fields on `Attempt`; only compute item-level correctness for answered/changed items if possible.
   - Precompute/store `correctOptionId` on `AttemptItem.snapshot` or denormalized column at attempt creation to avoid joining question/group graph on submit.
3. **Make sync cheap**
   - Sync only dirty answers since last sync (`dirtyQuestionIds`), not all items.
   - Debounce sync on answer change + interval; skip sync when no changes.
   - Avoid per-item update loop; upsert changed rows only.
4. **Server-side guards**
   - Reject/auto-finalize submit after `expiresAt`.
   - Idempotent submit: if already submitted, return stored result immediately.
5. **UX while submitting**
   - Keep loading state, but target <1s perceived result for normal test size by reducing DB round trips.

## 3. Feature Gap Backlog

### P0 - Required for reliable CBT
- [ ] **Batch submit/sync/create writes** - remove N+1 Prisma updates. Files: `src/app/api/cbt/submit/route.ts`, `src/app/api/cbt/sync/route.ts`, `src/app/api/cbt/start-guest/route.ts`, `src/app/api/cbt/start-enrolled/route.ts`.
- [ ] **Idempotent submit + stored result** - return existing score if submitted; prevent double-submit race.
- [ ] **Expiry enforcement** - server rejects late submit or marks timed out consistently.
- [ ] **Resume state restoration** - on reload, restore current index/section lock/flags from DB/localStorage; currently answers/flags/lang/locks restore partially.
- [ ] **Guest attempt history claim** - link guest attempts (`candidatePhone`, optional email) to user on register/login/sync. Add claim step in `src/app/api/auth/register/route.ts`, `src/app/api/auth/sync/route.ts`, or dedicated claim endpoint.
- [ ] **Portal history includes claimed guest attempts** - `src/app/[locale]/portal/results/page.tsx` should query by `userId` OR claimed identity metadata.

### P1 - Exam UX parity
- [ ] **Always-visible desktop question navigator** - optional right/left panel; mobile keeps drawer.
- [ ] **Section progress UI** - per-section answered/total, locked/completed state clearer.
- [ ] **Unanswered warning before final submit** - already present; add jump-to-unanswered list.
- [ ] **Image zoom/lightbox** for question/passage/option images.
- [ ] **Audio controls parity** - play/pause, replay limit if needed, loading/error state.
- [ ] **Print/PDF scorecard polish** - A4 layout, logo/watermark, clean margins.

### P2 - Product/learning enhancements
- [ ] **Practice mode** - immediate answer/explanation after selection (reference behavior), configurable per test.
- [ ] **Furigana toggle** for Japanese content where ruby markup exists.
- [ ] **Multilingual instruction boxes** beyond BN/EN if required.
- [ ] **Anti-cheat/audit** - fullscreen exit count, tab blur count, copy/paste guard; store in attempt metadata.
- [ ] **Detailed analytics** - time per question, first answer, changed answer count.

## 4. Guest History / Account Linking Design

### Goal
Unauthenticated users take test with phone/email; if they later register/enroll, previous attempts and scores appear in student portal.

### Data model changes (`prisma/schema.prisma`)
- Add to `Attempt`: `candidateEmail String?`, `claimedAt DateTime?`, `claimSource String?`, `identityKey String?` (normalized phone/email hash optional).
- Add indexes: `@@index([candidatePhone])`, `@@index([candidateEmail])`.
- Optional `AttemptClaim` audit table if needed; not required for MVP.

### Flow
1. **Guest start**: store normalized `candidatePhone`, optional `candidateEmail` on `Attempt`.
2. **Register/sync/login provisioning**: when user created or verified, find unclaimed attempts matching phone/email and set `userId`, `claimedAt`.
3. **Portal results**: show `where: { OR: [{ userId: session.user.id }, { candidatePhone: user.phone, userId: null }] }` during migration, then rely on `userId` after claim.
4. **Manual claim**: admin/support tool for mismatched phone formats.

### Security
- Do not expose attempt details by phone alone publicly.
- Claim only after authenticated ownership of email/phone; normalize BD phone formats.
- Log claim actions.

## 5. Suggested Implementation Order

1. Perf fix: batch submit/sync/create, idempotent submit.
2. Attempt claim/linking for guest history.
3. Resume restoration and expiry enforcement.
4. Desktop navigator + jump-to-unanswered + image zoom.
5. Practice mode/furigana/multilingual enhancements.

## 6. Acceptance Checks

- Submit 50-question attempt: result visible under 1s on local DB, no N+1 item updates.
- Guest takes test -> registers same phone/email -> sees attempt in `/portal/results`.
- Refresh mid-test restores answers, flags, section lock, remaining time.
- Expired attempt cannot be submitted as normal active attempt.
- Section lock prevents editing previous section after confirm.
- Mobile: no horizontal scroll, controls reachable, modals readable.
