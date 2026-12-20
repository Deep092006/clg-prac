// design style: clay is the live design (locked 20 dec 2026)
// other directions stay in code for later comparison
"use client";

import { createContext, ReactNode, useContext, useEffect } from "react";

export type DesignStyle = "fresh" | "editorial" | "console" | "notebook" | "bento" | "luxe" | "pop" | "kinetic" | "brutal" | "glass" | "swiss" | "clay" | "aurora" | "y2k" | "riso" | "banker" | "precision" | "atelier";

const StyleContext = createContext<DesignStyle>("clay");

export function useDesignStyle() {
  return useContext(StyleContext);
}

export function StyleProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    document.documentElement.dataset.style = "clay";
  }, []);

  return <StyleContext.Provider value="clay">{children}</StyleContext.Provider>;
}
