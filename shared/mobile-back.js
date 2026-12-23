/* ============================================================
   공용 모바일 「← 이전」 버튼 (앱부티크 표준) — /shared/mobile-back.js
   - 휴대폰·태블릿(좁은 화면 / 터치)에서 좌측 하단에 작은 반투명 유리 알약 버튼을 띄웁니다.
   - 누르면 ① 열린 모달·드로어·시트를 먼저 닫고 → ② 같은 출처 이동 기록이 있으면
     history.back() → ③ 하위 앱에 바로 들어와 기록이 없으면 앱부티크(/app-boutique/)로 이동.
   - 앱부티크 최상위 홈에서 열린 창·이동 기록이 없으면 숨깁니다.
   - 하드웨어 뒤로가기(popstate)에서도 앱을 나가기 전에 열린 모달을 먼저 닫도록 가드를 겁니다.
   사용법(각 페이지 </body> 앞 한 줄):
     <script src="/shared/mobile-back.js" defer></script>
   다른 사이트(예: korea-free-hub)에서 쓸 때:
     <script src="/korea-free-hub/shared/mobile-back.js" defer data-home="/korea-free-hub/"></script>
   ============================================================ */
(function () {
  'use strict';
  if (window.__MarkriMobileBackInit) return;
  window.__MarkriMobileBackInit = true;

  var VERSION = '1.0.0';
  var BTN_ID = 'mb-back';

  /* 선택 옵션: <script src="/shared/mobile-back.js" defer data-home="/">
     → 직접 진입했을 때 돌아갈 「앱 목록 홈」 주소(기본: 같은 도메인의 /app-boutique/).
     박미영 님 측 korea-free-hub 처럼 다른 부모 경로를 쓰는 곳에서 씁니다. */
  var SCRIPT_EL = document.currentScript;
  if (!SCRIPT_EL) {
    var allSc = document.querySelectorAll('script[src*="mobile-back.js"]');
    SCRIPT_EL = allSc[allSc.length - 1];
  }
  var HOME_ATTR = (SCRIPT_EL && SCRIPT_EL.dataset && SCRIPT_EL.dataset.home) || '';
  var ORIGIN = (location.origin && location.origin !== 'null') ? location.origin : 'https://sangjun-park-psj.github.io';
  var BOUTIQUE;
  try { BOUTIQUE = HOME_ATTR ? new URL(HOME_ATTR, ORIGIN).href : (ORIGIN + '/app-boutique/'); }
  catch (e) { BOUTIQUE = ORIGIN + '/app-boutique/'; }
  if (BOUTIQUE.charAt(BOUTIQUE.length - 1) !== '/') BOUTIQUE += '/';
  var HOME_PATH = '/app-boutique/';
  try { HOME_PATH = new URL(BOUTIQUE).pathname; } catch (e) {}

  var LANG = (document.documentElement.getAttribute('lang') || 'ko').toLowerCase();
  var EN = LANG.indexOf('en') === 0;
  var T = EN
    ? { back: 'Back', apps: 'Apps', ariaBack: 'Go back', ariaApps: 'Go to the app list' }
    : { back: '이전', apps: '앱목록', ariaBack: '이전 화면으로', ariaApps: '앱 목록으로 이동' };

  /* ---------- 1. 같은 출처 이동 기록 판별 ----------
     이 탭에서 우리 페이지를 몇 번째로 여는지 sessionStorage에 기록합니다.
     (새로고침·서비스워커 갱신 reload는 같은 주소이므로 횟수를 올리지 않음)
     ※ document.referrer만 쓰면 새로고침(referrer=자기 주소)이나 앱이 replaceState로 주소를 바꾸는 경우에
       헷갈리므로 탭별 기록을 기본으로 씁니다. */
  var hashNav = false;
  var navCount = 1;
  try {
    var SS_KEY = '__mb_tab_v1';
    var curKey = location.origin + location.pathname + location.search;
    var rawTab = sessionStorage.getItem(SS_KEY);
    var prevTab = rawTab ? JSON.parse(rawTab) : null;
    if (prevTab && prevTab.u === curKey) navCount = prevTab.n || 1;
    else navCount = ((prevTab && prevTab.n) ? prevTab.n : 0) + 1;
    sessionStorage.setItem(SS_KEY, JSON.stringify({ u: curKey, n: navCount }));
  } catch (e) {}

  function isBoutiqueHome() {
    var p = location.pathname.replace(/index\.html?$/i, '');
    if (p.charAt(p.length - 1) !== '/') p += '/';
    return p === HOME_PATH;
  }

  function canGoBackInternal() {
    if (history.length <= 1) return false;
    return navCount > 1 || hashNav;
  }

  /* ---------- 2. 열린 모달·드로어·시트 찾기 ---------- */
  var CAND_SEL = [
    '[role="dialog"]', '[aria-modal="true"]',
    '.modal.open', '.modal.active', '.modal.show', '.modal.visible', '.modal.is-open', '.modal.is-visible',
    '.modal-backdrop.open', '.modal-backdrop.active', '.modal-backdrop.show',
    '.overlay.open', '.overlay.active', '.overlay.show', '.overlay.visible', '.overlay.is-open',
    '.sheet.open', '.sheet.active', '.sheet.show', '.sheet.is-open',
    '.drawer.open', '.drawer.active', '.drawer.show', '.drawer.is-open',
    '.lightbox.open', '.lightbox.active', '.lightbox.show',
    '.popup.open', '.popup.active', '.popup.show',
    '[class*="modal"].open', '[class*="modal"].active', '[class*="modal"].show', '[class*="modal"].is-open',
    '[class*="overlay"].open', '[class*="overlay"].active', '[class*="overlay"].show',
    '[class*="sheet"].open', '[class*="sheet"].active', '[class*="sheet"].show',
    '[class*="drawer"].open', '[class*="drawer"].active', '[class*="drawer"].show'
  ].join(',');

  var CLOSE_SEL = [
    '[data-action="close"]', '[data-close]', '[data-iclose]', '[data-dismiss]',
    '.modal-close', '.sheet-close', '.dialog-close', '.popup-close', '.btn-close', '.close-btn', '.close-x', '.x-close', '.close',
    '[aria-label*="닫기"]', '[aria-label*="Close" i]', '[title*="닫기"]', '[title*="Close" i]',
    '[id*="close" i]'
  ].join(',');

  function rectOfVisible(el) {
    if (!el || !el.isConnected || el.hidden) return null;
    if (el.getAttribute && el.getAttribute('aria-hidden') === 'true') return null;
    var cs;
    try { cs = getComputedStyle(el); } catch (e) { return null; }
    if (!cs || cs.display === 'none' || cs.visibility === 'hidden' || cs.visibility === 'collapse') return null;
    if (parseFloat(cs.opacity || '1') < 0.05) return null;
    var r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return null;
    /* 화면 밖으로 밀어 둔 드로어(transform:translateX(102%) 등)는 열린 것으로 보지 않는다 */
    if (r.right <= 0 || r.bottom <= 0 || r.left >= window.innerWidth || r.top >= window.innerHeight) return null;
    return r;
  }

  function isElementOpen(el) { return !!rectOfVisible(el); }

  function findOpenModal() {
    var list, i, el, last = null;
    try { list = document.querySelectorAll(CAND_SEL); } catch (e) { return null; }
    for (i = 0; i < list.length; i++) {
      el = list[i];
      if (el.id === BTN_ID) continue;
      if (el.hasAttribute('data-mb-skip')) continue;
      if (rectOfVisible(el)) last = el; /* 문서 순서상 마지막 = 가장 위에 뜬 창 */
    }
    return last;
  }

  function overlayRootOf(el) {
    var cur = el, best = el, r, cs;
    while (cur && cur !== document.body && cur.nodeType === 1) {
      try { cs = getComputedStyle(cur); } catch (e) { break; }
      if (cs.position === 'fixed') {
        r = cur.getBoundingClientRect();
        if (r.width >= window.innerWidth * 0.85 && r.height >= window.innerHeight * 0.85) best = cur;
      }
      cur = cur.parentElement;
    }
    return best;
  }

  function pickCloseButton(modal) {
    var nodes, i, b, best = null, bestScore = 0, score, label;
    try { nodes = modal.querySelectorAll(CLOSE_SEL); } catch (e) { nodes = []; }
    for (i = 0; i < nodes.length; i++) {
      b = nodes[i];
      if (b === btn || !rectOfVisible(b) || b.disabled) continue;
      score = 1;
      label = (b.getAttribute('aria-label') || '') + ' ' + (b.getAttribute('title') || '') + ' ' + (b.id || '') + ' ' + (b.className || '');
      if (/close|닫기|dismiss/i.test(label)) score = 3;
      if (b.hasAttribute('data-action') && /close/i.test(b.getAttribute('data-action') || '')) score = 4;
      if (b.hasAttribute('data-close') || b.hasAttribute('data-iclose')) score = 4;
      if (score > bestScore) { best = b; bestScore = score; }
      if (score >= 4) break;
    }
    if (!best) {
      try { nodes = modal.querySelectorAll('button, [role="button"], a'); } catch (e) { nodes = []; }
      for (i = 0; i < nodes.length; i++) {
        b = nodes[i];
        if (!rectOfVisible(b)) continue;
        if (/^(✕|✖|×|X|x|닫기|Close|close)$/.test((b.textContent || '').trim())) { best = b; break; }
      }
    }
    return best;
  }

  var forced = [];
  function forceClose(el) {
    el.classList.remove('open', 'active', 'show', 'visible', 'is-open', 'is-visible', 'shown', 'on');
    el.hidden = true;
    el.setAttribute('aria-hidden', 'true');
    el.style.display = 'none';
    el.setAttribute('data-mb-forced', '1');
    if (forced.indexOf(el) < 0) forced.push(el);
  }
  function unforce() {
    for (var i = forced.length - 1; i >= 0; i--) {
      var el = forced[i];
      if (!el.isConnected) { forced.splice(i, 1); continue; }
      var reopened = !el.hidden || /(^|\s)(open|active|show|visible|is-open|is-visible)(\s|$)/.test(el.className || '');
      if (reopened) {
        el.style.display = '';
        el.removeAttribute('data-mb-forced');
        forced.splice(i, 1);
      }
    }
  }

  function stillOpen(m, root) {
    if (isElementOpen(m)) return true;
    if (root && root !== m && isElementOpen(root)) return true;
    return false;
  }

  function closeTopModal() {
    var m = findOpenModal();
    if (!m) return false;
    var root = overlayRootOf(m);

    /* ① 앱이 자체 닫기 버튼(✕·닫기)에 붙인 동작을 그대로 실행 */
    var cb = pickCloseButton(m);
    if (cb) { try { cb.click(); } catch (e) {} }
    if (!stillOpen(m, root)) return true;

    /* ② ESC 키 (앱의 keydown 핸들러가 닫도록) */
    try {
      var ev = new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, which: 27, bubbles: true, cancelable: true });
      (document.activeElement || document).dispatchEvent(ev);
      document.dispatchEvent(ev);
      window.dispatchEvent(ev);
    } catch (e) {}
    if (!stillOpen(m, root)) return true;

    /* ③ 배경(오버레이) 클릭으로 닫는 앱 */
    try { (root || m).click(); } catch (e) {}
    if (!stillOpen(m, root)) return true;

    /* ④ 그래도 열려 있으면 강제로 숨김 (앱이 다시 열면 원래대로 복원) */
    if (root && root !== m && isElementOpen(root)) forceClose(root);
    if (isElementOpen(m)) forceClose(m);
    cleanupAfterForce();
    return true;
  }

  /* 강제로 닫은 경우에만 본문 스크롤 잠금을 풀어 준다 */
  function cleanupAfterForce() {
    try {
      if (document.body.classList.contains('modal-open')) document.body.classList.remove('modal-open');
      if (document.body.style.overflow === 'hidden' && !findOpenModal()) document.body.style.overflow = '';
    } catch (e) {}
  }

  /* ---------- 3. 하드웨어 뒤로가기(popstate) 가드 ---------- */
  var guardActive = false;
  var guardId = 0;
  var lastClickUrl = '';
  var lastClickAt = 0;
  var urlBeforeOpen = '';
  var pendingUrlFix = '';

  function pushGuard() {
    if (guardActive) return;
    try {
      var st = {};
      var cur = history.state;
      if (cur && typeof cur === 'object') { for (var k in cur) { if (Object.prototype.hasOwnProperty.call(cur, k)) st[k] = cur[k]; } }
      guardId += 1;
      st.__mbg = guardId;
      history.pushState(st, '', location.href);
      guardActive = true;
      if (lastClickUrl && lastClickUrl !== location.href && (Date.now() - lastClickAt) < 2000) urlBeforeOpen = lastClickUrl;
      else urlBeforeOpen = '';
    } catch (e) { guardActive = false; }
  }

  function releaseGuard() {
    if (!guardActive) return;
    guardActive = false;
    var ours = false;
    try { ours = !!(history.state && history.state.__mbg === guardId); } catch (e) {}
    if (ours) {
      try { history.back(); } catch (e) {}
    } else if (urlBeforeOpen) {
      /* 앱이 replaceState로 현재 항목 URL·상태를 바꾼 경우(주소 동기화 모달):
         가드 항목을 한 칸 되돌리고, 돌아온 항목의 주소가 열기 전 주소와 다르면 원래대로 고친다 */
      pendingUrlFix = urlBeforeOpen;
      try { history.back(); } catch (e) {}
    }
    urlBeforeOpen = '';
  }

  window.addEventListener('popstate', function () {
    if (pendingUrlFix) {
      var fix = pendingUrlFix;
      pendingUrlFix = '';
      try { if (location.href !== fix) history.replaceState(history.state, '', fix); } catch (e) {}
    }
    guardActive = false; /* 이 popstate는 가드 항목을 벗어난 것 */
    if (findOpenModal()) closeTopModal();
    scheduleRefresh(40);
  });

  /* ---------- 4. 버튼 UI ---------- */
  var btn = null, txtEl = null, mode = 'none';

  function injectCSS() {
    if (document.getElementById('mb-style')) return;
    var css = [
      '#mb-back{position:fixed;left:calc(12px + env(safe-area-inset-left,0px));bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:2147483050;display:none;align-items:center;gap:6px;height:40px;padding:0 14px 0 11px;margin:0;box-sizing:border-box;border-radius:999px;border:1px solid rgba(255,255,255,.34);background:rgba(15,26,38,.66);-webkit-backdrop-filter:blur(12px) saturate(1.4);backdrop-filter:blur(12px) saturate(1.4);color:#fff;font:700 13.5px/1 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif;letter-spacing:-.01em;box-shadow:0 6px 18px rgba(4,12,20,.32),inset 0 1px 0 rgba(255,255,255,.16);cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;user-select:none;-webkit-user-select:none;white-space:nowrap;text-decoration:none;transition:transform .14s ease,opacity .14s ease}',
      '#mb-back .mb-arrow{display:inline-block;font-size:16px;line-height:1;font-weight:800;transform:translateY(-.5px)}',
      '#mb-back .mb-txt{display:inline-block}',
      '#mb-back.mb-compact{padding:0;width:40px;justify-content:center;gap:0}',
      '#mb-back.mb-compact .mb-txt{display:none}',
      '#mb-back:active{transform:scale(.95)}',
      '#mb-back:focus-visible{outline:3px solid #e8b13c;outline-offset:2px}',
      '@media (max-width:900px),(pointer:coarse){#mb-back.mb-show{display:inline-flex}}'
    ].join('\n');
    var st = document.createElement('style');
    st.id = 'mb-style';
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  }

  function build() {
    if (btn || !document.body) return;
    injectCSS();
    btn = document.createElement('button');
    btn.id = BTN_ID;
    btn.type = 'button';
    btn.setAttribute('aria-label', T.ariaBack);
    btn.innerHTML = '<span class="mb-arrow" aria-hidden="true">←</span><span class="mb-txt">' + T.back + '</span>';
    btn.addEventListener('click', onBackClick);
    document.body.appendChild(btn);
    txtEl = btn.querySelector('.mb-txt');
  }

  /* 하단 고정 탭바·상담바가 보이면 그 위로 띄웁니다 (pwa-install.js와 같은 방식 + 자주 쓰는 선택자 보강) */
  function bottomBarTop() {
    try {
      var vw = window.innerWidth, vh = window.innerHeight;
      var bestTop = null;
      var els = [];
      var kids = document.body ? document.body.children : [];
      var i;
      for (i = 0; i < kids.length; i++) els.push(kids[i]);
      try {
        var named = document.querySelectorAll('.bottom-nav,.tabbar,.bottom-bar,.mobile-bar,.mobile-cta,.mobile-nav,.bnav,[class*="bottom-nav"],[class*="bottom-bar"],[class*="tabbar"]');
        for (i = 0; i < named.length; i++) { if (els.indexOf(named[i]) < 0) els.push(named[i]); }
      } catch (e) {}
      for (i = 0; i < els.length; i++) {
        var el = els[i];
        if (!el || el === btn) continue;
        if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.tagName === 'LINK') continue;
        var cs = getComputedStyle(el);
        if (cs.position !== 'fixed' || cs.display === 'none' || cs.visibility === 'hidden') continue;
        var r = el.getBoundingClientRect();
        if (r.height <= 0 || r.height > vh * 0.35) continue;
        if (r.width < vw * 0.5) continue;
        if (r.left >= vw - 1 || r.right <= 1) continue;
        if (r.bottom >= vh - 4 && r.top < vh) { if (bestTop === null || r.top < bestTop) bestTop = r.top; }
      }
      if (bestTop !== null) return Math.round(vh - bestTop + 10);
    } catch (e) {}
    return null;
  }

  /* 버튼 바로 밑에 조작 버튼·입력창이 깔려 있는지 (스크롤 없는 앱형 화면에서만 사용) */
  var HIT_SEL = 'button, a[href], input, select, textarea, label, [role="button"], [onclick]';
  function collidesUnderButton() {
    var r = btn.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    var pts = [
      [r.left + r.width / 2, r.top + 1],
      [r.left + r.width / 2, r.top + r.height / 2],
      [r.left + r.width / 2, r.bottom - 1],
      [r.left + 1, r.top + r.height / 2],
      [r.right - 1, r.top + r.height / 2]
    ];
    for (var i = 0; i < pts.length; i++) {
      var stack;
      try { stack = document.elementsFromPoint(pts[i][0], pts[i][1]); } catch (e) { continue; }
      for (var j = 0; j < stack.length; j++) {
        var el = stack[j];
        if (el === btn || btn.contains(el)) continue;
        if (el.closest && el.closest(HIT_SEL)) return true;
        break; /* 우리 버튼 바로 밑에 깔린 요소만 본다 */
      }
    }
    return false;
  }

  function positionBack() {
    if (!btn) return;
    try {
      var barLift = bottomBarTop();
      var base = barLift === null ? 18 : barLift;
      btn.classList.remove('mb-compact');
      btn.style.bottom = barLift === null ? '' : 'calc(' + barLift + 'px + env(safe-area-inset-bottom,0px))';
      if (!btn.classList.contains('mb-show')) return;

      /* 스크롤 없이 화면이 고정된 앱형 UI(Sona 등)와 열린 모달 위에서는 버튼이 실제 조작 버튼을 가리지 않도록
         위로 올렸다가, 오래 올려야 하면 글자를 떼고 작은 ← 원형으로 줄입니다. */
      var doc = document.documentElement;
      var appLike = (doc.scrollHeight <= window.innerHeight + 8) || mode === 'modal';
      if (!appLike) return;
      var lift = 0, compact = false, vh = window.innerHeight;
      for (var i = 0; i < 22; i++) {
        if (!collidesUnderButton()) break;
        lift += 24;
        if (lift > 96 && !compact) { compact = true; btn.classList.add('mb-compact'); }
        if (vh - (base + lift) - btn.getBoundingClientRect().height < 64) break;
        btn.style.bottom = 'calc(' + (base + lift) + 'px + env(safe-area-inset-bottom,0px))';
      }
    } catch (e) {}
  }

  function computeMode() {
    if (findOpenModal()) return 'modal';
    if (canGoBackInternal()) return 'back';
    if (!isBoutiqueHome()) return 'apps';
    return 'none';
  }

  function applyMode(m) {
    if (!btn) return;
    var label = m === 'apps' ? T.apps : T.back;
    if (txtEl && txtEl.textContent !== label) txtEl.textContent = label;
    var aria = m === 'apps' ? T.ariaApps : T.ariaBack;
    if (btn.getAttribute('aria-label') !== aria) { btn.setAttribute('aria-label', aria); btn.setAttribute('title', aria); }
    if (m === 'none') btn.classList.remove('mb-show');
    else btn.classList.add('mb-show');
  }

  function refresh() {
    if (!btn) build();
    if (!btn) return;
    unforce();
    var m = computeMode();
    mode = m;
    applyMode(m);
    positionBack();
    /* 모달이 열려 있으면 하드웨어 뒤로가기 가드 (replaceState로 상태가 지워졌으면 다시) */
    if (m === 'modal') {
      if (!guardActive) pushGuard();
    } else if (guardActive) {
      releaseGuard();
    }
  }

  var refreshTimer = 0;
  function scheduleRefresh(ms) {
    if (refreshTimer) clearTimeout(refreshTimer);
    refreshTimer = setTimeout(function () { refreshTimer = 0; refresh(); }, typeof ms === 'number' ? ms : 60);
  }

  function onBackClick(ev) {
    if (ev) { try { ev.preventDefault(); ev.stopPropagation(); } catch (e) {} }
    if (closeTopModal()) { scheduleRefresh(30); return; }
    if (canGoBackInternal()) { try { history.back(); } catch (e) {} return; }
    try { location.href = BOUTIQUE; } catch (e) {}
  }

  /* ---------- 5. 이벤트 연결 ---------- */
  function afterReady() {
    if (!document.body) return;
    build();
    refresh();

    window.addEventListener('resize', function () { scheduleRefresh(40); });
    window.addEventListener('orientationchange', function () { scheduleRefresh(120); });
    window.addEventListener('pageshow', function () { scheduleRefresh(60); });
    window.addEventListener('hashchange', function () { hashNav = true; scheduleRefresh(40); });
    window.addEventListener('load', function () { scheduleRefresh(60); });

    /* 클릭 직전 URL 기억(주소 동기화 모달 복원용) + 클릭 뒤 상태 갱신 */
    document.addEventListener('click', function () {
      lastClickUrl = location.href;
      lastClickAt = Date.now();
      scheduleRefresh(80);
    }, true);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') scheduleRefresh(60);
    }, true);

    /* 모달 열림/닫힘·화면 전환 감지(속성 변화만) */
    try {
      var mo = new MutationObserver(function () { scheduleRefresh(70); });
      mo.observe(document.documentElement, {
        attributes: true, attributeFilter: ['class', 'style', 'hidden', 'open', 'aria-hidden', 'data-open', 'aria-expanded'], subtree: true
      });
    } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', afterReady);
  else afterReady();

  /* 디버그·검증용 핸들 */
  window.MarkriMobileBack = {
    version: VERSION,
    refresh: refresh,
    closeTopModal: closeTopModal,
    findOpenModal: findOpenModal,
    mode: function () { return mode; },
    home: BOUTIQUE
  };
})();
