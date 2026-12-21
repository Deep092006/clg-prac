// drive detail: the company, your fit, and one clear apply moment
"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { get, post, apiError, isNotFound } from "@/lib/api";
import { DriveSummary, packageText } from "@/lib/types";
import { EligibleBadge, ErrorState, Loading, StatusBadge } from "@/components/astryx-ui";
import { Celebration, CompanyTile, SkillDots } from "@/components/vibe";
import { useToast } from "@/components/toast";
import { useDesignStyle } from "@/components/style-context";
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
  const toast = useToast();
  const style = useDesignStyle();
  const isClay = style === "clay";
  const [drive, setDrive] = useState<DriveSummary | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [showConsent, setShowConsent] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [applied, setApplied] = useState(false);
  const [justApplied, setJustApplied] = useState(false);
  const [pack, setPack] = useState<any[]>([]);
  const [packError, setPackError] = useState(false);

  function load() {
    setLoadError(null);
    setNotFound(false);

    get<DriveSummary>(`/student/drives/${id}`)
      .then(setDrive)
      .catch((err) => {
        // a bad id is a dead end, not a loading screen
        if (isNotFound(err)) setNotFound(true);
        else setLoadError(apiError(err));
      });
  }

  useEffect(load, [id]);

  // company prep pack: resources the department tagged for this company
  function loadPack(companyId: string) {
    setPackError(false);

    get<any>(`/student/prepare/resources?company_id=${companyId}`)
      .then((d) => setPack(d.resources))
      .catch(() => setPackError(true));
  }

  useEffect(() => {
    if (!drive) return;
    loadPack(drive.company.id);
  }, [drive]);

  async function apply() {
    setBusy(true);
    try {
      await post(`/student/drives/${id}/apply`, { accept_drive_share: true });
      setApplied(true);
      setJustApplied(true);
      setShowConsent(false);
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
    }
  }

  if (notFound) {
    return (
      <ErrorState
        detail={loadError}
        title="This drive isn't available"
        message="It may have closed, or the link is wrong. Your other drives and applications are still here."
        actionLabel="Back to drives"
        actionHref="/student/drives"
      />
    );
  }

  if (loadError) {
    return (
      <ErrorState
        detail={loadError}
        title="We couldn't load this drive"
        message="This is on us, not you — your applications are safe. Check your connection and try again."
        onRetry={load}
      />
    );
  }

  if (!drive) return <Loading />;

  const hours = hoursLeft(drive.time_left);
  const closed = drive.status === "CLOSED" || drive.time_left === "Deadline passed";
  const urgent = hours !== null && hours < 48;

  const facts: [string, string][] = [
    ["Package", packageText(drive.package_min_lpa, drive.package_max_lpa)],
    ["Work mode", drive.work_mode],
    ["Location", drive.location ?? "—"],
    ["Openings", drive.openings !== null ? String(drive.openings) : "—"],
    ["Deadline", drive.deadline_ist],
    ["Time left", drive.time_left],
    ["Resume", drive.resume_required ? "Required" : "Optional"],
  ];

  return (
    <div>
      <Button label="← All drives" variant="ghost" size="sm" href="/student/drives" as={Link} />

      {/* company hero: clay gets a soft lavender hero, other styles keep the midnight one */}
      <section
        className="pp-rise relative mt-4 overflow-hidden rounded-3xl p-6 sm:p-8"
        style={
          isClay
            ? {
                background:
                  "radial-gradient(520px 280px at 92% -40px, rgba(255,181,158,0.55), transparent 65%), radial-gradient(420px 240px at -40px 110%, rgba(155,232,200,0.45), transparent 65%), #EAE4FF",
                boxShadow:
                  "inset 6px 6px 12px rgba(255,255,255,0.7), inset -6px -6px 12px rgba(43,33,69,0.08), 12px 16px 24px rgba(90,70,180,0.18)",
              }
            : {
                background:
                  "radial-gradient(520px 280px at 92% -40px, rgba(255,122,26,0.30), transparent 65%), #141B34",
              }
        }
      >
        <div className="flex flex-wrap items-start gap-5">
          <CompanyTile name={drive.company.name} size={72} />
          <div className="min-w-[240px] flex-1">
            <h1
              className="text-3xl font-bold leading-tight sm:text-4xl"
              style={
                isClay
                  ? { color: "#2B2145", fontFamily: "var(--font-fredoka), sans-serif", fontWeight: 600 }
                  : { color: "#FFFFFF" }
              }
            >
              {drive.company.name}
            </h1>
            <p className="mt-1 text-base" style={{ color: isClay ? "#655691" : "#C7CEE2" }}>
              {drive.role_title} · {drive.title}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <EligibleBadge eligible={drive.eligible} />
              {closed ? (
                <StatusBadge status="CLOSED" />
              ) : (
                <Badge
                  variant={urgent ? "error" : "warning"}
                  label={urgent ? `${drive.time_left} — apply today` : drive.time_left}
                />
              )}
              {drive.package_min_lpa !== null && (
                <span className="text-lg font-bold" style={{ color: isClay ? "#5F3FE0" : "#FFB37A" }}>
                  {packageText(drive.package_min_lpa, drive.package_max_lpa)}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* applied celebration */}
      {justApplied && (
        <section className="pp-pop relative mt-4 overflow-hidden rounded-3xl p-6 text-center" style={{ background: "#E9F9EE" }}>
          <Celebration />
          <div className="relative">
            <p className="text-3xl" aria-hidden>🎉</p>
            <Heading level={2}>Application in. Nicely done.</Heading>
            <Text type="supporting" color="secondary" display="block">
              {drive.company.name} has your profile. While they review, start the prep pack below — that's how shortlists happen.
            </Text>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Button label="Track application" variant="primary" href="/student/applications" as={Link} />
              <Button label="Start preparing" variant="ghost" href="/student/prepare" as={Link} />
            </div>
          </div>
        </section>
      )}

      <div className="pp-rise pp-rise-1 mt-4">
        <Card padding={5}>
          <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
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
            <div>
              <Text type="supporting" color="secondary" display="block">
                Skill match
              </Text>
              <SkillDots matched={drive.match.matched} total={drive.match.total} />
            </div>
          </div>

          {drive.description && (
            <div className="mt-6">
              <Heading level={3}>About this role</Heading>
              <div className="mt-2 whitespace-pre-wrap">
                <Text type="supporting" color="secondary">
                  {drive.description}
                </Text>
              </div>
            </div>
          )}

          {drive.skills.length > 0 && (
            <div className="mt-5">
              <Text type="supporting" color="secondary" display="block">
                Skills they listed
              </Text>
              <div className="mt-2 flex flex-wrap gap-2">
                {drive.skills.map((s) => (
                  <Badge key={s.id} variant="neutral" label={s.name} />
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* eligibility in words */}
      <div className="pp-rise pp-rise-2 mt-4">
        <Card padding={5}>
          <Heading level={2}>{drive.eligible ? "You clear every bar" : "Your eligibility"}</Heading>
          <Text type="supporting" color="secondary" display="block">
            {drive.eligible
              ? "Department, batch, marks — everything checks out. The only step left is applying."
              : "Here's exactly where you stand. Fix what's fixable, then this drive opens."}
          </Text>
          <div className="mt-4 space-y-2">
            {drive.reasons.map((r) => (
              <div
                key={r.rule}
                className="flex items-center gap-3 rounded-xl px-3 py-2"
                style={{
                  background: r.passed
                    ? "var(--color-success-muted, #E9F9EE)"
                    : "var(--color-error-muted, #FDECEC)",
                  color: r.passed
                    ? "var(--color-on-success-muted, #14532D)"
                    : "var(--color-on-error-muted, #7A271A)",
                }}
              >
                <span
                  aria-hidden
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                  style={{ background: r.passed ? "#1E9E4A" : "#D92D20" }}
                >
                  {r.passed ? "✓" : "✗"}
                </span>
                <Text>{r.message}</Text>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* prep pack failed: say so instead of hiding the section */}
      {packError && (
        <div className="mt-4">
          <ErrorState
        detail={loadError}
            title="We couldn't load the prep pack"
            message={`The resources picked for ${drive.company.name} didn't load. Your drive details above are fine.`}
            onRetry={() => loadPack(drive.company.id)}
          />
        </div>
      )}

      {/* company prep pack */}
      {pack.length > 0 && (
        <div className="pp-rise pp-rise-3 mt-4">
          <Card padding={5}>
            <Heading level={2}>Prep for {drive.company.name}</Heading>
            <Text type="supporting" color="secondary" display="block">
              Picked by your department for this company. Finish these before the first round.
            </Text>

            <div className="mt-4 space-y-3">
              {pack.map((r) => (
                <div key={r.id} className="flex items-start gap-3">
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

            <div className="mt-4">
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

      <div className="pp-rise pp-rise-4 mt-4">
        <Card padding={5}>
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <Heading level={3}>Walk in ready</Heading>
              <Text type="supporting" color="secondary" display="block">
                Check how your resume scores against this role, then rehearse the interview out loud.
              </Text>
            </div>
            <div className="ml-auto flex flex-wrap gap-2">
              <Button label="ATS check →" variant="primary" href="/student/ats-checker" as={Link} />
              <Button label="Mock interview →" variant="ghost" href="/student/mock-interview" as={Link} />
            </div>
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
                {urgent ? `${drive.time_left} — this is the last stretch.` : drive.time_left}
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
                <Button
                  label="Apply now"
                  variant="primary"
                  className="min-h-11"
                  onClick={() => setShowConsent(true)}
                />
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
          {/* plain clay pill: the astryx primary button renders invisible in
              this dialog (transparent bg, white label), same fix as ErrorState */}
          <button
            type="button"
            onClick={apply}
            disabled={!agreed || busy}
            style={{
              display: "inline-flex",
              alignItems: "center",
              minHeight: 44,
              padding: "10px 26px",
              borderRadius: 999,
              border: "none",
              background: agreed ? "#6A45E8" : "#E4DEF7",
              color: agreed ? "#FFFFFF" : "#6B5CA5",
              fontFamily: "var(--font-fredoka), sans-serif",
              fontWeight: 600,
              fontSize: 15,
              cursor: agreed && !busy ? "pointer" : "not-allowed",
              boxShadow: agreed ? "0 8px 18px rgba(106,69,232,0.35)" : "none",
            }}
          >
            {busy ? "Applying…" : "Apply"}
          </button>
        </div>
      </Dialog>
    </div>
  );
}
