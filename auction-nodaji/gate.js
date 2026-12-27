/* 경매꾼 2차 4종 — 유료 맛보기 잠금 게이트 (SHA-256 해시 대조)
 * - 코드 원문은 어디에도 없다. SHA-256(pepper + 정규화 코드) 해시만 비교한다.
 *   (국토선점 경매 레이더 gate와 동일한 pepper·해시 4종을 그대로 사용)
 * - 해제 상태는 이 기기 localStorage 에 역할(role)만 저장한다(코드 원문 저장 안 함).
 * - 한 번 해제하면 이 4개 앱의 강의 탭(2~3강)과 본문 잠금(나머지 매물·심화 모듈)이 같이 열린다.
 */
(function () {
  'use strict';
  var LS_KEY = 'auctionPackGateV1';
  var PEPPER = 'land-auction-radar-v2|';
  var HASHES = {
    'owner': '5594ad39131e554bc9b79de1d41ddf7afd4d1a97e0781c6b1e627f9fe00a5cab',
    'buyer': 'b1f9a7e738403f34c2b8286fa35580f00cb3c8c9815eadfbc5ccc095c385d75e',
    'bookbuyer': 'e493036da053dd191c122ceff77c5ec3f5f1b2a608e1e0a33e74b6dd768b28e5',
    'bookbuyer-nh': '8abd50cc977aa15793d556a96d07c5d65d567e5caf276b11deb79d567835a3fa'
  };
  var ROLE_LABEL = { owner: '대표자', buyer: '구매자', bookbuyer: '전자책 구매자', 'bookbuyer-nh': '전자책 구매자' };
  var state = { role: null, ready: false };
  var listeners = [];
  var pendingDone = null;

  function enc(s) { return new TextEncoder().encode(s); }
  function norm(c) { return String(c == null ? '' : c).trim().toUpperCase().replace(/\s+/g, ''); }
  function subtleOK() { return !!(window.crypto && window.crypto.subtle && window.isSecureContext !== false); }
  function toHex(buf) { var b = new Uint8Array(buf), o = ''; for (var i = 0; i < b.length; i++) o += ('0' + b[i].toString(16)).slice(-2); return o; }
  function sha256hex(str) { return window.crypto.subtle.digest('SHA-256', enc(str)).then(toHex); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }

  function isOpen() { return !!state.role; }
  function role() { return state.role; }

  function verify(code) {
    var c = norm(code);
    if (!c || !subtleOK()) return Promise.resolve(null);
    return sha256hex(PEPPER + c).then(function (h) {
      for (var r in HASHES) { if (HASHES[r] === h) return r; }
      return null;
    }).catch(function () { return null; });
  }

  /* 🔑 앱부티크 대표자 마스터 1회 인증 공유 키 — 검증된 SHA-256 해시만 담긴다(평문 코드 없음).
   *    psj_owner_master_v1={verified:true, hashes:{shared:...}} 의 shared 해시가 이 묶음의 owner 해시와 같으면 대표자로 즉시 열림. */
  var MASTER_KEY = 'psj_owner_master_v1';
  function masterRole() {
    try {
      var raw = localStorage.getItem(MASTER_KEY);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || o.verified !== true) return null;
      if (o.hashes && o.hashes.shared === HASHES.owner) return 'owner';
      if (!o.hashes && o.hash === HASHES.owner) return 'owner';
      return null;
    } catch (e) { return null; }
  }

  function restore() {
    var raw = null;
    try { raw = localStorage.getItem(LS_KEY); } catch (e) { raw = null; }
    var role = null;
    try { if (raw) { var o = JSON.parse(raw); if (o && HASHES[o.role]) role = o.role; } } catch (e) { role = null; }
    if (!role) role = masterRole();
    state.role = role; state.ready = true;
    return Promise.resolve(role);
  }

  function emit() {
    applyLocks();
    try { document.dispatchEvent(new CustomEvent('appgate:change', { detail: { open: isOpen(), role: state.role } })); } catch (e) {}
    listeners.slice().forEach(function (fn) { try { fn(isOpen(), state.role); } catch (e) {} });
  }

  function unlock(code) {
    return verify(code).then(function (r) {
      if (!r) throw new Error('invalid');
      state.role = r; state.ready = true;
      try { localStorage.setItem(LS_KEY, JSON.stringify({ role: r, at: Date.now() })); } catch (e) {}
      emit();
      return r;
    });
  }

  function lock() {
    state.role = null;
    try { localStorage.removeItem(LS_KEY); } catch (e) {}
    try { localStorage.removeItem(MASTER_KEY); } catch (e) {}
    emit();
  }

  function onChange(fn) { if (typeof fn === 'function') listeners.push(fn); }

  /* ---------- CSS 주입 ---------- */
  function injectCss() {
    if (document.getElementById('agGateCss')) return;
    var st = document.createElement('style');
    st.id = 'agGateCss';
    st.textContent = [
      '.ag-locked{position:relative!important;overflow:hidden}',
      '.ag-ov{position:absolute;left:0;top:0;right:0;bottom:0;z-index:40;display:flex;align-items:center;justify-content:center;padding:18px;background:linear-gradient(160deg,rgba(4,12,26,.90),rgba(8,20,40,.86));backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);border-radius:18px}',
      '.ag-ov-card{max-width:420px;text-align:center;color:#eef4ff;font-family:inherit;line-height:1.5;word-break:keep-all}',
      '.ag-ov-ico{font-size:30px;line-height:1;margin-bottom:8px}',
      '.ag-ov-card b{display:block;font-size:17px;font-weight:800;color:#fff;margin-bottom:6px}',
      '.ag-ov-card p{margin:0 0 12px;font-size:12.5px;color:#b9cbe6}',
      '.ag-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.08);color:#eef4ff;border-radius:999px;padding:9px 16px;font-size:13px;font-weight:800;cursor:pointer;font-family:inherit;line-height:1.2}',
      '.ag-btn:hover{border-color:#ffc83d}',
      '.ag-btn:disabled{opacity:.5;cursor:default}',
      '.ag-btn-gold{background:linear-gradient(135deg,#ffd45e,#e8ae3a);color:#1b1608;border-color:transparent}',
      '.ag-tab-locked:after{content:" 🔒";font-size:11px}',
      '.gate-banner{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;background:linear-gradient(135deg,rgba(255,200,61,.14),rgba(62,211,190,.10));border:1px dashed rgba(255,200,61,.55);border-radius:14px;padding:11px 14px;font-size:13px;color:#eef4ff;line-height:1.5;margin:0 0 12px}',
      '.gate-banner b{color:#ffc83d}',
      '.gate-strip{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px;padding:8px 10px;border-radius:10px;background:rgba(255,200,61,.10);border:1px dashed rgba(255,200,61,.5);font-size:12px;color:#ffe9b0;line-height:1.45}',
      '.gate-strip .gate-open-btn{margin-left:auto;border:1px solid rgba(255,200,61,.6);background:rgba(255,200,61,.18);color:#ffd45e;border-radius:999px;padding:4px 11px;font-size:11.5px;font-weight:800;cursor:pointer;font-family:inherit}',
      '.gate-locked{position:relative}',
      '.gate-locked>*:not(.gate-strip):not(.ag-ov){opacity:.92}',
      '.ag-modal{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:18px;font-family:"Pretendard","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",system-ui,sans-serif}',
      '.ag-modal[hidden]{display:none}',
      '.ag-modal-bg{position:absolute;inset:0;background:rgba(2,8,18,.74);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}',
      '.ag-modal-card{position:relative;width:min(440px,100%);background:linear-gradient(170deg,#0c2444,#081a32);border:1px solid rgba(255,200,61,.45);border-radius:20px;padding:22px 20px 18px;color:#eef4ff;box-shadow:0 24px 70px rgba(0,0,0,.6);line-height:1.5}',
      '.ag-x{position:absolute;right:12px;top:10px;border:0;background:transparent;color:#a8bcda;font-size:16px;cursor:pointer;padding:6px}',
      '.ag-kicker{display:inline-block;font-size:11.5px;font-weight:800;letter-spacing:.04em;color:#ffc83d;border:1px solid rgba(255,200,61,.45);border-radius:999px;padding:3px 10px;margin-bottom:8px}',
      '.ag-modal-card h3{margin:0 0 6px;font-size:18.5px;letter-spacing:-.02em;color:#fff}',
      '.ag-msg{margin:0 0 12px;font-size:13px;color:#c4d4ea}',
      '.ag-row{display:flex;gap:8px}',
      '#agGateInput{flex:1;min-width:0;border:1px solid rgba(140,220,210,.35);background:rgba(255,255,255,.07);color:#fff;border-radius:11px;padding:10px 12px;font-size:14px;font-family:inherit;letter-spacing:.02em;outline:none}',
      '#agGateInput:focus{border-color:#ffc83d}',
      '.ag-err{margin:8px 0 0;font-size:12.5px;color:#ffb3aa}',
      '.ag-note{margin:10px 0 0;font-size:11px;color:#8aa0c0;line-height:1.5}',
      '.ag-openbox{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:12px;padding-top:10px;border-top:1px dashed rgba(255,255,255,.18);font-size:12px;color:#ffd45e}'
    ].join('\n');
    document.head.appendChild(st);
  }

  /* ---------- 정적 잠금(data-gate-lock) 오버레이 ---------- */
  function applyLocks() {
    var open = isOpen();
    var els = document.querySelectorAll('[data-gate-lock]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      var ov = null;
      for (var c = 0; c < el.children.length; c++) { if (el.children[c].classList && el.children[c].classList.contains('ag-ov')) { ov = el.children[c]; break; } }
      if (open) {
        if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
        el.classList.remove('ag-locked');
      } else {
        el.classList.add('ag-locked');
        if (!ov) {
          ov = document.createElement('div');
          ov.className = 'ag-ov';
          var title = el.getAttribute('data-gate-title') || '이용 코드 열람 구역';
          var msg = el.getAttribute('data-gate-msg') || '이 기능은 이용 코드를 입력하면 바로 열립니다.';
          ov.innerHTML = '<div class="ag-ov-card"><div class="ag-ov-ico">🔒</div><b>' + esc(title) + '</b><p>' + esc(msg) + '</p><button type="button" class="ag-btn ag-btn-gold ag-open">코드 입력</button></div>';
          el.appendChild(ov);
        }
      }
    }
    var tabs = document.querySelectorAll('[data-gate-tab]');
    for (var j = 0; j < tabs.length; j++) tabs[j].classList.toggle('ag-tab-locked', !open);
  }

  var mo = null, moTimer = null;
  function startObserver() {
    if (mo || !window.MutationObserver || !document.body) return;
    mo = new MutationObserver(function () {
      if (moTimer) return;
      moTimer = setTimeout(function () { moTimer = null; applyLocks(); }, 80);
    });
    mo.observe(document.body, { childList: true, subtree: true });
  }

  /* ---------- 코드 입력 모달 ---------- */
  function ensureModal() {
    if (document.getElementById('agGateModal')) return;
    var d = document.createElement('div');
    d.id = 'agGateModal'; d.className = 'ag-modal'; d.hidden = true;
    d.innerHTML = '<div class="ag-modal-bg" data-ag-close></div>' +
      '<div class="ag-modal-card" role="dialog" aria-modal="true" aria-label="이용 코드 입력">' +
      '<button type="button" class="ag-x" data-ag-close aria-label="닫기">✕</button>' +
      '<span class="ag-kicker">🔒 이용 코드</span>' +
      '<h3 id="agGateTitle">이용 코드로 전체 열람</h3>' +
      '<p id="agGateMsg" class="ag-msg"></p>' +
      '<div class="ag-row"><input id="agGateInput" type="text" autocomplete="off" spellcheck="false" placeholder="이용 코드를 입력하세요" aria-label="이용 코드">' +
      '<button type="button" id="agGateSubmit" class="ag-btn ag-btn-gold">확인</button></div>' +
      '<p id="agGateErr" class="ag-err" hidden></p>' +
      '<p class="ag-note">코드는 공개 페이지에 저장되지 않으며 이 기기에서만 확인됩니다. 한 번 넣은 코드는 이 기기에 기억되고, [다시 잠금]으로 언제든 되돌릴 수 있습니다.</p>' +
      '<div id="agGateOpenBox" class="ag-openbox" hidden><span id="agGateRole"></span><button type="button" id="agGateLock" class="ag-btn">🔒 다시 잠금</button></div>' +
      '</div>';
    document.body.appendChild(d);
    d.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('[data-ag-close]')) { closePrompt(); return; }
      if (t.id === 'agGateSubmit') { submitPrompt(); return; }
      if (t.id === 'agGateLock') { lock(); closePrompt(); return; }
    });
    var inp = document.getElementById('agGateInput');
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submitPrompt(); } });
  }

  function showErr(msg) {
    var err = document.getElementById('agGateErr');
    if (!err) return;
    err.textContent = msg || ''; err.hidden = !msg;
  }

  function prompt(opts) {
    opts = opts || {};
    injectCss(); ensureModal();
    pendingDone = typeof opts.onDone === 'function' ? opts.onDone : null;
    var m = document.getElementById('agGateModal');
    document.getElementById('agGateTitle').textContent = opts.title || '이용 코드로 전체 열람';
    document.getElementById('agGateMsg').textContent = opts.msg || '이 기능은 이용 코드를 입력하면 바로 열립니다.';
    showErr('');
    var inp = document.getElementById('agGateInput'); inp.value = '';
    var ob = document.getElementById('agGateOpenBox');
    if (isOpen()) { ob.hidden = false; document.getElementById('agGateRole').textContent = '현재 열람 중 · ' + (ROLE_LABEL[state.role] || state.role) + ' 코드'; }
    else { ob.hidden = true; }
    m.hidden = false;
    setTimeout(function () { try { inp.focus(); } catch (e) {} }, 40);
  }

  function closePrompt() {
    var m = document.getElementById('agGateModal');
    if (m) m.hidden = true;
    pendingDone = null;
  }

  function submitPrompt() {
    var inp = document.getElementById('agGateInput');
    var btn = document.getElementById('agGateSubmit');
    if (!inp || !btn) return;
    var code = inp.value;
    if (!norm(code)) { showErr('이용 코드를 입력해 주세요.'); return; }
    if (!subtleOK()) { showErr('이 환경에서는 코드 확인을 할 수 없습니다. https 주소에서 열어 주세요.'); return; }
    btn.disabled = true; showErr('');
    unlock(code).then(function (r) {
      btn.disabled = false;
      var f = pendingDone;
      closePrompt();
      if (f) { try { f(r); } catch (e) {} }
    }).catch(function () {
      btn.disabled = false;
      showErr('이용 코드가 올바르지 않습니다. 다시 확인해 주세요.');
      try { inp.select(); } catch (e) {}
    });
  }

  function init() {
    injectCss();
    restore().then(function () { applyLocks(); startObserver(); });
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-gate-open], .ag-open') : null;
      if (!t) return;
      e.preventDefault();
      prompt({ title: t.getAttribute('data-gate-title') || '이용 코드로 전체 열람', msg: t.getAttribute('data-gate-msg') || '이용 코드를 입력하면 잠긴 내용이 열립니다.' });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var m = document.getElementById('agGateModal');
      if (m && !m.hidden) closePrompt();
    });
  }

  window.AppGate = {
    isOpen: isOpen, role: role, verify: verify, unlock: unlock, lock: lock, restore: restore,
    prompt: prompt, closePrompt: closePrompt, onChange: onChange, applyLocks: applyLocks,
    subtleOK: subtleOK, norm: norm, LS_KEY: LS_KEY
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
