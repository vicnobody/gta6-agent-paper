import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  base: './',
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@data': path.resolve(__dirname, 'src/data'),
      '@research': path.resolve(__dirname, 'research'),
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'index.html'),
        slides: path.resolve(__dirname, 'slides/index.html'),
      },
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'lucide-react'],
          katex: ['katex'],
        },
      },
    },
  },
});
