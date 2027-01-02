/**
 * Builds the page into static files served under '/atlas/', the path GitHub Pages
 * gives this repository.
 *
 * Run: npm run dev | npm run build
 */

import { vanillaExtractPlugin } from "@vanilla-extract/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  base: "/atlas/",
  plugins: [react(), vanillaExtractPlugin()],
  // -- a font written into the stylesheet would reach visitors whose text never needs it
  build: { assetsInlineLimit: 0 },
});
