/* ============================================================
   공용 PWA 설치 버튼 + 설치 안내 모달 (앱부티크 표준)
   - 화면 우측 하단에 「📲 앱 설치」 알약 버튼을 띄웁니다.
   - 누르면 Android Chrome · iPhone Safari · PC · 인앱 브라우저 안내 모달이 뜹니다.
   - beforeinstallprompt 를 받아 두었다가 [지금 설치하기] 로 바로 설치 창을 띄웁니다.
   사용법:
     <script src="/shared/pwa-install.js" defer data-app="앱 이름"></script>
     선택: data-sw="sw.js"  → 서비스워커 등록(페이지에 아직 없을 때)
           data-lang="en"   → 안내 문구 영어
           data-no-fab="1"  → 기본 알약 버튼을 만들지 않음(페이지 자체 버튼에서 PWAInstall.open() 호출)
           data-pos="bl"    → 왼쪽 아래에 배치
   ============================================================ */
(function () {
  'use strict';
  if (window.__pwaInstallLoaded) return;
  window.__pwaInstallLoaded = true;

  var script = document.currentScript;
  if (!script) {
    var all = document.querySelectorAll('script[src*="pwa-install.js"]');
    script = all[all.length - 1];
  }
  var DS = (script && script.dataset) || {};
  var APP_NAME = DS.app || '';
  var SW_URL = DS.sw || '';
  var LANG = (DS.lang || 'ko').toLowerCase();
  var NO_FAB = DS.noFab === '1' || DS.noFab === 'true';
  var POS = DS.pos || 'br';

  var T = LANG === 'en' ? {
    fab: '📲 Install app',
    title: '📲 Install as a web app',
    lead: 'Add it to your home screen and open it like an app.',
    standalone: 'It is already running as an installed app window.',
    canPrompt: 'This browser can open the install window now. Tap [Install now].',
    noPrompt: 'This browser cannot open the install window directly. Use the steps below.',
    installNow: 'Install now',
    close: 'Close',
    inappStrong: 'You are in an in-app browser.',
    inappLine: 'Tap ⋮ (top right) → "Open in Chrome", then tap [Install app] again.',
    how: 'How to install',
    steps: [
      '<b>Android · Chrome</b> — top-right ⋮ → <b>Install app</b> (or <b>Add to Home screen</b>)',
      '<b>iPhone · Safari</b> — bottom <b>Share (□↑)</b> → <b>Add to Home Screen</b>',
      '<b>PC · Chrome / Edge</b> — <b>install icon</b> at the right of the address bar → Install',
      '<b>In-app browser (KakaoTalk · Naver etc.)</b> — top-right ⋮ → <b>Open in Chrome</b>, then try again'
    ],
    hint: 'Menu names can differ slightly by device and browser version.'
  } : {
    fab: '📲 앱 설치',
    title: '📲 웹앱으로 설치하기',
    lead: '홈 화면에 추가해 앱처럼 바로 열어 보세요.',
    standalone: '지금 이미 앱처럼(독립 창) 열려 있습니다.',
    canPrompt: '이 브라우저는 설치 창을 바로 띄울 수 있습니다. 아래 [지금 설치하기]를 눌러 주세요.',
    noPrompt: '설치 창을 바로 띄울 수 없는 브라우저입니다. 아래 순서대로 홈 화면에 추가해 주세요.',
    installNow: '지금 설치하기',
    close: '닫기',
    inappStrong: '지금 인앱 브라우저에서 열려 있어요.',
    inappLine: "오른쪽 위 ⋮ → 'Chrome으로 열기'를 누른 뒤 다시 [앱 설치]를 눌러 주세요.",
    how: '설치 방법',
    steps: [
      '<b>Android · Chrome</b> — 오른쪽 위 <b>⋮</b> → <b>앱 설치</b> 또는 <b>홈 화면에 추가</b>',
      '<b>iPhone · Safari</b> — 하단 <b>공유 버튼(□↑)</b> → <b>홈 화면에 추가</b>',
      '<b>PC · Chrome / Edge</b> — 주소창 오른쪽 <b>설치 아이콘</b> → 설치',
      '<b>인앱 브라우저(카카오톡 · 네이버 등)</b> — 오른쪽 위 <b>⋮ → Chrome으로 열기</b> 후 다시 시도'
    ],
    hint: '기기·브라우저 버전에 따라 메뉴 이름이 조금 다를 수 있습니다.'
  };

  function isStandalone() {
    try {
      if (window.navigator.standalone === true) return true;
      if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
    } catch (e) {}
    return false;
  }
  function isInApp() {
    var ua = navigator.userAgent || '';
    // 카카오톡·네이버 인앱·인스타그램·페이스북·라인·다음·안드로이드 WebView(Custom Tab 아님)·피클 앱 인앱 브라우저
    return /KAKAOTALK|NAVER\(in-app\)|NAVER_INAPP|Instagram|FBAN|FBAV|Line\/\d|DaumApps|;\s*wv\)|Pickle|EveryTimeApp|BAND\//i.test(ua);
  }

  var deferredPrompt = null;

  // ---- CSS (한 번만 주입) ----
  function injectCSS() {
    if (document.getElementById('pwi-style')) return;
    var css = [
      '#pwi-fab{position:fixed;right:14px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:2147482800;display:inline-flex;align-items:center;gap:6px;padding:11px 16px;border-radius:999px;border:1px solid rgba(232,177,60,.8);background:linear-gradient(135deg,#0f2537,#173b56);color:#fff;font:700 14px/1 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif;letter-spacing:-.01em;box-shadow:0 8px 22px rgba(8,20,30,.38);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .15s ease,box-shadow .15s ease}',
      '#pwi-fab:hover{transform:translateY(-2px);box-shadow:0 12px 28px rgba(8,20,30,.45)}',
      '#pwi-fab:active{transform:scale(.96)}',
      '#pwi-fab:focus-visible{outline:3px solid #e8b13c;outline-offset:2px}',
      '#pwi-fab[hidden]{display:none!important}',
      '#pwi-fab.pwi-bl{left:14px;right:auto}',
      '@media (max-width:420px){#pwi-fab{padding:10px 13px;font-size:13px}}',
      '#pwi-overlay{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(6,14,22,.62);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);box-sizing:border-box}',
      '#pwi-overlay[hidden]{display:none!important}',
      '#pwi-card{width:min(520px,100%);max-height:88vh;overflow:auto;box-sizing:border-box;background:#fff;color:#16232b;border-radius:18px;box-shadow:0 24px 60px rgba(0,0,0,.4);padding:20px 22px 16px;font:400 15px/1.65 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif;text-align:left}',
      '#pwi-card *{box-sizing:border-box}',
      '#pwi-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}',
      '#pwi-eyebrow{font:800 10.5px/1 -apple-system,BlinkMacSystemFont,sans-serif;letter-spacing:.12em;color:#9a6a16}',
      '#pwi-title{margin:4px 0 0;font-size:19px;line-height:1.3;letter-spacing:-.02em;color:#0f2537}',
      '#pwi-appname{margin:4px 0 0;font-size:13px;color:#65717d}',
      '#pwi-x{border:none;background:none;color:#65717d;font-size:20px;line-height:1;padding:6px 8px;cursor:pointer;border-radius:8px}',
      '#pwi-x:hover{background:#f1f4f7;color:#0f2537}',
      '#pwi-inapp{margin:12px 0 0;padding:11px 13px;border-radius:11px;background:#fff4d6;border:1px solid #e8b13c;color:#5c3d05;font-size:13.5px;line-height:1.55}',
      '#pwi-inapp[hidden]{display:none!important}',
      '#pwi-status{margin:12px 0 0;padding:10px 12px;border-radius:10px;background:#f2f6f9;color:#34434f;font-size:13px;line-height:1.5}',
      '#pwi-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}',
      '#pwi-now{flex:1 1 160px;padding:12px 16px;border-radius:10px;border:none;background:#0f2537;color:#fff;font-weight:800;font-size:14.5px;cursor:pointer}',
      '#pwi-now:hover{background:#173b56}',
      '#pwi-now[hidden]{display:none!important}',
      '#pwi-close2{flex:0 0 auto;padding:12px 16px;border-radius:10px;border:1px solid #cfd9e1;background:#fff;color:#34434f;font-weight:700;font-size:14px;cursor:pointer}',
      '#pwi-how{margin:14px 0 0;font-size:13px;font-weight:800;color:#0f2537}',
      '#pwi-steps{margin:6px 0 0;padding:0;list-style:none;counter-reset:pwi}',
      '#pwi-steps li{position:relative;counter-increment:pwi;padding:7px 0 7px 30px;font-size:13.5px;line-height:1.55;border-top:1px solid #edf1f5;color:#34434f}',
      '#pwi-steps li:first-child{border-top:none}',
      '#pwi-steps li::before{content:counter(pwi);position:absolute;left:0;top:8px;width:21px;height:21px;border-radius:50%;background:#eef4f8;color:#0f2537;font:800 11.5px/21px -apple-system,BlinkMacSystemFont,sans-serif;text-align:center}',
      '#pwi-hint{margin:10px 0 0;font-size:12px;color:#7b8794;line-height:1.55}'
    ].join('\n');
    var st = document.createElement('style');
    st.id = 'pwi-style';
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  }

  // ---- DOM ----
  var fab = null, overlay = null, statusEl = null, inappEl = null, nowBtn = null;

  // 하단 고정바(모바일 상담바 등)가 보이면 그 위로 띄웁니다.
  function positionFab() {
    if (!fab) return;
    try {
      var vw = window.innerWidth, vh = window.innerHeight;
      var bestTop = null;
      var kids = document.body ? document.body.children : [];
      for (var i = 0; i < kids.length; i++) {
        var el = kids[i];
        if (el === fab || el === overlay) continue;
        if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.tagName === 'LINK') continue;
        var cs = getComputedStyle(el);
        if (cs.position !== 'fixed' || cs.display === 'none' || cs.visibility === 'hidden') continue;
        var r = el.getBoundingClientRect();
        if (r.height <= 0 || r.height > vh * 0.35) continue; /* 전체 화면 오버레이·드로어 배경 제외 */
        if (r.width < vw * 0.5) continue;
        if (r.left >= vw - 1 || r.right <= 1) continue; /* 화면 밖으로 밀려 있는 드로어 등 제외 */
        if (r.bottom >= vh - 4 && r.top < vh) { if (bestTop === null || r.top < bestTop) bestTop = r.top; }
      }
      if (bestTop !== null) {
        fab.style.bottom = 'calc(' + Math.round(vh - bestTop + 12) + 'px + env(safe-area-inset-bottom,0px))';
      } else {
        fab.style.bottom = '';
      }
    } catch (e) {}
  }

  function build() {
    if (overlay) return;
    injectCSS();

    if (!NO_FAB) {
      fab = document.createElement('button');
      fab.id = 'pwi-fab';
      fab.type = 'button';
      fab.setAttribute('aria-label', T.fab);
      fab.textContent = T.fab;
      if (POS === 'bl') fab.classList.add('pwi-bl');
      fab.addEventListener('click', open);
      document.body.appendChild(fab);

      positionFab();
      window.addEventListener('resize', positionFab);
    }

    overlay = document.createElement('div');
    overlay.id = 'pwi-overlay';
    overlay.hidden = true;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'pwi-title');

    var stepsHtml = '';
    for (var i = 0; i < T.steps.length; i++) stepsHtml += '<li>' + T.steps[i] + '</li>';

    overlay.innerHTML =
      '<div id="pwi-card">' +
        '<div id="pwi-head">' +
          '<div><div id="pwi-eyebrow">PWA INSTALL</div>' +
          '<h3 id="pwi-title">' + T.title + '</h3>' +
          '<div id="pwi-appname"></div></div>' +
          '<button type="button" id="pwi-x" aria-label="' + T.close + '">✕</button>' +
        '</div>' +
        '<div id="pwi-inapp" hidden><b>' + T.inappStrong + '</b> ' + T.inappLine + '</div>' +
        '<div id="pwi-status"></div>' +
        '<div id="pwi-actions">' +
          '<button type="button" id="pwi-now" hidden>' + T.installNow + '</button>' +
          '<button type="button" id="pwi-close2">' + T.close + '</button>' +
        '</div>' +
        '<div id="pwi-how">' + T.how + '</div>' +
        '<ol id="pwi-steps">' + stepsHtml + '</ol>' +
        '<p id="pwi-hint">' + T.hint + '</p>' +
      '</div>';
    document.body.appendChild(overlay);

    statusEl = overlay.querySelector('#pwi-status');
    inappEl = overlay.querySelector('#pwi-inapp');
    nowBtn = overlay.querySelector('#pwi-now');
    var appEl = overlay.querySelector('#pwi-appname');
    var nm = APP_NAME || document.title || '';
    if (nm) appEl.textContent = nm;

    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    overlay.querySelector('#pwi-x').addEventListener('click', close);
    overlay.querySelector('#pwi-close2').addEventListener('click', close);
    nowBtn.addEventListener('click', function () {
      if (deferredPrompt) {
        var p = deferredPrompt;
        deferredPrompt = null;
        try { p.prompt(); p.userChoice && p.userChoice.then(function () { refresh(); }).catch(function () {}); } catch (e) {}
        close();
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && overlay && !overlay.hidden) close();
    });
  }

  function refresh() {
    if (!overlay) return;
    if (isStandalone()) statusEl.textContent = T.standalone;
    else if (deferredPrompt) statusEl.textContent = T.canPrompt;
    else statusEl.textContent = T.noPrompt;
    nowBtn.hidden = !deferredPrompt;
    inappEl.hidden = !isInApp();
  }

  function open() {
    if (!document.body) return;
    build();
    refresh();
    overlay.hidden = false;
    var x = overlay.querySelector('#pwi-x');
    if (x) try { x.focus(); } catch (e) {}
  }
  function close() { if (overlay) overlay.hidden = true; }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
  }, { passive: false });
  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    if (fab) fab.hidden = true;
    close();
  });

  function afterReady() {
    if (!document.body) return;
    build();
    if (fab) fab.hidden = isStandalone();
    if (SW_URL && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.protocol === 'http:') && !/^file:/.test(location.protocol)) {
      try {
        navigator.serviceWorker.register(SW_URL).catch(function () {});
      } catch (e) {}
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', afterReady);
  else afterReady();

  window.PWAInstall = { open: open, close: close, isStandalone: isStandalone };
})();
