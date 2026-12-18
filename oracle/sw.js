/* 오라클 아키텍트 · 개운랩(한/영) — 오프라인 캐시 서비스워커 (v1-owner.1)
   - 문서(HTML): 네트워크 우선, 실패 시 캐시된 셸
   - 정적 자산(아이콘·매니페스트·이미지): 캐시 우선 + 뒤에서 갱신
   - 외부 도메인(Google Forms 신청서 등)·비GET 요청은 절대 가로채지 않는다
*/
const CACHE = 'oracle-v5';
const SHELL_KO = '/oracle/index.html';
const SHELL_EN = '/oracle/en/index.html';
const ASSETS = [
  '/oracle/',
  SHELL_KO,
  '/oracle/manifest.webmanifest',
  '/oracle/icon-192.png',
  '/oracle/icon-512.png',
  '/oracle/icon-maskable-512.png',
  '/oracle/apple-touch-icon.png',
  '/oracle/favicon-32.png',
  '/oracle/og-image.png',
  '/oracle/en/',
  SHELL_EN,
  '/oracle/en/manifest.webmanifest',
  '/oracle/en/icon-192.png',
  '/oracle/en/icon-512.png',
  '/oracle/en/icon-maskable-512.png',
  '/oracle/en/apple-touch-icon.png',
  '/oracle/en/favicon-32.png',
  '/oracle/en/og-image.png'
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
  if (url.origin !== self.location.origin) return;         // Google Forms 등 외부 통과
  if (!url.pathname.startsWith('/oracle/')) return;       // 범위 밖 통과

  if (request.mode === 'navigate') {
    const shell = url.pathname.startsWith('/oracle/en') ? SHELL_EN : SHELL_KO;
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(shell, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(shell).then((r) => r || caches.match('/oracle/')))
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
