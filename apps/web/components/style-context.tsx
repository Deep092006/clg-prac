// design style switcher for comparing directions: ?style=editorial|console|notebook
// no param = the saved fresh design
"use client";

import { createContext, ReactNode, useContext, useEffect, useState } from "react";

export type DesignStyle = "fresh" | "editorial" | "console" | "notebook" | "bento" | "luxe" | "pop" | "kinetic" | "brutal" | "glass" | "swiss" | "clay" | "aurora" | "y2k" | "riso" | "banker" | "precision" | "atelier";

const StyleContext = createContext<DesignStyle>("fresh");

export function useDesignStyle() {
  return useContext(StyleContext);
}

export function StyleProvider({ children }: { children: ReactNode }) {
  const [style, setStyle] = useState<DesignStyle>("fresh");

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("style");
    const saved = localStorage.getItem("pp-style");
    const next = (fromUrl ?? saved ?? "fresh") as DesignStyle;
    if (fromUrl) localStorage.setItem("pp-style", fromUrl);
    setStyle(next);
    document.documentElement.dataset.style = next;
  }, []);

  return <StyleContext.Provider value={style}>{children}</StyleContext.Provider>;
}
