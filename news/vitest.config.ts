import { defineConfig } from 'vitest/config'

// Unit tests run in plain Node, without the Workers runtime.
export default defineConfig({
  define: { __INSTANCE__: JSON.stringify('carl') },
  test: { include: ['test/**/*.test.ts'] },
})
