/* AI HUB — 서비스 워커 (오프라인 캐시)
   - 문서(HTML): network-first(4초 타임아웃) → 실패 시 캐시된 셸
   - 정적 자산(아이콘·매니페스트·이미지): stale-while-revalidate
   - 외부 도메인(AI API 등)·비GET 요청은 절대 가로채지 않는다
*/
const VERSION = 'ai-hub-v1.0.3';
const SHELL_CACHE = VERSION + '-shell';
const ASSET_CACHE = VERSION + '-assets';
const SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './favicon-32.png',
  './og-image.png'
];
const NETWORK_TIMEOUT = 4000;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    await Promise.all(SHELL.map(async (url) => {
      try {
        const res = await fetch(new Request(url, { cache: 'reload' }));
        if (res && (res.ok || res.type === 'opaque')) await cache.put(url, res.clone());
      } catch (_) { /* 항목별로 담고 하나가 없어도 설치는 계속 */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => !k.startsWith(VERSION)).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

function timeout(ms) {
  return new Promise((resolve) => setTimeout(() => resolve(null), ms));
}

async function handleDocument(request) {
  const cache = await caches.open(SHELL_CACHE);
  const fresh = fetch(request).then((res) => {
    if (res && res.ok) {
      cache.put('./index.html', res.clone()).catch(() => {});
      cache.put(request, res.clone()).catch(() => {});
    }
    return res;
  }).catch(() => null);

  const res = await Promise.race([fresh, timeout(NETWORK_TIMEOUT)]);
  if (res) return res;

  const cached = (await cache.match(request)) || (await cache.match('./index.html')) || (await cache.match('./'));
  if (cached) return cached;
  return (await fresh) || Response.error();
}

async function handleAsset(request) {
  const cache = await caches.open(ASSET_CACHE);
  const cached = await cache.match(request);
  const network = fetch(request).then((res) => {
    if (res && res.ok) cache.put(request, res.clone()).catch(() => {});
    return res;
  }).catch(() => null);
  if (cached) {
    network.catch(() => {});
    return cached;
  }
  const res = await network;
  if (res) return res;
  const shell = await caches.match(request, { ignoreSearch: true });
  return shell || Response.error();
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  let url;
  try { url = new URL(request.url); } catch (_) { return; }
  if (url.origin !== self.location.origin) return;      // AI API 등 외부 요청은 그대로 통과
  if (!url.pathname.startsWith('/ai-hub/')) return;     // 범위 밖 통과

  if (request.mode === 'navigate' || request.destination === 'document') {
    event.respondWith(handleDocument(request));
    return;
  }
  event.respondWith(handleAsset(request));
});
