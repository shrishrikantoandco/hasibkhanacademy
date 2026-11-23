# Hasib Khan Academy — MVP Plan

Website + student enrollment + course management + dynamic mock test system.
Languages: **Bengali (default) and English**. Theme: **red and white**.

---

## 1. Goals

1. Convert visitors into enrolled students (landing page → enroll form → CRM → payment verified → student account).
2. Let the admin manage courses, batches, students, and payments in one place.
3. Let the admin create dynamic mock tests (50–60 questions, mixed question types) and assign them to enrolled students.
4. Save every attempt so students and admin see analytics.

**Success looks like:** a visitor enrolls, the admin verifies payment, the student logs in, takes an assigned mock test, and sees a saved result with section-wise analytics.

---

## 2. MVP scope

### In scope
| Module | Included |
|---|---|
| Landing website | Home, courses list, 3 course detail pages, teacher page, notices, FAQ, contact, enroll form, free demo mock tests |
| Site content | All site copy (hero, sections, teacher bio, FAQ, notices) editable from the admin panel in Bengali and English |
| Accounts | Registration and login with **phone or email**; free-test visitors become registered users; **email verification via custom SMTP** (phone numbers are not verified) |
| Enrollment | Lead capture, admin records payment (collected via WhatsApp/Messenger), enrollment activation, welcome email |
| Courses | Course and batch CRUD, schedule, fee, early-bird seat counter, materials (PDF/recording links) |
| Students | Admin list/detail, student portal (my course, schedule, Meet link, materials, notices) |
| Mock test system | Question bank, test builder, assignment, **multiple free demo tests**, quiz runner, server-side grading, results, analytics |
| i18n + theme | English/Bengali, red/white light theme **and dark mode** |

### Out of scope (post-MVP)
Online payment gateway (payments are handled over WhatsApp/Messenger for now), certificates, attendance, leaderboard, proctoring, blueprint (random) tests, automated reminders, multi-staff roles, blog, Japanese UI language, fill-in/ordering/matching question types, phone verification (OTP).

---

## 3. The three courses (seed data)

| | N5 + JFT | JFT Full | JFT Pro Mock Test |
|---|---|---|---|
| Duration | 5 months | 3 months | 2 months |
| Class days | Sat, Mon, Wed | Sun, Tue, Thu | Sun, Tue, Thu (exams Sat, Mon, Wed) |
| Time | 10–11 PM | 10–11 PM | 10–11 AM |
| Fee | ৳8,000 | ৳6,000 | ৳3,000 |
| Early-bird | ৳7,000 (first 20) | ৳5,000 (first 20) | ৳2,000 (first 30) |
| Start | 10 Dec 2026 | set by admin (batch optional) | ongoing |

Delivery: Google Meet. After admission: confirmation email with PDF materials and some recordings. Each course has a WhatsApp group link and a demo video.

All of the above is **editable data** (courses, batches, discounts, dates), not hardcoded text.

- **Batches are optional.** A course can be published with only a schedule text and a start-date note; the admin creates a batch (with date, Meet link, seat limit) only when wanted, and can enroll a student into a course with or without a batch.
- **The early-bird seat number is a display value the admin controls.** It is a plain editable field per course, not computed from enrollments, so the admin can change it whenever they like. An optional per-course toggle can auto-decrement it when an enrollment is activated (off by default).

---

## 4. Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js (App Router), TypeScript |
| Styling/UI | Tailwind CSS, shadcn/ui (Radix), Lucide icons |
| Forms/validation | React Hook Form + Zod |
| Tables | TanStack Table |
| Charts | Recharts |
| Database | PostgreSQL + Prisma |
| Auth | Auth.js (credentials: **phone or email** + password), roles ADMIN / STUDENT |
| i18n | next-intl, locales `bn` (default) and `en` |
| Theme | CSS variables + next-themes |
| Email | **Custom SMTP** (Nodemailer): welcome emails, email verification, password reset |
| Files | **Audio is supplied as external links** (admin pastes a URL per question or group). Images/PDFs can also be links; add object storage (Cloudflare R2) later if uploads are needed |
| Hosting | Vercel or Cloudflare, Postgres on Neon/Supabase |

---

## 5. Design system (red and white)

**Direction:** minimal, calm, generous whitespace, editorial. Red is an accent, not a flood.

**Themes:** Light and **Dark are both in the MVP**, with a switcher (Light / Dark / System) in the header and settings. Default is Light. The choice persists in localStorage plus a cookie so the server renders the right theme with no flash. Charts read `--chart-*` variables so they re-theme automatically.

| Token | Light | Dark |
|---|---|---|
| background | `#FAF7F2` | `#141312` |
| surface | `#FFFFFF` | `#1D1B1A` |
| surface-muted | `#F3EFE8` | `#252321` |
| border | `#E4DED3` | `#35312D` |
| foreground | `#1C1B1A` | `#EDE8E0` |
| muted-foreground | `#6B665E` | `#A39C90` |
| primary (crimson) | `#BC002D` | `#E5384F` |
| primary-hover | `#9F0026` | `#F0546A` |
| primary-tint | `#FBE9EC` | `#3A1A20` |
| secondary (indigo) | `#264C73` | `#7FA0CC` |
| success | `#3F7A5A` | `#6BB38A` |
| warning | `#B7791F` | `#E0A53A` |
| destructive | `#8C1D18` | `#E26D5C` |

Rules:
- Red only for primary actions, active nav, and key numbers. Errors use the darker destructive tone plus an icon and text.
- No hardcoded hex in components, only tokens.
- Hairline borders over shadows. Radius 6px (inputs/buttons), 10px (cards).
- Motion: 150–250ms, opacity/translate only, respect `prefers-reduced-motion`. **No decorative motion in the quiz runner.**
- Verify all text/background pairs for WCAG AA (4.5:1).

**Typography:** Noto Sans (Latin), Noto Sans Bengali, optional Noto Serif for display headings. Bengali line-height about 1.7, no letter-spacing, no uppercase transforms. Tabular numbers for scores and timers. Japanese text inside quiz questions needs a Japanese font (Noto Sans JP, loaded only on quiz pages) and extra line spacing for furigana.

---

## 6. Internationalization (English + Bengali)

- Locales: `bn` (default, unprefixed URLs) and `en` (`/en/...`). Auto-detect off, so the first visit is always Bengali. Choice stored in a cookie (and on the user profile when logged in).
- Message files split by namespace: `common, nav, auth, website, courses, crm, portal, quiz, validation, errors`.
- Keys are camelCase `namespace.area.element`. No sentence concatenation, use ICU placeholders and plurals.
- Enum values (e.g. `PAYMENT_PENDING`) are stored in English and translated in the UI.
- **Admin-editable content** (all landing page copy, course titles/descriptions, teacher bio, notices, FAQ, test titles) is written by the admin in the panel and stored per locale as `{ bn, en }`; Bengali required, English optional with fallback to Bengali. Only fixed UI chrome (buttons, labels, validation messages) lives in the message files.
- **Quiz questions** are Japanese exam content and are not translated. Each question carries optional Bengali/English helper text (prompt translation, explanations).
- Formatting via Intl: `bn-BD` for dates, numbers, ৳. Decision: Latin digits in quiz timer, scores, and tables; localized digits in prose.
- CI check: every key present in both languages. Test layouts at Bengali string length.

---

## 7. Routes

**Public**
```
/                      landing
/courses               list
/courses/[slug]        detail (+ enroll CTA)
/teacher
/notices
/faq
/contact
/free-mock-test        list of free demo tests (admin can publish several)
/free-mock-test/[id]   register (name + phone or email + password) → start test
/register
/login                 phone or email + password
```

**Student portal** (`/portal`)
```
/portal                dashboard (course, schedule, Meet link, notices)
/portal/materials
/portal/tests          assigned tests
/portal/tests/[id]     instructions + quiz runner
/portal/results        history
/portal/results/[id]   result + review
/portal/profile
```

**Admin** (`/admin`)
```
/admin                 dashboard stats
/admin/leads
/admin/students        list + detail
/admin/enrollments     enrollments + payments
/admin/courses         courses + batches + materials
/admin/site-content    landing copy, teacher, FAQ, contact info (bn/en)
/admin/notices
/admin/questions       question bank + import
/admin/tests           builder + assignments
/admin/analytics       test and batch analytics
```

---

## 8. Landing page structure

1. **Hero:** headline, subline, primary CTA (enroll), secondary CTA (free mock test), WhatsApp button.
2. **Three course cards:** duration, schedule, fee, early-bird seats left, "details" link.
3. **How it works:** enroll → pay → get access → learn → mock tests.
4. **Teacher section:** photo, bio, credentials, certificate gallery.
5. **Mock test teaser:** what the test looks like, "try a free test".
6. **Student results / testimonials** (admin-managed, optional for launch).
7. **Notices / batch updates.**
8. **FAQ.**
9. **Footer:** contact, WhatsApp, social links, language switch.

Sticky mobile CTA ("Enroll" / WhatsApp). Mobile-first, since most traffic will be phones.

---

## 9. Core flows

### 9.1 Enrollment
1. Visitor submits form (name, phone, email, course, message) → `Lead` (NEW). Redirect to WhatsApp with a prefilled message.
2. Admin follows up, updates lead status.
3. **Payment happens outside the system, over WhatsApp or Messenger.** No gateway at launch.
4. Once the admin confirms payment, they create the enrollment in the CRM and record the payment (amount, method, reference note, discount applied). Marking it **VERIFIED** activates the enrollment: the student's account is created if they don't have one (or the existing account is upgraded), the welcome email goes out with login details and materials, and the lead becomes ENROLLED. The early-bird seat number is not changed automatically unless the course has the auto-decrement toggle on.
5. Student logs in with phone or email and sees their course, batch, schedule, and materials.

### 9.2 Free demo mock tests
1. Visitor opens `/free-mock-test` and sees the free tests the admin has published (more than one is allowed).
2. To start, they register with **name + phone or email + password**. This creates a real user account (role STUDENT, no enrollment yet) and a lead (source `free-test`).
3. If the phone or email already exists, they are asked to log in instead.
4. They take the test through the normal quiz runner, then see their result page with an enroll CTA.
5. Free users see only free tests in their portal. Paid courses unlock the assigned tests, materials, and Meet links.
6. They can log in later with phone or email to see their attempt history.

**Verification:**
- **Email:** when a user registers with an email, a verification link (single-use token, expires in 24 hours) is sent through the custom SMTP server. Unverified users can still log in and take tests, with a banner asking them to verify; password reset works only for a verified email.
- **Phone:** not verified in the MVP, so some numbers may be wrong. The admin can edit or merge users, and lead follow-up happens over WhatsApp.

### 9.3 Mock test lifecycle
1. Admin adds questions to the bank (single or bulk import).
2. Admin builds a test: sections, questions, per-question marks, duration, pass score.
3. Admin **assigns** it to a course/batch/students with an open and close window and max attempts.
4. Student opens the assigned test → **Start** (server creates the attempt, sets `expiresAt`, returns questions without answers).
5. Answers autosave to the server. Offline fallback in `localStorage`.
6. **Submit** or timer expiry → server grades, stores results.
7. Result page: score, pass/fail, section breakdown, review with explanations (per review policy).
8. Analytics update for student and admin.

---

## 10. Mock test system

### 10.1 Concepts
- **Type** = how the student answers. MVP: `MCQ_SINGLE`, `TRUE_FALSE`.
- **Skill** = what it tests: vocab, grammar, conversation, listening, reading, kanji.
- **Section** = how a given test groups questions.
- A test is a list of sections; each section holds any mix of questions. This supports full 50–60 question mocks, sectional tests, and topic drills with one engine.
- **Question group** = shared passage, audio clip, or poster used by several questions (reading/listening).

### 10.2 Rules
- Answer key and explanations never sent to the client during a test.
- Server-side timer (`expiresAt`). Client countdown is cosmetic. Late submits are rejected or auto-graded as expired.
- Each attempt snapshots its questions, so later edits never change old results.
- Marks derive from the questions; the total is scaled: `scaled = round(raw / max × scaleTo)` (default scale 250, configurable). Pass score and band labels are configurable per test.
- Audio comes from **external URLs** the admin pastes. The player enforces the play limit (default 2) and the admin form validates the URL and offers a "test play" button. Because the link is external, a broken or blocked link should show a clear error to the student instead of a silent failure.
- **Free tests:** any test can be marked free. Free tests are open to any logged-in user (including users with no enrollment), can be published in any number, and appear on `/free-mock-test`.
- Option shuffling optional per test. Question order fixed by default.
- Max attempts and open/close window enforced on the server.
- Review policy per test: after submit, after window closes, or never.

### 10.3 Quiz runner UI
- Top bar: test title, section name, countdown (turns red under 5 min).
- Main: question with furigana support (`<ruby>`), image or audio, options.
- Right/bottom: jump palette (answered, flagged, unanswered), flag button, previous/next, submit with confirmation.
- Calm white screen, large touch targets, keyboard shortcuts for desktop.
- Handles refresh and dropped connection by resuming the same attempt.

### 10.4 Question import
JSON (and CSV later) with the structure:
```
test → sections[] → groups[] → questions[] → options[]
```
Each question: `type, skill, tags, prompt, promptBn, imageUrl, audioUrl, marks, options[{label,text,isCorrect}], explanationBn, explanationEn`. Validate with Zod and show row-level errors before saving.

> Write or license your own questions. Do not copy competitor question content.

---

## 11. Data model (Prisma, summarized)

```
User            id, name, phone? (unique), email? (unique), passwordHash, role, locale
                emailVerifiedAt?, (at least one of phone/email required; login accepts either)
Lead            id, name, phone, email, courseId?, source, status, notes, followUpAt
Course          id, slug*, title{bn,en}, description{bn,en}, durationMonths, fee,
                discountFee?, earlyBirdSeatsLeft? (admin-set display number), autoDecrementSeats (default false),
                scheduleText{bn,en}, startInfo{bn,en}?, demoVideoUrl?,
                whatsappGroupUrl?, isPublished
Batch           id, courseId, name, startDate, meetLink?, seatLimit?, isActive   (optional per course)
Enrollment      id, userId, courseId, batchId? (optional), status, createdAt
Payment         id, enrollmentId, amount, method, note? (e.g. WhatsApp reference),
                discountApplied?, status (PENDING|VERIFIED|REJECTED), verifiedAt?
                (recorded by admin; no gateway fields at launch)
Material        id, courseId, title, url, type (PDF|RECORDING|LINK), order
Notice          id, title{bn,en}, body{bn,en}, publishedAt
SiteContent     key* (e.g. hero, teacher, faq, contact), value{bn,en}(json), updatedAt
                (drives all landing page copy, edited in /admin/site-content)

QuestionGroup   id, kind (PASSAGE|AUDIO|POSTER), passage?, mediaUrl?, playLimit?, transcripts
Question        id, type, skill, difficulty, tags[], groupId?, prompt, promptBn?,
                imageUrl?, audioUrl?, content(json), answerKey(json),
                explanation(json), defaultMarks, status
Test            id, title{bn,en}, kind, durationMin, scaleTo (default 250), passScore? (default 200),
                bands(json), shuffleOptions, review, isFree, status
TestSection     id, testId, title, order, skill?, instructions?
TestQuestion    id, sectionId, questionId, order, marks?
Assignment      id, testId, courseId?, batchId?, userId?, isPublic, opensAt,
                closesAt?, maxAttempts
Attempt         id, testId, assignmentId?, userId (always set, free users have accounts),
                attemptNo, status, startedAt, expiresAt, submittedAt?,
                rawScore, maxScore, scaledScore, passed, timeSpentSec,
                sectionStats(json), skillStats(json), tagStats(json)
AttemptItem     id, attemptId, questionId, sectionId, order, marks, skill, tags[],
                snapshot(json), response(json), isCorrect, awarded, timeSpentMs, flagged
```

Indexes: `Attempt(userId, submittedAt)`, `Attempt(testId)`, `AttemptItem(questionId)`, `User(phone)`.

---

## 12. Analytics

**Student dashboard**
- Score trend across attempts vs. pass line.
- Section/skill breakdown.
- Weak tags (e.g. "particles 42%").
- Attempt history with review links.

**Admin dashboard**
- Active students, new leads, revenue (verified payments), enrollment counts per course and batch.
- Per test: attempts, average score, pass rate, score distribution.
- Students who have not attempted an assigned test.
- Item analysis: percentage correct and average time per question, most-missed questions.

All derived from `Attempt` and `AttemptItem` (skill and tags are denormalized for fast queries).

---

## 13. API outline

```
POST   /api/leads                         public enroll form
POST   /api/auth/register                 name + phone or email + password (also used by free-test signup)
POST   /api/auth/verify-email             token from the SMTP email
POST   /api/auth/resend-verification      rate-limited
GET    /api/free-tests                    published free tests
POST   /api/tests/:id/start               create attempt, return questions (no keys)
PATCH  /api/attempts/:id/answer           autosave one answer
POST   /api/attempts/:id/submit           grade and store
GET    /api/attempts/:id/result           score + review (policy-gated)
GET    /api/analytics/student/:id
GET    /api/analytics/test/:id            admin
POST   /api/admin/payments/:id/verify     creates account, sends email
POST   /api/admin/questions/import
```

Use server actions or route handlers; validate every input with Zod; check role and ownership on every route (a student can only read their own attempts).

---

## 14. Security and quality

- Hash passwords (argon2/bcrypt), rate-limit login and the guest-test endpoint.
- Authorization on every admin route and every attempt route.
- Sanitize question HTML/ruby markup before rendering.
- Store uploads (audio, images, PDFs) in object storage, not the database.
- Backups for Postgres; seed script for the three courses and a sample test.
- Accessibility: keyboard navigation, visible focus, semantic HTML, AA contrast.

---

## 15. Milestones

| # | Milestone | Deliverables |
|---|---|---|
| 1 | Foundation | Repo, Prisma schema, auth (phone or email login, SMTP email verification) + roles, design tokens for **light and dark**, theme switcher, i18n (bn/en), layout shells |
| 2 | Public website | Landing, courses, course detail, teacher, notices, FAQ, contact, enroll form → leads, all copy read from `SiteContent` |
| 3 | Admin CRM | Leads list, courses/batches/materials CRUD, site content editor, enrollments + payments recorded by admin → account + email |
| 4 | Student portal | Login, dashboard, materials, notices, profile |
| 5 | Question bank + test builder | Question CRUD, JSON import, builder, assignments |
| 6 | Quiz engine | Start/autosave/submit, graders, timer, palette, audio guard, results + review |
| 7 | Analytics + free tests | Student and admin analytics, free demo test funnel (register → test → result → enroll CTA) |
| 8 | Polish and launch | Accessibility pass, mobile pass, translation review, seed content, deploy |

Estimated order of risk: milestone 6 is the hardest, so build the engine early with a hardcoded test and expand.

---

## 16. Acceptance checklist

- [ ] First visit renders in Bengali; switching to English persists across reloads.
- [ ] Enroll form creates a lead and opens WhatsApp with the right course.
- [ ] Verifying a payment creates the account and sends the welcome email.
- [ ] A course can be published and enrolled into with no batch; adding a batch later works.
- [ ] Admin can edit the early-bird seat number at any time and it shows on the course card and page.
- [ ] Registering with an email sends a verification link through the SMTP server; the link works once and expires.
- [ ] A visitor can register with phone only or email only, and log in with either.
- [ ] A free-test visitor becomes a user plus a lead; a duplicate phone/email is told to log in.
- [ ] Admin can publish more than one free test; free users see only free tests.
- [ ] Admin can edit all landing page copy in Bengali and English without a code change.
- [ ] Light and dark themes both work on every page, persist across reloads, and show no flash on load.
- [ ] A broken audio link shows a clear message, and the play limit is enforced.
- [ ] Admin can create a 50–60 question test with mixed sections and assign it to a batch.
- [ ] Student cannot see answers during the test (check network responses).
- [ ] Timer expiry auto-submits; refresh resumes the attempt; max attempts enforced.
- [ ] Results saved; student and admin analytics show the attempt.
- [ ] Editing a question does not change a past attempt.
- [ ] All pages usable at 360px width; no horizontal overflow.
- [ ] Contrast and keyboard checks pass on the quiz and admin tables.

---

## 17. Decisions (resolved)

| # | Question | Decision |
|---|---|---|
| 1 | Payment flow at launch | Handled outside the system over WhatsApp or Messenger. Admin records the payment and activates the enrollment. Gateway later. |
| 2 | Free demo test sign-up | Name plus phone or email (plus password). Creates a real user and a lead. Login works with phone or email. |
| 3 | Who writes copy and questions | The admin, through the admin panel. Landing copy, courses, notices, FAQ, and questions are all editable. Admin can publish several free demo tests. |
| 4 | Listening audio | Supplied as external links, pasted by the admin. |
| 5 | Dark mode | Included in the MVP. |
| 6 | JFT-Basic format | Proceed with the assumed format: 4 sections, 60 minutes, scaled to 250, pass score 200. All of it is configurable per test, so it can be corrected later without code changes. |
| 7 | External audio links | Keep external links for now; moving audio to own storage is a possible later step. |
| 8 | Verification | No phone verification. Email verification through a custom SMTP server. |
| 9 | Early-bird seats | An admin-controlled number, editable any time. Optional auto-decrement toggle, off by default. |
| 10 | Batches and dates | Batches are optional. The admin sets batches and dates as needed. |

## 18. Remaining notes

- External audio links can break or be blocked. The player shows a clear error, and the admin can fix the link in the question editor.
- Custom SMTP needs SPF, DKIM, and DMARC set up on the sending domain, or verification emails may land in spam. Test with Gmail, Outlook, and a Bangladeshi provider before launch.
- Unverified phone numbers mean lead data may be inaccurate. The admin can edit or merge users.
- Course pages must read sensibly with no batch: show the schedule text and the start-date note the admin enters.
