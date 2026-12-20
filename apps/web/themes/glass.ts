// glass style: liquid glass layers floating over a soft sky canvas
import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const glassTheme = defineTheme({
  name: "glass",
  extends: neutralTheme,
  tokens: {
    "--color-accent": ["#0071E3", "#4DA3FF"],
    "--color-on-accent": ["#FFFFFF", "#04182E"],
    "--color-accent-muted": ["#E1EFFF", "#14304F"],
    "--color-background-body": ["#EDF2F8", "#0B1118"],
    "--color-background-surface": ["#FFFFFF", "#16202B"],
    "--color-background-card": ["#FFFFFF", "#16202B"],
    "--color-background-muted": ["#E3EBF4", "#1E2C3B"],
    "--color-text-primary": ["#10233B", "#EAF2FA"],
    "--color-text-secondary": ["#5B728C", "#9DB4CC"],
    "--color-border": ["#D5E1EE", "#2A3D52"],
    "--color-border-emphasized": ["#B9CDE3", "#3E587A"],
    "--color-text-accent": ["#0071E3", "#4DA3FF"],
    "--focus-outline-color": ["#0071E3", "#4DA3FF"],
  },
  components: {
    button: {
      "variant:primary": {
        color: "var(--color-on-accent)",
      },
    },
  },
});
