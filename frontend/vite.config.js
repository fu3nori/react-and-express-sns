import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: Number(process.env.WEB_PORT || 5173),
    proxy: {
      '/api': {
        target: 'http://api:3003',
        changeOrigin: true
      }
    }
  }
});
