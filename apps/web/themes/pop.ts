// pop style: material 3 expressive energy, bold flat color, chunky shapes
import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const popTheme = defineTheme({
  name: "pop",
  extends: neutralTheme,
  tokens: {
    "--color-accent": ["#5B4DFF", "#9D92FF"],
    "--color-on-accent": ["#FFFFFF", "#171233"],
    "--color-accent-muted": ["#E6E2FF", "#2A2452"],
    "--color-background-body": ["#F7F5FF", "#0B0D10"],
    "--color-background-surface": ["#FFFFFF", "#151A21"],
    "--color-background-card": ["#FFFFFF", "#151A21"],
    "--color-background-muted": ["#ECE8FF", "#1C232E"],
    "--color-text-primary": ["#1B1830", "#E9EEF5"],
    "--color-text-secondary": ["#5E5980", "#9AA7B8"],
    "--color-border": ["#DDD6FF", "#273140"],
    "--color-border-emphasized": ["#B9AEFF", "#3A465C"],
    "--color-text-accent": ["#5B4DFF", "#9D92FF"],
    "--focus-outline-color": ["#5B4DFF", "#9D92FF"],
  },
  components: {
    button: {
      "variant:primary": {
        color: "var(--color-on-accent)",
      },
    },
  },
});
