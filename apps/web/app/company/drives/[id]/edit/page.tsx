"use client";

import { use } from "react";
import { EditDrive } from "@/components/drive-edit";

export default function CompanyEditDrive({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <EditDrive id={id} basePath="/company" />;
}
