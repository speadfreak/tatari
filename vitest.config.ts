import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
    env: { DATABASE_URL: "postgresql://test:test@localhost:5432/test?sslmode=disable" },
  },
  resolve: {
    alias: { "@": path.resolve(process.cwd(), "src") },
  },
});
