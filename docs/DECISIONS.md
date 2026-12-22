# 🧭 PlacePath — Decision Log

> **Every big call, recorded: options, why, date, who, status.**
> - No decision lives only in someone's head.
> - Deep locks product/design; Muse never decides alone.
> - Planned work is labelled planned — never dressed as built.

> **📌 TL;DR**
> - Deep locks product/design; Muse never decides alone.
> - Stack: Express + Next.js + Drizzle + Neon, one language.
> - Design: Astryx + Clay, code built from Figma, now frozen.
> - AI never owns scores; every feature works without AI.
> - GROW choices are researched and **planned, not built**.

**Each entry records:** options · why · date · who · status.

**Sources:**

- `RULES.md`, `DESIGN.md` (repo root)
- `DESIGN-STATUS.md`
- GROW build plans A–D
- Git history

**Honesty rule:**

- Where rationale is not recorded, this file says so.
- Nothing here is invented.

**Labels:**

| Label | Meaning |
|---|---|
| Deep lock | Deep decided |
| Delegated | Muse chose inside locked rules |
| Planned | Researched, **not built** |
| Parked | Waiting on Deep's decision |

**Related docs:** [FRONTEND.md](FRONTEND.md) · [ROADMAP.md](ROADMAP.md) · [ARCHITECTURE.md](ARCHITECTURE.md)

---

## 🗓️ 1. Timeline at a glance

```mermaid
flowchart LR
    A["18–19 Dec: 0 decisions alone"]
    B["19 Dec: stack, roles, tenancy"]
    C["20 Dec: Clay, AI, pdfmake"]
    D["21 Dec: Figma direction, deploy path"]
    E["22 Dec: design freeze, GROW plans"]
    A --> B --> C --> D --> E
```

## 🔀 2. How a decision gets made

```mermaid
flowchart TD
    A["Options compared"]
    A --> B{"Product, architecture, or scope?"}
    B -->|"Yes"| C["Deep selects"]
    B -->|"No, inside locked rules"| D["Muse may choose — delegated"]
    C --> E["Lock the decision"]
    D --> E
    E --> F["Plan first, then confirm"]
    F --> G["Build one step only"]
    G --> H["Proof: tests, curl, screenshots"]
    H --> I["Commit; state committed vs pushed"]
```

---

## 📋 3. Decision index

| # | Decision | Date | Who | Status |
|---|---|---|---|---|
| 1 | Modular monolith stack | 19 Dec 2026 | Deep lock | ✅ Active |
| 2 | Student-simple code | 19 Dec 2026 | Deep lock | ✅ Active |
| 3 | 0 decisions alone | 18–19 Dec 2026 | Deep lock | ✅ Active |
| 4 | Roles and invite matrix | 19 Dec 2026 | Deep lock | ✅ Active |
| 5 | Tenancy absolute, cross-tenant = 404 | 19 Dec 2026 | Deep lock | ✅ Active |
| 6 | Student verification SKIP | 19 Dec 2026 | Deep lock | ✅ Active |
| 7 | Excluded security extras | 19 Dec 2026 | Deep lock | ✅ Active |
| 8 | Temp passwords for imports | 20 Dec 2026 | Delegated | ⚠️ Active, incomplete |
| 9 | Astryx + Clay over shadcn/old UI | 20 Dec 2026 | Deep lock | ✅ Active (student) |
| 10 | Outfit body font lock | 21 Dec 2026 | Deep lock | ✅ Active |
| 11 | Code-from-design direction flip | 21 Dec 2026 | Deep lock | ✅ Active |
| 12 | Screensize undo + backup branch | 21 Dec 2026 | Deep lock | ✅ Active |
| 13 | Deadlines card | 21–22 Dec 2026 | Deep | ⚠️ Parked |
| 14 | Design freeze + no-AI-perfect rule | 22 Dec 2026 | Deep lock | ✅ Active |
| 15 | Input padding / panel fit rules | 21 Dec 2026 | Deep locks | ✅ Active |
| 16 | Groq primary + Gemini fallback | 20 Dec 2026 | Delegated | ✅ Active |
| 17 | Deterministic ATS score, AI explains | 20 Dec 2026 | Delegated | ✅ Active |
| 18 | English-only mock interview | 20 Dec 2026 | Deep lock | ✅ Active |
| 19 | pdfmake for resume PDF | 20 Dec 2026 | Delegated | ✅ Active |
| 20 | Demo scenario students | 21 Dec 2026 | Deep lock | ✅ Active |
| 21 | Prebuilt deploy path | 21 Dec 2026 | Delegated | ✅ Active |
| 22 | GitHub App push, never token paste | 20 Dec 2026 | Deep lock | ✅ Active |
| 23 | Screenshot gate | 19 Dec 2026 | Deep lock | ✅ Active |
| 24 | GROW research choices | 22 Dec 2026 | Mixed | ⚠️ Planned / parked |
| 25 | Company self-serve drives + admin full power | 22 Dec 2026 | Deep lock | ✅ Active |

---

## 🏗️ 4. Product & stack

### 4.1 Modular monolith: Express + Next.js + Drizzle + Neon

- **Date / who / status:** 19 Dec 2026 · Deep lock · ✅ Active
- **Options:** microservices vs monolith; ORMs; Postgres hosts.
- **Chosen:**
  - TypeScript everywhere
  - Express 5 modular monolith (feature folders)
  - Next.js App Router
  - Drizzle (readable SQL, plain-SQL migrations)
  - Neon Postgres
  - Zod shared schemas
  - Turborepo + pnpm
- **Why (RULES.md):** simple, well-known, one language, shared types.

### 4.2 Student-simple code

- **Date / who / status:** 19 Dec 2026 · Deep lock · ✅ Active (RULES.md §4)
- **Chosen:**
  - Inline handler checks
  - Explicit per-field ifs
  - Broken DB chains
  - Short casual English comments
  - No advanced extras
- **Test:** "could a college student explain this file?"

### 4.3 0 decisions alone

- **Date / who / status:** 18–19 Dec 2026 · Deep lock · ✅ Active
- Muse takes no product/architecture/scope decisions alone.
- Flow: compare options → Deep selects → then lock.
- Small choices inside locked rules may be delegated.
- Build flow: plan first → confirm → one step → proof.
- Proof = tests / curl / screenshots.
- Then commit, with committed-vs-pushed stated.

### 4.4 Roles and invite matrix

- **Date / who / status:** 19 Dec 2026 · Deep lock · ✅ Active
- **Roles:** `STUDENT` / `COLLEGE_DEPARTMENT` / `COMPANY`
- Plus exactly one seed-only `SUPER_ADMIN`.
- Super admin invites dept + company.
- Dept invites company only.
- Public signup is student-only.
- **Why:** rationale not recorded beyond the matrix itself.

### 4.4b Company self-serve drives + admin full power

- **Date / who / status:** 22 Dec 2026 · Deep lock · ✅ Active
- **Deep's words:** "company can add their drive rounds shortlist
  and all and admin can do all things of dept and company".
- **Chosen:**
  - Company creates/edits/closes its own drives, rounds,
    shortlist/reject, results import and offers — same logic
    as dept, scoped to its own company, consent-gated.
  - Admin gets every dept + company power.
  - **Single-college assumption:** only 1 college exists, so no
    college picker and no company picker. Admin scope resolves
    to that college server-side; company view lists all companies.
- **Why:** company HR should not wait on the placement cell for
  its own hiring; admin is the platform owner and needs a
  break-glass path into both views. A picker for one college
  is pure friction.
- **Guardrails:** other company's drive = 404, body `company_id`
  cannot hijack drive creation, consent rules unchanged,
  audit actor stays the real user (admin included).

### 4.5 Tenancy absolute, cross-tenant = 404

- **Date / who / status:** 19 Dec 2026 · Deep lock · ✅ Active
- Every query is scoped by college/company/owner.
- Another tenant's row returns 404, never leaked.

### 4.6 Student verification SKIP

- **Date / who / status:** 19 Dec 2026 · Deep lock · ✅ Active
- **Options:**
  - Verified-academics-only eligibility
  - Entered values count
- **Chosen:** entered values count.
- Verification rows are record-only.
- **Why:** verification plan deferred.
  - "skipped for now by Deep's call" (RULES.md)
- Note: no engine flag exists.
- Re-enabling verification is build work.
- See [ROADMAP.md](ROADMAP.md).

### 4.7 Excluded security extras

- **Date / who / status:** 19 Dec 2026 · Deep lock · ✅ Active
- **Excluded:** lockout, OTP attempt blocking, resend cooldown.
- **Also excluded:** refresh-token reuse kill, rate limiting.
- Migration 0002 dropped the lockout columns.
- **Why:** keep it student-simple; add later only if needed.

### 4.8 Temp passwords for imports

- **Date / who:** 20 Dec 2026 · delegated inside import plan
- **Status:** ⚠️ Active, but incomplete.
- **Chosen:**
  - 10-char temp password
  - 7-day expiry
  - Forced change
  - One-time credentials CSV
- Note: change-password flow is not built yet.
- The lock's second half is incomplete.
- See [ROADMAP.md](ROADMAP.md).

---

## 🎨 5. Design

### 5.1 Astryx + Clay over shadcn/old UI

- **Date / who / status:** 20 Dec 2026 · Deep lock · ✅ Active for student pages
- **Options explored live:**
  - 18 style directions (fresh → pop → clay among them)
  - Old Astryx shell UI
- **Chosen:**
  - Astryx components + Clay design language
  - Puffy shadows, pastel meaning tints, floating sidebar
  - Style switcher kept as rollback (`?style=`)
- **Why:** Deep's taste.
  - Modern, clean, professional, human touch, no AI vibe.
  - Clean flat over decorative premium polish.
- Dept/company are still on the old UI.
- Page status: [FRONTEND.md](FRONTEND.md) §3.

### 5.2 Outfit body font lock

- **Date / who / status:** 21 Dec 2026 · Deep lock · ✅ Active
- **Options:** Inter (Figma frames) vs Outfit.
- A/B screenshots were shown.
- **Chosen:** Outfit body + Fredoka headings in code.
- This deliberately deviates from Figma Inter.

### 5.3 Code-from-design direction flip

- **Date / who / status:** 21 Dec 2026 · Deep lock · ✅ Active
- **First direction:** code → Figma replication.
  - 10 frames in the student-team file.
- **Deep corrected it:**
  - Original Figma Student Hi-fi is the design source.
  - Code is built from it, same-to-same.
  - Values come from node data, not screenshots.
- Login is not in the design.
  - It was designed in code by Muse, on Deep's word.
- 🛣️ 8 designer frames are queued for code (design frozen).

### 5.4 Screensize undo + backup branch

- **Date / who / status:** 21 Dec 2026 · Deep lock · ✅ Active
- **Built, then undone:**
  - Responsive + density passes
  - Narrower rail, compact stats
  - Deadlines card, sidebar tiers
- Deep ordered a full undo: "feels off".
- **Why:** Clay puffiness/air is core character.
  - More info: yes. Smaller/flatter: no.
- Middle-path preserved on `backup/middlepath-141f725`.
- Prod = pre-screensize shell.
- Restore is Deep's pending call.

### 5.5 Deadlines card

- **Date / who / status:** 21–22 Dec 2026 · Deep · ⚠️ Parked
- Home deadlines card + 6 glance rows exist in:
  - Figma
  - The backup branch
- They do **not** exist in prod code.
- **Options:** adopt in code / remove from Figma / leave.
- This blocks the Designer Pack v3 send.

### 5.6 Design freeze + no-AI-perfect rule

- **Date / who / status:** 22 Dec 2026 · Deep lock · ✅ Active
- "Don't touch design for now."
- Every feature must work perfectly without AI.
- AI is an optional accelerator.
- `AI_BUSY` never breaks a feature.
- This governs all new builds.

### 5.7 Input padding / panel fit rules

- **Date / who / status:** 21 Dec 2026 · Deep locks · ✅ Active
- Inputs: 14px x-padding.
  - Covers text, placeholders, chevrons.
- Full-height panels fit the screen bottom.
- Applied in Figma + code profile/login.

---

## 🤖 6. AI

### 6.1 Groq primary + Gemini fallback

- **Date / who / status:** 20 Dec 2026 · delegated · ✅ Active
- **Options:** Ollama cloud/local (original), Groq, Gemini.
- **Chosen:**
  - Groq `openai/gpt-oss-120b` primary (free, fast)
  - Gemini via fallback middleware, when key present
  - Ollama/fake still switchable by env
- Note: Gemini key is not yet set in Vercel.
- Reported Groq free-tier cut: 10 RPM / 100 req/day.
  - Unverified for Deep's org.
  - This makes the Gemini key urgent.
- See [ROADMAP.md](ROADMAP.md).

### 6.2 Deterministic ATS score, AI explains

- **Date / who / status:** 20 Dec 2026 · delegated · ✅ Active
- **Options:**
  - LLM-scored
  - Deterministic components + LLM analysis
- **Chosen:** code owns the number.
  - Components: skills/sections/quantified/contact/length.
  - LLM writes verdict/fixes via harvested tool args.
  - `[add number]` placeholders, not invented metrics.
- Research later confirmed:
  - LLM judges add nothing over deterministic/embeddings for scoring.

### 6.3 English-only mock interview

- **Date / who / status:** 20 Dec 2026 · Deep lock · ✅ Active
- One question at a time.
- Full feedback report.
- **Why:** rationale not recorded.

### 6.4 pdfmake for resume PDF

- **Date / who / status:** 20 Dec 2026 · delegated · ✅ Active
- **Options:** pdfmake vs Puppeteer/Chromium vs react-pdf vs LaTeX/Typst.
- **Chosen:** pdfmake.
  - Declarative JSON is agent-friendly.
  - Pure JS on Vercel.
  - Real ATS text layer.
  - Pinned 0.2.20 for the Vercel CJS runtime.
- Research (22 Dec) re-confirmed: stay.
  - Upgrade to 0.3.x later.
  - Typst-WASM is the later premium move.

### 6.5 Demo scenario students

- **Date / who / status:** 21 Dec 2026 · Deep lock · ✅ Active
- Three seeded scenario students: fresh / rounds / offer.
- Plus the placed student.
- Listed on the login page, with tap-to-fill.
- Public demo password.
- **Why:** every state demoable without manual setup.
- Note: dates are anchored to Dec 2026.
- Note: seed is not standalone.
- Accounts: [FRONTEND.md](FRONTEND.md) §6.
- Seed limits: [ROADMAP.md](ROADMAP.md)

---

## 🚀 7. Ops

### 7.1 Prebuilt deploy path

- **Date / who:** 21 Dec 2026 · delegated after incident
- **Status:** ✅ Active
- **Incident:** server-side `vercel deploy --prod` served a stale chunk.
- **Locked path:**

```bash
vercel build --prod
vercel deploy --prebuilt --prod
# then promote, if the alias lags
```

- Rollback = Vercel rollback/promote.
- Old versions are kept.

### 7.2 GitHub App push, never token paste

- **Date / who / status:** 20 Dec 2026 · Deep lock · ✅ Active
- Pushes via Muse GitHub App snapshot only.
- Secrets are never pasted in chat.
- A pasted secret is not used.
- Rotation is asked instead.
- Note: revoke/rotate cleanup is still unconfirmed.
- Checklist: [ROADMAP.md](ROADMAP.md)

### 7.3 Screenshot gate

- **Date / who / status:** 19 Dec 2026 · Deep lock · ✅ Active
- UI screenshots first.
- Push/deploy only after Deep's OK.
- Values come from Figma node data.
- Screenshots are for comparison.

---

## 🛣️ 8. GROW research choices — planned, NOT built

- **Date:** 22 Dec 2026
- **Source:** build plans A–D (161+ sources).
- ❌ None of this is in code yet.

| Choice | Who / plan | Why | Status |
|---|---|---|---|
| D before C order | Deep, 22 Dec | D's taxonomy/topic spine is C's prerequisite | ⚠️ Planned |
| Shared spine first | Recommended, Deep to confirm | Underpins Prepare/Study Plan/Mock/Quiz | ⚠️ Planned |
| BKT + Elo, not IRT | Plan C | See §8.1 | ⚠️ Planned |
| ts-fsrs spaced repetition | Plans B/C/D + research | See §8.2 | ⚠️ Planned |
| pgvector on Neon | Plans B/D | See §8.3 | ⚠️ Planned |
| Wilson ranking for resources | Plan D | See §8.4 | ⚠️ Planned |
| Workflow, not true multi-agent | Plan B | See §8.5 | ⚠️ Planned |
| Deterministic core, AI proposes | All plans | See §8.6 | ⚠️ Planned |

**Order note:**

- D = Resources. C = Quiz/Skill-Gap.
- Resources come before Quiz/Skill-Gap.

**Shared spine contents:**

- Topic graph (~35 topics)
- Skill taxonomy/aliases
- BKT mastery
- ts-fsrs
- pgvector

### 8.1 BKT + Elo, not IRT (plan C)

- BKT per topic:
  - Honest mastery probability, O(1), no fitting.
- Elo per item/question difficulty.
- IRT/CAT rejected:
  - Needs calibration volume.
  - Assumes stable ability.

### 8.2 ts-fsrs for spaced repetition

- Plans B/C/D + Prepare/Study research.
- MIT licence, native TS.
- Pin v5.x if Vercel Node < 24.
- Replaces fixed Day-1/3/7 revision.
- Gap scales with days-to-deadline.

### 8.3 pgvector on Neon (plans B/D)

- Question-bank RAG.
- Semantic resource search.
- Order: SQL filter first, vector rank second.

### 8.4 Wilson ranking for resources (plan D)

- Wilson lower bound on helpful votes.
- Beats: net score, average, engagement, editorial-only.

### 8.5 Workflow, not true multi-agent (plan B)

- Roles: planner / interviewer / evaluator / coach.
- Named roles in one workflow.
- Cost: ~10–12 requests/session.
- True multi-agent rejected:
  - ~15× tokens.
  - Poor fit for shared-context real-time.
- Rubric judge:
  - Verbatim evidence + hard caps.

### 8.6 Deterministic core, AI proposes/explains (all plans)

- LLM never owns calendar maths, scores, or schedules.
- Human approval gates on:
  - resume edits
  - quiz questions
  - resource tagging
- Aligns with the no-AI rule (§5.6).
- This is the planned build standard.

### 8.7 Parked features — roadmap

- **Status:** ⚠️ Parked

- [ ] AI Import Agent
- [ ] Resume-agent streaming
- [ ] Dept/company Clay conversion (audit first)
- [ ] Dark-mode toggle
- [ ] ImageKit storage
- [ ] Audit Phase 2 (F-014…F-022)
