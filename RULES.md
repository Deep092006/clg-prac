# PlacePath — Rules, Tech Stack, DB Schema, Code Style

This file is the single source of truth for how PlacePath is built.
If code and this file disagree, stop and fix one of them.

## 1. Build rules

- Build step by step. One step at a time, verify it, then move.
- No decision is taken silently. Compare options, pick one, write it here.
- Nothing extra. Build only what the current step needs.
- Every step ends with proof: typecheck, tests, curl output, or a screenshot.
  Never claim "tested" without showing commands and outputs.
- Committed is not pushed. Always say which one it is.
- Secrets never go in git or chat. `.env` locally, platform secrets in CI.
  A leaked secret gets rotated the same day.
- Files stay small. When a controller passes ~400 lines, split it the same day.
- Tests are self-sufficient: every test file creates its own data.
  No test depends on leftover state from another file.

## 2. Tech stack

| Layer | Choice | Why |
|---|---|---|
| Language | TypeScript everywhere | One language, shared types, safer refactors |
| Backend | Node 22 + Express 5 | Simple, well-known; modular monolith, not microservices |
| Database | PostgreSQL (Neon in dev) | Relational data with real constraints; one database only |
| ORM | Drizzle ORM + drizzle-kit | SQL you can read; migrations are plain SQL files |
| DB driver | Neon serverless (websocket pool) | Works with Neon, supports transactions |
| Validation | Zod (shared package) | Same schemas validate API input and frontend forms |
| Frontend | Next.js (App Router) + React | One framework for pages and routing |
| HTTP client | Axios, one `api.ts` | Single place for base URL, token attach, auto-refresh |
| Forms | react-hook-form | Less boilerplate, works with Zod |
| Styling | CSS variables in `globals.css` | Designer slice maps 1:1 onto tokens |
| Auth | JWT access + rotating refresh tokens, bcrypt | Stateless API, revocable sessions |
| Email | Resend (primary), Gmail SMTP (backup) | SMTP is blocked from many clouds |
| Storage | Abstraction: local disk now, ImageKit later | Swap provider without touching feature code |
| Resume parsing | unpdf (local) | Free, private; needs Node 22 |
| Tests | Vitest + supertest; curl suite | API tests catch real breaks; curl proves the live server |
| Monorepo | Turborepo + pnpm workspaces | apps + shared packages, one install |
| CI | GitHub Actions (fresh DB) | Catches "works on my DB" bugs |
| IDs | uuidv7 | Time-ordered, index-friendly |

## 3. Architecture

- Monorepo: `apps/express` (backend), `apps/web` (frontend), `packages/shared` (Zod schemas + types).
- Backend is **feature-based**: everything for one feature lives in one folder
  under `src/features/<feature>/` (routes + controller together).
- Shared helpers live in `src/lib/`, one job each (eligibility, match, deadline, storage, mailer, audit).
- Middleware in `src/middleware/` (auth, terms gate, validate, error).
- DB schema split by group under `src/db/schema/`, re-exported from `index.ts`.
- Frontend: all server calls go through `lib/api.ts` functions. Pages never call axios directly.

## 4. Code style

Write code the way a good student writes it by hand: short, direct, readable top to bottom.

- **Inline checks in the handler.** No separate check-helper layer.
  The handler reads: find things, check things, do the work, respond.
- **No extra validation or advanced tricks.** Zod in the route (one line) handles shape.
  The controller handles business rules with plain `if` statements.
- **As small as possible.** If a handler is long, the feature is probably two features.
- **Hard types become beginner-simple.** No `keyof typeof` gymnastics, no `as never`,
  no dynamic column maps. One explicit `if` per field.
- **Errors are explicit:** `throw new AppError(404, "NOT_FOUND", "Drive not found")`.
- **Database chains are broken across lines** — one call per line.
- **Blank line** after every function, and between logical blocks.
- **No big lines.** If a line is hard to scan, break it.
- **Comments: short, casual, human English. No step numbers.**
  Big concepts (bcrypt, JWT, hashing) get one plain line.
  Comments explain why, not how.
- **Names say what things are:** `studentFacts()`, `loadRules()`, `applicantRow()`.
- **Bad IDs are 404, never 500:** every `:id` param passes `isUuid()` first.
- **Numbers from the DB:** Postgres numeric arrives as string — one `num()` helper converts.

Example:

```ts
// accept the invite and make the account active
export async function acceptInvite(req: Request, res: Response) {

  const { token, password } = req.body;

  // find the invite
  const inviteRows = await db
    .select()
    .from(invitations)
    .where(eq(invitations.tokenHash, hashToken(token)));

  if (inviteRows.length === 0) {
    throw new AppError(400, "INVALID_INVITE", "Invite link is not valid");
  }

  // make the user (password hash goes to db, never the real password)
  const userRows = await db
    .insert(users)
    .values({
      collegeId: invite.collegeId,
      email: invite.email,
      passwordHash: await bcrypt.hash(password, 10),
      role: invite.role,
      status: "ACTIVE",
    })
    .returning();

  res.json({ data: { id: userRows[0].id } });
}
```

## 5. DB schema rules

- **UUIDv7 primary keys** everywhere.
- **`college_id` on every tenant table from day one.** Every query filters by the
  caller's college. Another college's row = 404, never leaked.
- **Enum hybrid:** stable enums (role, statuses) are Postgres enums;
  evolving lists are `text` + Zod + CHECK constraint.
- **Money and percentages are `numeric`**, never float.
- **Snapshots where history matters:** applications store the profile snapshot at
  apply time; shortlist freezes the resume. Later edits never rewrite history.
- **Constraints enforce rules** (unique indexes, CHECKs) even if app code has a bug.
- **Hashes only:** passwords and OTP codes are stored hashed, never plain.

## 6. DB schema (current)

### colleges
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | uuidv7 |
| name | varchar(200) | |
| code | varchar(20) unique | |
| created_at | timestamptz | |

### users
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | uuidv7 |
| college_id | uuid FK → colleges | tenancy; null only for SUPER_ADMIN |
| email | varchar(200) | unique with college_id |
| password_hash | varchar(200) | bcrypt hash only |
| full_name | varchar(200) | |
| role | user_role enum | SUPER_ADMIN / STUDENT / COLLEGE_DEPARTMENT / COMPANY |
| status | user_status enum | PENDING_VERIFICATION / ACTIVE / DISABLED |
| email_verified_at | timestamptz | null until OTP verified |
| must_change_password | boolean | temp password accounts |
| created_at / updated_at | timestamptz | |

### otp_codes
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | uuidv7 |
| user_id | uuid FK → users | |
| code_hash | varchar(200) | hash only, never the plain code |
| purpose | varchar(30) | EMAIL_VERIFY / PASSWORD_RESET |
| expires_at | timestamptz | 10 minutes |
| used_at | timestamptz | one-time use |
| created_at | timestamptz | |

### departments
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | uuidv7 |
| college_id | uuid FK → colleges | tenancy; null only for SUPER_ADMIN |
| name | varchar(200) | department name |
| code | varchar(20) | unique with college_id |
| created_at | timestamptz | |

### refresh_tokens
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | uuidv7 |
| user_id | uuid FK → users | |
| token_hash | varchar(200) | sha256 hash only |
| expires_at | timestamptz | 7 days |
| revoked_at | timestamptz | null while alive |
| created_at | timestamptz | |

### consent_texts / consents
- consent_texts: college_id, type (TERMS/PRIVACY/DRIVE_SHARE), version, body,
  is_current (one current per college+type), published_by
- consents: college_id, user_id, consent_text_id, type, drive_id (null until
  drives exist), status (GIVEN/WITHDRAWN), given_at, withdrawn_at
- Terms gate: after protect, a user whose TERMS/PRIVACY acceptance is older
  than the current version gets 403 TERMS_ACCEPTANCE_REQUIRED. Signup and
  accept-invite need accept_terms: true and write consent rows.

### batches / skills (masters)
- batches: college_id, name (2027), graduation_year, is_active
- skills: college_id, name (unique in college), category, is_active
- departments double as the branch list (code, name, is_active)
- Masters are never deleted, only deactivated (is_active = false)

### student_profiles / profile_field_verifications / student_skills
- student_profiles: user_id PK, college_id, roll_number (unique in college),
  phone, department_id, batch_id, section, gender, current_semester, cgpa,
  active_backlogs, tenth/twelfth/diploma percent, gap_years, links,
  placement_opt_out. Empty row auto-created at OTP verify.
- profile_field_verifications: one row per academic field
  (CGPA/ACTIVE_BACKLOGS/TENTH_PERCENT/TWELFTH_PERCENT/DIPLOMA_PERCENT/GAP_YEARS),
  status UNVERIFIED/VERIFIED/REJECTED. Editing a field resets it to UNVERIFIED.
- student_skills: student_id + skill_id PK, college_id. PUT replaces all.

### companies
- companies: college_id, name (unique in college), website, sector,
  created_by. Dept manages via /dept/companies.
- users.company_id: company users belong to a company, others null.
- invitations.company_id: COMPANY invites must carry a company of the
  invite's college (400 without, 404 if wrong college); accept-invite
  copies it to the user. Department invites keep it null.

### drives (+ drive_departments, drive_batches, drive_skills, drive_change_log)
- drives: college_id, company_id, title, role_title, description,
  location, work_mode, package_min/max_lpa, openings, apply_deadline,
  status (DRAFT/PUBLISHED/CLOSED/CANCELLED), resume_required, eligibility
  (min_cgpa, max_backlogs, min_tenth/twelfth_percent, max_gap_years,
  gender_criterion — null = no rule), created_by, published_at.
- drive_departments / drive_batches: who may apply. drive_skills: listed
  skills for the match count.
- Deadline edits extend-only (400 DEADLINE_CANNOT_SHRINK). Eligibility
  edits on a PUBLISHED drive need a reason (400 REASON_REQUIRED). Every
  deadline/eligibility/status change writes drive_change_log.
- CLOSED/CANCELLED drives cannot be edited. Publish needs a future deadline.
- Eligibility engine (lib/eligibility.ts): pure function, every rule
  answers in words ("CGPA 6.5 is below 7.5"), missing profile field =
  failed rule "not filled". 12th rule accepts diploma for lateral entry.
  Blank gap years counts as 0. Match = "N of M listed skills", never
  rejects. Student drives: GET /student/drives + /:id — PUBLISHED and
  CLOSED visible, DRAFT/CANCELLED 404; deadline_ist + time_left in words;
  can_apply = published + eligible + deadline not passed (resume check
  joins in Phase 3).

### invitations
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | uuidv7 |
| college_id | uuid FK → colleges | |
| email | varchar(200) | invited email |
| role | user_role enum | COLLEGE_DEPARTMENT or COMPANY only |
| token_hash | varchar(200) | sha256 hash only |
| status | varchar(20) | PENDING / ACCEPTED / EXPIRED / REVOKED |
| expires_at | timestamptz | 7 days |
| invited_by | uuid FK → users | |
| created_at | timestamptz | |

Roles and invites:
- SUPER_ADMIN: exactly one, seeded, platform-level (no college).
  Invites COLLEGE_DEPARTMENT and COMPANY.
- COLLEGE_DEPARTMENT: invites COMPANY only.
- Nobody creates a SUPER_ADMIN through the API.

Done since: consent_texts, consents, student_profiles, companies
(+ users.company_id link). Phase 3 done: resumes (PDF only, %PDF magic byte, 5 MB, local disk
uploads/ via lib/storage.ts swap point, unpdf text extract, one active),
apply flow (prechecks -> DRIVE_SHARE consent -> frozen profile snapshot;
idempotent per drive+student; withdraw + re-apply), applications list/
detail with timeline + who_acts_next, student home (readiness +
upcoming deadlines), notifications, file download rules (owner; own-
college dept; company only if student applied to its drive).
Tests run sequentially (fileParallelism false) — files share one db.

Phase 4 done: dept operations (applicants, bulk shortlist with resume
freeze, reject, rounds + PASS/FAIL/ABSENT results), offers (issue/
extend/revoke; accept auto-withdraws other applications; decline;
expiry returns application to IN_ROUNDS), company portal (dashboard,
own drives, candidates without withdrawn, shortlist/reject, round
scoring), exports (applicants Excel + resumes ZIP, audit-logged), dept
dashboard (placements by branch, actions needed), audit logs,
background jobs every 60s (drive auto-close at deadline, offer expiry).
Eligibility edits on published drives re-evaluate applications:
ineligible flagged INELIGIBLE_NOW, never auto-rejected.
Student drives list batch-loads join rows (no per-drive queries).

Backend Phase 1-4 complete.

Frontend v1 done (19 Dec): Next.js App Router in apps/web, 27 routes.
Structure: app/ pages per role (student, dept, company, admin), lib/
(api.ts with auto-refresh, auth.tsx context), components/ (shell sidebar,
ui badges, toast, drive-form). Design tokens are CSS variables in
globals.css (designer slice maps onto them). Backend CORS on
(CORS_ORIGIN, credentials). Terms gate redirects to /terms; consent
texts endpoint accepts logged-in users via optionalProtect.
Run: backend `pnpm --filter express dev` style (tsx src/server.ts,
port 4000), frontend `pnpm --filter web dev` (port 3000).

Next: designer slice polish (~23 Dec), Phase 5 (bulk import + AI
agent), Phase 6 (Prepare hub).

## 7. Business rules (never break)

1. Eligibility speaks in words — every rule returns a human reason.
2. Match is a count ("4 of 6 listed skills"), never a percentage.
3. Match never auto-rejects. Eligibility gates applying; match only informs.
4. Only verified academics count for eligibility. (19 Dec 2026: verification
   is skipped for now by Deep's call — entered profile values count until
   the verification plan lands and the engine flag flips.)
5. Deadlines are backend truth, shown in IST with relative time.
6. Apply is idempotent and snapshotted.
7. Consent gates sharing (company views, resume downloads, exports).
8. Shortlist freezes the resume.
9. Eligibility edits re-evaluate; offered students are flagged, never auto-rejected.
10. Deadlines extend only.
11. Apply requires an active resume.
12. Offer policy is college-configurable.
13. Every sensitive action is audit-logged.
14. Tenancy is absolute — cross-college access is 404.
15. Temp passwords expire in 7 days and force a change on first login.

## 8. Security (from day one)

- bcrypt passwords; JWT access (15 min) + rotating refresh tokens (httpOnly cookie).
- DB-backed protect: disabled users lose access immediately.
- Public signup creates STUDENT only; role field in signup → 403.
  Department and company accounts are invite-only.
- OTP: hashed, 10-minute expiry, one-time use.
- No lockout/attempt-blocking/rate-limiting for now (Deep's call: keep it
  student-simple; add later only if needed).
- Terms gate: current TERMS/PRIVACY consents required.
- Uploads: magic-byte validation, size limits, access-checked serving.
- CORS: explicit origin allowlist from env.


## Deployment (Vercel, live 19 Dec 2026)

- Web: https://placepath-web.vercel.app (project placepath-web, rootDirectory apps/web)
- API: https://placepath-api.vercel.app (project placepath-api, rootDirectory apps/express)
- Web proxies /api/* to the API via next.config rewrites (BACKEND_URL env), cookies stay first-party
- Deploy: /usr/bin/vercel deploy --prod from repo root; .vercel/project.json selects the project, re-link to switch (vercel link --project <name> --yes)
- Env: API needs DATABASE_URL, ACCESS_SECRET, REFRESH_SECRET, NODE_ENV=production; web needs BACKEND_URL + NEXT_PUBLIC_API_URL=/api/v1 (turbo.json passes them to the build)
- Known limits on Vercel: resume files go to /tmp (ephemeral) until ImageKit; 60s jobs do not run (deadlines still enforced at apply time, offer expiry will not auto-flip)
- Git auto-deploy not connected: Vercel GitHub app has no access to Deep092006/clg-prac yet
