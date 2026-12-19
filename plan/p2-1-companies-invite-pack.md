# P2.1 Ready Pack — Companies + Company Invite Link

Prepared 19 Dec 2026, ~19:55 IST. Repo verified at `f1cb59a`, clean tree.
This pack makes P2.1 implementable in one sitting: schema, API contract,
exact files to touch, tests, curl checks, and the only 2 decisions left.
Nothing here is implemented yet — implementation starts on Deep's yes.

Goal of P2.1 (from `plan/phase-2-to-4-plan.md`): department creates
companies; a COMPANY invite carries a company; accepting it links the
user to that company (`users.company_id`). Drives come in P2.2.

---

## 1. Schema changes (one migration)

New file `apps/express/src/db/schema/companies.ts`:

```ts
// companies that come to a college for placements
export const companies = pgTable(
  "companies",
  {
    id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
    collegeId: uuid("college_id").notNull().references(() => colleges.id),
    name: varchar("name", { length: 200 }).notNull(),
    website: varchar("website", { length: 300 }),
    sector: varchar("sector", { length: 100 }),
    createdBy: uuid("created_by").notNull().references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    // one company name once per college (Decision 2)
    uniqueIndex("companies_college_name_unique").on(t.collegeId, t.name),
  ],
);
```

Two new nullable columns (edit `db/schema/auth.ts`):

- `users.company_id` → FK `companies.id`, null for everyone except COMPANY users
- `invitations.company_id` → FK `companies.id`, null for department invites

Why nullable in DB but required in code for COMPANY: department invites
have no company. The controller rejects a COMPANY invite without a valid
company (Decision 1). DB stays simple, rule lives in one `if`.

Export from `db/schema/index.ts`: `export * from "./companies.js";`

Migration: `drizzle-kit generate`, then apply via the VM-safe method
(neon() HTTP, split on `--> statement-breakpoint`, insert hash into
`drizzle.__drizzle_migrations`) — `drizzle-kit migrate` fails on this VM.

Seed add (idempotent, like the rest of seed): 2 demo companies in DEMO
college — "TechNova" (IT) and "FinEdge" (Finance) — so P2.2 drives and
curl tests have something real to point at.

---

## 2. API contract

### New endpoints (dept only, mirror masters pattern)

| Method | Path | Body | Success | Errors |
|---|---|---|---|---|
| POST | `/dept/companies` | `{ name, website?, sector? }` | 201 `{ data: { id, name, website, sector } }` | 409 `COMPANY_EXISTS`, 403 non-dept |
| GET | `/dept/companies` | — | 200 list of own-college companies | 403 non-dept |
| PATCH | `/dept/companies/:id` | `{ name?, website?, sector? }` | 200 updated company | 404 bad id / other college, 409 duplicate name |

Student/company do not read companies in P2.1. Students meet companies
through drives in P2.4 — no extra endpoint now.

### Invite change (existing endpoint, extended)

`POST /auth/invitations` body gains optional `company_id`:

- `role: "COMPANY"` → `company_id` required (Decision 1). Company must
  exist **in the invite's college** (dept: own college; super admin:
  the `college_code` college), else 404 `COMPANY_NOT_FOUND`.
- `role: "COLLEGE_DEPARTMENT"` → `company_id` ignored/stored null.
- `accept-invite` copies `invitations.company_id` → `users.company_id`.
- `userShape` gains `company_id`; `protect` rebuilds `req.user` from the
  DB row, so `company_id` joins `req.user` there too (DB is the source
  of truth — JWT stays unchanged, keeping it simple).

Shared schema change (`packages/shared/src/auth.ts`):
`company_id: z.string().uuid().optional()` on `inviteSchema`.
New shared file `packages/shared/src/companies.ts`:
`createCompanySchema`, `updateCompanySchema` (name min 1, website
optional url-or-empty, sector optional). Export from shared `index.ts`.

---

## 3. Exact files to touch

| File | Change |
|---|---|
| `apps/express/src/db/schema/companies.ts` | new (above) |
| `apps/express/src/db/schema/auth.ts` | `companyId` on users + invitations |
| `apps/express/src/db/schema/index.ts` | export companies |
| `apps/express/src/db/seed.ts` | 2 demo companies (idempotent) |
| `packages/shared/src/companies.ts` | new schemas |
| `packages/shared/src/auth.ts` | `company_id` on inviteSchema |
| `packages/shared/src/index.ts` | export companies |
| `apps/express/src/features/department/companyController.ts` | new: create/list/update, masters style, `looksLikeUuid` guard → 404 |
| `apps/express/src/features/department/companyRoutes.ts` | new: protect + requireRole(COLLEGE_DEPARTMENT) + validate |
| `apps/express/src/app.ts` | mount companyRoutes |
| `apps/express/src/features/auth/authController.ts` | createInvite: company check + store; acceptInvite: copy companyId; userShape: company_id |
| `apps/express/src/middleware/auth.ts` | req.user gains company_id from DB row |
| `apps/express/src/companies.test.ts` | new tests (below) |
| `apps/express/src/auth.test.ts` | update 3 invite tests (below) |
| `RULES.md` | companies schema section; fix stale lines (below) |

Style locks that apply: inline checks, broken db chains, short English
comments without step numbers, bad UUID → 404 never 500, college filter
on every query.

### Tests that will break and their fix

- `auth.test.ts` "super admin invites company" — must create a company
  in the target college first and send `company_id`.
- `auth.test.ts` "department invites company" — same.
- `auth.test.ts` "accept invite makes active user" — direct DB insert
  can keep `company_id` null (department invite) — no change needed;
  add a company variant in the new test file instead.

### RULES.md stale lines to fix in the same commit

- Business rule 4 says "Only verified academics count" — add the 19 Dec
  note: verification is skipped until the eligibility flag flips;
  entered values count for now.
- "Coming next" line still lists consent_texts/consents/student_profiles
  as future — they are done. Replace with the P2.1 companies line.

---

## 4. Tests (~10 new, companies.test.ts)

1. Dept creates company → 201, row in DB with own college_id
2. Duplicate name in same college → 409 COMPANY_EXISTS (Decision 2)
3. Same name in another college → 201 (tenancy allows it)
4. Student creates company → 403; company user creates → 403
5. Dept lists companies → only own college rows
6. PATCH other college's company → 404; PATCH bad uuid → 404
7. COMPANY invite without company_id → 400 (Decision 1)
8. COMPANY invite with other college's company_id → 404
9. Accept company invite → user.company_id set, userShape shows it
10. Department invite still works with company_id null (no regression)

Full suite must stay green: 53 existing + ~10 new.

## 5. Curl proof (live server, saved script)

Login as dept → create company → list → duplicate → 409 → invite HR
with company_id → accept invite → `/auth/me` shows company_id →
invite without company_id → 400. Save as
`workspace/your_files/curl-tests/` style script next to existing suites.

## 6. Done-check for P2.1

- Typecheck + full tests green, curl proof shown with counts
- Migration applied on Neon, seed companies visible
- Commit + push state reported separately (committed ≠ pushed)
- RULES.md updated in the same commit

Then P2.2 (drives CRUD) starts on Deep's word.

---

## Decisions (only these 2)

**Decision 1 — COMPANY invite without company_id?**
A) Reject 400 (recommended). A company user with no company breaks
P4's company portal ("my drives") and forces cleanup later.
B) Allow null, link later. More flexible, more orphan states to handle.

**Decision 2 — Duplicate company name in one college?**
A) 409 COMPANY_EXISTS (recommended). Mirrors the department-code rule;
stops "TCS" and "TCS" as two rows that split drives.
B) Allow duplicates. Zero friction, messy drive lists later.

Everything else above follows patterns already locked in the codebase
(masters CRUD shape, tenancy 404, invite flow, VM-safe migration).
