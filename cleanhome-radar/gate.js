/* 위장임차인 판별기 — PRO 잠금 게이트 (SHA-256 해시 대조)
 * - 공개 파일에는 코드 원문이 없다. 해시(SHA-256(pepper + 정규화 코드))로 검증만 한다.
 * - 해제 상태는 이 기기 localStorage 에 저장한다(코드 원문은 저장하지 않음).
 * - 국토선점 경매레이더(land-auction-radar)·재개발 레이더(redev-radar)와 같은 해시 검증 방식·같은 코드 체계.
 */
(function () {
  'use strict';
  var LS_KEY = 'cleanhomeRadarProV1';
  var PEPPER = 'cleanhome-radar-v1|';
  var ENTRIES = [
    { role: 'owner', hash: 'f21c46f8e15fbe4deb56149639c52ff4a3c22b452e504d1bce01ad67b69b776b' },
    { role: 'buyer', hash: 'd8b5189e865ff45e1adb74479bfdd4a9b0f4a1184ff8973c8329ce4c71dbe83d' },
    { role: 'bookbuyer', hash: '9ae294d1ed1c007aea9046e9ade1155abbe396ffc7689287d37dcbe453e69305' },
    { role: 'bookbuyer-nh', hash: 'fca42cc37ed8c889ae01d0bfc681ddbed3b4d32c510532a747d1b81156a629ca' }
  ];
  var enc = new TextEncoder();
  var curRole = null;
  var curHash = null;
  /* 🔑 앱부티크 대표자 마스터 1회 인증 공유 키 — 검증된 SHA-256 해시만 담긴다(평문 코드 없음) */
  var MASTER_KEY = 'psj_owner_master_v1';

  function norm(code) { return String(code || '').trim().toUpperCase().replace(/\s+/g, ''); }
  function subtleOK() { return !!(window.crypto && window.crypto.subtle && window.isSecureContext !== false); }
  function toHex(buf) {
    var b = new Uint8Array(buf), out = '';
    for (var i = 0; i < b.length; i++) out += ('0' + b[i].toString(16)).slice(-2);
    return out;
  }
  function sha256hex(str) { return crypto.subtle.digest('SHA-256', enc.encode(str)).then(toHex); }
  function entryByHash(h) {
    for (var i = 0; i < ENTRIES.length; i++) if (ENTRIES[i].hash === h) return ENTRIES[i];
    return null;
  }
  function notify() {
    try { document.dispatchEvent(new CustomEvent('psj-gate-change', { detail: { app: 'clean', role: curRole } })); } catch (e) {}
  }

  /* 이 기기에 저장된 해제 상태 복원 (스크립트 로드 시 동기) */
  (function loadStored() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && o.h && o.role) {
          var e = entryByHash(o.h);
          if (e && e.role === o.role) { curRole = e.role; curHash = e.hash; return; }
        }
      }
    } catch (err) { /* 무시 */ }
    /* 🔑 앱부티크 대표자 마스터 1회 인증 공유 키 — 이 앱의 owner 해시와 맞으면 대표자로 자동 열림 */
    try {
      var mraw = localStorage.getItem(MASTER_KEY);
      if (!mraw) return;
      var m = JSON.parse(mraw);
      if (!m || m.verified !== true) return;
      var oh = '';
      for (var i = 0; i < ENTRIES.length; i++) if (ENTRIES[i].role === 'owner') oh = ENTRIES[i].hash;
      if (!oh) return;
      var ok = (m.hashes && m.hashes.clean === oh) || (!m.hashes && m.hash === oh);
      if (ok) { curRole = 'owner'; curHash = oh; }
    } catch (err2) { /* 무시 */ }
  })();

  /* 코드 검증 → 해제 상태 저장 */
  function unlock(code) {
    if (!subtleOK()) return Promise.reject(new Error('insecure'));
    var c = norm(code);
    if (!c) return Promise.reject(new Error('empty'));
    return sha256hex(PEPPER + c).then(function (h) {
      var e = entryByHash(h);
      if (!e) throw new Error('invalid');
      curRole = e.role; curHash = e.hash;
      try { localStorage.setItem(LS_KEY, JSON.stringify({ role: curRole, h: curHash })); } catch (err) {}
      notify(); updateUI();
      return { role: curRole };
    });
  }

  function restore() { return Promise.resolve(curRole ? { role: curRole } : null); }

  function clear() {
    try { localStorage.removeItem(LS_KEY); } catch (e) {}
    try { localStorage.removeItem(MASTER_KEY); } catch (e) {}
    curRole = null; curHash = null;
    notify(); updateUI();
  }

  function role() { return curRole; }
  function isUnlocked() { return !!curRole; }

  /* ---------- 코드 입력 모달 · 상단 버튼 ---------- */
  function $(id) { return document.getElementById(id); }

  function openModal() {
    var m = $('gateModal'); if (!m) return;
    var err = $('gateErr'); if (err) { err.hidden = true; err.textContent = ''; }
    var inp = $('gateCode'); if (inp) inp.value = '';
    var btn = $('gateSubmit'); if (btn) { btn.disabled = false; btn.textContent = '잠금 해제'; }
    m.hidden = false;
    document.body.style.overflow = 'hidden';
    setTimeout(function () { try { if (inp) inp.focus(); } catch (e) {} }, 60);
  }
  function closeModal() {
    var m = $('gateModal'); if (m) m.hidden = true;
    if (document.body.style.overflow === 'hidden') document.body.style.overflow = '';
  }
  function toast(msg) {
    var t = $('toast'); if (!t) return;
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast._tm); toast._tm = setTimeout(function () { t.hidden = true; }, 2600);
  }

  function updateUI() {
    var chip = $('roleChip'), btn = $('gateBtn'), lb = $('lockBanner'), ub = $('unlockBanner');
    var lockedN = $('lockedCountTxt');
    if (chip) {
      if (curRole) {
        chip.hidden = false;
        chip.textContent = curRole === 'owner' ? '👑 대표 모드' : '🔓 PRO 이용 중';
      } else { chip.hidden = true; chip.textContent = ''; }
    }
    if (btn) {
      btn.textContent = curRole ? '🔓 해제됨' : '🔑 코드 입력';
      btn.classList.toggle('is-on', !!curRole);
    }
    if (lb) lb.hidden = !!curRole;
    if (ub) ub.hidden = !curRole;
    if (lockedN) lockedN.textContent = '22';
  }

  function submitGate(e) {
    if (e) e.preventDefault();
    var inp = $('gateCode'), errEl = $('gateErr'), btn = $('gateSubmit');
    var code = inp ? inp.value : '';
    if (errEl) errEl.hidden = true;
    if (!norm(code)) { if (errEl) { errEl.textContent = '코드를 입력해 주세요.'; errEl.hidden = false; } return; }
    if (btn) { btn.disabled = true; btn.textContent = '확인 중…'; }
    unlock(code).then(function (res) {
      if (btn) { btn.disabled = false; btn.textContent = '잠금 해제'; }
      closeModal();
      toast(res.role === 'owner' ? '👑 대표 모드로 전체가 열렸습니다.' : '🔓 잠금 해제 완료 — 전체 24건과 상세 리포트가 열렸습니다.');
    }).catch(function (err) {
      if (btn) { btn.disabled = false; btn.textContent = '잠금 해제'; }
      var m = err && err.message, msg = '코드가 올바르지 않습니다. 다시 확인해 주세요.';
      if (m === 'insecure') msg = '이 브라우저에서는 https 주소로 열었을 때만 코드 확인이 됩니다.';
      else if (m === 'empty') msg = '코드를 입력해 주세요.';
      if (errEl) { errEl.textContent = msg; errEl.hidden = false; }
    });
  }

  function bindUI() {
    var btn = $('gateBtn');
    if (btn) btn.addEventListener('click', function () {
      if (curRole) { toast('이미 잠금이 해제되어 있습니다 · 다시 잠그려면 [잠금] 을 누르세요'); return; }
      openModal();
    });
    var form = $('gateForm');
    if (form) form.addEventListener('submit', submitGate);
    var rb = $('relockBtn');
    if (rb) rb.addEventListener('click', function () { clear(); toast('🔒 다시 잠갔습니다.'); });
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      var og = t.closest('[data-open-gate]');
      if (og) { if (ev.preventDefault) ev.preventDefault(); openModal(); return; }
      if (t.closest('#gateModal [data-close], #gateModal .modal-back')) closeModal();
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { var m = $('gateModal'); if (m && !m.hidden) closeModal(); }
    });
    updateUI();
  }

  window.CleanGate = {
    norm: norm, unlock: unlock, restore: restore, clear: clear,
    subtleOK: subtleOK, role: role, isUnlocked: isUnlocked, open: openModal, close: closeModal
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindUI);
  else bindUI();
})();
