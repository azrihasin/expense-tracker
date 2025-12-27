import path from "path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@pureui/button": path.resolve(__dirname, "./@/components/ui/button.tsx"),
      "@pureui/badge": path.resolve(__dirname, "./@/components/ui/badge.tsx"),
    },
  },
});
