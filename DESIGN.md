# PlacePath — DESIGN.md

**Design language: Clay.** Soft 3D puffy pastel surfaces. Everything looks touchable, like real clay you can press.

This file is the complete recipe. Anyone (human or AI agent) following it exactly will rebuild the same design: same colors, same shadows, same type, same motion, same component behavior. Every value here is taken from the live code (locked 20 Dec 2026, audit-verified 21 Dec 2026).

**Reference implementation:** Next.js 15 + React 19 + Tailwind CSS v4 + Astryx design system (`@astryxdesign/core` 0.7.30). The design is framework-independent: tokens, shadows, and component specs below map 1:1 to plain CSS, React, Vue, or Figma.

---

## 1. Philosophy — what Clay is

- **Tactile first.** Surfaces are puffy, inflated, soft. Buttons squash when pressed, like real clay. Cards float on soft violet-tinted shadows, never flat gray ones.
- **Warm and encouraging, never corporate.** This is a campus placement platform for students. The UI should feel like a kind senior sitting next to you: calm, honest, a little playful. Placement is stressful; the design lowers the heart rate.
- **One accent, used with discipline.** Violet `#6A45E8` is the only action color. Pastel tints (peach, mint, butter, sky) carry *meaning* (urgency, success, warmth, information), never decoration for its own sake.
- **Truth in every state.** Numbers on a page never contradict each other. A failed action never shows success. An error always says what happened and offers retry. (These are design rules, not just engineering rules — see §11.)
- **No AI slop.** Banned: purple-blue gradients on white, glassmorphism blur panels, glowing neon, generic KPI-card grids, Inter-everything with identical 4px spacing, emoji as decoration, "premium" gold-on-black. If it could be any SaaS template, it is wrong.

**Emotion targets per surface:**

| Surface | Feeling |
|---|---|
| Home | "I know where I stand and what to do today." |
| Drives | "These are real chances, and I can see which ones are mine." |
| Offers | Celebration, then calm paperwork. |
| AI pages (Resume Builder, ATS, Mock) | A patient coach, not a judge. |
| Errors | "This is on us, not you. Try again." |

---

## 2. Color

### 2.1 Core palette

| Token | Hex | Role |
|---|---|---|
| `ink` | `#2B2145` | Primary text. Deep violet-black, never pure black. |
| `muted` | `#655691` | Secondary text, captions, helper copy. 5.68:1 on white (AA). |
| `violet` | `#6A45E8` | Primary action color: buttons, links, active states, focus. 5.79:1 with white text (AA). |
| `violetDeep` | `#5F3FE0` | Strong violet: package numbers, deep gradient stop, chip text on lavender. |
| `lavender` | `#EAE4FF` | Accent-soft: greeting chip bg, dividers (`2px solid`), ring track. |
| `lavenderPale` | `#F1EDFF` | Quiet fills: inactive blobs, mini rows, journey track. |
| `white` | `#FFFFFF` | Card surface. |
| `canvas` | `#F3F0FF` | Page background. Soft lavender-white. Never pure white page bg. |
| `border` | `#E2D9FF` | Soft borders (cards, hairlines). |
| `borderEmphasized` | `#C9B8FF` | Stronger soft border (decorative only — 1.78:1, never an input boundary). |
| `borderControl` | `#7E6CC4` | **Input borders only.** 4.35:1 on white so fields stay findable (WCAG 1.4.11). |

### 2.2 Pastel meaning tints

Each tint has a saturated form (chips, small fills) and a pale form (large surfaces), plus a fixed text color that passes AA on it.

| Meaning | Saturated | Pale surface | Text on saturated | Text on pale |
|---|---|---|---|---|
| Urgent / closing soon | peach `#FFB59E` | `#FFE9E1` | `#7A2E14` | `#9A3F0E` (5.82:1) |
| Success / eligible / placed | mint `#9BE8C8` | `#E4FAF0` | `#14532D` | `#14532D` |
| Warm / in-progress / this week | butter `#FFE29A` | `#FFF6DE` | `#6B4E00` | `#6B4E00` |
| Info / applied / calm | sky — | `#EAF5FF` | — | `#1D4E79` |
| Neutral accent | lavender `#EAE4FF` | `#F1EDFF` | `#5F3FE0` | `#655691` |

**Urgency rule (deadline countdowns):** ≤48h left → peach. ≤7 days → butter. More → sky. Urgent chips append "— don't wait" to the label.

### 2.3 Company tile colors

Company initials sit on deep solid tiles. Color is deterministic from the company name (same company = same color forever):

```
palette = [#141B34 midnight, #B34A00 sunrise-dark, #0F5E5C teal, #5B2A3C plum,
           #1E5631 forest, #7A2E2A mahogany, #2448D8 cobalt, #6B4E00 brass-dark]
hash = 0; for ch in name: hash = (hash*31 + code(ch)) % 997
color = palette[hash % 8]
```

Tile: square, radius = 28% of size, initials in white bold, font-size = 36% of size, letter-spacing 0.02em. Sizes: 52px (drive cards), 48px (default), 36px (mini rows).

### 2.4 Gradients (only two exist)

Gradients are allowed **only** on orbs/blobs, always radial, always light from top-left (32% 26%):

- Violet orb: `radial-gradient(circle at 32% 26%, #C4B0FF, #7C5CFC 55%, #5F3FE0)`
- Green orb (ready/done): `radial-gradient(circle at 32% 26%, #C9F5E0, #5FD3A5 55%, #2FA97C)`
- Loading orb: `radial-gradient(circle at 32% 26%, #EAE4FF, #C4B0FF 55%, #9B84F2)`

No linear gradients anywhere. No gradient text. No gradient buttons (buttons are flat violet + clay shadow).

### 2.5 Dark values (theme tokens only)

The shipped app is light-only (`color-scheme: light`). Theme tokens carry dark pairs for completeness; do not build a dark UI from them without a design decision:

`accent #A78BFA · on-accent #1B1035 · accent-muted #2A1F4D · body #14101F · surface #1F1A30 · muted-bg #292140 · text #EFEAFF · text-secondary #B4A8D9 · border #352A55 · border-emphasized #4A3A75 · border-control #A78BFA`

---

## 3. Typography

Three fonts. Nothing else.

| Font | Use | Load |
|---|---|---|
| **Fredoka** (600) | All headings, buttons, big numbers, chips' emphasis, stat values | Google Fonts, `--font-fredoka` |
| **Outfit** (400/600/700) | Body text, captions, form labels, everything else | Google Fonts, `--font-outfit` (Clay body default; locked 21 Dec 2026 — the Figma home frame used Inter, Outfit chosen for vibe, same sizes/weights) |
| **JetBrains Mono** (700) | Countdown chips only ("3 days left") | Google Fonts, `--font-mono` |

### Type scale (exact sizes from live code)

| Element | Font | Size | Weight | Line-height |
|---|---|---|---|---|
| Page H1 (home hero) | Fredoka | 34px | 600 | 1.18 |
| Page H1 (drives) | Fredoka | 34px | 600 | 1.15 |
| Section H2 | Fredoka | 24px | 600 | — |
| Card H2 / panel title | Fredoka | 22px | 600 | — |
| Rail H3 | Fredoka | 18px | 600 | — |
| Card title / row title | Fredoka | 17–19px | 600 | 1.25 |
| Stat number | Fredoka | 32px | 600 | 1 |
| Orb fraction | Fredoka | 30px | 600 | 1 |
| Package (₹ LPA) | Fredoka | 19px | 600 | — (color `violetDeep`) |
| Button label | Fredoka | 16px | 600 | — |
| Filter pill label | Fredoka | 14.5px | 600 | — |
| Body / lead paragraph | Outfit | 15–16px | 400 | 1.55 |
| Secondary text | Outfit | 13–14px | 400 | 1.55 |
| Chip label | Outfit | 13px | 700 | — |
| Countdown | JetBrains Mono | 12.5px | 700 | — |
| Micro label (orb "READY") | Outfit | 11px | 700 | letter-spacing 0.08em |

Rules: headings are always Fredoka 600, sentence case, never uppercase (except the 11px micro label). Body copy max-width ~520–560px for readability. Numbers that matter (stats, packages, scores) are always Fredoka — they should feel friendly, not financial.

---

## 4. The Clay recipe (shadows — the heart of the design)

Every surface uses one of three shadow recipes. The trick: an **inner highlight top-left** + **inner shade bottom-right** makes flat color look inflated; a **soft violet-tinted outer drop** lifts it off the canvas. Shadows are always tinted `rgba(90,70,180,…)` — never gray/black outer shadows.

### 4.1 `clay(bg, radius)` — cards and panels

```css
background: <bg>;
border-radius: <radius>;               /* default 32px */
box-shadow:
  inset 6px 6px 12px rgba(255,255,255,0.7),     /* top-left highlight */
  inset -6px -6px 12px rgba(43,33,69,0.08),     /* bottom-right shade */
  12px 16px 24px rgba(90,70,180,0.18);          /* soft violet drop */
```

### 4.2 `clay(bg, radius, deep)` — primary buttons, active pills

```css
box-shadow:
  inset 6px 6px 12px rgba(255,255,255,0.35),
  inset -6px -6px 12px rgba(0,0,0,0.18),
  12px 16px 24px rgba(90,70,180,0.28);
```

### 4.3 `claySmall(bg)` — chips, countdowns, inactive pills

```css
border-radius: 999px;
box-shadow:
  inset 3px 3px 6px rgba(255,255,255,0.7),
  inset -3px -3px 6px rgba(43,33,69,0.08),
  4px 6px 10px rgba(90,70,180,0.16);
```

### 4.4 Special shadows

- **Pressed button** (the squash): `inset 8px 8px 14px rgba(255,255,255,.35), inset -8px -8px 14px rgba(0,0,0,.2), 4px 6px 10px rgba(90,70,180,.2)` + `transform: scale(.96)`.
- **Orb:** `inset 8px 8px 16px rgba(255,255,255,0.45), inset -8px -8px 16px rgba(0,0,0,0.16), 10px 14px 22px rgba(90,70,180,0.3)`.
- **Closing-soon card glow:** same as `clay()` but outer drop becomes `12px 16px 28px rgba(255,150,110,0.35)` (warm peach glow).
- **Journey track:** `inset 3px 3px 6px rgba(43,33,69,0.08)` on `lavenderPale` — pressed-in groove, no outer shadow.
- **Plain pill button** (dialogs, error retry): flat `background:#6A45E8; box-shadow: 0 8px 18px rgba(106,69,232,0.35)`.

### 4.5 Radius scale

| Surface | Radius |
|---|---|
| Hero panel, section panel, empty/error panel | 36px |
| Cards, stat tiles, rail panels, control tray | 32px |
| List rows (next moves) | 30px |
| Mini rows (at-a-glance) | 22px |
| Buttons, chips, pills, track | 999px (full pill) |
| Company tile | 28% of size |
| Journey blob | organic: `50% 46% 52% 48% / 48% 52% 46% 54%` (never a perfect circle) |
| Orb | 50% |

No sharp corners anywhere in student UI. No 4px/8px radii — if it is not pill or ≥22px, it is not Clay.

---

## 5. Layout

### 5.1 App shell

- **Left sidebar (floating, from Figma frame 66:2, applied 21 Dec 2026):** white clay panel inset 24px on all sides, 248px wide, radius 36, clay shadow. Brand "PlacePath" Fredoka 600 25px + "Campus Placements" caption; collapse chevron pill (46×34, lavenderPale) collapses to a 76px icon rail (persisted in localStorage `pp-rail`). Three sections — **Journey** (Home, Company drives, Applications, Offers), **Grow** (Prepare, Study Plan, Resume Builder, ATS Checker, Mock Interview), **Account** (Profile). Section labels: Outfit 700 11px muted, letterspaced. Nav rows 48px tall, 999 radius, 36px lavenderPale icon circle + label (Outfit 500 15px); active row = violet clay-deep pill, white icon circle, Fredoka 600 16px white label. Bottom: **Profile strength card** (lavenderPale, radius 32): green check circle 44px, "Profile strength" Fredoka 17px, "{done} of {total} ready", violet progress bar (track lavender, height 14) — real completeness data, hidden silently if the fetch fails. Mobile: sticky top bar + 272px drawer with the same nav.
- **Sidebar on short screens (added 21 Dec 2026 after laptop feedback):** the column is three regions — brand fixed at top, nav in the middle (the only part that scrolls, thin lavender scrollbar), profile card pinned at the bottom. Height tiers keep everything visible without scrolling: ≤1080px viewport height rows go 48→44px with tighter gaps; ≤880px the "Campus Placements" caption hides and the profile card turns compact-horizontal (36px check beside the text). Below that the nav scrolls internally while brand + card stay put. Home content adapts too: the next-moves/rail split becomes two columns only ≥1180px wide (rail cards sit side by side when stacked on mid screens), hero headline 32px below 1200px, section gaps tighten on short screens.
- **Top-right cluster (floating):** white clay pill with notification bell + count badge, avatar (initials), "Log out" — all ≥44px targets. (The Figma frame has no topbar; this cluster keeps those functions without a full bar.)
- **Content area:** canvas `#F3F0FF`; content column starts at 296px (24 + 248 + 24), max-width 1120px; page sections stack with 18px gaps (22px before the two-column split; 12/14px on short screens ≤840px tall).
- **Home density (Deep, 21 Dec 2026 — deliberate deviation from Figma frame 66:2 sizes):** the home is denser than the frame so more fits above the fold on a 1366×768 laptop. Hero padding `20px 32px 16px`, headline 34px, orb 132px (ring band 14). Journey padding `14px 28px 10px`, blobs 44px, track 10px, title 19px. Stat tiles ~100px tall (icon 36, number 32, label 15, note 12.5). Next-move rows min-height 80, padding `16px 18px`. Right rail is a fixed **300px** column; it carries more information instead of bigger cards: at-a-glance shows 6 rows + "+N more applications →", then Today's small win, then an **Upcoming deadlines** card (nearest 3 published drives: company · role, "Apply by {d MMM}", urgency chip per §2.2; hidden when none). Clay language (colors, shadows, radii, fonts) is unchanged — only sizes, spacing and information density moved. Measured at 1366×768: hero 252→220, journey 198→145, stats 146→108; next moves start at y≈597 with the first row fully above the fold.

### 5.2 Page structure pattern

Every student page follows: **title block → content panels**, with staggered `clay-pop` entrance (§8).

- Title block: Fredoka H1 (34–38px) + one muted lead sentence (15–16px, max-width 560px) that tells the student where they stand.
- Panels: white `clay(36)` or `clay(32)`, padding `20px 32px 16px` (home hero), `14px 28px 10px` (journey), `18px 20px` (cards/rails), `40px 36px` (empty/error, centered text).
- Section gap: 18px (22px before the home split). Card grid gap: 16–20px. Row stack gap: 12px on home.

### 5.3 Grids and breakpoints

- Drive cards: **1 column below `lg` (1024px), 2 columns at `lg`+.** Never 2 columns at tablet width — cards crush at 768px (audit F-009). This is a hard rule.
- Stat tiles: 3 columns from `sm` (640px), stacked below.
- Home lower area: `min-[1180px]:grid-cols-[1fr_300px]` (next moves + fixed 300px right rail); stacked below 1180px, rail cards side by side at 768–1179px (deadlines card spans both columns there).
- Hero: flex wrap — text block `min-w-[260px] flex-1`, orb column beside it; wraps under on narrow screens.
- Mobile (≤375px): single column everywhere, sidebar collapses to top bar + menu, dialogs stay centered with full-width padding.

---

## 6. Components

### 6.1 PuffyButton (primary action)

```
min-height 48px · padding 12px 26px · radius 999px · Fredoka 600 16px
violet tone: clay(violet, 999, deep) + white text
soft tone:   clay(white, 999) + ink text
hover: translateY(-2px) scale(1.02)
active: scale(.96) + pressed shadow (§4.4)  ← the squash
transition: transform .18s spring, box-shadow .18s ease
disabled: opacity .65, cursor wait (busy) — label switches to "Confirming…" / "Applying…"
```

One primary (violet) button per view area. Secondary actions use soft tone. Button labels are verbs in the student's voice: "I'll be there", "See your offer →", "Open prepare", "Complete your profile". Arrows (→) allowed on navigation CTAs.

### 6.2 PuffyChip

`claySmall(bg)` · padding `7px 14px` · Outfit 700 13px · gap 6px · nowrap. Used for: greeting ("Good morning, Demo" on lavender), eligibility ("✓ Eligible" mint / "Not eligible" lavenderPale+muted), offer ("🎉 Offer" mint), confirmed ("✓ You're confirmed" mint). Emoji allowed only inside the offer chip — nowhere else as decoration.

### 6.3 Filter pills

Inactive: `claySmall(lavenderPale)`, ink text. Active: `clay(violet, 999, deep)`, white text. Min-height 44px, padding `10px 20px`, Fredoka 600 14.5px. Same squash press as buttons.

### 6.4 Countdown chip

`claySmall(urgencyBg)` · JetBrains Mono 700 12.5px · padding `8px 14px`. Color by §2.2 urgency rule. Label is the raw time-left ("3 days left"); urgent adds "— don't wait".

### 6.5 Drive card

White `clay(32)`, padding `24px 26px`, whole card is a link, hover lifts (`translateY(-3px)`, `.clay-row`).

```
Row 1: CompanyTile 52px · Role title (Fredoka 19) / "Company · Drive title" (13.5 muted) · eligibility chip right
Row 2: Package (Fredoka 19 violetDeep) · "MODE · Location" (13.5 muted) · SkillDots
Row 3 (border-top 2px lavender, padding-top 14px): "Apply by {deadline IST}" (13 muted) · countdown chip right
```

Closing-soon variant: card bg `peachTint` + peach glow shadow (§4.4), grouped inside a `clay(peachTint, 36)` section panel with heading "Closing soon" + subtitle "These won't wait. Apply today, polish tomorrow." in `#9A3F0E`.

Closed drives: collapsed under a `<details>` "Closed (n)" toggle, cards at `opacity-70`, deadline line reads "Closed · {date}", no countdown chip.

### 6.6 SkillDots

Row of small dots: filled = matched skills, pale = missing. Always paired with words — "N of M listed skills". **Never a percentage for eligibility.** (Percentages are allowed only inside the ATS score, which is a different concept.)

### 6.7 ReadinessOrb (home hero)

132×132px. SVG ring (r=59, stroke 14, round caps, track `lavender`, progress violet — or green `#2FA97C` when ready), rotated -90°, animates `stroke-dashoffset 1s spring`. Inside: gradient orb (§2.4, inset 14) with "9/9" Fredoka 30 + "READY"/"ALMOST" micro label. Orb breathes (§8). Caption under it: "Placed at {company}" / "Ready to apply" / "Next: add {field}".

**Settle rule:** while numbers load, show the pulsing loading orb with caption "Checking your readiness…" — never flash a wrong fraction. Settle delay 600ms after data arrives.

### 6.8 Journey blobs

Four stages on a pressed-in track (`lavenderPale`, 10px tall, inset shadow, centered on the blob row). Each stage: organic blob (§4.5), 44px:

- **Done:** green gradient, "✓" white.
- **Current:** violet gradient, number white, deeper shadow.
- **Todo:** `lavenderPale`, number muted.

Label under blob: Fredoka 600 13.5px; detail under label: 12px muted ("Complete", "8 applications", "5 live", "Accepted — placed"). Stage states are **derived from the same counts as the stat tiles** — one source of truth, so the page can never contradict itself (§11).

### 6.9 Stat tiles

Three `clay(28)` tiles, ~100px tall: sky (Applied), butter (In rounds), mint (Offers). White icon circle 36px, number Fredoka 32, label Fredoka 15, note 12.5px in the tint's text color, senior voice ("Placed — offer accepted", "Rounds live — prep time", "First click is the hardest").

### 6.10 Next-move rows

Full-width `clay(30)` rows, min-height 80px, padding `16px 18px`, hover lift. Three kinds, in priority order:

1. **Pending offer** (mint tint): "Offer from {company} — {role}", "Respond by {date}. Take your time, read every line.", 🎉 Offer chip.
2. **Upcoming round** (butter tint): "{round} — {company}", date · role, PuffyButton "I'll be there" → on success becomes "✓ You're confirmed" chip. **Confirmed appears only after the server confirms** (§11).
3. **Eligible drive** (white): role — company, SkillDots + "Apply by…", countdown chip.

Empty state: lavenderPale panel — "A quiet day. That's fine — seasons have quiet days." + guidance + soft button "See all company drives →".

### 6.11 Inputs and forms

- Use Astryx inputs (TextInput etc.) themed by tokens. Size tokens: sm 36px, **md 44px**, lg 48px — fields and nav rows clear 44px targets.
- Input border: `borderControl #7E6CC4` (3:1). Focus: **2px solid outline** `violet` on `:focus-visible` for input/select/textarea/combobox.
- Every input has a real `<label htmlFor>` (visually hidden is fine, missing is not). Errors: `role="alert"`, wired with `aria-describedby` + `aria-invalid`.
- Plain `.input` fallback (non-Astryx pages): min-height 40px, radius 10px, padding `10px 12px`, 14px.

### 6.12 Dialogs (consent modal)

Native `<dialog>` via Astryx Dialog. **Critical CSS:** Tailwind preflight kills the UA `margin: auto`, so dialogs stick top-left. Always include:

```css
dialog { margin: auto; }
```

Consent dialog content: heading "Share your profile?", body naming exactly what the company sees ("{company} will see your profile snapshot and resume for this drive. Your details stay frozen as they are right now, even if you edit your profile later."), one checkbox "I agree to share my profile with {company} for this drive", then Cancel (ghost) + Apply.

**Apply button must be a plain clay pill** (flat violet, §4.4), not a themed primary button — themed primaries can render invisible (transparent bg + white label) inside dialogs. Disabled state (before checkbox): bg `#E4DEF7`, text `#6B5CA5`, cursor not-allowed — visible but clearly off. Enabled: `#6A45E8` + white. Esc closes; focus lands on the checkbox.

### 6.13 Error state (every route has one)

White `clay(36)` panel, `role="alert"`, centered, padding `40px 36px`:

- Title (Fredoka 600 ~22px): what failed, plainly. "Couldn't load your drives"
- Reassurance line: "This is on us, not you."
- Detail line (13px muted): the real reason — timeout words reach the student ("This is taking longer than usual — check your connection and try again"; API down: "Couldn't reach the server — check your connection and try again").
- **Retry button: plain clay pill** (§4.4), min-height 44px. (Themed primary buttons rendered invisible here too — same fix as §6.12.)
- Not-found variant swaps retry for a back link.

Home uses partial failure: sections that loaded stay visible; a banner names what failed. Never replace a whole page with a false empty state, never infinite skeletons.

### 6.14 Toasts

Announced: errors `role="alert"`, success `role="status"`, both `aria-live`. Error toast copy is specific ("Couldn't confirm — try again"), never a bare "Error". Toasts never claim success for an action the server rejected.

### 6.15 Badges and status

Status badges: pill, tinted bg + dark text from §2.2 pairs. Notification bell badge: error variant with count. Skill toggles (profile): puffy pill toggles, violet when on.

### 6.16 AI page patterns

- **Resume Builder:** left = clay chat (violet user bubbles, white agent bubbles, clay(30) panels), right = **clean white document preview** — the resume itself stays plain and professional (no clay inside the document; it must look like a real resume). PDF templates: classic / modern / compact, selectable text.
- **ATS Checker:** clay score disc (animated ring), puffy score bars per category (Skills 40 / Sections 20 / Quantified 20 / Contact 10 / Length 10), verdict in coach voice — never scolding. Bands: ≥75 STRONG, 50–74 OKAY, <50 NEEDS_WORK. Weak bullets get `[add number]` placeholders — the UI never invents numbers.
- **Mock Interview:** full-height chat only. One question at a time, simple short sentences. "View feedback report" button opens a **full-screen report overlay** with "Back to chat". Ctrl+Enter sends. Report: overall band, per-question better answers with `[your example]` placeholders, strengths, weak areas, communication notes, next steps, suggested prep resources.
- **Study Plan:** clay day tiles (one per day), tasks as checkable rows; generate form never shows on load failure (error state instead).
- **Prepare:** puffy progress, pastel category chips, resource cards with skill tags.

### 6.17 Offers page

Placed state leads with a mint celebration panel: "Placed at {company}", package in Fredoka numeral (₹12 LPA). Offer actions (accept/decline) are real confirm dialogs, not browser `confirm()`. Accepting auto-withdraws other applications — the UI says so before confirming.

### 6.18 Login (known gap — Phase 2)

Login currently uses the pre-Clay stock card. The Clay login target: canvas bg, white `clay(36)` card, Fredoka heading, labeled inputs (§6.11), violet PuffyButton, session-expired notice ("Your session timed out — sign in again to continue") when arriving via `?reason=session`. Demo credentials must never print on the production login page (env-flagged for demos only).

---

## 7. Iconography

Lucide icons (sidebar: Home, Briefcase, Send, Trophy, BookOpen, CalendarDays, FileText, Target, Mic, User). Icons are functional only — never decorative filler. No emoji in UI chrome except the 🎉 offer chip. Company identity uses letter tiles (§2.3), never stock logos or generated avatars.

---

## 8. Motion

One easing curve for everything: **spring** `cubic-bezier(0.34, 1.56, 0.64, 1)` (slight overshoot — the clay feel).

| Motion | Spec |
|---|---|
| Page entrance `clay-pop` | 0.6s spring, `both`: from `opacity 0, scale(.95) translateY(8px)` to normal. Stagger: `.clay-pop-1` +0.06s, `-2` +0.12s, `-3` +0.18s, `-4` +0.24s. Apply in reading order: hero → journey → stats → content. |
| Button hover | `translateY(-2px) scale(1.02)`, 0.18s spring. |
| Button press | `scale(.96)` + pressed shadow, 0.18s. The squash is the signature — never remove it. |
| Card/row hover | `translateY(-3px)`, 0.2s spring. No shadow change needed; lift only. |
| Orb breathe | 5s ease-in-out infinite, scale 1 → 1.03 → 1. Subtle. |
| Ring fill | `stroke-dashoffset 1s spring`. |
| Loading orb | `animate-pulse` on the loading gradient. |

**Reduced motion is mandatory:**

```css
@media (prefers-reduced-motion: reduce) {
  .clay-pop, .clay-orb { animation: none !important; }
  .clay-btn, .clay-row { transition: none !important; }
}
```

No parallax, no scroll-jacking, no auto-playing anything. Motion budget: entrance + press + breathe. That's all.

---

## 9. Voice and copy

The UI speaks like a kind senior, in plain English, short sentences.

- **Encourage, never scold.** "First click is the hardest." Not "You haven't applied to anything yet!"
- **Name the next step.** Every empty state tells the student what happens next or what to do: "New drives land here the moment your placement cell publishes them."
- **Be specific in errors.** "Couldn't confirm — try again." Never "Something went wrong" when the real reason is known.
- **Honest numbers.** Skill match is "N of M listed skills", never a fake percentage. Deadlines always show IST ("Apply by 27 Dec 2026, 10:18 AM IST").
- **Calm celebration.** "You're placed. Now enjoy the view." — joy without hype.
- **No corporate filler.** Banned: "Leverage", "synergy", "Oops!", "Please note that", exclamation spam. One exclamation per page maximum, and only for real good news.

Example copy bank (reuse verbatim):

- Hero subline (placed): "You accepted {company}. The hard part is done — now it's paperwork, prep, and telling people the good news."
- Next moves intro: "Tap one. That's the whole plan for today."
- Quiet day: "A quiet day. That's fine — seasons have quiet days."
- Error reassurance: "This is on us, not you."
- Timeout: "This is taking longer than usual — check your connection and try again."
- Session: "Your session timed out — sign in again to continue."

---

## 10. Accessibility (non-negotiable)

Clay scored **B** after Phase 1 fixes (from D). Keep it there:

1. **Targets ≥44px** for all interactive elements (buttons 48px, pills/fields/nav 44px, icon buttons 44px). Small chips that are purely informational may be smaller; anything tappable may not.
2. **Contrast:** body text ≥4.5:1 (`ink` on white ≈ 12:1; `muted` 5.68:1; white on violet 5.79:1). Input borders ≥3:1 (`#7E6CC4` = 4.35:1). Tint text pairs per §2.2 — do not improvise new pairs without measuring.
3. **Focus visible:** 2px solid violet outline on `:focus-visible` for all inputs, selects, textareas, comboboxes, buttons, links. Never `outline: none` without a replacement.
4. **Labels:** every input has an associated label (`htmlFor`/`id`). Icon-only buttons get `aria-label`.
5. **Announcements:** toasts and form errors use `role="alert"`/`role="status"` + `aria-live`. Save-failure banners `role="alert"`. Field errors wired via `aria-describedby` + `aria-invalid`.
6. **Dialogs:** Esc closes, focus moves in on open and returns on close, background inert.
7. **Motion:** §8 reduced-motion block ships with every animated component.
8. **Color is never the only signal:** eligibility chips carry "✓ Eligible" text; urgency chips carry the time text; journey stages carry labels + details.

---

## 11. State truthfulness (design rules that look like engineering)

These rules exist because the audit found the UI lying. They are part of the design:

1. **One source of truth per page.** Journey stages, stat tiles, and notes derive from the same counts. If applications = 8, every widget says 8.
2. **Success only after server success.** "✓ You're confirmed" renders only when the POST returns OK. On failure: error toast + the button returns. Per-item pending state disables re-taps.
3. **No false empty states.** A failed load shows the error state (§6.13), never "No drives here yet". Partial failures keep loaded sections + a banner.
4. **Timeouts are designed.** Normal requests time out at 15s; AI calls, uploads, and downloads at **90s** (they legitimately run long). Timeout copy per §9. A slow AI call must never be killed by a blanket timeout.
5. **Session expiry is a designed moment.** Refresh failure → login with a visible notice ("Your session timed out…"), never a silent bounce. Unsaved work (profile edits, chat drafts) survives in sessionStorage and restores.
6. **Loading never lies.** Skeletons/orbs show while data settles; numbers render only when real (600ms settle on the orb). No "0 applied" flash before data lands.
7. **Retry actually retries** and recovers in place (no full-page reload needed).

---

## 12. Implementation notes (reference stack)

### 12.1 Stack

Next.js 15 (App Router), React 19, Tailwind CSS v4, Astryx `@astryxdesign/core@0.7.30` + `@astryxdesign/theme-neutral`, `lucide-react`. pnpm workspace.

### 12.2 Theme tokens (Astryx `defineTheme`, extends neutral)

```ts
tokens: {
  "--color-accent": ["#6A45E8", "#A78BFA"],
  "--color-on-accent": ["#FFFFFF", "#1B1035"],
  "--color-accent-muted": ["#EAE4FF", "#2A1F4D"],
  "--color-background-body": ["#F3F0FF", "#14101F"],
  "--color-background-surface": ["#FFFFFF", "#1F1A30"],
  "--color-background-card": ["#FFFFFF", "#1F1A30"],
  "--color-background-muted": ["#E9E4FF", "#292140"],
  "--color-text-primary": ["#2B2145", "#EFEAFF"],
  "--color-text-secondary": ["#655691", "#B4A8D9"],
  "--color-border": ["#E2D9FF", "#352A55"],
  "--color-border-emphasized": ["#C9B8FF", "#4A3A75"],
  "--color-border-control": ["#7E6CC4", "#A78BFA"],
  "--color-text-accent": ["#6A45E8", "#A78BFA"],
  "--focus-outline-color": ["#6A45E8", "#A78BFA"],
  "--size-element-sm": "36px",
  "--size-element-md": "44px",
  "--size-element-lg": "48px",
}
```

After editing a theme file, rebuild it: `npx @astryxdesign/cli theme build <file>` (scoped package name required).

### 12.3 Fonts (root layout)

```ts
import { Inter, Outfit, Fredoka, JetBrains_Mono } from "next/font/google";
const inter = Inter({ subsets: ["latin"] }); // non-Clay styles' body font
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" }); // Clay body font
const fredoka = Fredoka({ subsets: ["latin"], variable: "--font-fredoka" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });
// body className: `${inter.className} ${outfit.variable} ${fredoka.variable} ${jetbrains.variable}`
// Clay theme tokens: --font-family-body: var(--font-outfit); --font-family-heading: var(--font-fredoka)
// Clay body rule: html[data-style="clay"] body { font-family: var(--font-outfit), sans-serif; }
```

(Production loads extra fonts for the 17 rollback style previews; a Clay-only build needs just these three. Font payload matters: keep it lean.)

### 12.4 Required global CSS

```css
@import "tailwindcss";
@import "@astryxdesign/core/reset.css";
@import "@astryxdesign/core/astryx.css";

:where(html:not([data-theme])) { color-scheme: light; }  /* light-only design */

dialog {  /* Tailwind preflight kills dialog centering */
  margin: auto;
  max-height: calc(100dvh - 2rem);
  overflow: auto;
}

/* scoped to fields only — buttons/nav already ring via theme focus tokens,
   a global rule would double-ring them */
input:focus-visible, select:focus-visible,
textarea:focus-visible, [role="combobox"]:focus-visible {
  outline: 2px solid var(--color-accent, #6a45e8);
  outline-offset: 2px;
}
```

### 12.5 Clay helpers (copy these functions)

```ts
const SPRING = "cubic-bezier(0.34,1.56,0.64,1)";

function clay(bg: string, radius = 32, deep = false) {
  return {
    background: bg,
    borderRadius: radius,
    boxShadow: deep
      ? "inset 6px 6px 12px rgba(255,255,255,0.35), inset -6px -6px 12px rgba(0,0,0,0.18), 12px 16px 24px rgba(90,70,180,0.28)"
      : "inset 6px 6px 12px rgba(255,255,255,0.7), inset -6px -6px 12px rgba(43,33,69,0.08), 12px 16px 24px rgba(90,70,180,0.18)",
  };
}

function claySmall(bg: string) {
  return {
    background: bg,
    borderRadius: 999,
    boxShadow:
      "inset 3px 3px 6px rgba(255,255,255,0.7), inset -3px -3px 6px rgba(43,33,69,0.08), 4px 6px 10px rgba(90,70,180,0.16)",
  };
}
```

Plus the motion CSS block from §8 (`.clay-pop`, `.clay-btn`, `.clay-row`, `.clay-orb`, reduced-motion guard) — include it once per page that uses clay components (or globally).

### 12.6 Known pitfalls (learned the hard way)

1. **Dialog sticks top-left** → missing `dialog { margin: auto; }` (§12.4).
2. **Primary button invisible in dialogs/error states** → themed primary can compute to transparent bg + white label on white. Use the plain clay pill (§4.4) for dialog Apply and error Retry. Always screenshot-check primary buttons on white surfaces.
3. **Button label color cascade** → if themed button labels inherit wrong colors, add unlayered `[data-style="clay"] .astryx-button[data-variant="primary"] { color: var(--color-on-accent); }` in globals.css (unlayered beats layered theme CSS).
4. **Cards crush at 768px** → drive grids switch at `lg`, never `md` (§5.3).
5. **Skeleton screenshots** → when verifying visually, wait for real content (text length + no "Loading") before capturing; style switches need ~7s to settle.
6. **Hooks order** → theme/style hooks must run before any early return in shell components.
7. **Numbers flash wrong values** → settle-delay pattern (§6.7) on any animated count.

### 12.7 Rollback previews (optional but recommended)

The reference app keeps 17 alternative style themes behind `?style=<name>` (localStorage `pp-style`, default `clay`). Not required to reproduce Clay — but "keep the old version reachable" is a good habit: ship design changes behind a switcher until locked.

---

## 13. Do / Don't

**Do**
- Use `clay()` / `claySmall()` for every surface; radius 22–36 or pill.
- Keep violet for actions; pastels for meaning (§2.2).
- Fredoka for anything that should feel warm or important.
- Squash on press. Lift on hover. Pop in on load. Breathe the orb.
- Write copy like a kind senior; name the next step.
- Derive every number on a page from one source.
- Screenshot desktop + mobile + 768px before calling a page done.

**Don't**
- No gray/black outer shadows, no sharp corners, no 4px radii.
- No linear gradients, gradient text, glass blur, neon glow.
- No percentages for skill eligibility. No invented numbers in AI feedback (`[add number]` placeholders instead).
- No browser `confirm()` — real dialogs. No silent failures. No success before server success.
- No emoji decoration (🎉 offer chip is the single exception).
- No demo credentials on production login. No "Something went wrong" when the reason is known.
- No new pastel pairs without checking contrast (≥4.5:1 text, ≥3:1 borders).

---

## 14. Parity checklist (verify a rebuild)

- [ ] Canvas `#F3F0FF`; cards white `clay(32/36)` with violet-tinted shadows.
- [ ] Violet `#6A45E8` actions; Fredoka headings/buttons/numbers; Outfit body; mono countdowns.
- [ ] Buttons squash (`scale(.96)` + pressed shadow); cards lift on hover; pages pop in staggered; orb breathes; reduced-motion respected.
- [ ] Home: hero + orb (600ms settle), journey blobs derived from same counts as stat tiles, next-move rows in offer→round→drive priority.
- [ ] Drives: control tray, closing-soon peach section, 2-col only at ≥1024px, urgency chips by 48h/7d rule, closed under details toggle.
- [ ] Dialog centered, Apply visible in both states, Esc closes.
- [ ] Every route: loading (honest), error+retry (real reason), empty (next step named).
- [ ] Attendance confirm truthful; session expiry shows notice; drafts survive.
- [ ] Targets ≥44px; focus outlines visible; labels on all inputs; toasts announced.
- [ ] Copy passes §9: kind, specific, no scolding, no filler.
- [ ] Screenshots checked at 1440 / 768 / 375 widths, content fully loaded.

---

*PlacePath Clay design — locked 20 Dec 2026 · audit Phase 1 verified 21 Dec 2026 (Design 6.5/10, Accessibility B, Vibe 6.7/10). Source of truth: `apps/web/themes/clay.ts`, `apps/web/components/styles/home-clay.tsx`, `drives-clay.tsx`, `apps/web/components/astryx-ui.tsx`, `apps/web/app/globals.css`.*
