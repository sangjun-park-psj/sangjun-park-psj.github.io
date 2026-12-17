/* STORYKEY 서비스 워커 — 오프라인에서도 1화는 열린다 */
const CACHE = "storykey-v1.2.0";
const ASSETS = [
  "./",
  "./index.html",
  "./assets/css/app.css?v=5",
  "./assets/js/app.js?v=5",
  "./assets/js/data.js?v=4",
  "./assets/img/wt1.webp",
  "./assets/img/wt2.webp",
  "./assets/img/wt3.webp",
  "./assets/img/wt4.webp",
  "./assets/img/wt5.webp",
  "./assets/fonts/storykey-serif.woff2",
  "./media/shorts_poster.jpg",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;

  /* 영상은 캐시하지 않고 그때그때 스트리밍 */
  if (req.url.endsWith(".mp4")) return;

  /* 페이지(HTML)는 네트워크 우선 — 새 버전이 바로 반영되도록 */
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
        return res;
      }).catch(() => caches.match("./index.html"))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res.ok && new URL(req.url).origin === location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => caches.match("./index.html"));
    })
  );
});
