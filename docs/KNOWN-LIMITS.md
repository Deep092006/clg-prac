# PlacePath — Known Limits, Bugs, Mismatches

Verified from code at `94f686d` (22 Dec 2026). This is the honest list —
things that will bite if forgotten. No secret values anywhere in this file.

## Production limits

- **Resume/file bytes on `/tmp`** (Vercel ephemeral): DB rows survive,
  bytes vanish on instance recycle → downloads 500, ZIP export skips,
  credentials CSV can disappear before its one-time download. ImageKit (or
  any object storage) is the planned fix, not built.
- **Background jobs do not run.** `lib/jobs.ts` (60s: drive auto-close,
  offer auto-expire) is imported in `server.ts` but `startJobs()` is never
  called; Vercel entry has no cron. Drives stay PUBLISHED past deadline
  (apply still blocked), offers stay ISSUED past expiry (accept/decline
  still blocked; dept can even extend an already-expired offer).
- **Mailer is console-only.** `lib/mailer.ts` logs OTP codes, invite links
  and temp passwords to the terminal. No Resend/SMTP code or dependency
  exists despite RULES.md's stack table. Real users cannot receive signup
  OTP, password reset, invites or temp passwords in production.
- **Git auto-deploy off** — manual prebuilt CLI deploys only (README.md).
- **Groq free-tier ceiling** — reported cut to 10 RPM / 100 req/day
  (unverified for Deep's org, check console). `GEMINI_API_KEY` not yet set
  in Vercel; without it there is no fallback model.
- Single-origin CORS; no pagination anywhere (lists return everything,
  audit capped at 100); N+1 query patterns in dept drive list, dashboards,
  plan view, import confirm; no DB transactions around multi-write flows
  (apply, accept-offer cascade, import confirm, shortlist).

## Functional bugs (code-verified)

- **Invite UI broken:** admin + dept-companies pages POST `/auth/invite`;
  backend route is `/auth/invitations` → 404. Dept/company onboarding via UI
  is impossible today (compounded by console-only mailer).
- **Imported students locked out:** temp-password gate with no
  change-password endpoint/UI + no consent rows + console-only OTP mail.
  Only forgot-password reset clears the flag. Frontend never reads
  `must_change_password`.
- **Resume Builder AI failure** → raw 500 + orphan draft (no AI_BUSY path,
  unlike Mock/Study Plan 503 and ATS saved-BUSY-report).
- Apply idempotency check runs after deadline/status checks (re-click after
  close errors); withdraw allowed from OFFERED/DECLINED; ACCEPTED student
  can apply again; `placement_opt_out` unenforced; round results have no
  ordering; offer paperwork deadline unenforced; study-plan `save_plan`
  doesn't enforce requested days/hours; mock answered-count can inflate
  after a mid-turn AI_BUSY; ATS general check with no profile skills caps
  the score at 60.
- Signup with an existing PENDING_VERIFICATION email ignores the new
  password/name/college and re-sends OTP for the old account; email lookup
  is global, not per-college; a DISABLED account can be reactivated via
  signup + OTP (verify has no status check).
- Company file download is broader than intended (any file owned by an
  applied student, not just the application resume); dept can download any
  own-college file; downloads are not audit-logged.
- Seed bugs: Prepare `is_free` always false; demo-student seed needs drives
  that no seed creates; scenario dates anchored to Dec 2026.
- Resume-agent `downloadPath` misses the `/api/v1` prefix.
- Test-data pollution in the demo college (timestamped Acme companies/drives)
  and the `prepare.test` leftover-row / terms-version isolation issues
  (README.md). Stored ATS demo report text contains "[object Object]"
  (AI content artifact, regenerate to clean).
- Sidebar at 1366×660: nav scrolls, a row can sit half-cut (pre-screensize
  shell; fix preserved on branch `backup/middlepath-141f725`, restore is
  Deep's pending decision).

## Dead code / duplication

`startJobs` unused · `REFRESH_SECRET` unused · `studentImportFields` /
`roundImportFields` exported, never imported · unused `previousActive` query
in study-plan generate · dept `companyRoutes` mounted twice in `app.ts` ·
`export default router` mid-file in `studentRoutes.ts` · company round-result
duplicates `applyRoundResult` · `ui.tsx` vs `astryx-ui.tsx` duplicate kits ·
17 non-Clay style variants shipped, reachable only via `?style=` ·
`@langchain/openai` dependency unused · stale comments (`llm.ts` "ollama
everywhere", style-context branch name).

## Doc-vs-code mismatches (RULES.md / DESIGN.md)

- Email "Resend primary, Gmail SMTP backup" — no mailer implementation.
- "CI: GitHub Actions" — no workflow in repo. "Frontend: 27 routes" — now 36.
  "Next: Phase 5/6" — both built. DB schema section documents only early
  tables; later tables (imports, AI, prepare, offers…) are prose-only.
- "Neon websocket pool, supports transactions" — code uses Neon HTTP driver.
  "Node 22 + bcrypt" — package declares Node 24.x, uses `bcryptjs`.
- "`college_id` on every tenant table" — 23 of 40 tables lack it directly.
- Rule 4 verification "engine flag" — no flag exists. Rule 7 consent gates
  sharing — consent written, never checked on view/download/export.
  Rule 11 resume required — only when `resumeRequired`. Rule 12
  college-configurable offer policy — no config. Rule 13 every sensitive
  action audit-logged — many are not (BUSINESS-RULES.md). Rule 15 temp
  password force-change — gate exists, change flow doesn't.
- "Pages never call axios directly" / "same schemas validate frontend
  forms" — several pages use the `api` instance directly; frontend forms
  are largely hand-validated.
- Dept/company UI is not Clay/Astryx-styled despite DESIGN.md scope.

## Security cleanup pending (Deep's actions, all unconfirmed)

Revoke chat-pasted GitHub tokens · rotate Neon password · rotate
Ollama/Groq keys · delete/rotate temp Resend key · rotate pasted Gemini key ·
set `GEMINI_API_KEY` in Vercel dashboard (never paste in chat). Pushes go
through the GitHub App only. Also: JWT code has a dev fallback secret if
`ACCESS_SECRET` is unset — confirm it is set in every environment.
