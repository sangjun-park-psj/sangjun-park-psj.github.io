/* 이미온 IMION — 서비스 워커 (v1.4)
   전략
   - 문서(HTML) 요청: network-first (4초 타임아웃) → 실패 시 캐시된 셸
   - 정적 자산(아이콘·매니페스트·이미지): stale-while-revalidate
   - 그 외 전부: 캐시하지 않고 그대로 통과
     · Google Forms 사전신청 전송(POST, docs.google.com)은 절대 가로채지 않는다
     · 외부 도메인·비GET 요청도 손대지 않는다
*/
const VERSION = 'imion-v1.4.1';
const SHELL_CACHE = VERSION + '-shell';
const ASSET_CACHE = VERSION + '-assets';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './favicon-32.png'
];
const NETWORK_TIMEOUT = 4000;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    // 하나가 없더라도 설치가 깨지지 않게 항목별로 담는다
    await Promise.all(SHELL.map(async (url) => {
      try {
        const res = await fetch(new Request(url, { cache: 'reload' }));
        if (res && (res.ok || res.type === 'opaque')) await cache.put(url, res.clone());
      } catch (_) { /* 오프라인 설치 등 — 나중에 채워진다 */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.indexOf('imion-') === 0 && !k.startsWith(VERSION)).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

function timeout(ms) {
  return new Promise((resolve) => setTimeout(() => resolve(null), ms));
}

/* 문서: network-first (온라인이면 항상 최신, 끊기면 캐시) */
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

  // 마지막 수단: 네트워크 결과를 기다린다(없으면 브라우저 기본 오류)
  return (await fresh) || Response.error();
}

/* 정적 자산: stale-while-revalidate */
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

  // GET 이외(폼 전송 등)는 절대 건드리지 않는다
  if (request.method !== 'GET') return;

  let url;
  try { url = new URL(request.url); } catch (_) { return; }

  // 외부 도메인(Google Forms·폰트 등)은 그대로 통과
  if (url.origin !== self.location.origin) return;

  // 이미온 범위 밖은 통과
  if (!url.pathname.startsWith('/imion/')) return;

  if (request.mode === 'navigate' || request.destination === 'document') {
    event.respondWith(handleDocument(request));
    return;
  }

  event.respondWith(handleAsset(request));
});
