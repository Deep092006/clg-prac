"use client";

// design: Figma C9iqTiL0RBOEsWF3B9umkZ "08 Hi-fi — Auth"
// signup desktop 94:994, mobile 94:1057 — values from node data
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signupSchema, SignupInput } from "@placepath/shared";
import { post, apiError } from "@/lib/api";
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

export default function SignupPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<SignupInput>({ resolver: zodResolver(signupSchema) });

  // live password checks, green ticks like the frame
  const password = watch("password") || "";
  const longEnough = password.length >= 8;
  const letterAndNumber = /[A-Za-z]/.test(password) && /[0-9]/.test(password);

  async function onSubmit(data: SignupInput) {
    setError("");
    try {
      // single college, so no college code goes from signup
      const res = await post<{ dev_otp?: string }>("/auth/signup", data);
      // demo mode: carry the code to the verify page so the card shows
      // on first load, not only after Resend. sessionStorage, not the
      // url, so the code never sits in browser history.
      if (res.dev_otp) {
        try { sessionStorage.setItem(`pp-dev-otp:${data.email}`, res.dev_otp); } catch {}
      }
      router.push(`/verify-otp?email=${encodeURIComponent(data.email)}`);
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

  // one field block: label, icon input, hint or error
  function field(
    id: "full_name" | "email",
    label: string,
    icon: string,
    placeholder: string,
    hint: string,
    errorMessage: string,
    extra: Record<string, string> = {},
  ) {
    const hasError = Boolean(errors[id]);
    return (
      <div>
        <label htmlFor={id} style={labelStyle}>
          {label}
        </label>
        <div style={{ position: "relative" }}>
          <InputIcon>{icon}</InputIcon>
          <input
            className="figma-input"
            id={id}
            placeholder={placeholder}
            aria-invalid={hasError ? true : undefined}
            aria-describedby={hasError ? `${id}-error` : `${id}-hint`}
            {...extra}
            {...register(id)}
          />
        </div>
        {hasError ? (
          <FieldError id={`${id}-error`} message={errorMessage} />
        ) : (
          <p id={`${id}-hint`} style={hintStyle}>
            {hint}
          </p>
        )}
      </div>
    );
  }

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
        .auth-figma button:focus-visible, .auth-figma a:focus-visible, .auth-figma input[type="checkbox"]:focus-visible {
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

      {/* mobile title sits above the card, like the mobile frame */}
      <div className="lg:hidden" style={{ maxWidth: 560, margin: "28px auto 0" }}>
        <h1 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 32, lineHeight: 1.2 }}>
          Create your account
        </h1>
        <p style={{ marginTop: 6, fontSize: 15, lineHeight: 1.5, color: "#655691" }}>
          Next step: verify your email.
        </p>
      </div>

      <div
        className="mx-auto grid w-full max-w-[1312px] items-start gap-10 lg:grid-cols-[560px_640px] lg:justify-between"
        style={{ marginTop: 28 }}
      >
        {/* left steps panel, desktop only like the frame */}
        <section className="hidden lg:block" style={{ paddingTop: 40 }}>
          <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 44, lineHeight: 1.15, maxWidth: 560 }}>
            Start your
            <br />
            placement journey.
          </h2>
          <p style={{ marginTop: 20, fontSize: 16, lineHeight: 1.55, color: "#655691", maxWidth: 520 }}>
            One account for drives, applications, preparation and offers — set up in about two minutes.
          </p>

          <div style={{ marginTop: 44, display: "grid", gap: 20 }}>
            {[
              ["1", "Create account", "Name + email + password.", true],
              ["2", "Verify your email", "We send a 6-digit code — that is the very next step.", false],
              ["3", "Complete your profile", "Then eligibility for every drive is explained in plain words.", false],
            ].map(([num, title, body, active]) => (
              <div
                key={num as string}
                style={{
                  display: "flex",
                  gap: 24,
                  alignItems: "center",
                  borderRadius: 36,
                  background: "#FFFFFF",
                  padding: "28px 32px",
                  boxShadow: clay,
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: 48,
                    height: 48,
                    flexShrink: 0,
                    borderRadius: 999,
                    background: active
                      ? "radial-gradient(circle at 32% 26%, #C4B0FF, #7C5CFC 55%, #5F3FE0)"
                      : "#F1EDFF",
                    color: active ? "#FFFFFF" : "#5F3FE0",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: fredoka,
                    fontWeight: 600,
                    fontSize: 18,
                    boxShadow: clay,
                  }}
                >
                  {num}
                </span>
                <span>
                  <span style={{ display: "block", fontFamily: fredoka, fontWeight: 600, fontSize: 17 }}>
                    {title}
                  </span>
                  <span style={{ display: "block", marginTop: 4, fontSize: 13.5, color: "#655691" }}>{body}</span>
                </span>
              </div>
            ))}
          </div>

          <p style={{ marginTop: 36, fontSize: 14, fontWeight: 600 }}>
            Your profile is shared with a company only after you agree, drive by drive.
          </p>
        </section>

        {/* form card */}
        <section
          style={{
            borderRadius: 36,
            background: "#FFFFFF",
            padding: "32px 28px 36px",
            boxShadow: clay,
            width: "100%",
            maxWidth: 560,
            margin: "0 auto",
          }}
          className="lg:max-w-none lg:p-[44px_60px_48px]"
        >
          <div className="hidden lg:block">
            <h1 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 32, lineHeight: 1.2 }}>
              Create your account
            </h1>
            <p style={{ marginTop: 6, fontSize: 15, color: "#655691" }}>
              Students sign up here
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} style={{ marginTop: 24, display: "grid", gap: 22 }}>
            {field(
              "full_name",
              "Full name",
              "◎",
              "Your full name",
              "As it should appear on applications.",
              "Enter your full name",
              { autoComplete: "name" },
            )}
            {field(
              "email",
              "Email",
              "✉",
              "you@college.edu",
              "We will email a 6-digit verification code to this address next.",
              "Enter a valid email address",
              { type: "email", autoComplete: "email", inputMode: "email" },
            )}

            <div>
              <label htmlFor="password" style={labelStyle}>
                Password
              </label>
              <div style={{ position: "relative" }}>
                <InputIcon>◉</InputIcon>
                <input
                  className="figma-input"
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Your password"
                  autoComplete="new-password"
                  style={{ paddingRight: 76 }}
                  aria-invalid={errors.password ? true : undefined}
                  aria-describedby={errors.password ? "password-error" : "password-rules"}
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
              {errors.password ? (
                <FieldError id="password-error" message="Password must be at least 8 characters" />
              ) : (
                <p id="password-rules" style={{ marginTop: 10, fontSize: 13, display: "flex", gap: 22, flexWrap: "wrap" }}>
                  <span style={{ color: longEnough ? "#14532D" : "#655691", fontWeight: longEnough ? 700 : 400 }}>
                    {longEnough ? "✓" : "○"} At least 8 characters
                  </span>
                  <span style={{ color: letterAndNumber ? "#14532D" : "#655691", fontWeight: letterAndNumber ? 700 : 400 }}>
                    {letterAndNumber ? "✓" : "○"} A letter and a number
                  </span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="accept_terms"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  minHeight: 44,
                  cursor: "pointer",
                  fontSize: 14.5,
                }}
              >
                <input
                  id="accept_terms"
                  type="checkbox"
                  style={{ width: 28, height: 28, accentColor: "#6A45E8", flexShrink: 0, cursor: "pointer" }}
                  aria-invalid={errors.accept_terms ? true : undefined}
                  aria-describedby={errors.accept_terms ? "accept_terms-error" : undefined}
                  {...register("accept_terms")}
                />
                <span>I accept the Terms and Privacy Policy</span>
              </label>
              <FieldError
                id="accept_terms-error"
                message={
                  errors.accept_terms
                    ? "Please accept the Terms and Privacy Policy to continue"
                    : undefined
                }
              />
            </div>

            {error && (
              <p
                role="alert"
                style={{
                  borderRadius: 24,
                  background: "#FFE9E1",
                  color: "#7A2E14",
                  padding: "16px 18px",
                  fontSize: 13.5,
                  lineHeight: 1.5,
                  boxShadow: clay,
                }}
              >
                {error}
              </p>
            )}

            <button className="figma-btn" disabled={isSubmitting}>
              {isSubmitting ? "Creating your account…" : "Create account  →  verify email"}
            </button>

            <p style={{ textAlign: "center", fontSize: 14.5, color: "#655691" }}>
              Already have an account?{" "}
              <Link
                href="/login"
                className="inline-flex items-center hover:underline"
                style={{ minHeight: 44, color: "#5F3FE0", fontWeight: 700 }}
              >
                Log in
              </Link>
            </p>

            <p style={{ textAlign: "center", fontSize: 12.5, lineHeight: 1.55, color: "#655691" }}>
              If this email is already registered, we will say so and point you to Log in — no duplicate
              account is created.
            </p>
          </form>
        </section>
      </div>
    </div>
  );
}
