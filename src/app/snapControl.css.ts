/**
 * The snap-point control: a sand track with the current entry raised on it.
 *
 * Build: npm run build
 */

import { style } from "@vanilla-extract/css";
import { phone, tokens } from "../theme/tokens.css.ts";
import { type } from "../theme/type.ts";

const { color, radius, shadow, space } = tokens;

export const control = style({
  display: "flex",
  gap: space[4],
  padding: space[4],
  borderRadius: radius.card,
  background: color.sand,
});

export const entry = style({
  flex: 1,
  minWidth: 0,
  height: "44px",
  padding: `${space[4]} ${space[12]}`,
  border: 0,
  borderRadius: radius.control,
  background: "none",
  textAlign: "left",
  cursor: "pointer",
  selectors: {
    "&[aria-current]": { background: color.paper, boxShadow: shadow.raised },
  },
  "@media": { [phone]: { height: "48px", padding: `${space[4]} ${space[10]}` } },
});

export const label = style({
  ...type("label", 400),
  display: "block",
  color: color.ink3,
  selectors: { [`${entry}[aria-current] &`]: { color: color.teal, fontWeight: 700 } },
  "@media": { [phone]: type("small", 400) },
});

export const name = style({
  display: "block",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  fontWeight: 600,
  lineHeight: "20px",
  selectors: { [`${entry}[aria-current] &`]: { fontWeight: 800 } },
});
