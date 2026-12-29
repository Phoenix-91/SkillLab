import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'vendor', test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            {
              name: 'router',
              test: /[\\/]node_modules[\\/](react-router(-dom)?|@remix-run[\\/]router)[\\/]/,
            },
          ],
        },
      },
    },
  },
  server: {
    port: 5173,
    // Vercel routes /api itself. Proxy only for standalone Vite development.
    proxy: process.env.VERCEL ? undefined : {
      '/api': { target: 'http://localhost:5000', ws: true },
    },
    host: 'localhost',
  },
  preview: {
    port: 4173,
    host: 'localhost',
  },
});
