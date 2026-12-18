/*! 마크리 허브 공통 트래커 v1.0 (2026-12-19)
 *  Firebase Firestore(markri-hub-db) 이벤트 수집 — 페이지뷰 · 클릭 · 신청(form submit)
 *
 *  붙이는 법: 모든 페이지의 </body> 앞에 한 줄
 *    <script src="/shared/db-tracker.js" defer data-site="ai-studio"></script>
 *
 *  수집 문서(events): { site, page, type, ts, ref, device, vid, meta }
 *  보안 규칙: 공개 create만 허용(허용 필드·type 화이트리스트·ts==request.time), update/delete 불가.
 *  개인정보를 보내지 않는다 — 익명 방문자 id(vid)만 localStorage에 만든다.
 */
(function () {
  'use strict';
  var CFG = {
    apiKey: 'AIzaSyAljggJeRs5rlNJG4tdLkyNB9AiTsjt9qk',
    authDomain: 'markri-hub-db.firebaseapp.com',
    projectId: 'markri-hub-db',
    storageBucket: 'markri-hub-db.firebasestorage.app',
    messagingSenderId: '1010722299907',
    appId: '1:1010722299907:web:3312860585b38cb4ed6e36'
  };
  var SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';

  var script = document.currentScript;
  function deriveSite() {
    try {
      var p = (location.pathname || '/').split('/').filter(Boolean);
      if (!p.length) return 'root';
      var first = p[0];
      var map = {
        'oracle': (p[1] === 'en' ? 'oracle-en' : 'oracle'),
        'imion': (p[1] === 'en' ? 'imion-en' : (p[1] === 'med' ? 'imion-med' : 'imion'))
      };
      return map[first] || first;
    } catch (e) { return 'unknown'; }
  }
  var SITE = (script && script.getAttribute('data-site')) || deriveSite();

  var LS_VID = 'mk_vid';
  function vid() {
    try {
      var v = localStorage.getItem(LS_VID);
      if (!v) { v = 'v' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); localStorage.setItem(LS_VID, v); }
      return v;
    } catch (e) { return 'anon'; }
  }
  function device() {
    try { return (window.matchMedia && matchMedia('(max-width: 768px)').matches) ? 'mobile' : 'desktop'; }
    catch (e) { return 'unknown'; }
  }

  var ready = null;
  function dbReady() {
    if (ready) return ready;
    ready = (async function () {
      try {
        var appMod = await import(SDK + 'firebase-app.js');
        var fsMod = await import(SDK + 'firebase-firestore.js');
        var app = (appMod.getApps && appMod.getApps().length) ? appMod.getApp() : appMod.initializeApp(CFG);
        var db = fsMod.getFirestore(app);
        return { db: db, fs: fsMod };
      } catch (e) { return null; }
    })();
    return ready;
  }

  function send(type, meta) {
    dbReady().then(function (mod) {
      if (!mod) return;
      try {
        var payload = {
          site: String(SITE).slice(0, 80),
          page: (location.pathname || '/').slice(0, 80),
          type: type,
          ts: mod.fs.serverTimestamp(),
          ref: (document.referrer || '').slice(0, 150),
          device: device(),
          vid: vid(),
          meta: String(meta || '').slice(0, 200)
        };
        mod.fs.addDoc(mod.fs.collection(mod.db, 'events'), payload).catch(function () {});
      } catch (e) {}
    });
  }

  // 외부에 노출: window.MarkriTracker.track('click', '라벨')
  window.MarkriTracker = { track: send, site: SITE, config: CFG };

  // 1) 페이지뷰 — 같은 세션에서 같은 페이지는 30분에 1회만 기록
  var PV_KEY = 'mk_pv_' + (location.pathname || '/');
  function pageview() {
    try {
      var last = parseInt(sessionStorage.getItem(PV_KEY) || '0', 10) || 0;
      if (Date.now() - last < 30 * 60 * 1000) return;
      sessionStorage.setItem(PV_KEY, String(Date.now()));
    } catch (e) {}
    send('pageview', '');
  }
  if (document.readyState === 'complete' || document.readyState === 'interactive') pageview();
  else window.addEventListener('DOMContentLoaded', pageview);

  // 2) 클릭 — a / button / [data-track] 클릭을 기록
  document.addEventListener('click', function (ev) {
    try {
      var t = ev.target;
      var el = (t && t.closest) ? t.closest('a,button,[data-track]') : null;
      if (!el) return;
      var label = (el.getAttribute('data-track') || el.innerText || el.getAttribute('aria-label') || el.title || '').replace(/\s+/g, ' ').trim().slice(0, 60);
      var href = el.getAttribute('href') || '';
      var h = '';
      if (href) {
        try { var u = new URL(href, location.href); h = u.hostname + u.pathname; } catch (e) { h = href.slice(0, 60); }
      }
      var isForm = /docs\.google\.com\/forms|forms\.gle/i.test(href);
      var meta = (isForm ? 'form-link | ' : '') + (label || '(버튼)') + (h ? ' | ' + h : '');
      send('click', meta);
    } catch (e) {}
  }, true);

  // 3) 신청 시도 — form submit 를 기록
  document.addEventListener('submit', function (ev) {
    try {
      var f = ev.target;
      var act = (f && f.getAttribute && f.getAttribute('action')) || '';
      var nm = (f && f.getAttribute && (f.getAttribute('name') || f.getAttribute('id'))) || '';
      send('submit', ('form | ' + nm + ' | ' + act).slice(0, 180));
    } catch (e) {}
  }, true);
})();
