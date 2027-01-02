/**
 * The map's background, its zoom buttons, its credit and its one notice.
 *
 * Build: npm run build
 */

import { globalStyle, style } from "@vanilla-extract/css";
import { phone, tokens } from "../theme/tokens.css.ts";
import { type } from "../theme/type.ts";

const { color, radius, shadow, space } = tokens;

// -- a phone too narrow for the credit on one line
const narrowPhone = "(width < 370px)";
const HAS_CREDIT = ":has(.maplibregl-ctrl-attrib a)";

export const background = style({ width: "100%", height: "100%" });

// -- the map's edge would cut a ring drawn outside it
globalStyle(`${background} canvas:focus-visible`, { outlineOffset: "-4px" });
globalStyle(`${background} .maplibregl-ctrl-attrib`, { ...type("small", 400), color: color.ink3 });

export const notice = style({
  ...type("small", 400),
  position: "absolute",
  left: space[16],
  bottom: space[16],
  padding: `${space[6]} ${space[10]}`,
  borderRadius: radius.control,
  background: color.paper,
  color: color.ink2,
  boxShadow: shadow.lift,
  // -- on a phone the line wraps before it reaches the zoom buttons, and stands above the credit, which spans the map
  "@media": {
    [phone]: {
      bottom: space[8],
      maxWidth: "calc(100% - 76px)",
      selectors: { [`${background}${HAS_CREDIT} ~ &`]: { bottom: "32px" } },
    },
    [narrowPhone]: { selectors: { [`${background}${HAS_CREDIT} ~ &`]: { bottom: "48px" } } },
  },
});

// -- clear of the map's credit, which runs along the bottom edge
export const zoom = style({
  position: "absolute",
  right: space[16],
  bottom: "40px",
  display: "flex",
  flexDirection: "column",
  borderRadius: radius.control,
  boxShadow: shadow.lift,
  "@media": { [phone]: { right: space[8], bottom: "32px" }, [narrowPhone]: { bottom: "48px" } },
});

export const zoomButton = style({
  ...type("value", 600),
  width: "36px",
  height: "36px",
  padding: 0,
  border: `1px solid ${color.edge}`,
  background: color.paper,
  cursor: "pointer",
  selectors: {
    "&:first-child": { borderRadius: `${radius.control} ${radius.control} 0 0` },
    "&:last-child": { borderTop: 0, borderRadius: `0 0 ${radius.control} ${radius.control}` },
    "&:focus-visible": { zIndex: 1 },
  },
  "@media": { [phone]: { width: "44px", height: "44px" } },
});
