/* 도메인 루트(더현장 경매임장센터 안내 페이지) — 서비스 워커 v1.0.0
   - 루트("/") 안내 페이지만 오프라인 대비로 캐시합니다.
   - 그 외 모든 요청은 가로채지 않습니다. (하위 앱들은 각자 자신의 서비스워커 범위를 사용)
*/
const VERSION = 'root-gateway-v1.0.0';
const SHELL_CACHE = VERSION + '-shell';
const ASSETS = ['./', './index.html', './manifest.webmanifest'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    await Promise.all(ASSETS.map(async (url) => {
      try {
        const res = await fetch(new Request(url, { cache: 'reload' }));
        if (res && res.ok) await cache.put(url, res.clone());
      } catch (_) {}
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== SHELL_CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== location.origin) return;
  // 루트 안내 페이지 문서 요청만 다룹니다. 그 외 요청은 브라우저 기본 동작에 맡깁니다.
  if (req.mode === 'navigate' && (url.pathname === '/' || url.pathname === '/index.html')) {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.ok) {
          const cache = await caches.open(SHELL_CACHE);
          cache.put('/index.html', fresh.clone()).catch(() => {});
        }
        return fresh;
      } catch (_) {
        const cache = await caches.open(SHELL_CACHE);
        const hit = (await cache.match('/index.html')) || (await cache.match('/'));
        return hit || new Response('오프라인 상태입니다.', { status: 503, statusText: 'Offline', headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      }
    })());
  }
});
