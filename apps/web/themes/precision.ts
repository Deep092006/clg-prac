// precision style: linear/raycast midnight instrument, hairlines, one acid accent
import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const precisionTheme = defineTheme({
  name: "precision",
  extends: neutralTheme,
  tokens: {
    "--color-accent": ["#E4F222", "#E4F222"],
    "--color-on-accent": ["#101204", "#101204"],
    "--color-accent-muted": ["#2A2E10", "#2A2E10"],
    "--color-background-body": ["#08090A", "#08090A"],
    "--color-background-surface": ["#0F1011", "#0F1011"],
    "--color-background-card": ["#0F1011", "#0F1011"],
    "--color-background-muted": ["#161718", "#161718"],
    "--color-text-primary": ["#F7F8F8", "#F7F8F8"],
    "--color-text-secondary": ["#8A8F98", "#8A8F98"],
    "--color-border": ["#1E2022", "#1E2022"],
    "--color-border-emphasized": ["#2E3134", "#2E3134"],
    "--color-text-accent": ["#E4F222", "#E4F222"],
    "--focus-outline-color": ["#E4F222", "#E4F222"],
  },
  components: {
    button: {
      "variant:primary": {
        color: "var(--color-on-accent)",
      },
    },
  },
});
