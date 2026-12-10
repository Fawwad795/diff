import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vitejs.dev/config/
export default defineConfig({
  // The site is served from https://fawwad795.github.io/diff/, so every asset path starts with /diff/.
  base: "/diff/",
  resolve: {
    tsconfigPaths: true,
  },
  plugins: [react(), tailwindcss()],
});
