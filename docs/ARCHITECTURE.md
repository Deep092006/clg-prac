# PlacePath — Architecture

> 🎯 **One campus placement platform for students, departments, and companies.**
> Drives, applications, rounds, offers, and AI prep — one typed monorepo, end to end.

> **TL;DR**
> - Turborepo + pnpm monorepo: `apps/web`, `apps/express`, `packages/shared`.
> - Backend: modular monolith, feature folders, Express 5 + Drizzle + Zod.
> - Auth: 15-min access JWT + 7-day rotating refresh cookie + OTP.
> - Tenancy: scoped by college / company / owner. Cross-tenant = 404, never 403.
> - Verified from source at `94f686d` (22 Dec 2026).

- Entry point: [README.md](README.md)
- Tables: [DATABASE.md](DATABASE.md)
- Routes: [API.md](API.md)
- Roadmap: [ROADMAP.md](ROADMAP.md)

---

## ✨ Architecture strengths

| Strength | How it shows up |
|---|---|
| 🧩 Modular monolith | One Express app, feature folders — simple to run, easy to split later |
| 🔗 Shared Zod schemas | `@placepath/shared` types + validation shared by web and API |
| 🏫 Tenancy by design | Scoped by college / company / owner; cross-tenant = 404, never 403 |
| 🔐 JWT + refresh | 15-min access JWT + 7-day rotating httpOnly refresh cookie + OTP |
| 👥 Role-first design | Student, department, company, and seed-only super admin flows |
| 🤖 AI as features | Resume agent, study plan, ATS check, mock interview beside core routes |
| 🎨 One design system | Clay UI live for students, 18 preserved styles to switch between |

## 🔄 Core workflow

1. 🎓 Student signs up (OTP-verified) or is imported by the department.
2. 🏢 Department adds companies and publishes drives with eligibility rules.
3. 📝 Student applies — profile snapshot frozen at apply, resume frozen at shortlist.
4. 🧪 Rounds run: attendance, results, shortlist / reject.
5. 🏆 Offer is issued; accepting it closes the student's other applications.
6. 🤖 Along the way: ATS check, mock interview, study plan, resume builder.

## 🏗️ Monorepo

- Turborepo + pnpm workspaces (`apps/*`, `packages/*`).
- pnpm 10.34.10 pinned.

| Path | What |
|---|---|
| `apps/web/` | Next.js 15 App Router, React 19, Tailwind v4, Astryx 0.7.30 |
| `apps/express/` | Express 5, TypeScript strict ESM (NodeNext), Drizzle, Zod |
| `packages/shared/` | `@placepath/shared` — Zod schemas + types, builds to `dist/` |
| `plan/` | Phase plans (historical) |
| `tests/` | Curl suites |
| `RULES.md` | Build rules + code style (read before coding) |
| `DESIGN.md` | Clay design recipe |
| `docs/` | This folder |

```text
placepath-v2/
├── apps/
│   ├── web/          # Next.js 15 student / dept / company UI
│   └── express/      # Express 5 API, feature folders
├── packages/
│   └── shared/       # @placepath/shared — Zod schemas + types
├── tests/            # Curl suites
└── docs/             # This folder
```

```mermaid
flowchart TD
    ROOT["placepath-v2 - Turborepo + pnpm"]
    WEB["apps/web - Next.js 15"]
    API["apps/express - Express 5"]
    SH["packages/shared - @placepath/shared"]
    DIST["shared dist/ - built output"]
    ROOT --> WEB
    ROOT --> API
    ROOT --> SH
    SH -->|"pnpm --filter @placepath/shared build"| DIST
    DIST --> WEB
    DIST --> API
```

**Rules**

- Rebuild shared after schema changes:
  - `pnpm --filter @placepath/shared build`
- Both apps consume `dist/`.
- Relative imports in express/shared need `.js` extensions (NodeNext).

**Turbo tasks**

| Task | Behaviour |
|---|---|
| `dev` | Persistent, no cache |
| `build` | Depends on `^build` |

## ⚙️ Backend (`apps/express`)

- Modular monolith.
- Feature folders.

| Entry point | Use |
|---|---|
| `src/server.ts` | Local listener, port 4000 |
| `api/index.ts` | Vercel serverless, same app |

| Path | What |
|---|---|
| `src/app.ts` | Route mounting + CORS + error handler |
| `src/features/<feature>/` | `*Routes.ts` + `*Controller.ts` |
| `src/features/<feature>/` (AI) | Plus `agent.ts` / `tools.ts` |
| `src/lib/` | eligibility, applicationFlow, audit, consents, jobs |
| `src/lib/` | jwt, llm, checkpointer, mailer, notify, otp |
| `src/lib/` | reevaluate, resumePdf, storage, time, importParse |
| `src/middleware/` | auth, termsGate, validate, error |
| `src/middleware/` auth | `protect` / `optionalProtect` / `requireRole` / `passwordChangeGate` |
| `src/db/schema/` | 14 Drizzle schema files, re-exported from `index.ts` |
| `src/db/` | `seed.ts`, `seed-demo-students.ts`, `prepareSeedData.ts` |
| `src/*.test.ts` | 16 Vitest files beside the code they test |

**Features**

- auth, consents, masters, student
- department (companies, drives, operations, prepare)
- company portal, files
- resumeAgent, studyPlan, atsCheck, mockInterview

### Request lifecycle

```mermaid
flowchart TD
    REQ["Request"]
    CORS["CORS - single-origin allowlist"]
    BODY["JSON body + cookie parser"]
    VAL["validate(zodSchema) - where present"]
    AUTH["Auth middleware"]
    H["Handler"]
    OK["Success - data wrapper"]
    ERR["AppError - errorHandler"]
    NF["Unknown path - Express HTML 404"]
    REQ --> CORS --> BODY --> VAL --> AUTH --> H
    H -->|"success"| OK
    H -->|"throw AppError"| ERR
    REQ -.->|"no route match"| NF
```

| Step | Detail |
|---|---|
| 1. CORS | Single-origin allowlist (`CORS_ORIGIN`), credentials on |
| 1. Parse | JSON body, cookie parser |
| 2. Validate | `validate(zodSchema)` where present. Body only |
| 2. Validate fail | First issue → `400 VALIDATION_ERROR`. Unknown keys stripped |
| 2. Auth | Auth middleware, then handler |
| 3. Error | Handlers throw `AppError(status, code, message)` |
| 3. Error shape | `errorHandler` renders `{error:{code,message}}` |
| 3. Success shape | `{data: …}`. Binary downloads excepted |
| 4. 404 | No catch-all 404. Unknown paths get Express default HTML 404 |

**Current state** — next steps in [ROADMAP.md](ROADMAP.md):

- `app.ts` mounts department `companyRoutes` twice; the second mount is unreachable.
- `server.ts` imports `startJobs` without calling it, so background jobs do not run today.

## 🔐 Auth

### Tokens and OTP

| Item | Detail |
|---|---|
| Access JWT | 15 minutes. Claims `{sub, role, college_id}` |
| Access header | `Authorization: Bearer …` |
| `protect` | Verifies, then **reloads user from DB** |
| DB wins | DB role/college/company win over token claims |
| Disabled | `DISABLED` users lose access immediately |
| Dev fallback | Code has a dev fallback secret if `ACCESS_SECRET` unset |
| Deployment rule | Always set `ACCESS_SECRET` outside local dev |
| Refresh token | Opaque random hex (not a JWT) |
| Refresh storage | SHA-256 hash in `refresh_tokens`, 7 days |
| Refresh cookie | httpOnly `refresh_token`, `sameSite=lax` |
| Refresh cookie | `secure` in production, path `/api/v1/auth` |
| Rotation | Rotated on every refresh |
| Revoke | Revoked on signout and password reset |
| Reuse detection | Not implemented today — tracked in [ROADMAP.md](ROADMAP.md) |
| `REFRESH_SECRET` | Read but unused |
| OTP | 6 digits, hash-only, 10-minute expiry |
| OTP use | One-time, latest code only |
| Rate limiting | No attempt limit or rate limiting today |
| Rate limiting | Deep's lock — see [DECISIONS.md](DECISIONS.md); tracked in [ROADMAP.md](ROADMAP.md) |

### Signup

- Student-only.
- Any `role` in body → 403.
- Requires `accept_terms: true`.
- Dept/company accounts are invite-only.

### Roles and invite matrix

| Role | Note |
|---|---|
| `STUDENT` | Self-signup |
| `COLLEGE_DEPARTMENT` | Invite-only |
| `COMPANY` | Invite-only |
| `SUPER_ADMIN` | Seed-only. Exactly one, no college |
| `SUPER_ADMIN` | Nobody can create another via API |

### Role powers (22 Dec 2026)

Single-college product: there is one college, so no college picker
anywhere. Admin scope auto-resolves to that college server-side
(first college if more ever exist).

| Power | Student | Dept | Company | Admin |
|---|---|---|---|---|
| Apply, offers accept/decline, AI tools | ✅ own | — | — | — |
| Create/edit/publish/close drives | — | ✅ all | ✅ own only | ✅ all |
| Rounds, shortlist, reject, results import | — | ✅ all | ✅ own drive | ✅ all |
| Issue/extend/revoke offers | — | ✅ all | ✅ own drive | ✅ all |
| Applicants view + exports | — | ✅ college | ✅ own drive, consent-gated | ✅ college |
| Companies, masters, imports, prepare, audit | — | ✅ | — | ✅ |
| Invite dept/company users | — | company only | — | ✅ both |
| Company portal (dashboard/candidates) | — | — | ✅ own | ✅ every company |

- Company drive create forces its own `company_id`; the body cannot
  create a drive for another company. Another company's drive = 404.
- Consent still gates every company view/action on a student.
- Admin mutations are scoped to the resolved college; audit actor is
  the admin. `?company_id=` can narrow admin to one company, but the
  UI never asks — the company view lists all companies.
- Scope lives in `apps/express/src/lib/scope.ts` (`withScope`).

| Inviter | Can invite | College | Extra |
|---|---|---|---|
| SUPER_ADMIN | COLLEGE_DEPARTMENT | from `college_code` | — |
| SUPER_ADMIN | COMPANY | from `college_code` | `company_id` required, must belong to that college |
| COLLEGE_DEPARTMENT | COMPANY only | inviter's college | `company_id` required, own college |

- Invite tokens are hashed.
- Invite expiry: 7 days.
- Accepting creates an ACTIVE user.
- Accepting writes TERMS/PRIVACY consent rows.

```mermaid
flowchart TD
    SA["SUPER_ADMIN - seed-only, one, no college"]
    DEPT["COLLEGE_DEPARTMENT"]
    COMP["COMPANY"]
    STU["STUDENT - self-signup"]
    SA -->|"invite, college_code"| DEPT
    SA -->|"invite, college_code + company_id"| COMP
    DEPT -->|"invite, own college + company_id"| COMP
    SIGNUP["Public signup - accept_terms true"] --> STU
```

### Gates

| Gate | Rule |
|---|---|
| `passwordChangeGate` | Imported students with temp password are blocked from student routes |
| `passwordChangeGate` | Blocked until the flag clears |
| Current flow | No dedicated change-password endpoint/UI today |
| Current flow | Forgot-password OTP reset clears it; dedicated flow in [ROADMAP.md](ROADMAP.md) |
| `termsGate` | Student routes + masters reads need current TERMS/PRIVACY acceptance |
| `termsGate` | Publishing a new version re-gates students instantly |
| Not gated | Dept/company routes, notifications, file download, `/auth/me` |
| Bypass | SUPER_ADMIN bypasses `termsGate` |

### Tenancy

- Everything is scoped by one of:
  - `college_id` (dept/student)
  - `company_id` (company portal)
  - Owner `studentId`
- Cross-tenant access → resource-specific **404, never 403**.
- Malformed-UUID access → same 404.
- Existence does not leak.
- Only 17 of 40 tables carry `college_id` directly.
- Child/AI tables inherit tenancy through parents.
- Detail: [DATABASE.md](DATABASE.md)

> **Current state:** auth email lookup is global by email (first row wins).
> - DB unique index is `(college_id, email)`.
> - Same email in two colleges is ambiguous for signin/OTP today — see [ROADMAP.md](ROADMAP.md).

## 🎨 Frontend (`apps/web`)

- Next.js App Router.
- 36 pages, all client components.

| Area | Paths |
|---|---|
| Student | `/student/*` |
| Department | `/dept/*` |
| Company | `/company/*` |
| Admin | `/admin` |
| Public | Auth pages |

### API client

- ✅ All server calls go through `lib/api.ts` (axios).

| Setting | Value |
|---|---|
| Base URL | From `NEXT_PUBLIC_API_URL` |
| Access token | In memory only |
| Default timeout | 15s |
| AI / upload / download timeout | 90s |
| On 401 | Single-flight refresh, one retry |
| Terms | Terms redirect |
| Errors | Plain-words `apiError()` |

- Blob downloads: a few pages call exported `api` directly for blobs.

### Proxy and auth boot

- Production proxy: `next.config.ts` rewrites `/api/*` to `BACKEND_URL`.
- Why: refresh cookie stays first-party.
- `lib/auth.tsx` boots from refresh cookie + `/auth/me`.
- `lib/auth.tsx` routes by role.

### Shell (`components/shell.tsx`)

| Case | Shell |
|---|---|
| Student + clay | Clay floating sidebar |
| Student + other styles | Astryx AppShell |
| Dept / company / admin | Plain Tailwind sidebar |
| Wrong role | → own dashboard |
| SUPER_ADMIN | Enters dept + company shells, never student |

### Styles

- 18 design styles preserved.
- **clay = default/live**.

| # | Style | # | Style |
|---:|---|---:|---|
| 1 | fresh | 10 | glass |
| 2 | editorial | 11 | swiss |
| 3 | console | 12 | **clay** |
| 4 | notebook | 13 | aurora |
| 5 | bento | 14 | y2k |
| 6 | luxe | 15 | riso |
| 7 | pop | 16 | banker |
| 8 | kinetic | 17 | precision |
| 9 | brutal | 18 | atelier |

- Switch: `?style=<name>`.
- Persisted in `localStorage` key `pp-style`.
- Only student Home and Drives list actually swap views.
- Other student pages are hard-coded Clay.
- Dept/company ignore style.
- Astryx theme bundles for all 18 are imported eagerly.
- Clay recipe: `DESIGN.md`.

| Font | Use |
|---|---|
| Outfit | Body (lock) |
| Fredoka | Headings |
| JetBrains Mono | Mono |
| Inter | Non-Clay styles |

### Astryx rules

- Live in `apps/web/AGENTS.md`.
- Label props.
- `is*` / `has*` booleans.
- Palettes via theme `defineTheme`.
- Rule: no `:root` overrides.

## 🚀 Deployment shape

- Two Vercel projects (web + api), manual prebuilt deploys.
- Git auto-deploy is a [ROADMAP.md](ROADMAP.md) item.
- Resume/file bytes go to `/tmp` on Vercel today (ephemeral);
  durable storage is tracked in [ROADMAP.md](ROADMAP.md).
- Scheduling today: no cron, so 60s background jobs do not run in production:
  - Drive auto-close
  - Offer expiry
- ✅ Deadlines are still enforced at apply/accept time.
- Runbook: [README.md](README.md)

## 🗺️ Roadmap

- Current-state notes above are tracked in [ROADMAP.md](ROADMAP.md):
  - Background jobs / cron, durable file storage, Git auto-deploy.
  - Dedicated change-password flow, per-college email lookup.
  - Refresh-token reuse detection, rate limiting.
