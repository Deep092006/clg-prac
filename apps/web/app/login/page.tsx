"use client";

// design: Figma C9iqTiL0RBOEsWF3B9umkZ "08 Hi-fi — Auth"
// login desktop 94:886, mobile 94:953 — values from node data
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signinSchema, SigninInput } from "@placepath/shared";
import { useAuth, roleHome } from "@/lib/auth";
import { apiError } from "@/lib/api";
import { FieldError } from "@/components/ui";

const fredoka = "var(--font-fredoka), sans-serif";
const clay =
  "inset 6px 6px 12px rgba(255,255,255,0.7), inset -6px -6px 12px rgba(43,33,69,0.08), 12px 16px 24px rgba(90,70,180,0.18)";

// small round icon inside an input, like the Figma frames
function InputIcon({ children }: { children: string }) {
  return (
    <span
      aria-hidden="true"
      style={{
        position: "absolute",
        left: 12,
        top: "50%",
        transform: "translateY(-50%)",
        width: 36,
        height: 36,
        borderRadius: 999,
        background: "#F1EDFF",
        color: "#655691",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 16,
        pointerEvents: "none",
      }}
    >
      {children}
    </span>
  );
}

// soft notice card: butter for session, peach for errors
function Notice({
  icon,
  title,
  body,
  tone,
}: {
  icon: string;
  title: string;
  body: string;
  tone: "butter" | "peach";
}) {
  const bg = tone === "butter" ? "#FFF6DE" : "#FFE9E1";
  const ink = tone === "butter" ? "#6B4E00" : "#7A2E14";
  return (
    <div
      role={tone === "peach" ? "alert" : "status"}
      style={{
        display: "flex",
        gap: 14,
        alignItems: "center",
        borderRadius: 24,
        background: bg,
        padding: "16px 18px",
        boxShadow: clay,
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: 44,
          height: 44,
          flexShrink: 0,
          borderRadius: 999,
          background: "#FFFFFF",
          color: ink,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 20,
          fontWeight: 700,
        }}
      >
        {icon}
      </span>
      <span>
        <span style={{ display: "block", fontSize: 14.5, fontWeight: 700, color: ink }}>
          {title}
        </span>
        <span style={{ display: "block", fontSize: 13, lineHeight: 1.45, color: ink }}>
          {body}
        </span>
      </span>
    </div>
  );
}

function LoginForm() {
  const { login } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState("");
  const [demoBusy, setDemoBusy] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // bounced here by an expired session: explain it, unsaved work is kept
  const sessionExpired = params.get("reason") === "session";

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<SigninInput>({ resolver: zodResolver(signinSchema) });

  // demo rows fill the form on tap, so trying a scenario is one click
  function fillDemo(email: string, password: string) {
    setValue("email", email, { shouldValidate: true });
    setValue("password", password, { shouldValidate: true });
    setError("");
  }

  // one tap demo login, one account per role
  async function demoLogin(role: string, email: string, password: string) {
    fillDemo(email, password);
    setDemoBusy(role);
    try {
      const user = await login(email, password);
      router.push(roleHome(user.role));
    } catch (err) {
      setError(apiError(err));
      setDemoBusy("");
    }
  }

  async function onSubmit(data: SigninInput) {
    setError("");
    try {
      const user = await login(data.email, data.password);
      router.push(roleHome(user.role));
    } catch (err) {
      setError(apiError(err));
    }
  }

  const labelStyle = {
    display: "block",
    fontSize: 14,
    fontWeight: 700,
    color: "#2B2145",
    marginBottom: 8,
  } as const;
  const hintStyle = { marginTop: 8, fontSize: 12.5, color: "#655691" } as const;

  return (
    <div
      className="auth-figma"
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(340px 340px at 108% -60px, rgba(201,184,255,0.55), transparent 70%), radial-gradient(320px 320px at -80px 108%, rgba(255,181,158,0.5), transparent 70%), radial-gradient(240px 240px at 104% 104%, rgba(155,232,200,0.45), transparent 70%), #F3F0FF",
        color: "#2B2145",
        fontFamily: "var(--font-outfit), sans-serif",
        padding: "32px 24px 48px",
      }}
    >
      <style>{`
        .auth-figma .figma-input {
          width: 100%;
          height: 56px;
          border: 2px solid #7E6CC4;
          border-radius: 18px;
          padding: 0 14px 0 58px;
          font-size: 15px;
          color: #2B2145;
          background: #FFFFFF;
          outline: none;
          box-shadow: inset 3px 3px 6px rgba(43,33,69,0.05), 8px 10px 18px rgba(90,70,180,0.12);
        }
        .auth-figma .figma-input::placeholder { color: #655691; opacity: 0.8; }
        .auth-figma .figma-input:focus {
          border-color: #6A45E8;
          box-shadow: 0 0 0 4px rgba(106,69,232,0.18);
        }
        .auth-figma .figma-btn {
          width: 100%;
          height: 56px;
          border: none;
          border-radius: 999px;
          background: #6A45E8;
          color: #FFFFFF;
          font-family: ${fredoka};
          font-weight: 600;
          font-size: 16px;
          cursor: pointer;
          box-shadow: inset 6px 6px 12px rgba(255,255,255,0.35), inset -6px -6px 12px rgba(0,0,0,0.18), 12px 16px 24px rgba(90,70,180,0.28);
          transition: transform .18s cubic-bezier(0.34,1.56,0.64,1);
        }
        .auth-figma .figma-btn:hover:not(:disabled) { transform: translateY(-2px); }
        .auth-figma .figma-btn:active:not(:disabled) { transform: scale(.97); }
        .auth-figma .figma-btn:disabled { opacity: .6; cursor: wait; }
        .auth-figma button:focus-visible, .auth-figma a:focus-visible {
          outline: 3px solid #6A45E8;
          outline-offset: 2px;
        }
        @media (prefers-reduced-motion: reduce) {
          .auth-figma .figma-btn { transition: none; }
        }
      `}</style>

      {/* logo row */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, maxWidth: 1312, margin: "0 auto" }}>
        <span
          aria-hidden="true"
          style={{
            width: 48,
            height: 48,
            borderRadius: 999,
            background: "radial-gradient(circle at 32% 26%, #C4B0FF, #7C5CFC 55%, #5F3FE0)",
            color: "#FFFFFF",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: fredoka,
            fontSize: 24,
            boxShadow: clay,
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

      <div
        className="mx-auto grid w-full max-w-[1312px] items-start gap-10 lg:grid-cols-[560px_560px] lg:justify-between"
        style={{ marginTop: 40 }}
      >
        {/* left story panel, desktop only like the frame */}
        <section className="hidden lg:block" style={{ paddingTop: 48 }}>
          <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 44, lineHeight: 1.15, maxWidth: 560 }}>
            Welcome back to
            <br />
            your next move.
          </h2>
          <p style={{ marginTop: 20, fontSize: 16, lineHeight: 1.55, color: "#655691", maxWidth: 520 }}>
            Pick up exactly where you left off — applications, rounds and deadlines, all in one calm place.
          </p>

          <div style={{ marginTop: 50, borderRadius: 36, background: "#FFFFFF", padding: "32px 36px", boxShadow: clay }}>
            <h3 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 20 }}>Where you left off</h3>
            <div style={{ position: "relative", marginTop: 36, display: "grid", gridTemplateColumns: "repeat(4, 1fr)" }}>
              <span
                aria-hidden="true"
                style={{ position: "absolute", left: "12%", right: "12%", top: 27, height: 12, borderRadius: 999, background: "#F1EDFF" }}
              />
              {[
                ["✓", "Profile", "Complete", "radial-gradient(circle at 32% 26%, #C9F5E0, #5FD3A5 55%, #2FA97C)", 56],
                ["2", "Applied", "2 drives", "radial-gradient(circle at 32% 26%, #C4B0FF, #7C5CFC 55%, #5F3FE0)", 56],
                ["1", "In rounds", "1 live", "radial-gradient(circle at 32% 26%, #C4B0FF, #7C5CFC 55%, #5F3FE0)", 66],
                ["○", "Offer", "0 yet — next", "#F1EDFF", 56],
              ].map(([mark, name, sub, bg, size]) => (
                <span key={name as string} style={{ position: "relative", textAlign: "center" }}>
                  <span
                    aria-hidden="true"
                    style={{
                      margin: "0 auto",
                      width: size as number,
                      height: size as number,
                      borderRadius: 999,
                      background: bg as string,
                      color: name === "Offer" ? "#655691" : "#FFFFFF",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: fredoka,
                      fontWeight: 600,
                      fontSize: 22,
                      boxShadow: clay,
                    }}
                  >
                    {mark}
                  </span>
                  <span style={{ display: "block", marginTop: 14, fontFamily: fredoka, fontWeight: 600, fontSize: 15 }}>
                    {name}
                  </span>
                  <span style={{ display: "block", fontSize: 12, color: "#655691" }}>{sub}</span>
                </span>
              ))}
            </div>
            <p style={{ marginTop: 30, fontSize: 13.5, color: "#655691" }}>
              NovaSoft closes Sat 26 Dec · PixelWorks technical round Wed 23 Dec.
            </p>
          </div>

          <ul style={{ marginTop: 50, display: "grid", gap: 20, fontSize: 14.5, fontWeight: 600, listStyle: "none", padding: 0 }}>
            <li>✓&nbsp;&nbsp;Session timeouts are explained, never silent</li>
            <li>✓&nbsp;&nbsp;Unsaved work is kept when you sign back in</li>
          </ul>
        </section>

        {/* form card */}
        <section
          style={{
            borderRadius: 36,
            background: "#FFFFFF",
            padding: "40px 28px 36px",
            boxShadow: clay,
          }}
          className="lg:p-[52px_64px_48px]"
        >
          <h1 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 34, lineHeight: 1.2 }}>Welcome back</h1>
          <p style={{ marginTop: 6, fontSize: 15, color: "#655691" }}>Log in to your PlacePath account</p>

          <form onSubmit={handleSubmit(onSubmit)} style={{ marginTop: 26, display: "grid", gap: 22 }}>
            {sessionExpired && (
              <Notice
                icon="◷"
                title="Your session timed out"
                body="Sign in again to continue — your unsaved work is kept."
                tone="butter"
              />
            )}

            <div>
              <label htmlFor="email" style={labelStyle}>
                Email
              </label>
              <div style={{ position: "relative" }}>
                <InputIcon>✉</InputIcon>
                <input
                  className="figma-input"
                  type="email"
                  placeholder="you@college.edu"
                  autoComplete="email"
                  inputMode="email"
                  id="email"
                  aria-invalid={errors.email ? true : undefined}
                  aria-describedby={errors.email ? "email-error" : "email-hint"}
                  {...register("email")}
                />
              </div>
              {errors.email ? (
                <FieldError id="email-error" message="Enter a valid email address" />
              ) : (
                <p id="email-hint" style={hintStyle}>
                  Use the email you signed up with.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="password" style={labelStyle}>
                Password
              </label>
              <div style={{ position: "relative" }}>
                <InputIcon>◉</InputIcon>
                <input
                  className="figma-input"
                  type={showPassword ? "text" : "password"}
                  placeholder="Your password"
                  autoComplete="current-password"
                  style={{ paddingRight: 76 }}
                  id="password"
                  aria-invalid={errors.password ? true : undefined}
                  aria-describedby={errors.password ? "password-error" : undefined}
                  {...register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  style={{
                    position: "absolute",
                    right: 8,
                    top: "50%",
                    transform: "translateY(-50%)",
                    minHeight: 44,
                    padding: "0 12px",
                    border: "none",
                    background: "none",
                    cursor: "pointer",
                    fontSize: 13,
                    fontWeight: 700,
                    color: "#5F3FE0",
                  }}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
              <FieldError
                id="password-error"
                message={errors.password ? "Enter your password" : undefined}
              />
            </div>

            {error && (
              <Notice
                icon="!"
                title={
                  error.toLowerCase().includes("invalid")
                    ? "That password doesn't match this email"
                    : "Login did not work"
                }
                body={
                  error.toLowerCase().includes("invalid")
                    ? "Check Caps Lock and try again, or reset your password below."
                    : error
                }
                tone="peach"
              />
            )}

            <button className="figma-btn" disabled={isSubmitting || demoBusy !== ""}>
              {isSubmitting ? "Logging in…" : "Log in  →"}
            </button>

            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14.5 }}>
              <Link
                href="/forgot-password"
                className="inline-flex items-center hover:underline"
                style={{ minHeight: 44, color: "#5F3FE0", fontWeight: 700 }}
              >
                Forgot password?
              </Link>
              <Link
                href="/signup"
                className="inline-flex items-center hover:underline"
                style={{ minHeight: 44, color: "#5F3FE0", fontWeight: 700 }}
              >
                Create account
              </Link>
            </div>
          </form>

          <div style={{ marginTop: 36, borderTop: "2px solid #EAE4FF", paddingTop: 18 }}>
            <p style={{ fontSize: 13, lineHeight: 1.55, color: "#655691" }}>
              After login you land on Home — your journey, deadlines and next move for today.
            </p>
          </div>

          {/* demo accounts: Deep asked to keep one-tap demo login on this page */}
          <div
            style={{
              marginTop: 24,
              borderRadius: 24,
              background: "#F1EDFF",
              padding: "18px 20px",
              boxShadow: clay,
            }}
          >
            <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 14.5 }}>Try a demo account</p>
            <div style={{ marginTop: 10, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {[
                ["Student", "student@demo.edu", "Student@1234"],
                ["Department", "dept@demo.edu", "Dept@1234"],
                ["Company", "hr@technova.demo", "Company@1234"],
                ["Admin", "admin@placepath.local", "Admin@1234"],
              ].map(([role, email, password]) => (
                <button
                  key={role}
                  type="button"
                  disabled={demoBusy !== ""}
                  onClick={() => demoLogin(role, email, password)}
                  style={{
                    minHeight: 44,
                    padding: "8px 12px",
                    borderRadius: 999,
                    background: "#FFFFFF",
                    border: "none",
                    cursor: demoBusy ? "wait" : "pointer",
                    fontSize: 13.5,
                    fontWeight: 700,
                    color: "#2B2145",
                    boxShadow: clay,
                  }}
                >
                  {demoBusy === role ? "Logging in…" : role}
                </button>
              ))}
            </div>
            <p style={{ marginTop: 16, fontFamily: fredoka, fontWeight: 600, fontSize: 14.5 }}>
              Demo students — password Student@1234
            </p>
            <div style={{ marginTop: 6, display: "grid" }}>
              {[
                ["student@demo.edu", "Placed, accepted offer"],
                ["fresh@demo.edu", "Fresh starter, no applications yet"],
                ["rounds@demo.edu", "In rounds, interviews going on"],
                ["offer@demo.edu", "Offer pending, decide accept/decline"],
              ].map(([email, label]) => (
                <button
                  key={email}
                  type="button"
                  onClick={() => fillDemo(email, "Student@1234")}
                  className="text-left hover:underline"
                  style={{
                    minHeight: 44,
                    padding: "8px",
                    borderRadius: 12,
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    fontSize: 13,
                    lineHeight: 1.45,
                    color: "#655691",
                  }}
                >
                  <span style={{ fontWeight: 700, color: "#2B2145" }}>{email}</span> — {label}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
