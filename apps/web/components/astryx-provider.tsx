// astryx theme provider: PlacePath fresh theme (midnight + sunrise)
"use client";

import { ReactNode } from "react";
import { Theme } from "@astryxdesign/core/theme";
import { freshTheme } from "../themes/fresh.js";
import "../themes/fresh.css";

export function AstryxProvider({ children }: { children: ReactNode }) {
  return (
    <Theme theme={freshTheme} mode="light">
      {children}
    </Theme>
  );
}
