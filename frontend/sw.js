// 인터넷 없이도 앱이 열리게 한다. 버전과 파일 목록은 빌드할 때 vite.config.ts 가 채운다
// 주소(origin)를 marker 와 같이 쓰므로, 캐시 이름이 festi- 로 시작하는 것만 만지고 지운다
const APP = 'festi-app-__VERSION__', FONTS = 'festi-fonts', FILES = __FILES__;
const isFont = url => url.startsWith('https://fonts.googleapis.com/') || url.startsWith('https://fonts.gstatic.com/');

self.addEventListener('install', e => e.waitUntil((async () => {
  await (await caches.open(APP)).addAll(FILES.map(f => new Request(f, { cache: 'reload' })));   // 하나라도 못 받으면 예전 것을 그대로 쓴다
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('festi-app-') && k !== APP) await caches.delete(k);
  await self.clients.claim();
})()));

/** 받아 둔 글꼴이 있으면 그것을, 없으면 받아서 남긴다 */
async function font(url) {
  const kept = await caches.open(FONTS), had = await kept.match(url, { ignoreVary: true });
  if (had) return had;
  const res = await fetch(url, { mode: 'cors', credentials: 'omit' });
  if (res.ok) await kept.put(url, res.clone());
  return res;
}

// 첫 방문에는 이 파일보다 글꼴이 먼저 받아진다. 화면이 알려 준 주소를 마저 남긴다
self.addEventListener('message', e => {
  if (Array.isArray(e.data?.fonts)) e.waitUntil(Promise.allSettled(e.data.fonts.filter(u => typeof u === 'string' && isFont(u)).map(font)));
});

self.addEventListener('fetch', e => {
  const { request } = e, url = request.url;
  if (request.method !== 'GET') return;
  if (isFont(url)) { e.respondWith(font(url)); return; }
  if (!url.startsWith(self.registration.scope)) return;   // API 와 사람 확인은 건드리지 않는다
  // 화면은 언제나 남겨 둔 것부터 (?schedule= 이 무엇이든 같은 index.html). 새 버전은 이 파일이 바뀌면 뒤에서 받는다
  const key = request.mode === 'navigate' ? self.registration.scope : request;
  e.respondWith(caches.open(APP).then(c => c.match(key, { ignoreVary: true })).then(had => had ?? fetch(request)));
});
