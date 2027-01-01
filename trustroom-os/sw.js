/* 트러스트-룸 OS — 서비스워커 (캐시 prefix: trustroom-os- · 버전 trustroom-os-v3)
   - v3: 탭 6 '🏠 2027 거주·세금·대출 1초 판독기' 업그레이드 반영 (문서 network-first로 즉시 갱신)
   - v2: 탭 5 '⏰ 계약 기일 추적기 (D-Day 보드)' 업그레이드 반영
   - 문서(HTML)는 network-first → 실패 시 캐시된 셸 (오프라인에서도 열림)
   - 정적 자산(매니페스트·아이콘·썸네일 jpg)은 캐시 우선 + 백그라운드 갱신
   - 대용량 영상(mp4, 합 97MB)은 precache에 넣지 않고 가로채지 않는다 (Range 요청 그대로 통과)
   - /trustroom-os/ 범위 밖(/shared/*.js 등)·외부 도메인은 가로채지 않는다 */
const CACHE_PREFIX = 'trustroom-os-';
const CACHE = 'trustroom-os-v3';
const ASSETS = [
  './', './index.html', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png', './icons/favicon-32.png',
  './videos/ep01_thumb.jpg', './videos/ep02_thumb.jpg',
  './videos/ep03_thumb.jpg', './videos/ep04_thumb.jpg'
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
      .then((keys) => Promise.all(
        keys.filter((k) => k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  let url;
  try { url = new URL(request.url); } catch (_) { return; }
  if (url.origin !== self.location.origin) return; /* 외부 링크는 가로채지 않음 */
  const scopePath = new URL(self.registration.scope).pathname;
  if (url.pathname.indexOf(scopePath) !== 0) return;
  /* 영상 파일·Range 요청은 서비스워커를 거치지 않고 브라우저가 직접 스트리밍 */
  if (/\.mp4$/i.test(url.pathname) || request.headers.has('range')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request, { cache: 'no-store' })
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put('./index.html', copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match('./')))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((hit) => {
      const net = fetch(request)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => hit);
      return hit || net;
    })
  );
});
