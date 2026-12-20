// dark midnight region for the sidebar
import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const freshSidebarTheme = defineTheme({
  name: "fresh-sidebar",
  extends: neutralTheme,
  tokens: {
    "--color-accent": ["#FF8A3D", "#FF8A3D"],
    "--color-on-accent": ["#16181D", "#16181D"],
    "--color-accent-muted": ["#1E2748", "#1E2748"],
    "--color-background-body": ["#141B34", "#141B34"],
    "--color-background-surface": ["#141B34", "#141B34"],
    "--color-background-card": ["#141B34", "#141B34"],
    "--color-background-muted": ["#1E2748", "#1E2748"],
    "--color-text-primary": ["#E9EEF5", "#E9EEF5"],
    "--color-text-secondary": ["#A7B0C4", "#A7B0C4"],
    "--color-border": ["#232C4E", "#232C4E"],
    "--color-border-emphasized": ["#2E3A66", "#2E3A66"],
  },
});
