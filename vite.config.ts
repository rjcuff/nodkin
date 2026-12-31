import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { ABOUT, LINE, NAME, capital } from './site/name.ts';

const path = (file: string) => fileURLToPath(new URL(file, import.meta.url));

// Other sites only show a share picture with a whole address. Vercel knows it when it builds
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const WORDS: Record<string, string> = { TITLE: `${capital(NAME)}: ${LINE}`, ABOUT, ADDRESS: host ? `https://${host}` : '' };
const words = { name: 'words', transformIndexHtml: (html: string) => html.replace(/%([A-Z]+)%/g, (all, key: string) => WORDS[key] ?? all) };

export default defineConfig({
  root: 'site',
  plugins: [react(), words],
  resolve: { alias: [{ find: /^boolings\/(ghosts|marbles)$/, replacement: path('./src/react/') + '$1.tsx' }, { find: /^boolings\/vanilla$/, replacement: path('./src/vanilla.ts') }, { find: /^boolings$/, replacement: path('./src/index.tsx') }] },
  build: { outDir: '../site-dist', emptyOutDir: true },
  server: { port: 4410, strictPort: true },
  preview: { port: 4410, strictPort: true },
});
