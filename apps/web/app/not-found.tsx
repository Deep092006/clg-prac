// styled 404: clay card, ghar wapas jaane ka saaf rasta
import Link from "next/link";

export default function NotFound() {
  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#F3F0FF",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
        color: "#2B2145",
      }}
    >
      <section
        style={{
          background: "#FFFFFF",
          borderRadius: 36,
          boxShadow:
            "inset 6px 6px 12px rgba(255,255,255,0.7), inset -6px -6px 12px rgba(43,33,69,0.08), 12px 16px 24px rgba(90,70,180,0.18)",
          padding: "44px 36px",
          textAlign: "center",
          maxWidth: 460,
          width: "100%",
        }}
      >
        <span
          aria-hidden
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: 64,
            height: 64,
            borderRadius: "50%",
            background:
              "radial-gradient(circle at 32% 26%, #C4B0FF, #7C5CFC 55%, #5F3FE0)",
            color: "#FFFFFF",
            fontFamily: "var(--font-fredoka), sans-serif",
            fontWeight: 600,
            fontSize: 28,
          }}
        >
          P
        </span>
        <h1
          style={{
            fontFamily: "var(--font-fredoka), sans-serif",
            fontWeight: 600,
            fontSize: 30,
            marginTop: 20,
          }}
        >
          This page wandered off
        </h1>
        <p style={{ fontSize: 15, color: "#655691", lineHeight: 1.6, marginTop: 10 }}>
          The link may be old, or the page moved. Your applications and offers
          are safe — head back home and pick up where you left off.
        </p>
        <Link
          href="/"
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            minHeight: 52,
            padding: "0 32px",
            marginTop: 26,
            borderRadius: 999,
            background: "#6A45E8",
            color: "#FFFFFF",
            fontFamily: "var(--font-fredoka), sans-serif",
            fontWeight: 600,
            fontSize: 16,
            textDecoration: "none",
            boxShadow: "8px 10px 18px rgba(90,70,180,0.28)",
          }}
        >
          Back to home
        </Link>
      </section>
    </main>
  );
}
