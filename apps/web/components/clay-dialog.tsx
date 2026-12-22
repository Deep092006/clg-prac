// shared clay confirm dialog: scrim + puffy card, same everywhere
"use client";

import { ReactNode } from "react";

const fredoka = "var(--font-fredoka), sans-serif";

export function ClayDialog({
  title,
  children,
  cancelLabel = "Cancel",
  confirmLabel,
  danger = false,
  busy = false,
  confirmDisabled = false,
  onCancel,
  onConfirm,
}: {
  title: string;
  children: ReactNode;
  cancelLabel?: string;
  confirmLabel: string;
  danger?: boolean;
  busy?: boolean;
  confirmDisabled?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const disabled = busy || confirmDisabled;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(43,33,69,0.45)", padding: 20 }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={() => !busy && onCancel()}
    >
      <div
        style={{
          background: "#FFFFFF",
          borderRadius: 32,
          boxShadow:
            "inset 6px 6px 12px rgba(255,255,255,0.35), inset -6px -6px 12px rgba(0,0,0,0.18), 12px 16px 24px rgba(90,70,180,0.28)",
          width: "100%",
          maxWidth: 460,
          padding: 24,
          maxHeight: "calc(100dvh - 40px)",
          overflowY: "auto",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2
          style={{
            fontFamily: fredoka,
            fontWeight: 600,
            fontSize: 24,
            lineHeight: 1.2,
            color: "#2B2145",
            margin: 0,
          }}
        >
          {title}
        </h2>
        <div
          style={{
            fontSize: 15,
            lineHeight: 1.55,
            color: "#655691",
            marginTop: 10,
          }}
        >
          {children}
        </div>
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            style={{
              flex: 1,
              minHeight: 52,
              padding: "12px 20px",
              borderRadius: 999,
              border: "none",
              background: "#FFFFFF",
              boxShadow:
                "inset 6px 6px 12px rgba(255,255,255,0.7), inset -6px -6px 12px rgba(43,33,69,0.08), 12px 16px 24px rgba(90,70,180,0.18)",
              fontFamily: fredoka,
              fontWeight: 600,
              fontSize: 16,
              color: "#2B2145",
              cursor: busy ? "not-allowed" : "pointer",
            }}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={disabled}
            style={{
              flex: 1,
              minHeight: 52,
              padding: "12px 20px",
              borderRadius: 999,
              border: "none",
              background: disabled
                ? "#E4DEF7"
                : danger
                  ? "#B34A00"
                  : "#6A45E8",
              color: disabled ? "#6B5CA5" : "#FFFFFF",
              fontFamily: fredoka,
              fontWeight: 600,
              fontSize: 16,
              cursor: disabled ? "not-allowed" : "pointer",
              boxShadow: disabled
                ? "none"
                : "0 8px 18px rgba(106,69,232,0.35)",
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
