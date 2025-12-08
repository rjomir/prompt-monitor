import { resolve } from 'path';

import { defineConfig } from 'vite';

export default defineConfig({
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
});
