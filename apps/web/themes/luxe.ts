// luxe style: warm charcoal + gold, cinematic dark-first
import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const luxeTheme = defineTheme({
  name: "luxe",
  extends: neutralTheme,
  tokens: {
    "--color-accent": ["#D4A574", "#D4A574"],
    "--color-on-accent": ["#1C1917", "#1C1917"],
    "--color-accent-muted": ["#2E2620", "#2E2620"],
    "--color-background-body": ["#141110", "#141110"],
    "--color-background-surface": ["#1C1917", "#1C1917"],
    "--color-background-card": ["#211D1A", "#211D1A"],
    "--color-background-muted": ["#292420", "#292420"],
    "--color-text-primary": ["#F2EDE6", "#F2EDE6"],
    "--color-text-secondary": ["#A89F93", "#A89F93"],
    "--color-border": ["#322B26", "#322B26"],
    "--color-border-emphasized": ["#4A4038", "#4A4038"],
    "--color-text-accent": ["#D4A574", "#D4A574"],
    "--focus-outline-color": ["#D4A574", "#D4A574"],
  },
  components: {
    button: {
      "variant:primary": {
        color: "var(--color-on-accent)",
      },
    },
  },
});
