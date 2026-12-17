/* 실전 마케팅 30단계 판매 페이지 오프라인 캐시 서비스워커 */
const CACHE = 'marketing30-v3';
const ASSETS = [
  '/marketing-30/',
  '/marketing-30/index.html',
  '/marketing-30/manifest.webmanifest?v=1',
  '/marketing-30/icon-192.png',
  '/marketing-30/icon-512.png',
  '/marketing-30/icon-maskable-512.png',
  '/marketing-30/apple-touch-icon.png',
  '/marketing-30/favicon-32.png',
  '/marketing-30/files/ebook-preview.pdf'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  /* 외부(신청서·카카오페이·카톡 등)는 캐시하지 않고 그대로 네트워크로 */
  if (url.origin !== self.location.origin) return;

  /* 페이지 이동: 네트워크 우선, 실패하면 캐시된 페이지 */
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('/marketing-30/index.html', copy));
          return res;
        })
        .catch(() => caches.match('/marketing-30/index.html').then((r) => r || caches.match('/marketing-30/')))
    );
    return;
  }

  /* 정적 파일: 캐시 우선 */
  e.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      });
    })
  );
});
