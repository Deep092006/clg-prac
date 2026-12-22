"use client";

// shared clay pieces for the two import pages (figma 05 Hi-fi — Admin)
// bulk students 94:3388/94:3557, round results 94:1662/94:1826
import { ReactNode } from "react";
import { Check, Download, Upload } from "lucide-react";
import {
  cardStyle,
  clayShadow,
  claySmallShadow,
  fredoka,
  ink,
  lavender,
  muted,
  primaryBtn,
  softBtn,
  violet,
} from "@/components/admin-clay";

export const danger = "#B42318";
export const peachBg = "#FDECEA";
export const mintBg = "#E4FAF0";
export const mintText = "#14532D";
export const butterBg = "#FFF6DE";
export const butterText = "#6B4E00";

// page heading with small breadcrumb, like the figma frames
export function ImportTitle({
  crumb,
  title,
  subtitle,
  action,
}: {
  crumb: string;
  title: string;
  subtitle: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3 lg:mb-6">
      <div className="min-w-0">
        <p
          className="hidden text-[11px] font-bold tracking-[0.14em] lg:block"
          style={{ color: muted }}
        >
          {crumb}
        </p>
        <h1
          className="text-[25px] leading-[1.15] lg:mt-1 lg:text-[32px]"
          style={{ fontFamily: fredoka, fontWeight: 600, color: ink }}
        >
          {title}
        </h1>
        <p className="mt-1 text-[13.5px] lg:text-[14.5px]" style={{ color: muted }}>
          {subtitle}
        </p>
      </div>
      {action}
    </div>
  );
}

// 1 Upload · 2 Preview · 3 Import — pill bar, current step violet
export function StepsBar({
  labels,
  current,
}: {
  labels: [string, string, string];
  current: 1 | 2 | 3;
}) {
  return (
    <div
      className="mb-4 flex items-center gap-2 px-4 py-3 lg:mb-5 lg:px-8 lg:py-4"
      style={{ ...cardStyle, borderRadius: 999, padding: undefined }}
    >
      {labels.map((label, i) => {
        const step = i + 1;
        const done = step < current;
        const active = step === current;
        return (
          <div key={label} className="flex min-w-0 flex-1 items-center gap-2 last:flex-none">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px] lg:h-11 lg:w-11 lg:text-[15px]"
              style={{
                fontFamily: fredoka,
                fontWeight: 600,
                background: done ? "#9BE8C8" : active ? violet : lavender,
                color: done ? mintText : active ? "#fff" : muted,
                boxShadow: claySmallShadow,
              }}
            >
              {done ? <Check size={16} strokeWidth={3} /> : step}
            </span>
            <span
              className="text-[12.5px] leading-tight lg:text-[15px]"
              style={{
                fontFamily: fredoka,
                fontWeight: 600,
                color: active || done ? ink : muted,
              }}
            >
              {label}
            </span>
            {step < 3 && (
              <span
                className="mx-1 hidden h-[3px] flex-1 rounded-full sm:block"
                style={{ background: done ? "#9BE8C8" : "#E2D9FF" }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

export function CountChip({
  value,
  label,
  bg,
  color,
}: {
  value: number;
  label: string;
  bg: string;
  color: string;
}) {
  return (
    <span
      className="inline-flex min-h-8 items-center rounded-full px-3.5 text-[13px] font-bold"
      style={{ background: bg, color }}
    >
      {value} {label}
    </span>
  );
}

export function StatusPill({ status }: { status: string }) {
  const s = status.toLowerCase();
  const style =
    s === "valid" || s === "imported" || s === "applied"
      ? { background: mintBg, color: mintText }
      : s === "duplicate"
        ? { background: butterBg, color: butterText }
        : { background: peachBg, color: danger };
  return (
    <span
      className="inline-flex min-h-8 items-center rounded-full px-3.5 text-[12.5px] font-bold capitalize"
      style={style}
    >
      {status}
    </span>
  );
}

// file picker buttons: template (soft) + choose/replace (soft, upload icon)
export function FileButtons({
  busy,
  hasFile,
  onTemplate,
  onFile,
  inputRef,
}: {
  busy: boolean;
  hasFile: boolean;
  onTemplate: () => void;
  onFile: (file: File) => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
}) {
  return (
    <div className="flex flex-wrap gap-3">
      <label
        className="inline-flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-[15px] sm:flex-none"
        style={{ ...softBtn, minHeight: 48 }}
      >
        <Upload size={18} />
        {busy ? "Checking file…" : hasFile ? "Replace file" : "Choose CSV or XLSX"}
        <input
          ref={inputRef}
          type="file"
          accept=".csv,.xlsx"
          className="hidden"
          onChange={(e) => {
            const chosen = e.target.files?.[0];
            if (chosen) onFile(chosen);
          }}
        />
      </label>
      <button
        type="button"
        onClick={onTemplate}
        className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full px-5 text-[15px] sm:flex-none"
        style={{ ...softBtn, minHeight: 48, background: "#fff" }}
      >
        <Download size={18} />
        {hasFile ? "Template" : "Download template"}
      </button>
    </div>
  );
}

// dashed drop area shown before a file is picked (tokens, no figma frame)
export function DropHint({ text }: { text: string }) {
  return (
    <div
      className="mt-4 rounded-[24px] px-5 py-6 text-center text-[13.5px]"
      style={{
        border: "2px dashed #C9BDF2",
        background: "#F8F5FF",
        color: muted,
      }}
    >
      {text}
    </div>
  );
}

export interface PreviewRowLike {
  row_number: number;
  status: string;
  message: string | null;
}

// rows that need fixing, peach panel like the mobile frames
export function RowsToFix<T extends PreviewRowLike>({
  rows,
  titleOf,
}: {
  rows: T[];
  titleOf: (row: T) => string;
}) {
  const bad = rows.filter((r) => r.status.toLowerCase() !== "valid");
  if (bad.length === 0) return null;
  return (
    <div
      className="mt-4 rounded-[28px] p-4 lg:hidden"
      style={{ background: "#FFF1EC", boxShadow: clayShadow }}
    >
      <h3
        className="text-[17px]"
        style={{ fontFamily: fredoka, fontWeight: 600, color: danger }}
      >
        Rows to fix
      </h3>
      <div className="mt-3 space-y-2.5">
        {bad.slice(0, 8).map((row) => (
          <div key={row.row_number} className="rounded-[18px] bg-white px-4 py-3">
            <p className="text-[14px] font-bold" style={{ color: ink }}>
              Row {row.row_number} · {titleOf(row)}
            </p>
            <p className="mt-0.5 text-[13px]" style={{ color: muted }}>
              {row.message ?? row.status}
            </p>
          </div>
        ))}
        {bad.length > 8 && (
          <p className="px-1 text-[13px]" style={{ color: muted }}>
            + {bad.length - 8} more in the preview below
          </p>
        )}
      </div>
    </div>
  );
}

// big confirm bar at the bottom of the preview
export function ConfirmBar({
  title,
  text,
  note,
  noteColor,
  tint,
  children,
}: {
  title: string;
  text: string;
  note?: string;
  noteColor?: string;
  tint?: string;
  children: ReactNode;
}) {
  return (
    <div
      className="mt-4 rounded-[28px] p-5 lg:mt-5 lg:rounded-[32px] lg:p-6"
      style={{ background: tint ?? "#fff", boxShadow: clayShadow, color: ink }}
    >
      <div className="flex flex-wrap items-center gap-4">
        <div className="min-w-[240px] flex-1">
          <h3
            className="text-[18px] lg:text-[20px]"
            style={{ fontFamily: fredoka, fontWeight: 600 }}
          >
            {title}
          </h3>
          <p className="mt-1 text-[13.5px] leading-relaxed" style={{ color: muted }}>
            {text}
          </p>
        </div>
        <div className="flex w-full flex-wrap gap-3 sm:w-auto">{children}</div>
      </div>
      {note && (
        <p
          className="mt-3 text-[12.5px] font-semibold"
          style={{ color: noteColor ?? danger }}
        >
          {note}
        </p>
      )}
    </div>
  );
}

export const confirmPrimary = {
  ...primaryBtn,
  minHeight: 52,
  flex: "1 1 auto",
} as const;

export const confirmSoft = {
  ...softBtn,
  minHeight: 52,
  background: "#fff",
  flex: "1 1 auto",
} as const;
