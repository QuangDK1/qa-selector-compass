import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { copyFileSync, existsSync, mkdirSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Plugin to copy public files
const copyPublicPlugin = () => ({
  name: 'copy-public',
  closeBundle() {
    const files = ['manifest.json', 'devtools.html', 'icon16.png', 'icon32.png', 'icon48.png', 'icon128.png'];
    files.forEach(file => {
      const src = resolve(__dirname, 'public', file);
      const dest = resolve(__dirname, 'dist', file);
      if (existsSync(src)) {
        copyFileSync(src, dest);
        console.log(`Copied ${file} to dist`);
      }
    });
  }
});

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), copyPublicPlugin()],
  build: {
    rollupOptions: {
      input: {
        // The main Panel UI
        main: resolve(__dirname, 'index.html'),
        // Popup UI
        popup: resolve(__dirname, 'popup.html'),
        // The scripts that run in the background or injected
        background: resolve(__dirname, 'src/background.ts'),
        content_script: resolve(__dirname, 'src/content_script.ts'),
        devtools_init: resolve(__dirname, 'src/devtools_init.ts'),
      },
      output: {
        // Force specific file names so manifest.json can reference them reliably
        entryFileNames: '[name].js',
        chunkFileNames: '[name].js',
        assetFileNames: '[name].[ext]'
      }
    },
    outDir: 'dist',
    emptyOutDir: true
  }
});