/**
 * Sets type at a size of the scale, with the numerals a column of times needs.
 *
 * Build: npm run build
 */

import { tokens } from "./tokens.css.ts";

// -- the 'font' shorthand resets the numerals, so the two are always set together
export const type = (size: keyof typeof tokens.text, weight: number) => ({
  font: `${weight} ${tokens.text[size]} ${tokens.font.family}`,
  fontVariantNumeric: "tabular-nums" as const,
});
