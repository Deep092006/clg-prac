# PlacePath — AI Features

Verified from code at `94f686d`. Four AI features, all student-only
(+ password/terms gates), all LangChain `createAgent`, request/response only
(no streaming).

## Shared machinery

- **Provider switch** (`lib/llm.ts:getChatModel`, env `LLM_PROVIDER`):
  `groq` (default model `openai/gpt-oss-120b`), `gemini`
  (`gemini-3.5-flash-lite`), `ollama-cloud`, `ollama-local` (default if
  unset, `gpt-oss:20b`), `fake` (scripted test models per `LLM_FAKE_SCRIPT`).
  Production runs Groq primary. Provider/model are read once at agent build —
  env changes need restart/redeploy.
- **Retry + fallback middleware** on every agent: model retry 4× (6s initial,
  ×2 backoff, retry-on-anything), then Gemini fallback **if `GEMINI_API_KEY`
  is set** (resume agent: only when primary is Groq; other three: whenever
  the key exists). This is the "Groq primary + Gemini fallback" design — the
  fallback is middleware, not a second provider switch.
- **Checkpointer** (`lib/checkpointer.ts`): LangGraph `PostgresSaver` on Neon
  (own `pg` pool, SSL) or `MemorySaver` when `CHECKPOINTER=memory`.
  Thread ids: resume draft id, `mock-<id>`, `plan-<id>`. ATS is stateless
  (no checkpointer). UI chat history is read back from the checkpoint with
  tool-call turns filtered out.
- No per-user AI rate limit/quota and no usage/cost logging. Retry+fallback
  can exceed the frontend 90s timeout on a bad day.

> **Groq free-tier warning (22 Dec 2026 research):** two sources reported the
> free tier cut on 14 Dec 2026 to **10 RPM / 100 requests/day** per model
> (200K tokens/day). **Unverified for Deep's org** — check the Groq console.
> If true, Groq alone allows only ~4–6 full mocks/day platform-wide, which
> makes the Gemini key and deterministic fallbacks mandatory, not optional.

> **No-AI rule (Deep lock, 22 Dec 2026):** every feature must work perfectly
> without AI; AI is an optional accelerator. Current state is mixed — ATS
> already degrades to a deterministic report, but Mock/Study Plan/Resume
> Builder still need the model for their core loop. New builds must pass
> their "done when" test with AI off.

## 1. Resume Builder (`features/resumeAgent/`)

Interviewer agent: dynamic system prompt rebuilt per turn with profile facts
+ live draft sections; history trimmed to last 10 messages. Start pre-fills
EDUCATION/SKILLS sections from profile deterministically.

Tools (write DB directly, Zod-validated args): `save_bullets` (6 section
types, APPEND dedupes / REPLACE), `mark_section_done`, `finish_resume`
(→ READY; controller also force-READY when all 6 sections done). Direct
section-edit endpoint bypasses the agent. PDF is deterministic: pdfmake
0.2.20, 3 templates (classic/modern/compact), single-column ATS-safe;
generated PDF becomes the active resume.

**AI failure:** no AI_BUSY handling — model failure after retries/fallback
throws raw → `500 SERVER_ERROR`; a failed start leaves an orphan draft row.
Deterministic split: sections/PDF/storage are code; conversation + bullet
drafting are LLM. Semantic guards are thin (bullet content is prompt-enforced).

## 2. ATS Checker (`features/atsCheck/`)

Explicit deterministic/LLM split. **Score is computed in code**
(`score.ts`, 0–100): skills match 40 (word-boundary + alias matching,
java ≠ javascript; zero target skills = 0 points), section headings 20
(5×4, heading lines only), quantified bullets 20 (share with numbers, scaled
down under 4 bullets), contact 10 (email 4 / phone 3 / GitHub-or-LinkedIn 3),
length 10 (250–900 words full). Bands: ≥75 STRONG, ≥50 OKAY, else NEEDS_WORK.
Target skills = drive's listed skills, or the student's own profile skills
for a general check.

LLM only writes qualitative analysis via a no-op `save_report` tool whose
**arguments are harvested** (verdict, topFixes, weakBullets with
`[add number]` placeholders — never invented numbers, missingKeywords,
roleFitNotes). Resume text truncated to 6000 chars in the prompt.

**AI failure:** report still saved with `aiStatus:"BUSY"`, `analysis:null`,
HTTP 201 — the deterministic score always lands. Retry = run a new check.
Guards: active resume required; parsed text <50 chars → `RESUME_UNREADABLE`.
Known cosmetic: one stored demo report contains "[object Object]" in AI text.

## 3. Mock Interview (`features/mockInterview/`)

**English only** (Deep lock). TECHNICAL/HR/MIXED, 5 or 8 questions, one at a
time. Dynamic prompt with profile JSON + answered count (counted
deterministically from checkpoint messages). Single tool `finish_interview`
writes the report (band, per-question feedback + better answers, strengths,
weakAreas, communicationNotes, nextSteps) and marks COMPLETED. Weak areas
are matched to active Prepare resources by keyword overlap in code (≤5).

**AI failure:** `503 AI_BUSY`; failed start deletes the interview row;
failed answer/end leaves it open for retry (the student's message may already
be in the checkpoint, which can inflate the answered count).

## 4. Study Plan (`features/studyPlan/`)

Planner agent; prompt carries target drive + deadline, skill gaps (drive
skills minus profile skills), the full active resource catalog with ids +
done flags, and the current plan. History trimmed to last 12 messages.

Tools: `save_plan` (wipes and rewrites all days), `replace_day` (preserves
done tasks by title/resource), `add_task`. Tool layer validates resource ids
against the college library (invented ids → null) and minutes > 0.
Generate: 3–60 days, 1–10 hrs/day; archives the previous ACTIVE plan, one
re-prompt if the model didn't save, and on failure **restores the previous
plan** and returns `502 PLAN_EMPTY`. Chat refine failure → `503 AI_BUSY`.
Agent text is scrubbed of UUIDs before display. Task tick syncs Prepare
progress. One ACTIVE plan per student; no plan-history UI. Day count and
hours-per-day totals are prompt-enforced only — `save_plan` accepts any
number of days/tasks/minutes.

## Deterministic vs AI boundary (overall)

Scores, counts, eligibility, skill gaps, resource validity, PDF rendering,
deadlines and status transitions are code. The LLM converses and fills tool
schemas. That boundary is the design; the gaps are where failure handling
(Resume Builder 500s) or validation (plan shape) still lean on the model.
