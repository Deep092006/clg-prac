"use client";

// clay dropdown: native select options look off-brand when they open,
// so the list is ours too — same puffy white card, violet active row
import { CSSProperties, useEffect, useId, useRef, useState } from "react";

const C = {
  ink: "#2B2145",
  muted: "#655691",
  violet: "#6A45E8",
  violetDeep: "#5F3FE0",
  lavenderPale: "#F1EDFF",
  white: "#FFFFFF",
};
const fredoka = "var(--font-fredoka), sans-serif";

export interface ClayOption {
  value: string;
  label: string;
}

export function ClaySelect({
  label,
  isLabelHidden = false,
  placeholder = "Select",
  value,
  options,
  onChange,
  width,
  pill = false,
  ariaLabel,
}: {
  label?: string;
  isLabelHidden?: boolean;
  placeholder?: string;
  value?: string;
  options: ClayOption[];
  onChange: (value: string) => void;
  width?: number | string;
  pill?: boolean;
  ariaLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  // list flips up when the screen bottom is too close, height fits the space
  const [drop, setDrop] = useState<{ up: boolean; maxHeight: number }>({ up: false, maxHeight: 320 });
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const selected = options.find((o) => o.value === value);

  // close on outside tap or escape
  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function openList() {
    const i = options.findIndex((o) => o.value === value);
    setHighlight(i >= 0 ? i : 0);
    const rect = rootRef.current?.getBoundingClientRect();
    if (rect) {
      const below = window.innerHeight - rect.bottom - 16;
      const above = rect.top - 16;
      const up = below < 260 && above > below;
      setDrop({ up, maxHeight: Math.max(160, Math.min(320, up ? above : below)) });
    }
    setOpen(true);
  }

  function pick(o: ClayOption) {
    onChange(o.value);
    setOpen(false);
  }

  function onButtonKey(e: React.KeyboardEvent) {
    if (!open && (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      openList();
      return;
    }
    if (!open) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlight((h) => Math.min(options.length - 1, h + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => Math.max(0, h - 1));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (options[highlight]) pick(options[highlight]);
    }
  }

  const buttonStyle: CSSProperties = {
    width: "100%",
    minHeight: 52,
    borderRadius: pill ? 999 : 18,
    background: C.white,
    border: `1.5px solid ${open ? C.violet : "#7E6CC4"}`,
    boxShadow:
      "inset 3px 3px 6px rgba(255,255,255,0.7), inset -3px -3px 6px rgba(43,33,69,0.08), 4px 6px 10px rgba(90,70,180,0.16)",
    padding: "0 44px 0 14px",
    fontFamily: fredoka,
    fontWeight: 600,
    fontSize: 15,
    color: selected ? C.ink : C.muted,
    cursor: "pointer",
    textAlign: "left",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  };

  return (
    <div ref={rootRef} style={{ position: "relative", width: width ?? "100%", maxWidth: "100%" }}>
      <style>{`.clay-select-list::-webkit-scrollbar{width:5px}.clay-select-list::-webkit-scrollbar-thumb{background:#C9BDF2;border-radius:999px}.clay-select-list::-webkit-scrollbar-track{background:transparent}`}</style>
      {label && !isLabelHidden && (
        <span style={{ display: "block", fontSize: 13, fontWeight: 700, color: C.muted, marginBottom: 8 }}>
          {label}
        </span>
      )}
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel ?? label}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onButtonKey}
        style={buttonStyle}
      >
        {selected ? selected.label : placeholder}
      </button>
      <span
        aria-hidden
        style={{
          position: "absolute",
          right: 16,
          bottom: 14,
          color: C.violetDeep,
          fontSize: 18,
          pointerEvents: "none",
          transform: open ? "rotate(180deg)" : "none",
          transition: "transform .18s ease",
        }}
      >
        ⌄
      </span>

      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={ariaLabel ?? label}
          className="clay-select-list"
          style={{
            position: "absolute",
            ...(drop.up ? { bottom: "calc(100% + 8px)" } : { top: "calc(100% + 8px)" }),
            left: 0,
            right: 0,
            zIndex: 90,
            margin: 0,
            padding: 8,
            listStyle: "none",
            background: C.white,
            borderRadius: 24,
            maxHeight: drop.maxHeight,
            overflowY: "auto",
            overscrollBehavior: "contain",
            scrollbarWidth: "thin",
            scrollbarColor: "#C9BDF2 transparent",
            boxShadow:
              "inset 6px 6px 12px rgba(255,255,255,0.7), inset -6px -6px 12px rgba(43,33,69,0.06), 12px 20px 32px rgba(90,70,180,0.28)",
          }}
        >
          {options.map((o, i) => {
            const active = o.value === value;
            return (
              <li key={o.value} role="option" aria-selected={active}>
                <button
                  type="button"
                  onClick={() => pick(o)}
                  onMouseEnter={() => setHighlight(i)}
                  style={{
                    width: "100%",
                    minHeight: 48,
                    border: "none",
                    borderRadius: 16,
                    padding: "10px 14px",
                    textAlign: "left",
                    cursor: "pointer",
                    fontFamily: fredoka,
                    fontWeight: 600,
                    fontSize: 15,
                    background: active ? C.violet : i === highlight ? C.lavenderPale : "transparent",
                    color: active ? "#FFFFFF" : C.ink,
                  }}
                >
                  {active ? "✓ " : ""}
                  {o.label}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
