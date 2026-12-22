# PlacePath — API Reference

Verified from route + controller source at `94f686d`. **105 unique routes**
(103 router registrations + `GET /health` + file download). `app.ts` mounts
dept company routes twice — second mount is dead; mounted count is 108.

Conventions:

- Base: `/api/v1` (except `/health`). Success `{data: …}`, default 200,
  creates 201 where shown. Errors `{error:{code,message}}`.
- Auth shorthand: **Pub** public · **Opt** optionalProtect · **A** any
  logged-in role · **S** student + passwordChangeGate + termsGate ·
  **D** COLLEGE_DEPARTMENT · **C** COMPANY. Common: `401 UNAUTHORIZED`,
  `403 FORBIDDEN`, `403 PASSWORD_CHANGE_REQUIRED` (S),
  `403 TERMS_ACCEPTANCE_REQUIRED` (S + masters reads).
- `validate(schema)` = shared Zod on body only; first issue →
  `400 VALIDATION_ERROR`. AI/prepare/import bodies are hand-validated.
  Query/param schemas: none. Cross-tenant/malformed ids → 404 (some AI/prepare
  ids are not UUID-guarded and can 500 — KNOWN-LIMITS.md).
- Core API is snake_case; AI + prepare features are camelCase. A few endpoints
  return raw DB rows (dept prepare, study plan, resume agent).

## Health + Auth (12)

User shape: `{id,email,full_name,role,college_id,company_id,status,must_change_password}`.

| Route | Auth | Request → Response / errors |
|---|---|---|
| `GET /health` | Pub | → `{data:{status:"ok"}}` |
| `POST /auth/signup` | Pub | `college_code,email,password,full_name,accept_terms=true` (any `role` → 403) → 201 `{user_id,status}`; `404 COLLEGE_NOT_FOUND`, `409 EMAIL_EXISTS` (active only; pending/disabled → fresh OTP) |
| `POST /auth/verify-otp` | Pub | `email,code` → `{access_token,user}` + refresh cookie; `400 INVALID_OTP/OTP_EXPIRED` |
| `POST /auth/resend-otp` | Pub | `email` → always `{sent:true}` |
| `POST /auth/signin` | Pub | `email,password` → `{access_token,user}` + cookie; `401 INVALID_CREDENTIALS`, `403 TEMP_PASSWORD_EXPIRED/EMAIL_NOT_VERIFIED` |
| `POST /auth/refresh` | cookie | rotates refresh → `{access_token}` + new cookie; `401 INVALID_REFRESH` |
| `POST /auth/signout` | cookie | revokes refresh → `{signed_out:true}` (always 200) |
| `POST /auth/forgot-password` | Pub | `email` → always `{sent:true}` |
| `POST /auth/reset-password` | Pub | `email,code,password` → `{reset:true}`; clears must-change, revokes refresh tokens |
| `GET /auth/me` | A | → `{user}` |
| `POST /auth/invitations` | SUPER_ADMIN/D | `email,role` + opt `college_code,company_id` → 201 `{invite_id}` (matrix in ARCHITECTURE.md) |
| `POST /auth/accept-invite` | Pub | `token,password,full_name,accept_terms=true` → `{access_token,user}` + cookie |

## Consents (4)

| Route | Auth | Notes |
|---|---|---|
| `GET /consent-texts/current` | Opt | `?college_code=` if anonymous → current TERMS/PRIVACY/DRIVE_SHARE `[{id,type,version,body}]` |
| `POST /consents/accept` | A | `consent_text_ids[]` must cover current TERMS/PRIVACY → `{accepted:true}` |
| `GET /consents` | A | own history, newest first |
| `POST /dept/consent-texts` | D | `type,body` → 201 new current version; re-gates students |

## Masters (9)

Reads: A + termsGate, own-college active rows. Writes: D only.

`GET /masters/departments|batches|skills` ·
`POST /dept/masters/departments|batches|skills` (201; `409 CODE_EXISTS/SKILL_EXISTS`) ·
`PATCH /dept/masters/{departments,batches,skills}/:id` with `{is_active}`.

## Student core (20)

Shapes: profile (fields + skills + `verification{}` + `missing_fields[]`);
student-drive (facts + `eligible`, `reasons[{rule,passed,message}]`,
`match{matched,total,text}`, `can_apply`, `deadline_ist`, `time_left`);
application (`status`, `next_round`, drive summary, `who_acts_next`);
offer (package, status, expiry IST, paperwork deadline fields).

| Route | Auth | Notes |
|---|---|---|
| `GET /student/profile` | S | profile shape |
| `PATCH /student/profile` | S | partial; changed academic fields reset to UNVERIFIED; `409 ROLL_EXISTS` |
| `PUT /student/skills` | S | `skill_ids[]` ≤30, replaces all |
| `GET /student/drives` | S | own-college PUBLISHED+CLOSED with eligibility |
| `GET /student/drives/:id` | S | DRAFT/CANCELLED hidden → 404 |
| `POST /student/resumes` | S | multipart field `resume`, PDF magic bytes, ≤5MB → 201, becomes active |
| `GET /student/resumes` | S | list with `is_active` |
| `POST /student/drives/:id/apply` | S | `accept_drive_share=true`; eligibility + resume (if required) + snapshot; idempotent 200 / re-apply 201; `403 NOT_ELIGIBLE`, `400 DRIVE_NOT_OPEN/DEADLINE_PASSED/RESUME_REQUIRED` |
| `GET /student/applications` | S | list |
| `GET /student/applications/:id` | S | + `timeline[]` |
| `POST /student/applications/:id/withdraw` | S | blocked from ACCEPTED/REJECTED/WITHDRAWN |
| `POST /student/applications/:id/confirm-attendance` | S | `round_id`; idempotent, notifies dept |
| `GET /student/home` | S | `ready_to_apply,missing_fields,has_active_resume,application_counts,upcoming_deadlines≤5` |
| `GET /notifications` | A | latest 50 + `unread_count` |
| `POST /notifications/:id/read` | A | `{read:true}` |
| `GET /student/offers` | S | offer list |
| `POST /student/offers/:id/accept` | S | auto-withdraws other applications, declines their open offers |
| `POST /student/offers/:id/decline` | S | application → DECLINED |
| `GET /student/prepare/resources` | S | `?category,skill_id,company_id`; resources + per-category done/total |
| `PUT /student/prepare/resources/:id/progress` | S | `{status:TODO\|DONE}` |

## Department (36) — all D, no terms/password gate

Companies/drives (11): `POST/GET /dept/companies`, `PATCH /dept/companies/:id`;
`POST/GET /dept/drives`, `GET/PATCH /dept/drives/:id` (deadline extend-only;
eligibility change on PUBLISHED needs `reason` + re-evaluation),
`POST /dept/drives/:id/publish|close|cancel|clone`.

Operations (14):

| Route | Notes |
|---|---|
| `GET /dept/drives/:id/applicants` | snapshot-based list with match + flag |
| `GET /dept/applications/:id` | snapshot + timeline |
| `POST /dept/drives/:id/shortlist` | `application_ids[1–200]`; APPLIED only, others skipped; freezes resume → `{shortlisted,skipped}` |
| `POST /dept/drives/:id/reject` | APPLIED/SHORTLISTED/IN_ROUNDS → `{rejected,skipped}` |
| `POST/GET /dept/drives/:id/rounds` | create/list with result counts |
| `POST /dept/rounds/:id/results` | `application_id,result,score?,note?`; PASS→IN_ROUNDS, FAIL→REJECTED, ABSENT→no move; upsert |
| `POST /dept/drives/:id/offers` | `application_id,package_lpa,expires_in_days?,paperwork_deadline?` → 201 |
| `POST /dept/offers/:id/extend` | `days 1–30`, ISSUED only |
| `POST /dept/offers/:id/revoke` | ISSUED only; application → REJECTED |
| `GET /dept/drives/:id/export/applicants.xlsx` | binary XLSX, withdrawn excluded, audit-logged |
| `GET /dept/drives/:id/export/resumes.zip` | binary ZIP, frozen resume preferred |
| `GET /dept/dashboard` | status counts, placements by branch, upcoming rounds, actions needed |
| `GET /dept/audit-logs` | latest 100, own college |

Imports (7) — multipart field `file`, `.csv`/`.xlsx` ≤5MB, optional `mapping`
JSON (field→header; alias-guessed otherwise). Student columns required:
`full_name,email,roll_number,department,batch`. Round columns: `result` +
`roll_number` and/or `email`.

`POST /dept/imports/students/parse|preview` ·
`POST /dept/imports/rounds/:roundId/parse|preview` ·
`GET /dept/imports/:id` · `POST /dept/imports/:id/confirm` (dispatches by job
type; students → temp-password accounts + credentials CSV) ·
`GET /dept/imports/:id/credentials` (one-time CSV, then `410 ALREADY_DOWNLOADED`).

Prepare resources (4): `GET/POST /dept/prepare/resources`,
`PATCH/DELETE /dept/prepare/resources/:id` (PATCH is full-replace; DELETE is
soft `isActive=false`). CamelCase body, raw DB rows returned.

## Company portal (6) — all C, scoped by company_id

`GET /company/dashboard` · `GET /company/drives` (all statuses) ·
`GET /company/drives/:id/candidates` (withdrawn hidden, full snapshot) ·
`POST /company/applications/:id/shortlist|reject` ·
`POST /company/rounds/:id/results` (same transitions as dept).

## Student AI features (17) — all S, camelCase

ATS (3): `POST /student/ats-check` `{driveId?}` → 201 report
(`score,band,report{components,analysis,aiStatus}`; AI failure still 201 with
`aiStatus:"BUSY"`; `400 NO_RESUME/RESUME_UNREADABLE`) ·
`GET /student/ats-check` · `GET /student/ats-check/:id`.

Mock interview (5): `POST /student/mock-interview/start`
`{driveId?,roundType?,totalQuestions? 5|8}` → 201 · `GET /student/mock-interview` ·
`GET /student/mock-interview/:id` (messages, report, ≤5 suggested resources) ·
`POST /student/mock-interview/:id/message` `{text}` ·
`POST /student/mock-interview/:id/end`. AI failure → `503 AI_BUSY`.

Study plan (4): `POST /student/study-plan/generate`
`{hoursPerDay?,totalDays?,startDate?,driveId?}` → 201 (failure restores old
plan, `502 PLAN_EMPTY`) · `GET /student/study-plan` (plan or `data:null`) ·
`POST /student/study-plan/:id/message` `{text}` (`503 AI_BUSY`) ·
`PATCH /student/study-plan/tasks/:taskId` `{done}` (syncs prepare progress).

Resume agent (5): `POST /student/resume-agent/start` → 201 draft ·
`POST /student/resume-agent/:draftId/message` `{text}` ·
`GET /student/resume-agent/:draftId` ·
`PATCH /student/resume-agent/:draftId/sections/:sectionId` `{bullets,title?}` ·
`POST /student/resume-agent/:draftId/pdf` `{template? classic|modern|compact}`
→ 201, becomes active resume. AI failure here is raw `500` (no AI_BUSY).

## File download (1)

`GET /files/:id/download` — any logged-in role. Allowed: owner; dept of the
file's college; company if the owner has a non-WITHDRAWN application to any
of its drives. Unauthorized → 404 (no existence leak). Note resume-agent's
returned `downloadPath` omits the `/api/v1` prefix (bug, KNOWN-LIMITS.md).
