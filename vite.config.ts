import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

import { copyIndexHtmlTo404 } from './scripts/copySpa404.ts';
import { devArtFixturesPlugin } from './scripts/devArtFixturesPlugin.ts';

function spa404Fallback(): Plugin {
  let outDir = 'dist';

  return {
    name: 'spa404-fallback',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      copyIndexHtmlTo404(resolve(outDir));
    },
  };
}

export default defineConfig({
  base: '/otcp/',
  plugins: [react(), tailwindcss(), devArtFixturesPlugin(), spa404Fallback()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) {
            return undefined;
          }
          if (id.includes('react-dom') || id.includes('react-router') || id.includes('/react/')) {
            return 'vendor-react';
          }
          if (id.includes('@supabase')) {
            return 'vendor-supabase';
          }
          return 'vendor-misc';
        },
      },
    },
  },
  test: {
    environment: 'node',
    setupFiles: ['tests/setup.ts'],
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx', 'tests/**/*.test.ts', 'spikes/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/shared/schema/**/*.ts', 'src/exportCodec/**/*.ts'],
      exclude: ['**/*.test.ts', '**/*.test.tsx'],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 70,
        statements: 80,
      },
    },
  },
});
