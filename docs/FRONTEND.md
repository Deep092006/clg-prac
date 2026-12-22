# PlacePath — Frontend

Verified from `apps/web` at `94f686d`. **36 pages**, 5 layouts, all client
components. Design-source status below is from
`~/workspace/your_files/placepath-design/DESIGN-STATUS.md` (22 Dec 2026);
design work is **frozen** by Deep's order until he reopens it.

## Pages by area

Public/auth (7): `/` (role redirect), `/login`, `/signup`, `/verify-otp`,
`/forgot-password`, `/accept-invite`, `/terms`.

Student (14): `/student` (home), `drives`, `drives/[id]`, `applications`,
`applications/[id]`, `offers`, `prepare`, `study-plan`, `resume-builder`,
`ats-checker`, `mock-interview`, `resumes`, `notifications`, `profile`.
(Resumes/notifications are reached via profile/bell, not sidebar nav.)

Dept (11): `/dept` (dashboard), `drives`, `drives/new`, `drives/[id]`,
`drives/[id]/edit`, `drives/[id]/rounds/[roundId]/import`, `companies`,
`masters`, `imports`, `prepare`, `audit`.

Company (3): `/company`, `drives`, `drives/[id]`. Admin (1): `/admin`
(invite-department form only).

## Design-source status

Direction lock (Deep, 21 Dec 2026): code is built **from** the original
Figma file's Student Hi-fi page, same-to-same, values from node data.
Body font Outfit (lock), headings Fredoka; Figma frames use Inter —
deliberate deviation, do not "fix". Desktop only for design work.

Live from designer frames: Student Home (`66:2`), ATS Checker (`71:1959`),
Mock Interview (`70:718`), Application Details (`70:1995`), Drive Detail
(`70:485`), Offers (`70:273` empty state; pending/accepted in student-team
design language). Login has no design frame — Clay login designed in code
(Deep: "make in code as u like"); signup/forgot restyled via shared AuthCard;
demo list tap-to-fill. Profile inputs have the 14px x-padding fix live.

Live in earlier Astryx + Clay styling (20 Dec), **not yet rebuilt from
designer frames**: Drives (`70:2`), Applications (`70:1358`), Prepare
(`70:988`), Study Plan (`70:2171`), Resume Builder (`71:1534`), Resumes
(`70:5488`), Profile (`71:436`), Notifications (`70:6671`). Dept/company
pages are on the old UI. Home deadlines card + 6 glance rows exist in Figma
only (restore decision pending — see DECISIONS.md).

Clay recipe, tokens, shadows, radii: `DESIGN.md`. Locked rules: inputs 14px
x-padding; full-height panels fit screen bottom; Clay puffiness/air is core
character (density compression was rejected and undone).

## Shared components (`apps/web/components/`)

- `shell.tsx` — role layouts + nav + unread count; Clay floating sidebar
  (student+clay), Astryx AppShell (student+other styles), plain sidebar
  (dept/company/admin).
- `astryx-ui.tsx` — student-side StatusBadge, EligibleBadge, PageHeader,
  Empty/Loading/Error states, Label, FieldError.
- `ui.tsx` — near-duplicate kit used by dept/company/auth (two parallel UI
  kits — known duplication).
- `vibe.tsx` — CompanyTile (hash colors), ReadinessRing, JourneyTrack,
  Celebration, SkillDots.
- `drive-form.tsx` (create/edit drive), `auth-card.tsx`, `logo.tsx`,
  `toast.tsx`, `style-context.tsx`, `astryx-provider.tsx`.
- `styles/` — 18 Home + 18 Drives view variants + types; only student Home
  and Drives list swap views by `?style=`.

`lib/`: `api.ts` (all server calls — see ARCHITECTURE.md), `auth.tsx`
(session context, role homes), `draft.ts` (sessionStorage form drafts),
`types.ts`. Resume draft id and mock interview id persist in localStorage
for resume-after-reload. Root layout loads 13 Google fonts and
Style → Astryx → Auth → Toast providers.

## Demo accounts and seeds

Public demo credentials (shown on the login page by design):

| Email | Password | Role / scenario |
|---|---|---|
| `admin@placepath.local` | `Admin@1234` | SUPER_ADMIN |
| `dept@demo.edu` | `Dept@1234` | COLLEGE_DEPARTMENT, Demo College (code `DEMO`) |
| `student@demo.edu` | `Student@1234` | Placed student, accepted offer |
| `fresh@demo.edu` | `Student@1234` | Kavya Patel — fresh starter, incomplete profile, no applications |
| `rounds@demo.edu` | `Student@1234` | Aarav Shah — in rounds (TechNova/FinEdge/Nimbus) |
| `offer@demo.edu` | `Student@1234` | Rohan Mehta — Nimbus offer pending + other applications |

Seed scripts (`apps/express/src/db/`):

- `seed.ts` (`pnpm db:seed`) — Demo College, admin/dept/student accounts,
  consent texts v1, 4 departments, batches 2026–2029, 10 skills, TechNova +
  FinEdge companies, 47 Prepare resources from `prepareSeedData.ts`.
  Existence-check based; existing rows are not updated. No company user,
  no drives/rounds. Known bug: `isFree` comparison never matches, so all 47
  resources seed as `is_free=false`.
- `seed-demo-students.ts` (`npx tsx src/db/seed-demo-students.ts`) — the
  three scenario students with profiles, resumes, applications, events,
  notifications, offer. **Not standalone**: requires published TechNova /
  FinEdge / Nimbus "Campus Drive 2027" drives and rounds to already exist.
  Dates are anchored to Dec 2026 (offer expiry 26 Dec 2026) and go stale.
  Re-runs rebuild scenario rows (audit logs can duplicate; AI/Prepare
  progress not reset; resume file rows have no real PDF bytes).
- Test data pollution is visible in the demo college (e.g. timestamped
  "Acme …" companies/drives from test runs against the shared DB).
