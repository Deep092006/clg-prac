// astryx versions of the shared small components, used by student pages
"use client";

import { ReactNode } from "react";
import Link from "next/link";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Text } from "@astryxdesign/core/Text";

type BadgeVariant =
  | "neutral"
  | "info"
  | "success"
  | "warning"
  | "error"
  | "blue"
  | "purple";

// status pill with the right color
export function StatusBadge({ status }: { status: string }) {
  const variants: Record<string, BadgeVariant> = {
    APPLIED: "info",
    SHORTLISTED: "purple",
    IN_ROUNDS: "warning",
    OFFERED: "warning",
    ACCEPTED: "success",
    DECLINED: "error",
    REJECTED: "error",
    WITHDRAWN: "neutral",
    PUBLISHED: "success",
    DRAFT: "neutral",
    CLOSED: "warning",
    CANCELLED: "error",
    ISSUED: "warning",
    EXPIRED: "neutral",
    REVOKED: "error",
    VALID: "success",
    IMPORTED: "success",
    DUPLICATE: "warning",
    ERROR: "error",
  };

  return (
    <Badge
      variant={variants[status] ?? "neutral"}
      label={status.replaceAll("_", " ")}
    />
  );
}

// eligible / not eligible pill
export function EligibleBadge({ eligible }: { eligible: boolean }) {
  return eligible ? (
    <Badge variant="success" label="Eligible" />
  ) : (
    <Badge variant="error" label="Not eligible" />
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
        <Heading level={1}>{title}</Heading>
        {subtitle && (
          <Text type="supporting" color="secondary" display="block">
            {subtitle}
          </Text>
        )}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({
  title,
  hint,
  actionLabel,
  actionHref,
}: {
  title: string;
  hint?: string;
  actionLabel?: string;
  actionHref?: string;
}) {
  return (
    <Card padding={6}>
      <div className="flex flex-col items-center text-center">
        <Heading level={3}>{title}</Heading>
        {hint && (
          <Text type="supporting" color="secondary">
            {hint}
          </Text>
        )}
        {actionLabel && actionHref && (
          <div className="mt-4">
            <Button label={actionLabel} variant="primary" href={actionHref} as={Link} />
          </div>
        )}
      </div>
    </Card>
  );
}

export function Loading() {
  return (
    <div className="space-y-4" role="status" aria-busy="true" aria-label="Loading">
      <span className="sr-only">Loading…</span>
      <Skeleton height={36} width="35%" />
      <Skeleton height={160} />
      <Skeleton height={220} />
    </div>
  );
}

// load failed: say what failed, reassure, offer retry (clay error template)
// actionHref/actionLabel swap the retry button for a back link (not-found)
export function ErrorState({
  title,
  message,
  detail,
  onRetry,
  actionLabel,
  actionHref,
}: {
  title: string;
  message: string;
  detail?: string | null;
  onRetry?: () => void;
  actionLabel?: string;
  actionHref?: string;
}) {
  return (
    <section
      role="alert"
      style={{
        background: "#FFFFFF",
        borderRadius: 36,
        boxShadow:
          "inset 6px 6px 12px rgba(255,255,255,0.7), inset -6px -6px 12px rgba(43,33,69,0.08), 12px 16px 24px rgba(90,70,180,0.18)",
        padding: "40px 36px",
        textAlign: "center",
      }}
    >
      <p
        style={{
          fontFamily: "var(--font-fredoka), sans-serif",
          fontWeight: 600,
          fontSize: 22,
          color: "#2B2145",
        }}
      >
        {title}
      </p>

      <p
        style={{
          fontSize: 14.5,
          color: "#655691",
          marginTop: 8,
          lineHeight: 1.55,
          maxWidth: 480,
          marginInline: "auto",
        }}
      >
        {message}
      </p>

      {detail ? (
        <p
          style={{
            fontSize: 13,
            color: "#655691",
            marginTop: 6,
            lineHeight: 1.5,
            maxWidth: 480,
            marginInline: "auto",
          }}
        >
          {detail}
        </p>
      ) : null}

      <div style={{ marginTop: 20 }}>
        {/* plain clay pill: the astryx primary button rendered invisible here
            (transparent bg, white label), so the retry action uses explicit clay colors */}
        {actionHref && actionLabel ? (
          <Link
            href={actionHref}
            style={{
              display: "inline-flex",
              alignItems: "center",
              minHeight: 44,
              padding: "10px 26px",
              borderRadius: 999,
              background: "#6A45E8",
              color: "#FFFFFF",
              fontFamily: "var(--font-fredoka), sans-serif",
              fontWeight: 600,
              fontSize: 15,
              textDecoration: "none",
              boxShadow: "0 8px 18px rgba(106,69,232,0.35)",
            }}
          >
            {actionLabel}
          </Link>
        ) : (
          <button
            type="button"
            onClick={onRetry}
            style={{
              display: "inline-flex",
              alignItems: "center",
              minHeight: 44,
              padding: "10px 26px",
              borderRadius: 999,
              border: "none",
              background: "#6A45E8",
              color: "#FFFFFF",
              fontFamily: "var(--font-fredoka), sans-serif",
              fontWeight: 600,
              fontSize: 15,
              cursor: "pointer",
              boxShadow: "0 8px 18px rgba(106,69,232,0.35)",
            }}
          >
            Try again
          </button>
        )}
      </div>
    </section>
  );
}

// role alert so screen readers announce the error as soon as it shows
export function FieldError({ message, id }: { message?: string; id?: string }) {
  if (!message) return null;
  return (
    <Text type="supporting" color="secondary" display="block">
      <span id={id} role="alert" className="text-danger">
        {message}
      </span>
    </Text>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return (
    <label className="mb-1.5 block">
      <Text type="label">{children}</Text>
    </label>
  );
}
