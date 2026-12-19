import { defineConfig } from 'vitest/config'

// Unit and component tests (Vitest + React Testing Library on jsdom).
// Tests live next to the code they test: '*.test.ts' / '*.test.tsx' (excluded from the library build).
export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: ['./test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    restoreMocks: true,
  },
})
