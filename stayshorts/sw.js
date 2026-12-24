/* 스테이쇼츠 (StayShorts) — Service Worker
   - 캐시 이름: stayshorts-v1.0.0 (같은 도메인의 다른 앱 캐시는 건드리지 않음 · prefix 'stayshorts-' 격리)
   - activate 시 'stayshorts-' 로 시작하는 이전 캐시만 정리합니다. */
var STAYSHORTS_CACHE_PREFIX = 'stayshorts-';
var STAYSHORTS_CACHE = 'stayshorts-v1.0.0';
var STAYSHORTS_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './data.js',
  './analytics.js',
  './app.js',
  './pwa-install.js',
  './manifest.json',
  './offline.html',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(STAYSHORTS_CACHE).then(function (cache) {
      return cache.addAll(STAYSHORTS_ASSETS).catch(function () { /* 일부 실패해도 설치 진행 */ });
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key.indexOf(STAYSHORTS_CACHE_PREFIX) === 0 && key !== STAYSHORTS_CACHE) {
          return caches.delete(key);
        }
        return null;
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 화면 이동(navigation): 네트워크 우선 → 실패 시 캐시 index → offline.html
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(STAYSHORTS_CACHE).then(function (c) { c.put('./index.html', copy); }).catch(function () {});
        return res;
      }).catch(function () {
        return caches.match('./index.html').then(function (hit) {
          return hit || caches.match('./offline.html');
        });
      })
    );
    return;
  }

  // 정적 자산: 캐시 우선 → 없으면 네트워크 후 런타임 캐시
  event.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(STAYSHORTS_CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
        }
        return res;
      });
    })
  );
});
