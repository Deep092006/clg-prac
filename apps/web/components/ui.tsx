// shared small components: badges, headers, empty states
import { ReactNode } from "react";

// status pill with the right color
export function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    APPLIED: "bg-infosoft text-info",
    SHORTLISTED: "bg-accentsoft text-accent",
    IN_ROUNDS: "bg-warningsoft text-warning",
    OFFERED: "bg-warningsoft text-warning",
    ACCEPTED: "bg-successsoft text-success",
    DECLINED: "bg-dangersoft text-danger",
    REJECTED: "bg-dangersoft text-danger",
    WITHDRAWN: "bg-surface2 text-muted",
    PUBLISHED: "bg-successsoft text-success",
    DRAFT: "bg-surface2 text-muted",
    CLOSED: "bg-warningsoft text-warning",
    CANCELLED: "bg-dangersoft text-danger",
    ISSUED: "bg-warningsoft text-warning",
    EXPIRED: "bg-surface2 text-muted",
    REVOKED: "bg-dangersoft text-danger",
    VALID: "bg-successsoft text-success",
    IMPORTED: "bg-successsoft text-success",
    DUPLICATE: "bg-warningsoft text-warning",
    ERROR: "bg-dangersoft text-danger",
  };

  return (
    <span className={`badge ${colors[status] ?? "bg-surface2 text-muted"}`}>
      {status.replaceAll("_", " ")}
    </span>
  );
}

// eligible / not eligible pill
export function EligibleBadge({ eligible }: { eligible: boolean }) {
  return eligible ? (
    <span className="badge bg-successsoft text-success">Eligible</span>
  ) : (
    <span className="badge bg-dangersoft text-danger">Not eligible</span>
  );
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="card flex flex-col items-center py-14 text-center">
      <p className="text-lg font-semibold">{title}</p>
      {hint && <p className="mt-1 max-w-md text-sm text-muted">{hint}</p>}
    </div>
  );
}

export function Loading() {
  return (
    <div className="flex items-center justify-center py-20">
      <p className="text-sm text-muted">Loading…</p>
    </div>
  );
}

// role alert so screen readers announce the error as soon as it shows
export function FieldError({ message, id }: { message?: string; id?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1 text-xs text-danger">
      {message}
    </p>
  );
}

// htmlFor ties the label to its input, so clicks focus the field too
export function Label({
  children,
  htmlFor,
}: {
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium">
      {children}
    </label>
  );
}
