import { resolve } from 'node:path';

export default {
  base: './',
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        lasergame: resolve(import.meta.dirname, 'lasergame.html'),
      },
    },
  },
};
