import { resolve } from 'path';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// We build three bundles separately to satisfy MV3 constraints:
// - background: ES module service worker
// - content: classic script (IIFE), single file
// - injected (mainWorld): classic script (IIFE), single file

export default [
  // Background (ESM service worker)
  defineConfig({
    plugins: [react()],
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      rollupOptions: {
        input: {
          'background/index': resolve(__dirname, 'src/background/index.ts'),
        },
        output: {
          format: 'es',
          entryFileNames: (chunk) => `${chunk.name}.js`,
          assetFileNames: 'assets/[name][extname]',
        },
      },
    },
  }),

  // Content script (IIFE, single file)
  defineConfig({
    plugins: [react()],
    build: {
      outDir: 'dist',
      emptyOutDir: false,
      cssCodeSplit: false,
      rollupOptions: {
        input: {
          'content/index': resolve(__dirname, 'src/content/index.tsx'),
        },
        output: {
          format: 'iife',
          inlineDynamicImports: true,
          entryFileNames: (chunk) => `${chunk.name}.js`,
          assetFileNames: 'assets/[name][extname]',
        },
      },
    },
  }),

  // Injected main-world script (IIFE, single file)
  defineConfig({
    build: {
      outDir: 'dist',
      emptyOutDir: false,
      rollupOptions: {
        input: {
          'injected/mainWorld': resolve(__dirname, 'src/injected/mainWorld.ts'),
        },
        output: {
          format: 'iife',
          inlineDynamicImports: true,
          entryFileNames: (chunk) => `${chunk.name}.js`,
          assetFileNames: 'assets/[name][extname]',
        },
      },
    },
  }),
];
