"use client";

import { use } from "react";
import { DriveDetail } from "@/components/drive-detail";

export default function DeptDriveDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <DriveDetail id={id} basePath="/dept" />;
}
