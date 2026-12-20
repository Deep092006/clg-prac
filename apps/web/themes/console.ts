// console style: precision tool, hairlines, one disciplined accent
import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const consoleTheme = defineTheme({
  name: "console",
  extends: neutralTheme,
  tokens: {
    "--color-accent": ["#FF7A1A", "#FF8A3D"],
    "--color-on-accent": ["#16181D", "#16181D"],
    "--color-accent-muted": ["#FFF1E4", "#3A2413"],
    "--color-background-body": ["#FAFAFA", "#0B0D10"],
    "--color-background-surface": ["#FFFFFF", "#151A21"],
    "--color-background-card": ["#FFFFFF", "#151A21"],
    "--color-background-muted": ["#F2F2F2", "#1C232E"],
    "--color-text-primary": ["#171717", "#E9EEF5"],
    "--color-text-secondary": ["#6B6B6B", "#9AA7B8"],
    "--color-border": ["#E7E7E7", "#273140"],
    "--color-border-emphasized": ["#D4D4D4", "#3A465C"],
    "--color-text-accent": ["#B34A00", "#FF8A3D"],
    "--focus-outline-color": ["#B34A00", "#FF8A3D"],
  },
});

