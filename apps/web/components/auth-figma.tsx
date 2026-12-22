"use client";

// shared auth design pieces from Figma "08 Hi-fi — Auth"
// (original file C9iqTiL0RBOEsWF3B9umkZ) — values from node data
import { CSSProperties, ReactNode, useRef } from "react";

export const fredoka = "var(--font-fredoka), sans-serif";
export const clay =
  "inset 6px 6px 12px rgba(255,255,255,0.7), inset -6px -6px 12px rgba(43,33,69,0.08), 12px 16px 24px rgba(90,70,180,0.18)";
export const labelStyle: CSSProperties = {
  display: "block",
  fontSize: 13.5,
  fontWeight: 700,
  color: "#2B2145",
  marginBottom: 8,
};

// page canvas + logo row, same on every auth frame
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div
      className="auth-figma min-h-screen px-4 py-8 lg:px-16 lg:py-12"
      style={{
        background:
          "radial-gradient(560px 360px at 92% -60px, rgba(255,181,158,0.45), transparent 65%), radial-gradient(480px 320px at -60px 108%, rgba(155,232,200,0.4), transparent 65%), radial-gradient(420px 280px at 8% -40px, rgba(255,226,154,0.35), transparent 65%), #F3F0FF",
        color: "#2B2145",
        fontFamily: "var(--font-outfit), sans-serif",
      }}
    >
      <style>{`
        .auth-figma .figma-input {
          width: 100%; min-height: 56px; border: 2px solid #7E6CC4;
          border-radius: 16px; padding: 12px 14px 12px 60px; font-size: 15px;
          color: #2B2145; background: #FFFFFF;
          box-shadow: inset 3px 3px 6px rgba(43,33,69,0.05);
        }
        .auth-figma .figma-input::placeholder { color: #655691; opacity: .75; }
        .auth-figma .figma-input:focus { border-color: #6A45E8; box-shadow: 0 0 0 4px rgba(106,69,232,0.18); outline: none; }
        .auth-figma .figma-btn {
          width: 100%; height: 56px; border: none; border-radius: 999px;
          background: #6A45E8; color: #FFFFFF; font-family: ${fredoka};
          font-weight: 600; font-size: 16px; cursor: pointer;
          box-shadow: inset 6px 6px 12px rgba(255,255,255,0.35), inset -6px -6px 12px rgba(0,0,0,0.18), 12px 16px 24px rgba(90,70,180,0.28);
          transition: transform .18s cubic-bezier(0.34,1.56,0.64,1);
        }
        .auth-figma .figma-btn:hover:not(:disabled) { transform: translateY(-2px); }
        .auth-figma .figma-btn:active:not(:disabled) { transform: scale(.97); }
        .auth-figma .figma-btn:disabled { opacity: .55; cursor: not-allowed; }
        .auth-figma .figma-ghost {
          height: 56px; border: none; border-radius: 999px; background: #FFFFFF;
          color: #2B2145; font-family: ${fredoka}; font-weight: 600; font-size: 15px;
          cursor: pointer; box-shadow: ${clay}; padding: 0 26px; white-space: nowrap;
        }
        .auth-figma .figma-ghost:disabled { opacity: .55; cursor: not-allowed; }
        .auth-figma button:focus-visible, .auth-figma a:focus-visible, .auth-figma input:focus-visible {
          outline: 3px solid #6A45E8; outline-offset: 2px;
        }
        @media (max-width: 1023px) {
          .auth-figma .auth-bottom-btn {
            position: fixed; left: 20px; right: 20px;
            bottom: calc(12px + env(safe-area-inset-bottom));
            z-index: 40; height: 56px; width: auto;
          }
          .auth-figma .auth-bottom-spacer { height: 76px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .auth-figma .figma-btn { transition: none; }
        }
      `}</style>
      <div style={{ display: "flex", alignItems: "center", gap: 12, maxWidth: 1312, margin: "0 auto" }}>
        <span
          aria-hidden="true"
          style={{
            width: 48, height: 48, borderRadius: 999,
            background: "radial-gradient(circle at 32% 26%, #C4B0FF, #7C5CFC 55%, #5F3FE0)",
            color: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center",
            fontFamily: fredoka, fontSize: 24, boxShadow: clay,
          }}
        >
          ◎
        </span>
        <span>
          <span style={{ display: "block", fontFamily: fredoka, fontWeight: 600, fontSize: 26, lineHeight: 1.1 }}>
            PlacePath
          </span>
          <span style={{ display: "block", fontSize: 12.5, color: "#655691" }}>Campus Placements</span>
        </span>
      </div>
      {children}
    </div>
  );
}

// white clay card
export function AuthPanel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={className}
      style={{ borderRadius: 36, background: "#FFFFFF", padding: "36px 28px 32px", boxShadow: clay }}
    >
      {children}
    </section>
  );
}

// small round icon inside an input
export function InputIcon({ children }: { children: string }) {
  return (
    <span
      aria-hidden="true"
      style={{
        position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)",
        width: 36, height: 36, borderRadius: 999, background: "#F1EDFF", color: "#655691",
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 16, pointerEvents: "none",
      }}
    >
      {children}
    </span>
  );
}

// soft notice: mint ok, peach error, butter demo, sky info
export function Notice({
  icon, title, body, tone,
}: {
  icon: string; title?: string; body: ReactNode;
  tone: "mint" | "peach" | "butter" | "sky";
}) {
  const tones = {
    mint: ["#E4FAF0", "#14532D"],
    peach: ["#FFE9E1", "#7A2E14"],
    butter: ["#FFF6DE", "#6B4E00"],
    sky: ["#EAF5FF", "#1D4E79"],
  } as const;
  const [bg, ink] = tones[tone];
  return (
    <div
      role={tone === "peach" ? "alert" : "status"}
      style={{
        display: "flex", gap: 14, alignItems: "center", borderRadius: 24,
        background: bg, padding: "16px 18px", boxShadow: clay,
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: 44, height: 44, flexShrink: 0, borderRadius: 999, background: "#FFFFFF",
          color: ink, display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 20, fontWeight: 700,
        }}
      >
        {icon}
      </span>
      <span>
        {title && (
          <span style={{ display: "block", fontSize: 14.5, fontWeight: 700, color: ink }}>{title}</span>
        )}
        <span style={{ display: "block", fontSize: 13.5, lineHeight: 1.5, color: ink }}>{body}</span>
      </span>
    </div>
  );
}

// left panel info row: icon orb + title + sub, lavender fill
export function InfoRow({ icon, title, sub }: { icon: string; title: string; sub: string }) {
  return (
    <div
      style={{
        display: "flex", gap: 16, alignItems: "center", borderRadius: 28,
        background: "#F1EDFF", padding: "22px 24px", boxShadow: clay,
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: 52, height: 52, flexShrink: 0, borderRadius: 999, background: "#FFFFFF",
          color: "#6A45E8", display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 22, boxShadow: clay,
        }}
      >
        {icon}
      </span>
      <span>
        <span style={{ display: "block", fontSize: 16, fontWeight: 700 }}>{title}</span>
        <span style={{ display: "block", fontSize: 13.5, color: "#655691", marginTop: 3, lineHeight: 1.5 }}>
          {sub}
        </span>
      </span>
    </div>
  );
}

// chip pill at the top of the left panel
export function PanelChip({ children, tone = "lavender" }: { children: ReactNode; tone?: "lavender" | "mint" }) {
  return (
    <span
      style={{
        display: "inline-block", borderRadius: 999, padding: "8px 18px",
        background: tone === "mint" ? "#E4FAF0" : "#EAE4FF",
        color: tone === "mint" ? "#14532D" : "#5F3FE0",
        fontSize: 13, fontWeight: 700, boxShadow: clay,
      }}
    >
      {children}
    </span>
  );
}

// 1-2-3 stepper like the forgot frame
export function Stepper({ step, labels }: { step: number; labels: string[] }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start" }} aria-label={`Step ${step} of ${labels.length}`}>
      {labels.map((label, i) => {
        const n = i + 1;
        const done = n < step;
        const active = n === step;
        return (
          <div key={label} style={{ display: "flex", alignItems: "flex-start", flex: i === 0 ? "0 0 auto" : 1 }}>
            {i > 0 && (
              <span
                aria-hidden="true"
                style={{
                  flex: 1, height: 6, borderRadius: 999, margin: "19px 10px 0",
                  background: done || active ? "#C9B8FF" : "#EAE4FF",
                }}
              />
            )}
            <span style={{ textAlign: "center" }}>
              <span
                aria-hidden="true"
                style={{
                  margin: "0 auto", width: 44, height: 44, borderRadius: 999,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontFamily: fredoka, fontWeight: 600, fontSize: 17, boxShadow: clay,
                  color: done || active ? "#FFFFFF" : "#655691",
                  background: done
                    ? "radial-gradient(circle at 32% 26%, #C9F5E0, #5FD3A5 55%, #2FA97C)"
                    : active
                      ? "radial-gradient(circle at 32% 26%, #C4B0FF, #7C5CFC 55%, #5F3FE0)"
                      : "#F1EDFF",
                }}
              >
                {done ? "✓" : n}
              </span>
              <span
                style={{
                  display: "block", marginTop: 8, fontSize: 12.5,
                  fontWeight: active ? 700 : 400, color: active ? "#2B2145" : "#655691",
                  whiteSpace: "nowrap",
                }}
              >
                {label}
              </span>
            </span>
          </div>
        );
      })}
    </div>
  );
}

// six otp boxes: type, paste whole code, backspace goes back
export function OtpBoxes({
  value, onChange, error,
}: {
  value: string; onChange: (v: string) => void; error?: boolean;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = value.padEnd(6, " ").slice(0, 6).split("");

  function setDigit(i: number, d: string) {
    const next = digits.map((c, j) => (j === i ? d : c === " " ? "" : c)).join("");
    onChange(next.replace(/\s/g, "").slice(0, 6));
    if (d && i < 5) refs.current[i + 1]?.focus();
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 10 }}>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          aria-label={`Code digit ${i + 1}`}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={1}
          value={d.trim()}
          onChange={(e) => setDigit(i, e.target.value.replace(/\D/g, "").slice(-1))}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !digits[i].trim() && i > 0) refs.current[i - 1]?.focus();
          }}
          onPaste={(e) => {
            e.preventDefault();
            const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
            if (text) {
              onChange(text);
              refs.current[Math.min(text.length, 5)]?.focus();
            }
          }}
          style={{
            height: 68, width: "100%", textAlign: "center",
            fontFamily: fredoka, fontWeight: 600, fontSize: 24, color: "#2B2145",
            borderRadius: 20, background: "#FFFFFF",
            border: `2px solid ${error ? "#C2410C" : "#7E6CC4"}`,
            boxShadow: clay,
          }}
        />
      ))}
    </div>
  );
}

// password rule hints with live ticks
export function PasswordHints({ password }: { password: string }) {
  const rules: [boolean, string][] = [
    [password.length >= 8, "8+ characters"],
    [/\d/.test(password), "A number"],
  ];
  return (
    <p style={{ display: "flex", gap: 18, fontSize: 13, marginTop: 10 }}>
      {rules.map(([ok, text]) => (
        <span key={text} style={{ color: ok ? "#14532D" : "#655691", fontWeight: ok ? 700 : 400 }}>
          {ok ? "✓" : "○"} {text}
        </span>
      ))}
    </p>
  );
}

// a•••@college.edu like the frames
export function maskEmail(email: string) {
  const [name, domain] = email.split("@");
  if (!domain) return email;
  return `${name.slice(0, 1)}•••@${domain}`;
}
