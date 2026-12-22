// landing page, copied same-to-same from Figma "08 Hi-fi — Auth"
// frames: Landing Desktop 94:729 (1440x3700), Landing Mobile 94:834 (430x3254)
// body font Outfit per Deep lock (Figma frame uses Inter, same sizes)
"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth, roleHome } from "@/lib/auth";

// values from Figma node data
const C = {
  ink: "#2B2145",
  muted: "#655691",
  violet: "#6A45E8",
  violetDeep: "#5F3FE0",
  violetDark: "#3D298C",
  lavender: "#E9E2FF",
  lavenderPale: "#F1EDFF",
  canvas: "#F3F0FF",
  cardBg: "#FBFAFF",
  border: "#DDD3FF",
  greenBg: "#DFF5E6",
  green: "#1F9D66",
  greenText: "#14532D",
  pinkBg: "#FFF1F4",
  pinkChip: "#FFE3EE",
  red: "#D6455B",
  butterBg: "#FFF3C4",
  butterText: "#6B4E00",
  skyBg: "#DDEBFF",
  skyText: "#1D4E79",
  peachBg: "#FFE9D6",
  peachText: "#9A3F0E",
};

const shadow = "0 10px 28px rgba(61,41,140,.14)";
const heading = { fontFamily: "var(--font-fredoka), sans-serif", fontWeight: 600 } as const;

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 self-start rounded-full px-3.5 py-1.5 text-[13px] font-bold"
      style={{ background: C.lavender, color: C.violetDeep }}
    >
      ✦ {children}
    </span>
  );
}

function PrimaryBtn({ href, children, white }: { href: string; children: React.ReactNode; white?: boolean }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-[52px] items-center justify-center rounded-full px-7 text-[16px]"
      style={{
        ...heading,
        background: white ? "#FFFFFF" : C.violet,
        color: white ? C.violetDeep : "#FFFFFF",
        boxShadow: shadow,
      }}
    >
      {children}
    </Link>
  );
}

function GhostBtn({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-[52px] items-center justify-center rounded-full bg-white px-7 text-[16px]"
      style={{ ...heading, color: C.violetDeep, border: `1.5px solid ${C.border}`, boxShadow: shadow }}
    >
      {children}
    </Link>
  );
}

// journey preview card (fictional demo data, labelled in the design)
function JourneyCard() {
  const stats: [string, string, string, string][] = [
    ["2", "Applied", "2 drives", C.lavenderPale],
    ["1", "In rounds", "1 live round", C.butterBg],
    ["0", "Offers", "0 yet — next up", C.pinkChip],
  ];
  return (
    <div className="rounded-[32px] bg-white p-6" style={{ boxShadow: shadow, border: `1px solid ${C.border}` }}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[21px]" style={heading}>Your journey, at a glance</h2>
        <span className="rounded-full px-3 py-1 text-[12px] font-bold" style={{ background: C.lavenderPale, color: C.muted }}>
          Fictional demo data
        </span>
      </div>

      {/* mobile shows a profile orb first, desktop goes straight to stats */}
      <div className="mt-5 grid grid-cols-4 gap-3 lg:grid-cols-3">
        <div className="rounded-[20px] px-2 py-4 text-center lg:hidden" style={{ background: C.greenBg }}>
          <p className="text-[20px] leading-none" style={{ ...heading, color: C.greenText }}>✓</p>
          <p className="mt-1.5 text-[13px] font-bold">Profile</p>
          <p className="text-[12px]" style={{ color: C.muted }}>Complete</p>
        </div>
        {stats.map(([n, label, sub, bg]) => (
          <div key={label} className="rounded-[20px] px-2 py-4 text-center" style={{ background: bg }}>
            <p className="text-[26px] leading-none lg:text-[32px]" style={{ ...heading, color: C.violetDark }}>{n}</p>
            <p className="mt-1.5 text-[13px] font-bold lg:text-[14px]">{label}</p>
            <p className="text-[12px]" style={{ color: C.muted }}>{sub}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 rounded-[24px] p-5" style={{ background: C.cardBg, border: `1px solid ${C.border}` }}>
        <div className="flex items-start gap-3.5">
          <span
            aria-hidden
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] text-[16px] font-bold text-white"
            style={{ background: "#2448D8" }}
          >
            NS
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[17px] leading-snug" style={heading}>Software Development Engineer</p>
            <p className="text-[13.5px]" style={{ color: C.muted }}>
              <span className="lg:hidden">NovaSoft · Hybrid · Bengaluru</span>
              <span className="hidden lg:inline">NovaSoft · Campus Drive</span>
            </p>
          </div>
          <span className="rounded-full px-3 py-1 text-[12.5px] font-bold" style={{ background: C.greenBg, color: C.greenText }}>
            ✓ Eligible
          </span>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13.5px]" style={{ color: C.muted }}>
          <span>
            <span className="lg:hidden">4 of 6 listed skills</span>
            <span className="hidden lg:inline">Skills match 4/6</span>
          </span>
          <span>
            <span className="lg:hidden">Apply by Sat 26 Dec, 11:59 PM IST</span>
            <span className="hidden lg:inline">Closes Sat 26 Dec · 11:59 PM IST</span>
          </span>
          <span className="hidden font-bold lg:inline" style={{ color: C.peachText, fontFamily: "var(--font-mono), monospace" }}>
            4d 14h left
          </span>
        </div>
      </div>

      <p className="mt-5 text-[12px] font-bold tracking-[0.14em]" style={{ color: C.muted }}>DO THIS FIRST</p>
      <Link
        href="/signup"
        className="mt-2 flex min-h-[54px] items-center justify-center rounded-full px-6 text-center text-[16px] text-white"
        style={{ ...heading, background: C.violet, boxShadow: shadow }}
      >
        Finish your NovaSoft application →
      </Link>
    </div>
  );
}

const faqs: [string, string][] = [
  ["Who can see my profile?", "Only drives you choose to apply to."],
  ["Why am I marked not eligible?", "The exact criterion is shown, with a correction route."],
  ["Can I apply without consent checks?", "No — you review and confirm every application."],
  ["Are deadlines shown in IST?", "Yes, every closing time is shown in IST."],
  ["Does the AI edit my resume alone?", "Never. You approve every suggested change."],
];

export default function Landing() {
  const { user } = useAuth();
  const [openFaq, setOpenFaq] = useState(0);
  const startHref = user ? roleHome(user.role) : "/signup";

  return (
    <div className="relative overflow-hidden" style={{ background: C.canvas, color: C.ink, fontFamily: "var(--font-outfit), sans-serif" }}>
      {/* decorative blobs from the frame */}
      <div aria-hidden className="pointer-events-none absolute -right-32 -top-36 h-[380px] w-[380px] rounded-full" style={{ background: C.lavender, opacity: 0.55 }} />
      <div aria-hidden className="pointer-events-none absolute -left-40 top-[900px] h-[340px] w-[340px] rounded-full" style={{ background: C.pinkChip, opacity: 0.45 }} />
      <div aria-hidden className="pointer-events-none absolute -right-36 top-[1950px] hidden h-[320px] w-[320px] rounded-full lg:block" style={{ background: C.skyBg, opacity: 0.5 }} />

      <div className="relative mx-auto max-w-[1440px] px-5 lg:px-12">
        {/* top bar card */}
        <header
          className="mt-5 flex items-center justify-between gap-4 rounded-[28px] bg-white px-5 py-4 lg:mt-7 lg:px-7"
          style={{ boxShadow: shadow, border: `1px solid ${C.border}` }}
        >
          <Link href="/" className="flex items-center gap-3">
            <span
              aria-hidden
              className="flex h-11 w-11 items-center justify-center rounded-full text-[20px] text-white lg:h-12 lg:w-12"
              style={{ background: `radial-gradient(circle at 32% 26%, #C4B0FF, #7C5CFC 55%, ${C.violetDeep})` }}
            >
              ◎
            </span>
            <span>
              <span className="block text-[20px] leading-none lg:text-[22px]" style={heading}>PlacePath</span>
              <span className="mt-1 block text-[12px] font-semibold" style={{ color: C.muted }}>Campus Placements</span>
            </span>
          </Link>
          <nav className="hidden items-center gap-8 text-[15px] font-semibold lg:flex" style={{ color: C.ink }}>
            <a href="#features" className="inline-flex min-h-[44px] items-center">Features</a>
            <a href="#how" className="inline-flex min-h-[44px] items-center">How it works</a>
            <a href="#roles" className="inline-flex min-h-[44px] items-center">For colleges</a>
            <a href="#faq" className="inline-flex min-h-[44px] items-center">FAQ</a>
          </nav>
          <div className="flex items-center gap-2.5">
            <Link href="/login" className="inline-flex min-h-[46px] items-center rounded-full px-4 text-[15px] font-bold lg:px-5" style={{ color: C.violetDeep }}>
              Log in
            </Link>
            <Link
              href={startHref}
              className="hidden min-h-[46px] items-center rounded-full px-6 text-[15px] text-white sm:inline-flex"
              style={{ ...heading, background: C.violet, boxShadow: shadow }}
            >
              Get started
            </Link>
          </div>
        </header>

        {/* hero */}
        <section className="grid items-center gap-10 pb-14 pt-12 lg:grid-cols-2 lg:pb-20 lg:pt-20">
          <div className="pp-rise flex flex-col items-start">
            <Eyebrow>Campus placements, without the chaos</Eyebrow>
            <h1 className="mt-6 text-[40px] leading-[1.08] lg:text-[56px]" style={heading}>
              <span className="lg:hidden">
                Know where you stand.
                <br />
                Know your next move.
              </span>
              <span className="hidden lg:inline">
                From eligible to offered, know your next move.
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-[16.5px] leading-relaxed lg:text-[18px]" style={{ color: C.muted }}>
              <span className="lg:hidden">
                See which company drives you are eligible for, what closes soon, and the one next step to take today — in plain words.
              </span>
              <span className="hidden lg:inline">
                PlacePath shows which company drives you are eligible for, what closes soon, and the one next step to take today — in plain words, never fake percentages.
              </span>
            </p>
            <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <PrimaryBtn href={startHref}>Get started →</PrimaryBtn>
              <GhostBtn href="#how">See how it works</GhostBtn>
            </div>
            <p className="mt-6 hidden flex-wrap gap-x-5 gap-y-1 text-[14.5px] font-semibold lg:flex" style={{ color: C.muted }}>
              <span>✓ Eligibility explained</span>
              <span>✓ Deadlines in IST</span>
              <span>✓ Consent before you apply</span>
            </p>
          </div>
          <div className="pp-rise pp-rise-2">
            <JourneyCard />
          </div>
        </section>

        {/* trust bar (desktop) / clear rules (mobile) */}
        <section
          className="mb-14 flex flex-col gap-4 rounded-[28px] bg-white px-6 py-6 lg:mb-20 lg:flex-row lg:items-center lg:justify-between lg:px-8"
          style={{ boxShadow: shadow, border: `1px solid ${C.border}` }}
        >
          <h2 className="text-[20px] lg:max-w-[240px] lg:text-[22px]" style={heading}>
            <span className="lg:hidden">Clear rules, no surprises</span>
            <span className="hidden lg:inline">Built for campus placement teams</span>
          </h2>
          <ul className="grid grid-cols-1 gap-x-8 gap-y-2.5 text-[15px] font-semibold sm:grid-cols-2" style={{ color: C.muted }}>
            <li>✓ Eligibility explained</li>
            <li>◷ Deadlines in IST</li>
            <li>✓ Consent before applying</li>
            <li>✦ No fake percentages</li>
          </ul>
        </section>

        {/* problem (desktop frame section) */}
        <section className="mb-14 hidden lg:mb-20 lg:block">
          <div className="flex flex-col items-start">
            <Eyebrow>The problem</Eyebrow>
            <h2 className="mt-4 text-[38px]" style={heading}>Placement season shouldn&apos;t feel like guesswork.</h2>
          </div>
          <div className="mt-8 grid gap-5 lg:grid-cols-2">
            <div className="rounded-[32px] p-7" style={{ background: C.pinkBg, border: `1px solid ${C.pinkChip}` }}>
              <h3 className="flex items-center gap-2.5 text-[21px]" style={heading}>
                <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-full text-[15px] text-white" style={{ background: C.red }}>✕</span>
                Without clarity
              </h3>
              <ul className="mt-4 space-y-2.5 text-[15.5px]" style={{ color: C.muted }}>
                <li>• Notices scattered across chats and boards</li>
                <li>• Deadlines discovered after they close</li>
                <li>• “Not eligible” with no reason given</li>
              </ul>
            </div>
            <div className="rounded-[32px] p-7" style={{ background: C.greenBg, border: `1px solid #BDEBD2` }}>
              <h3 className="flex items-center gap-2.5 text-[21px]" style={heading}>
                <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-full text-[15px] text-white" style={{ background: C.green }}>✓</span>
                With PlacePath
              </h3>
              <ul className="mt-4 space-y-2.5 text-[15.5px]" style={{ color: C.muted }}>
                <li>✓ One timeline for every drive and round</li>
                <li>✓ Countdowns you can plan around</li>
                <li>✓ Every rule explained, with a fix route</li>
              </ul>
            </div>
          </div>
        </section>

        {/* how it works */}
        <section id="how" className="mb-14 lg:mb-20">
          <div className="flex flex-col items-start">
            <span className="hidden lg:block"><Eyebrow>How it works</Eyebrow></span>
            <h2 className="mt-1 text-[28px] lg:mt-4 lg:text-[38px]" style={heading}>
              <span className="lg:hidden">How it works</span>
              <span className="hidden lg:inline">Three steps. No running around.</span>
            </h2>
            <p className="mt-2 text-[15.5px] lg:hidden" style={{ color: C.muted }}>
              Three steps from sign-up to a consented application.
            </p>
          </div>
          <div className="mt-7 grid gap-5 lg:grid-cols-3">
            {[
              ["1", "Create your profile", "Create your account", "Add your course, CGPA, skills and resume once. PlacePath keeps it ready for every drive.", "Use your college code, then verify your email with a 6-digit code."],
              ["2", "See eligible drives", "Complete your profile", "Every company drive is checked against your record, with each criterion shown clearly.", "CGPA, skills and resume — readiness is shown honestly, step by step."],
              ["3", "Apply & prepare", "Apply with consent", "Apply with consent, track rounds, and prepare with a study plan built around your deadlines.", "You see exactly what a company receives before anything is shared."],
            ].map(([n, deskTitle, mobTitle, deskBody, mobBody]) => (
              <div key={n} className="rounded-[32px] bg-white p-6 lg:p-7" style={{ boxShadow: shadow, border: `1px solid ${C.border}` }}>
                <span aria-hidden className="flex h-11 w-11 items-center justify-center rounded-full text-[18px] text-white" style={{ ...heading, background: C.violet, boxShadow: shadow }}>
                  {n}
                </span>
                <h3 className="mt-4 text-[21px]" style={heading}>
                  <span className="lg:hidden">{mobTitle}</span>
                  <span className="hidden lg:inline">{deskTitle}</span>
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed" style={{ color: C.muted }}>
                  <span className="lg:hidden">{mobBody}</span>
                  <span className="hidden lg:inline">{deskBody}</span>
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* features */}
        <section id="features" className="mb-14 lg:mb-20">
          <div className="flex flex-col items-start">
            <span className="hidden lg:block"><Eyebrow>Features</Eyebrow></span>
            <h2 className="mt-1 text-[28px] lg:mt-4 lg:text-[38px]" style={heading}>
              <span className="lg:hidden">Everything in one place</span>
              <span className="hidden lg:inline">Everything placement season asks of you.</span>
            </h2>
          </div>

          {/* desktop feature cards */}
          <div className="mt-8 hidden gap-5 md:grid-cols-2 lg:grid lg:grid-cols-3">
            {[
              ["◉", C.lavender, C.violetDeep, "Eligibility transparency", "See exactly which criteria you meet — and which one is holding you back.", "✓ Every criterion, explained"],
              ["◷", C.butterBg, C.butterText, "Deadlines that count down", "Closing times in IST with a live countdown, so nothing slips past quietly.", "Sat 26 Dec · 11:59 PM IST"],
              ["☰", C.skyBg, C.skyText, "Applications tracker", "Applied, in rounds, offered — one honest status for every drive.", "2 applied · 1 in rounds · 0 offers"],
              ["✎", C.greenBg, C.greenText, "Prepare & study plan", "Topics sequenced around your next round, not a generic syllabus dump.", "Next: DSA revision · 45 min"],
              ["▤", C.peachBg, C.peachText, "Resume + ATS check", "A score with the missing keywords listed, so you know what to fix.", "Demo ATS 82/100"],
              ["◐", C.pinkChip, "#8A2A4A", "Mock interviews", "Practice aloud and get feedback on structure, clarity and examples.", "Feedback after every answer"],
            ].map(([icon, bg, color, title, body, foot]) => (
              <div key={title} className="flex flex-col rounded-[32px] bg-white p-6" style={{ boxShadow: shadow, border: `1px solid ${C.border}` }}>
                <span aria-hidden className="flex h-11 w-11 items-center justify-center rounded-[15px] text-[19px]" style={{ background: bg, color }}>
                  {icon}
                </span>
                <h3 className="mt-4 text-[20px]" style={heading}>{title}</h3>
                <p className="mt-1.5 flex-1 text-[15px] leading-relaxed" style={{ color: C.muted }}>{body}</p>
                <span className="mt-4 self-start rounded-full px-3.5 py-1.5 text-[13px] font-bold" style={{ background: bg, color }}>
                  {foot}
                </span>
              </div>
            ))}
          </div>

          {/* mobile feature rows */}
          <div className="mt-6 overflow-hidden rounded-[28px] bg-white lg:hidden" style={{ boxShadow: shadow, border: `1px solid ${C.border}` }}>
            {[
              ["★", C.lavender, C.violetDeep, "Company drives", "Eligible drives first, deadlines up front"],
              ["✓", C.greenBg, C.greenText, "Eligibility check", "See why you match — or what to fix"],
              ["↗", C.skyBg, C.skyText, "Applications tracker", "Applied, in rounds and offers in one view"],
              ["Aa", C.peachBg, C.peachText, "Resume + ATS check", "Honest feedback before you apply"],
              ["?", C.pinkChip, "#8A2A4A", "Mock interviews", "Practise rounds with a patient coach"],
              ["≡", C.butterBg, C.butterText, "Study plan", "A daily plan built around your drives"],
            ].map(([icon, bg, color, title, body], i) => (
              <div key={title} className="flex items-center gap-4 px-5 py-4" style={i > 0 ? { borderTop: `1px solid ${C.lavender}` } : undefined}>
                <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px] text-[16px] font-bold" style={{ background: bg, color }}>
                  {icon}
                </span>
                <span>
                  <span className="block text-[16.5px]" style={heading}>{title}</span>
                  <span className="block text-[13.5px]" style={{ color: C.muted }}>{body}</span>
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* roles */}
        <section id="roles" className="mb-14 lg:mb-20">
          <div className="flex flex-col items-start">
            <span className="hidden lg:block"><Eyebrow>For everyone in the drive</Eyebrow></span>
            <h2 className="mt-1 text-[28px] lg:mt-4 lg:text-[38px]" style={heading}>
              <span className="lg:hidden">Made for everyone in the process</span>
              <span className="hidden lg:inline">One place, three points of view.</span>
            </h2>
          </div>
          <div className="mt-7 grid gap-5 lg:grid-cols-3">
            {[
              ["◉", C.greenBg, C.greenText, "Students", "Know where you stand and what to do next, without chasing notices.", "Know where you stand, apply only where you are eligible, and prepare with a clear next step.", ["Eligibility in plain words", "One next step, every day", "Round updates in one place"], "Your journey · your consent"],
              ["▦", C.butterBg, C.butterText, "Placement cell", "Publish drives, verify records and see progress without spreadsheet chaos.", "Publish drives, set clear criteria and track rounds without chasing spreadsheets.", ["Drive setup in minutes", "Corrections with an audit trail", "Consent before applying"], "Drives · rounds · offers"],
              ["⬢", C.skyBg, C.skyText, "Companies", "Share criteria once and meet students who genuinely match them.", "Receive applications students chose to share, with eligibility already checked.", ["Clear criteria, fewer mismatches", "Consent before applying", "Corrections with an audit trail"], "Consented applications only"],
            ].map(([icon, bg, color, title, deskBody, mobBody, points, mobFoot]) => (
              <div key={title as string} className="rounded-[32px] bg-white p-6 lg:p-7" style={{ boxShadow: shadow, border: `1px solid ${C.border}` }}>
                <span aria-hidden className="flex h-11 w-11 items-center justify-center rounded-[15px] text-[19px]" style={{ background: bg as string, color: color as string }}>
                  {icon}
                </span>
                <h3 className="mt-4 text-[21px]" style={heading}>{title}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed" style={{ color: C.muted }}>
                  <span className="lg:hidden">{mobBody}</span>
                  <span className="hidden lg:inline">{deskBody}</span>
                </p>
                <ul className="mt-4 hidden space-y-2 text-[14.5px] font-semibold lg:block" style={{ color: C.muted }}>
                  {(points as string[]).map((p) => (
                    <li key={p}>✓ {p}</li>
                  ))}
                </ul>
                <span className="mt-4 inline-flex rounded-full px-3.5 py-1.5 text-[13px] font-bold lg:hidden" style={{ background: bg as string, color: color as string }}>
                  {mobFoot}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* eligibility spotlight */}
        <section className="mb-14 lg:mb-20">
          {/* desktop dark panel */}
          <div className="hidden gap-10 rounded-[38px] p-10 lg:grid lg:grid-cols-2 lg:items-center" style={{ background: C.ink, boxShadow: shadow }}>
            <div className="flex flex-col items-start">
              <span className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-bold" style={{ background: "rgba(255,255,255,.14)", color: "#FFFFFF" }}>
                ✦ Eligibility spotlight
              </span>
              <h2 className="mt-5 text-[40px] leading-[1.12] text-white" style={heading}>
                Not eligible?
                <br />
                You&apos;ll know exactly why.
              </h2>
              <p className="mt-4 max-w-md text-[16px] leading-relaxed text-white/75">
                No dead ends. PlacePath names the criterion, shows your record, and gives you a correction route.
              </p>
            </div>
            <div className="rounded-[28px] bg-white p-6">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-[18px]" style={heading}>Example drive criteria</h3>
                <span className="rounded-full px-3 py-1 text-[12.5px] font-bold" style={{ background: C.pinkChip, color: "#8A2A4A" }}>
                  Not eligible
                </span>
              </div>
              <ul className="mt-4 space-y-3 text-[15px] font-semibold">
                <li className="flex gap-2.5"><span style={{ color: C.green }}>✓</span> CGPA 7.8 — meets 7.0 minimum</li>
                <li className="flex gap-2.5"><span style={{ color: C.green }}>✓</span> Course and year match</li>
                <li className="flex gap-2.5"><span style={{ color: C.red }}>✕</span> 1 active backlog on record</li>
              </ul>
              <p className="mt-4 text-[14px]" style={{ color: C.muted }}>No Apply button here — fix the record first.</p>
              <Link href="/signup" className="mt-4 flex min-h-[50px] items-center justify-center rounded-full text-[15.5px] text-white" style={{ ...heading, background: C.violet, boxShadow: shadow }}>
                Request a correction
              </Link>
            </div>
          </div>

          {/* mobile eligibility card */}
          <div className="rounded-[28px] bg-white p-6 lg:hidden" style={{ boxShadow: shadow, border: `1px solid ${C.border}` }}>
            <h2 className="text-[24px]" style={heading}>Eligibility, explained</h2>
            <p className="mt-1.5 text-[14.5px]" style={{ color: C.muted }}>
              No silent rejections. Every drive shows its criteria in plain words.
            </p>
            <ul className="mt-5 space-y-4">
              <li className="flex gap-3">
                <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[14px] text-white" style={{ background: C.green }}>✓</span>
                <span>
                  <span className="block text-[16px] font-bold">CGPA and branch</span>
                  <span className="block text-[13.5px]" style={{ color: C.muted }}>Checked against the drive criteria</span>
                </span>
              </li>
              <li className="flex gap-3">
                <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[14px] text-white" style={{ background: C.green }}>✓</span>
                <span>
                  <span className="block text-[16px] font-bold">Skills match</span>
                  <span className="block text-[13.5px]" style={{ color: C.muted }}>Shown as 4 of 6 listed skills — never a fake percentage</span>
                </span>
              </li>
              <li className="flex gap-3">
                <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[14px] font-bold text-white" style={{ background: C.red }}>!</span>
                <span>
                  <span className="block text-[16px] font-bold">Not eligible yet?</span>
                  <span className="block text-[13.5px]" style={{ color: C.muted }}>
                    You see the reason and how to correct your profile — no Apply button until it is fixed
                  </span>
                </span>
              </li>
            </ul>
          </div>
        </section>

        {/* AI coach */}
        <section className="mb-14 lg:mb-20">
          <div className="grid items-center gap-8 lg:grid-cols-2">
            <div className="flex flex-col items-start">
              <span aria-hidden className="hidden h-11 w-11 items-center justify-center rounded-[15px] text-[19px] lg:flex" style={{ background: C.lavender, color: C.violetDeep }}>
                ✦
              </span>
              <h2 className="mt-1 text-[28px] lg:mt-4 lg:text-[36px]" style={heading}>
                <span className="lg:hidden">Your AI coach</span>
                <span className="hidden lg:inline">An AI coach that shows its work</span>
              </h2>
              <p className="mt-3 max-w-lg text-[15.5px] leading-relaxed lg:hidden" style={{ color: C.muted }}>
                A patient coach, not a judge. Suggestions you can review, edit or ignore — nothing is sent anywhere without you.
              </p>
              <ul className="mt-5 hidden space-y-2.5 text-[15.5px] font-semibold lg:block" style={{ color: C.muted }}>
                <li>✓ Shows the reason behind every suggestion</li>
                <li>✓ Never invents experience for your resume</li>
                <li>✓ You approve every edit before it is saved</li>
              </ul>
              <div className="mt-5 flex flex-wrap gap-2.5 lg:hidden">
                {["Resume feedback", "ATS check", "Mock interview"].map((chip) => (
                  <span key={chip} className="rounded-full px-4 py-2 text-[13.5px] font-bold" style={{ background: C.lavender, color: C.violetDeep }}>
                    {chip}
                  </span>
                ))}
              </div>
            </div>
            <div className="hidden rounded-[32px] p-7 lg:block" style={{ background: C.butterBg, border: "1px solid #EDE3C8", boxShadow: shadow }}>
              <p className="text-[12px] font-bold tracking-[0.14em]" style={{ color: C.butterText }}>DEMO EXAMPLE</p>
              <p className="mt-2 text-[52px] leading-none" style={{ ...heading, color: C.ink }}>82/100</p>
              <p className="mt-3 text-[15.5px] leading-relaxed" style={{ color: C.muted }}>
                ATS score — with the missing keywords listed, not just a number to guess at.
              </p>
              <p className="mt-4 text-[14.5px] font-bold" style={{ color: C.butterText }}>Missing: testing · REST APIs</p>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="mb-14 grid gap-8 lg:mb-20 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <h2 className="text-[28px] leading-[1.15] lg:text-[38px]" style={heading}>
              <span className="lg:hidden">Questions, answered</span>
              <span className="hidden lg:inline">
                Questions,
                <br />
                answered plainly.
              </span>
            </h2>
            <p className="mt-3 hidden max-w-sm text-[15.5px] leading-relaxed lg:block" style={{ color: C.muted }}>
              Still unsure? Your placement cell can see the same criteria you see.
            </p>
          </div>
          <div className="overflow-hidden rounded-[28px] bg-white" style={{ boxShadow: shadow, border: `1px solid ${C.border}` }}>
            {faqs.map(([q, a], i) => (
              <div key={q} style={i > 0 ? { borderTop: `1px solid ${C.lavender}` } : undefined}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === i ? -1 : i)}
                  aria-expanded={openFaq === i}
                  className="flex min-h-[56px] w-full items-center justify-between gap-4 px-6 py-4 text-left"
                >
                  <span className="text-[16px] font-bold">{q}</span>
                  <span aria-hidden className="text-[20px] font-bold" style={{ color: C.violetDeep }}>
                    {openFaq === i ? "−" : "+"}
                  </span>
                </button>
                {openFaq === i && (
                  <p className="px-6 pb-5 text-[15px] leading-relaxed" style={{ color: C.muted }}>{a}</p>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* final CTA */}
        <section className="mb-12 lg:mb-16">
          <div className="rounded-[36px] p-8 lg:flex lg:items-center lg:justify-between lg:gap-10 lg:p-12" style={{ background: C.violet, boxShadow: shadow }}>
            <div>
              <h2 className="text-[28px] leading-[1.15] text-white lg:text-[36px]" style={heading}>
                <span className="lg:hidden">
                  Ready to know your
                  <br />
                  next move?
                </span>
                <span className="hidden lg:inline">Your next move is clearer than you think.</span>
              </h2>
              <p className="mt-3 hidden max-w-lg text-[16px] leading-relaxed text-white/85 lg:block">
                Create your profile and see which drives you are eligible for.
              </p>
            </div>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row lg:mt-0 lg:shrink-0">
              <PrimaryBtn href={startHref} white>Get started →</PrimaryBtn>
              <Link
                href="/login"
                className="inline-flex min-h-[52px] items-center justify-center rounded-full px-7 text-[16px] text-white lg:hidden"
                style={{ ...heading, border: "2px solid rgba(255,255,255,.55)" }}
              >
                Log in
              </Link>
            </div>
          </div>
          <p className="mt-4 text-center text-[13px] lg:text-left" style={{ color: C.muted }}>
            <span className="lg:hidden">Fictional demo data on this preview. Companies, packages and dates shown are examples, not live offers.</span>
            <span className="hidden lg:inline">Demo data shown is fictional.</span>
          </p>
        </section>

        {/* footer */}
        <footer className="pb-10">
          <div className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-center sm:justify-between" style={{ borderTop: `2px solid ${C.lavender}` }}>
            <p className="flex items-center gap-2 text-[15px]" style={{ color: C.muted }}>
              <span aria-hidden style={{ color: C.violetDeep }}>◎</span>
              <span style={{ ...heading, color: C.ink }}>PlacePath</span>
              <span className="hidden lg:inline">· Campus Placements</span>
            </p>
            <nav className="flex flex-wrap gap-x-2 text-[14.5px] font-semibold" style={{ color: C.muted }}>
              <a href="#how" className="inline-flex min-h-[44px] items-center px-2">How it works</a>
              <a href="#features" className="inline-flex min-h-[44px] items-center px-2">Features</a>
              <a href="#roles" className="hidden min-h-[44px] items-center px-2 lg:inline-flex">For colleges</a>
              <a href="#faq" className="inline-flex min-h-[44px] items-center px-2">FAQ</a>
              <Link href="/login" className="inline-flex min-h-[44px] items-center px-2">Log in</Link>
              <Link href="/terms" className="inline-flex min-h-[44px] items-center px-2">Terms</Link>
            </nav>
          </div>
        </footer>
      </div>
    </div>
  );
}
