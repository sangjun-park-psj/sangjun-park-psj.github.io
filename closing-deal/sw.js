/* 라스트픽(LastPick) — 오프라인 캐시 서비스워커 (v2: 할인가 엔진)
   - 문서(HTML): 네트워크 우선, 실패 시 캐시된 셸
   - 정적 자산(아이콘·매니페스트·이미지): 캐시 우선 + 뒤에서 갱신
   - 외부 도메인(Google Forms 신청서 등)·비GET 요청은 절대 가로채지 않는다
*/
const CACHE = 'lastpick-v3';
const SHELL = '/closing-deal/index.html';
const ASSETS = [
  '/closing-deal/',
  SHELL,
  '/closing-deal/manifest.webmanifest',
  '/closing-deal/icon-192.png',
  '/closing-deal/icon-512.png',
  '/closing-deal/icon-maskable-512.png',
  '/closing-deal/apple-touch-icon.png',
  '/closing-deal/favicon-32.png',
  '/closing-deal/og-image.png'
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
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith('/closing-deal/')) return;

  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(SHELL, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(SHELL).then((hit) => hit || caches.match('/closing-deal/')))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((hit) => {
      if (hit) {
        fetch(req).then((res) => {
          if (res && res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone())).catch(() => {});
        }).catch(() => {});
        return hit;
      }
      return fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match(SHELL));
    })
  );
});
