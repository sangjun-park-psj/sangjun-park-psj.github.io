/* 국토선점 경매레이더 v2 — 서비스워커 (캐시 prefix: land-auction-radar- · 버전 v7: 🎬 박쌤 강의 2~10강 PRO 잠금 · 앱 내장 MP4) */
const CACHE_PREFIX = "land-auction-radar-";
const CACHE = "land-auction-radar-v7";
const SHELL = "./index.html";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./data.js",
  "./gate.js",
  "./app.js",
  "./quick.js",
  "./lectures.css",
  "./lectures.js",
  "./manifest.webmanifest",
  "./offline.html",
  "./sitemap.xml",
  "./llms.txt",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./shared/pwa-install.js",
  "./shared/mobile-back.js"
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
  /* 외부 주소(트래커·탱크옥션 링크 등)는 가로채지 않음 */
  if (url.origin !== self.location.origin) return;

  const scopePath = new URL(self.registration.scope).pathname;
  if (url.pathname.indexOf(scopePath) !== 0) return;
  /* 강의 영상(대용량 MP4)은 서비스워커 캐시(오프라인 프리캐시)에 넣지 않음 */
  if (/\.(mp4|webm|mov|m4v)$/i.test(url.pathname)) return;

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
    caches.match(request).then((hit) => {
      const net = fetch(request)
        .then((res) => {
          if (res && res.status === 200 && res.type === "basic") {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => hit || caches.match("./offline.html"));
      return hit || net;
    })
  );
});
