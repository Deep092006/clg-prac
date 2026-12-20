// bento style: apple-style modular tiles on a calm off-white canvas
import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const bentoTheme = defineTheme({
  name: "bento",
  extends: neutralTheme,
  tokens: {
    "--color-accent": ["#2563EB", "#6EA8FF"],
    "--color-on-accent": ["#FFFFFF", "#0B1526"],
    "--color-accent-muted": ["#E3ECFD", "#1B2A45"],
    "--color-background-body": ["#F5F5F7", "#0B0D10"],
    "--color-background-surface": ["#FFFFFF", "#151A21"],
    "--color-background-card": ["#FFFFFF", "#151A21"],
    "--color-background-muted": ["#ECECF0", "#1C232E"],
    "--color-text-primary": ["#1D1D1F", "#E9EEF5"],
    "--color-text-secondary": ["#6E6E73", "#9AA7B8"],
    "--color-border": ["#E8E8ED", "#273140"],
    "--color-border-emphasized": ["#D2D2D7", "#3A465C"],
    "--color-text-accent": ["#2563EB", "#6EA8FF"],
    "--focus-outline-color": ["#2563EB", "#6EA8FF"],
  },
  components: {
    button: {
      "variant:primary": {
        color: "var(--color-on-accent)",
      },
    },
  },
});
