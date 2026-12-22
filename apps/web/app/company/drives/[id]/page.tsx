"use client";

import { use } from "react";
import { DriveDetail } from "@/components/drive-detail";

// company runs its own drive end to end: rounds, shortlist, offers
export default function CompanyDriveDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <DriveDetail id={id} basePath="/company" />;
}
