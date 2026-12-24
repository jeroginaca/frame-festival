// @ts-check
import { defineConfig } from "astro/config";

export default defineConfig({
  // Strip whitespace between tags like Webflow does, so inline layout matches.
  compressHTML: true,
  // Keep the -webkit- prefixes Webflow ships.
  vite: { build: { cssTarget: ["chrome107", "safari15.4", "firefox104"] } },
});
