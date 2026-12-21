/* 앱부티크(App Boutique) 통합 v13.4 — 즉시 업데이트 서비스워커
 *  - CACHE_NAME: app-boutique-v13.4-unified (이전 v13.3 이하 캐시는 활성화 시 전부 삭제)
 *  - install: 새 셸을 받은 뒤 self.skipWaiting()으로 대기 없이 바로 활성화
 *  - activate: caches.keys()에서 현재 캐시 외 전부 삭제 + self.clients.claim()
 *  - fetch: HTML 내비게이션·JS/CSS·데이터 모두 network-first(cache: 'no-store') → 오프라인일 때만 캐시 폴백
 *    → 기존에 설치했던 사용자가 앱을 다시 열거나 새로 버튼으로 들어오면 항상 최신 통합판을 받는다.
 */
'use strict';

var CACHE_NAME = 'app-boutique-v13.4-unified';
var SHELL_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) {
        return Promise.all(SHELL_FILES.map(function (url) {
          return fetch(new Request(url, { cache: 'reload' }))
            .then(function (res) { if (res && res.ok) return cache.put(url, res.clone()); })
            .catch(function () {});
        }));
      })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== CACHE_NAME; }).map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req, { cache: 'no-store' })
      .then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); }).catch(function () {});
        }
        return res;
      })
      .catch(function () {
        return caches.match(req).then(function (hit) {
          if (hit) return hit;
          if (req.mode === 'navigate') return caches.match('./index.html');
          return new Response('', { status: 504, statusText: 'Offline' });
        });
      })
  );
});
