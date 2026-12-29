/* 마초마린카페 랜딩·웰컴팩 — 서비스워커 (캐시 prefix: machomarine- · 버전 machomarine-v3)
   - 문서(HTML)는 network-first → 실패 시 캐시된 셸
   - 정적 자산(아이콘·매니페스트·QR)은 캐시 우선 + 백그라운드 갱신
   - /machomarine/ 범위 밖(/shared/*.js 등)·외부 도메인은 가로채지 않는다 */
const CACHE_PREFIX = 'machomarine-';
const CACHE = 'machomarine-v3';
const SHELL_PAGES = ['./index.html', './welcome.html'];
const ASSETS = [
  './', './index.html', './welcome.html',
  './manifest.json', './welcome-qr.png', './llms.txt', './llms-full.txt', './schema.jsonld',
  './icons/icon-192.png', './icons/icon-512.png',
  './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'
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

function shellFor(url) {
  var p = url.pathname || '';
  if (p.indexOf('welcome') >= 0) return './welcome.html';
  return './index.html';
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  let url;
  try { url = new URL(request.url); } catch (_) { return; }
  if (url.origin !== self.location.origin) return; /* 외부 링크·공유 스크립트는 가로채지 않음 */
  const scopePath = new URL(self.registration.scope).pathname;
  if (url.pathname.indexOf(scopePath) !== 0) return;

  if (request.mode === 'navigate') {
    const shell = shellFor(url);
    event.respondWith(
      fetch(request, { cache: 'no-store' })
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(shell, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(shell).then((r) => r || caches.match('./index.html')))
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
