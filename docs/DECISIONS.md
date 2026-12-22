# PlacePath — Decision Log

Major decisions, options considered, why, date, who decided, current status.
Sources: `RULES.md`, `DESIGN.md`, DESIGN-STATUS.md, GROW build plans A–D,
git history. Where rationale is not recorded anywhere, this file says so —
nothing here is invented. "Deep lock" = Deep decided; "delegated" = Muse
chose inside locked rules; "planned" = researched, **not built**.

## Product & stack

### Modular monolith: Express + Next.js + Drizzle + Neon (19 Dec 2026, Deep lock)
Options: microservices vs monolith; ORMs; Postgres hosts. Chosen: TypeScript
everywhere, Express 5 modular monolith (feature folders), Next.js App
Router, Drizzle (readable SQL, plain-SQL migrations), Neon Postgres, Zod
shared schemas, Turborepo + pnpm. Why (RULES.md): simple, well-known, one
language, shared types. Status: **active**.

### Student-simple code (19 Dec 2026, Deep lock)
Inline handler checks, explicit per-field ifs, broken DB chains, short
casual English comments, no advanced extras — "could a college student
explain this file?" Status: **active** (RULES.md §4).

### 0 decisions alone (18–19 Dec 2026, Deep lock)
Muse takes no product/architecture/scope decisions alone: compare options,
Deep selects, then lock. Small choices inside locked rules may be delegated.
Plan first → confirm → one step → proof (tests/curl/screenshots) → commit,
with committed-vs-pushed stated. Status: **active**.

### Roles and invite matrix (19 Dec 2026, Deep lock)
STUDENT / COLLEGE_DEPARTMENT / COMPANY + exactly one seed-only SUPER_ADMIN.
Super admin invites dept+company; dept invites company only; public signup
is student-only. Why: rationale not recorded beyond the matrix itself.
Status: **active**.

### Tenancy absolute, cross-tenant = 404 (19 Dec 2026, Deep lock)
Every query scoped by college/company/owner; another tenant's row is 404,
never leaked. Status: **active**.

### Student verification SKIP (19 Dec 2026, Deep lock)
Options: verified-academics-only eligibility vs entered values count.
Chosen: entered values count; verification rows are record-only. Why:
verification plan deferred ("skipped for now by Deep's call", RULES.md).
Status: **active**; note no engine flag exists — re-enabling is build work.

### Excluded security extras (19 Dec 2026, Deep lock)
No lockout, OTP attempt blocking, resend cooldown, refresh-token reuse
kill, or rate limiting. Migration 0002 dropped the lockout columns.
Why: keep it student-simple; add later only if needed. Status: **active**.

### Temp passwords for imports (20 Dec 2026, delegated inside import plan)
10-char temp password, 7-day expiry, forced change, one-time credentials
CSV. Status: **active**, but change-password flow was never built
(KNOWN-LIMITS.md) — the lock's second half is incomplete.

## Design

### Astryx + Clay over shadcn/old UI (20 Dec 2026, Deep lock)
Options explored live: 18 style directions (fresh → pop → clay among them),
old Astryx shell UI. Chosen: Astryx components + Clay design language
(puffy shadows, pastel meaning tints, floating sidebar), style switcher
kept as rollback (`?style=`). Why: Deep's taste — modern, clean,
professional, human touch, no AI vibe; clean flat over decorative premium
polish. Status: **active** for student pages; dept/company still old UI.

### Outfit body font lock (21 Dec 2026, Deep lock)
Options: Inter (Figma frames) vs Outfit, A/B screenshots shown. Chosen:
Outfit body + Fredoka headings in code, deliberate deviation from Figma
Inter. Status: **active**.

### Code-from-design direction flip (21 Dec 2026, Deep lock)
First direction was code→Figma replication (10 frames in student-team file).
Deep corrected: original Figma Student Hi-fi is the design source, code is
built from it same-to-same, values from node data not screenshots. Login
(not in design) designed in code by Muse on Deep's word. Status: **active**;
8 designer frames still pending code.

### Screensize undo + backup branch (21 Dec 2026, Deep lock)
Responsive + density passes (narrower rail, compact stats, deadlines card,
sidebar tiers) were built, then Deep ordered full undo: "feels off" — Clay
puffiness/air is core character; more info yes, smaller/flatter no.
Middle-path preserved on branch `backup/middlepath-141f725`. Status:
**active** (prod = pre-screensize shell; restore is Deep's pending call).

### Deadlines card (21–22 Dec 2026, pending)
Home deadlines card + 6 glance rows exist in Figma and on the backup branch,
not in prod code. Options: adopt in code / remove from Figma / leave.
Blocks Designer Pack v3 send. Status: **parked, Deep's decision**.

### Design freeze + no-AI-perfect rule (22 Dec 2026, Deep lock)
"Don't touch design for now." And: every feature must work perfectly
without AI; AI is an optional accelerator, AI_BUSY never breaks a feature.
Status: **active** — governs all new builds.

### Input padding / panel fit rules (21 Dec 2026, Deep locks)
Inputs 14px x-padding (text, placeholders, chevrons); full-height panels
fit screen bottom. Status: **active** (Figma + code profile/login).

## AI

### Groq primary + Gemini fallback (20 Dec 2026, delegated)
Options: Ollama cloud/local (original), Groq, Gemini. Chosen: Groq
`openai/gpt-oss-120b` primary (free, fast), Gemini via fallback middleware
when key present, Ollama/fake still switchable by env. Status: **active**;
Gemini key not yet set in Vercel, and the reported Groq free-tier cut
(10 RPM/100 req/day, unverified for Deep's org) makes the key urgent.

### Deterministic ATS score, AI explains (20 Dec 2026, delegated)
Options: LLM-scored vs deterministic components + LLM analysis. Chosen:
code owns the number (skills/sections/quantified/contact/length), LLM
writes verdict/fixes via harvested tool args, `[add number]` placeholders
instead of invented metrics. Research later confirmed LLM judges add
nothing over deterministic/embeddings for scoring. Status: **active**.

### English-only mock interview (20 Dec 2026, Deep lock)
One question at a time, full feedback report. Why: rationale not recorded.
Status: **active**.

### pdfmake for resume PDF (20 Dec 2026, delegated)
Options: pdfmake vs Puppeteer/Chromium vs react-pdf vs LaTeX/Typst.
Chosen: pdfmake (declarative JSON is agent-friendly, pure JS on Vercel,
real ATS text layer), pinned 0.2.20 for the Vercel CJS runtime. Research
(22 Dec) re-confirmed: stay, upgrade to 0.3.x later; Typst-WASM is the
later premium move. Status: **active**.

### Demo scenario students (21 Dec 2026, Deep lock)
Three seeded scenario students (fresh/rounds/offer) + placed student,
listed on the login page with tap-to-fill, public demo password. Why:
every state demoable without manual setup. Status: **active**; dates
anchored to Dec 2026, seed not standalone (KNOWN-LIMITS.md).

## Ops

### Prebuilt deploy path (21 Dec 2026, delegated after incident)
Server-side `vercel deploy --prod` served a stale chunk; local
`vercel build --prod` → `deploy --prebuilt --prod` → `promote` if alias lags
is the locked path. Rollback = Vercel rollback/promote; old versions kept.
Status: **active**.

### GitHub App push, never token paste (20 Dec 2026, Deep lock)
Pushes via Muse GitHub App snapshot only. Secrets never pasted in chat;
a pasted secret is not used and rotation is asked. Status: **active**;
revoke/rotate cleanup still unconfirmed (KNOWN-LIMITS.md).

### Screenshot gate (19 Dec 2026, Deep lock)
UI screenshots first, push/deploy only after Deep's OK. Values from Figma
node data, screenshots for comparison. Status: **active**.

## GROW research choices — planned, NOT built (22 Dec 2026)

From build plans A–D (161+ sources). None of this is in code yet.

- **D before C order (Deep, 22 Dec):** Resources before Quiz/Skill-Gap,
  because D's taxonomy/topic spine is C's prerequisite. Status: **planned**.
- **Shared spine first (recommended, Deep to confirm):** topic graph
  (~35 topics) + skill taxonomy/aliases + BKT mastery + ts-fsrs + pgvector
  underpins Prepare/Study Plan/Mock/Quiz. Status: **planned**.
- **BKT + Elo, not IRT (plan C):** BKT per topic (honest mastery
  probability, O(1), no fitting), Elo per item/question difficulty; IRT/CAT
  rejected (needs calibration volume, assumes stable ability). **Planned.**
- **ts-fsrs for spaced repetition (plans B/C/D + Prepare/Study research):**
  MIT, native TS; pin v5.x if Vercel Node <24. Replaces fixed Day-1/3/7
  revision; gap scales with days-to-deadline. **Planned.**
- **pgvector on Neon (plans B/D):** question-bank RAG + semantic resource
  search; SQL filter first, vector rank second. **Planned.**
- **Wilson ranking for resources (plan D):** Wilson lower bound on helpful
  votes beats net score/average/engagement/editorial-only. **Planned.**
- **Workflow, not true multi-agent (plan B):** planner/interviewer/
  evaluator/coach as named roles in one workflow (~10–12 requests/session)
  over true multi-agent (~15× tokens, poor fit for shared-context
  real-time). Rubric judge with verbatim evidence + hard caps. **Planned.**
- **Deterministic core, AI proposes/explains (all plans):** LLM never owns
  calendar maths, scores, or schedules; human approval gates on resume
  edits, quiz questions, resource tagging. Aligns with the no-AI rule.
  **Planned** as the build standard.
- **Parked features:** AI Import Agent, resume-agent streaming,
  dept/company Clay conversion (audit first), dark-mode toggle, ImageKit
  storage, audit Phase 2 (F-014…F-022). Status: **parked**.
