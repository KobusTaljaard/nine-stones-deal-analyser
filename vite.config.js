import { defineConfig, configDefaults } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    target: "es2019",
    sourcemap: false,
  },
  test: {
    exclude: [...configDefaults.exclude, ".claude/**"],
  },
});
