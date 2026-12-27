/* 토지보상 판독기 — 오프라인 캐시 서비스워커 (v3 · 2026-12-27 🎬 박쌤 강의 탭 · 앱 내장 MP4)
   - 문서(HTML): 네트워크 우선, 실패 시 캐시 셸 → offline.html
   - 정적 자산(아이콘·매니페스트·오프라인·데이터·설치 스크립트): 캐시 우선 + 뒤에서 갱신
   - 외부 도메인·비GET 요청은 가로채지 않는다 (앱 자체는 외부 요청 없음)
*/
const CACHE = 'landcomp-v3';
const SHELL = './index.html';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './offline.html',
  './shared/pwa-install.js',
  './data/comp_items.json',
  './gate.js',
  './lectures.css',
  './lectures.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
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
      // 자기 prefix(landcomp-*) 캐시만 정리한다 — 같은 origin의 다른 앱(app-boutique-*, control 등) 캐시는 건드리지 않는다.
      .then((keys) => Promise.all(keys.filter((k) => k.indexOf('landcomp-') === 0 && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const scopePath = new URL(self.registration.scope).pathname;

  // 🎬 박쌤 강의 MP4(videos/)는 오프라인 프리캐시·런타임 캐시 대상에서 제외
  if (url.pathname.indexOf(scopePath + 'videos/') === 0) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(SHELL, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match(SHELL).then((r) => r || caches.match('./offline.html')))
    );
    return;
  }

  // data/comp_items.json: 네트워크 우선(주간 갱신 반영), 실패 시 캐시
  if (url.pathname.indexOf('/data/comp_items.json') >= 0) {
    event.respondWith(
      fetch(request).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(request, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match(request))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const fetchPromise = fetch(request).then((res) => {
        if (res && res.ok) caches.open(CACHE).then((c) => c.put(request, res.clone())).catch(() => {});
        return res;
      }).catch(() => cached || caches.match('./offline.html'));
      return cached || fetchPromise;
    })
  );
});
