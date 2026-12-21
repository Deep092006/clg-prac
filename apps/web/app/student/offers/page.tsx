// offers: the moment the whole season points to — treated like one, in clay
"use client";

import { CSSProperties, ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { get, post, apiError } from "@/lib/api";
import { Offer } from "@/lib/types";
import { ErrorState, Loading, StatusBadge } from "@/components/astryx-ui";
import { Celebration, CompanyTile } from "@/components/vibe";
import { useToast } from "@/components/toast";

// clay palette
const C = {
  ink: "#2B2145",
  muted: "#655691",
  violet: "#6A45E8",
  violetDeep: "#5F3FE0",
  peach: "#FFB59E",
  mint: "#9BE8C8",
  mintTint: "#E4FAF0",
  butter: "#FFE29A",
  lavender: "#EAE4FF",
  lavenderPale: "#F1EDFF",
  white: "#FFFFFF",
};

const fredoka = "var(--font-fredoka), sans-serif";
const mono = "var(--font-mono), monospace";
const SPRING = "cubic-bezier(0.34,1.56,0.64,1)";

// the clay recipe: inner highlight top-left, inner shade bottom-right, soft outer drop
function clay(bg: string, radius = 32, deep = false): CSSProperties {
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
        gap: 6,
        padding: "7px 14px",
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

export default function OffersPage() {
  const toast = useToast();
  const [offers, setOffers] = useState<Offer[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState("");
  const [justAccepted, setJustAccepted] = useState("");

  function load() {
    setLoadError(null);
    get<Offer[]>("/student/offers")
      .then(setOffers)
      .catch((err) => setLoadError(apiError(err)));
  }

  useEffect(load, []);

  async function act(offer: Offer, action: "accept" | "decline") {
    const message =
      action === "accept"
        ? `Accept ${offer.drive.company}'s offer? Your other active applications will be withdrawn.`
        : `Decline ${offer.drive.company}'s offer?`;
    if (!confirm(message)) return;

    setBusy(offer.id);
    try {
      await post(`/student/offers/${offer.id}/${action}`);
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

  return (
    <div style={{ color: C.ink }}>
      <style>{`
        .clay-pop { animation: clayPop .6s ${SPRING} both; }
        .clay-pop-1 { animation-delay: .06s; }
        .clay-pop-2 { animation-delay: .12s; }
        @keyframes clayPop {
          from { opacity: 0; transform: scale(.95) translateY(8px); }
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
        @media (prefers-reduced-motion: reduce) {
          .clay-pop, .clay-bob { animation: none !important; }
          .clay-btn { transition: none !important; }
        }
      `}</style>

      <div className="clay-pop">
        <h1 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 34, lineHeight: 1.15 }}>Offers</h1>
        <p style={{ fontSize: 15, color: C.muted, marginTop: 6, maxWidth: 560, lineHeight: 1.55 }}>
          {accepted
            ? `You're placed at ${accepted.drive.company}. Everything below is your record of how you got here.`
            : offers.length > 0
              ? "Companies that chose you. Read slowly, decide calmly."
              : "When a company chooses you, it lands here first."}
        </p>
      </div>

      {offers.length === 0 ? (
        <div className="clay-pop clay-pop-1" style={{ ...clay(C.white, 36), padding: "40px 36px", textAlign: "center", marginTop: 24 }}>
          <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 22 }}>No offers yet — and that&apos;s normal</p>
          <p style={{ fontSize: 14.5, color: C.muted, marginTop: 8, lineHeight: 1.55, maxWidth: 480, marginLeft: "auto", marginRight: "auto" }}>
            Offers come after rounds, and rounds come after applications. Your next application is the first step of that chain.
          </p>
          <div style={{ marginTop: 20 }}>
            <PuffyButton href="/student/drives">Browse drives</PuffyButton>
          </div>
        </div>
      ) : (
        <div className="clay-pop clay-pop-1 space-y-5" style={{ marginTop: 24 }}>
          {offers.map((o) => {
            const isAccepted = o.status === "ACCEPTED";
            const isIssued = o.status === "ISSUED";
            const celebrate = isAccepted && justAccepted === o.id;
            const closed = !isAccepted && !isIssued;

            return (
              <div key={o.id} className="relative overflow-hidden" style={{ ...clay(isAccepted ? C.mintTint : closed ? C.lavenderPale : C.white, 36), padding: "28px 30px", opacity: closed ? 0.85 : 1 }}>
                {celebrate && <Celebration />}
                <div className="relative">
                  <div className="flex flex-wrap items-start gap-4">
                    <CompanyTile name={o.drive.company} size={56} />
                    <div className="min-w-0 flex-1">
                      <h3 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 24, lineHeight: 1.2 }}>{o.drive.company}</h3>
                      <p style={{ fontSize: 14, color: C.muted, marginTop: 3 }}>
                        {o.drive.role_title} · {o.drive.title}
                      </p>
                    </div>
                    <StatusBadge status={o.status} />
                  </div>

                  {isAccepted && (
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
                      {celebrate && <Celebration />}
                      <div className="relative">
                        <p className="clay-bob" style={{ fontSize: 40, lineHeight: 1 }} aria-hidden>
                          🎉
                        </p>
                        <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 28, marginTop: 12 }}>
                          Placed at {o.drive.company}
                        </p>
                        <p style={{ fontSize: 14.5, color: C.muted, marginTop: 6, lineHeight: 1.55, maxWidth: 460, marginLeft: "auto", marginRight: "auto" }}>
                          You did the work — applications, rounds, nerves and all. This is yours.
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-8" style={{ marginTop: 22 }}>
                    <div>
                      <p style={{ fontSize: 12.5, fontWeight: 700, letterSpacing: "0.06em", color: C.muted }}>PACKAGE</p>
                      <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 38, lineHeight: 1.1, color: C.violetDeep }}>
                        ₹{o.package_lpa} LPA
                      </span>
                    </div>
                    {isIssued && (
                      <div>
                        <p style={{ fontSize: 12.5, fontWeight: 700, letterSpacing: "0.06em", color: C.muted }}>RESPOND BY</p>
                        <div style={{ marginTop: 6 }}>
                          <span style={{ ...claySmall(C.peach), fontFamily: mono, fontSize: 13, fontWeight: 700, color: "#7A2E14", padding: "9px 16px", whiteSpace: "nowrap" }}>
                            {o.expires_ist}
                          </span>
                        </div>
                      </div>
                    )}
                    {isIssued && (
                      <PuffyChip bg={C.mint} color="#14532D">
                        🎉 They chose you
                      </PuffyChip>
                    )}
                  </div>

                  {isIssued && (
                    <>
                      <p style={{ fontSize: 14, color: C.muted, marginTop: 18, lineHeight: 1.55 }}>
                        Accepting withdraws your other active applications. Declining is final for this offer. Both are fine — choose what&apos;s right for you.
                      </p>
                      <div className="flex flex-wrap gap-3" style={{ marginTop: 16 }}>
                        <PuffyButton onClick={() => act(o, "accept")} disabled={busy === o.id}>
                          {busy === o.id ? "Accepting…" : "Accept offer 🎉"}
                        </PuffyButton>
                        <PuffyButton tone="soft" onClick={() => act(o, "decline")} disabled={busy === o.id}>
                          Decline
                        </PuffyButton>
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
