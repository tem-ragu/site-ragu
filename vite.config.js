import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        ferramenta: resolve(import.meta.dirname, 'ferramenta/index.html'),
        calculadoraIfood: resolve(import.meta.dirname, 'calculadora-ifood/index.html'),
      },
    },
  },
});
