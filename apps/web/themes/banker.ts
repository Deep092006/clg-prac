// banker style: mercury private-bank calm, indigo action, light type weights
import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const bankerTheme = defineTheme({
  name: "banker",
  extends: neutralTheme,
  tokens: {
    "--color-accent": ["#5266EB", "#7C8CFF"],
    "--color-on-accent": ["#FFFFFF", "#0B0E26"],
    "--color-accent-muted": ["#E4E8FD", "#232A52"],
    "--color-background-body": ["#F7F7FA", "#101018"],
    "--color-background-surface": ["#FFFFFF", "#171721"],
    "--color-background-card": ["#FFFFFF", "#171721"],
    "--color-background-muted": ["#EDECF4", "#1F1F2C"],
    "--color-text-primary": ["#1C1B2E", "#EDEDF3"],
    "--color-text-secondary": ["#6A6880", "#A3A1B8"],
    "--color-border": ["#E3E2EC", "#2A2A3A"],
    "--color-border-emphasized": ["#C9C7DC", "#3D3D55"],
    "--color-text-accent": ["#4256D8", "#7C8CFF"],
    "--focus-outline-color": ["#5266EB", "#7C8CFF"],
  },
  components: {
    button: {
      "variant:primary": {
        color: "var(--color-on-accent)",
      },
    },
  },
});
