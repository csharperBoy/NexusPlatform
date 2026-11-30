import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    // فقط تست‌های داخل components/Generic را در این فاز می‌گیریم.
    // بعداً می‌توان به 'src/**/*.{test,spec}.{ts,tsx}' گسترش داد.
    include: [
      'src/core/components/Generic/**/*.{test,spec}.{ts,tsx}',
    ],
    exclude: ['**/node_modules/**', '**/dist/**', '**/build/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/core/components/Generic/domain/**'],
      exclude: ['**/__tests__/**', '**/*.test.ts'],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
});