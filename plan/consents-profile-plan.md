# Consents + Student Profile + Masters — Implementation Plan

Status: IMPLEMENTED 19 Dec 2026. Deep locked A+A (profile auto-create at OTP verify, free-edit with VERIFIED reset). One change from draft: existing departments table is the branch list (no separate branches table). Tests: profile.test.ts 23/23, full suite 53/53, curl-profile 13/13.
Follows: Auth + RBAC (done, 30/30 tests, curl 23/23 + errors 33/33, head `6c6e395`).

## 1. Goal

After login, a student accepts the current Terms/Privacy, fills a profile
(identity, academics, links, skills), and the department manages the master
lists the profile picks from (branches, batches, skills). Academic fields
start UNVERIFIED — the department verification queue is the next plan.

This is Phase 1's middle slice from the Rebuild Blueprint:
auth (done) → **consents + profile + masters (this plan)** →
evidence upload + verification queue (next plan).

## 2. Decisions (proposed — Deep locks)

| Decision | Choice | Why |
|---|---|---|
| Profile row | Auto-created empty at OTP verify | GET profile never 404s; frontend stays simple |
| Academic edit rule | Student edits freely; editing a VERIFIED field resets it to UNVERIFIED | Only verified academics count for eligibility (business rule 4), so free editing is safe |
| Verification storage | One row per academic field in `profile_field_verifications`, created UNVERIFIED when the field is first set | Dept queue (next plan) reads this table; no schema change later |
| Masters delete | No delete — deactivate only (`is_active = false`) | Old profiles keep pointing at real rows; history never breaks |
| Skills set | Replace-all: student sends the full skill id list | One simple call; no add/remove bookkeeping |
| Terms gate | Middleware after `protect`: accepted TERMS/PRIVACY older than current → 403 `TERMS_ACCEPTANCE_REQUIRED` | One place, every route covered; allowlist: `/consent-texts/current`, `/consents/accept`, `/auth/me`, `/auth/signout` |
| Signup consent | `accept_terms: true` required in signup; consent rows written at signup | Matches the signup checkbox; gate passes right after first login |
| Gender | text + Zod (`MALE` / `FEMALE` / `OTHER`), optional | Gap-10 lock: full fields, gender criterion supported later |
| Roll number | Unique inside one college (DB unique index) | Same roll in two colleges is fine; twice in one college is a data bug |

Deliberately NOT included (student-simple, Deep's rule):
optimistic-lock `version`, identity lock, IP/user-agent tracking on consents,
skill aliases (comes with AI import), readiness API (comes with resumes in
Phase 3 — v1's hard-coded-false readiness bug stays dead), evidence upload
and the dept verification queue (next plan, right after this one).

## 3. New DB tables

### consent_texts
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | uuidv7 |
| college_id | uuid FK → colleges | tenancy |
| type | text + CHECK | TERMS / PRIVACY / DRIVE_SHARE |
| version | int | 1, 2, 3… per type |
| body | text | the text the student reads |
| is_current | boolean | one current per (college, type) |
| published_by | uuid FK → users | |
| created_at | timestamptz | |

### consents
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | uuidv7 |
| college_id | uuid FK → colleges | tenancy |
| user_id | uuid FK → users | |
| consent_text_id | uuid FK → consent_texts | exact version accepted |
| type | text + CHECK | TERMS / PRIVACY / DRIVE_SHARE |
| drive_id | uuid null | set later for DRIVE_SHARE (Phase 3); column now, FK when drives exist |
| status | text + CHECK | GIVEN / WITHDRAWN |
| given_at | timestamptz | |
| withdrawn_at | timestamptz null | |

### branches / batches / skills (masters)
| Column | branches | batches | skills |
|---|---|---|---|
| id | uuid PK | uuid PK | uuid PK |
| college_id | FK | FK | FK |
| code | varchar(20), unique in college | — | — |
| name | varchar(200) | varchar(50) e.g. "2027" | varchar(100), unique in college |
| graduation_year | — | int | — |
| category | — | — | varchar(50) null |
| is_active | boolean default true | boolean | boolean |
| created_at | timestamptz | timestamptz | timestamptz |

### student_profiles
| Column | Type | Notes |
|---|---|---|
| user_id | uuid PK, FK → users | one profile per student |
| college_id | uuid FK → colleges | tenancy |
| roll_number | varchar(30) null | unique in college when set |
| phone | varchar(20) null | |
| branch_id | uuid FK → branches null | |
| batch_id | uuid FK → batches null | |
| section | varchar(10) null | free text (Gap-9 lock) |
| gender | text null | MALE / FEMALE / OTHER |
| current_semester | smallint null | 1–8, CHECK |
| cgpa | numeric(4,2) null | 0–10, CHECK |
| active_backlogs | smallint null | ≥ 0 |
| tenth_percent | numeric(5,2) null | 0–100 |
| twelfth_percent | numeric(5,2) null | 0–100 |
| diploma_percent | numeric(5,2) null | lateral entry |
| gap_years | smallint null | ≥ 0 |
| github_url / linkedin_url / portfolio_url | varchar(300) null | |
| placement_opt_out | boolean default false | student can sit out placements |
| created_at / updated_at | timestamptz | |

### profile_field_verifications
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | uuidv7 |
| college_id | uuid FK → colleges | tenancy |
| student_id | uuid FK → users | |
| field_key | text + CHECK | CGPA / ACTIVE_BACKLOGS / TENTH_PERCENT / TWELFTH_PERCENT / DIPLOMA_PERCENT / GAP_YEARS |
| status | text + CHECK | UNVERIFIED / VERIFIED / REJECTED |
| rejection_reason | varchar(300) null | dept fills this in the next plan |
| reviewed_by | uuid FK → users null | |
| reviewed_at | timestamptz null | |
| created_at / updated_at | timestamptz | unique (student_id, field_key) |

### student_skills
| Column | Type | Notes |
|---|---|---|
| student_id | uuid FK → users | PK part 1 |
| skill_id | uuid FK → skills | PK part 2 |
| college_id | uuid FK → colleges | tenancy |
| created_at | timestamptz | |

Schema change to existing code: `verifyOtp` also inserts the empty
`student_profiles` row for STUDENT users. Signup schema gains
`accept_terms: z.literal(true)`.

## 4. File map — which file lives where

```
packages/shared/src/
  consents.ts        zod: acceptConsents, publishConsentText + types
  profile.ts         zod: updateProfile, setSkills, createBranch/Batch/Skill + types
  index.ts           re-export both

apps/express/src/
  db/schema/
    consents.ts      consent_texts, consents
    masters.ts       branches, batches, skills
    profile.ts       student_profiles, profile_field_verifications, student_skills
    index.ts         export all
  middleware/
    termsGate.ts     current TERMS/PRIVACY check -> 403
  features/consents/
    consentRoutes.ts     GET /consent-texts/current, POST /consents/accept,
                         GET /consents, POST /dept/consent-texts
    consentController.ts
  features/masters/
    masterRoutes.ts      GET /masters/branches|batches|skills,
                         POST/PATCH /dept/masters/...
    masterController.ts
  features/student/
    studentRoutes.ts     GET/PATCH /student/profile, PUT /student/skills
    studentController.ts
  profile.test.ts        vitest + supertest (section 8)
```

Routes only wire middleware + validate + controller. Controllers hold the
logic with inline checks, our comment style. `app.ts` gains three route
groups; `termsGate` runs after `protect` on everything except its allowlist.

## 5. Zod schemas (packages/shared)

```ts
// consents.ts
export const acceptConsentsSchema = z.object({
  consent_text_ids: z.array(z.string().uuid()).min(1),
});

export const publishConsentTextSchema = z.object({
  type: z.enum(["TERMS", "PRIVACY", "DRIVE_SHARE"]),
  body: z.string().min(20),
});

// profile.ts — every field optional, PATCH style
export const updateProfileSchema = z.object({
  roll_number: z.string().min(1).max(30).optional(),
  phone: z.string().max(20).optional(),
  branch_id: z.string().uuid().optional(),
  batch_id: z.string().uuid().optional(),
  section: z.string().max(10).optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
  current_semester: z.number().int().min(1).max(8).optional(),
  cgpa: z.number().min(0).max(10).optional(),
  active_backlogs: z.number().int().min(0).optional(),
  tenth_percent: z.number().min(0).max(100).optional(),
  twelfth_percent: z.number().min(0).max(100).optional(),
  diploma_percent: z.number().min(0).max(100).optional(),
  gap_years: z.number().int().min(0).optional(),
  github_url: z.string().url().max(300).optional(),
  linkedin_url: z.string().url().max(300).optional(),
  portfolio_url: z.string().url().max(300).optional(),
  placement_opt_out: z.boolean().optional(),
});

export const setSkillsSchema = z.object({
  skill_ids: z.array(z.string().uuid()).max(30),
});

export const createBranchSchema = z.object({
  code: z.string().min(1).max(20),
  name: z.string().min(1).max(200),
});

export const createBatchSchema = z.object({
  name: z.string().min(1).max(50),
  graduation_year: z.number().int().min(2020).max(2100),
});

export const createSkillSchema = z.object({
  name: z.string().min(1).max(100),
  category: z.string().max(50).optional(),
});
```

Types come from `z.infer`, same as auth.

## 6. API design

Base: `/api/v1`. Success: `{ data: ... }`. Error: `{ error: { code, message } }`.

| Method | Path | Who | Body | Success | Main errors |
|---|---|---|---|---|---|
| GET | /consent-texts/current | public | — | 200 `[{ id, type, version, body }]` (TERMS, PRIVACY, DRIVE_SHARE) | — |
| POST | /consents/accept | any role | acceptConsentsSchema | 200 `{ accepted: true }` | 400 VALIDATION (ids must be the current TERMS + PRIVACY) |
| GET | /consents | any role | — | 200 own consent history | — |
| POST | /dept/consent-texts | COLLEGE_DEPARTMENT | publishConsentTextSchema | 201 new version, becomes current | 403 FORBIDDEN |
| GET | /masters/branches | any role | — | 200 active branches of caller's college | — |
| GET | /masters/batches | any role | — | 200 active batches | — |
| GET | /masters/skills | any role | — | 200 active skills | — |
| POST | /dept/masters/branches | COLLEGE_DEPARTMENT | createBranchSchema | 201 | 409 CODE_EXISTS |
| POST | /dept/masters/batches | COLLEGE_DEPARTMENT | createBatchSchema | 201 | — |
| POST | /dept/masters/skills | COLLEGE_DEPARTMENT | createSkillSchema | 201 | 409 SKILL_EXISTS |
| PATCH | /dept/masters/branches/:id | COLLEGE_DEPARTMENT | `{ is_active }` | 200 | 404 (bad uuid or other college) |
| PATCH | /dept/masters/batches/:id | COLLEGE_DEPARTMENT | `{ is_active }` | 200 | 404 |
| PATCH | /dept/masters/skills/:id | COLLEGE_DEPARTMENT | `{ is_active }` | 200 | 404 |
| GET | /student/profile | STUDENT | — | 200 profile + skills + per-field verification status + `missing_fields[]` | 403 FORBIDDEN (non-student) |
| PATCH | /student/profile | STUDENT | updateProfileSchema | 200 updated profile | 400 VALIDATION · 404 BRANCH_NOT_FOUND / BATCH_NOT_FOUND · 409 ROLL_EXISTS |
| PUT | /student/skills | STUDENT | setSkillsSchema | 200 `{ skills: [...] }` | 400 SKILL_NOT_FOUND (any bad id) |

Profile response shape (one call gives the frontend everything):

```json
{
  "data": {
    "user_id": "...", "full_name": "...", "email": "...",
    "roll_number": "21CSE045", "branch": { "id": "...", "code": "CSE", "name": "Computer Science" },
    "batch": { "id": "...", "name": "2027", "graduation_year": 2027 },
    "cgpa": 8.4, "active_backlogs": 0, "...": "...",
    "skills": [{ "id": "...", "name": "React" }],
    "verification": { "CGPA": "UNVERIFIED", "TENTH_PERCENT": "UNVERIFIED" },
    "missing_fields": ["phone", "linkedin_url"]
  }
}
```

`missing_fields` is a plain loop over the important fields — no readiness
scoring, that comes with resumes.

## 7. Flows

**Signup with consent:** signup body carries `accept_terms: true` → user +
OTP created → TERMS and PRIVACY consent rows written (current versions) →
verify-otp makes the user ACTIVE and inserts the empty profile row.

**Terms gate:** every protected request loads the user's latest GIVEN
TERMS/PRIVACY consents → version older than current → 403
`TERMS_ACCEPTANCE_REQUIRED`. Dept publishes TERMS v2 → every student is
gated until they POST /consents/accept with the new ids.

**Profile edit:** PATCH finds the profile (always exists) → branch/batch
ids checked against the caller's college (other college = 404) → roll
uniqueness checked → fields updated one explicit `if` per field → for each
academic field that changed: verification row created UNVERIFIED, or reset
to UNVERIFIED if it was VERIFIED (reviewed_by/at cleared).

**Skills:** PUT checks every id exists in the caller's college → deletes
old rows, inserts new rows, returns the list.

**Masters:** dept creates/deactivates. Students only read active ones.
Deactivating a branch does not touch profiles already on it.

## 8. Test cases (profile.test.ts)

Consents + gate:
1. signup without `accept_terms` → 400 validation
2. signup + verify → TERMS/PRIVACY consent rows exist, gate passes on /student/profile
3. dept publishes TERMS v2 → student GET /student/profile → 403 TERMS_ACCEPTANCE_REQUIRED
4. gated student can still GET /consent-texts/current and /auth/me
5. accept with old version id → 400; accept with current ids → 200, gate passes again
6. student POST /dept/consent-texts → 403
7. GET /consents returns own history with versions

Masters:
8. dept creates branch → 201; same code again → 409
9. student POST /dept/masters/branches → 403
10. GET /masters/branches returns only active, only own college
11. deactivate branch → gone from student list, profile on it unchanged
12. bad uuid on PATCH → 404, not 500

Profile:
13. new student GET /student/profile → 200 empty profile, missing_fields full
14. PATCH cgpa 8.4 → 200, verification CGPA = UNVERIFIED
15. PATCH cgpa 11 → 400 validation
16. PATCH branch of another college → 404
17. PATCH roll already taken in college → 409
18. dept token on /student/profile → 403
19. mark CGPA VERIFIED in DB, PATCH cgpa again → back to UNVERIFIED
20. PATCH with garbage types (cgpa as string) → 400, server alive

Skills:
21. PUT 3 skills → GET profile shows 3
22. PUT with one fake id → 400, old skills unchanged
23. PUT empty list → skills cleared

Tenancy:
24. student of college B cannot see college A masters (empty list, not leaked)

## 9. Implementation steps (after confirmation)

1. Schema files (consents, masters, profile) → migration → apply.
2. Seed: consent texts v1 (TERMS/PRIVACY/DRIVE_SHARE starter bodies),
   branches CSE/ECE/ME/CE, batches 2026–2029, starter skills
   (JavaScript, React, Node, SQL, Java, Python…), demo student profile.
3. Shared zod schemas (consents.ts, profile.ts).
4. Signup change: `accept_terms` + consent rows; verify-otp creates profile row.
5. `termsGate` middleware + wire into `app.ts` with allowlist.
6. Consents feature (routes + controller).
7. Masters feature.
8. Student profile + skills feature.
9. Tests: write `profile.test.ts` (section 8); run full suite (auth 30 + new).
10. Curl proof: signup → verify → profile PATCH → skills → dept publishes
    TERMS v2 → gate blocks → accept → passes. Save as `tests/curl-profile.sh`.
11. Error pass: wrong data on new routes (bad uuid, cgpa 99, fake skill id).
12. Update RULES.md (new tables + endpoints), commit, push.

## 10. Out of scope (next plans)

- Evidence upload + dept verification queue + corrections (next plan)
- Readiness API + resumes (Phase 3)
- Drive-share consent use (Phase 3 apply flow; table is ready)
- Frontend pages for profile/masters (after backend proof, designer slice ~23 Dec)
- Real Resend email (dev terminal print stays for now)

## 11. The two locks for Deep

1. **Profile row timing** — A: auto-create at OTP verify (recommended,
   GET never 404) · B: create on first PATCH (GET 404 until then)
2. **Academic editing before verification ships** — A: free edit, fields
   UNVERIFIED, verified-field edit resets to UNVERIFIED (recommended) ·
   B: lock academic fields until the verification plan lands
