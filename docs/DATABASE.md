# PlacePath — Database

Verified from `apps/express/src/db/schema/` (14 files) at `94f686d`.

**Totals:** 40 tables · 322 columns · 85 FKs (all `ON DELETE/UPDATE NO ACTION`,
no cascades) · 2 Postgres enums · 25 CHECK constraints · 11 unique indexes +
inline `colleges.code` unique · **no non-unique secondary indexes**.

Conventions: `id` is `uuid` PK generated in app code (`uuidv7()` defaultFn, no
DB-side default) unless noted. `created_at`/`updated_at` are
`timestamptz NOT NULL DEFAULT now()`; `updated_at` has no trigger — code must
set it. Money/percentages are `numeric`, never float. Hashes only for
passwords/OTP/tokens. Only 17 tables carry `college_id` directly; the rest
inherit tenancy through a parent row.

Runtime client: Drizzle + **Neon HTTP** driver (`db/index.ts`) — not a
websocket pool (RULES.md is stale here). LangGraph checkpoint tables are
created by `PostgresSaver.setup()` in the same database; they are not Drizzle
tables and not in migrations.

## Enums and status values

Postgres enums (only 2, in `schema/auth.ts`):

- `user_role`: `SUPER_ADMIN`, `STUDENT`, `COLLEGE_DEPARTMENT`, `COMPANY`
- `user_status`: `PENDING_VERIFICATION`, `ACTIVE`, `DISABLED`

CHECK-constrained varchar sets:

| Column | Values |
|---|---|
| `consent_texts.type`, `consents.type` | TERMS, PRIVACY, DRIVE_SHARE |
| `consents.status` | GIVEN, WITHDRAWN |
| `student_profiles.gender`, `drives.gender_criterion` | null, MALE, FEMALE, OTHER |
| `profile_field_verifications.field_key` | CGPA, ACTIVE_BACKLOGS, TENTH_PERCENT, TWELFTH_PERCENT, DIPLOMA_PERCENT, GAP_YEARS |
| `profile_field_verifications.status` | UNVERIFIED, VERIFIED, REJECTED |
| `drives.work_mode` | ONSITE, REMOTE, HYBRID |
| `drives.status` | DRAFT, PUBLISHED, CLOSED, CANCELLED |
| `files.purpose` | RESUME |
| `applications.status` | APPLIED, SHORTLISTED, REJECTED, IN_ROUNDS, OFFERED, ACCEPTED, DECLINED, WITHDRAWN |
| `round_results.result` | PASS, FAIL, ABSENT |
| `offers.status` | ISSUED, ACCEPTED, DECLINED, REVOKED, EXPIRED |
| `import_jobs.type` / `.status` | STUDENTS, ROUND_RESULTS / PREVIEW, CONFIRMED |
| `import_job_rows.status` | VALID, DUPLICATE, ERROR, IMPORTED |
| `resume_drafts.status` | BUILDING, READY |
| `resume_sections.type` | SUMMARY, PROJECTS, SKILLS, EXPERIENCE, ACHIEVEMENTS, EDUCATION |
| `prep_resources.category` | DSA, APTITUDE, CORE_CS, SQL, WEB, SYSTEM_DESIGN, HR, COMPANY |
| `prep_resources.type` | WEBSITE, VIDEO, PRACTICE, ARTICLE, PDF |
| `prep_resources.difficulty` | BEGINNER, INTERMEDIATE, ADVANCED |
| `prep_progress.status` | TODO, DONE |
| `study_plans.status` | ACTIVE, ARCHIVED |

Free-text status/type columns (app-validated only, no CHECK): `otp_codes.purpose`
(EMAIL_VERIFY/PASSWORD_RESET), `invitations.status`
(PENDING/ACCEPTED/EXPIRED/REVOKED), `skills.category`, `drive_change_log.field`,
`applications.flag` (INELIGIBLE_NOW), `application_events.type`,
`notifications.type`, `audit_logs.action/target_type`, `ats_reports.band`
(STRONG/OKAY/NEEDS_WORK), `mock_interviews.round_type`
(TECHNICAL/HR/MIXED), `mock_interviews.status` (IN_PROGRESS/COMPLETED).

## Tables

### Auth & tenancy (`schema/auth.ts`)

- **colleges** — tenant root. `name vc(200)`, `code vc(20)` unique.
- **departments** — branches. `college_id?`, `company_id?` (anomalous, unused),
  `name`, `code vc(20)`, `is_active` default true. Unique `(college_id, code)`.
- **users** — all accounts. `college_id?` (null only SUPER_ADMIN),
  `company_id?`, `email`, `password_hash`, `full_name`, `role` (enum),
  `status` (enum, default PENDING_VERIFICATION), `email_verified_at?`,
  `must_change_password`, `temp_password_expires_at?`. Unique
  `(college_id, email)` — nullable college means duplicate super-admin emails
  are not DB-prevented.
- **otp_codes** — `user_id`, `code_hash`, `purpose vc(30)`, `expires_at`
  (10 min), `used_at?`.
- **refresh_tokens** — `user_id`, `token_hash` (sha256), `expires_at` (7d),
  `revoked_at?`.
- **invitations** — `college_id`, `company_id?`, `email`, `role` (enum; DB
  allows any role, app restricts to dept/company), `token_hash`,
  `status` default PENDING, `expires_at` (7d), `invited_by`.

### Consents (`schema/consents.ts`)

- **consent_texts** — versioned texts per college: `college_id`, `type`,
  `version`, `body`, `is_current`, `published_by`. No unique constraint for
  one-current-per-type or version — app logic only.
- **consents** — acceptance rows: `college_id`, `user_id`, `consent_text_id`,
  `type`, `drive_id?` (**no FK** to drives), `status` default GIVEN,
  `given_at`, `withdrawn_at?`.

### Masters (`schema/masters.ts`)

- **batches** — `college_id`, `name vc(50)`, `graduation_year`, `is_active`.
  No unique on name/year.
- **skills** — `college_id`, `name vc(100)`, `category?` free text,
  `is_active`. Unique `(college_id, name)`. Masters are deactivated, never deleted.

### Profile (`schema/profile.ts`)

- **student_profiles** — PK is `user_id`. `college_id`, `roll_number?`
  (unique per college), `phone?`, `department_id?`, `batch_id?`, `section?`,
  `gender?`, `current_semester?` (CHECK 1–8), `cgpa numeric(4,2)?`
  (CHECK 0–10), `active_backlogs?`, `tenth/twelfth/diploma_percent?`,
  `gap_years?`, `github/linkedin/portfolio_url?`, `placement_opt_out`
  (stored, never enforced).
- **profile_field_verifications** — one row per academic field:
  `college_id`, `student_id`, `field_key`, `status` default UNVERIFIED,
  `rejection_reason?`, `reviewed_by?`, `reviewed_at?`. Unique
  `(student_id, field_key)`. Record-only today — nothing reads it for
  eligibility (verification SKIP, see BUSINESS-RULES.md).
- **student_skills** — join, composite PK `(student_id, skill_id)`, `college_id`.

### Companies (`schema/companies.ts`)

- **companies** — `college_id`, `name` (unique per college), `website?`,
  `sector?`, `created_by`.

### Drives (`schema/drives.ts`)

- **drives** — `college_id`, `company_id`, `title`, `role_title`,
  `description?`, `location?`, `work_mode` default ONSITE,
  `package_min/max_lpa numeric(6,2)?`, `openings?`, `apply_deadline`,
  `status` default DRAFT, `resume_required` default true, eligibility
  (`min_cgpa?`, `max_backlogs?`, `min_tenth/twelfth_percent?`,
  `max_gap_years?`, `gender_criterion?` — null = no rule), `created_by`,
  `published_at?`.
- **drive_departments / drive_batches / drive_skills** — join tables,
  composite PKs, no timestamps. Departments+batches = who may apply;
  skills = listed skills for the match count.
- **drive_change_log** — `drive_id`, `changed_by`, `field` free text,
  `old_value?`, `new_value?`, `reason?`.

### Applications & files (`schema/applications.ts`)

- **files** — file metadata, bytes outside DB: `college_id`, `owner_id`,
  `purpose` (only RESUME), `original_name`, `stored_name`, `mime_type`
  (client-supplied), `size_bytes`.
- **resumes** — `student_id`, `file_id`, `is_active`, `parsed_text?`
  (unpdf extract). One-active is app logic; no partial unique index.
- **applications** — one per student per drive (unique
  `(drive_id, student_id)`): `college_id`, `drive_id`, `student_id`,
  `status` default APPLIED, `profile_snapshot jsonb` (frozen at apply),
  `resume_file_id?`, `frozen_resume_file_id?` (set at shortlist),
  `flag?` (INELIGIBLE_NOW), `applied_at`.
- **application_events** — timeline: `application_id`, `type` free text,
  `note?`, `actor_id?`.
- **notifications** — `user_id`, `type` free text, `title`, `body?`, `is_read`.

### Operations (`schema/operations.ts`)

- **rounds** — `drive_id`, `name`, `scheduled_at?`. No order/status/type.
- **round_results** — unique `(round_id, application_id)`: `result`,
  `score numeric(5,2)?`, `note?`, `marked_by?`.
- **round_attendance** — unique `(round_id, application_id)`, `confirmed_at`.
- **offers** — `application_id`, `drive_id`, `student_id`,
  `package_lpa numeric(6,2)`, `status` default ISSUED, `expires_at`,
  `paperwork_deadline?` (migration 0018, display only), `responded_at?`.
  No unique per application — history rows possible.
- **audit_logs** — `college_id`, `actor_id?`, `action`, `target_type`,
  `target_id?` (polymorphic, no FK), `details jsonb?`.

### Imports (`schema/imports.ts`)

- **import_jobs** — `college_id`, `type`, `round_id?`, `status` default
  PREVIEW, `file_name?`, `credentials_downloaded_at?`, `credentials_file?`,
  `created_by?`, `confirmed_at?`.
- **import_job_rows** — `job_id`, `row_number`, `data jsonb`, `status`,
  `message?`, `created_user_id?`.

### AI features

- **resume_drafts** (`schema/resumeAgent.ts`) — `student_id`, `title`
  default 'My resume', `status` BUILDING/READY.
- **resume_sections** — `draft_id`, `type` (6 values), `title`,
  `bullets jsonb` default `[]`, `done`, `sort_order`.
- **prep_resources** (`schema/prepare.ts`) — `college_id`, `title vc(160)`
  (unique per college), `url vc(500)`, `description?`, `category`, `type`,
  `difficulty`, `skill_id?`, `company_id?`, `is_free`, `is_active`,
  `sort_order`, `created_by?`.
- **prep_progress** — unique `(student_id, resource_id)`, `status` TODO/DONE.
- **study_plans** (`schema/studyPlan.ts`) — `student_id`, `drive_id?`,
  `title`, `hours_per_day`, `start_date`, `status` ACTIVE/ARCHIVED.
  Total days is not stored.
- **study_plan_days** — `plan_id`, `day_number`, `date`, `focus`.
- **study_plan_tasks** — `day_id`, `title`, `resource_id?`, `minutes`
  default 30, `done`, `sort_order`.
- **ats_reports** (`schema/atsCheck.ts`) — `student_id`, `drive_id?`,
  `resume_id`, `score`, `band`, `report jsonb` (components + analysis +
  aiStatus).
- **mock_interviews** (`schema/mockInterview.ts`) — `student_id`,
  `drive_id?`, `round_type`, `total_questions`, `status` default
  IN_PROGRESS, `report jsonb?`, `completed_at?`.

## Migrations 0000–0018

DDL only, no data backfills. Journal + snapshots in `drizzle/meta/`.

| # | Adds/changes |
|---|---|
| 0000 | `user_role` (3 roles), `user_status`, colleges, otp_codes (with `attempts`), users (with lockout columns) |
| 0001 | departments |
| 0002 | SUPER_ADMIN role; invitations, refresh_tokens; nullable college_id; **drops OTP attempts + login lockout columns** (excluded security extras) |
| 0003 | consent_texts, consents, batches, skills, profile_field_verifications, student_profiles, student_skills |
| 0004 | departments.is_active |
| 0005 | companies; company_id on departments/invitations/users |
| 0006 | drives + 3 join tables + drive_change_log |
| 0007 | files, resumes, applications, application_events, notifications |
| 0008 | rounds, round_results, offers, audit_logs; applications.frozen_resume_file_id + flag |
| 0009 | round_attendance |
| 0010 | import_jobs, import_job_rows |
| 0011 | users.temp_password_expires_at, import_jobs.credentials_file |
| 0012 | import_jobs.round_id |
| 0013 | resume_drafts, resume_sections |
| 0014 | prep_resources, prep_progress |
| 0015 | study_plans, study_plan_days, study_plan_tasks |
| 0016 | ats_reports |
| 0017 | mock_interviews |
| 0018 | offers.paperwork_deadline |

Applying: no `db:migrate` script, nothing runs on startup. From the Muse VM,
drizzle-kit migrate fails on SSL — generate SQL, apply via Neon `sql.query()`
split on `--> statement-breakpoint`, insert SHA-256 into
`drizzle.__drizzle_migrations`. Shared package rebuild needed after schema
changes that touch shared Zod types.
