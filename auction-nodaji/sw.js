/* 경매노다지 (Auction Nodaji) — 오프라인 캐시 서비스워커 (v7 · 56회차 2번 2026-12 저경쟁·단독낙찰 역발상 레이더 추가)
   - 문서(HTML): 네트워크 우선, 실패 시 캐시된 셸 → offline.html
   - 정적 자산(아이콘·매니페스트·오프라인 페이지): 캐시 우선 + 뒤에서 갱신
   - 외부 도메인·비GET 요청은 가로채지 않는다 (이 앱은 외부 요청 자체가 없음)
   - 예외: 통합관리 트래커(/shared/db-tracker.js)는 오프라인에서 Firebase 요청이 실패해
     콘솔 오류를 내지 않도록, 오프라인일 때 무동작 스크립트로 대체한다 (온라인이면 원본 그대로)
*/
const CACHE = 'auctionnodaji-v7';
const SHELL = './index.html';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './offline.html',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './gate.js',
  './lectures.css',
  './lectures.js'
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
  if (url.origin !== self.location.origin) return;

  /* 통합관리 트래커(/shared/db-tracker.js):
     온라인 = 원본 그대로 받아 전달(방문·클릭 추적) / 오프라인 = 무동작 스크립트로 대체
     → 오프라인에서도 이 앱의 콘솔 오류 0건 유지 (Firebase gstatic·firestore 요청 없음) */
  if (url.pathname === '/shared/db-tracker.js') {
    event.respondWith((async () => {
      try {
        if (typeof self.navigator !== 'undefined' && self.navigator.onLine === false) throw new Error('offline');
        return await fetch(request, { cache: 'no-store' });
      } catch (_) {
        return new Response('/* offline: 통합관리 트래커 생략 */', {
          status: 200,
          headers: { 'Content-Type': 'application/javascript; charset=utf-8' }
        });
      }
    })());
    return;
  }

  const scopePath = new URL(self.registration.scope).pathname;
  if (!url.pathname.startsWith(scopePath)) return;

  /* 🎬 박쌤 강의 MP4(videos/)는 오프라인 프리캐시·런타임 캐시 대상에서 제외 */
  if (url.pathname.indexOf(scopePath + 'videos/') === 0) return;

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
        .catch(() => caches.match(SHELL).then((r) => r || caches.match('./offline.html')))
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
      }).catch(() => caches.match('./offline.html'));
    })
  );
});
