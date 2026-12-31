import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// The browser itself refuses every external request from a review build.
const offline: Plugin = {
  name: 'offline-review',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: {
        'http-equiv': 'Content-Security-Policy',
        content:
          "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; form-action 'none'",
      },
      injectTo: 'head-prepend',
    },
  ],
};

export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'review' ? [offline] : [])],
  base: './',
  build: {
    outDir: mode === 'review' ? 'dist-review' : 'dist',
    // Only the regression tests and offline review need the older survey.
    rollupOptions: {
      input: ['index.html', 'amneskartan.html', ...(['regression', 'review'].includes(mode) ? ['survey.html'] : [])],
    },
  },
}));
