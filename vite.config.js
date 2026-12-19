import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Builds both a standard Vite dev server and a 100% self-contained single-file
// HTML bundle in dist/index.html so it works offline while connected to the
// mirror's Wi-Fi AP with zero backend and zero internet access.
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  base: './',
  server: {
    port: 5173,
    host: true,
  },
});