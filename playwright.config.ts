/**
 * Runs the browser tests against the built page, rebuilt first so a run never
 * reads an older build.
 *
 * Run: npm run e2e
 */

import { defineConfig, devices } from "@playwright/test";

const PORT = 4178;
const ADDRESS = `http://localhost:${PORT}/atlas/`;

export default defineConfig({
  testDir: "tests/e2e",
  workers: 2,
  use: { ...devices["Desktop Chrome"], baseURL: ADDRESS, viewport: { width: 1440, height: 900 } },
  webServer: {
    command: `npx vite build && npx vite preview --port ${PORT} --strictPort`,
    url: ADDRESS,
  },
});
