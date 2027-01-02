/**
 * The page with no trip to open: one line, and the way to the sample.
 *
 * Run: npm run dev
 */

import { notice } from "./frame.css.ts";

export const Landing = () => (
  <main className={notice}>
    <p>
      Atlas lays a trip out day by day on one map. <a href="?demo">Open the sample trip</a>
    </p>
  </main>
);
