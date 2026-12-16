import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    environment: "node",
    env: { DATABASE_URL: "postgresql://test:test@localhost:5432/test?sslmode=disable" },
  },
  esbuild: { jsx: "automatic" },
  resolve: {
    alias: { "@": path.resolve(process.cwd(), "src") },
  },
});
