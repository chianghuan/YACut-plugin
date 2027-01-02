import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function renameToPreviewHtml(): Plugin {
  return {
    name: 'rename-to-preview-html',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const entry = bundle['index.html'];
      if (entry) {
        entry.fileName = 'preview.html';
        bundle['preview.html'] = entry;
        delete bundle['index.html'];
      }
    },
  };
}

export default defineConfig({
  root: path.resolve(__dirname, 'ui'),
  plugins: [react(), tailwindcss(), viteSingleFile(), renameToPreviewHtml()],
  build: {
    outDir: path.resolve(__dirname, 'dist'),
    emptyOutDir: false,
    target: 'es2022',
    assetsInlineLimit: 100_000_000,
    cssCodeSplit: false,
    rollupOptions: {
      input: path.resolve(__dirname, 'ui/index.html'),
      output: {
        inlineDynamicImports: true,
      },
    },
  },
});
