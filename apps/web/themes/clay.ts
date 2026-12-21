// clay style: soft 3d puffy pastel surfaces, tactile and friendly
import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const clayTheme = defineTheme({
  name: "clay",
  extends: neutralTheme,
  tokens: {
    "--color-accent": ["#6A45E8", "#A78BFA"],
    "--color-on-accent": ["#FFFFFF", "#1B1035"],
    "--color-accent-muted": ["#EAE4FF", "#2A1F4D"],
    "--color-background-body": ["#F3F0FF", "#14101F"],
    "--color-background-surface": ["#FFFFFF", "#1F1A30"],
    "--color-background-card": ["#FFFFFF", "#1F1A30"],
    "--color-background-muted": ["#E9E4FF", "#292140"],
    "--color-text-primary": ["#2B2145", "#EFEAFF"],
    "--color-text-secondary": ["#655691", "#B4A8D9"],
    "--color-border": ["#E2D9FF", "#352A55"],
    "--color-border-emphasized": ["#C9B8FF", "#4A3A75"],
    // input edges need 3:1 so fields stay findable; card borders above stay soft
    "--color-border-control": ["#7E6CC4", "#A78BFA"],
    "--color-text-accent": ["#6A45E8", "#A78BFA"],
    "--focus-outline-color": ["#6A45E8", "#A78BFA"],
    // body font Outfit (locked by Deep 21 Dec 2026); headings Fredoka
    "--font-family-body": "var(--font-outfit), sans-serif",
    "--font-family-heading": "var(--font-fredoka), sans-serif",
    // roomier controls: fields, buttons and nav rows all clear 44px targets
    "--size-element-sm": "36px",
    "--size-element-md": "44px",
    "--size-element-lg": "48px",
  },
  components: {
    button: {
      "variant:primary": {
        color: "var(--color-on-accent)",
      },
    },
  },
});
