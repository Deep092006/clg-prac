// kinetic style: poster typography, words carry the whole emotion
import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const kineticTheme = defineTheme({
  name: "kinetic",
  extends: neutralTheme,
  tokens: {
    "--color-accent": ["#FF4D00", "#FF7A3D"],
    "--color-on-accent": ["#FFFFFF", "#1A0D05"],
    "--color-accent-muted": ["#FFE8DC", "#3A1E0D"],
    "--color-background-body": ["#FAFAF7", "#0D0D0C"],
    "--color-background-surface": ["#FFFFFF", "#161614"],
    "--color-background-card": ["#FFFFFF", "#161614"],
    "--color-background-muted": ["#F0EFE9", "#1E1E1B"],
    "--color-text-primary": ["#111110", "#F5F4EE"],
    "--color-text-secondary": ["#6B6B66", "#A3A39B"],
    "--color-border": ["#E4E3DA", "#2A2A26"],
    "--color-border-emphasized": ["#111110", "#F5F4EE"],
    "--color-text-accent": ["#E04400", "#FF7A3D"],
    "--focus-outline-color": ["#FF4D00", "#FF7A3D"],
  },
  components: {
    button: {
      "variant:primary": {
        color: "var(--color-on-accent)",
      },
    },
  },
});
