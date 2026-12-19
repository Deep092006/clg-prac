import { ReactNode } from "react";
import { Shell } from "@/components/shell";

export default function DeptLayout({ children }: { children: ReactNode }) {
  return <Shell role="COLLEGE_DEPARTMENT">{children}</Shell>;
}
