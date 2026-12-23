/* 토지보상 판독기 — PWA 설치 버튼 헬퍼
   - beforeinstallprompt 이벤트를 잡아 [data-pwa-install] 버튼을 노출·연결한다.
   - 이미 설치(appinstalled) 되었거나 지원하지 않으면 버튼을 숨긴다.
   - iOS/Safari 처럼 프롬프트가 없는 환경은 2회 탭 시 설치 안내를 보여 준다.
   - 전역 window.PWAInstall 로 제어 가능: bind(el), prompt(), isStandalone()
*/
(function () {
  'use strict';
  var deferred = null;
  var installed = false;
  var buttonEl = null;

  function isStandalone() {
    try {
      return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
    } catch (e) { return false; }
  }

  function setVisible(el, show) {
    if (!el) return;
    if (show) { el.removeAttribute('hidden'); } else { el.setAttribute('hidden', ''); }
  }

  function showIosGuide() {
    try { window.alert('아이폰·사파리: 공유 버튼(⬆️) → "홈 화면에 추가"를 선택하면 앱처럼 설치됩니다.'); } catch (e) { }
  }

  function promptInstall() {
    if (deferred) {
      deferred.prompt();
      deferred.userChoice.then(function (choice) {
        if (choice && choice.outcome === 'accepted') { installed = true; setVisible(buttonEl, false); }
        deferred = null;
      }).catch(function () { deferred = null; });
      return true;
    }
    if (isStandalone() || installed) { setVisible(buttonEl, false); return false; }
    showIosGuide();
    return false;
  }

  function bind(el) {
    if (!el) el = document.querySelector('[data-pwa-install]');
    if (!el) return;
    buttonEl = el;
    if (el.__pwaBound) return;
    el.__pwaBound = true;
    el.addEventListener('click', function (e) { e.preventDefault(); promptInstall(); });
    if (isStandalone() || installed) setVisible(el, false);
    else if (deferred) setVisible(el, true);
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    setVisible(buttonEl || document.querySelector('[data-pwa-install]'), true);
  });
  window.addEventListener('appinstalled', function () {
    installed = true;
    deferred = null;
    setVisible(buttonEl || document.querySelector('[data-pwa-install]'), false);
  });

  window.PWAInstall = { bind: bind, prompt: promptInstall, isStandalone: isStandalone, canPrompt: function () { return !!deferred; } };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { bind(); });
  else bind();
})();
