# 🎨 PlacePath — Frontend

> **36 pages, four roles, one Clay design system.**
> - Student UI built same-to-same from Figma Student Hi-fi.
> - Astryx + Clay: puffy, pastel, human — no AI vibe.
> - Every role gets its own home, nav, and workflow.

> **📌 TL;DR**
> - ✅ **36 pages**, 5 layouts, all client components.
> - 🎨 Student UI: Astryx + Clay, built from Figma Student Hi-fi.
> - Design is **frozen** by Deep — a deliberate pause, roadmap below.
> - Demo accounts are public on the login page, by design.

**Verified from:** `apps/web` at `94f686d`
**Design status source:** `~/workspace/your_files/placepath-design/DESIGN-STATUS.md` (22 Dec 2026)

**Related docs:** [DECISIONS.md](DECISIONS.md) · [ROADMAP.md](ROADMAP.md) · [ARCHITECTURE.md](ARCHITECTURE.md) · [README.md](README.md)

---

## 🗺️ 1. Page / role map

```mermaid
flowchart TD
    A["PlacePath web — 36 pages"]
    A --> B["Public / auth — 7"]
    A --> C["Student — 14"]
    A --> D["Dept — 11"]
    A --> E["Company — 3"]
    A --> F["Admin — 1"]
    B --> B1["Login, signup, OTP, invite, terms"]
    C --> C1["Home, drives, applications, offers"]
    C --> C2["Prepare, study plan, resume, ATS, mock"]
    D --> D1["Drives, companies, masters, imports, audit"]
    E --> E1["Dashboard and drives"]
    F --> F1["Invite-department form only"]
```

---

## 📄 2. Pages by area

### 2.1 Public / auth (7)

| Route | Note |
|---|---|
| `/` | Role redirect |
| `/login` | Tap-to-fill demo list |
| `/signup` | — |
| `/verify-otp` | — |
| `/forgot-password` | — |
| `/accept-invite` | — |
| `/terms` | — |

### 2.2 🎓 Student (14)

| Route | Note |
|---|---|
| `/student` | Home |
| `/student/drives` | — |
| `/student/drives/[id]` | Drive detail |
| `/student/applications` | — |
| `/student/applications/[id]` | Application details |
| `/student/offers` | — |
| `/student/prepare` | — |
| `/student/study-plan` | — |
| `/student/resume-builder` | — |
| `/student/ats-checker` | — |
| `/student/mock-interview` | — |
| `/student/resumes` | Reached via profile, not sidebar nav |
| `/student/notifications` | Reached via bell, not sidebar nav |
| `/student/profile` | — |

### 2.3 🏫 Dept (11)

| Route |
|---|
| `/dept` (dashboard) |
| `/dept/drives` |
| `/dept/drives/new` |
| `/dept/drives/[id]` |
| `/dept/drives/[id]/edit` |
| `/dept/drives/[id]/rounds/[roundId]/import` |
| `/dept/companies` |
| `/dept/masters` |
| `/dept/imports` |
| `/dept/prepare` |
| `/dept/audit` |

### 2.4 🏢 Company (3) and Admin (1)

| Area | Route | Note |
|---|---|---|
| Company | `/company` | — |
| Company | `/company/drives` | — |
| Company | `/company/drives/[id]` | — |
| Admin | `/admin` | Invite-department form only |

**Total check:** 7 + 14 + 11 + 3 + 1 = **36 pages**.

---

## 🎨 3. Clay design system

### 3.1 Direction lock

- **Who / when:** Deep, 21 Dec 2026. See [DECISIONS.md](DECISIONS.md).
- Code is built **from** the original Figma file's Student Hi-fi page.
- Build is same-to-same, with values from node data.
- Body font: **Outfit** (lock). Headings: **Fredoka**.
- Figma frames use Inter — this is a deliberate deviation.
- Note: do not "fix" the font deviation.
- Design work is desktop only.
- Design work is **frozen** until Deep reopens it.

### 3.2 ✅ Live from designer frames

| Page | Figma frame | Note |
|---|---|---|
| Student Home | `66:2` | — |
| ATS Checker | `71:1959` | — |
| Mock Interview | `70:718` | — |
| Application Details | `70:1995` | — |
| Drive Detail | `70:485` | — |
| Offers | `70:273` | Empty state from frame |
| Offers (pending/accepted) | — | In student-team design language |

- **Login:** no design frame exists.
  - Clay login was designed in code.
  - Deep: "make in code as u like".
- **Signup / forgot-password:** restyled via shared `AuthCard`.
- **Demo list:** tap-to-fill on login.
- **Profile inputs:** 14px x-padding fix is live.

### 3.3 🛣️ Roadmap: next designer frames

- These pages are live today in Astryx + Clay (20 Dec 2026).
- Their designer frames are ready and queued for rebuild:
- Design is frozen by Deep, so this waits for his reopen.

| Page | Figma frame |
|---|---|
| Drives | `70:2` |
| Applications | `70:1358` |
| Prepare | `70:988` |
| Study Plan | `70:2171` |
| Resume Builder | `71:1534` |
| Resumes | `70:5488` |
| Profile | `71:436` |
| Notifications | `70:6671` |

- Dept/company pages are on the old UI — Clay conversion is roadmap.
- Home deadlines card + 6 glance rows exist in Figma only.
- Restore decision is pending — see [DECISIONS.md](DECISIONS.md).
- Full roadmap: [ROADMAP.md](ROADMAP.md).

### 3.4 Locked design rules

- Clay recipe, tokens, shadows, radii: see [`../DESIGN.md`](../DESIGN.md).
- Inputs: 14px x-padding.
- Full-height panels: fit the screen bottom.
- Clay puffiness/air is core character.
- Density compression was rejected and undone.

---

## 🧩 4. Shared components

Location: `apps/web/components/`

| File | What it does |
|---|---|
| `shell.tsx` | Role layouts + nav + unread count |
| `astryx-ui.tsx` | Student-side UI kit (see below) |
| `ui.tsx` | Near-duplicate kit for dept/company/auth |
| `vibe.tsx` | Visual pieces (see below) |
| `drive-form.tsx` | Create/edit drive form |
| `auth-card.tsx` | Shared auth card |
| `logo.tsx` | Logo |
| `toast.tsx` | Toasts |
| `style-context.tsx` | Style context |
| `astryx-provider.tsx` | Astryx provider |
| `styles/` | Home + Drives view variants + types |

**`shell.tsx` variants:**

- Student + Clay: Clay floating sidebar.
- Student + other styles: Astryx AppShell.
- Dept/company/admin: plain sidebar.

**`astryx-ui.tsx` contains:**

- `StatusBadge`, `EligibleBadge`, `PageHeader`
- Empty / Loading / Error states
- `Label`, `FieldError`

**`ui.tsx` note:**

- Two parallel UI kits exist today.
- Unifying them is roadmap — [ROADMAP.md](ROADMAP.md).

**`vibe.tsx` contains:**

- `CompanyTile` (hash colors)
- `ReadinessRing`, `JourneyTrack`
- `Celebration`, `SkillDots`

**`styles/` note:**

- 18 Home variants + 18 Drives variants.
- Only student Home and Drives list swap views.
- Swap is via `?style=`.

---

## ⚙️ 5. `lib/` and root layout

| File | What it does |
|---|---|
| `lib/api.ts` | All server calls — see [ARCHITECTURE.md](ARCHITECTURE.md) |
| `lib/auth.tsx` | Session context, role homes |
| `lib/draft.ts` | `sessionStorage` form drafts |
| `lib/types.ts` | Types |

- Resume draft id persists in `localStorage`.
- Mock interview id persists in `localStorage`.
- Purpose: resume after reload.
- Root layout loads 13 Google fonts.
- Provider order: Style → Astryx → Auth → Toast.

---

## 🔑 6. Demo accounts

- These credentials are public.
- They are shown on the login page by design.
- Every state is demoable without manual setup.

| Email | Password | Role / scenario |
|---|---|---|
| `admin@placepath.local` | `Admin@1234` | SUPER_ADMIN |
| `dept@demo.edu` | `Dept@1234` | COLLEGE_DEPARTMENT, Demo College (code `DEMO`) |
| `student@demo.edu` | `Student@1234` | Placed student, accepted offer |
| `fresh@demo.edu` | `Student@1234` | Kavya Patel — fresh starter, incomplete profile, no applications |
| `rounds@demo.edu` | `Student@1234` | Aarav Shah — in rounds (TechNova/FinEdge/Nimbus) |
| `offer@demo.edu` | `Student@1234` | Rohan Mehta — Nimbus offer pending + other applications |

---

## 🌱 7. Seed scripts

Location: `apps/express/src/db/`

### 7.1 `seed.ts`

```bash
pnpm db:seed
```

**Creates:**

- Demo College
- Admin / dept / student accounts
- Consent texts v1
- 4 departments
- Batches 2026–2029
- 10 skills
- TechNova + FinEdge companies
- 47 Prepare resources, from `prepareSeedData.ts`

**Behaviour:**

- Existence-check based.
- Existing rows are not updated.
- No company user is created.
- No drives/rounds are created.

**Design note:**

- `isFree` comparison never matches.
- So all 47 resources seed as `is_free=false`.
- Fix is roadmap — [ROADMAP.md](ROADMAP.md).

### 7.2 `seed-demo-students.ts`

```bash
npx tsx src/db/seed-demo-students.ts
```

**Creates:**

- The three scenario students.
- With profiles, resumes, applications.
- With events, notifications, offer.

**Notes:**

- Not standalone — by design, it layers on live drives.
- It needs published drives to already exist:
  - TechNova / FinEdge / Nimbus "Campus Drive 2027"
  - Plus their rounds.
- Dates are anchored to Dec 2026.
- Offer expiry: 26 Dec 2026. Dates go stale.
- Re-runs rebuild scenario rows.
- Audit logs can duplicate on re-run.
- AI/Prepare progress is not reset.
- Resume file rows have no real PDF bytes.

### 7.3 Test-data note

- Test rows are visible in the demo college.
- Example: timestamped "Acme …" companies/drives.
- Cause: test runs against the shared DB.
