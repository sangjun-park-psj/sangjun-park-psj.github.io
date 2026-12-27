/* 위장임차인 판별기 — 서비스워커 (캐시 prefix: cleanhome-radar- · 버전 cleanhome-radar-v5: 🎬 박쌤 강의 2~10강 PRO 잠금 게이트 gate.js · 🎬 박쌤 강의 탭 · 앱 내장 MP4) */
const CACHE_PREFIX = "cleanhome-radar-";
const CACHE = "cleanhome-radar-v5";
const SHELL = "./index.html";
const ASSETS = [
  "./", "./index.html", "./styles.css", "./lectures.css", "./data.js", "./analyzer.js", "./gate.js", "./app.js", "./lectures.js",
  "./manifest.json", "./offline.html", "./llms.txt",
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
