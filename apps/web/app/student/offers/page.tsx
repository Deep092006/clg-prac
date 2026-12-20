"use client";

import { useEffect, useState } from "react";
import { get, post, apiError } from "@/lib/api";
import { Offer } from "@/lib/types";
import { EmptyState, Loading, PageHeader, StatusBadge } from "@/components/astryx-ui";
import { useToast } from "@/components/toast";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";

export default function OffersPage() {
  const toast = useToast();
  const [offers, setOffers] = useState<Offer[] | null>(null);
  const [busy, setBusy] = useState("");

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
      toast(action === "accept" ? "Offer accepted. Congratulations!" : "Offer declined");
      load();
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy("");
    }
  }

  if (!offers) return <Loading />;

  return (
    <div>
      <PageHeader title="Offers" subtitle="Offers you have received" />

      {offers.length === 0 ? (
        <EmptyState
          title="No offers yet"
          hint="When a company makes you an offer, it will appear here"
          actionLabel="Browse drives"
          actionHref="/student/drives"
        />
      ) : (
        <div className="space-y-4">
          {offers.map((o) => (
            <Card key={o.id} padding={5}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Heading level={3}>{o.drive.company}</Heading>
                  <Text type="supporting" color="secondary" display="block">
                    {o.drive.role_title} · {o.drive.title}
                  </Text>
                </div>
                <StatusBadge status={o.status} />
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-6">
                <div>
                  <Text type="supporting" color="secondary" display="block">
                    Package
                  </Text>
                  <Text size="2xl" weight="bold" display="block">
                    ₹{o.package_lpa} LPA
                  </Text>
                </div>
                {o.status === "ISSUED" && (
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

              {o.status === "ISSUED" && (
                <div className="mt-5 flex gap-2">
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
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
