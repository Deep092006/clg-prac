// shared clay pieces for admin/dept/company pages (figma 05 Hi-fi — Admin)
// values from node data: ink #2B2145, violet #6A45E8, lavender #F1EDFF,
// canvas #F3F0FF, muted #655691, cards radius 30-32, buttons 48-52 high
import { CSSProperties, ReactNode } from "react";

export const ink = "#2B2145";
export const violet = "#6A45E8";
export const deepViolet = "#5F3FE0";
export const muted = "#655691";
export const lavender = "#F1EDFF";
export const fredoka = "var(--font-fredoka), sans-serif";

export const clayShadow =
  "inset 6px 6px 12px rgba(255,255,255,0.7), inset -6px -6px 12px rgba(43,33,69,0.08), 12px 16px 24px rgba(90,70,180,0.18)";
export const clayDeepShadow =
  "inset 6px 6px 12px rgba(255,255,255,0.35), inset -6px -6px 12px rgba(0,0,0,0.18), 12px 16px 24px rgba(90,70,180,0.28)";
export const claySmallShadow =
  "inset 3px 3px 6px rgba(255,255,255,0.7), inset -3px -3px 6px rgba(43,33,69,0.08), 4px 6px 10px rgba(90,70,180,0.16)";

export const cardStyle: CSSProperties = {
  background: "#FFFFFF",
  borderRadius: 32,
  boxShadow: clayShadow,
  padding: 24,
  color: ink,
};

export const inputStyle: CSSProperties = {
  width: "100%",
  height: 52,
  padding: "0 14px",
  borderRadius: 18,
  border: "1.5px solid #C9BDF2",
  background: "#FFFFFF",
  color: ink,
  fontSize: 16,
  outline: "none",
};

export const labelStyle: CSSProperties = {
  display: "block",
  fontSize: 13.5,
  fontWeight: 600,
  color: ink,
  marginBottom: 8,
};

export const primaryBtn: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  minHeight: 52,
  padding: "0 24px",
  borderRadius: 999,
  border: "none",
  background: violet,
  boxShadow: clayDeepShadow,
  color: "#FFFFFF",
  fontFamily: fredoka,
  fontWeight: 600,
  fontSize: 16,
  cursor: "pointer",
  textDecoration: "none",
};

export const softBtn: CSSProperties = {
  ...primaryBtn,
  background: lavender,
  boxShadow: claySmallShadow,
  color: deepViolet,
};

export function PageTitle({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle: string;
  action?: ReactNode;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "flex-end",
        justifyContent: "space-between",
        gap: 16,
        marginBottom: 24,
      }}
    >
      <div style={{ minWidth: 0 }}>
        <h1
          style={{
            fontFamily: fredoka,
            fontWeight: 600,
            fontSize: "clamp(28px, 4vw, 40px)",
            lineHeight: 1.15,
            color: ink,
          }}
        >
          {title}
        </h1>
        <p style={{ fontSize: 15, color: muted, marginTop: 6 }}>{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

export function StatCard({
  value,
  label,
  sub,
  tint = lavender,
  icon,
}: {
  value: ReactNode;
  label: string;
  sub?: string;
  tint?: string;
  icon?: ReactNode;
}) {
  return (
    <div style={{ ...cardStyle, padding: "20px 24px", minHeight: 132 }}>
      {icon && (
        <span
          aria-hidden
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 36,
            height: 36,
            borderRadius: "50%",
            background: tint,
            boxShadow: claySmallShadow,
            color: deepViolet,
            marginBottom: 10,
          }}
        >
          {icon}
        </span>
      )}
      <p
        style={{
          fontFamily: fredoka,
          fontWeight: 600,
          fontSize: 40,
          lineHeight: 1.1,
          color: ink,
        }}
      >
        {value}
      </p>
      <p style={{ fontSize: 15, fontWeight: 600, color: ink, marginTop: 4 }}>{label}</p>
      {sub && <p style={{ fontSize: 13.5, color: muted, marginTop: 3 }}>{sub}</p>}
    </div>
  );
}

export function Chip({
  children,
  tint = lavender,
  color = deepViolet,
}: {
  children: ReactNode;
  tint?: string;
  color?: string;
}) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        minHeight: 32,
        padding: "0 14px",
        borderRadius: 999,
        background: tint,
        color,
        fontSize: 13,
        fontWeight: 700,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        marginBottom: 16,
      }}
    >
      <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 22, color: ink }}>
        {children}
      </h2>
      {right}
    </div>
  );
}

// error stays visible with retry, never a fake empty page (figma note)
export function ErrorCard({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div style={{ ...cardStyle, background: "#FFE9E1", textAlign: "center", padding: 36 }}>
      <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 20, color: ink }}>
        This section could not load
      </p>
      <p style={{ fontSize: 14.5, color: muted, marginTop: 8 }}>{message}</p>
      <button type="button" onClick={onRetry} style={{ ...primaryBtn, marginTop: 20 }}>
        Retry
      </button>
    </div>
  );
}
