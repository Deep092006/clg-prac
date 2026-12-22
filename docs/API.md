# PlacePath — API Reference

> 🎯 **105 routes, one consistent contract.**
> Student, department, company, and AI features — grouped by role, same envelope everywhere.

> **📌 TL;DR**
> - **105 unique routes**, verified from route + controller source at `94f686d`.
> - Base path is `/api/v1` (except `/health`).
> - Success is `{data: …}`. Errors are `{error:{code,message}}`.
> - Core API is `snake_case`. AI + prepare features are `camelCase`.
> - Rules behind these routes: [BUSINESS-RULES.md](./BUSINESS-RULES.md) · AI detail: [AI-FEATURES.md](./AI-FEATURES.md)

## ✨ API strengths

| Strength | How it shows up |
|---|---|
| 🧭 Grouped by role/feature | Auth, student, department, company, and AI sections below |
| 📦 Consistent envelope | Success `{data: …}`, errors `{error:{code,message}}` |
| 🔐 Clear auth model | One shorthand (Pub / Opt / A / S / D / C) covers all 105 routes |
| 🏫 Tenancy-safe | Cross-tenant or malformed ids return 404, never leak existence |
| ✅ Shared validation | Zod schemas from `@placepath/shared` on core routes |
| 🤖 Graceful AI failures | ATS returns a report with `aiStatus:"BUSY"`; mock/study return `503 AI_BUSY` |

## 🔢 Route count

- 103 router registrations.
- Plus `GET /health`.
- Plus file download.
- Total: **105 unique routes**.
- `app.ts` mounts dept + company routes twice (mounted count 108);
  the second mount is unreachable today — see [ROADMAP.md](./ROADMAP.md).

| Section | Routes | Main auth |
|---|---:|---|
| Health + Auth | 12 | Pub / A |
| Consents | 4 | Opt / A / D |
| Masters | 9 | A reads, D writes |
| Student core | 20 | S (notifications: A) |
| Department | 36 | D |
| Company portal | 6 | C |
| Student AI features | 17 | S |
| File download | 1 | A |
| **Total** | **105** | — |

## 📐 Conventions

### Envelope + status

- Base: `/api/v1`, except `/health`.
- Success body: `{data: …}`.
- Default status: `200`.
- Creates: `201`, where shown below.
- Error body: `{error:{code,message}}`.

### Auth shorthand

| Code | Meaning |
|---|---|
| **Pub** | Public |
| **Opt** | `optionalProtect` |
| **A** | Any logged-in role |
| **S** | Student + `passwordChangeGate` + `termsGate` |
| **D** | `COLLEGE_DEPARTMENT` |
| **C** | `COMPANY` |

Common auth errors:

- `401 UNAUTHORIZED`
- `403 FORBIDDEN`
- `403 PASSWORD_CHANGE_REQUIRED` — S routes.
- `403 TERMS_ACCEPTANCE_REQUIRED` — S routes + masters reads.

### Validation + naming

- [ ] `validate(schema)` = shared Zod, body only.
- [ ] First Zod issue → `400 VALIDATION_ERROR`.
- [ ] AI / prepare / import bodies are hand-validated.
- [ ] Query / param schemas: none.
- [ ] Cross-tenant or malformed ids → `404`.
- [ ] Current state: some AI/prepare ids are not UUID-guarded and can `500`.
  - Tracked in [ROADMAP.md](./ROADMAP.md).
- [ ] Core API fields are `snake_case`.
- [ ] AI + prepare fields are `camelCase`.
- [ ] A few endpoints return raw DB rows:
  - dept prepare, study plan, resume agent.

### Request / auth flow

Mental model only — not a middleware-order claim.

```mermaid
flowchart TD
    A["Client request"] --> B["Route match: 105 unique routes"]
    B --> C{"Auth shorthand"}
    C -->|"Pub / Opt"| D["No login needed, or optional"]
    C -->|"A / D / C"| E["Login + role check"]
    C -->|"S"| F["Login + password gate + terms gate"]
    D --> G["Body validation"]
    E --> G
    F --> G
    G -->|"Zod or hand-validated"| H["Controller"]
    H --> I["Success: data envelope"]
    H --> J["Error: code + message"]
```

## 🔐 Health + Auth (12)

User shape:

```text
{id, email, full_name, role, college_id, company_id, status, must_change_password}
```

| Route | Auth | Request → Response / errors |
|---|---|---|
| `GET /health` | Pub | → `{data:{status:"ok"}}` |
| `POST /auth/signup` | Pub | `college_code,email,password,full_name,accept_terms=true` → 201 `{user_id,status}` |
| `POST /auth/verify-otp` | Pub | `email,code` → `{access_token,user}` + refresh cookie |
| `POST /auth/resend-otp` | Pub | `email` → `{sent:true}` (+ `dev_otp` in demo mode) |
| `POST /auth/signin` | Pub | `email,password` → `{access_token,user}` + cookie |
| `POST /auth/refresh` | cookie | Rotates refresh → `{access_token}` + new cookie |
| `POST /auth/signout` | cookie | Revokes refresh → `{signed_out:true}`, always 200 |
| `POST /auth/forgot-password` | Pub | `email` → `{sent:true}` (+ `dev_otp` in demo mode, see below) |
| `POST /auth/reset-password` | Pub | `email,code,password` → `{reset:true}` |
| `GET /auth/me` | A | → `{user}` |
| `POST /auth/invitations` | SUPER_ADMIN/D | `email,role` + opt `college_code,company_id` → 201 `{invite_id}` (+ `dev_invite_link` in demo mode) |
| `POST /auth/accept-invite` | Pub | `token,password,full_name,accept_terms=true` → `{access_token,user}` + cookie |

Auth error + edge notes:

- Signup: any `role` in body → `403`.
- Signup: `404 COLLEGE_NOT_FOUND`.
- Signup: `409 EMAIL_EXISTS` — active accounts only.
  - Pending/disabled email → fresh OTP instead.
- Verify OTP: `400 INVALID_OTP` / `400 OTP_EXPIRED`.
- Signin: `401 INVALID_CREDENTIALS`.
- Signin: `403 TEMP_PASSWORD_EXPIRED` / `403 EMAIL_NOT_VERIFIED`.
- Refresh: `401 INVALID_REFRESH`.
- Reset password: clears must-change flag.
- Reset password: revokes refresh tokens.
- **Demo mode OTP/invite display:** mail provider is picked by `MAIL_PROVIDER`
  (`console` default | `azure` | `resend`). In console mode signup/resend/forgot
  responses include `dev_otp` and invite creation includes `dev_invite_link`, so
  the UI can show them (Deep's call, 22 Dec). With a real provider (`azure` needs
  `ACS_CONNECTION_STRING` + `ACS_SENDER_ADDRESS`; `resend` needs `RESEND_API_KEY`)
  these fields disappear from every response — never expose an OTP or invite
  token with a real mailer. Mail send failure → `503 MAIL_SEND_FAILED` with a
  clean retry message (forgot-password stays silent so it never reveals whether
  an email exists).
- **Azure managed-domain rate limit:** 5 emails/minute, 10/hour, cannot be
  raised — testing/demo only. Real student OTP volume needs a verified custom
  domain or another provider.
- Invitation permission matrix: [ARCHITECTURE.md](./ARCHITECTURE.md).

## 📜 Consents (4)

Consent rules: [BUSINESS-RULES.md](./BUSINESS-RULES.md#apply-snapshot-consent-withdraw).

| Route | Auth | Notes |
|---|---|---|
| `GET /consent-texts/current` | Opt | `?college_code=` if anonymous |
| `POST /consents/accept` | A | `consent_text_ids[]` must cover current TERMS/PRIVACY → `{accepted:true}` |
| `GET /consents` | A | Own history, newest first |
| `POST /dept/consent-texts` | D | `type,body` → 201 new current version; re-gates students |

- Current texts return TERMS / PRIVACY / DRIVE_SHARE.
- Shape: `[{id,type,version,body}]`.

## 🗂️ Masters (9)

- Reads: A + `termsGate`.
- Reads return own-college, active rows only.
- Writes: D only.

| Route | Auth | Notes |
|---|---|---|
| `GET /masters/departments` | A + termsGate | Active, own college |
| `GET /masters/batches` | A + termsGate | Active, own college |
| `GET /masters/skills` | A + termsGate | Active, own college |
| `POST /dept/masters/departments` | D | 201; `409 CODE_EXISTS/SKILL_EXISTS` |
| `POST /dept/masters/batches` | D | 201; `409 CODE_EXISTS/SKILL_EXISTS` |
| `POST /dept/masters/skills` | D | 201; `409 CODE_EXISTS/SKILL_EXISTS` |
| `PATCH /dept/masters/departments/:id` | D | Body `{is_active}` |
| `PATCH /dept/masters/batches/:id` | D | Body `{is_active}` |
| `PATCH /dept/masters/skills/:id` | D | Body `{is_active}` |

## 🎓 Student core (20)

### Response shapes

- **Profile:** fields + skills + `verification{}` + `missing_fields[]`.
- **Student-drive:** facts + `eligible`.
  - Plus `reasons[{rule,passed,message}]`.
  - Plus `match{matched,total,text}`.
  - Plus `can_apply`, `deadline_ist`, `time_left`.
- **Application:** `status`, `next_round`, drive summary, `who_acts_next`.
- **Offer:** package, status, expiry IST, paperwork deadline fields.

### Routes

| Route | Auth | Notes |
|---|---|---|
| `GET /student/profile` | S | Profile shape above |
| `PATCH /student/profile` | S | Partial update; `409 ROLL_EXISTS` |
| `PUT /student/skills` | S | `skill_ids[]` ≤ 30; replaces all |
| `GET /student/drives` | S | Own-college PUBLISHED + CLOSED, with eligibility |
| `GET /student/drives/:id` | S | DRAFT/CANCELLED hidden → `404` |
| `POST /student/resumes` | S | Multipart field `resume`; PDF magic bytes; ≤ 5MB → 201, becomes active |
| `GET /student/resumes` | S | List with `is_active` |
| `POST /student/drives/:id/apply` | S | See apply notes below |
| `GET /student/applications` | S | List |
| `GET /student/applications/:id` | S | Application + `timeline[]` |
| `POST /student/applications/:id/withdraw` | S | Blocked from ACCEPTED / REJECTED / WITHDRAWN |
| `POST /student/applications/:id/confirm-attendance` | S | `round_id`; idempotent; notifies dept |
| `GET /student/home` | S | Home summary, see below |
| `GET /notifications` | A | Latest 50 + `unread_count` |
| `POST /notifications/:id/read` | A | → `{read:true}` |
| `GET /student/offers` | S | Offer list |
| `POST /student/offers/:id/accept` | S | Auto-withdraws other applications; declines their open offers |
| `POST /student/offers/:id/decline` | S | Application → DECLINED |
| `GET /student/prepare/resources` | S | Filters `?category,skill_id,company_id` |
| `PUT /student/prepare/resources/:id/progress` | S | `{status:TODO\|DONE}` |

More student notes:

- Profile PATCH: changed academic fields reset to UNVERIFIED.
- Apply body: `accept_drive_share=true`.
- Apply checks eligibility.
- Apply checks resume, only if the drive requires it.
- Apply stores a profile snapshot.
- Apply is idempotent: existing application → `200`.
- Re-apply after withdraw → `201`.
- Apply errors: `403 NOT_ELIGIBLE`.
- Apply errors: `400 DRIVE_NOT_OPEN` / `DEADLINE_PASSED` / `RESUME_REQUIRED`.
- Home returns `ready_to_apply`, `missing_fields`, `has_active_resume`.
- Home returns `application_counts`, `upcoming_deadlines` (≤ 5).
- Prepare resources include per-category done/total.

Full apply rules: [BUSINESS-RULES.md](./BUSINESS-RULES.md#apply-snapshot-consent-withdraw).

## 🏢 Department (36)

- All dept routes are D.
- No terms gate. No password gate.

### Companies + drives (11)

| Route | Notes |
|---|---|
| `POST /dept/companies` | Create company |
| `GET /dept/companies` | List companies |
| `PATCH /dept/companies/:id` | Update company |
| `POST /dept/drives` | Create drive |
| `GET /dept/drives` | List drives |
| `GET /dept/drives/:id` | Drive detail |
| `PATCH /dept/drives/:id` | Deadline extend-only; see below |
| `POST /dept/drives/:id/publish` | Publish drive |
| `POST /dept/drives/:id/close` | Close drive |
| `POST /dept/drives/:id/cancel` | Cancel drive |
| `POST /dept/drives/:id/clone` | Clone drive |

- Drive PATCH: deadline can only extend.
- Eligibility change on PUBLISHED needs `reason`.
- That change also triggers re-evaluation.
- Detail: [BUSINESS-RULES.md](./BUSINESS-RULES.md#drives-and-deadlines).

### Operations (14)

| Route | Notes |
|---|---|
| `GET /dept/drives/:id/applicants` | Snapshot-based list, with match + flag |
| `GET /dept/applications/:id` | Snapshot + timeline |
| `POST /dept/drives/:id/shortlist` | `application_ids[1–200]`; APPLIED only, others skipped |
| `POST /dept/drives/:id/reject` | From APPLIED / SHORTLISTED / IN_ROUNDS |
| `POST /dept/drives/:id/rounds` | Create round |
| `GET /dept/drives/:id/rounds` | List rounds, with result counts |
| `POST /dept/rounds/:id/results` | `application_id,result,score?,note?`; upsert |
| `POST /dept/drives/:id/offers` | `application_id,package_lpa,expires_in_days?,paperwork_deadline?` → 201 |
| `POST /dept/offers/:id/extend` | `days` 1–30; ISSUED only |
| `POST /dept/offers/:id/revoke` | ISSUED only; application → REJECTED |
| `GET /dept/drives/:id/export/applicants.xlsx` | Binary XLSX; withdrawn excluded; audit-logged |
| `GET /dept/drives/:id/export/resumes.zip` | Binary ZIP; frozen resume preferred |
| `GET /dept/dashboard` | Status counts; placements by branch; upcoming rounds; actions needed |
| `GET /dept/audit-logs` | Latest 100; own college |

Operation notes:

- Shortlist freezes the resume.
- Shortlist returns `{shortlisted,skipped}`.
- Reject returns `{rejected,skipped}`.
- Round result PASS → IN_ROUNDS.
- Round result FAIL → REJECTED.
- Round result ABSENT → no status move.

### Imports (7)

Upload contract:

- Multipart field: `file`.
- File types: `.csv` / `.xlsx`, ≤ 5MB.
- Optional `mapping` JSON: field → header.
- No mapping? Headers are alias-guessed.
- Student columns required: `full_name,email,roll_number,department,batch`.
- Round columns: `result` + `roll_number` and/or `email`.

| Route | Notes |
|---|---|
| `POST /dept/imports/students/parse` | Parse student file |
| `POST /dept/imports/students/preview` | Preview student import |
| `POST /dept/imports/rounds/:roundId/parse` | Parse round-results file |
| `POST /dept/imports/rounds/:roundId/preview` | Preview round-results import |
| `GET /dept/imports/:id` | Import job detail |
| `POST /dept/imports/:id/confirm` | Dispatches by job type |
| `GET /dept/imports/:id/credentials` | One-time CSV; then `410 ALREADY_DOWNLOADED` |

- Confirm (students): creates temp-password accounts.
- Confirm (students): produces a credentials CSV.

Import rules: [BUSINESS-RULES.md](./BUSINESS-RULES.md#imports-and-temp-passwords).

### Prepare resources (4)

| Route | Notes |
|---|---|
| `GET /dept/prepare/resources` | List resources |
| `POST /dept/prepare/resources` | Create resource |
| `PATCH /dept/prepare/resources/:id` | Full-replace update |
| `DELETE /dept/prepare/resources/:id` | Soft delete: `isActive=false` |

- Body is `camelCase`.
- Response is raw DB rows.

## 💼 Company portal (6)

- All company routes are C.
- All are scoped by `company_id`.

| Route | Notes |
|---|---|
| `GET /company/dashboard` | Company dashboard |
| `GET /company/drives` | All statuses |
| `GET /company/drives/:id/candidates` | Withdrawn hidden; full snapshot |
| `POST /company/applications/:id/shortlist` | Shortlist one application |
| `POST /company/applications/:id/reject` | Reject one application |
| `POST /company/rounds/:id/results` | Same transitions as dept |

## 🤖 Student AI features (17)

- All AI routes are S.
- All AI bodies are `camelCase`.
- Behaviour + failure modes: [AI-FEATURES.md](./AI-FEATURES.md).

### ATS checker (3)

| Route | Notes |
|---|---|
| `POST /student/ats-check` | `{driveId?}` → 201 report |
| `GET /student/ats-check` | List reports |
| `GET /student/ats-check/:id` | One report |

- Report: `score`, `band`, `report{components,analysis,aiStatus}`.
- AI failure still returns 201, with `aiStatus:"BUSY"`.
- Errors: `400 NO_RESUME` / `400 RESUME_UNREADABLE`.

### Mock interview (5)

| Route | Notes |
|---|---|
| `POST /student/mock-interview/start` | `{driveId?,roundType?,totalQuestions? 5\|8}` → 201 |
| `GET /student/mock-interview` | List interviews |
| `GET /student/mock-interview/:id` | Messages, report, ≤ 5 suggested resources |
| `POST /student/mock-interview/:id/message` | `{text}` |
| `POST /student/mock-interview/:id/end` | End interview |

- AI failure → `503 AI_BUSY`.

### Study plan (4)

| Route | Notes |
|---|---|
| `POST /student/study-plan/generate` | `{hoursPerDay?,totalDays?,startDate?,driveId?}` → 201 |
| `GET /student/study-plan` | Plan, or `data:null` |
| `POST /student/study-plan/:id/message` | `{text}`; AI failure → `503 AI_BUSY` |
| `PATCH /student/study-plan/tasks/:taskId` | `{done}`; syncs prepare progress |

- Generate failure restores the old plan.
- Generate failure error: `502 PLAN_EMPTY`.

### Resume agent (5)

| Route | Notes |
|---|---|
| `POST /student/resume-agent/start` | → 201 draft |
| `POST /student/resume-agent/:draftId/message` | `{text}` |
| `GET /student/resume-agent/:draftId` | Draft detail |
| `PATCH /student/resume-agent/:draftId/sections/:sectionId` | `{bullets,title?}` |
| `POST /student/resume-agent/:draftId/pdf` | `{template? classic\|modern\|compact}` → 201 |

- Generated PDF becomes the active resume.
- Current state: AI failure here returns raw `500` (no `AI_BUSY` yet) — see [ROADMAP.md](./ROADMAP.md).

## 📥 File download (1)

`GET /files/:id/download` — any logged-in role (A).

Who is allowed:

- [ ] The file owner.
- [ ] Dept of the file's college.
- [ ] A company, if the owner has a non-WITHDRAWN application to any of its drives.

Access notes:

- Unauthorized → `404`. No existence leak.
- Current state: resume-agent `downloadPath` is returned without the `/api/v1` prefix.
  - Tracked in [ROADMAP.md](./ROADMAP.md).

## 🔗 See also

- [BUSINESS-RULES.md](./BUSINESS-RULES.md) — rules these routes enforce.
- [AI-FEATURES.md](./AI-FEATURES.md) — the 17 AI routes in depth.
- [ARCHITECTURE.md](./ARCHITECTURE.md) — invitation matrix + system shape.
- [ROADMAP.md](./ROADMAP.md) — current-state notes and next steps.
