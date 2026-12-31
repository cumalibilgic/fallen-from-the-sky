import { defineConfig } from "vite";

export default defineConfig({
  // Relative paths keep the build working under any GitHub Pages sub-path.
  base: "./",
  server: { port: 4173, strictPort: true },
  build: { target: "es2022", chunkSizeWarningLimit: 800 },
});
