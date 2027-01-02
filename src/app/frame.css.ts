/**
 * The frame's two layouts, and the page with one line on it.
 *
 * Build: npm run build
 */

import { style } from "@vanilla-extract/css";
import { phone, tokens } from "../theme/tokens.css.ts";
import { type } from "../theme/type.ts";

const { color, shadow, space } = tokens;

export const frame = style({
  display: "grid",
  height: "100dvh",
  gridTemplate: `"top map" auto "list map" minmax(0, 1fr) / 440px minmax(0, 1fr)`,
  // -- one sheet behind the heading and the list, so its shadow on the map has no seam
  "::before": {
    content: "",
    gridArea: "1 / 1 / 3 / 2",
    zIndex: 1,
    background: color.paper,
    borderRight: `1px solid ${color.line}`,
    boxShadow: shadow.lift,
  },
  "@media": {
    [phone]: {
      // -- on a short screen the list keeps its least height and the page scrolls
      gridTemplate: `"top" auto "map" 244px "list" minmax(120px, 1fr) / minmax(0, 1fr)`,
      "::before": { content: "none" },
    },
  },
});

export const top = style({
  gridArea: "top",
  zIndex: 2,
  padding: space[12],
  "@media": { [phone]: { paddingTop: space[8], paddingBottom: space[8] } },
});

export const heading = style({
  ...type("title", 800),
  padding: `${space[12]} ${space[4]} 0`,
  letterSpacing: "-.01em",
  overflowWrap: "anywhere",
  "@media": { [phone]: { paddingTop: space[8] } },
});

// -- a stacking order of its own keeps the map's layers under the sheet's shadow
export const map = style({
  gridArea: "map",
  position: "relative",
  isolation: "isolate",
  overflow: "hidden",
  background: color.land,
});

export const list = style({ gridArea: "list", zIndex: 2, overflowY: "auto" });

export const notice = style({ padding: space[24] });
