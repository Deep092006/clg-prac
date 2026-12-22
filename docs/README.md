# 🎯 PlacePath — Campus Placement & Career Platform

**One platform for the full campus placement loop — students apply, departments run drives, companies hire — with AI that prepares students before the drive, built on Next.js 15 + Express 5 + Drizzle + Neon Postgres.**

![Next.js](https://img.shields.io/badge/Next.js_15-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express_5-000000?style=for-the-badge&logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/Neon_Postgres-336791?style=for-the-badge&logo=postgresql&logoColor=white)
![Drizzle](https://img.shields.io/badge/Drizzle_ORM-C5F74F?style=for-the-badge&logo=drizzle&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-3E67B1?style=for-the-badge&logo=zod&logoColor=white)
![LangChain](https://img.shields.io/badge/LangChain-1C3C3C?style=for-the-badge&logo=langchain&logoColor=white)
![Turborepo](https://img.shields.io/badge/Turborepo-EF4444?style=for-the-badge&logo=turborepo&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-F69220?style=for-the-badge&logo=pnpm&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

🌐 **Live:** [placepath-web.vercel.app](https://placepath-web.vercel.app) · API: [placepath-api.vercel.app](https://placepath-api.vercel.app)
🗺️ **What's next:** [ROADMAP.md](ROADMAP.md)

> **📌 TL;DR**
> - 🎓 Students discover drives, check eligibility in plain words, apply in one click, track rounds and offers.
> - 🏛️ College departments run the whole process: companies, drives, shortlists, rounds, offers, imports, exports.
> - 🏢 Companies get their own portal: candidates, shortlist/reject, round results.
> - 🤖 Four AI features prepare students: Resume Builder, ATS Checker, Mock Interview, Study Plan — plus a Prepare resource library.
> - 🔒 Multi-tenant by college. Cross-tenant access returns **404, never 403** — existence never leaks.

---

## 💡 What & Why

- Campus placement today runs on spreadsheets, notice boards, and WhatsApp forwards.
- Students don't know if they are eligible, or why not. Departments drown in manual tracking.
- PlacePath replaces that with one system of record for the full loop.
- Eligibility answers **in words** — "CGPA 6.5 is below 7.5" — not silent rejection.
- AI prepares the student *before* the drive: resume, ATS score, mock rounds, a day-wise study plan.
- Design rule: **every feature must work perfectly without AI.** AI accelerates; code decides.

---

## ✨ Features by Role

### 🎓 Student

- **Drive discovery** — own-college published drives with deadlines in IST and time-left.
- **Eligibility in words** — every rule passes/fails with a human reason; missing field = "not filled".
- **Skill match as a count** — "N of M listed skills", never a fake percentage, never a gate.
- **One-click apply** — idempotent: re-clicking returns your existing application, never a duplicate.
- **Consent + frozen snapshot** — you accept drive-share consent; your profile is frozen at apply time.
  - Later profile edits never rewrite what the company saw.
- **Application tracking** — full timeline: applied → shortlisted → rounds → offered → accepted.
- **Offers** — accept/decline with expiry; accepting auto-withdraws your other live applications.
- **Profile + resumes** — academics, skills, links; upload PDF resumes (magic-byte checked, 5MB cap).
- **Notifications** — in-app updates for rounds, results, and offers.
- **Prepare library** — curated resources by category (DSA, Aptitude, Core CS, SQL, Web, System Design, HR, Company), with TODO/DONE progress.

### 🏛️ College Department

- **Companies + drives** — create, publish, close, cancel (reason required), clone as a fresh draft.
- **Eligibility builder** — department, batch, CGPA, backlogs, 10th/12th %, gap years, gender criteria.
- **Live-drive edits with a paper trail** — eligibility change needs a reason, re-evaluates applicants, flags `INELIGIBLE_NOW`, never auto-rejects.
- **Deadlines extend only** — shrinking is blocked in code; every change is logged.
- **Bulk operations** — shortlist/reject up to 200 applications at once, with `{shortlisted, skipped}` counts.
- **Rounds** — create rounds, record PASS / FAIL / ABSENT results (correctable upserts).
- **Offers** — issue with package + expiry, extend, revoke; full state machine.
- **Student imports** — CSV/XLSX upload → column mapping (alias-guessed) → preview VALID/DUPLICATE/ERROR → confirm.
  - Creates accounts with temp passwords + a one-time credentials CSV download.
- **Round-results import** — match by roll number, then email, with "will change X to Y" correction preview.
- **Exports** — applicants as XLSX, resumes as ZIP (frozen resume preferred), both audit-logged.
- **Dashboard + audit log** — status counts, placements by branch, upcoming rounds, actions needed; latest 100 audit entries.
- **Masters + Prepare curation** — departments, batches, skills; manage the Prepare resource library.

### 🏢 Company

- **Own portal, own scope** — everything scoped by `company_id`; other companies' data does not exist for you.
- **Candidate lists** — full frozen snapshot per applicant; withdrawn students hidden automatically.
- **Shortlist / reject** — single-application actions; shortlisting freezes the resume version.
- **Round results** — same PASS/FAIL/ABSENT transitions as the department side.

### 🛡️ Admin (seed-only)

- Exactly one `SUPER_ADMIN`, created by seed. Nobody can create another via API.
- Invites departments and companies by college code. Invite tokens are hashed, 7-day expiry.

---

## 🤖 AI Features (Student)

All four run on LangChain agents with a provider switch — Groq primary, Gemini fallback middleware (4 retries, backoff), Ollama and a scripted `fake` provider for tests. Agent state is checkpointed in Postgres, so chats survive reloads. Detail: [AI-FEATURES.md](AI-FEATURES.md)

| Feature | What it does | Deterministic core |
|---|---|---|
| **📄 Resume Builder** | Interviewer agent asks, drafts bullets into 6 sections, generates an ATS-safe PDF (pdfmake, 3 templates) that becomes your active resume | Education/skills pre-fill from profile, section state, PDF rendering |
| **🎯 ATS Checker** | Scores your resume 0–100 against a drive's skills or your profile skills, with top fixes and weak-bullet rewrites | **Score is 100% code** — skills 40, sections 20, quantified bullets 20, contact 10, length 10. AI writes analysis only |
| **🎤 Mock Interview** | TECHNICAL / HR / MIXED, 5 or 8 questions, one at a time; report with per-question feedback, better answers, strengths, weak areas | Answered-count from checkpoint; weak areas matched to Prepare resources in code |
| **🗓️ Study Plan** | Day-wise plan (3–60 days, 1–10 hrs/day) from your skill gaps vs a target drive; chat to refine, tick tasks to sync Prepare progress | Skill gaps, resource validity (invented ids → `null`), previous plan restored on failure |
| **📚 Prepare** | Curated resource library the AI features link into — mock weak areas and study-plan tasks point at real resources | Catalog, filters, progress tracking |

- **AI failure is a designed path, not a crash:** ATS still returns its deterministic score (`aiStatus: "BUSY"`, HTTP 201); Mock returns `503 AI_BUSY` and stays open for retry; Study Plan restores your previous plan.
- **Numbers are never invented:** weak-bullet rewrites use `[add number]` placeholders.
- **Skill matching is word-boundary + alias aware:** `java` ≠ `javascript`.

---

## 🔁 How a Drive Flows

1. 🏛️ Department creates a company + drive, sets eligibility, publishes with a future deadline.
2. 🎓 Student sees the drive, reads eligibility in words, checks "N of M listed skills".
3. 🎓 Student applies with drive-share consent → profile snapshot frozen, application created.
4. 🏛️/🏢 Department or company shortlists → the student's current resume is frozen for this drive.
5. 🏛️ Rounds run; PASS moves to `IN_ROUNDS`, FAIL rejects, ABSENT is recorded without a state move.
6. 🏛️ Department issues an offer (package, expiry). Student accepts or declines.
7. ✅ Accepting auto-withdraws all other live applications and declines their open offers.
8. 📊 Every sensitive step lands in the audit log; exports reflect the frozen snapshots.

```mermaid
flowchart LR
    A["APPLIED"] --> B["SHORTLISTED<br/>resume frozen"]
    B --> C["IN_ROUNDS"]
    C --> C
    B --> D["OFFERED"]
    C --> D
    D --> E["ACCEPTED"]
    D --> F["DECLINED"]
    A --> G["REJECTED"]
    B --> G
    C --> G
    A --> H["WITHDRAWN"]
    H -->|"re-apply, fresh snapshot"| A
```

---

## 🏗️ Architecture

Turborepo + pnpm monorepo. Backend is a **modular monolith**: feature folders, one Express app, shared Zod schemas between web and API.

```mermaid
flowchart TD
    S["🎓 Student"]
    D["🏛️ College department"]
    C["🏢 Company"]
    W["apps/web<br/>Next.js 15 · React 19 · Tailwind v4 · Astryx + Clay"]
    A["apps/express<br/>Express 5 · feature folders · Zod validation"]
    SH["packages/shared<br/>@placepath/shared — Zod schemas + types"]
    DB[("Neon Postgres<br/>Drizzle ORM · 40 tables")]
    AI["AI providers<br/>Groq → Gemini fallback · Ollama · fake (tests)"]
    S --> W
    D --> W
    C --> W
    W -->|"NEXT_PUBLIC_API_URL"| A
    W -.-> SH
    A -.-> SH
    A --> DB
    A --> AI
```

- **Request lifecycle:** CORS allowlist → body/cookie parse → Zod `validate()` → auth middleware → handler → `{data: …}` envelope; errors throw `AppError` → `{error:{code,message}}`.
- **Auth:** 15-min access JWT (DB reload wins over token claims) + 7-day rotating refresh cookie (SHA-256 hash stored, revoked on signout/reset) + 6-digit OTP (hash-only, 10-min, one-time).
- **Gates:** terms/privacy re-gate students instantly when a new version publishes; temp-password gate for imported students.
- **Same app, two entries:** `src/server.ts` locally (port 4000), `api/index.ts` as the Vercel serverless entry.
- Detail: [ARCHITECTURE.md](ARCHITECTURE.md) · Tables: [DATABASE.md](DATABASE.md) · Routes: [API.md](API.md)

### 📁 Project Structure

```text
placepath-v2/
├── apps/
│   ├── web/                  # Next.js 15 frontend — 36 pages, role shells
│   │   ├── app/              #   student / dept / company / admin / auth
│   │   ├── components/       #   shell, Astryx + Clay UI kits
│   │   └── lib/              #   api client, auth context
│   └── express/              # Express 5 API — modular monolith
│       ├── src/features/     #   auth, student, department, company,
│       │                     #   resumeAgent, atsCheck, mockInterview, studyPlan
│       ├── src/lib/          #   eligibility, audit, llm, checkpointer, imports
│       ├── src/middleware/   #   auth, termsGate, validate, error
│       └── src/db/           #   14 Drizzle schema files, seeds
├── packages/
│   └── shared/               # @placepath/shared — Zod schemas + types
├── docs/                     # This documentation set
├── tests/                    # Curl test suites
├── RULES.md                  # Build rules + code style
└── DESIGN.md                 # Clay design recipe
```

---

## 🛠️ Tech Stack

| Layer | Tech |
|---|---|
| Frontend | Next.js 15 (App Router), React 19, Tailwind CSS v4, Astryx design system, Clay style |
| Backend | Express 5, TypeScript (strict, ESM/NodeNext), Zod validation |
| Database | Neon Postgres, Drizzle ORM, 19 migrations |
| AI | LangChain agents, LangGraph Postgres checkpointer, Groq (primary) + Gemini (fallback), Ollama, pdfmake |
| Auth | JWT access tokens, rotating refresh cookies, OTP, bcrypt password hashing |
| Monorepo | Turborepo + pnpm workspaces, shared schema package |
| Testing | Vitest (186 cases) + curl suites |
| Deploy | Vercel — two projects (`placepath-web`, `placepath-api`), prebuilt CLI deploys |
| Fonts | Outfit (body), Fredoka (headings), JetBrains Mono |

---

## 🧠 Engineering Highlights

- **Deterministic ATS scoring** — the 0–100 score is pure code with a published rubric; the LLM only explains. Same resume, same score, every time.
- **Consent + frozen snapshot model** — applying records drive-share consent and freezes the profile; shortlisting freezes the resume. What a company judged is exactly what stays on record.
- **Absolute tenancy, 404 not 403** — cross-college or cross-company access returns a resource-specific 404. Existence never leaks; malformed UUIDs get the same 404.
- **Idempotent apply** — one application row per student + drive; re-clicks return the existing application (`200`), re-apply after withdraw reuses the row with a fresh snapshot.
- **Eligibility in words** — a pure function returns a pass/fail reason per rule; skill match is an honest "N of M" count that never gates applying.
- **Append-only audit log** — shortlists, rejects, round results, offers, exports, imports, and credentials downloads are recorded with actor, target, and JSON details.
- **No-AI-perfect rule** — every feature must work perfectly without AI; AI is an accelerator with designed failure paths (`AI_BUSY`, score-always-lands, plan restore).
- **Provider-agnostic AI layer** — one env switch (`fake` / `groq` / `gemini` / `ollama-*`), retry + fallback middleware on every agent, scripted fake models so AI features are testable offline.
- **Shared contracts** — one Zod schema package validates both the API and the frontend forms; no drift between client and server shapes.
- **Deadline integrity** — deadlines extend only, eligibility edits on live drives need a reason and trigger re-evaluation, accept-offer cascades withdraw everything else.

---

## 📊 By the Numbers

Verified from source, 22 Dec 2026:

| Item | Count |
|---|---:|
| Drizzle tables | 40 |
| Columns / foreign keys | 322 / 85 |
| CHECK constraints | 25 |
| Unique API routes | 105 |
| Frontend pages / layouts | 36 / 5 |
| Test files / test cases | 16 / 186 |
| Migrations | 19 (`0000`–`0018`) |
| AI features | 4 (+ Prepare library) |
| Roles | 4 (Student, Department, Company, Super Admin) |

---

## 🗄️ Database Schema (Summary)

40 tables across 10 domains — full detail in [DATABASE.md](DATABASE.md):

| Domain | Holds |
|---|---|
| Auth & tenancy | Colleges, users, refresh tokens, invitations, OTPs |
| Consents | Versioned consent texts + per-user consent rows |
| Masters | Departments, batches, skills |
| Profile | Student profiles, field verifications |
| Companies & drives | Companies, drives, rounds, drive change log |
| Applications & files | Applications (frozen snapshot), timeline events, uploaded files |
| Operations | Offers, notifications, audit logs |
| Imports | Import jobs + per-row VALID/DUPLICATE/ERROR results |
| AI features | Resume drafts/sections, ATS reports, mock interviews, study plans |
| Prepare | Resource catalog + per-student progress |

- Conventions: UUIDv7 primary keys generated in app code, `timestamptz` everywhere, money/percentages as `numeric` (never float), hashes only for passwords/OTP/tokens.
- Only 17 tables carry `college_id` directly; child and AI tables inherit tenancy through their parent row.

## 🔌 API (Summary)

Base path `/api/v1` (except `/health`). Success `{data: …}`, errors `{error:{code,message}}`. Full reference: [API.md](API.md)

| Section | Routes | Who |
|---|---:|---|
| Health + Auth | 12 | Public / any role |
| Consents | 4 | Public / dept |
| Masters | 9 | Any role reads, dept writes |
| Student core | 20 | Student |
| Department | 36 | Department |
| Company portal | 6 | Company |
| Student AI features | 17 | Student |
| File download | 1 | Any role (scoped) |
| **Total** | **105** | — |

---

## 🚀 Getting Started (Ubuntu)

**Prerequisites**

- [ ] Node 24
- [ ] pnpm 10.34.10
- [ ] A Neon Postgres database

**Step 1 — Install + build shared**

```bash
cd ~/placepath-v2        # repo root
pnpm install
pnpm --filter @placepath/shared build   # shared package compiles to dist/
```

**Step 2 — Backend env: `apps/express/.env`**

- Names only below. Get values from Deep / the Vercel dashboard.
- ❌ Never paste secrets in chat or git.

| Variable | Value / note |
|---|---|
| `DATABASE_URL` | Neon connection string |
| `ACCESS_SECRET` | JWT signing secret. Code has a dev fallback — set it anyway |
| `REFRESH_SECRET` | Read by code, currently unused. Set for parity |
| `CORS_ORIGIN` | `http://localhost:3000` |
| `PORT` | `4000` |
| `LLM_PROVIDER` | `fake` \| `groq` \| `gemini` \| `ollama-cloud` \| `ollama-local` |
| `LLM_MODEL` | Optional. Provider default if unset |
| `GROQ_API_KEY` | Only if `LLM_PROVIDER=groq` |
| `GEMINI_API_KEY` | Optional fallback model |
| `OLLAMA_API_KEY` | Only if `LLM_PROVIDER=ollama-cloud` |
| `CHECKPOINTER` | `memory` for local/tests. Unset = Postgres checkpointer |
| `LLM_FAKE_SCRIPT` | Only with fake: `study-plan` \| `mock-interview` \| `mock-busy` \| `ats-checker` \| `ats-busy` |

**Step 3 — Frontend env: `apps/web/.env.local`**

| Variable | Value / note |
|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000/api/v1` |
| `BACKEND_URL` | Production only. Next rewrites `/api/*` to the API project |

**Step 4 — Run (two terminals)**

```bash
cd apps/express && set -a && source .env && set +a && npx tsx src/server.ts   # API :4000
cd apps/web && npx next dev -p 3000                                            # web :3000
```

**Step 5 — Seed demo data + health check**

```bash
cd apps/express && set -a && source .env && set +a && pnpm db:seed
curl http://localhost:4000/health      # -> {"data":{"status":"ok"}}
```

- Seed creates Demo College, admin/dept/student accounts, masters, 2 companies, 47 Prepare resources.
- Scenario students: `npx tsx src/db/seed-demo-students.ts` — needs published drives/rounds to exist first, not standalone.

### 🎭 Demo Accounts

Public by design — shown on the login page with tap-to-fill. Detail: [FRONTEND.md](FRONTEND.md)

| Email | Password | Role / scenario |
|---|---|---|
| `admin@placepath.local` | `Admin@1234` | SUPER_ADMIN |
| `dept@demo.edu` | `Dept@1234` | College Department, Demo College (code `DEMO`) |
| `student@demo.edu` | `Student@1234` | Placed student, accepted offer |
| `fresh@demo.edu` | `Student@1234` | Kavya Patel — fresh starter, incomplete profile |
| `rounds@demo.edu` | `Student@1234` | Aarav Shah — in rounds across 3 companies |
| `offer@demo.edu` | `Student@1234` | Rohan Mehta — offer pending + other applications |

---

## 📚 Documentation Map

| Doc | What it covers |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Monorepo layout, request flow, auth, roles, tenancy, frontend shell/styles |
| [DATABASE.md](DATABASE.md) | All 40 Drizzle tables, enums/status values, migrations 0000–0018 |
| [API.md](API.md) | All 105 unique Express routes grouped by feature |
| [BUSINESS-RULES.md](BUSINESS-RULES.md) | Eligibility, apply/consent/snapshot, state machines, offers, imports, audit |
| [AI-FEATURES.md](AI-FEATURES.md) | The 4 AI features, provider switch, AI_BUSY behaviour, no-AI rule |
| [FRONTEND.md](FRONTEND.md) | All 36 pages, design-source status, shared components, demo accounts |
| [ROADMAP.md](ROADMAP.md) | Planned improvements: production hardening, GROW next-level features, design, security |
| [DECISIONS.md](DECISIONS.md) | Decision log: options, why, date, who decided, status |

**Older docs that still apply**

| File | Why |
|---|---|
| `RULES.md` | Build rules + code style — read before coding |
| `DESIGN.md` | Clay design recipe |
| `apps/web/AGENTS.md` | Astryx rules |

---

## ❓ FAQ

- **Is the AI score trustworthy?** The ATS score is deterministic code with a fixed rubric — the LLM only writes the explanation. Same input, same score.
- **What happens if the AI provider is down?** Designed failure paths: ATS still returns its score, Mock pauses for retry, Study Plan restores your previous plan. The placement loop itself never depends on AI.
- **Can one college see another college's students?** No. Tenancy is absolute and cross-tenant access returns 404 — the resource appears not to exist.
- **Can a student edit their profile after applying to look better?** The application snapshot is frozen at apply time, and the resume freezes at shortlist. Edits only affect future applications.
- **What's coming next?** Production hardening (mailer, background jobs, file storage) and the GROW next-level features — see [ROADMAP.md](ROADMAP.md). Planned means planned; nothing there is claimed as built.

---

## 🧪 Tests, Deploy, Migrations (Maintainers)

**Tests** — 16 files / 186 cases, run sequentially (`fileParallelism: false`, shared database):

```bash
cd apps/express && set -a && source .env && set +a && npx vitest run
```

- ⚠️ Tests run against the real Neon DB in `.env`; side effects persist. Never point them at production data you care about.
- AI tests self-configure `LLM_PROVIDER=fake` + `CHECKPOINTER=memory`.
- Curl suites live in `tests/curl-*.sh`: auth, apply, companies, drives, errors, imports, lifecycle, profile, student-drives.
- Known isolation notes: `profile.test.ts` publishes a new terms version mid-run (can 403 other files' demo token — repair: accept current terms for demo users); `prepare.test.ts` leaves a deactivated fixed-title row (repair: delete the leftover). After repair, re-run the failing files.

**Deploy (Vercel)** — two projects, manual prebuilt CLI deploys; git auto-deploy is not connected.

```mermaid
flowchart TD
    A["Kill local dev servers"]
    B["vercel link - project"]
    C["vercel pull - production env"]
    D["vercel build --prod - local"]
    E["vercel deploy --prebuilt --prod"]
    F{"Alias serves new deployment?"}
    G["vercel promote deployment-url"]
    H["Verify chunks + health + demo signin"]
    A --> B --> C --> D --> E --> F
    F -->|"No"| G --> H
    F -->|"Yes"| H
```

```bash
fuser -k 3000/tcp
/usr/bin/vercel link --project placepath-web --yes
/usr/bin/vercel pull --yes --environment=production
/usr/bin/vercel build --prod
/usr/bin/vercel deploy --prebuilt --prod
# if the production alias still serves the old deployment:
/usr/bin/vercel promote <deployment-url> --yes
```

- API deploys the same way with `--project placepath-api`. Never build while dev runs.
- Why prebuilt: server-side `vercel deploy --prod` once served a stale login chunk (21 Dec 2026); local prebuilt + promote fixed it.
- Verify after every deploy: prod login chunk hash matches local build, a known new string exists in an AI/student chunk, `GET /health` ok, demo signin works. Auth-gated pages can't be render-verified by curl — chunk identity is the proof.
- Rollback/list: `/usr/bin/vercel rollback <deployment-url> --yes` · `/usr/bin/vercel ls placepath-web`
- CLI notes: Vercel CLI/pnpm can vanish after a VM replacement — reinstall `npm install --global vercel@69.5.1 pnpm@10.34.10`; real binary is `/usr/bin/vercel` (PATH `vercel` may be a connector shim).

**Migrations** — generate with drizzle-kit; applying via drizzle-kit migrate breaks from the Muse VM (SSL), so:

- [ ] Generate the SQL.
- [ ] Apply it through Neon `sql.query()`, split on `--> statement-breakpoint`.
- [ ] Insert the migration's SHA-256 into `drizzle.__drizzle_migrations`.
- There is no `db:migrate` script; migrations do not run on startup. Detail: [DATABASE.md](DATABASE.md)

---

## 🤝 Contributing / Contact

- Built by [Deep](https://github.com/DEEP992006) — architecture-first, student-simple code (see `RULES.md` before coding).
- Decisions are logged with options and reasons in [DECISIONS.md](DECISIONS.md); planned work lives in [ROADMAP.md](ROADMAP.md).
- ⭐ If PlacePath's approach — deterministic core, AI as accelerator — is useful to you, star the repo.
