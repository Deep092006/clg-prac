// notebook style: warm paper, forest green, a senior's handwritten margin notes
import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const notebookTheme = defineTheme({
  name: "notebook",
  extends: neutralTheme,
  tokens: {
    "--color-accent": ["#1E5631", "#7BC98F"],
    "--color-on-accent": ["#FFFFFF", "#10240F"],
    "--color-accent-muted": ["#E4EFE3", "#1C2E1E"],
    "--color-background-body": ["#FBF8F1", "#0B0D10"],
    "--color-background-surface": ["#FFFDF7", "#151A21"],
    "--color-background-card": ["#FFFDF7", "#151A21"],
    "--color-background-muted": ["#F3EDDF", "#1C232E"],
    "--color-text-primary": ["#23201B", "#E9EEF5"],
    "--color-text-secondary": ["#6E675C", "#9AA7B8"],
    "--color-border": ["#E7DEC9", "#273140"],
    "--color-border-emphasized": ["#CDBE9B", "#3A465C"],
    "--color-text-accent": ["#1E5631", "#7BC98F"],
    "--focus-outline-color": ["#1E5631", "#7BC98F"],
  },
  components: {
    button: {
      "variant:primary": {
        color: "var(--color-on-accent)",
      },
    },
  },
});
