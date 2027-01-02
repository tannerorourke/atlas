/**
 * The looks of a mark: the line, the dots, and the labels beside them.
 *
 * Build: npm run build
 */

import { style } from "@vanilla-extract/css";
import { phone, tokens } from "../theme/tokens.css.ts";
import { type } from "../theme/type.ts";

const { color, radius, shadow, space } = tokens;

const DARK_RING = "drop-shadow(0 0 1px rgba(22, 36, 46, .6))";

export const layer = style({ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" });

export const drawing = style({ position: "absolute", width: "100%", height: "100%" });

const route = style({ fill: "none", strokeLinecap: "round", strokeLinejoin: "round" });
export const casing = style([route, { stroke: color.paper, strokeWidth: 7 }]);
export const line = style([route, { stroke: color.teal, strokeWidth: 4 }]);
export const arrow = style({ fill: color.teal, stroke: color.paper, strokeWidth: 1.5 });

// -- three days in a row differ in lightness; the word beside the dot says which day it is
export const dot = [
  { fill: color.teal, stroke: color.paper },
  { fill: color.paper, stroke: color.teal },
  { fill: color.ink, stroke: color.paper },
].map((shade) => style({ ...shade, strokeWidth: 2, filter: DARK_RING }));

const label = style({
  position: "absolute",
  top: 0,
  left: 0,
  background: color.paper,
  boxShadow: shadow.lift,
  whiteSpace: "nowrap",
});

const pillShape = style({
  ...type("small", 700),
  display: "flex",
  alignItems: "center",
  height: "26px",
  border: `1.5px solid ${color.teal}`,
  borderRadius: radius.pill,
});

export const pill = style([label, pillShape, { padding: `0 ${space[8]}` }]);

export const shared = style([label, pillShape, { justifyContent: "center" }]);

export const words = style({ overflow: "hidden", textOverflow: "ellipsis" });

export const tag = style([
  label,
  {
    ...type("small", 600),
    display: "flex",
    alignItems: "center",
    gap: space[6],
    height: "26px",
    padding: `0 ${space[10]} 0 ${space[2]}`,
    border: `1px solid ${color.line}`,
    borderRadius: radius.pill,
  },
]);

const badgeShape = style({
  ...type("label", 700),
  flex: "none",
  height: "20px",
  padding: `0 ${space[8]}`,
  borderRadius: radius.pill,
  lineHeight: "20px",
  "@media": { [phone]: { fontSize: "13px" } },
});

export const badge = [
  { background: color.teal, color: color.paper },
  { background: color.paper, boxShadow: `inset 0 0 0 1.5px ${color.teal}` },
  { background: color.ink, color: color.paper },
].map((shade) => style([badgeShape, shade]));

export const city = style([
  label,
  {
    padding: `${space[4]} ${space[10]}`,
    border: `1.5px solid ${color.teal}`,
    borderRadius: radius.control,
  },
]);

export const cityName = style([words, { display: "block", fontWeight: 700, lineHeight: "20px" }]);

export const cityDays = style([
  words,
  { ...type("label", 400), display: "block", color: color.ink3, "@media": { [phone]: type("small", 400) } },
]);
