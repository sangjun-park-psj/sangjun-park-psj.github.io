/* 부동산 가격 레이더 v2.0 (구 부동산 시세 예보 · 올인원 부동산 빅데이터 분석) — 오프라인 셸 캐시 서비스워커 */
'use strict';

var CACHE_NAME = 'estate-outlook-v2.0.4';
var CACHE_PREFIX = 'estate-outlook-'; /* 자기 prefix 캐시만 삭제 — 다른 앱 캐시 보호 */
var LEGACY_PREFIX = 'siseforecast-shell-'; /* 구 앱 캐시 정리 */
var SHELL_FILES = [
  './',
  './index.html',
  './styles.css',
  './v2-pro.css',
  './data.js',
  './gate.js',
  './app.js',
  './nonapt.js',
  './v2-area.js',
  './v2-pro.js',
  './manifest.webmanifest',
  './llms.txt',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) { return cache.addAll(SHELL_FILES); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) {
          return (k.indexOf(CACHE_PREFIX) === 0 || k.indexOf(LEGACY_PREFIX) === 0) && k !== CACHE_NAME;
        }).map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  /* 사용법 10강 영상(대용량 MP4)은 서비스워커 캐시에 넣지 않음 — 브라우저 HTTP 캐시(Range 요청)에 맡김 */
  if (/\.(mp4|webm|mov|m4v)$/i.test(url.pathname)) return;

  event.respondWith(
    fetch(req)
      .then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); }).catch(function () {});
        }
        return res;
      })
      .catch(function () {
        return caches.match(req, { ignoreSearch: true }).then(function (hit) {
          if (hit) return hit;
          if (req.mode === 'navigate') {
            return caches.match('./index.html').then(function (shell) {
              return shell || caches.match('./') || new Response('오프라인 상태입니다. 부동산 가격 레이더를 다시 열려면 온라인으로 한 번 접속해 주세요.', {
                status: 503, statusText: 'Offline', headers: { 'Content-Type': 'text/plain; charset=utf-8' }
              });
            });
          }
          return new Response('', { status: 504, statusText: 'Offline' });
        });
      })
  );
});
