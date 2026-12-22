"use client";

// demo mode otp card: email is not live yet, so the api sends dev_otp and
// we show it here + in the browser console. once real email is configured
// the api stops sending dev_otp and this card never appears.
// (not in the Figma frames — Deep asked for it while email is console-only)
import { useEffect } from "react";
import { fredoka, Notice } from "@/components/auth-figma";

export function DevOtpCard({ code }: { code: string }) {
  useEffect(() => {
    if (code) console.log(`[PlacePath demo] Your OTP is ${code}`);
  }, [code]);

  if (!code) return null;

  return (
    <Notice
      icon="✉"
      tone="butter"
      title="Demo mode — email is not live yet"
      body={
        <>
          Your OTP is{" "}
          <strong
            style={{
              fontFamily: fredoka,
              fontSize: 22,
              letterSpacing: "0.3em",
              color: "#2B2145",
            }}
          >
            {code}
          </strong>{" "}
          — filled in below for you.
        </>
      }
    />
  );
}
