// editorial style: ink on paper, oxblood accent, serif display
import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const editorialTheme = defineTheme({
  name: "editorial",
  extends: neutralTheme,
  tokens: {
    "--color-accent": ["#7A1F1F", "#E8A9A6"],
    "--color-on-accent": ["#FFFFFF", "#221A18"],
    "--color-accent-muted": ["#F3E6E4", "#331F1E"],
    "--color-background-body": ["#FCFBF8", "#0B0D10"],
    "--color-background-surface": ["#FFFFFF", "#151A21"],
    "--color-background-card": ["#FFFFFF", "#151A21"],
    "--color-background-muted": ["#F1EEE7", "#1C232E"],
    "--color-text-primary": ["#141414", "#E9EEF5"],
    "--color-text-secondary": ["#5C5A54", "#9AA7B8"],
    "--color-border": ["#E3DFD5", "#273140"],
    "--color-border-emphasized": ["#141414", "#3A465C"],
    "--color-text-accent": ["#7A1F1F", "#E8A9A6"],
    "--focus-outline-color": ["#7A1F1F", "#E8A9A6"],
  },
  components: {
    button: {
      "variant:primary": {
        color: "var(--color-on-accent)",
      },
    },
  },
});
