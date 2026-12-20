// riso style: risograph print, spot inks on cream, overprint and grain
import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const risoTheme = defineTheme({
  name: "riso",
  extends: neutralTheme,
  tokens: {
    "--color-accent": ["#0078BF", "#4DB2E8"],
    "--color-on-accent": ["#FFFFFF", "#06283D"],
    "--color-accent-muted": ["#DDEFF9", "#10394F"],
    "--color-background-body": ["#FBF6EC", "#161310"],
    "--color-background-surface": ["#FFFDF6", "#201B16"],
    "--color-background-card": ["#FFFDF6", "#201B16"],
    "--color-background-muted": ["#F3EBD8", "#2A231B"],
    "--color-text-primary": ["#23201C", "#F3EBD8"],
    "--color-text-secondary": ["#6E6557", "#B3A78F"],
    "--color-border": ["#E3D8BF", "#3A3125"],
    "--color-border-emphasized": ["#23201C", "#F3EBD8"],
    "--color-text-accent": ["#0078BF", "#4DB2E8"],
    "--focus-outline-color": ["#0078BF", "#4DB2E8"],
  },
  components: {
    button: {
      "variant:primary": {
        color: "var(--color-on-accent)",
      },
    },
  },
});
