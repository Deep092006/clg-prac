// design style: clay is the live design (locked 20 dec 2026)
// rollback anytime: open any page with ?style=<name> to preview an older
// direction instantly, e.g. ?style=pop or ?style=fresh. ?style=clay resets.
// the choice sticks in this browser until changed. all styles also live on
// the github branch design/all-9-styles as a full backup.
"use client";

import { createContext, ReactNode, useContext, useEffect, useState } from "react";

export type DesignStyle = "fresh" | "editorial" | "console" | "notebook" | "bento" | "luxe" | "pop" | "kinetic" | "brutal" | "glass" | "swiss" | "clay" | "aurora" | "y2k" | "riso" | "banker" | "precision" | "atelier";

const ALL_STYLES: DesignStyle[] = ["fresh", "editorial", "console", "notebook", "bento", "luxe", "pop", "kinetic", "brutal", "glass", "swiss", "clay", "aurora", "y2k", "riso", "banker", "precision", "atelier"];

const StyleContext = createContext<DesignStyle>("clay");

export function useDesignStyle() {
  return useContext(StyleContext);
}

export function StyleProvider({ children }: { children: ReactNode }) {
  const [style, setStyle] = useState<DesignStyle>("clay");

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("style");
    const saved = localStorage.getItem("pp-style");
    const picked = fromUrl ?? saved ?? "clay";
    const next = (ALL_STYLES.includes(picked as DesignStyle) ? picked : "clay") as DesignStyle;
    if (fromUrl) localStorage.setItem("pp-style", next);
    setStyle(next);
    document.documentElement.dataset.style = next;
  }, []);

  return <StyleContext.Provider value={style}>{children}</StyleContext.Provider>;
}
