import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { ABOUT, LINE, NAME, SITE, capital } from './site/name.ts';

const path = (file: string) => fileURLToPath(new URL(file, import.meta.url));

const WORDS: Record<string, string> = { TITLE: `${capital(NAME)}: ${LINE}`, ABOUT, ADDRESS: SITE };
const words = { name: 'words', transformIndexHtml: (html: string) => html.replace(/%([A-Z]+)%/g, (all, key: string) => WORDS[key] ?? all) };

export default defineConfig({
  root: 'site',
  plugins: [react(), words],
  resolve: { alias: [{ find: /^nodkin\/(ghosts|marbles|cats|clouds)$/, replacement: path('./src/react/') + '$1.tsx' }, { find: /^nodkin\/vanilla$/, replacement: path('./src/vanilla.ts') }, { find: /^nodkin$/, replacement: path('./src/index.tsx') }] },
  build: { outDir: '../site-dist', emptyOutDir: true },
  server: { port: 4410, strictPort: true },
  preview: { port: 4410, strictPort: true },
});
