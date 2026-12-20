/* 매장 단골 자동화 8단계 — 오프라인 캐시 서비스워커 (v1-owner.0)
   - 문서(HTML): 네트워크 우선, 실패 시 캐시된 셸
   - 정적 자산(아이콘·매니페스트·이미지): 캐시 우선 + 뒤에서 갱신
   - 외부 도메인(Google Forms 신청서 등)·비GET 요청은 절대 가로채지 않는다
*/
const CACHE = 'storeauto-v3';
const SHELL = '/store-auto/index.html';
const ASSETS = [
  '/store-auto/',
  SHELL,
  '/store-auto/demo-qr.html',
  '/store-auto/manifest.webmanifest',
  '/store-auto/icon-192.png',
  '/store-auto/icon-512.png',
  '/store-auto/icon-maskable-512.png',
  '/store-auto/apple-touch-icon.png',
  '/store-auto/favicon-32.png',
  '/store-auto/og-image.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.all(ASSETS.map((url) =>
        fetch(new Request(url, { cache: 'reload' }))
          .then((res) => { if (res && res.ok) return cache.put(url, res.clone()); })
          .catch(() => {})
      ))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  let url;
  try { url = new URL(request.url); } catch (_) { return; }
  if (url.origin !== self.location.origin) return;          // Google Forms 등 외부 통과
  if (!url.pathname.startsWith('/store-auto/')) return;    // 범위 밖 통과

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(SHELL, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(SHELL).then((r) => r || caches.match('/store-auto/')))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((hit) => {
      if (hit) return hit;
      return fetch(request).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(request, copy)).catch(() => {});
        }
        return res;
      });
    })
  );
});
