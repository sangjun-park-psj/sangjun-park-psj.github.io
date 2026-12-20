/* 앱부티크 (App Boutique) · 통합관리 — 서비스워커 v2.0.0 (통합 v13)
   - 설치 시 셸을 새로 받고 self.skipWaiting()으로 즉시 활성화
   - 활성화 시 현재 캐시 외 모든 이전 캐시 삭제 + self.clients.claim()
   - HTML 내비게이션 · JS/CSS/데이터 모두 network-first(cache: 'no-store') → 오프라인일 때만 캐시
   - 기존에 설치된 관제판 앱도 다시 열면 최신 통합 버전으로 자동 갱신 */
const VERSION = 'appboutique-control-v2.0.0';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png', './favicon-32.png', './favicon.ico'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await Promise.all(SHELL.map(async (url) => {
      try { const res = await fetch(new Request(url, { cache: 'reload' })); if (res && (res.ok || res.type === 'opaque')) await cache.put(url, res.clone()); } catch (_) {}
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => { if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    try {
      const res = await fetch(req, { cache: 'no-store' });
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(VERSION).then((cache) => cache.put(req, copy)).catch(() => {});
      }
      return res;
    } catch (e) {
      const cache = await caches.open(VERSION);
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') {
        const shell = (await cache.match('./index.html')) || (await cache.match('./'));
        if (shell) return shell;
      }
      return new Response('', { status: 504, statusText: 'Offline' });
    }
  })());
});
