// aurora style: dark canvas with glowing northern-lights gradient mesh
import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const auroraTheme = defineTheme({
  name: "aurora",
  extends: neutralTheme,
  tokens: {
    "--color-accent": ["#5EEAD4", "#5EEAD4"],
    "--color-on-accent": ["#04211C", "#04211C"],
    "--color-accent-muted": ["#123B36", "#123B36"],
    "--color-background-body": ["#070B14", "#070B14"],
    "--color-background-surface": ["#0D1420", "#0D1420"],
    "--color-background-card": ["#0D1420", "#0D1420"],
    "--color-background-muted": ["#131D2E", "#131D2E"],
    "--color-text-primary": ["#EDF4FF", "#EDF4FF"],
    "--color-text-secondary": ["#93A7C4", "#93A7C4"],
    "--color-border": ["#1E2C44", "#1E2C44"],
    "--color-border-emphasized": ["#2E4468", "#2E4468"],
    "--color-text-accent": ["#5EEAD4", "#5EEAD4"],
    "--focus-outline-color": ["#5EEAD4", "#5EEAD4"],
  },
  components: {
    button: {
      "variant:primary": {
        color: "var(--color-on-accent)",
      },
    },
  },
});
