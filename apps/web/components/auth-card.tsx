// centered clay card for auth pages: canvas with soft pastel glows
import { CSSProperties, ReactNode } from "react";

const fredoka = "var(--font-fredoka), sans-serif";
const SPRING = "cubic-bezier(0.34,1.56,0.64,1)";

// clay recipe: inner highlight top-left, inner shade bottom-right, soft outer drop
const cardStyle: CSSProperties = {
  background: "#FFFFFF",
  borderRadius: 36,
  boxShadow:
    "inset 6px 6px 12px rgba(255,255,255,0.7), inset -6px -6px 12px rgba(43,33,69,0.08), 12px 16px 24px rgba(90,70,180,0.18)",
  padding: "32px 32px 28px",
};

export function AuthCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div
      className="auth-scope flex min-h-screen items-center justify-center px-4 py-10"
      style={{
        background:
          "radial-gradient(560px 360px at 92% -60px, rgba(255,181,158,0.5), transparent 65%), radial-gradient(480px 320px at -60px 108%, rgba(155,232,200,0.45), transparent 65%), radial-gradient(420px 280px at 8% -40px, rgba(255,226,154,0.4), transparent 65%), #F3F0FF",
        color: "#2B2145",
      }}
    >
      <style>{`
        .auth-scope { font-family: var(--font-outfit), sans-serif; }
        .auth-scope .input {
          min-height: 48px;
          border: 2px solid #7E6CC4;
          border-radius: 16px;
          padding: 12px 14px;
          font-size: 15px;
          color: #2B2145;
          background: #FFFFFF;
          box-shadow: inset 3px 3px 6px rgba(43,33,69,0.05);
        }
        .auth-scope .input::placeholder { color: #655691; opacity: 0.75; }
        .auth-scope .input:focus {
          border-color: #6A45E8;
          box-shadow: 0 0 0 4px rgba(106,69,232,0.18);
        }
        .auth-scope .btn-primary {
          min-height: 52px;
          border-radius: 999px;
          font-family: ${fredoka};
          font-weight: 600;
          font-size: 16px;
          background: #6A45E8;
          box-shadow: inset 6px 6px 12px rgba(255,255,255,0.35), inset -6px -6px 12px rgba(0,0,0,0.18), 12px 16px 24px rgba(90,70,180,0.28);
          transition: transform .18s ${SPRING}, box-shadow .18s ease;
        }
        .auth-scope .btn-primary:hover:not(:disabled) { transform: translateY(-2px) scale(1.01); background: #6A45E8; }
        .auth-scope .btn-primary:active:not(:disabled) {
          transform: scale(.97);
          box-shadow: inset 8px 8px 14px rgba(255,255,255,.35), inset -8px -8px 14px rgba(0,0,0,.2), 4px 6px 10px rgba(90,70,180,.2);
        }
        .auth-scope .btn-ghost {
          min-height: 48px;
          border-radius: 999px;
          font-family: ${fredoka};
          font-weight: 600;
          border: none;
          background: #FFFFFF;
          color: #2B2145;
          box-shadow: inset 6px 6px 12px rgba(255,255,255,0.7), inset -6px -6px 12px rgba(43,33,69,0.08), 12px 16px 24px rgba(90,70,180,0.18);
        }
        .auth-scope label { font-weight: 700; color: #655691; font-size: 13.5px; }
        .auth-scope button:focus-visible, .auth-scope a:focus-visible {
          outline: 3px solid #6A45E8;
          outline-offset: 2px;
        }
        @media (prefers-reduced-motion: reduce) {
          .auth-scope .btn-primary { transition: none !important; }
        }
      `}</style>

      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 30, lineHeight: 1.1 }}>PlacePath</p>
          <p style={{ fontSize: 13.5, color: "#655691", marginTop: 2 }}>Campus Placements</p>
        </div>

        <div style={cardStyle}>
          <h1 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 24, lineHeight: 1.2 }}>{title}</h1>
          <p style={{ fontSize: 14, color: "#655691", marginTop: 4 }}>{subtitle}</p>
          <div style={{ marginTop: 22 }}>{children}</div>
        </div>
      </div>
    </div>
  );
}
