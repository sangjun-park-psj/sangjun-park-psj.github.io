/* 마크리 통합관리 Control Tower — 서비스 워커 v1.0.2
   - 문서(HTML): network-first → 실패 시 캐시된 셸
   - 정적 자산(아이콘·매니페스트): 캐시 우선 + 백그라운드 갱신
   - 외부 도메인(Firebase·gstatic 등)은 가로채지 않는다
*/
const VERSION = 'markri-control-v1.0.2';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png', './favicon-32.png', './favicon.ico'];
const NETWORK_TIMEOUT = 4000;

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
    await Promise.all(keys.filter(k => k !== VERSION && k.startsWith('markri-control')).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => { if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting(); });

function timeout(ms) { return new Promise((resolve) => setTimeout(() => resolve(null), ms)); }

async function handleDocument(request) {
  const cache = await caches.open(VERSION);
  const fresh = fetch(request, { cache: 'no-store' }).then((res) => {
    if (res && res.ok) cache.put('./index.html', res.clone()).catch(() => {});
    return res;
  }).catch(() => null);
  const res = await Promise.race([fresh, timeout(NETWORK_TIMEOUT)]);
  if (res) return res;
  const cached = (await cache.match('./index.html')) || (await cache.match('./'));
  return cached || (await fresh) || Response.error();
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') { event.respondWith(handleDocument(req)); return; }
  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const cached = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req).then((res) => { if (res && res.ok) cache.put(req, res.clone()).catch(() => {}); return res; }).catch(() => null);
    if (cached) return cached;
    return (await net) || Response.error();
  })());
});
