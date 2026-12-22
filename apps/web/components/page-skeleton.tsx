// clay page skeleton: shell/nav stays, content shape pehle se dikhta hai
export function PageSkeleton() {
  const bar = (width: string, height: number) =>
    ({
      width,
      height,
      borderRadius: 999,
      background: "#EAE4FF",
    }) as React.CSSProperties;

  return (
    <div role="status" aria-busy="true" aria-label="Loading" style={{ paddingTop: 8 }}>
      <span className="sr-only">Loading…</span>
      <div style={bar("220px", 34)} />
      <div style={{ ...bar("340px", 16), marginTop: 14, maxWidth: "80%" }} />
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          style={{
            background: "#FFFFFF",
            borderRadius: 32,
            padding: 24,
            marginTop: 20,
            boxShadow: "12px 16px 24px rgba(90,70,180,0.12)",
          }}
        >
          <div style={bar("45%", 22)} />
          <div style={{ ...bar("70%", 14), marginTop: 14 }} />
          <div style={{ ...bar("30%", 14), marginTop: 10 }} />
        </div>
      ))}
    </div>
  );
}
