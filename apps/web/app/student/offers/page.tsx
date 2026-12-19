"use client";

import { useEffect, useState } from "react";
import { get, post, apiError } from "@/lib/api";
import { Offer } from "@/lib/types";
import { EmptyState, Loading, PageHeader, StatusBadge } from "@/components/ui";
import { useToast } from "@/components/toast";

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
        <EmptyState title="No offers yet" hint="When a company makes you an offer, it will appear here" />
      ) : (
        <div className="space-y-4">
          {offers.map((o) => (
            <div key={o.id} className="card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-bold">{o.drive.company}</p>
                  <p className="text-sm text-muted">{o.drive.role_title} · {o.drive.title}</p>
                </div>
                <StatusBadge status={o.status} />
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-6">
                <div>
                  <p className="text-sm text-muted">Package</p>
                  <p className="text-2xl font-bold text-success">₹{o.package_lpa} LPA</p>
                </div>
                {o.status === "ISSUED" && (
                  <div>
                    <p className="text-sm text-muted">Respond by</p>
                    <p className="font-semibold">{o.expires_ist}</p>
                  </div>
                )}
              </div>

              {o.status === "ISSUED" && (
                <div className="mt-5 flex gap-2">
                  <button className="btn btn-primary" onClick={() => act(o, "accept")} disabled={busy === o.id}>
                    Accept offer
                  </button>
                  <button className="btn btn-ghost" onClick={() => act(o, "decline")} disabled={busy === o.id}>
                    Decline
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
