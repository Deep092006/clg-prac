import { ReactNode } from "react";
import { Shell } from "@/components/shell";

export default function CompanyLayout({ children }: { children: ReactNode }) {
  return <Shell role="COMPANY">{children}</Shell>;
}
