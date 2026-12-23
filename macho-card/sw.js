/* 마초마린카페 디지털 명함 — 오프라인 서비스 워커 */
const CACHE = 'macho-card-v3';
const CACHE_PREFIX = 'macho-card-'; /* 같은 도메인(origin)의 다른 앱 캐시는 건드리지 않는다 */
const CORE = [
  './',
  './index.html',
  './manifest.json',
  './qrcode.min.js',
  './qr-a.png',
  './img/boat_a.webp',
  './qr-b.png',
  './qr-c.png',
  './qr-naver.png',
  './macho_marine_cafe.vcf',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-512-maskable.png',
  './icons/apple-touch-icon.png',
  './fonts/Cinzel-sub.woff2',
  './fonts/Marcellus-sub.woff2',
  './fonts/Montserrat-sub-400.woff2',
  './fonts/Montserrat-sub-500.woff2',
  './fonts/Montserrat-sub-600.woff2',
  './fonts/Montserrat-sub-700.woff2',
  './fonts/NotoSansKR-sub-400.woff2',
  './fonts/NotoSansKR-sub-500.woff2',
  './fonts/NotoSansKR-sub-700.woff2',
  './fonts/NanumMyeongjo-sub-400.woff2',
  './fonts/NanumMyeongjo-sub-700.woff2',
  './fonts/NanumMyeongjo-sub-800.woff2'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 페이지 이동은 네트워크 우선, 실패하면 캐시된 index.html
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put('./index.html', copy));
        return res;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }

  // 정적 자산은 캐시 우선
  event.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
      }
      return res;
    }).catch(() => hit))
  );
});
