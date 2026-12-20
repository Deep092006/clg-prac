// swiss style: international typographic grid, red black white, objective
import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const swissTheme = defineTheme({
  name: "swiss",
  extends: neutralTheme,
  tokens: {
    "--color-accent": ["#E30613", "#FF4D57"],
    "--color-on-accent": ["#FFFFFF", "#1A0507"],
    "--color-accent-muted": ["#FDE3E5", "#3D0E12"],
    "--color-background-body": ["#FFFFFF", "#0A0A0A"],
    "--color-background-surface": ["#FFFFFF", "#141414"],
    "--color-background-card": ["#FFFFFF", "#141414"],
    "--color-background-muted": ["#F2F2F2", "#1D1D1D"],
    "--color-text-primary": ["#0A0A0A", "#F5F5F5"],
    "--color-text-secondary": ["#595959", "#A3A3A3"],
    "--color-border": ["#0A0A0A", "#F5F5F5"],
    "--color-border-emphasized": ["#0A0A0A", "#F5F5F5"],
    "--color-text-accent": ["#E30613", "#FF4D57"],
    "--focus-outline-color": ["#E30613", "#FF4D57"],
  },
  components: {
    button: {
      "variant:primary": {
        color: "var(--color-on-accent)",
      },
    },
  },
});
