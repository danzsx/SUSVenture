import { defineConfig, type Plugin } from 'vite';
import { resolve } from 'node:path';

function tmjJsonPlugin(): Plugin {
  return {
    name: 'susventure-tmj-json',
    transform(code, id) {
      if (id.endsWith('.tmj')) {
        return {
          code: `export default ${code};`,
          map: null,
        };
      }
      return null;
    },
  };
}

export default defineConfig({
  plugins: [tmjJsonPlugin()],
  resolve: {
    alias: {
      '@core': resolve(__dirname, 'src/core'),
      '@schemas': resolve(__dirname, 'src/schemas'),
      '@game': resolve(__dirname, 'src/game'),
      '@ui': resolve(__dirname, 'src/ui'),
      '@dev': resolve(__dirname, 'src/dev'),
      '@content': resolve(__dirname, 'content'),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
  preview: {
    port: 4173,
    strictPort: true,
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-phaser': ['phaser'],
          'vendor-zod': ['zod'],
        },
      },
    },
  },
});
