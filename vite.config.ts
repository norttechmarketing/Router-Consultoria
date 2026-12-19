import { defineConfig } from 'vite';
import { resolve } from 'node:path';
// Duas páginas: o site (index.html, pré-renderizado) e o painel do catálogo (admin.html).
export default defineConfig({
  build: { rollupOptions: { input: { main: resolve(import.meta.dirname, 'index.html'), admin: resolve(import.meta.dirname, 'admin.html') } } },
});
