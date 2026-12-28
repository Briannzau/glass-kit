import { defineConfig } from 'vitest/config'

export default defineConfig({
  esbuild: { jsx: 'automatic' },
  test: { include: ['kit/**/*.test.ts'], environment: 'node' },
})
