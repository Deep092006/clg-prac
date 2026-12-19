# Phase 2 → 4 Implementation Plan (Drives → Apply → Operations)

Status: DRAFT — Deep's focus lock (19 Dec 2026): build straight through
Phase 4. Student data verification is SKIPPED for now (Deep's call):
evidence upload + verification queue are out; profile fields count as
entered. The verification table already exists, so verification can slot
in later by flipping one check in the eligibility engine.

Done so far: Phase 0 (setup), Phase 1 partial (auth+RBAC, consents,
masters, profile). Tests 53/53, curl 69 checks.

---

## Phase 2 — Drives + Eligibility/Match engines

### Goal
Department creates companies and drives with eligibility rules. Students
see drives with per-rule reasons in words and a skill match ("4 of 6
listed skills"). No apply yet — that is Phase 3.

### New tables
- `companies`: id, college_id, name, website, sector, created_by, created_at
- `users.company_id` (new column, nullable FK): company users belong to a company
- `invitations.company_id` (new column, nullable): invite carries the company
- `drives`: id, college_id, company_id, title, role_title, description,
  location, work_mode (ONSITE/REMOTE/HYBRID), package_min_lpa,
  package_max_lpa, openings, apply_deadline, status
  (DRAFT/PUBLISHED/CLOSED/CANCELLED), resume_required (default true),
  min_cgpa, max_backlogs, min_tenth_percent, min_twelfth_percent,
  max_gap_years, gender_criterion (nullable), created_by, published_at,
  created_at, updated_at
- `drive_departments`: drive_id + department_id (allowed departments)
- `drive_batches`: drive_id + batch_id (allowed batches)
- `drive_skills`: drive_id + skill_id (listed skills for match)
- `drive_change_log`: id, drive_id, changed_by, field, old_value,
  new_value, reason, created_at

### Eligibility engine (pure function, lib/eligibility.ts)
Input: student profile + drive. Output:
```
{ eligible: boolean,
  reasons: [ { rule: "CGPA", passed: true, message: "CGPA 8.4 meets 7.5+" } ],
  match: { matched: 4, total: 6, text: "4 of 6 listed skills" } }
```
Rules checked: department allowed, batch allowed, CGPA, backlogs, 10th,
12th/diploma, gap years, gender (only if drive sets it). Missing profile
field = failed rule with message "CGPA not filled". Match never rejects.
Verification skipped: entered values count (one flag flips later).

### APIs
| Method | Path | Who | Notes |
|---|---|---|---|
| POST | /dept/companies | DEPT | create company |
| GET | /dept/companies | DEPT | list |
| PATCH | /dept/companies/:id | DEPT | edit basics |
| POST | /dept/drives | DEPT | create DRAFT with rules + departments/batches/skills |
| GET | /dept/drives | DEPT | list own college drives |
| GET | /dept/drives/:id | DEPT | detail + applicant count |
| PATCH | /dept/drives/:id | DEPT | edit; deadline extend-only; eligibility change needs reason → change log |
| POST | /dept/drives/:id/publish | DEPT | DRAFT → PUBLISHED |
| POST | /dept/drives/:id/close | DEPT | PUBLISHED → CLOSED |
| POST | /dept/drives/:id/cancel | DEPT | → CANCELLED with reason |
| POST | /dept/drives/:id/clone | DEPT | copy as new DRAFT |
| GET | /student/drives | STUDENT | published drives + my eligibility + match + deadline IST + time left |
| GET | /student/drives/:id | STUDENT | detail + per-rule reasons + can_apply |

Invite change: dept invites company WITH company_id; accept-invite sets
users.company_id. Super admin invite for company also takes company_id
(company must exist in that college first — dept creates it).

### Tests (~18)
Engine unit tests (each rule pass/fail, missing field, match count),
drive CRUD, publish flow, deadline shrink → 400, eligibility edit without
reason → 400, student sees only PUBLISHED, other college drive → 404,
company invite carries company_id.

### Done-check
Dept creates company + drive, publishes; student lists drives and sees
correct reasons + match; curl proof saved.

---

## Phase 3 — Apply flow + Resumes + Notifications

### Goal
Student uploads a resume, applies to a drive (consent + snapshot),
tracks the application. In-app notifications for every status change.

### New tables
- `files`: id, college_id, owner_id, purpose (RESUME), original_name,
  stored_name, mime_type, size_bytes, created_at. Bytes on local disk
  (`uploads/`), storage swap point in lib/storage.ts (ImageKit later).
- `resumes`: id, student_id, file_id, is_active, parsed_text, created_at
- `applications`: id, college_id, drive_id, student_id, status
  (APPLIED/SHORTLISTED/REJECTED/IN_ROUNDS/OFFERED/ACCEPTED/DECLINED/
  WITHDRAWN), profile_snapshot (jsonb), resume_file_id, applied_at,
  updated_at. Unique (drive_id, student_id) = idempotent apply.
- `application_events`: id, application_id, type, note, actor_id, created_at
- `notifications`: id, user_id, type, title, body, is_read, created_at

### Apply flow
1. Precheck: drive PUBLISHED, deadline not passed (backend IST),
   eligible, active resume exists (resume_required), not already applied.
2. Student confirms DRIVE_SHARE consent → consent row written.
3. Application created with profile snapshot (copy of profile + skills).
4. Event APPLIED + notification to student.
5. Double-click / retry → same application returned (unique key).

Eligibility edit after applications exist: re-evaluate; ineligible
applicants flagged in dept view (not auto-rejected); offered students
only flagged (business rule).

### Resume handling (simple)
- Upload PDF only, max 5 MB, magic-byte check (%PDF).
- Text extract with unpdf (local, proven in v1) → parsed_text stored.
- One active resume; uploading a new one deactivates the old.
- Shortlist (Phase 4) freezes resume_file_id on the application.

### APIs
| Method | Path | Who | Notes |
|---|---|---|---|
| POST | /student/resumes | STUDENT | multipart upload, becomes active |
| GET | /student/resumes | STUDENT | my resumes |
| POST | /student/drives/:id/apply | STUDENT | consent + snapshot |
| GET | /student/applications | STUDENT | my applications + status |
| GET | /student/applications/:id | STUDENT | timeline (events) + who_acts_next |
| POST | /student/applications/:id/withdraw | STUDENT | withdraw |
| GET | /student/home | STUDENT | readiness checklist + upcoming deadlines |
| GET | /notifications | any | my notifications |
| POST | /notifications/:id/read | any | mark read |
| GET | /files/:id/download | owner/dept/company | access rules: owner always; dept of college; company only if student applied to their drive |

### Tests (~16)
Apply happy path, apply twice → same id, apply without resume → 400,
apply ineligible → 403 with reasons, apply after deadline → 400,
snapshot does not change when profile edited later, resume upload bad
file → 400, file download by stranger → 404, notifications created.

### Done-check
Student uploads resume, applies, sees timeline; dept sees applicant
count rise; curl proof saved.

---

## Phase 4 — Operations: rounds, offers, company portal

### Goal
Department and company run the drive: shortlist, rounds, results,
offers. Student accepts/declines. Exports and audit trail included.

### New tables
- `rounds`: id, drive_id, name, type (TEST/INTERVIEW/HR/OTHER), sequence,
  scheduled_at, venue_or_link, status (SCHEDULED/DONE/CANCELLED)
- `round_results`: id, round_id, application_id, status
  (PENDING/PASSED/FAILED/ABSENT), score (nullable), remarks,
  recorded_by, created_at. Unique (round_id, application_id).
- `offers`: id, application_id, drive_id, student_id, college_id,
  package_lpa, role_title, joining_date (nullable), status
  (ISSUED/ACCEPTED/DECLINED/EXPIRED/REVOKED), expires_at, issued_by,
  created_at
- `audit_logs`: id, college_id, actor_id, action, entity, entity_id,
  details (jsonb), created_at

### Flows
- **Shortlist:** dept or company moves APPLIED → SHORTLISTED (bulk ok).
  Resume freezes (application.resume_file_id locked). Reject → REJECTED
  with optional reason. Every move writes event + notification + audit.
- **Rounds:** dept creates rounds in sequence. Shortlisted students enter
  round 1. Record results (pass/fail/absent + score). Passed move to
  next round; failed → REJECTED. Absent can be resolved (re-schedule or
  reject). Company can score rounds too.
- **Offers:** dept issues offer to a passed student (package, expiry).
  Student accepts → ACCEPTED; other active applications auto-withdraw
  (simple default policy). Decline → DECLINED, student back in pool.
  Expired offers auto-expire via background job. Revoke by dept.
- **Exports:** applicants Excel (exceljs) + resume ZIP (archiver).
  Consent-gated: only students who applied (DRIVE_SHARE given).
- **Background jobs (simple setInterval in server, 60s):** close drives
  past deadline, expire offers, notify on both.
- **Dashboards:** dept (counts, upcoming rounds, actions needed,
  branch-wise placement stats), company (own drives, candidates).

### APIs (main ones)
| Method | Path | Who |
|---|---|---|
| GET | /dept/drives/:id/applicants | DEPT (filter by status) |
| POST | /dept/applications/bulk-status | DEPT (shortlist/reject many) |
| POST | /dept/drives/:id/rounds | DEPT |
| PATCH | /dept/rounds/:id | DEPT (schedule/status) |
| POST | /dept/rounds/:id/results | DEPT (bulk results) |
| POST | /dept/applications/:id/offer | DEPT |
| PATCH | /dept/offers/:id | DEPT (extend/revoke) |
| GET | /dept/drives/:id/export.xlsx | DEPT |
| GET | /dept/drives/:id/resumes.zip | DEPT |
| GET | /dept/dashboard | DEPT |
| GET | /dept/audit-logs | DEPT |
| GET | /student/offers | STUDENT |
| POST | /student/offers/:id/accept | STUDENT |
| POST | /student/offers/:id/decline | STUDENT |
| GET | /company/dashboard | COMPANY |
| GET | /company/drives | COMPANY |
| GET | /company/drives/:id/candidates | COMPANY |
| POST | /company/applications/:id/shortlist | COMPANY |
| POST | /company/applications/:id/reject | COMPANY |
| POST | /company/rounds/:id/results | COMPANY (scoring) |
| GET | /company/applications/:id/resume | COMPANY (consent-gated) |

### Tests (~20)
Shortlist freezes resume, bulk status, round pass/fail movement, absent
resolution, offer issue→accept (others withdrawn), offer expiry job,
company sees only own drive candidates, company resume download without
application → 404, export contains only consented, audit rows written,
cross-college → 404 everywhere.

### Done-check
Full drive lifecycle by curl: create → publish → apply → shortlist →
2 rounds → offer → accept. Exports download. Company portal works.

---

## Build order (step by step, each step = implement → test → curl → commit)

1. **P2.1** companies + company invite link (users.company_id)
2. **P2.2** drives CRUD + publish/close/cancel/clone + change log
3. **P2.3** eligibility + match engine (unit tests first)
4. **P2.4** student drives list/detail
5. **P3.1** files + local storage + resume upload/parse
6. **P3.2** apply flow + snapshot + consent
7. **P3.3** applications timeline + withdraw + student home
8. **P3.4** notifications + file access rules
9. **P4.1** applicants + bulk shortlist/reject + resume freeze
10. **P4.2** rounds + results (+ company scoring)
11. **P4.3** offers + accept/decline + auto-withdraw + expiry job
12. **P4.4** company portal APIs
13. **P4.5** exports (Excel + ZIP) + dashboards + audit logs
14. **P4.6** background jobs (drive auto-close, offer expiry) + full
    lifecycle curl proof

Frontend checkpoints (designer slice ~23 Dec): after P2.4, student
drives screens can be built; after P3.3, apply screens; after P4.3,
offers + dept operations screens. Backend stays ahead of frontend.

## Rules that stay locked
- Eligibility speaks in words; match is "N of M listed skills", never %.
- Deadlines backend IST; deadline edits extend-only with change log.
- Apply is idempotent + snapshotted; shortlist freezes resume.
- Consent gates company views/downloads/exports.
- Tenancy absolute: cross-college = 404.
- Sensitive actions audit-logged.
- Student-simple code, English comments, no advanced extras.
- Verification skipped for now (Deep, 19 Dec): entered profile values
  count for eligibility. Verification returns later as its own plan.
