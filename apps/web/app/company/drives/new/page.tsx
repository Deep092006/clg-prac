"use client";

import { NewDrive } from "@/components/drive-new";

// company creates its own drive, company is fixed to the signed-in one
export default function CompanyNewDrive() {
  return <NewDrive basePath="/company" />;
}
