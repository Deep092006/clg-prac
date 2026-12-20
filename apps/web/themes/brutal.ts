// brutal style: neo-brutal raw energy, hard shadows and loud blocks
import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const brutalTheme = defineTheme({
  name: "brutal",
  extends: neutralTheme,
  tokens: {
    "--color-accent": ["#FF4911", "#FF6B3D"],
    "--color-on-accent": ["#FFFFFF", "#1A0B05"],
    "--color-accent-muted": ["#FFDFD2", "#3D1C0E"],
    "--color-background-body": ["#FFF6E9", "#14100B"],
    "--color-background-surface": ["#FFFFFF", "#1E1913"],
    "--color-background-card": ["#FFFFFF", "#1E1913"],
    "--color-background-muted": ["#FFEFD6", "#292117"],
    "--color-text-primary": ["#111111", "#FFF6E9"],
    "--color-text-secondary": ["#5C554B", "#B8AC9C"],
    "--color-border": ["#111111", "#FFF6E9"],
    "--color-border-emphasized": ["#111111", "#FFF6E9"],
    "--color-text-accent": ["#D93A08", "#FF6B3D"],
    "--focus-outline-color": ["#FF4911", "#FF6B3D"],
  },
  components: {
    button: {
      "variant:primary": {
        color: "var(--color-on-accent)",
      },
    },
  },
});
