import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const workspaceRoot = path.resolve(process.cwd(), '../..');
  const { PORT = '4000' } = loadEnv(mode, workspaceRoot, 'PORT');
  const backendTarget = `http://localhost:${PORT}`;

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: backendTarget,
          changeOrigin: true,
        },
        '/admin/queues': {
          target: backendTarget,
          changeOrigin: true,
        },
      },
    },
  };
});
