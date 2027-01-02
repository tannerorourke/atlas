/**
 * Figtree, served with the page, and the rules every element starts from.
 *
 * Build: npm run build
 */

import { globalFontFace, globalStyle } from "@vanilla-extract/css";
import { tokens } from "./tokens.css.ts";
import { type } from "./type.ts";
import extra from "./fonts/figtree-extra-wght-normal.woff2";
import latin from "./fonts/figtree-latin-wght-normal.woff2";
import latinExt from "./fonts/figtree-latin-ext-wght-normal.woff2";

const face = (file: string, unicodeRange: string) => ({
  src: `url("${file}") format("woff2")`,
  fontWeight: "300 900",
  fontDisplay: "swap" as const,
  unicodeRange,
});

// -- one face per script, so a browser fetches only the files a trip's text needs
globalFontFace("Figtree", [
  face(
    latinExt,
    "U+D, U+20, U+A0, U+100-113, U+116-127, U+12A-12B, U+12E-130, U+132-137, U+139-13E, U+141-148, U+14A-14D, U+150-151, U+154-161, U+164-165, U+16A-17E, U+1CD-1CE, U+218-21B, U+237, U+2C7, U+2DD, U+300-304, U+306-308, U+30A-30C, U+326-328, U+1E80-1E85, U+1E9E, U+1EF2-1EF3, U+2020, U+20B9",
  ),
  face(
    latin,
    "U+D, U+20-7E, U+A0-AC, U+AE-FF, U+131, U+152-153, U+2C6, U+2DA, U+2DC, U+300-301, U+303-304, U+308, U+2013-2014, U+2018-201A, U+201C-201E, U+2022, U+2026, U+2039-203A, U+2044, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215",
  ),
  face(
    extra,
    "U+2D8-2D9, U+2DB, U+312, U+2021, U+2070, U+2074-2079, U+2080-2089, U+215B-215E, U+2190, U+2192, U+2196-2199, U+2260, U+2264-2265",
  ),
]);

globalStyle("*, *::before, *::after", { boxSizing: "border-box" });

globalStyle("body", {
  margin: 0,
  background: tokens.color.paper,
  color: tokens.color.ink,
  ...type("body", 400),
});

globalStyle("h1, p", { margin: 0 });
globalStyle("button", { font: "inherit", color: "inherit" });
globalStyle("a", { color: tokens.color.teal });
globalStyle("a:hover", { color: tokens.color.ink });
globalStyle(":focus-visible", { outline: `2px solid ${tokens.color.ink}`, outlineOffset: "2px" });
