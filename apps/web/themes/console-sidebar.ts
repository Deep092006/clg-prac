// near-black sidebar region for console
import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const consoleSidebarTheme = defineTheme({
  name: "console-sidebar",
  extends: neutralTheme,
  tokens: {
    "--color-accent": ["#FF8A3D", "#FF8A3D"],
    "--color-on-accent": ["#16181D", "#16181D"],
    "--color-accent-muted": ["#262626", "#262626"],
    "--color-background-body": ["#0F0F0F", "#0F0F0F"],
    "--color-background-surface": ["#0F0F0F", "#0F0F0F"],
    "--color-background-card": ["#0F0F0F", "#0F0F0F"],
    "--color-background-muted": ["#1F1F1F", "#1F1F1F"],
    "--color-text-primary": ["#F5F5F5", "#F5F5F5"],
    "--color-text-secondary": ["#A3A3A3", "#A3A3A3"],
    "--color-border": ["#262626", "#262626"],
    "--color-border-emphasized": ["#404040", "#404040"],
  },
});
