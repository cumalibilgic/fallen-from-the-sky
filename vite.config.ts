import { defineConfig } from "vite";
import { storyPages } from "./scripts/story-pages";

export default defineConfig({
  // Relative paths keep the build working under any GitHub Pages sub-path.
  base: "./",
  plugins: [storyPages()],
  server: { port: 4173, strictPort: true },
  build: { target: "es2022", chunkSizeWarningLimit: 800 },
});
