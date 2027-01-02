/**
 * Where the page is: a snap point's level, and the day that stays in view across
 * all three.
 *
 * Check: npm run check
 */

export interface View {
  level: "trip" | "stay" | "day";
  dayIndex: number;
}
