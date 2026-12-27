import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',   // GitHub Pages 의 /festi/ 아래에서도, 로컬에서도 같은 빌드가 동작하게
  plugins: [react()],
  server: { port: 5173, strictPort: true, fs: { allow: ['..'] } },   // ../shared 를 읽으려고
});
