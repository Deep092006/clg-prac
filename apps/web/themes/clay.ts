// clay style: soft 3d puffy pastel surfaces, tactile and friendly
import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const clayTheme = defineTheme({
  name: "clay",
  extends: neutralTheme,
  tokens: {
    "--color-accent": ["#7C5CFC", "#A78BFA"],
    "--color-on-accent": ["#FFFFFF", "#1B1035"],
    "--color-accent-muted": ["#EAE4FF", "#2A1F4D"],
    "--color-background-body": ["#F3F0FF", "#14101F"],
    "--color-background-surface": ["#FFFFFF", "#1F1A30"],
    "--color-background-card": ["#FFFFFF", "#1F1A30"],
    "--color-background-muted": ["#E9E4FF", "#292140"],
    "--color-text-primary": ["#2B2145", "#EFEAFF"],
    "--color-text-secondary": ["#7A6FA3", "#B4A8D9"],
    "--color-border": ["#E2D9FF", "#352A55"],
    "--color-border-emphasized": ["#C9B8FF", "#4A3A75"],
    "--color-text-accent": ["#6A45E8", "#A78BFA"],
    "--focus-outline-color": ["#7C5CFC", "#A78BFA"],
  },
  components: {
    button: {
      "variant:primary": {
        color: "var(--color-on-accent)",
      },
    },
  },
});
