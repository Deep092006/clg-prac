// atelier style: quiet luxury light, ivory air, bronze rules, gallery restraint
import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const atelierTheme = defineTheme({
  name: "atelier",
  extends: neutralTheme,
  tokens: {
    "--color-accent": ["#8A6D3B", "#C9A86A"],
    "--color-on-accent": ["#FFFFFF", "#221A0C"],
    "--color-accent-muted": ["#F0E7D5", "#332914"],
    "--color-background-body": ["#FAF8F5", "#12100D"],
    "--color-background-surface": ["#FFFFFF", "#1A1712"],
    "--color-background-card": ["#FFFFFF", "#1A1712"],
    "--color-background-muted": ["#F3EFE8", "#221E17"],
    "--color-text-primary": ["#211D17", "#F2EEE6"],
    "--color-text-secondary": ["#8A8172", "#A89D8A"],
    "--color-border": ["#E7E0D2", "#2E2820"],
    "--color-border-emphasized": ["#CFC3AA", "#4A4132"],
    "--color-text-accent": ["#8A6D3B", "#C9A86A"],
    "--focus-outline-color": ["#8A6D3B", "#C9A86A"],
  },
  components: {
    button: {
      "variant:primary": {
        color: "var(--color-on-accent)",
      },
    },
  },
});
