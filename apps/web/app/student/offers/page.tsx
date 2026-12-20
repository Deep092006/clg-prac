// offers: the moment the whole season points to — treated like one
"use client";

import { useEffect, useState } from "react";
import { get, post, apiError } from "@/lib/api";
import { Offer } from "@/lib/types";
import { EmptyState, Loading, StatusBadge } from "@/components/astryx-ui";
import { Celebration, CompanyTile } from "@/components/vibe";
import { useToast } from "@/components/toast";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";

export default function OffersPage() {
  const toast = useToast();
  const [offers, setOffers] = useState<Offer[] | null>(null);
  const [busy, setBusy] = useState("");
  const [justAccepted, setJustAccepted] = useState("");

  function load() {
    get<Offer[]>("/student/offers").then(setOffers).catch(() => setOffers([]));
  }

  useEffect(load, []);

  async function act(offer: Offer, action: "accept" | "decline") {
    const message =
      action === "accept"
        ? `Accept ${offer.drive.company}'s offer? Your other active applications will be withdrawn.`
        : `Decline ${offer.drive.company}'s offer?`;
    if (!confirm(message)) return;

    setBusy(offer.id);
    try {
      await post(`/student/offers/${offer.id}/${action}`);
      if (action === "accept") {
        setJustAccepted(offer.id);
      } else {
        toast("Offer declined");
      }
      load();
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy("");
    }
  }

  if (!offers) return <Loading />;

  const accepted = offers.find((o) => o.status === "ACCEPTED");

  return (
    <div>
      <div className="pp-rise">
        <Heading level={1}>Offers</Heading>
        <Text type="supporting" color="secondary" display="block">
          {accepted
            ? `You're placed at ${accepted.drive.company}. Everything below is your record of how you got here.`
            : offers.length > 0
              ? "Companies that chose you. Read slowly, decide calmly."
              : "When a company chooses you, it lands here first."}
        </Text>
      </div>

      {offers.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No offers yet — and that's normal"
            hint="Offers come after rounds, and rounds come after applications. Your next application is the first step of that chain."
            actionLabel="Browse drives"
            actionHref="/student/drives"
          />
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {offers.map((o) => {
            const isAccepted = o.status === "ACCEPTED";
            const isIssued = o.status === "ISSUED";
            const celebrate = isAccepted && justAccepted === o.id;

            return (
              <div key={o.id} className="pp-rise">
                <Card padding={5}>
                  <div className="relative overflow-hidden">
                    {celebrate && <Celebration />}
                    <div className="relative">
                      <div className="flex flex-wrap items-start gap-4">
                        <CompanyTile name={o.drive.company} size={56} />
                        <div className="min-w-0 flex-1">
                          <Heading level={3}>{o.drive.company}</Heading>
                          <Text type="supporting" color="secondary" display="block">
                            {o.drive.role_title} · {o.drive.title}
                          </Text>
                        </div>
                        <StatusBadge status={o.status} />
                      </div>

                      {isAccepted && (
                        <div
                          className="pp-pop mt-5 rounded-2xl p-4 text-center"
                          style={{ background: "#E9F9EE" }}
                        >
                          <p className="text-2xl" aria-hidden>🎉</p>
                          <Text weight="bold" display="block">
                            Placed at {o.drive.company}
                          </Text>
                          <Text type="supporting" color="secondary" display="block">
                            You did the work — applications, rounds, nerves and all. This is yours.
                          </Text>
                        </div>
                      )}

                      <div className="mt-5 flex flex-wrap items-center gap-8">
                        <div>
                          <Text type="supporting" color="secondary" display="block">
                            Package
                          </Text>
                          <span className="text-3xl font-bold" style={{ color: "#B34A00" }}>
                            ₹{o.package_lpa} LPA
                          </span>
                        </div>
                        {isIssued && (
                          <div>
                            <Text type="supporting" color="secondary" display="block">
                              Respond by
                            </Text>
                            <Text weight="semibold" display="block">
                              {o.expires_ist}
                            </Text>
                          </div>
                        )}
                      </div>

                      {isIssued && (
                        <>
                          <Text type="supporting" color="secondary" display="block">
                            Accepting withdraws your other active applications. Declining is final for this offer. Both are fine — choose what's right for you.
                          </Text>
                          <div className="mt-4 flex gap-2">
                            <Button
                              label="Accept offer"
                              variant="primary"
                              isLoading={busy === o.id}
                              onClick={() => act(o, "accept")}
                            />
                            <Button
                              label="Decline"
                              variant="ghost"
                              isDisabled={busy === o.id}
                              onClick={() => act(o, "decline")}
                            />
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </Card>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
