/* 임야 대박나기 — 서비스워커 (캐시 prefix: forest-jackpot- · 버전 forest-jackpot-v6: 2026-12-31 주간 갱신(실매물 24건) · 🎬 박쌤 강의 탭 · 앱 내장 MP4 · 맛보기 게이트) */
const CACHE_PREFIX = "forest-jackpot-";
const CACHE = "forest-jackpot-v6";
const SHELL = "./index.html";
const ASSETS = [
  "./", "./index.html", "./styles.css", "./data.js", "./app.js",
  "./manifest.json", "./offline.html", "./llms.txt",
  "./gate.js", "./lectures.css", "./lectures.js",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png", "./icons/apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.all(ASSETS.map((url) =>
        fetch(new Request(url, { cache: "reload" }))
          .then((res) => { if (res && res.ok) return cache.put(url, res.clone()); })
          .catch(() => {})
      ))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  let url;
  try { url = new URL(request.url); } catch (_) { return; }
  if (url.origin !== self.location.origin) return; /* 외부 링크·공유 스크립트는 가로채지 않음 */
  const scopePath = new URL(self.registration.scope).pathname;
  if (url.pathname.indexOf(scopePath) !== 0) return;

  /* 🎬 박쌤 강의 MP4(videos/)는 오프라인 프리캐시·런타임 캐시 대상에서 제외 */
  if (url.pathname.indexOf(scopePath + "videos/") === 0) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request, { cache: "no-store" })
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(SHELL, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(SHELL).then((r) => r || caches.match("./offline.html")))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((res) => {
        if (res && res.ok && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(request, copy)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match("./offline.html"));
    })
  );
});
