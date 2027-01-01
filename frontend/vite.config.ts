import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/** 인터넷 없이 열 때 쓸 파일 목록을 넣어 sw.js 를 만든다. 내용이 하나라도 바뀌면 버전이 바뀐다 */
function offline(): Plugin {
  return {
    name: 'festi-offline', apply: 'build', enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const files = readdirSync('public', { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => `${f.parentPath}/${f.name}`.replaceAll('\\', '/'));
        const source = readFileSync('sw.js', 'utf8'), hash = createHash('sha256').update(source);
        for (const f of files.sort()) hash.update(f).update(readFileSync(f));
        for (const [name, f] of Object.entries(bundle).sort(([a], [b]) => a.localeCompare(b))) hash.update(name).update(f.type === 'chunk' ? f.code : f.source);
        const list = ['./', ...Object.keys(bundle).filter(f => f !== 'index.html'), ...files.map(f => f.slice('public/'.length))];
        this.emitFile({ type: 'asset', fileName: 'sw.js', source: source.replace('__VERSION__', () => hash.digest('hex').slice(0, 12)).replace('__FILES__', () => JSON.stringify(list)) });
      },
    },
  };
}

export default defineConfig({
  base: './',   // GitHub Pages 의 /festi/ 아래에서도, 로컬에서도 같은 빌드가 동작하게
  plugins: [react(), offline()],
  server: { port: 5173, strictPort: true, fs: { allow: ['..'] } },   // ../shared 를 읽으려고
});
