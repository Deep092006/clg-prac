# 🗺️ PlacePath — Roadmap

**Where PlacePath goes next: production hardening, onboarding polish, the GROW next-level AI features, design completion, and security cleanup.**

> **📌 TL;DR**
> - ✅ **Live today:** full placement loop (student/department/company), 4 AI features + Prepare, 40 tables / 105 routes / 36 pages / 186 tests.
> - 🔜 **Next:** real email (Resend), background jobs, persistent file storage, invite + imported-student onboarding polish.
> - 🚀 **Then:** GROW next-level features A–D on a shared topic/skill spine — planned, not built yet.
> - 🎨 **Design:** 8 student pages to rebuild from designer frames — frozen by Deep until reopened.
> - Every item notes what exists today in one honest line. Nothing planned is claimed as built.

**Related docs:** [README.md](README.md) · [ARCHITECTURE.md](ARCHITECTURE.md) · [BUSINESS-RULES.md](BUSINESS-RULES.md) · [AI-FEATURES.md](AI-FEATURES.md) · [FRONTEND.md](FRONTEND.md) · [DECISIONS.md](DECISIONS.md)

---

## 🧭 Roadmap at a Glance

```mermaid
flowchart TD
    NOW["✅ Live today<br/>Placement loop + 4 AI features + Prepare"]
    P1["🔜 Phase 1 — Production hardening<br/>Resend mailer · background jobs/cron<br/>persistent file storage · Gemini key"]
    P2["🔜 Phase 2 — Onboarding polish<br/>Invite flow · imported-student flow<br/>consent enforcement · seed/data polish"]
    P3["🚀 Phase 3 — GROW next level (planned)<br/>Shared spine → D Resources → C Quiz & Skill Gap<br/>A Resume Builder v2 · B AI Interview"]
    P4["🎨 Phase 4 — Design completion<br/>8 pages from designer frames<br/>(frozen until Deep reopens)"]
    SEC["🔐 Security cleanup<br/>Revoke/rotate checklist — owner: Deep"]
    NOW --> P1 --> P2 --> P3
    NOW --> P4
    NOW --> SEC
```

**How items are prioritised**

```mermaid
flowchart TD
    A["New improvement idea"]
    A --> B{"Blocks real onboarding?"}
    B -->|"Yes"| C["Phase 1/2 — do before real users"]
    B -->|"No"| D{"Wrong data or access risk?"}
    D -->|"Yes"| E["Fix soon, note workaround"]
    D -->|"No"| F["Cleanup / docs / polish"]
    C --> G["Update this roadmap after shipping"]
    E --> G
    F --> G
```

---

## 🔜 Phase 1 — Production Hardening

### 📧 1.1 Mailer integration (Resend)

- **Planned:** wire Resend as the primary mailer (Gmail SMTP backup per `RULES.md` stack table), so OTP codes, invite links, password resets, and temp passwords reach real inboxes.
- **Today:** `lib/mailer.ts` logs to the terminal only; no Resend/SMTP code or mail dependency exists yet.

### ⏰ 1.2 Background jobs / cron

- **Planned:** run the 60-second job loop in production (Vercel cron or equivalent): drive auto-close at deadline, offer auto-expire at expiry.
- **Today:** `lib/jobs.ts` exists and is imported in `server.ts`, but `startJobs()` is never called and the Vercel entry has no cron — deadlines/expiry are still enforced at apply/accept time, but statuses don't flip on their own (a dept can even extend an already-expired offer).

### 🗄️ 1.3 Persistent file storage

- **Planned:** move resume/file bytes to object storage (ImageKit or similar) so uploads survive instance recycles.
- **Today:** bytes live on `/tmp` (Vercel-ephemeral) — DB rows survive, but downloads can 500, ZIP export skips missing files, and the one-time credentials CSV can vanish before download.

### 🤖 1.4 AI provider headroom

- **Planned:** set `GEMINI_API_KEY` in the Vercel dashboard (never pasted in chat) so the Gemini fallback model is live; verify the Groq free-tier ceiling in the console.
- **Today:** Groq free tier was reported cut to 10 RPM / 100 req/day (unverified for Deep's org), and without the Gemini key there is no fallback model.

### ⚙️ 1.5 Platform polish

| Improvement | Today |
|---|---|
| Git auto-deploy / CI (GitHub Actions) | Deploys are manual prebuilt CLI; no workflow in repo yet — runbook in [README.md](README.md) |
| Multi-origin CORS | Single-origin allowlist (`CORS_ORIGIN`) |
| Pagination on list endpoints | Lists return everything; audit list capped at 100 |
| Query optimisation (N+1) | N+1 patterns in dept drive list, dashboards, plan view, import confirm |
| DB transactions | Multi-write flows (apply, accept-offer cascade, import confirm, shortlist) are not atomic yet; runtime uses the Neon HTTP driver |

---

## 🔜 Phase 2 — Onboarding & Enforcement Polish

### ✉️ 2.1 Invite flow polish

- **Planned:** point the admin and dept-companies invite forms at the backend route so department/company onboarding works end-to-end from the UI, paired with the Resend mailer (§1.1).
- **Today:** both pages post to `/auth/invite`; the backend route is `/auth/invitations`, so UI invites 404.

### 🎓 2.2 Imported-student onboarding flow

- **Planned:** a change-password endpoint + UI, consent rows on import, and frontend handling of `must_change_password`, so bulk-imported students land in a clean first-login flow.
- **Today:** the temp-password gate blocks imported students, no change-password flow exists, they have no consent rows, and only a forgot-password reset clears the flag (OTP mail is console-only until §1.1).

### 🔒 2.3 Consent enforcement hardening

- **Planned:** check DRIVE_SHARE consent at company view / download / export points, narrow company file access to the application resume, and audit-log file downloads.
- **Today:** consent rows are written per apply but never checked (access is status/tenancy based); a company can download any file owned by an applied student, dept any own-college file, and downloads aren't audit-logged.

### 🧩 2.4 Feature edge-case polish

| Area | Planned improvement | Today |
|---|---|---|
| Resume Builder | `AI_BUSY` failure path like Mock/Study Plan (503) / ATS (saved BUSY report) | AI failure returns raw 500 and can leave an orphan draft |
| Apply | Idempotency check before deadline/status checks | Re-click after close errors instead of returning the existing application |
| Withdraw | Block withdraw from `OFFERED` / `DECLINED` | Allowed; an ISSUED offer row can be left behind |
| Placement lock | Accepted student can't apply to new drives | `ACCEPTED` student can apply again |
| Opt-out | Enforce `placement_opt_out` | Stored + exposed, unenforced |
| Rounds | Round ordering enforcement | Round results have no ordering |
| Offers | Enforce paperwork deadline | Display-only |
| Study Plan | Enforce requested days/hours in `save_plan` | Prompt-enforced only |
| Mock Interview | Answered-count stays exact after a mid-turn `AI_BUSY` | Count can inflate on retry |
| ATS Checker | General check without profile skills scores fairly | Score caps at 60 |
| Signup | Re-signup with a `PENDING_VERIFICATION` email updates name/password/college | New values ignored; OTP re-sent for the old account |
| Signup | Email lookup scoped per college | Lookup is global, not per-college |
| Accounts | `DISABLED` accounts stay disabled through signup/OTP | Signup + OTP can reactivate; verify has no status check |

### 🌱 2.5 Seed & data polish

- **Planned:** fix Prepare `is_free` seeding, make the demo-student seed self-contained, refresh scenario dates, clean test-data pollution from the demo college, regenerate the stored ATS demo report.
- **Today:** `is_free` is always false; demo-student seed needs drives no seed creates; scenario dates anchor to Dec 2026; resume-agent `downloadPath` misses the `/api/v1` prefix; timestamped Acme companies/drives from test runs sit in the demo college; one stored ATS report contains `"[object Object]"`; test-isolation notes (`prepare.test` leftover row, terms-version) are in [README.md](README.md); seed detail in [FRONTEND.md](FRONTEND.md) §7.

### 🖥️ 2.6 Sidebar fit at 1366×660

- **Planned:** restore the screensize fix so the student nav fits Deep's viewport without a half-cut row — Deep's pending decision.
- **Today:** nav scrolls at 1366×660 on the pre-screensize shell; the fix is preserved on branch `backup/middlepath-141f725` — see [DECISIONS.md](DECISIONS.md).

---

## 🚀 Phase 3 — GROW Next Level (Planned, Not Built)

Research complete (5 feature reports, 161 sources; 4 strict build plans A–D). ❌ None of this is in code yet. Choices logged in [DECISIONS.md](DECISIONS.md) §8.

**Shared spine first (recommended, Deep to confirm)** — underpins Prepare / Study Plan / Mock / Quiz:

- Topic graph (~35 topics) + skill taxonomy/aliases
- BKT mastery tracking + ts-fsrs spaced repetition
- pgvector on Neon (question-bank RAG, semantic resource search; SQL filter first, vector rank second)
- Deterministic core, AI proposes/explains — LLM never owns calendar maths, scores, or schedules
- Human approval gates: resume edits, quiz questions, resource tagging
- Aligns with the no-AI-perfect rule: every feature passes its "done when" test with AI off

| Plan | Feature | Planned shape |
|---|---|---|
| **A** | Resume Builder v2 | Next-level builder on the spine (taxonomy-aware bullets, approval-gated edits) |
| **B** | AI Interview | Planner / interviewer / evaluator / coach as named roles in one workflow (~10–12 requests/session, not true multi-agent); rubric judge with verbatim evidence + hard caps; ts-fsrs revision |
| **C** | Quiz & Skill Gap | BKT per topic (honest mastery probability, O(1)) + Elo per item difficulty; IRT/CAT rejected (needs calibration volume); ts-fsrs replaces fixed Day-1/3/7 revision |
| **D** | Resources | Wilson lower-bound ranking on helpful votes (beats net score / average / editorial-only); pgvector semantic search |

- **Order:** D before C (Deep, 22 Dec) — D's taxonomy/topic spine is C's prerequisite. Spine-vs-Section-B-first is Deep's pending decision.
- **Parked:** AI Import Agent · resume-agent streaming · dept/company Clay conversion (audit first) · dark-mode toggle · ImageKit storage (see §1.3) · Audit Phase 2 (F-014…F-022).

---

## 🎨 Phase 4 — Design Completion (Frozen)

- **Status:** design is **frozen by Deep** (22 Dec 2026) — "don't touch design for now."
- **Direction lock:** code builds same-to-same from the original Figma Student Hi-fi, values from node data; body font Outfit, headings Fredoka.
- **Live from designer frames:** Student Home, ATS Checker, Mock Interview, Application Details, Drive Detail, Offers (+ Clay Login designed in code).
- **Planned when reopened — 8 pages to rebuild from frames:**

| Page | Figma frame |
|---|---|
| Drives | `70:2` |
| Applications | `70:1358` |
| Prepare | `70:988` |
| Study Plan | `70:2171` |
| Resume Builder | `71:1534` |
| Resumes | `70:5488` |
| Profile | `71:436` |
| Notifications | `70:6671` |

- **Today:** those 8 pages run on earlier Astryx + Clay styling; dept/company pages are on the old UI; the Home deadlines card + 6 glance rows exist in Figma only (adopt-or-remove is Deep's pending decision, backup on `backup/middlepath-141f725`).
- Detail: [FRONTEND.md](FRONTEND.md) §3 · [DECISIONS.md](DECISIONS.md) §5.

---

## 🧹 Code Health & Docs Alignment

### Dead code / duplication to clean

| Item | Note |
|---|---|
| `startJobs` | Unused until §1.2 lands |
| `REFRESH_SECRET` | Read by code, unused |
| `studentImportFields` / `roundImportFields` | Exported, never imported |
| `previousActive` query | Unused, in study-plan generate |
| Dept `companyRoutes` | Mounted twice in `app.ts`; second mount unreachable |
| `export default router` | Mid-file in `studentRoutes.ts` |
| Company round-result | Duplicates `applyRoundResult` |
| `ui.tsx` vs `astryx-ui.tsx` | Duplicate UI kits (dept/company vs student) |
| 17 non-Clay style variants | Shipped, reachable only via `?style=` |
| `@langchain/openai` | Dependency unused |
| Stale comments | `llm.ts` "ollama everywhere"; style-context branch name |

### Docs to sync (`RULES.md`, `DESIGN.md` at repo root)

| Doc says | Code reality today |
|---|---|
| Email: Resend primary, Gmail SMTP backup | Mailer is console-only until §1.1 |
| CI: GitHub Actions | No workflow in repo yet (§1.5) |
| Frontend: 27 routes | Now 36 — [FRONTEND.md](FRONTEND.md) |
| Next: Phase 5/6 | Both built |
| DB schema section | Documents only early tables; imports/AI/prepare/offers are prose-only |
| Neon websocket pool, supports transactions | Code uses Neon HTTP driver |
| Node 22 + bcrypt | Package: Node 24.x, uses `bcryptjs` |
| `college_id` on every tenant table | 23 of 40 tables inherit tenancy via parent instead |
| Rule 4: verification "engine flag" | No flag exists; student verification is SKIP (Deep lock) |
| Rule 7: consent gates sharing | Consent written; enforcement planned in §2.3 |
| Rule 11: resume always required | Only when `drive.resumeRequired` |
| Rule 12: college-configurable offer policy | No config exists yet |
| Rule 13: every sensitive action audit-logged | Partial coverage — [BUSINESS-RULES.md](BUSINESS-RULES.md) |
| Rule 15: temp password force-change | Gate exists; change flow planned in §2.2 |
| Pages never call axios directly | Several pages use `api` directly (blobs) |
| Same schemas validate frontend forms | Forms are largely hand-validated |
| DESIGN.md scope | Dept/company UI is not Clay/Astryx yet (Phase 4) |

---

## 🔐 Security Cleanup Checklist

- Owner: Deep. Status: all items **unconfirmed**.
- Pushes go through the GitHub App only. See [DECISIONS.md](DECISIONS.md).

- [ ] Revoke chat-pasted GitHub tokens
- [ ] Rotate Neon password
- [ ] Rotate Ollama/Groq keys
- [ ] Delete/rotate temp Resend key
- [ ] Rotate pasted Gemini key
- [ ] Set `GEMINI_API_KEY` in Vercel dashboard — never paste it in chat
- [ ] Confirm `ACCESS_SECRET` is set everywhere (JWT code has a dev fallback secret if unset)

---

## ✅ Recently Shipped (for context)

- Full student loop live + prod-verified: drives, eligibility in words, consent + frozen snapshot apply, rounds, offers, notifications.
- 4 AI features live: Resume Builder, ATS Checker (deterministic score), Mock Interview, Study Plan + Prepare library.
- Department operations: bulk shortlist/reject, imports with preview/confirm, XLSX/ZIP exports, audit log, dashboard.
- Company portal with absolute tenancy (cross-tenant = 404).
- Student UI rebuilt same-to-same from Figma frames for Home, ATS, Mock, Application Details, Drive Detail, Offers + Clay Login.
- Verified counts: **40 tables · 105 routes · 36 pages · 186 tests** — see [README.md](README.md).
