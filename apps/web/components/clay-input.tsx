"use client";

// clay text input: same box as the auth pages — white fill, violet border,
// radius 18, 14px side padding (Deep lock). Astryx TextInput rendered
// unstyled on profile, values floating with no box.
import { useId, useState } from "react";

export function ClayInput({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  inputMode,
  isDisabled = false,
  id: givenId,
}: {
  label: string;
  value: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  type?: string;
  inputMode?: "numeric" | "decimal" | "tel" | "email" | "url";
  isDisabled?: boolean;
  id?: string;
}) {
  const autoId = useId();
  const id = givenId ?? autoId;
  const [focused, setFocused] = useState(false);
  return (
    <div style={{ minWidth: 0 }}>
      <label
        htmlFor={id}
        style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#655691", marginBottom: 8 }}
      >
        {label}
      </label>
      <input
        id={id}
        type={type}
        inputMode={inputMode}
        value={value}
        placeholder={placeholder}
        disabled={isDisabled}
        onChange={(e) => onChange?.(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          width: "100%",
          height: 52,
          boxSizing: "border-box",
          border: `1.5px solid ${focused ? "#6A45E8" : "#7E6CC4"}`,
          borderRadius: 18,
          padding: "0 14px",
          fontSize: 15,
          fontFamily: "var(--font-fredoka), sans-serif",
          fontWeight: 600,
          color: isDisabled ? "#655691" : "#2B2145",
          background: isDisabled ? "#F1EDFF" : "#FFFFFF",
          outline: "none",
          boxShadow: focused
            ? "0 0 0 4px rgba(106,69,232,0.25)"
            : "inset 3px 3px 6px rgba(255,255,255,0.7), inset -3px -3px 6px rgba(43,33,69,0.08), 4px 6px 10px rgba(90,70,180,0.16)",
          transition: "border-color .15s ease, box-shadow .15s ease",
        }}
      />
    </div>
  );
}
