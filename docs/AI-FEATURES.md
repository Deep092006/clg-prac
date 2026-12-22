# 🤖 PlacePath — AI Features

> **Four AI features + Prepare. Code owns the numbers, AI explains.**
> - Scores, gaps, deadlines, validity: deterministic code.
> - Conversation, drafting, analysis: the LLM.
> - If AI is busy, the feature degrades — it never just breaks.

> **📌 TL;DR**
> - Four AI features, verified from code at `94f686d`. All student-only.
> - All use LangChain `createAgent`. Request/response only — no streaming.
> - Production: Groq primary + Gemini fallback middleware.
> - **No-AI rule:** every feature must work perfectly without AI.

- All four sit behind password + terms gates (auth **S**).
- Routes: [API.md](./API.md#student-ai-features-17).
- Business rules: [BUSINESS-RULES.md](./BUSINESS-RULES.md).
- Roadmap: [ROADMAP.md](./ROADMAP.md).

## ✨ The lineup

| Feature | What the student gets | AI's job | Code's job |
|---|---|---|---|
| 📝 Resume Builder | Interview → ready PDF resume | Conversation + bullets | Sections, PDF, storage |
| 🎯 ATS Checker | 0–100 score + fixes | Analysis only | The score itself |
| 🎤 Mock Interview | 5/8 questions + report | Questions + report | Count, resources match |
| 🗓️ Study Plan | Day-by-day plan to a drive | Plan shape | Gaps, catalog, validity |
| 📚 Prepare | Curated resource library | — (deterministic) | Resources + progress |

## 🏗️ Engineering strength: deterministic core, AI explains

- That boundary is the design, not an accident.
- The LLM never owns a number a student is judged by.
- Tool calls write the DB, with Zod-validated args.
- Resource ids are checked against the college library.
- Numbers are never invented — `[add number]` placeholders instead.

> **🚫 No-AI-perfect rule (Deep lock, 22 Dec 2026)**
> - Every feature must work perfectly without AI.
> - AI is an optional accelerator only.
> - Current state:
>   - ✅ ATS already degrades to a deterministic report.
>   - 🛣️ Mock core loop still needs the model — roadmap.
>   - 🛣️ Study Plan core loop still needs the model — roadmap.
>   - 🛣️ Resume Builder core loop still needs the model — roadmap.
> - New builds must pass their "done when" test with AI off.
> - Planned GROW upgrades follow this rule — see [ROADMAP.md](./ROADMAP.md).

> **Note — Groq free tier (22 Dec 2026 research)**
> - Two sources reported a free-tier cut on 14 Dec 2026.
> - Reported limit: **10 RPM / 100 requests/day** per model, 200K tokens/day.
> - **Unverified for Deep's org** — check the Groq console.
> - If true: Groq alone allows only ~4–6 full mocks/day, platform-wide.
> - That makes the Gemini key + deterministic fallbacks important.

## ⚙️ Shared machinery

### Provider switch

- Code: `lib/llm.ts:getChatModel`.
- Env var: `LLM_PROVIDER`.

| `LLM_PROVIDER` | Default model | Notes |
|---|---|---|
| `groq` | `openai/gpt-oss-120b` | Production primary |
| `gemini` | `gemini-3.5-flash-lite` | Also the fallback |
| `ollama-cloud` | — | — |
| `ollama-local` | `gpt-oss:20b` | Default if env unset |
| `fake` | Scripted test models | Per `LLM_FAKE_SCRIPT` |

- Provider/model are read once, at agent build.
- Env changes need a restart / redeploy.

### Retry + fallback middleware

On every agent:

- [ ] Model retry: 4×.
- [ ] First wait: 6s. Backoff: ×2.
- [ ] Retry on any error.
- [ ] Then Gemini fallback, **if `GEMINI_API_KEY` is set**.

Fallback condition differs by feature:

| Feature | Gemini fallback runs when |
|---|---|
| Resume Builder | Only when primary is Groq |
| ATS / Mock / Study Plan | Whenever the key exists |

- This is the "Groq primary + Gemini fallback" design.
- The fallback is middleware, not a second provider switch.

### Checkpointer

- Code: `lib/checkpointer.ts`.
- Default: LangGraph `PostgresSaver` on Neon.
  - Own `pg` pool. SSL on.
- `CHECKPOINTER=memory` → `MemorySaver`.
- Thread ids:
  - Resume Builder: the draft id.
  - Mock: `mock-<id>`.
  - Study Plan: `plan-<id>`.
  - ATS: stateless, no checkpointer.
- UI chat history is read back from the checkpoint.
- Tool-call turns are filtered out of that history.

### Limits

| Limit | Value |
|---|---|
| Per-user AI rate limit | None yet — roadmap |
| Per-user AI quota | None yet — roadmap |
| Usage / cost logging | None yet — roadmap |
| Frontend timeout | 90s |
| Retry + fallback worst case | Can exceed 90s on a bad day |
| Groq free tier (reported) | 10 RPM / 100 req/day / 200K tokens/day |

### Shared flow

```mermaid
flowchart TD
    A["Student request, auth S"] --> B["Agent built: provider read once"]
    B --> C["Primary model call"]
    C -->|"Success"| D["Tool calls write DB, Zod-validated"]
    C -->|"Error"| E["Retry 4x: 6s start, x2 backoff"]
    E -->|"Still failing"| F{"GEMINI_API_KEY set?"}
    F -->|"Yes, condition met"| G["Gemini fallback model"]
    F -->|"No"| H["Feature failure path, see below"]
    G --> D
    D --> I["Response, no streaming"]
```

## 1. 📝 Resume Builder

- Code: `features/resumeAgent/`.
- Routes: [API.md](./API.md#resume-agent-5).
- It is an interviewer agent.

### How it works

- System prompt is dynamic, rebuilt per turn.
- Prompt carries profile facts + live draft sections.
- History is trimmed to the last 10 messages.
- Start pre-fills EDUCATION / SKILLS from profile.
  - Pre-fill is deterministic, no LLM.

Tools write DB directly. Args are Zod-validated:

| Tool | Does |
|---|---|
| `save_bullets` | 6 section types; APPEND dedupes, or REPLACE |
| `mark_section_done` | Marks one section done |
| `finish_resume` | Draft → READY |

- Controller also force-READYs the draft.
  - Trigger: all 6 sections done.
- Direct section-edit endpoint bypasses the agent.

PDF generation is deterministic:

- Library: pdfmake 0.2.20.
- Templates: classic / modern / compact.
- Single-column, ATS-safe layout.
- Generated PDF becomes the active resume.

### Loop + fallback

```mermaid
flowchart TD
    A["Start: pre-fill EDUCATION + SKILLS"] --> B["Student answers interviewer"]
    B --> C["Agent turn: prompt rebuilt, last 10 msgs"]
    C --> D["Tools: save_bullets, mark_section_done"]
    D --> E{"All 6 sections done?"}
    E -->|"No"| B
    E -->|"Yes"| F["READY: finish_resume or force-READY"]
    F --> G["PDF: pdfmake, 3 templates"]
    G --> H["PDF becomes active resume"]
    C -->|"Model failure"| I["Raw 500 SERVER_ERROR, no AI_BUSY"]
```

### Failure + split

- Design note: AI failure has no `AI_BUSY` handling yet.
  - Model failure after retries/fallback throws raw.
  - Result: `500 SERVER_ERROR`.
  - A failed start leaves an orphan draft row.
  - Graceful `AI_BUSY` here is roadmap — [ROADMAP.md](./ROADMAP.md).
- Deterministic (code): sections, PDF, storage.
- LLM: conversation + bullet drafting.
- Semantic guards are thin.
  - Bullet content is prompt-enforced only.

## 2. 🎯 ATS Checker

- Code: `features/atsCheck/`.
- Routes: [API.md](./API.md#ats-checker-3).
- Explicit deterministic / LLM split.
- The showcase of the no-AI rule: score always lands.

### Score is computed in code

- Code: `score.ts`. Range: 0–100.

| Component | Points | How |
|---|---:|---|
| Skills match | 40 | Word-boundary + alias matching |
| Section headings | 20 | 5 × 4, heading lines only |
| Quantified bullets | 20 | Share with numbers; scaled down under 4 bullets |
| Contact | 10 | Email 4 / phone 3 / GitHub-or-LinkedIn 3 |
| Length | 10 | 250–900 words = full points |

Scoring details:

- `java` ≠ `javascript` in skill matching.
- Zero target skills = 0 skills points.
- Bands: ≥75 STRONG · ≥50 OKAY · else NEEDS_WORK.
- Target skills, drive check: the drive's listed skills.
- Target skills, general check: student's own profile skills.

### LLM writes analysis only

- LLM calls a no-op `save_report` tool.
- **The tool arguments are harvested** as the analysis:
  - `verdict`, `topFixes`, `weakBullets`.
  - `missingKeywords`, `roleFitNotes`.
- Weak bullets use `[add number]` placeholders.
  - Numbers are never invented.
- Resume text is truncated to 6000 chars in the prompt.

### Loop + fallback

```mermaid
flowchart TD
    A["Active resume required"] --> B{"Parsed text 50+ chars?"}
    B -->|"No"| C["400 RESUME_UNREADABLE"]
    B -->|"Yes"| D["Code scores 0 to 100"]
    D --> E["LLM analysis via save_report args"]
    E -->|"Success"| F["Report saved: score + analysis, 201"]
    E -->|"AI failure"| G["Report saved: aiStatus BUSY, analysis null"]
    G --> H["Still HTTP 201, score always lands"]
```

### Failure + guards

- ✅ **AI failure still returns a report.**
  - `aiStatus:"BUSY"`, `analysis:null`, HTTP 201.
  - The deterministic score always lands.
  - Retry = run a new check.
- Guards:
  - Active resume required.
  - Parsed text < 50 chars → `RESUME_UNREADABLE`.
- Known cosmetic bug:
  - One stored demo report has `"[object Object]"` in AI text.

## 3. 🎤 Mock Interview

- Code: `features/mockInterview/`.
- Routes: [API.md](./API.md#mock-interview-5).
- **English only** (Deep lock).

### How it works

- Types: TECHNICAL / HR / MIXED.
- Length: 5 or 8 questions, one at a time.
- Dynamic prompt carries profile JSON.
- Prompt carries the answered count.
  - Counted deterministically from checkpoint messages.
- Single tool: `finish_interview`.
  - Writes the report. Marks COMPLETED.
  - Report: band, per-question feedback + better answers.
  - Report: strengths, weakAreas, communicationNotes, nextSteps.
- Weak areas match active Prepare resources in code.
  - Matching is keyword overlap. Max 5 resources.

### Loop + fallback

```mermaid
flowchart TD
    A["Start: type + 5 or 8 questions"] --> B["Agent asks one question"]
    B --> C["Student answers"]
    C --> D{"Questions left?"}
    D -->|"Yes"| B
    D -->|"No, or end called"| E["finish_interview writes report"]
    E --> F["COMPLETED + up to 5 resources"]
    B -->|"AI failure"| G["503 AI_BUSY"]
    C -->|"AI failure"| G
```

### Failure

- **AI failure → `503 AI_BUSY`, gracefully.**
- Failed start deletes the interview row.
- Failed answer/end leaves it open for retry.
  - Note: the student's message may already be in the checkpoint.
  - That can inflate the answered count.

## 4. 🗓️ Study Plan

- Code: `features/studyPlan/`.
- Routes: [API.md](./API.md#study-plan-4).
- It is a planner agent.

### Prompt contents

- Target drive + deadline.
- Skill gaps: drive skills minus profile skills.
- Full active resource catalog, with ids + done flags.
- The current plan.
- History trimmed to the last 12 messages.

### Tools

| Tool | Does |
|---|---|
| `save_plan` | Wipes and rewrites all days |
| `replace_day` | Preserves done tasks, by title/resource |
| `add_task` | Adds one task |

Tool-layer validation:

- Resource ids checked against the college library.
  - Invented ids → `null`.
- Minutes must be > 0.

### Generate rules

- Range: 3–60 days, 1–10 hrs/day.
- Generate archives the previous ACTIVE plan.
- One re-prompt if the model didn't save.
- On failure: **previous plan is restored**.
  - Error: `502 PLAN_EMPTY`.
- Chat refine failure → `503 AI_BUSY`.
- Agent text is scrubbed of UUIDs before display.
- Task tick syncs Prepare progress.
- One ACTIVE plan per student.
- No plan-history UI.

Prompt-enforced only (roadmap: move into code):

- Day count. Hours-per-day totals.
- `save_plan` accepts any number of days/tasks/minutes.

### Loop + fallback

```mermaid
flowchart TD
    A["Generate: 3 to 60 days, 1 to 10 hrs/day"] --> B["Archive previous ACTIVE plan"]
    B --> C["Planner agent with gaps + catalog"]
    C --> D{"Model saved a plan?"}
    D -->|"No"| E["One re-prompt"]
    E --> D
    D -->|"Yes"| F["New ACTIVE plan"]
    F --> G["Chat refine / tick tasks"]
    G -->|"Refine AI failure"| H["503 AI_BUSY"]
    C -->|"Generate failure"| I["Restore previous plan, 502 PLAN_EMPTY"]
```

## 5. 📚 Prepare — the deterministic library

- The non-AI backbone the AI features plug into.
- Dept-curated resources per college:
  - Category, type, difficulty, skill, company.
  - 47 seeded resources (see [FRONTEND.md](./FRONTEND.md)).
- Students filter by category / skill / company.
- Progress per resource: TODO / DONE.
- Per-category done/total counts.
- Mock weak areas link here (max 5, keyword match).
- Study Plan tasks tick progress here.
- Dept manages: create / full-replace update / soft delete.

## 🧭 Deterministic vs AI boundary

| Deterministic (code) ✅ | LLM 🤖 |
|---|---|
| Scores + counts | Conversation |
| Eligibility | Filling tool schemas |
| Skill gaps | Bullet drafting (Resume) |
| Resource validity | Qualitative analysis (ATS) |
| PDF rendering | Interview questions + report |
| Deadlines | Plan shape (days/tasks/minutes) |
| Status transitions | — |

- That boundary is the design.
- Roadmap moves more into code:
  - Resume Builder `AI_BUSY` handling.
  - Study-plan shape validation.
  - See [ROADMAP.md](./ROADMAP.md).

### Failure summary — graceful by design

| Feature | AI failure result | Data safe? |
|---|---|---|
| Resume Builder | Raw `500 SERVER_ERROR` | Note: orphan draft on failed start |
| ATS Checker | 201, `aiStatus:"BUSY"` | ✅ Score always saved |
| Mock Interview | `503 AI_BUSY` | Note: count may inflate on retry |
| Study Plan generate | `502 PLAN_EMPTY` | ✅ Previous plan restored |
| Study Plan chat | `503 AI_BUSY` | — |

## 🛣️ Roadmap: GROW upgrades (planned, not built)

- Researched 22 Dec 2026 — 161+ sources, build plans A–D.
- Shared spine: topic graph + skill taxonomy/aliases.
- BKT mastery + ts-fsrs spaced repetition + pgvector.
- Deterministic core, AI proposes/explains.
- Human approval gates on resume edits / quiz / tagging.
- Detail: [DECISIONS.md](./DECISIONS.md) · [ROADMAP.md](./ROADMAP.md).

## 🔗 See also

- [API.md](./API.md#student-ai-features-17) — the 17 AI routes.
- [BUSINESS-RULES.md](./BUSINESS-RULES.md) — non-AI rules.
- [ROADMAP.md](./ROADMAP.md) — roadmap + design notes.
