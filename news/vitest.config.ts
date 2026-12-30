import { defineConfig } from 'vitest/config'

// Unit tests run in plain Node, without the Workers runtime.
export default defineConfig({
  test: { include: ['test/**/*.test.ts'] },
})
