// y2k style: chrome metallic type, candy gradients, millennium optimism
import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const y2kTheme = defineTheme({
  name: "y2k",
  extends: neutralTheme,
  tokens: {
    "--color-accent": ["#D633FF", "#E879FF"],
    "--color-on-accent": ["#FFFFFF", "#2A0635"],
    "--color-accent-muted": ["#F7E0FF", "#3D1449"],
    "--color-background-body": ["#F4F7FF", "#0C0F1F"],
    "--color-background-surface": ["#FFFFFF", "#161B33"],
    "--color-background-card": ["#FFFFFF", "#161B33"],
    "--color-background-muted": ["#E6ECFF", "#1F2747"],
    "--color-text-primary": ["#141B3D", "#EDF1FF"],
    "--color-text-secondary": ["#5E6B9E", "#A5B0D9"],
    "--color-border": ["#D8E1FF", "#2C3866"],
    "--color-border-emphasized": ["#B9C8FF", "#43538F"],
    "--color-text-accent": ["#B81FE0", "#E879FF"],
    "--focus-outline-color": ["#D633FF", "#E879FF"],
  },
  components: {
    button: {
      "variant:primary": {
        color: "var(--color-on-accent)",
      },
    },
  },
});
