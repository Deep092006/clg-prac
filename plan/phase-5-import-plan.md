# Phase 5 Plan — Bulk Import

Locked from v1 (Deep, 19 Dec): credentials CSV one-time download (dept-only, audit logged),
temp password 7-day + forced change, academics VERIFIED with source ADMIN_IMPORT,
welcome email as backup. AI Import Agent: LLM suggests mapping only, never writes.

## Steps

### 5.1 Schema + dry-run preview (students) — DONE 20 Dec (a446140)
- Tables: `import_jobs` (id, college_id, type STUDENT/ROUND_RESULTS, status PREVIEW/CONFIRMED, created_by, created_at), `import_job_rows` (id, job_id, row_number, raw jsonb, status VALID/DUPLICATE/ERROR, message, created_user_id nullable)
- `POST /dept/imports/students/preview` (multipart file) → parse → alias-map headers → validate every row → save job + rows → return counts + rows. Nothing created yet.
- Row validation: email format, roll unique in college and inside file, department + batch exist, cgpa 0–10, tenth/twelfth 0–100, backlogs ≥ 0, gap ≥ 0, name required.
- Files: `db/schema/imports.ts`, `lib/importParse.ts`, `features/department/importController.ts`, shared `importSchema`, route in deptRoutes.
- Tests: valid file preview counts; duplicate roll in file; bad cgpa row error; unknown department error; dept of other college gets 404 on job.

### 5.2 Confirm import (students)
- `POST /dept/imports/:id/confirm` → create users (STUDENT, temp password bcrypt, must_change_password, expires 7 days), profiles with academics + verification rows source ADMIN_IMPORT, skills matched by name (unknown skill = warning on row, skipped).
- `GET /dept/imports/:id/credentials` → CSV (roll, email, temp password), one-time only, audit logged; second download = 410.
- Welcome email via existing mailer (dev prints, Resend allowlist rules apply).
- Confirm twice = 400 already confirmed. Partial failures stay as row errors, valid rows still import.
- Tests: confirm creates users who can sign in with temp password; forced change gate hits; credentials download once; audit log written.

### 5.3 Round results import — DONE 20 Dec (03e7025)
- `POST /dept/imports/rounds/:roundId/preview` + confirm, same engine. Columns: roll_number or email, result PASS/FAIL/ABSENT, score optional.
- Applies results exactly like manual marking (PASS → IN_ROUNDS, FAIL → REJECTED, ABSENT correctable).
- Tests: import PASS/FAIL moves statuses; unknown roll = error row; re-import same round updates result.

### 5.4 Dept UI — DONE 20 Dec (a90c25d + fe1c940), built before 5.3 on Deep's call
- `/dept/imports`: template CSV download, upload, preview table with VALID/DUPLICATE/ERROR chips + messages, confirm button, credentials CSV download after confirm.
- Round results: import button on drive detail rounds section.
- Screenshot proof (desktop + mobile) before push, per visual proof rule.

### 5.5 (later decision) AI Import Agent
- Messy headers → LLM suggests column mapping → dept confirms mapping → same preview engine. LLM never writes to DB.

## Decisions to lock with Deep
1. Parser scope: **B locked (20 Dec)** — CSV + XLSX via exceljs.
2. Headers: **B locked (20 Dec)** — template download + alias mapping for common header variants; missing required column = clear error listing what is missing.
3. AI Import Agent: **B locked (20 Dec)** — parked to Phase 6; core import ships first.

## Changes after Deep's review (20 Dec)
- Manual column mapping added: parse endpoint + mapping screen when required columns are missing; "Adjust column mapping" on preview.
- 10th/12th percent removed from import completely (template, parsing, validation, confirm). Profile fields stay for students to fill themselves.

## Phase 5 complete (20 Dec 2026)
All steps live in production: 5.1 preview, 5.2 confirm, 5.3 round results, 5.4 dept UI.
GitHub main = 03e7025. Tests: imports 22/22, curl-imports 30/30.
Next: Phase 6 — Prepare hub, resume builder, AI Import Agent.
