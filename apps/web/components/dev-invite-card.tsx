"use client";

// demo mode invite card: email is not live yet, so the api returns
// dev_invite_link and the inviter copies it from here. once real email
// is configured the api stops sending it and this card never appears.
import { useState } from "react";

export function DevInviteCard({
  link,
  email,
  onDismiss,
}: {
  link: string;
  email: string;
  onDismiss: () => void;
}) {
  const [copied, setCopied] = useState(false);
  if (!link) return null;

  const full =
    typeof window !== "undefined" && link.startsWith("/")
      ? `${window.location.origin}${link}`
      : link;

  async function copy() {
    try {
      await navigator.clipboard.writeText(full);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard blocked: the link text below is still selectable
    }
  }

  return (
    <div
      role="status"
      style={{
        borderRadius: 24,
        background: "#FFF6DE",
        border: "1.5px solid #E8C96A",
        padding: "16px 18px",
        marginTop: 16,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
        <p style={{ fontSize: 14, fontWeight: 700, color: "#6B4E00" }}>
          ✉ Demo mode — email is not live yet
        </p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss invite link"
          style={{
            border: "none",
            background: "none",
            cursor: "pointer",
            fontSize: 16,
            color: "#6B4E00",
            lineHeight: 1,
          }}
        >
          ✕
        </button>
      </div>
      <p style={{ fontSize: 13.5, color: "#6B4E00", marginTop: 6, lineHeight: 1.5 }}>
        Share this invite link with {email}. They open it, set a password, and
        land on their dashboard. Link expires in 7 days.
      </p>
      <p
        style={{
          fontSize: 12.5,
          color: "#2B2145",
          background: "#FFFFFF",
          borderRadius: 14,
          padding: "10px 12px",
          marginTop: 10,
          wordBreak: "break-all",
          userSelect: "all",
        }}
      >
        {full}
      </p>
      <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
        <button
          type="button"
          onClick={copy}
          style={{
            minHeight: 44,
            padding: "0 20px",
            borderRadius: 999,
            border: "none",
            background: "#6A45E8",
            color: "#FFFFFF",
            fontWeight: 700,
            fontSize: 14,
            cursor: "pointer",
          }}
        >
          {copied ? "✓ Copied" : "Copy link"}
        </button>
        <a
          href={full}
          target="_blank"
          rel="noreferrer"
          style={{
            minHeight: 44,
            padding: "0 20px",
            borderRadius: 999,
            background: "#FFFFFF",
            color: "#5F3FE0",
            fontWeight: 700,
            fontSize: 14,
            display: "inline-flex",
            alignItems: "center",
            textDecoration: "none",
          }}
        >
          Open link
        </a>
      </div>
    </div>
  );
}
