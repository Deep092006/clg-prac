// astryx theme provider: picks the theme for the active design style
"use client";

import { ReactNode } from "react";
import { Theme } from "@astryxdesign/core/theme";
import { useDesignStyle } from "./style-context";
import { freshTheme } from "../themes/fresh.js";
import "../themes/fresh.css";
import { editorialTheme } from "../themes/editorial.js";
import "../themes/editorial.css";
import { consoleTheme } from "../themes/console.js";
import "../themes/console.css";
import { notebookTheme } from "../themes/notebook.js";
import "../themes/notebook.css";
import { bentoTheme } from "../themes/bento.js";
import "../themes/bento.css";
import { luxeTheme } from "../themes/luxe.js";
import "../themes/luxe.css";
import { popTheme } from "../themes/pop.js";
import "../themes/pop.css";
import { kineticTheme } from "../themes/kinetic.js";
import "../themes/kinetic.css";
import { brutalTheme } from "../themes/brutal.js";
import "../themes/brutal.css";
import { glassTheme } from "../themes/glass.js";
import "../themes/glass.css";
import { swissTheme } from "../themes/swiss.js";
import "../themes/swiss.css";
import { clayTheme } from "../themes/clay.js";
import "../themes/clay.css";
import { auroraTheme } from "../themes/aurora.js";
import "../themes/aurora.css";
import { y2kTheme } from "../themes/y2k.js";
import "../themes/y2k.css";
import { risoTheme } from "../themes/riso.js";
import "../themes/riso.css";
import { bankerTheme } from "../themes/banker.js";
import "../themes/banker.css";
import { precisionTheme } from "../themes/precision.js";
import "../themes/precision.css";
import { atelierTheme } from "../themes/atelier.js";
import "../themes/atelier.css";

const themes = {
  fresh: freshTheme,
  editorial: editorialTheme,
  console: consoleTheme,
  notebook: notebookTheme,
  bento: bentoTheme,
  luxe: luxeTheme,
  pop: popTheme,
  kinetic: kineticTheme,
  brutal: brutalTheme,
  glass: glassTheme,
  swiss: swissTheme,
  clay: clayTheme,
  aurora: auroraTheme,
  y2k: y2kTheme,
  riso: risoTheme,
  banker: bankerTheme,
  precision: precisionTheme,
  atelier: atelierTheme,
};

export function AstryxProvider({ children }: { children: ReactNode }) {
  const style = useDesignStyle();
  return (
    <Theme theme={themes[style]} mode={style === "luxe" || style === "aurora" || style === "precision" ? "dark" : "light"}>
      {children}
    </Theme>
  );
}
