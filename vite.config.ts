import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
export default defineConfig({
  base: './',
  plugins: [react(), VitePWA({
    registerType: 'autoUpdate',
    manifest: { name: 'ATHLETE OS', short_name: 'ATHLETE', lang: 'fa', dir: 'rtl', display: 'standalone',
      start_url: './', background_color: '#1b1033', theme_color: '#1b1033',
      icons: [192, 512].map(s => ({ src: `icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png' })) }
  })]
});
