import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import legacy from '@vitejs/plugin-legacy';

export default defineConfig(() => {
  return {
    server: {
      port: 3000,
      host: '0.0.0.0',
    },
    plugins: [
      react(),

      // Legacy bundle para navegadores viejos (incluye Safari/iOS viejos)
      legacy({
        // “defaults” ya cubre bastante; agrego iOS/Safari explícito por tu caso real
        targets: ['defaults', 'iOS >= 12', 'Safari >= 12'],
      }),
    ],

    // Fuerza un target más “safe” para producción
    build: {
      target: 'es2015',
    },

    resolve: {
      alias: {
        // Dejo tu alias como estaba para no romper imports existentes
        '@': path.resolve(__dirname, '.'),
      },
    },
  };
});
