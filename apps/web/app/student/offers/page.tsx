// offers: the moment the whole season points to — treated like one, in clay
// empty state from Figma frame 70:273; pending/accepted in the same language
// (student-team frames 20:186 / 15:677). See figma-build/code-from-design.
"use client";

import { CSSProperties, ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { get, post, apiError } from "@/lib/api";
import { ApplicationSummary, DriveSummary, Offer } from "@/lib/types";
import { ErrorState, Loading, StatusBadge } from "@/components/astryx-ui";
import { Celebration, CompanyTile } from "@/components/vibe";
import { useToast } from "@/components/toast";
import { ClayDialog } from "@/components/clay-dialog";

// clay palette
const C = {
  ink: "#2B2145",
  muted: "#655691",
  violet: "#6A45E8",
  violetDeep: "#5F3FE0",
  lavender: "#EAE4FF",
  lavenderPale: "#F1EDFF",
  mint: "#9BE8C8",
  mintTint: "#E4FAF0",
  mintText: "#14532D",
  butter: "#FFE29A",
  butterTint: "#FFF6DE",
  butterText: "#6B4E00",
  peach: "#FFB59E",
  peachTint: "#FFE9E1",
  peachText: "#7A2E14",
  skyTint: "#EAF5FF",
  skyText: "#1D4E79",
  white: "#FFFFFF",
};

const fredoka = "var(--font-fredoka), sans-serif";
const mono = "var(--font-mono), monospace";
const SPRING = "cubic-bezier(0.34,1.56,0.64,1)";

// the clay recipe: inner highlight top-left, inner shade bottom-right, soft outer drop
function clay(bg: string, radius = 36, deep = false): CSSProperties {
  return {
    background: bg,
    borderRadius: radius,
    boxShadow: deep
      ? "inset 6px 6px 12px rgba(255,255,255,0.35), inset -6px -6px 12px rgba(0,0,0,0.18), 12px 16px 24px rgba(90,70,180,0.28)"
      : "inset 6px 6px 12px rgba(255,255,255,0.7), inset -6px -6px 12px rgba(43,33,69,0.08), 12px 16px 24px rgba(90,70,180,0.18)",
  };
}

// smaller clay recipe for chips and small pills
function claySmall(bg: string): CSSProperties {
  return {
    background: bg,
    borderRadius: 999,
    boxShadow:
      "inset 3px 3px 6px rgba(255,255,255,0.7), inset -3px -3px 6px rgba(43,33,69,0.08), 4px 6px 10px rgba(90,70,180,0.16)",
  };
}

// little puffy chip
function PuffyChip({ bg, color, children }: { bg: string; color: string; children: ReactNode }) {
  return (
    <span
      style={{
        ...claySmall(bg),
        display: "inline-flex",
        alignItems: "center",
        minHeight: 34,
        padding: "7px 16px",
        fontSize: 13,
        fontWeight: 700,
        color,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}

// puffy pill button: squashes when pressed, like real clay
function PuffyButton({
  children,
  onClick,
  href,
  tone = "violet",
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  href?: string;
  tone?: "violet" | "soft";
  disabled?: boolean;
}) {
  const style: CSSProperties = {
    ...(tone === "violet" ? clay(C.violet, 999, true) : clay(C.white, 999)),
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 48,
    padding: "12px 26px",
    fontFamily: fredoka,
    fontWeight: 600,
    fontSize: 16,
    color: tone === "violet" ? "#FFFFFF" : C.ink,
    cursor: disabled ? "wait" : "pointer",
    border: "none",
    textDecoration: "none",
    whiteSpace: "nowrap",
    opacity: disabled ? 0.65 : 1,
  };
  if (href) {
    return (
      <Link href={href} className="clay-btn" style={style}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" className="clay-btn" style={style} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

// one journey blob: green check when done, violet number when current
function JourneyBlob({ state, index }: { state: "done" | "current" | "todo"; index: number }) {
  return (
    <span
      aria-hidden
      className="relative flex items-center justify-center"
      style={{
        width: 56,
        height: 56,
        borderRadius: 999,
        fontFamily: fredoka,
        fontWeight: 600,
        fontSize: 20,
        color: state === "todo" ? C.muted : "#FFFFFF",
        background:
          state === "done"
            ? "radial-gradient(circle at 32% 28%, #7BE3A8, #2FA97C 70%)"
            : state === "current"
              ? "radial-gradient(circle at 32% 28%, #9B7BFF, #6A45E8 70%)"
              : C.lavenderPale,
        boxShadow:
          "inset 4px 4px 8px rgba(255,255,255,0.55), inset -4px -4px 8px rgba(43,33,69,0.14), 6px 8px 14px rgba(90,70,180,0.2)",
      }}
    >
      {state === "done" ? "✓" : index + 1}
    </span>
  );
}

// journey card: blobs on a lavender track, labels below
function JourneyCard({
  title,
  right,
  stages,
}: {
  title: string;
  right: string;
  stages: { label: string; detail: string; state: "done" | "current" | "todo" }[];
}) {
  return (
    <section className="clay-pop clay-pop-2" style={{ ...clay(C.white, 36), padding: "24px 36px 28px", marginTop: 24 }}>
      <div className="flex flex-wrap items-baseline justify-between" style={{ gap: 12 }}>
        <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 20 }}>{title}</h2>
        <p style={{ fontSize: 13, color: C.muted }}>{right}</p>
      </div>
      <div className="relative flex" style={{ marginTop: 26 }}>
        {/* track behind the blobs */}
        <span
          aria-hidden
          className="absolute"
          style={{
            left: "12.5%",
            right: "12.5%",
            top: 27,
            height: 8,
            borderRadius: 999,
            background: C.lavenderPale,
            boxShadow: "inset 2px 2px 4px rgba(43,33,69,0.1)",
          }}
        />
        {stages.map((s, i) => (
          <div key={s.label} className="relative flex flex-1 flex-col items-center text-center">
            <JourneyBlob state={s.state} index={i} />
            <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 15, marginTop: 12 }}>{s.label}</p>
            <p style={{ fontSize: 12.5, color: C.muted, marginTop: 2 }}>{s.detail}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

// one details tile in the offer grid
function DetailTile({ label, value, violet }: { label: string; value: string; violet?: boolean }) {
  return (
    <div style={{ ...clay(C.lavenderPale, 20), padding: "14px 18px" }}>
      <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", color: C.muted }}>{label}</p>
      <p
        style={{
          fontFamily: fredoka,
          fontWeight: 600,
          fontSize: 16,
          marginTop: 4,
          color: violet ? C.violetDeep : C.ink,
          lineHeight: 1.3,
        }}
      >
        {value}
      </p>
    </div>
  );
}

// "Wed 23 Dec 2026, 10:00 AM IST" -> "2 days left" style chip text
function daysLeftChip(istText: string | null) {
  if (!istText) return "Date soon";
  const parsed = new Date(istText.replace(" IST", "").replace(/^\w{3} /, ""));
  if (isNaN(parsed.getTime())) return "Coming up";
  const days = Math.ceil((parsed.getTime() - Date.now()) / 86400000);
  if (days <= 0) return "Today";
  if (days === 1) return "Tomorrow";
  return `${days} days left`;
}


// one calm disclosure row for mobile; summary is the full tap target
function MobileAccordion({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="mobile-accordion" style={{ ...clay(C.white, 24), overflow: "hidden" }}>
      <summary style={{ minHeight: 56, padding: "17px 20px", fontSize: 15, fontWeight: 600, cursor: "pointer", listStyle: "none" }}>
        <span className="flex items-center justify-between gap-4">
          <span>{title}</span>
          <span aria-hidden className="mobile-chevron" style={{ color: C.muted, fontSize: 20, lineHeight: 1 }}>⌄</span>
        </span>
      </summary>
      <div style={{ padding: "2px 20px 20px" }}>{children}</div>
    </details>
  );
}

// journey blobs sized for one phone column, labels stay readable
function MobileJourney({
  stages,
}: {
  stages: { label: string; detail: string; state: "done" | "current" | "todo" }[];
}) {
  return (
    <div className="relative flex" style={{ paddingTop: 4 }}>
      <span
        aria-hidden
        className="absolute"
        style={{ left: "12.5%", right: "12.5%", top: 25, height: 8, borderRadius: 999, background: C.lavenderPale, boxShadow: "inset 2px 2px 4px rgba(43,33,69,0.1)" }}
      />
      {stages.map((stage, i) => (
        <div key={stage.label} className="relative flex flex-1 flex-col items-center text-center" style={{ minWidth: 0, padding: "0 2px" }}>
          <span
            aria-hidden
            className="flex items-center justify-center"
            style={{
              width: 44,
              height: 44,
              borderRadius: 999,
              fontFamily: fredoka,
              fontWeight: 600,
              fontSize: 17,
              color: stage.state === "todo" ? C.muted : C.white,
              background:
                stage.state === "done"
                  ? "radial-gradient(circle at 32% 28%, #7BE3A8, #2FA97C 70%)"
                  : stage.state === "current"
                    ? "radial-gradient(circle at 32% 28%, #9B7BFF, #6A45E8 70%)"
                    : C.lavenderPale,
              boxShadow: "inset 4px 4px 8px rgba(255,255,255,0.55), inset -4px -4px 8px rgba(43,33,69,0.14), 6px 8px 14px rgba(90,70,180,0.2)",
            }}
          >
            {stage.state === "done" ? "✓" : i + 1}
          </span>
          <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 12.5, lineHeight: 1.25, marginTop: 9 }}>{stage.label}</p>
          <p style={{ fontSize: 11.5, color: C.muted, lineHeight: 1.35, marginTop: 2 }}>{stage.detail}</p>
        </div>
      ))}
    </div>
  );
}

interface HomeInfo {
  ready_to_apply: boolean;
  missing_fields: string[];
  has_active_resume: boolean;
}

export default function OffersPage() {
  const toast = useToast();
  const [offers, setOffers] = useState<Offer[] | null>(null);
  const [applications, setApplications] = useState<ApplicationSummary[]>([]);
  const [drives, setDrives] = useState<DriveSummary[]>([]);
  const [home, setHome] = useState<HomeInfo | null>(null);
  const [mySkillIds, setMySkillIds] = useState<string[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState("");
  const [justAccepted, setJustAccepted] = useState("");
  const [ask, setAsk] = useState<{ offer: Offer; action: "accept" | "decline" } | null>(null);

  function load() {
    setLoadError(null);
    get<Offer[]>("/student/offers")
      .then(setOffers)
      .catch((err) => setLoadError(apiError(err)));

    // counts + next steps read the same records as Home and Applications
    get<ApplicationSummary[]>("/student/applications").then(setApplications).catch(() => {});
    get<DriveSummary[]>("/student/drives").then(setDrives).catch(() => {});
    get<HomeInfo>("/student/home").then(setHome).catch(() => {});
    get<{ skills: { id: string }[] }>("/student/profile")
      .then((p) => setMySkillIds(p.skills.map((s) => s.id)))
      .catch(() => {});
  }

  useEffect(load, []);

  function act(offer: Offer, action: "accept" | "decline") {
    setAsk({ offer, action });
  }

  async function doAct(offer: Offer, action: "accept" | "decline") {
    setAsk(null);

    setBusy(offer.id);
    try {
      await post(`/student/offers/${offer.id}/${action}`);
      // flip the card right now, reload only confirms behind it —
      // no "Waiting on you" lag after accepting
      setOffers((prev) =>
        prev
          ? prev.map((o) =>
              o.id === offer.id
                ? { ...o, status: action === "accept" ? "ACCEPTED" : "DECLINED" }
                : o,
            )
          : prev,
      );
      if (action === "accept") {
        setJustAccepted(offer.id);
      } else {
        toast("Offer declined");
      }
      load();
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy("");
    }
  }

  if (loadError) {
    return (
      <ErrorState
        detail={loadError}
        title="We couldn't load your offers"
        message="This is on us, not you — your offers are safe. Check your connection and try again."
        onRetry={load}
      />
    );
  }

  if (!offers) return <Loading />;

  const accepted = offers.find((o) => o.status === "ACCEPTED");
  const pending = offers.filter((o) => o.status === "ISSUED");
  const closedOffers = offers.filter((o) => o.status !== "ACCEPTED" && o.status !== "ISSUED");

  // counts in words, same records everywhere
  const liveApps = applications.filter((a) => a.status !== "WITHDRAWN");
  const appliedCount = liveApps.length;
  const inRoundsCount = liveApps.filter((a) => a.status === "IN_ROUNDS" || a.status === "SHORTLISTED").length;
  const offersCount = pending.length + (accepted ? 1 : 0);
  const countsText = `${appliedCount} applied · ${inRoundsCount} in rounds · ${offersCount} offer${offersCount === 1 ? "" : "s"}`;

  const profileReady = home ? home.ready_to_apply : false;

  // placement journey stages from real counts
  const journeyStages: { label: string; detail: string; state: "done" | "current" | "todo" }[] = [
    {
      label: "Profile ready",
      detail: profileReady ? "Complete" : "A few fields left",
      state: profileReady ? "done" : "current",
    },
    {
      label: "Applied",
      detail: appliedCount > 0 ? `${appliedCount} applications` : "Not yet",
      state: appliedCount > 0 ? "done" : profileReady ? "current" : "todo",
    },
    {
      label: "In rounds",
      detail: inRoundsCount > 0 ? `${inRoundsCount} live now` : "Not yet",
      state: inRoundsCount > 0 ? "current" : offersCount > 0 ? "done" : "todo",
    },
    {
      label: "Offer",
      detail: accepted ? "Accepted" : pending.length > 0 ? `${pending.length} waiting` : "Not yet",
      state: accepted ? "done" : pending.length > 0 ? "current" : "todo",
    },
  ];

  // next-step rows from real records: open drive, next round, skill gap
  const appliedDriveIds = new Set(liveApps.map((a) => a.drive.id));
  const openDrive = drives.find(
    (d) => d.can_apply && !appliedDriveIds.has(d.id),
  );
  const roundApp = liveApps.find((a) => a.next_round);
  const missingSkills = openDrive
    ? openDrive.skills.filter((s) => !mySkillIds.includes(s.id))
    : [];

  const nextSteps: {
    key: string;
    tile: string;
    title: string;
    sub: string;
    chip: string;
    chipBg: string;
    chipColor: string;
    href: string;
  }[] = [];

  if (!profileReady) {
    nextSteps.push({
      key: "profile",
      tile: "You",
      title: "Finish your profile first",
      sub: "Companies check the same fields on every drive. Fill them once, apply everywhere.",
      chip: "Today",
      chipBg: C.mint,
      chipColor: C.mintText,
      href: "/student/profile",
    });
  }
  if (openDrive) {
    nextSteps.push({
      key: "apply",
      tile: openDrive.company.name,
      title: `Apply to ${openDrive.company.name} — ${openDrive.role_title}`,
      sub: `Eligible · ${openDrive.match.text} · by ${openDrive.deadline_ist}`,
      chip: openDrive.time_left,
      chipBg: C.butter,
      chipColor: C.butterText,
      href: `/student/drives/${openDrive.id}`,
    });
  }
  if (roundApp?.next_round) {
    nextSteps.push({
      key: "round",
      tile: roundApp.drive.company,
      title: `${roundApp.next_round.name} — ${roundApp.drive.company}`,
      sub: `${roundApp.next_round.scheduled_at_ist ?? "Date to be announced"} · ${roundApp.next_round.attendance_confirmed ? "attendance confirmed" : "confirm attendance"}`,
      chip: daysLeftChip(roundApp.next_round.scheduled_at_ist),
      chipBg: C.butter,
      chipColor: C.butterText,
      href: `/student/applications/${roundApp.id}`,
    });
  }
  if (missingSkills.length > 0) {
    nextSteps.push({
      key: "skills",
      tile: "✦",
      title: `Close your ${missingSkills.length === 1 ? "skill gap" : "skill gaps"}`,
      sub: `${missingSkills.map((s) => s.name).join(" and ")} basics — about 30 minutes each`,
      chip: "Today",
      chipBg: C.mint,
      chipColor: C.mintText,
      href: "/student/prepare",
    });
  }

  // mobile puts the round confirmation first, exactly like the Figma frame
  const mobileSteps = [...nextSteps].sort((a, b) => {
    const rank = (key: string) => (key === "round" ? 0 : key === "apply" ? 1 : key === "profile" ? 2 : 3);
    return rank(a.key) - rank(b.key);
  });

  return (
    <div style={{ color: C.ink }}>
      <style>{`
        .clay-pop { animation: clayPop .6s ${SPRING} both; }
        .clay-pop-1 { animation-delay: .06s; }
        .clay-pop-2 { animation-delay: .12s; }
        .clay-pop-3 { animation-delay: .18s; }
        @keyframes clayPop {
          from { opacity: 0; transform: scale(.98) translateY(8px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        .clay-btn { transition: transform .18s ${SPRING}, box-shadow .18s ease; }
        .clay-btn:hover { transform: translateY(-2px) scale(1.02); }
        .clay-btn:active {
          transform: scale(.96);
          box-shadow: inset 8px 8px 14px rgba(255,255,255,.35), inset -8px -8px 14px rgba(0,0,0,.2), 4px 6px 10px rgba(90,70,180,.2) !important;
        }
        .clay-bob { animation: clayBob 3.2s ease-in-out infinite; }
        @keyframes clayBob {
          0%, 100% { transform: translateY(0) rotate(-3deg); }
          50% { transform: translateY(-6px) rotate(3deg); }
        }
        .mobile-accordion summary::-webkit-details-marker { display: none; }
        .mobile-accordion .mobile-chevron { transition: transform .18s ease; }
        .mobile-accordion[open] .mobile-chevron { transform: rotate(180deg); }
        @media (prefers-reduced-motion: reduce) {
          .clay-pop, .clay-bob { animation: none !important; }
          .clay-btn { transition: none !important; }
        }
      `}</style>


      {/* mobile: decision/next step first, detail in More (Figma 70:414) */}
      <div className="lg:hidden">
        <div className="clay-pop">
          <h1 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 24, lineHeight: "30px" }}>Offers</h1>
          <p style={{ fontSize: 15, lineHeight: "22px", color: C.muted, marginTop: 2 }}>
            {accepted
              ? `You're placed at ${accepted.drive.company}.`
              : pending.length > 0
                ? "One offer is waiting for your answer."
                : "No offers yet — and that's normal."}
          </p>
          <div style={{ ...clay(C.lavenderPale, 26), display: "flex", alignItems: "center", justifyContent: "center", minHeight: 52, padding: "12px 16px", marginTop: 19, textAlign: "center", fontSize: 14.5, fontWeight: 600 }}>
            {countsText}
          </div>
        </div>

        {accepted && (
          <>
            <section className="clay-pop clay-pop-1 relative overflow-hidden" style={{ ...clay(C.mintTint, 30), padding: 20, marginTop: 28 }}>
              {justAccepted === accepted.id && <Celebration />}
              <div className="relative">
                <div className="flex items-start" style={{ gap: 14 }}>
                  <CompanyTile name={accepted.drive.company} size={52} />
                  <div className="min-w-0 flex-1">
                    <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 20, lineHeight: 1.25 }}>{accepted.drive.company}</h2>
                    <p style={{ fontSize: 13.5, color: C.muted, marginTop: 3 }}>{accepted.drive.role_title} · {accepted.drive.title}</p>
                  </div>
                  <PuffyChip bg={C.mint} color={C.mintText}>ACCEPTED</PuffyChip>
                </div>
                <p style={{ fontSize: 34, lineHeight: 1, marginTop: 22 }} aria-hidden>🎉</p>
                <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 24, marginTop: 10 }}>Placed at {accepted.drive.company}</p>
                <p style={{ fontSize: 14, color: C.muted, lineHeight: 1.55, marginTop: 6 }}>You did the work — applications, rounds, nerves and all. This is yours.</p>
                <p style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.06em", color: C.muted, marginTop: 20 }}>PACKAGE</p>
                <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 34, lineHeight: 1.15, color: C.violetDeep }}>₹{accepted.package_lpa} LPA</p>
                <div className="grid grid-cols-2" style={{ gap: 12, marginTop: 16 }}>
                  <DetailTile label="ROLE" value={accepted.drive.role_title} />
                  <DetailTile label="STATUS" value="Accepted" />
                </div>
              </div>
            </section>

            <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 18, marginTop: 36 }}>More</h2>
            <div style={{ display: "grid", gap: 12, marginTop: 11 }}>
              <MobileAccordion title="Your offer journey">
                <MobileJourney
                  stages={[
                    { label: "Offer issued", detail: "They chose you", state: "done" },
                    { label: "Accepted", detail: "You said yes", state: "done" },
                    { label: "Paperwork", detail: accepted.paperwork_deadline_ist ?? "Cell will confirm", state: accepted.paperwork_deadline_ist ? "current" : "todo" },
                    { label: "Joining", detail: "Day one", state: "todo" },
                  ]}
                />
              </MobileAccordion>
              <MobileAccordion title="Your next steps">
                <div style={{ display: "grid", gap: 14 }}>
                  {accepted.paperwork_deadline_ist && (
                    <div>
                      <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 15 }}>Complete your offer paperwork</p>
                      <p style={{ fontSize: 13.5, color: C.muted, lineHeight: 1.55, marginTop: 3 }}>
                        Upload documents by {accepted.paperwork_deadline_ist}
                        {accepted.paperwork_time_left ? ` · ${accepted.paperwork_time_left}` : ""}
                      </p>
                    </div>
                  )}
                  <div>
                    <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 15 }}>Document verification</p>
                    <p style={{ fontSize: 13.5, color: C.muted, lineHeight: 1.55, marginTop: 3 }}>Keep originals ready. The placement cell confirms your slot by email.</p>
                  </div>
                  <div>
                    <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 15 }}>Prep for joining</p>
                    <p style={{ fontSize: 13.5, color: C.muted, lineHeight: 1.55, marginTop: 3 }}>30 minutes of your core stack basics, then stop for the day.</p>
                  </div>
                </div>
              </MobileAccordion>
            </div>
          </>
        )}

        {pending.map((o) => {
          const driveInfo = drives.find((d) => d.id === o.drive.id);
          const stillInPlay = liveApps.filter(
            (a) => a.id !== o.application_id && ["APPLIED", "SHORTLISTED", "IN_ROUNDS"].includes(a.status),
          );
          return (
            <div key={o.id}>
              <section className="clay-pop clay-pop-1" style={{ ...clay(C.white, 30), padding: 20, marginTop: 28 }}>
                <div className="flex items-start" style={{ gap: 14 }}>
                  <CompanyTile name={o.drive.company} size={52} />
                  <div className="min-w-0 flex-1">
                    <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 20, lineHeight: 1.25 }}>{o.drive.company}</h2>
                    <p style={{ fontSize: 13.5, color: C.muted, marginTop: 3 }}>{o.drive.role_title} · {o.drive.title}</p>
                    <span style={{ ...claySmall(C.butter), display: "inline-flex", alignItems: "center", minHeight: 36, padding: "7px 16px", marginTop: 10, fontFamily: mono, fontSize: 12.5, fontWeight: 700, color: C.butterText }}>
                      {daysLeftChip(o.expires_ist)}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2" style={{ gap: 12, marginTop: 18 }}>
                  <DetailTile label="PACKAGE" value={`₹${o.package_lpa} LPA`} violet />
                  <DetailTile label="ROLE" value={o.drive.role_title} />
                  {driveInfo && <DetailTile label="WORK MODE" value={`${driveInfo.work_mode}${driveInfo.location ? ` · ${driveInfo.location}` : ""}`} />}
                  <div style={{ gridColumn: driveInfo ? undefined : "span 2" }}>
                    <DetailTile label="EXPIRES" value={o.expires_ist} />
                  </div>
                </div>
                <div style={{ display: "grid", gap: 12, marginTop: 18 }}>
                  <button
                    type="button"
                    className="clay-btn"
                    disabled={busy === o.id}
                    onClick={() => act(o, "accept")}
                    style={{ ...clay(C.violet, 26, true), width: "100%", minHeight: 52, border: "none", color: C.white, fontFamily: fredoka, fontWeight: 600, fontSize: 16, cursor: busy === o.id ? "wait" : "pointer", opacity: busy === o.id ? 0.65 : 1 }}
                  >
                    {busy === o.id ? "Working…" : "Accept offer"}
                  </button>
                  <button
                    type="button"
                    className="clay-btn"
                    disabled={busy === o.id}
                    onClick={() => act(o, "decline")}
                    style={{ ...clay(C.white, 26), width: "100%", minHeight: 52, border: "none", color: C.ink, fontFamily: fredoka, fontWeight: 600, fontSize: 16, cursor: busy === o.id ? "wait" : "pointer", opacity: busy === o.id ? 0.65 : 1 }}
                  >
                    Decline
                  </button>
                </div>
                <p style={{ fontSize: 13, color: C.muted, lineHeight: 1.55, marginTop: 14 }}>
                  Accepting withdraws your other applications automatically. Declining is final for this offer — your other applications stay exactly as they are.
                </p>
              </section>

              <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 18, marginTop: 36 }}>More</h2>
              <div style={{ display: "grid", gap: 12, marginTop: 11 }}>
                <MobileAccordion title="Your placement journey">
                  <MobileJourney stages={journeyStages} />
                </MobileAccordion>
                {stillInPlay.length > 0 && (
                  <MobileAccordion title="Still in play">
                    <p style={{ fontSize: 13.5, color: C.muted, lineHeight: 1.55 }}>
                      These stay live until you accept. Accepting the {o.drive.company} offer withdraws them.
                    </p>
                    <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
                      {stillInPlay.map((a) => (
                        <Link key={a.id} href={`/student/applications/${a.id}`} className="flex items-center" style={{ minHeight: 56, gap: 12, color: C.ink, textDecoration: "none" }}>
                          <CompanyTile name={a.drive.company} size={44} />
                          <span className="min-w-0 flex-1">
                            <span style={{ display: "block", fontFamily: fredoka, fontWeight: 600, fontSize: 15 }}>{a.drive.company}</span>
                            <span style={{ display: "block", fontSize: 13, color: C.muted }}>{a.drive.role_title}</span>
                          </span>
                          <StatusBadge status={a.status} />
                        </Link>
                      ))}
                    </div>
                  </MobileAccordion>
                )}
              </div>
            </div>
          );
        })}

        {pending.length === 0 && !accepted && (
          <>
            <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 18, lineHeight: "24px", marginTop: 32 }}>Your next steps</h2>
            <div style={{ display: "grid", gap: 16, marginTop: 11 }}>
              {mobileSteps.slice(0, 2).map((step) => (
                <Link
                  key={step.key}
                  href={step.href}
                  className="clay-row flex"
                  style={{ ...clay(C.white, 30), minHeight: 104, padding: 20, gap: 14, color: C.ink, textDecoration: "none" }}
                >
                  {step.tile === "✦" || step.tile === "You" ? (
                    <span aria-hidden className="flex shrink-0 items-center justify-center" style={{ width: 52, height: 52, borderRadius: 15, background: step.tile === "✦" ? C.violet : "#0F5E5C", color: C.white, fontFamily: fredoka, fontWeight: 600, fontSize: step.tile === "✦" ? 22 : 16 }}>
                      {step.tile}
                    </span>
                  ) : (
                    <CompanyTile name={step.tile} size={52} />
                  )}
                  <span className="min-w-0 flex-1">
                    <span style={{ display: "block", fontFamily: fredoka, fontWeight: 600, fontSize: 17, lineHeight: "22px" }}>
                      {step.key === "round" && roundApp ? `Confirm your ${roundApp.drive.company} round` : step.title}
                    </span>
                    <span style={{ display: "block", fontSize: 13.5, lineHeight: "19px", color: C.muted, marginTop: 4 }}>
                      {step.key === "round" && roundApp?.next_round
                        ? `${roundApp.drive.role_title} · ${roundApp.next_round.name}`
                        : step.key === "apply" && openDrive
                          ? `Eligible · By ${openDrive.deadline_ist}`
                          : step.sub}
                    </span>
                    <span style={{ ...claySmall(step.chipBg), display: "inline-flex", alignItems: "center", minHeight: 36, padding: "7px 16px", marginTop: 9, fontFamily: mono, fontSize: 12.5, fontWeight: 700, color: step.chipColor }}>
                      {step.key === "round" && roundApp?.next_round ? roundApp.next_round.scheduled_at_ist ?? step.chip : step.chip}
                    </span>
                  </span>
                  <span aria-hidden style={{ color: C.muted, fontSize: 24, lineHeight: 1, paddingTop: 12 }}>›</span>
                </Link>
              ))}
              {mobileSteps.length === 0 && (
                <p style={{ fontSize: 14, color: C.muted, lineHeight: 1.6 }}>Nothing needs you right now. When a drive opens or a round is scheduled, it will show up here first.</p>
              )}
              <Link href="/student/drives" className="clay-btn" style={{ ...clay(C.white, 26), display: "flex", alignItems: "center", justifyContent: "center", minHeight: 52, color: C.violetDeep, fontFamily: fredoka, fontWeight: 600, fontSize: 15, textDecoration: "none" }}>
                Browse company drives →
              </Link>
            </div>

            <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 18, lineHeight: "24px", marginTop: 36 }}>More</h2>
            <div style={{ display: "grid", gap: 12, marginTop: 11 }}>
              <MobileAccordion title="Your placement journey">
                <MobileJourney stages={journeyStages} />
                {mobileSteps.length > 2 && (
                  <div style={{ display: "grid", gap: 8, marginTop: 18 }}>
                    {mobileSteps.slice(2).map((step) => (
                      <Link key={step.key} href={step.href} className="flex items-center justify-between" style={{ minHeight: 48, gap: 12, color: C.ink, textDecoration: "none", fontFamily: fredoka, fontWeight: 600, fontSize: 14.5 }}>
                        <span>{step.title}</span><span aria-hidden style={{ color: C.muted }}>›</span>
                      </Link>
                    ))}
                  </div>
                )}
              </MobileAccordion>
              <MobileAccordion title="When an offer arrives">
                <div style={{ display: "grid", gap: 16 }}>
                  {[
                    ["A respond-by date", "Shown here in IST, with a countdown. Take your time, read every line."],
                    ["Accepting withdraws the rest", "Your other active applications close automatically — we say so before you confirm."],
                    ["Declining is final", "For that offer only. Your other applications stay exactly as they are."],
                    ["Then, calm paperwork", "Documents and verification steps appear here, one at a time."],
                  ].map(([title, body]) => (
                    <div key={title}>
                      <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 15 }}>{title}</p>
                      <p style={{ fontSize: 13.5, color: C.muted, lineHeight: 1.55, marginTop: 3 }}>{body}</p>
                    </div>
                  ))}
                </div>
              </MobileAccordion>
            </div>
          </>
        )}

        {closedOffers.length > 0 && (
          <div style={{ display: "grid", gap: 12, marginTop: 24 }}>
            {closedOffers.map((o) => (
              <section key={o.id} style={{ ...clay(C.lavenderPale, 30), padding: 20, opacity: 0.92 }}>
                <div className="flex items-center" style={{ gap: 14 }}>
                  <CompanyTile name={o.drive.company} size={48} />
                  <div className="min-w-0 flex-1">
                    <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 17 }}>{o.drive.company}</p>
                    <p style={{ fontSize: 13, color: C.muted, marginTop: 2 }}>{o.drive.role_title} · ₹{o.package_lpa} LPA</p>
                  </div>
                  <StatusBadge status={o.status} />
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      <div className="hidden lg:block">
      <div className="clay-pop">
        <h1 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 34, lineHeight: 1.15 }}>Offers</h1>
        <p style={{ fontSize: 15, color: C.muted, marginTop: 6, lineHeight: 1.55 }}>
          {accepted
            ? `You're placed at ${accepted.drive.company}. Everything below is your record of how you got here.`
            : pending.length > 0
              ? "One offer is waiting for your answer."
              : "When a company chooses you, it lands here first. Nothing yet — and that is normal at this stage."}
        </p>
      </div>

      {/* accepted offer: the placed record */}
      {accepted && (
        <>
          <section
            className="clay-pop clay-pop-1 relative overflow-hidden"
            style={{ ...clay(C.mintTint, 36), padding: "28px 32px", marginTop: 24 }}
          >
            {justAccepted === accepted.id && <Celebration />}
            <div className="relative">
              <div className="flex flex-wrap items-start" style={{ gap: 16 }}>
                <CompanyTile name={accepted.drive.company} size={56} />
                <div className="min-w-0 flex-1">
                  <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 24, lineHeight: 1.2 }}>
                    {accepted.drive.company}
                  </h2>
                  <p style={{ fontSize: 14, color: C.muted, marginTop: 3 }}>
                    {accepted.drive.role_title} · {accepted.drive.title}
                  </p>
                </div>
                <PuffyChip bg={C.mint} color={C.mintText}>ACCEPTED</PuffyChip>
              </div>

              <div
                className="relative overflow-hidden"
                style={{
                  background:
                    "radial-gradient(420px 220px at 90% -30px, rgba(255,226,154,0.7), transparent 65%), radial-gradient(360px 200px at -30px 110%, rgba(155,232,200,0.65), transparent 65%), #FFFFFF",
                  borderRadius: 28,
                  boxShadow:
                    "inset 6px 6px 12px rgba(255,255,255,0.7), inset -6px -6px 12px rgba(43,33,69,0.08), 12px 16px 24px rgba(90,70,180,0.18)",
                  padding: "26px 24px",
                  marginTop: 22,
                  textAlign: "center",
                }}
              >
                {justAccepted === accepted.id && <Celebration />}
                <div className="relative">
                  <p className="clay-bob" style={{ fontSize: 40, lineHeight: 1 }} aria-hidden>
                    🎉
                  </p>
                  <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 28, marginTop: 12 }}>
                    Placed at {accepted.drive.company}
                  </p>
                  <p
                    style={{
                      fontSize: 14.5,
                      color: C.muted,
                      marginTop: 6,
                      lineHeight: 1.55,
                      maxWidth: 460,
                      marginLeft: "auto",
                      marginRight: "auto",
                    }}
                  >
                    You did the work — applications, rounds, nerves and all. This is yours.
                  </p>
                </div>
              </div>

              <div style={{ marginTop: 22 }}>
                <p style={{ fontSize: 12.5, fontWeight: 700, letterSpacing: "0.06em", color: C.muted }}>PACKAGE</p>
                <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 38, lineHeight: 1.1, color: C.violetDeep }}>
                  ₹{accepted.package_lpa} LPA
                </span>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4" style={{ gap: 14, marginTop: 18 }}>
                <DetailTile label="ROLE" value={accepted.drive.role_title} />
                <DetailTile label="COMPANY" value={`${accepted.drive.company} · ${accepted.drive.title}`} />
                <DetailTile label="PACKAGE" value={`₹${accepted.package_lpa} LPA`} violet />
                <DetailTile label="STATUS" value="Accepted" />
              </div>
            </div>
          </section>

          <JourneyCard
            title="Your offer journey"
            right={accepted.paperwork_deadline_ist ? "Paperwork is the current step" : "Accepted — joining is next"}
            stages={[
              { label: "Offer issued", detail: "They chose you", state: "done" },
              { label: "Accepted", detail: "You said yes", state: "done" },
              {
                label: "Paperwork",
                detail: accepted.paperwork_deadline_ist ?? "Cell will confirm",
                state: accepted.paperwork_deadline_ist ? "current" : "todo",
              },
              { label: "Joining", detail: "Day one", state: "todo" },
            ]}
          />

          <section className="clay-pop clay-pop-3" style={{ ...clay(C.white, 36), padding: "26px 32px", marginTop: 24 }}>
            <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 20 }}>Your next steps</h2>
            <p style={{ fontSize: 13.5, color: C.muted, marginTop: 5 }}>
              Three small things stand between you and day one.
            </p>
            <div style={{ marginTop: 18, display: "grid", gap: 12 }}>
              {accepted.paperwork_deadline_ist && (
                <div
                  className="flex flex-wrap items-center"
                  style={{ ...clay(C.lavenderPale, 24), padding: "16px 20px", gap: 16 }}
                >
                  <CompanyTile name={accepted.drive.company} size={44} />
                  <div className="min-w-[220px] flex-1">
                    <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 16 }}>
                      Complete your offer paperwork
                    </p>
                    <p style={{ fontSize: 13, color: C.muted, marginTop: 2 }}>
                      {accepted.drive.company} · {accepted.drive.role_title} — upload documents by{" "}
                      {accepted.paperwork_deadline_ist}
                    </p>
                  </div>
                  {accepted.paperwork_time_left && (
                    <span
                      style={{
                        ...claySmall(C.peach),
                        fontFamily: mono,
                        fontSize: 12.5,
                        fontWeight: 700,
                        color: C.peachText,
                        padding: "8px 16px",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {accepted.paperwork_time_left}
                    </span>
                  )}
                </div>
              )}
              <div
                className="flex flex-wrap items-center"
                style={{ ...clay(C.lavenderPale, 24), padding: "16px 20px", gap: 16 }}
              >
                <span
                  aria-hidden
                  className="flex items-center justify-center"
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 14,
                    background: "#0F5E5C",
                    color: "#FFFFFF",
                    fontWeight: 700,
                  }}
                >
                  ✓
                </span>
                <div className="min-w-[220px] flex-1">
                  <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 16 }}>Document verification</p>
                  <p style={{ fontSize: 13, color: C.muted, marginTop: 2 }}>
                    Keep originals ready. The placement cell confirms your slot by email.
                  </p>
                </div>
                <PuffyChip bg={C.skyTint} color={C.skyText}>This week</PuffyChip>
              </div>
              <div
                className="flex flex-wrap items-center"
                style={{ ...clay(C.lavenderPale, 24), padding: "16px 20px", gap: 16 }}
              >
                <span
                  aria-hidden
                  className="flex items-center justify-center"
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 14,
                    background: "#5B2A3C",
                    color: "#FFFFFF",
                    fontWeight: 700,
                  }}
                >
                  ✦
                </span>
                <div className="min-w-[220px] flex-1">
                  <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 16 }}>Prep for joining</p>
                  <p style={{ fontSize: 13, color: C.muted, marginTop: 2 }}>
                    30 minutes of your core stack basics, then stop for the day.
                  </p>
                </div>
                <PuffyChip bg={C.mint} color={C.mintText}>Today</PuffyChip>
              </div>
            </div>
          </section>
        </>
      )}

      {/* pending offers: decide calmly */}
      {pending.map((o) => {
          const driveInfo = drives.find((d) => d.id === o.drive.id);
          const stillInPlay = liveApps.filter(
            (a) => a.id !== o.application_id && ["APPLIED", "SHORTLISTED", "IN_ROUNDS"].includes(a.status),
          );

          return (
            <div key={o.id}>
              <section
                className="clay-pop clay-pop-1 relative overflow-hidden"
                style={{ ...clay(C.white, 36), padding: "28px 32px", marginTop: 24 }}
              >
                <div className="relative">
                  <div className="flex flex-wrap items-start" style={{ gap: 16 }}>
                    <CompanyTile name={o.drive.company} size={56} />
                    <div className="min-w-0 flex-1">
                      <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 24, lineHeight: 1.2 }}>
                        {o.drive.company}
                      </h2>
                      <p style={{ fontSize: 14, color: C.muted, marginTop: 3 }}>
                        {o.drive.role_title} · {o.drive.title}
                      </p>
                    </div>
                    <span
                      style={{
                        ...claySmall(C.butter),
                        fontFamily: mono,
                        fontSize: 12.5,
                        fontWeight: 700,
                        color: C.butterText,
                        padding: "9px 16px",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {daysLeftChip(o.expires_ist)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4" style={{ gap: 14, marginTop: 22 }}>
                    <DetailTile label="PACKAGE" value={`₹${o.package_lpa} LPA`} violet />
                    <DetailTile label="ROLE" value={o.drive.role_title} />
                    {driveInfo && (
                      <DetailTile
                        label="WORK MODE"
                        value={`${driveInfo.work_mode}${driveInfo.location ? ` · ${driveInfo.location}` : ""}`}
                      />
                    )}
                    <DetailTile label="EXPIRES" value={o.expires_ist} />
                  </div>

                  <div className="flex flex-wrap" style={{ gap: 12, marginTop: 22 }}>
                    <PuffyButton onClick={() => act(o, "accept")} disabled={busy === o.id}>
                      {busy === o.id ? "Working…" : "Accept offer"}
                    </PuffyButton>
                    <PuffyButton tone="soft" onClick={() => act(o, "decline")} disabled={busy === o.id}>
                      Decline
                    </PuffyButton>
                  </div>
                  <p style={{ fontSize: 13, color: C.muted, marginTop: 14, lineHeight: 1.55 }}>
                    Accepting withdraws your other applications automatically. Declining is final for
                    this offer — your other applications stay exactly as they are.
                  </p>
                </div>
              </section>

              <JourneyCard title="Your placement journey" right={countsText} stages={journeyStages} />

              {stillInPlay.length > 0 && (
                <section className="clay-pop clay-pop-3" style={{ ...clay(C.white, 36), padding: "26px 32px", marginTop: 24 }}>
                  <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 20 }}>Still in play</h2>
                  <p style={{ fontSize: 13.5, color: C.muted, marginTop: 5 }}>
                    These stay live until you accept. Accepting the {o.drive.company} offer withdraws them.
                  </p>
                  <div style={{ marginTop: 18, display: "grid", gap: 12 }}>
                    {stillInPlay.map((a) => (
                      <Link
                        key={a.id}
                        href={`/student/applications/${a.id}`}
                        className="flex flex-wrap items-center"
                        style={{ ...clay(C.lavenderPale, 24), padding: "14px 20px", gap: 16, textDecoration: "none", color: C.ink }}
                      >
                        <CompanyTile name={a.drive.company} size={44} />
                        <div className="min-w-[220px] flex-1">
                          <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 16 }}>{a.drive.company}</p>
                          <p style={{ fontSize: 13, color: C.muted, marginTop: 2 }}>
                            {a.drive.role_title}
                            {a.next_round
                              ? ` · ${a.next_round.name}${a.next_round.scheduled_at_ist ? ` on ${a.next_round.scheduled_at_ist}` : ""}`
                              : " · Application with the cell"}
                          </p>
                        </div>
                        <StatusBadge status={a.status} />
                      </Link>
                    ))}
                  </div>
                </section>
              )}
            </div>
          );
        })}

      {/* empty state: the designer frame */}
      {pending.length === 0 && !accepted && (
        <>
          <section
            className="clay-pop clay-pop-1"
            style={{ ...clay(C.white, 36), padding: "36px", marginTop: 24 }}
          >
            <div className="flex flex-wrap items-center" style={{ gap: 36 }}>
              <span
                aria-hidden
                className="flex shrink-0 items-center justify-center"
                style={{
                  width: 140,
                  height: 140,
                  borderRadius: "50% 46% 52% 48% / 48% 52% 46% 54%",
                  background:
                    "radial-gradient(circle at 32% 28%, #FFFFFF, #EAE4FF 65%, #DCD2FF)",
                  boxShadow:
                    "inset 6px 6px 12px rgba(255,255,255,0.8), inset -6px -6px 12px rgba(43,33,69,0.1), 12px 16px 24px rgba(90,70,180,0.18)",
                  fontFamily: fredoka,
                  fontSize: 44,
                  color: C.violet,
                }}
              >
                ★
              </span>
              <div className="min-w-[280px] flex-1">
                <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 26, lineHeight: 1.2 }}>
                  No offers yet — and that&apos;s normal
                </h2>
                <p style={{ fontSize: 14.5, color: C.muted, marginTop: 10, lineHeight: 1.6, maxWidth: 640 }}>
                  Offers come after rounds, and rounds come after applications.{" "}
                  {inRoundsCount > 0
                    ? `You are in the middle of that chain: ${inRoundsCount} application${inRoundsCount === 1 ? " is" : "s are"} already in rounds${openDrive ? ", and one more drive is still open for you" : ""}.`
                    : appliedCount > 0
                      ? "Your applications are with the companies now — rounds are the next link in that chain."
                      : "Your first application is the first link in that chain."}
                </p>
                <div className="flex flex-wrap" style={{ gap: 12, marginTop: 18 }}>
                  <PuffyChip bg={C.skyTint} color={C.skyText}>{appliedCount} applied</PuffyChip>
                  <PuffyChip bg={C.butter} color={C.butterText}>{inRoundsCount} in rounds</PuffyChip>
                  <PuffyChip bg={C.lavender} color={C.muted}>0 offers</PuffyChip>
                </div>
                <div className="flex flex-wrap" style={{ gap: 12, marginTop: 20 }}>
                  <PuffyButton href="/student/drives">Browse company drives →</PuffyButton>
                  <PuffyButton tone="soft" href="/student/prepare">Open prepare</PuffyButton>
                </div>
              </div>
            </div>
          </section>

          <JourneyCard title="Your placement journey" right={countsText} stages={journeyStages} />

          <div
            className="grid lg:grid-cols-[minmax(0,660fr)_minmax(0,436fr)]"
            style={{ gap: 24, marginTop: 28, alignItems: "start" }}
          >
            <div className="clay-pop clay-pop-3">
              <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 24 }}>Your next steps</h2>
              <p style={{ fontSize: 13.5, color: C.muted, marginTop: 5 }}>
                The shortest path from here to an offer.
              </p>
              <div style={{ marginTop: 18, display: "grid", gap: 16 }}>
                {nextSteps.slice(0, 3).map((step) => (
                  <Link
                    key={step.key}
                    href={step.href}
                    className="flex flex-wrap items-center"
                    style={{
                      ...clay(C.white, 30),
                      padding: "22px 26px",
                      gap: 18,
                      textDecoration: "none",
                      color: C.ink,
                    }}
                  >
                    {step.tile === "✦" || step.tile === "You" ? (
                      <span
                        aria-hidden
                        className="flex shrink-0 items-center justify-center"
                        style={{
                          width: 56,
                          height: 56,
                          borderRadius: 16,
                          background: step.tile === "✦" ? C.violet : "#0F5E5C",
                          color: "#FFFFFF",
                          fontFamily: fredoka,
                          fontWeight: 600,
                          fontSize: step.tile === "✦" ? 24 : 17,
                        }}
                      >
                        {step.tile}
                      </span>
                    ) : (
                      <CompanyTile name={step.tile} size={56} />
                    )}
                    <div className="min-w-[240px] flex-1">
                      <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 17, lineHeight: 1.3 }}>
                        {step.title}
                      </p>
                      <p style={{ fontSize: 13, color: C.muted, marginTop: 4, lineHeight: 1.5 }}>{step.sub}</p>
                    </div>
                    <span
                      style={{
                        ...claySmall(step.chipBg),
                        fontFamily: mono,
                        fontSize: 12.5,
                        fontWeight: 700,
                        color: step.chipColor,
                        padding: "8px 16px",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {step.chip}
                    </span>
                  </Link>
                ))}
                {nextSteps.length === 0 && (
                  <p style={{ fontSize: 14, color: C.muted, lineHeight: 1.6 }}>
                    Nothing needs you right now. When a drive opens or a round is scheduled, it will
                    show up here first.
                  </p>
                )}
              </div>
            </div>

            {/* what happens when an offer lands: no surprises */}
            <section className="clay-pop clay-pop-3" style={{ ...clay(C.mintTint, 36), padding: "24px 32px" }}>
              <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 20 }}>When an offer arrives</h2>
              <p style={{ fontSize: 13.5, color: C.muted, marginTop: 5 }}>
                So there are no surprises on the day:
              </p>
              <div style={{ marginTop: 20, display: "grid", gap: 20 }}>
                {[
                  ["◷", "A respond-by date", "Shown here in IST, with a countdown. Take your time, read every line."],
                  ["➤", "Accepting withdraws the rest", "Your other active applications close automatically — we say so before you confirm."],
                  ["★", "Declining is final", "For that offer only. Your other applications stay exactly as they are."],
                  ["▤", "Then, calm paperwork", "Documents and verification steps appear here, one at a time."],
                ].map(([glyph, title, body]) => (
                  <div key={title} className="flex" style={{ gap: 16 }}>
                    <span
                      aria-hidden
                      className="flex shrink-0 items-center justify-center"
                      style={{
                        ...claySmall(C.white),
                        width: 38,
                        height: 38,
                        fontSize: 15,
                        fontWeight: 700,
                        color: C.violet,
                      }}
                    >
                      {glyph}
                    </span>
                    <div>
                      <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 15.5 }}>{title}</p>
                      <p style={{ fontSize: 12.5, color: C.muted, marginTop: 3, lineHeight: 1.55 }}>{body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

        </>
      )}

      {/* closed offers stay on record */}
      {closedOffers.length > 0 && (
        <div style={{ marginTop: 24, display: "grid", gap: 16 }}>
          {closedOffers.map((o) => (
            <section
              key={o.id}
              className="clay-pop"
              style={{ ...clay(C.lavenderPale, 36), padding: "24px 32px", opacity: 0.9 }}
            >
              <div className="flex flex-wrap items-center" style={{ gap: 16 }}>
                <CompanyTile name={o.drive.company} size={48} />
                <div className="min-w-[220px] flex-1">
                  <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 19 }}>{o.drive.company}</p>
                  <p style={{ fontSize: 13.5, color: C.muted, marginTop: 2 }}>
                    {o.drive.role_title} · ₹{o.package_lpa} LPA ·{" "}
                    {o.status === "DECLINED" ? "You declined this offer." : "This offer expired."}
                  </p>
                </div>
                <StatusBadge status={o.status} />
              </div>
            </section>
          ))}
        </div>
      )}
      </div>

      {ask && (
        <ClayDialog
          title={ask.action === "accept" ? "Accept this offer?" : "Decline this offer?"}
          cancelLabel="Not yet"
          confirmLabel={ask.action === "accept" ? "Accept offer" : "Decline"}
          danger={ask.action === "decline"}
          busy={busy === ask.offer.id}
          onCancel={() => setAsk(null)}
          onConfirm={() => doAct(ask.offer, ask.action)}
        >
          {ask.action === "accept"
            ? `Your other active applications will be withdrawn.`
            : `This cannot be undone.`}
        </ClayDialog>
      )}
    </div>
  );
}
