// test settings: bcrypt is slow on small machines, give tests room
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    testTimeout: 30000,
    hookTimeout: 60000,
  },
});
