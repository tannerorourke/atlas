/**
 * The page's design tokens, as CSS variables on the root. Teal is the plan and what
 * acts on it, coral is the one activity in focus, and the sun tint marks a must;
 * no other use of those three.
 *
 * Build: npm run build
 */

import { createGlobalTheme } from "@vanilla-extract/css";

export const tokens = createGlobalTheme(":root", {
  color: {
    ink: "#16242E",
    ink2: "#3F4F5A",
    ink3: "#586873",
    edge: "#7A868E",
    line: "#E4DFD4",
    paper: "#FFFFFF",
    sand: "#F6F3EC",
    teal: "#0B6E75",
    coral: "#C8432B",
    coralTint: "#FCEDE8",
    sunTint: "#FCEFC9",
    land: "#F2EFE9",
  },
  // -- size over line height, set through 'type'; the 12 px size is for the laptop only
  text: {
    title: "24px/30px",
    value: "20px/26px",
    heading: "17px/24px",
    body: "15px/22px",
    small: "13px/18px",
    label: "12px/16px",
  },
  font: { family: 'Figtree, "Segoe UI", system-ui, sans-serif' },
  space: { 2: "2px", 4: "4px", 6: "6px", 8: "8px", 10: "10px", 12: "12px", 16: "16px", 24: "24px" },
  radius: { control: "8px", card: "12px", floating: "16px", pill: "999px" },
  shadow: {
    raised: "0 1px 2px rgba(22, 36, 46, .2)",
    lift: "0 1px 2px rgba(22, 36, 46, .16), 0 6px 16px rgba(22, 36, 46, .12)",
  },
});

export const phone = "(width < 720px)";
