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
    <div className="space-y-4">
      <Skeleton height={36} width="35%" />
      <Skeleton height={160} />
      <Skeleton height={220} />
    </div>
  );
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <Text type="supporting" color="secondary" display="block">
      <span className="text-danger">{message}</span>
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
