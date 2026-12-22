# PlacePath — Documentation

Campus placement platform for students, college placement departments, and
companies. This folder documents the code **as it is** at local `master`
`94f686d` (22 Dec 2026), verified from source. Where older docs disagree with
code, these files say so explicitly — see [KNOWN-LIMITS.md](KNOWN-LIMITS.md).

> Future build plans (GROW research, sections A–D) are **planned, not built**.
> They live outside this repo in the research folder and are marked as such
> wherever mentioned. Nothing in `docs/` describes unbuilt features as live.

## Index

| Doc | What it covers |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Monorepo layout, request flow, auth, roles, tenancy, frontend shell/styles |
| [DATABASE.md](DATABASE.md) | All 40 Drizzle tables, enums/status values, migrations 0000–0018 |
| [API.md](API.md) | All 105 unique Express routes grouped by feature |
| [BUSINESS-RULES.md](BUSINESS-RULES.md) | Rules as actually enforced in code (and where enforcement is weaker than the rule) |
| [AI-FEATURES.md](AI-FEATURES.md) | The 4 AI features, provider switch, AI_BUSY behaviour, no-AI rule |
| [FRONTEND.md](FRONTEND.md) | All 36 pages, design-source status, shared components, demo accounts |
| [KNOWN-LIMITS.md](KNOWN-LIMITS.md) | Limits, bugs, dead code, doc-vs-code mismatches |
| [DECISIONS.md](DECISIONS.md) | Decision log: options, why, date, who decided, status |

Older docs that still apply: `RULES.md` (build rules + code style — read before
coding), `DESIGN.md` (Clay design recipe), `apps/web/AGENTS.md` (Astryx rules).

## Verified counts (22 Dec 2026, commit `94f686d`)

- **40** Drizzle tables, 322 columns, 85 FKs, 2 Postgres enums, 25 CHECKs
- **105** unique API routes (103 router registrations + health + file download)
- **36** frontend pages, 5 layouts
- **16** test files, **186** test cases
- **19** migrations (`0000`–`0018`)

## Run locally (Ubuntu)

Prerequisites: Node 24 (express `engines`), pnpm 10.34.10, a Neon Postgres DB.

```bash
cd ~/placepath-v2        # repo root
pnpm install
pnpm --filter @placepath/shared build   # shared package compiles to dist/
```

Backend env — create `apps/express/.env` (names only; get values from Deep /
Vercel dashboard, never paste secrets in chat or git):

```bash
DATABASE_URL=            # Neon connection string
ACCESS_SECRET=           # JWT signing secret (code has a dev fallback — set it anyway)
REFRESH_SECRET=          # read by code but currently unused; set for parity
CORS_ORIGIN=http://localhost:3000
PORT=4000
LLM_PROVIDER=fake        # fake | groq | gemini | ollama-cloud | ollama-local
LLM_MODEL=               # optional; provider default if unset
GROQ_API_KEY=            # only if LLM_PROVIDER=groq
GEMINI_API_KEY=          # optional fallback model
OLLAMA_API_KEY=          # only if LLM_PROVIDER=ollama-cloud
CHECKPOINTER=memory      # memory for local/tests; unset = Postgres checkpointer
LLM_FAKE_SCRIPT=         # only with fake: study-plan|mock-interview|mock-busy|ats-checker|ats-busy
```

Frontend env — `apps/web/.env.local`:

```bash
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
# BACKEND_URL is production-only (Next rewrites /api/* to the API project)
```

Run (two terminals):

```bash
cd apps/express && set -a && source .env && set +a && npx tsx src/server.ts   # API :4000
cd apps/web && npx next dev -p 3000                                            # web :3000
```

Seed demo data (idempotent-ish; see FRONTEND.md for accounts):

```bash
cd apps/express && set -a && source .env && set +a && pnpm db:seed
npx tsx src/db/seed-demo-students.ts   # needs drives/rounds to exist first — not standalone
```

Health check: `curl http://localhost:4000/health` → `{"data":{"status":"ok"}}`.

## Tests

```bash
cd apps/express && set -a && source .env && set +a && npx vitest run
```

- 16 files / 186 cases, run sequentially (`fileParallelism: false`) because
  files share one database. **Tests run against the real Neon DB in `.env`** —
  side effects persist; never point tests at production data you care about.
- AI tests self-configure `LLM_PROVIDER=fake` + `CHECKPOINTER=memory`.
- Known isolation issues: `profile.test.ts` publishes a new terms version
  mid-run, which can 403 other files' demo-student token
  (`TERMS_ACCEPTANCE_REQUIRED`); `prepare.test.ts` creates a fixed-title
  resource ("Test Company Pattern Sheet") and leaves a deactivated row, so a
  re-run can hit the unique-title index. Repair = accept current terms for
  demo users + delete the leftover row, then re-run the failing files.
- Curl suites live in `tests/curl-*.sh` (auth, apply, companies, drives,
  errors, imports, lifecycle, profile, student-drives).

## Deploy runbook (Vercel)

Two projects: `placepath-web` (root `apps/web`) and `placepath-api`
(root `apps/express`, serverless entry `apps/express/api/index.ts`).
Git auto-deploy is **not** connected — deploys are manual CLI.

**Use the prebuilt path.** Server-side `vercel deploy --prod` once served a
stale login chunk (21 Dec 2026); local prebuilt + promote fixed it.

```bash
# web (from repo root; kill local dev servers first — never build while dev runs)
fuser -k 3000/tcp
/usr/bin/vercel link --project placepath-web --yes
/usr/bin/vercel pull --yes --environment=production
/usr/bin/vercel build --prod
/usr/bin/vercel deploy --prebuilt --prod
# if the production alias still serves the old deployment:
 /usr/bin/vercel promote <deployment-url> --yes
```

API deploys the same way with `--project placepath-api`. Verify after every
deploy: prod login chunk hash matches the local build output, an AI/student
chunk contains a known new string, `GET /health` on the API is ok, and demo
signin works. Auth-gated pages cannot be render-verified by curl — chunk
identity is the proof.

Rollback: `/usr/bin/vercel rollback <deployment-url> --yes`;
list: `/usr/bin/vercel ls placepath-web`.

Notes: the Vercel CLI and pnpm can vanish after a VM replacement — reinstall
with `npm install --global vercel@69.5.1 pnpm@10.34.10`. The real binary is
`/usr/bin/vercel` (PATH `vercel` may be a connector shim).

## Migrations

Generate with drizzle-kit (`apps/express/drizzle.config.ts`), but applying via
drizzle-kit migrate breaks from the Muse VM (SSL). Working method: generate
the SQL, apply it through Neon `sql.query()` split on
`--> statement-breakpoint`, then insert the migration's SHA-256 into
`drizzle.__drizzle_migrations`. There is no `db:migrate` script and migrations
do not run on startup. See [DATABASE.md](DATABASE.md).
