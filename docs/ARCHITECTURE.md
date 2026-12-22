# PlacePath — Architecture

Verified from source at `94f686d` (22 Dec 2026).

## Monorepo

Turborepo + pnpm workspaces (`apps/*`, `packages/*`), pnpm 10.34.10 pinned.

```
placepath-v2/
  apps/
    web/        Next.js 15 App Router, React 19, Tailwind v4, Astryx 0.7.30
    express/    Express 5, TypeScript strict ESM (NodeNext), Drizzle, Zod
  packages/
    shared/     @placepath/shared — Zod schemas + types, builds to dist/
  plan/         phase plans (historical)
  tests/        curl suites
  RULES.md      build rules + code style (read before coding)
  DESIGN.md     Clay design recipe
  docs/         this folder
```

- `packages/shared` must be rebuilt (`pnpm --filter @placepath/shared build`)
  after schema changes; both apps consume `dist/`. Relative imports in
  express/shared need `.js` extensions (NodeNext).
- Turbo tasks: `dev` (persistent, no cache), `build` (depends on `^build`).

## Backend (`apps/express`)

Modular monolith, feature folders. Entry points: `src/server.ts` (local
listener, port 4000) and `api/index.ts` (Vercel serverless, same app).

```
src/
  app.ts                 route mounting + CORS + error handler
  features/<feature>/    *Routes.ts + *Controller.ts (+ agent.ts/tools.ts for AI)
  lib/                   eligibility, applicationFlow, audit, consents, jobs,
                         jwt, llm, checkpointer, mailer, notify, otp,
                         reevaluate, resumePdf, storage, time, importParse
  middleware/            auth (protect/optionalProtect/requireRole/
                         passwordChangeGate), termsGate, validate, error
  db/schema/             14 Drizzle schema files, re-exported from index.ts
  db/                    seed.ts, seed-demo-students.ts, prepareSeedData.ts
  *.test.ts              16 Vitest files beside the code they test
```

Features: auth, consents, masters, student, department (companies, drives,
operations, prepare), company portal, files, resumeAgent, studyPlan,
atsCheck, mockInterview.

### Request flow

1. CORS single-origin allowlist (`CORS_ORIGIN`, credentials on), JSON body,
   cookie parser.
2. Route → `validate(zodSchema)` where present (body only, first issue →
   `400 VALIDATION_ERROR`, unknown keys stripped) → auth middleware → handler.
3. Handlers throw `AppError(status, code, message)`; `errorHandler` renders
   `{error:{code,message}}`. Success is `{data: …}` (binary downloads excepted).
4. No catch-all 404: unknown paths get Express's default HTML 404.

Known wart: `app.ts` mounts department `companyRoutes` twice; the second
mount is unreachable. `server.ts` imports `startJobs` but never calls it —
background jobs do not run (see KNOWN-LIMITS.md).

## Auth

- **Access JWT**: 15 minutes, claims `{sub, role, college_id}`, sent as
  `Authorization: Bearer …`. `protect` verifies then **reloads the user from
  DB** — DB role/college/company win over token claims; `DISABLED` users lose
  access immediately. Code has a dev fallback secret if `ACCESS_SECRET` is
  unset — always set it outside local dev.
- **Refresh token**: opaque random hex (not a JWT), SHA-256 hash in
  `refresh_tokens`, 7 days, httpOnly cookie `refresh_token`
  (`sameSite=lax`, `secure` in production, path `/api/v1/auth`). Rotated on
  every refresh; revoked on signout and password reset. No reuse detection.
  `REFRESH_SECRET` is read but unused.
- **OTP**: 6 digits, hash-only, 10-minute expiry, one-time, latest code only.
  No attempt limit or rate limiting anywhere (Deep's lock — see DECISIONS.md).
- **Signup** is student-only (any `role` in body → 403) and requires
  `accept_terms: true`. Dept/company accounts are invite-only.

### Roles and invite matrix

Roles: `STUDENT`, `COLLEGE_DEPARTMENT`, `COMPANY`, seed-only `SUPER_ADMIN`
(exactly one, no college; nobody can create another via API).

| Inviter | Can invite | College | Extra |
|---|---|---|---|
| SUPER_ADMIN | COLLEGE_DEPARTMENT | from `college_code` | — |
| SUPER_ADMIN | COMPANY | from `college_code` | `company_id` required, must belong to that college |
| COLLEGE_DEPARTMENT | COMPANY only | inviter's college | `company_id` required, own college |

Invite tokens are hashed, 7-day expiry. Accepting creates an ACTIVE user and
writes TERMS/PRIVACY consent rows.

### Gates

- `passwordChangeGate`: imported students with a temp password are blocked
  from student routes until the flag clears. There is **no change-password
  endpoint/UI** — only forgot-password OTP reset clears it (KNOWN-LIMITS.md).
- `termsGate`: student routes + masters reads require acceptance of the
  current TERMS/PRIVACY consent texts; publishing a new version re-gates
  students instantly. Dept/company routes, notifications, file download and
  `/auth/me` are **not** gated. SUPER_ADMIN bypasses.

### Tenancy

Everything is scoped by `college_id` (dept/student), `company_id` (company
portal), or owner `studentId`. Cross-tenant or malformed-UUID access returns
resource-specific **404, never 403** — existence does not leak. Note: only
17 of 40 tables carry `college_id` directly; child/AI tables inherit tenancy
through parents (see DATABASE.md). Auth email lookup is global by email
(first row wins) even though the DB unique index is `(college_id, email)` —
same email in two colleges is ambiguous for signin/OTP.

## Frontend (`apps/web`)

Next.js App Router, 36 pages, all client components. Role areas:
`/student/*`, `/dept/*`, `/company/*`, `/admin`, plus public auth pages.

- **All server calls go through `lib/api.ts`** (axios): base URL from
  `NEXT_PUBLIC_API_URL`, access token in memory only, 15s default timeout,
  90s for AI calls/uploads/downloads, single-flight refresh on 401 with one
  retry, terms redirect, plain-words `apiError()`. (A few pages call the
  exported `api` instance directly for blobs — known drift from the rule.)
- Production proxy: `next.config.ts` rewrites `/api/*` to `BACKEND_URL` so
  the refresh cookie stays first-party.
- `lib/auth.tsx` boots from the refresh cookie + `/auth/me`, routes by role.
- **Shell** (`components/shell.tsx`): Clay floating sidebar for student+clay,
  Astryx AppShell for student+other styles, plain Tailwind sidebar for
  dept/company/admin. Wrong role → `/login`; SUPER_ADMIN can enter any shell.
- **Styles**: 18 design styles preserved (fresh, editorial, console,
  notebook, bento, luxe, pop, kinetic, brutal, glass, swiss, **clay =
  default/live**, aurora, y2k, riso, banker, precision, atelier). Switch with
  `?style=<name>` (persisted in `localStorage pp-style`); only student Home
  and Drives list actually swap views — other student pages are hard-coded
  Clay, dept/company ignore style. Astryx theme bundles for all 18 are
  imported eagerly. Clay recipe: `DESIGN.md`. Fonts: Outfit body (lock),
  Fredoka headings, JetBrains Mono; Inter for non-Clay styles.
- Astryx rules live in `apps/web/AGENTS.md` (label props, `is*`/`has*`
  booleans, palettes via theme `defineTheme`, never `:root` overrides).

## Deployment shape

Two Vercel projects (web + api), manual prebuilt deploys, no Git auto-deploy.
Resume/file bytes go to `/tmp` on Vercel (ephemeral). No cron — the 60s
background jobs (drive auto-close, offer expiry) do not run in production;
deadlines are still enforced at apply/accept time. Runbook: README.md.
