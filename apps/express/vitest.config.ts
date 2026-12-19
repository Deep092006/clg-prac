// test settings: bcrypt is slow on small machines, give tests room
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    testTimeout: 30000,
    // test files share one db, run them one by one
    fileParallelism: false,
    hookTimeout: 60000,
  },
});
