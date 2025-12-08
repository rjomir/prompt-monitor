import { resolve } from 'path';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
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
});
