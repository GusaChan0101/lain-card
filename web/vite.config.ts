import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  css: { transformer: "postcss", modules: { generateScopedName: "s[hash:base64:6]" } },
  build: {
    sourcemap: false,
    minify: true,
  },
});
