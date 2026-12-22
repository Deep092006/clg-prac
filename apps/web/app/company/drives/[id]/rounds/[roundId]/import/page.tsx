"use client";

import { use } from "react";
import { RoundImport } from "@/components/round-import";

export default function CompanyRoundImport({
  params,
}: {
  params: Promise<{ id: string; roundId: string }>;
}) {
  const { id, roundId } = use(params);
  return <RoundImport driveId={id} roundId={roundId} basePath="/company" />;
}
