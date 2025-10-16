import { defineConfig } from 'astro/config';
import vue from '@astrojs/vue';
import tailwind from '@astrojs/tailwind';
import node from '@astrojs/node';

// Astro with SSR via Node adapter
export default defineConfig({
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  integrations: [vue(), tailwind()],
  // Note: Astro DB integration removed - using libSQL directly instead
  vite: {
    server: {
      allowedHosts: ['a5418c8e9f7b.ngrok-free.app']  // Add your ngrok URL here
    },    
    optimizeDeps: {
      exclude: ['@libsql/client'],
    },
  },
});
