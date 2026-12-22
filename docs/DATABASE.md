# PlacePath — Database

> 🎯 **The full placement lifecycle in one relational model.**
> 40 tables covering auth, tenancy, drives, applications, offers, imports, and AI prep.

> **TL;DR**
> - 40 tables · 322 columns · 85 FKs · 2 Postgres enums · 25 CHECKs.
> - History-preserving FKs (`NO ACTION`, no cascades); 11 unique indexes + `colleges.code`; 0 non-unique secondary indexes today.
> - Only 17 tables carry `college_id`; the rest inherit via a parent.
> - Runtime: Drizzle + Neon HTTP driver (not a websocket pool).
> - Verified from `apps/express/src/db/schema/` (14 files) at `94f686d`.

- Entry: [README.md](README.md)
- Architecture: [ARCHITECTURE.md](ARCHITECTURE.md)
- Rules: [BUSINESS-RULES.md](BUSINESS-RULES.md)
- Roadmap: [ROADMAP.md](ROADMAP.md)

---

## ✨ Schema strengths

| Strength | How it shows up |
|---|---|
| 🗂️ 40-table domain model | Auth → drives → applications → rounds → offers → AI, one schema |
| ✅ CHECK constraints | 25 CHECKs pin status/type values at the database level |
| 💰 Exact money | Packages/percentages are `numeric`, never float |
| 📸 Snapshots | `profile_snapshot` frozen at apply; resume frozen at shortlist |
| 🧾 Audit trail | `audit_logs`, `application_events`, `drive_change_log` keep history |
| 🔐 Hash-only secrets | Passwords, OTP codes, and tokens stored as hashes only |
| 🏫 Tenancy by design | 17 tables carry `college_id`; children inherit via their parent |
| 🪜 Incremental migrations | 19 migrations (`0000`–`0018`), DDL only, each feature added cleanly |

## 📊 Totals

| Item | Value |
|---|---|
| Tables | 40 |
| Columns | 322 |
| FKs | 85 |
| FK delete/update | All `ON DELETE/UPDATE NO ACTION`, no cascades |
| Postgres enums | 2 |
| CHECK constraints | 25 |
| Unique indexes | 11 + inline `colleges.code` unique |
| Non-unique secondary indexes | 0 today — tracked in [ROADMAP.md](ROADMAP.md) |

## 📐 Conventions

- `id` is `uuid` PK, generated in app code.
- Default: `uuidv7()` defaultFn, no DB-side default.
- Exceptions are noted per table.
- `created_at` / `updated_at`: `timestamptz NOT NULL DEFAULT now()`.
- `updated_at` is set by app code today (no DB trigger).
- Money/percentages: `numeric`, never float.
- Hashes only for passwords/OTP/tokens.
- Only 17 tables carry `college_id` directly.
- The rest inherit tenancy through a parent row.

## ⚙️ Runtime client

- Drizzle + **Neon HTTP** driver (`db/index.ts`) — serverless-friendly, no pool to manage.
- Note: RULES.md describes a websocket pool; the code uses the HTTP driver.
- LangGraph checkpoint tables live in the same database.
- They are created by `PostgresSaver.setup()`.
- They are not Drizzle tables.
- They are not in migrations.

## 🏷️ Enums and status values

### Postgres enums (only 2, in `schema/auth.ts`)

| Enum | Values |
|---|---|
| `user_role` | `SUPER_ADMIN`, `STUDENT`, `COLLEGE_DEPARTMENT`, `COMPANY` |
| `user_status` | `PENDING_VERIFICATION`, `ACTIVE`, `DISABLED` |

### CHECK-constrained varchar sets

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
| `import_jobs.type` | STUDENTS, ROUND_RESULTS |
| `import_jobs.status` | PREVIEW, CONFIRMED |
| `import_job_rows.status` | VALID, DUPLICATE, ERROR, IMPORTED |
| `resume_drafts.status` | BUILDING, READY |
| `resume_sections.type` | SUMMARY, PROJECTS, SKILLS, EXPERIENCE, ACHIEVEMENTS, EDUCATION |
| `prep_resources.category` | DSA, APTITUDE, CORE_CS, SQL, WEB, SYSTEM_DESIGN, HR, COMPANY |
| `prep_resources.type` | WEBSITE, VIDEO, PRACTICE, ARTICLE, PDF |
| `prep_resources.difficulty` | BEGINNER, INTERMEDIATE, ADVANCED |
| `prep_progress.status` | TODO, DONE |
| `study_plans.status` | ACTIVE, ARCHIVED |

### Free-text status/type columns

- App-validated only, no CHECK.

| Column | Values / note |
|---|---|
| `otp_codes.purpose` | EMAIL_VERIFY / PASSWORD_RESET |
| `invitations.status` | PENDING / ACCEPTED / EXPIRED / REVOKED |
| `skills.category` | Free text |
| `drive_change_log.field` | Free text |
| `applications.flag` | INELIGIBLE_NOW |
| `application_events.type` | Free text |
| `notifications.type` | Free text |
| `audit_logs.action` | Free text |
| `audit_logs.target_type` | Free text |
| `ats_reports.band` | STRONG / OKAY / NEEDS_WORK |
| `mock_interviews.round_type` | TECHNICAL / HR / MIXED |
| `mock_interviews.status` | IN_PROGRESS / COMPLETED |

## 🗺️ ER diagrams (by domain)

- Diagrams show main tables/relations only.
- Full facts for all 40 tables are in the tables below.
- `?` in field lists below = nullable.

### 1. Auth, tenancy, consents, masters, profile

```mermaid
erDiagram
    colleges ||--o{ departments : "has"
    colleges ||--o{ users : "has"
    colleges ||--o{ invitations : "has"
    colleges ||--o{ consent_texts : "has"
    colleges ||--o{ consents : "has"
    colleges ||--o{ batches : "has"
    colleges ||--o{ skills : "has"
    colleges ||--o{ companies : "has"
    users ||--o{ otp_codes : "has"
    users ||--o{ refresh_tokens : "has"
    users ||--|| student_profiles : "has"
    users ||--o{ profile_field_verifications : "has"
    users ||--o{ student_skills : "has"
    skills ||--o{ student_skills : "in"
    consent_texts ||--o{ consents : "accepted in"
    users ||--o{ consents : "gives"
    departments ||--o{ student_profiles : "in"
    batches ||--o{ student_profiles : "in"
```

### 2. Drives, applications, files

```mermaid
erDiagram
    colleges ||--o{ drives : "has"
    companies ||--o{ drives : "runs"
    drives ||--o{ drive_departments : "allows"
    departments ||--o{ drive_departments : "in"
    drives ||--o{ drive_batches : "allows"
    batches ||--o{ drive_batches : "in"
    drives ||--o{ drive_skills : "lists"
    skills ||--o{ drive_skills : "in"
    drives ||--o{ drive_change_log : "changes"
    users ||--o{ files : "owns"
    users ||--o{ resumes : "has"
    files ||--o{ resumes : "stored as"
    drives ||--o{ applications : "receives"
    users ||--o{ applications : "applies"
    applications ||--o{ application_events : "timeline"
    users ||--o{ notifications : "receives"
```

### 3. Operations and imports

```mermaid
erDiagram
    drives ||--o{ rounds : "has"
    rounds ||--o{ round_results : "has"
    applications ||--o{ round_results : "in"
    rounds ||--o{ round_attendance : "has"
    applications ||--o{ round_attendance : "in"
    applications ||--o{ offers : "gets"
    drives ||--o{ offers : "for"
    users ||--o{ offers : "receives"
    colleges ||--o{ audit_logs : "has"
    users ||--o{ audit_logs : "acts"
    colleges ||--o{ import_jobs : "has"
    rounds ||--o{ import_jobs : "for"
    import_jobs ||--o{ import_job_rows : "has"
    users ||--o{ import_job_rows : "created"
```

### 4. AI features

```mermaid
erDiagram
    users ||--o{ resume_drafts : "has"
    resume_drafts ||--o{ resume_sections : "has"
    colleges ||--o{ prep_resources : "has"
    skills ||--o{ prep_resources : "tagged"
    companies ||--o{ prep_resources : "tagged"
    users ||--o{ prep_progress : "tracks"
    prep_resources ||--o{ prep_progress : "in"
    users ||--o{ study_plans : "has"
    drives ||--o{ study_plans : "for"
    study_plans ||--o{ study_plan_days : "has"
    study_plan_days ||--o{ study_plan_tasks : "has"
    prep_resources ||--o{ study_plan_tasks : "uses"
    users ||--o{ ats_reports : "has"
    drives ||--o{ ats_reports : "for"
    resumes ||--o{ ats_reports : "checks"
    users ||--o{ mock_interviews : "has"
    drives ||--o{ mock_interviews : "for"
```

## 🗂️ Tables (all 40)

### Auth & tenancy (`schema/auth.ts`)

| Table | Key fields | Notes |
|---|---|---|
| `colleges` | `name vc(200)`, `code vc(20)` | Tenant root. `code` unique |
| `departments` | `college_id?`, `company_id?`, `name`, `code vc(20)`, `is_active` default true | Branches. `company_id?` present in schema, currently unused. Unique `(college_id, code)` |
| `users` | `college_id?`, `company_id?`, `email`, `password_hash`, `full_name`, `role` (enum), `status` (enum, default PENDING_VERIFICATION), `email_verified_at?`, `must_change_password`, `temp_password_expires_at?` | All accounts. `college_id?` null only SUPER_ADMIN. Unique `(college_id, email)`. Nullable college means duplicate super-admin emails are not DB-prevented today |
| `otp_codes` | `user_id`, `code_hash`, `purpose vc(30)`, `expires_at`, `used_at?` | `expires_at` = 10 min |
| `refresh_tokens` | `user_id`, `token_hash` (sha256), `expires_at`, `revoked_at?` | `expires_at` = 7d |
| `invitations` | `college_id`, `company_id?`, `email`, `role` (enum), `token_hash`, `status` default PENDING, `expires_at`, `invited_by` | DB allows any role; app restricts to dept/company. `expires_at` = 7d |

### Consents (`schema/consents.ts`)

| Table | Key fields | Notes |
|---|---|---|
| `consent_texts` | `college_id`, `type`, `version`, `body`, `is_current`, `published_by` | Versioned texts per college. One-current-per-type and versioning are enforced in app logic today |
| `consents` | `college_id`, `user_id`, `consent_text_id`, `type`, `drive_id?`, `status` default GIVEN, `given_at`, `withdrawn_at?` | Acceptance rows. `drive_id?` currently has no FK to drives — see [ROADMAP.md](ROADMAP.md) |

### Masters (`schema/masters.ts`)

| Table | Key fields | Notes |
|---|---|---|
| `batches` | `college_id`, `name vc(50)`, `graduation_year`, `is_active` | No unique on name/year |
| `skills` | `college_id`, `name vc(100)`, `category?` free text, `is_active` | Unique `(college_id, name)`. Masters are deactivated, never deleted |

### Profile (`schema/profile.ts`)

| Table | Key fields | Notes |
|---|---|---|
| `student_profiles` | PK is `user_id`. `college_id`, `roll_number?`, `phone?`, `department_id?`, `batch_id?`, `section?`, `gender?`, `current_semester?`, `cgpa numeric(4,2)?`, `active_backlogs?`, `tenth/twelfth/diploma_percent?`, `gap_years?`, `github/linkedin/portfolio_url?`, `placement_opt_out` | `roll_number?` unique per college. `current_semester?` CHECK 1–8. `cgpa` CHECK 0–10. `placement_opt_out` stored; enforcement tracked in [ROADMAP.md](ROADMAP.md) |
| `profile_field_verifications` | `college_id`, `student_id`, `field_key`, `status` default UNVERIFIED, `rejection_reason?`, `reviewed_by?`, `reviewed_at?` | One row per academic field. Unique `(student_id, field_key)`. Record-only today — eligibility does not read it yet (verification SKIP, see [BUSINESS-RULES.md](BUSINESS-RULES.md)) |
| `student_skills` | `college_id`, composite PK `(student_id, skill_id)` | Join table |

### Companies (`schema/companies.ts`)

| Table | Key fields | Notes |
|---|---|---|
| `companies` | `college_id`, `name`, `website?`, `sector?`, `created_by` | `name` unique per college |

### Drives (`schema/drives.ts`)

| Table | Key fields | Notes |
|---|---|---|
| `drives` | `college_id`, `company_id`, `title`, `role_title`, `description?`, `location?`, `work_mode` default ONSITE, `package_min/max_lpa numeric(6,2)?`, `openings?`, `apply_deadline`, `status` default DRAFT, `resume_required` default true, `created_by`, `published_at?` | Eligibility: `min_cgpa?`, `max_backlogs?`, `min_tenth/twelfth_percent?`, `max_gap_years?`, `gender_criterion?`. Null eligibility = no rule |
| `drive_departments` | Composite PK, no timestamps | Join table. Departments+batches = who may apply |
| `drive_batches` | Composite PK, no timestamps | Join table. Departments+batches = who may apply |
| `drive_skills` | Composite PK, no timestamps | Join table. Skills = listed skills for the match count |
| `drive_change_log` | `drive_id`, `changed_by`, `field` free text, `old_value?`, `new_value?`, `reason?` | Change history |

### Applications & files (`schema/applications.ts`)

| Table | Key fields | Notes |
|---|---|---|
| `files` | `college_id`, `owner_id`, `purpose` (only RESUME), `original_name`, `stored_name`, `mime_type`, `size_bytes` | File metadata; bytes outside DB. `mime_type` is client-supplied |
| `resumes` | `student_id`, `file_id`, `is_active`, `parsed_text?` | `parsed_text?` = unpdf extract. One-active is enforced in app logic today (no partial unique index yet) |
| `applications` | `college_id`, `drive_id`, `student_id`, `status` default APPLIED, `profile_snapshot jsonb`, `resume_file_id?`, `frozen_resume_file_id?`, `flag?`, `applied_at` | One per student per drive: unique `(drive_id, student_id)`. `profile_snapshot` frozen at apply. `frozen_resume_file_id?` set at shortlist. `flag?` = INELIGIBLE_NOW |
| `application_events` | `application_id`, `type` free text, `note?`, `actor_id?` | Timeline |
| `notifications` | `user_id`, `type` free text, `title`, `body?`, `is_read` | — |

### Operations (`schema/operations.ts`)

| Table | Key fields | Notes |
|---|---|---|
| `rounds` | `drive_id`, `name`, `scheduled_at?` | Lean model: order/status/type not stored |
| `round_results` | `result`, `score numeric(5,2)?`, `note?`, `marked_by?` | Unique `(round_id, application_id)` |
| `round_attendance` | `confirmed_at` | Unique `(round_id, application_id)` |
| `offers` | `application_id`, `drive_id`, `student_id`, `package_lpa numeric(6,2)`, `status` default ISSUED, `expires_at`, `paperwork_deadline?`, `responded_at?` | `paperwork_deadline?` from migration 0018, display only. No unique per application, so offer history rows are kept |
| `audit_logs` | `college_id`, `actor_id?`, `action`, `target_type`, `target_id?`, `details jsonb?` | `target_id?` polymorphic, no FK |

### Imports (`schema/imports.ts`)

| Table | Key fields | Notes |
|---|---|---|
| `import_jobs` | `college_id`, `type`, `round_id?`, `status` default PREVIEW, `file_name?`, `credentials_downloaded_at?`, `credentials_file?`, `created_by?`, `confirmed_at?` | — |
| `import_job_rows` | `job_id`, `row_number`, `data jsonb`, `status`, `message?`, `created_user_id?` | — |

### AI features

| Table | Schema file | Key fields | Notes |
|---|---|---|---|
| `resume_drafts` | `schema/resumeAgent.ts` | `student_id`, `title` default 'My resume', `status` BUILDING/READY | — |
| `resume_sections` | `schema/resumeAgent.ts` | `draft_id`, `type` (6 values), `title`, `bullets jsonb` default `[]`, `done`, `sort_order` | — |
| `prep_resources` | `schema/prepare.ts` | `college_id`, `title vc(160)`, `url vc(500)`, `description?`, `category`, `type`, `difficulty`, `skill_id?`, `company_id?`, `is_free`, `is_active`, `sort_order`, `created_by?` | `title` unique per college |
| `prep_progress` | `schema/prepare.ts` | `status` TODO/DONE | Unique `(student_id, resource_id)` |
| `study_plans` | `schema/studyPlan.ts` | `student_id`, `drive_id?`, `title`, `hours_per_day`, `start_date`, `status` ACTIVE/ARCHIVED | Total days is not stored |
| `study_plan_days` | `schema/studyPlan.ts` | `plan_id`, `day_number`, `date`, `focus` | — |
| `study_plan_tasks` | `schema/studyPlan.ts` | `day_id`, `title`, `resource_id?`, `minutes` default 30, `done`, `sort_order` | — |
| `ats_reports` | `schema/atsCheck.ts` | `student_id`, `drive_id?`, `resume_id`, `score`, `band`, `report jsonb` | `report` = components + analysis + aiStatus |
| `mock_interviews` | `schema/mockInterview.ts` | `student_id`, `drive_id?`, `round_type`, `total_questions`, `status` default IN_PROGRESS, `report jsonb?`, `completed_at?` | — |

## 🪜 Migrations 0000–0018

- DDL only, no data backfills.
- Journal + snapshots in `drizzle/meta/`.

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

## 🚀 Applying migrations

- Current flow: no `db:migrate` script yet, and nothing runs on startup.
- A one-command migrate script is tracked in [ROADMAP.md](ROADMAP.md).
- Note: from the Muse VM, drizzle-kit migrate fails on SSL, so the method below is used.

**Working method**

- [ ] Generate SQL.
- [ ] Apply via Neon `sql.query()`.
- [ ] Split on `--> statement-breakpoint`.
- [ ] Insert SHA-256 into `drizzle.__drizzle_migrations`.

- Rebuild shared package after schema changes that touch shared Zod types.
- Runbook: [README.md](README.md)

## 🗺️ Roadmap

- Current-state notes above are tracked in [ROADMAP.md](ROADMAP.md):
  - Non-unique secondary indexes, `db:migrate` script.
  - `consents.drive_id` FK, DB-level one-active / one-current constraints.
  - `placement_opt_out` enforcement, verification reads in eligibility.
