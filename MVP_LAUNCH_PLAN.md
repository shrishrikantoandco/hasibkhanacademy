# MVP Launch Plan & Tracker

Project: Hasib Khan Academy (Next.js 16 + Prisma/PostgreSQL + NextAuth v5 + Firebase + next-intl)

## MVP Goals
- Student authentication (register, verify, login, reset)
- Enrolled course management (admin + student views, access gating)
- Mock tests + course materials delivery
- Dedicated mock test layout with full test functionality
- Success stories (public + admin)
- Lead management (capture, track, convert)

---

## Phase 1 — Auth & Security Foundation (Week 1)
- [x] Password reset flow (request + reset endpoints, token expiry)
- [ ] Email verification enforcement before portal access
- [ ] RBAC middleware for `/api/admin/*` and `/portal/*`
- [ ] Rate limiting on auth/register, leads, cbt start-guest
- [ ] Remove `.env` from git; update `.gitignore`
- [ ] Session refresh / remember-me handling
- [ ] Firebase auth context wired to portal gating

## Phase 2 — Enrollment & Course Access (Week 2)
- [x] Enrollment CRUD API (admin): create, update, revoke
- [x] Student "my enrollments" endpoint
- [ ] Access guard middleware for enrolled-only content
- [ ] Course progress model + update on test submit
- [ ] Atomic lead → user → enrollment conversion transaction
- [ ] Admin enrollments UI wired to API

## Phase 3 — Mock Test Engine (Week 3)
- [x] Attempt resume endpoint
- [x] Server-side timer persistence (expiresAt)
- [x] Retry limits per test
- [x] Review policy enforcement (AFTER_SUBMIT / AFTER_WINDOW_CLOSE / NEVER)
- [x] Result detail API with per-question breakdown
- [x] Dedicated mock test layout (fullscreen, timer, auto-submit, tab-blur flag)
- [x] Anti-cheat: tab blur detection + auto-submit

## Phase 4 — Materials & Success Stories (Week 4)
- [x] Material upload/list/download API (PDF/recording/link)
- [x] Enrollment gating on materials
- [x] Success stories: delete with file cleanup
- [x] Success stories: ordering + featured flag
- [x] Success stories: public pagination
- [x] Lead management: conversion automation
- [x] Lead management: follow-up scheduling + status workflow
- [x] Lead source tracking validation

## Phase 5 — Quality & Launch (Week 5)
- [ ] Test framework setup (unit + e2e critical flows)
- [ ] CI pipeline: lint + typecheck + build
- [ ] Prisma generate in build script
- [ ] Env validation at startup
- [ ] Firebase push subscription endpoint + service worker
- [ ] Remove `.next` build artifacts from repo
- [ ] Final smoke test of full student journey

---

## Exit Criteria
Student can: register → verify email → login → view enrolled courses → take timed mock test → view results → browse materials.
Admin can: manage leads, enrollments, content, tests, success stories.
No unguarded admin routes; all critical flows covered by tests.
EOF