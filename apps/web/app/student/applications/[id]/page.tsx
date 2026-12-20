"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { get, post, apiError } from "@/lib/api";
import { ApplicationSummary } from "@/lib/types";
import { Loading, StatusBadge } from "@/components/astryx-ui";
import { useToast } from "@/components/toast";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Text } from "@astryxdesign/core/Text";

const eventLabels: Record<string, string> = {
  APPLIED: "Application submitted",
  SHORTLISTED: "Shortlisted",
  ATTENDANCE_CONFIRMED: "Attendance confirmed",
  REJECTED: "Not selected",
  WITHDRAWN: "Withdrawn",
  ROUND_PASSED: "Round cleared",
  ROUND_FAILED: "Round not cleared",
  ROUND_ABSENT: "Marked absent",
  OFFER_ISSUED: "Offer received",
  OFFER_ACCEPTED: "Offer accepted",
  OFFER_DECLINED: "Offer declined",
  OFFER_REVOKED: "Offer withdrawn",
  OFFER_EXPIRED: "Offer expired",
};

export default function ApplicationDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const toast = useToast();
  const [app, setApp] = useState<ApplicationSummary | null>(null);
  const [busy, setBusy] = useState(false);

  function load() {
    get<ApplicationSummary>(`/student/applications/${id}`).then(setApp).catch(() => {});
  }

  useEffect(load, [id]);

  async function withdraw() {
    if (!confirm("Withdraw this application? The company will lose access to your profile.")) return;
    setBusy(true);
    try {
      await post(`/student/applications/${id}/withdraw`);
      toast("Application withdrawn");
      load();
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
    }
  }

  if (!app) return <Loading />;

  const canWithdraw = !["ACCEPTED", "REJECTED", "WITHDRAWN", "DECLINED"].includes(app.status);

  return (
    <div>
      <Button label="← My applications" variant="ghost" size="sm" href="/student/applications" as={Link} />

      <div className="mt-4">
        <Card padding={5}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <Heading level={1}>{app.drive.company}</Heading>
              <Text type="supporting" color="secondary" display="block">
                {app.drive.role_title} · {app.drive.title}
              </Text>
            </div>
            <StatusBadge status={app.status} />
          </div>

          <div className="mt-4">
            <Text type="supporting" color="secondary" display="block">
              Applied on {new Date(app.applied_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} ·
              Next step: <Text weight="semibold">{app.who_acts_next}</Text>
            </Text>
          </div>

          {canWithdraw && (
            <div className="mt-4">
              <Button
                label={busy ? "Withdrawing…" : "Withdraw application"}
                variant="ghost"
                isLoading={busy}
                onClick={withdraw}
              />
            </div>
          )}
        </Card>
      </div>

      <div className="mt-4">
        <Card padding={5}>
          <Heading level={2}>Timeline</Heading>
          <div className="mt-4">
            {(app.timeline ?? []).map((e, i) => (
              <div key={i} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <StatusDot variant="accent" label={eventLabels[e.type] ?? e.type} />
                  {i < (app.timeline ?? []).length - 1 && (
                    <span className="w-px flex-1 bg-neutral-300" />
                  )}
                </div>
                <div className="pb-5">
                  <Text weight="semibold" display="block">
                    {eventLabels[e.type] ?? e.type}
                  </Text>
                  {e.note && (
                    <Text type="supporting" color="secondary" display="block">
                      {e.note}
                    </Text>
                  )}
                  <Text type="supporting" color="secondary" display="block">
                    {new Date(e.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                  </Text>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
