"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { get, post, apiError } from "@/lib/api";
import { DriveSummary, packageText } from "@/lib/types";
import { EligibleBadge, Loading, StatusBadge } from "@/components/astryx-ui";
import { useToast } from "@/components/toast";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Dialog } from "@astryxdesign/core/Dialog";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";

// "3 days left" -> rough hours, so the deadline badge can turn red in time
function hoursLeft(timeLeft: string) {
  const match = timeLeft.match(/(\d+)\s+(minutes|hours|days) left/);
  if (!match) return null;

  const count = Number(match[1]);
  if (match[2] === "minutes") return count / 60;
  if (match[2] === "hours") return count;
  return count * 24;
}

export default function DriveDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const toast = useToast();
  const [drive, setDrive] = useState<DriveSummary | null>(null);
  const [showConsent, setShowConsent] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [applied, setApplied] = useState(false);
  const [pack, setPack] = useState<any[]>([]);

  useEffect(() => {
    get<DriveSummary>(`/student/drives/${id}`).then(setDrive).catch(() => {});
  }, [id]);

  // company prep pack: resources the department tagged for this company
  useEffect(() => {
    if (!drive) return;

    get<any>(`/student/prepare/resources?company_id=${drive.company.id}`)
      .then((d) => setPack(d.resources))
      .catch(() => setPack([]));
  }, [drive]);

  async function apply() {
    setBusy(true);
    try {
      await post(`/student/drives/${id}/apply`, { accept_drive_share: true });
      setApplied(true);
      setShowConsent(false);
      toast("Application submitted");
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
    }
  }

  if (!drive) return <Loading />;

  const hours = hoursLeft(drive.time_left);
  const closed = drive.status === "CLOSED" || drive.time_left === "Deadline passed";

  const facts: [string, string][] = [
    ["Package", packageText(drive.package_min_lpa, drive.package_max_lpa)],
    ["Work mode", drive.work_mode],
    ["Location", drive.location ?? "—"],
    ["Openings", drive.openings !== null ? String(drive.openings) : "—"],
    ["Deadline", drive.deadline_ist],
    ["Time left", drive.time_left],
    ["Skill match", drive.match.text],
    ["Resume", drive.resume_required ? "Required" : "Optional"],
  ];

  return (
    <div>
      <Button label="← All drives" variant="ghost" size="sm" href="/student/drives" as={Link} />

      <div className="mt-4">
        <Card padding={5}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <Heading level={1}>{drive.company.name}</Heading>
              <Text type="supporting" color="secondary" display="block">
                {drive.role_title} · {drive.title}
              </Text>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <EligibleBadge eligible={drive.eligible} />
              {closed ? (
                <StatusBadge status="CLOSED" />
              ) : (
                <Badge
                  variant={hours !== null && hours < 48 ? "error" : "warning"}
                  label={drive.time_left}
                />
              )}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-4">
            {facts.map(([label, value]) => (
              <div key={label}>
                <Text type="supporting" color="secondary" display="block">
                  {label}
                </Text>
                <Text weight="semibold" display="block">
                  {value}
                </Text>
              </div>
            ))}
          </div>

          {drive.description && (
            <div className="mt-5">
              <Heading level={3}>About this role</Heading>
              <div className="mt-2 whitespace-pre-wrap">
                <Text type="supporting" color="secondary">
                  {drive.description}
                </Text>
              </div>
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-2">
            {drive.skills.map((s) => (
              <Badge key={s.id} variant="neutral" label={s.name} />
            ))}
          </div>
        </Card>
      </div>

      {/* company prep pack */}
      {pack.length > 0 && (
        <div className="mt-4">
          <Card padding={5}>
            <Heading level={2}>Prep for {drive.company.name}</Heading>
            <Text type="supporting" color="secondary" display="block">
              Resources your department picked for this company.
            </Text>

            <div className="mt-3 space-y-3">
              {pack.map((r) => (
                <div key={r.id} className="flex items-start gap-2">
                  <Badge
                    variant={r.status === "DONE" ? "success" : "neutral"}
                    label={r.status === "DONE" ? "Done" : "To do"}
                  />
                  <div>
                    <Button
                      label={`${r.title} ↗`}
                      variant="ghost"
                      size="sm"
                      href={r.url}
                      target="_blank"
                      rel="noreferrer"
                    />
                    {r.description && (
                      <Text type="supporting" color="secondary" display="block">
                        {r.description}
                      </Text>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3">
              <Button
                label="Open full Prepare library →"
                variant="ghost"
                size="sm"
                href="/student/prepare"
                as={Link}
              />
            </div>
          </Card>
        </div>
      )}

      <div className="mt-4">
        <Card padding={5}>
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <Heading level={3}>Resume fit check</Heading>
              <Text type="supporting" color="secondary" display="block">
                Dekho tumhara resume is role ke against kaisa khada hai — score,
                missing skills aur bullet fixes ke saath.
              </Text>
            </div>
            <div className="ml-auto flex flex-wrap gap-2">
              <Button label="ATS check karo →" variant="primary" href="/student/ats-checker" as={Link} />
              <Button label="Mock interview do →" variant="ghost" href="/student/mock-interview" as={Link} />
            </div>
          </div>
        </Card>
      </div>

      {/* eligibility in words */}
      <div className="mt-4">
        <Card padding={5}>
          <Heading level={2}>Your eligibility</Heading>
          <div className="mt-3 space-y-2">
            {drive.reasons.map((r) => (
              <div key={r.rule} className="flex items-center gap-3">
                <Badge
                  variant={r.passed ? "success" : "error"}
                  label={r.passed ? "✓" : "✗"}
                />
                <Text>{r.message}</Text>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* sticky apply bar: deadline and the main action stay in reach */}
      <div className="sticky bottom-4 z-40 mt-4">
        <Card padding={4} elevation="med">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <Text weight="semibold" display="block">
                Apply by {drive.deadline_ist}
              </Text>
              <Text type="supporting" color="secondary" display="block">
                {drive.time_left}
              </Text>
            </div>

            <div className="ml-auto">
              {applied ? (
                <div className="flex items-center gap-3">
                  <StatusBadge status="APPLIED" />
                  <Button
                    label="Track application"
                    variant="ghost"
                    href="/student/applications"
                    as={Link}
                  />
                </div>
              ) : drive.can_apply ? (
                <Button label="Apply now" variant="primary" onClick={() => setShowConsent(true)} />
              ) : (
                <Text type="supporting" color="secondary">
                  {drive.status !== "PUBLISHED"
                    ? "This drive is closed."
                    : drive.time_left === "Deadline passed"
                      ? "The deadline has passed."
                      : "Fix the items above in your profile, then apply."}
                </Text>
              )}
            </div>
          </div>
        </Card>
      </div>

      {/* consent modal */}
      <Dialog
        isOpen={showConsent}
        onOpenChange={(open) => {
          if (!open) setShowConsent(false);
        }}
        purpose="form"
        padding={5}
      >
        <Heading level={2}>Share your profile?</Heading>
        <Text type="supporting" color="secondary" display="block">
          {drive.company.name} will see your profile snapshot and resume for
          this drive. Your details stay frozen as they are right now, even
          if you edit your profile later.
        </Text>

        <div className="mt-4">
          <CheckboxInput
            label={`I agree to share my profile with ${drive.company.name} for this drive`}
            value={agreed}
            onChange={(checked) => setAgreed(checked)}
          />
        </div>

        <div className="mt-6 flex gap-2">
          <Button label="Cancel" variant="ghost" onClick={() => setShowConsent(false)} />
          <Button
            label={busy ? "Applying…" : "Apply"}
            variant="primary"
            isLoading={busy}
            isDisabled={!agreed}
            onClick={apply}
          />
        </div>
      </Dialog>
    </div>
  );
}
