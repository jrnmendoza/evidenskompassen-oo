import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// One file that opens with a double click. The browser refuses all traffic.
const CSP =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'";

const singleFile: Plugin = {
  name: 'single-file',
  enforce: 'post',
  generateBundle(_, bundle) {
    const page = bundle['amneskartan.html'];
    if (page?.type !== 'asset') throw new Error('amneskartan.html saknas');
    page.fileName = 'index.html';
    const art = 'data:image/webp;base64,' + readFileSync('public/duels.webp').toString('base64');
    let css = '';
    let js = '';
    for (const [name, file] of Object.entries(bundle)) {
      if (file === page) continue;
      if (file.type === 'chunk') js += file.code;
      else if (name.endsWith('.css')) css += file.source;
      else throw new Error('Filen är inte inbäddad: ' + name);
      delete bundle[name];
    }
    css = css.replace(/url\((["']?)[^"')]*duels\.webp\1\)/g, `url(${art})`);
    const html = String(page.source)
      .replace(/\s*<script type="module"[^>]*><\/script>/, '')
      .replace(/\s*<link rel="icon"[^>]*>/, '')
      .replace(/\s*<link rel="stylesheet"[^>]*>/, '')
      .replace(
        '<meta charset="UTF-8" />',
        () => `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`,
      )
      .replace('</head>', () => `<style>${css}</style></head>`)
      .replace(
        '</body>',
        () => `<script type="module">${js.replaceAll('</script', '<\\/script')}</script></body>`,
      );
    page.source = html;
  },
};

export default defineConfig({
  base: './',
  plugins: [react(), singleFile],
  build: {
    outDir: 'dist-amneskarta',
    emptyOutDir: true,
    copyPublicDir: false,
    assetsInlineLimit: 1e7,
    modulePreload: false,
    rollupOptions: { input: 'amneskartan.html' },
  },
});
