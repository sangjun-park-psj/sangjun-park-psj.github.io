/* 토지보상 판독기 — PWA 설치 버튼 헬퍼 (v2 · 2026-12-23)
   - 버튼([data-pwa-install])을 항상 노출한다. 이미 앱으로 실행 중(standalone)이거나 설치 완료(appinstalled)일 때만 숨긴다.
   - 클릭 시:
       ① beforeinstallprompt(deferred)가 있으면 바로 브라우저 설치 창을 띄운다.
       ② 없으면 환경별 설치 안내 모달을 띄운다.
          - 인앱 브라우저(피클·카카오톡·네이버·라인·인스타·WebView): 오른쪽 위 ⋮ → Chrome으로 열기
          - Android Chrome: 오른쪽 위 ⋮ → 앱 설치 또는 홈 화면에 추가
          - iOS Safari: 하단 공유 → 홈 화면에 추가
          - PC(Chrome/Edge): 주소창 오른쪽 설치 아이콘 / 메뉴 → 앱 설치
   - 전역 window.PWAInstall 로 제어 가능: bind(el), prompt(), open(), isStandalone(), canPrompt(), env()
*/
(function () {
  'use strict';
  if (window.__bosangPwaInstallLoaded) return;
  window.__bosangPwaInstallLoaded = true;

  var deferred = null;
  var installed = false;
  var overlay = null;
  var nowBtn = null;
  var statusEl = null;
  var inappEl = null;
  var envLineEl = null;

  function isStandalone() {
    try {
      return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
    } catch (e) { return false; }
  }

  function ua() { return (navigator.userAgent || '') + ' ' + (navigator.vendor || ''); }

  function isInApp() {
    // 카카오톡·네이버·라인·인스타·페이스북·다음·안드로이드 WebView(; wv))·피클 앱 인앱 브라우저
    return /KAKAOTALK|NAVER\(in-app\)|NAVER_INAPP|Instagram|FBAN|FBAV|Line\/\d|DaumApps|;\s*wv\)|Pickle|EveryTimeApp|BAND\//i.test(ua());
  }

  function isIOS() {
    var u = ua();
    return /iPhone|iPad|iPod/i.test(u) || (/Macintosh/i.test(u) && navigator.maxTouchPoints && navigator.maxTouchPoints > 1);
  }

  function isAndroid() { return /Android/i.test(ua()); }

  function detectEnv() {
    if (isInApp()) return 'inapp';
    if (isIOS()) return 'ios';
    if (isAndroid()) return 'android';
    return 'desktop';
  }

  function setVisible(el, show) {
    if (!el) return;
    if (show) { el.removeAttribute('hidden'); } else { el.setAttribute('hidden', ''); }
  }

  function showButtons() {
    if (isStandalone() || installed) return;
    var els = document.querySelectorAll('[data-pwa-install]');
    for (var i = 0; i < els.length; i++) setVisible(els[i], true);
  }

  function hideButtons() {
    var els = document.querySelectorAll('[data-pwa-install]');
    for (var i = 0; i < els.length; i++) setVisible(els[i], false);
  }

  // ---------- 안내 모달 ----------
  function injectCSS() {
    if (document.getElementById('pwi-style')) return;
    var css = [
      '#pwi-overlay{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(3,14,10,.66);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);box-sizing:border-box}',
      '#pwi-overlay[hidden]{display:none!important}',
      '#pwi-card{width:min(520px,100%);max-height:88vh;overflow:auto;box-sizing:border-box;background:#ffffff;color:#12211c;border-radius:18px;box-shadow:0 24px 60px rgba(0,0,0,.45);padding:20px 22px 16px;font:400 15px/1.65 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif;text-align:left}',
      '#pwi-card *{box-sizing:border-box}',
      '#pwi-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}',
      '#pwi-eyebrow{font:800 10.5px/1 -apple-system,BlinkMacSystemFont,sans-serif;letter-spacing:.12em;color:#1a7f5a}',
      '#pwi-title{margin:4px 0 0;font-size:19px;line-height:1.3;letter-spacing:-.02em;color:#063326}',
      '#pwi-x{border:none;background:none;color:#5b6b63;font-size:20px;line-height:1;padding:6px 8px;cursor:pointer;border-radius:8px}',
      '#pwi-x:hover{background:#eef4f1;color:#063326}',
      '#pwi-inapp{margin:12px 0 0;padding:11px 13px;border-radius:11px;background:#fff4d6;border:1px solid #e0b23c;color:#5c3d05;font-size:13.5px;line-height:1.55}',
      '#pwi-inapp[hidden]{display:none!important}',
      '#pwi-status{margin:12px 0 0;padding:11px 13px;border-radius:11px;background:#e9f6f0;border:1px solid #9fd4bb;color:#0b3b2a;font-size:14px;font-weight:700;line-height:1.55}',
      '#pwi-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}',
      '#pwi-now{flex:1 1 160px;padding:12px 16px;border-radius:10px;border:none;background:#063326;color:#fff;font-weight:800;font-size:14.5px;cursor:pointer}',
      '#pwi-now:hover{background:#0b4d39}',
      '#pwi-now[hidden]{display:none!important}',
      '#pwi-close2{flex:0 0 auto;padding:12px 16px;border-radius:10px;border:1px solid #cfd9d4;background:#fff;color:#34443c;font-weight:700;font-size:14px;cursor:pointer}',
      '#pwi-how{margin:14px 0 0;font-size:13px;font-weight:800;color:#063326}',
      '#pwi-steps{margin:6px 0 0;padding:0;list-style:none;counter-reset:pwi}',
      '#pwi-steps li{position:relative;counter-increment:pwi;padding:7px 0 7px 30px;font-size:13.5px;line-height:1.55;border-top:1px solid #edf1ee;color:#34443c}',
      '#pwi-steps li:first-child{border-top:none}',
      '#pwi-steps li::before{content:counter(pwi);position:absolute;left:0;top:8px;width:21px;height:21px;border-radius:50%;background:#e8f2ed;color:#063326;font:800 11.5px/21px -apple-system,BlinkMacSystemFont,sans-serif;text-align:center}',
      '#pwi-hint{margin:10px 0 0;font-size:12px;color:#6b7a72;line-height:1.55}'
    ].join('\n');
    var st = document.createElement('style');
    st.id = 'pwi-style';
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  }

  var ENV_TEXT = {
    inapp: {
      strong: '지금 인앱 브라우저에서 열려 있어요.',
      line: "오른쪽 위 ⋮ → 'Chrome으로 열기'(또는 '브라우저로 열기')를 누른 뒤 다시 [앱 설치]를 눌러 주세요."
    },
    android: {
      strong: 'Android Chrome 설치 방법',
      line: "오른쪽 위 ⋮ → '앱 설치' 또는 '홈 화면에 추가'를 누르세요."
    },
    ios: {
      strong: 'iPhone · iPad Safari 설치 방법',
      line: "하단 공유 버튼(□↑) → '홈 화면에 추가'를 누르세요."
    },
    desktop: {
      strong: 'PC Chrome / Edge 설치 방법',
      line: "주소창 오른쪽 설치 아이콘(모니터↓) 또는 메뉴 ⋮ → '앱 설치'를 누르세요."
    }
  };

  function build() {
    if (overlay) return;
    injectCSS();
    overlay = document.createElement('div');
    overlay.id = 'pwi-overlay';
    overlay.hidden = true;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'pwi-title');
    overlay.innerHTML =
      '<div id="pwi-card">' +
        '<div id="pwi-head">' +
          '<div>' +
            '<div id="pwi-eyebrow">PWA INSTALL</div>' +
            '<h3 id="pwi-title">📲 웹앱으로 설치하기</h3>' +
          '</div>' +
          '<button type="button" id="pwi-x" aria-label="닫기">✕</button>' +
        '</div>' +
        '<div id="pwi-inapp" hidden><b></b> <span></span></div>' +
        '<div id="pwi-status"></div>' +
        '<div id="pwi-actions">' +
          '<button type="button" id="pwi-now" hidden>📲 지금 설치하기</button>' +
          '<button type="button" id="pwi-close2">닫기</button>' +
        '</div>' +
        '<div id="pwi-how">설치 방법</div>' +
        '<ol id="pwi-steps">' +
          '<li><b>Android · Chrome</b> — 오른쪽 위 <b>⋮</b> → <b>앱 설치</b> 또는 <b>홈 화면에 추가</b></li>' +
          '<li><b>iPhone · Safari</b> — 하단 <b>공유 버튼(□↑)</b> → <b>홈 화면에 추가</b></li>' +
          '<li><b>PC · Chrome / Edge</b> — 주소창 오른쪽 <b>설치 아이콘</b> → <b>설치</b></li>' +
          '<li><b>인앱 브라우저(피클 · 카카오톡 · 네이버 등)</b> — 오른쪽 위 <b>⋮ → Chrome으로 열기</b> 후 다시 시도</li>' +
        '</ol>' +
        '<p id="pwi-hint">기기·브라우저 버전에 따라 메뉴 이름이 조금 다를 수 있습니다.</p>' +
      '</div>';
    document.body.appendChild(overlay);

    statusEl = overlay.querySelector('#pwi-status');
    inappEl = overlay.querySelector('#pwi-inapp');
    nowBtn = overlay.querySelector('#pwi-now');
    envLineEl = inappEl.querySelector('span');

    overlay.addEventListener('click', function (e) { if (e.target === overlay) closeGuide(); });
    overlay.querySelector('#pwi-x').addEventListener('click', closeGuide);
    overlay.querySelector('#pwi-close2').addEventListener('click', closeGuide);
    nowBtn.addEventListener('click', function () {
      if (!deferred) return;
      var p = deferred;
      deferred = null;
      try {
        p.prompt();
        if (p.userChoice && p.userChoice.then) {
          p.userChoice.then(function (choice) {
            if (choice && choice.outcome === 'accepted') { installed = true; hideButtons(); }
            refreshGuide();
          }).catch(function () { refreshGuide(); });
        }
      } catch (e) { }
      closeGuide();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && overlay && !overlay.hidden) closeGuide();
    });
  }

  function refreshGuide() {
    if (!overlay) return;
    var env = detectEnv();
    var t = ENV_TEXT[env] || ENV_TEXT.desktop;
    inappEl.querySelector('b').textContent = t.strong;
    envLineEl.textContent = t.line;
    // 안내 배너는 항상 환경별 1줄 강조로 보여 준다(인앱은 주의 색, 그 외는 안내 색).
    inappEl.hidden = false;
    inappEl.style.background = env === 'inapp' ? '#fff4d6' : '#f1f7f4';
    inappEl.style.borderColor = env === 'inapp' ? '#e0b23c' : '#b9d8c9';
    inappEl.style.color = env === 'inapp' ? '#5c3d05' : '#0b3b2a';

    if (isStandalone()) statusEl.textContent = '지금 이미 앱처럼(독립 창) 열려 있습니다.';
    else if (deferred) statusEl.textContent = '이 브라우저는 설치 창을 바로 띄울 수 있습니다. 아래 [지금 설치하기]를 눌러 주세요.';
    else statusEl.textContent = '이 브라우저에서는 설치 창을 바로 띄울 수 없어 위 설치 방법을 안내합니다.';
    nowBtn.hidden = !deferred;
  }

  function openGuide() {
    if (!document.body) return;
    build();
    refreshGuide();
    overlay.hidden = false;
    var x = overlay.querySelector('#pwi-x');
    if (x) { try { x.focus(); } catch (e) { } }
  }

  function closeGuide() { if (overlay) overlay.hidden = true; }

  function promptInstall(e) {
    if (e && e.preventDefault) e.preventDefault();
    if (isStandalone() || installed) { hideButtons(); return false; }
    if (deferred) {
      var p = deferred;
      deferred = null;
      try {
        p.prompt();
        if (p.userChoice && p.userChoice.then) {
          p.userChoice.then(function (choice) {
            if (choice && choice.outcome === 'accepted') { installed = true; hideButtons(); }
          }).catch(function () { });
        }
      } catch (err) { }
      return true;
    }
    openGuide();
    return false;
  }

  function bind(el) {
    var els = el ? [el] : document.querySelectorAll('[data-pwa-install]');
    for (var i = 0; i < els.length; i++) {
      var b = els[i];
      if (!b) continue;
      if (!b.__pwaBound) {
        b.__pwaBound = true;
        b.addEventListener('click', function (ev) { promptInstall(ev); });
      }
      setVisible(b, !(isStandalone() || installed));
    }
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    showButtons();
  }, { passive: false });

  window.addEventListener('appinstalled', function () {
    installed = true;
    deferred = null;
    hideButtons();
    closeGuide();
  });

  window.PWAInstall = {
    bind: bind,
    prompt: promptInstall,
    open: openGuide,
    showGuide: openGuide,
    isStandalone: isStandalone,
    canPrompt: function () { return !!deferred; },
    env: detectEnv
  };

  function afterReady() { bind(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', afterReady);
  else afterReady();
})();
