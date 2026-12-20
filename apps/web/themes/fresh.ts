// fresh start palette: calm soft white, sunrise orange accent, midnight sidebar
import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const freshTheme = defineTheme({
  name: "fresh",
  extends: neutralTheme,
  tokens: {
    "--color-accent": ["#FF7A1A", "#FF8A3D"],
    "--color-on-accent": ["#16181D", "#16181D"],
    "--color-accent-muted": ["#FFE9D6", "#3A2413"],
    "--color-background-body": ["#F6F7F9", "#0B0D10"],
    "--color-background-surface": ["#FFFFFF", "#151A21"],
    "--color-background-card": ["#FFFFFF", "#151A21"],
    "--color-background-muted": ["#EEF0F3", "#1C232E"],
    "--color-text-primary": ["#16181D", "#E9EEF5"],
    "--color-text-secondary": ["#5A6070", "#9AA7B8"],
    "--color-border": ["#E2E5EA", "#273140"],
    "--color-border-emphasized": ["#C9CEDA", "#3A465C"],
    "--color-text-accent": ["#B34A00", "#FF8A3D"],
    "--focus-outline-color": ["#B34A00", "#FF8A3D"],
  },
});

