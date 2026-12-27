/* 부동산 가격 레이더 v2 — PRO 잠금 게이트 (SHA-256 해시 대조)
 * - 공개 파일에는 코드 원문이 없다. 해시(SHA-256(pepper + 정규화 코드))로 검증만 한다.
 * - 해제 상태는 이 기기 localStorage 에 저장한다(코드 원문은 저장하지 않음).
 * - 국토선점 경매레이더(land-auction-radar)·재개발 레이더(redev-radar)와 같은 해시 검증 방식·같은 코드 체계.
 * - 잠금 대상: 🎬 사용법 10강 2~10강 · 세부 분석 탭 4개(첫 카드만 맛보기) · ⚖️ 경매 사건번호 심화 분석 ·
 *   A4 리포트 인쇄/PDF · 백업·샘플 다운로드 · CSV 실측 덮어쓰기.
 * - 무료 공개: 첫 화면(지역 읍·면·동 검색 + 통합 예측 그래프 + 근거 보드 + 기본 v1.1 탭들) · 사용법 1강.
 */
(function () {
  'use strict';
  var LS_KEY = 'estateOutlookProV1';
  var PEPPER = 'estate-outlook-v2|';
  var ENTRIES = [
    { role: 'owner', hash: '8760df13cf635dd8bcf05b12694a49f53ea549287b3c1abe06896c13b6b75f59' },
    { role: 'buyer', hash: '351d09e74a43b7ebda767ec015b4a47fb7bf0de067d7a2383a613dae713d71e2' },
    { role: 'bookbuyer', hash: '96ea0e3548bc3fdf4d14170f0f26f250a9dfda29c6c111fb336c50b1f9ae0eaa' },
    { role: 'bookbuyer-nh', hash: 'a6a288ed2729726b005116c0fa75ae355acc4563f2832fdc23222af0876a1707' }
  ];
  var DETAIL_ROOTS = { market: 'v2MarketRoot', listing: 'v2ListingRoot', heat: 'v2HeatRoot', aiscore: 'v2AiRoot' };
  /* 리포트 · 다운로드 · 심화 데이터 도구 (잠금 상태에서는 클릭 시 코드 입력 모달) */
  var LOCKED_SEL = ['#btnPrint', '#naPrintBtn', '#btnBkHtml', '#btnBkTxt', '#btnBkCsv', '#btnBkJson',
    '#btnDownloadSample', '#v2CsvSample', '#v2CsvApply', '#btnApplyCsv', '#csvFile', '#restoreFile', 'label.file-btn'];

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
    try { document.dispatchEvent(new CustomEvent('psj-gate-change', { detail: { app: 'estate', role: curRole } })); } catch (e) {}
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
      var ok = (m.hashes && m.hashes.estate === oh) || (!m.hashes && m.hash === oh);
      if (ok) { curRole = 'owner'; curHash = oh; }
    } catch (err2) { /* 무시 */ }
  })();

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

  /* ---------- 코드 입력 모달 ---------- */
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
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._tm); toast._tm = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }

  function updateUI() {
    var chip = $('roleChip'), btn = $('gateBtn'), rl = $('relockBtn');
    if (chip) {
      if (curRole) { chip.hidden = false; chip.textContent = curRole === 'owner' ? '👑 대표 모드' : '🔓 PRO 이용 중'; }
      else { chip.hidden = true; chip.textContent = ''; }
    }
    if (btn) btn.textContent = curRole ? '🔓 해제됨' : '🔑 코드 입력';
    if (rl) rl.hidden = !curRole;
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
      toast(res.role === 'owner' ? '👑 대표 모드로 전체 잠금이 해제되었습니다.' : '🔓 잠금 해제 완료 — 전체 강의·세부 분석·리포트가 열렸습니다.');
    }).catch(function (err) {
      if (btn) { btn.disabled = false; btn.textContent = '잠금 해제'; }
      var m = err && err.message, msg = '코드가 올바르지 않습니다. 다시 확인해 주세요.';
      if (m === 'insecure') msg = '이 브라우저에서는 https 주소로 열었을 때만 코드 확인이 됩니다.';
      else if (m === 'empty') msg = '코드를 입력해 주세요.';
      if (errEl) { errEl.textContent = msg; errEl.hidden = false; }
    });
  }

  /* ---------- 세부 분석 탭 4개: 첫 카드만 무료 맛보기, 나머지 잠금 ---------- */
  function tabBannerHtml() {
    return '<div class="eo-lock-b-in"><span class="eo-lock-b-ico" aria-hidden="true">🔒</span>' +
      '<div class="eo-lock-b-txt"><b>PRO 잠금 · 무료 맛보기는 첫 카드까지</b>' +
      '<small>이 탭의 첫 번째 카드는 무료로 볼 수 있고, 나머지 심화 수치·차트·비교는 이용 코드를 입력하면 전체가 열립니다.</small></div>' +
      '<button type="button" class="btn primary small" data-open-gate="1">🔑 코드 입력하기</button></div>';
  }
  function applyDetailLock(tab) {
    var root = $(DETAIL_ROOTS[tab]); if (!root) return;
    var banner = null, kids = root.children;
    for (var i = 0; i < kids.length; i++) if (kids[i].classList && kids[i].classList.contains('eo-lock-banner')) { banner = kids[i]; break; }
    if (isUnlocked()) {
      root.classList.remove('eo-lock-scope');
      if (banner) banner.parentNode.removeChild(banner);
      return;
    }
    if (!root.querySelector('.v2-mod') && !root.querySelector('.v2-card')) return; /* 아직 내용 없음 */
    root.classList.add('eo-lock-scope');
    if (!banner) {
      banner = document.createElement('div');
      banner.className = 'eo-lock-banner';
      banner.innerHTML = tabBannerHtml();
      root.insertBefore(banner, root.firstChild);
    }
  }
  function applyAllDetailLocks() {
    for (var k in DETAIL_ROOTS) { if (Object.prototype.hasOwnProperty.call(DETAIL_ROOTS, k)) applyDetailLock(k); }
  }

  /* ---------- ⚖️ 경매 사건번호 심화 분석: 제목(사건번호·물건유형·지역)만 맛보기, 심화 수치는 잠금 ---------- */
  function applyAuctionLock() {
    var box = $('v2IntAuctionSummary'); if (!box) return;
    var sum = box.querySelector('.v2-au-summary'); if (!sum) return;
    var old = sum.querySelector('.eo-au-lock'); if (old) old.parentNode.removeChild(old);
    var h4 = sum.querySelector('h4');
    var kids = Array.prototype.slice.call(sum.children);
    if (isUnlocked()) {
      kids.forEach(function (el) { if (el.style && el.style.display === 'none') el.style.display = ''; });
      return;
    }
    kids.forEach(function (el) { if (el !== h4 && el.classList && !el.classList.contains('eo-au-lock')) el.style.display = 'none'; });
    var d = document.createElement('div');
    d.className = 'eo-au-lock';
    d.innerHTML = '<div class="eo-au-lock-t">🔒 PRO 잠금 · 경매 사건번호 심화 분석</div>' +
      '<p>할인율·안전마진·1·3·5·10년 기대 수익률·물건 유형 전용 가중치는 <b>이용 코드</b>를 입력하면 열립니다. <small>(사건번호 입력·형식 파싱·감정가·최저가 할인율 미리보기와 첫 화면 그래프는 무료)</small></p>' +
      '<button type="button" class="btn primary small" data-open-gate="1">🔑 코드 입력하기</button>';
    sum.appendChild(d);
  }

  /* ---------- 잠금 버튼(리포트·다운로드) 클릭 가로채기 ---------- */
  function blockedTarget(t) {
    if (!t || !t.closest) return null;
    try { return t.closest(LOCKED_SEL.join(',')); } catch (e) { return null; }
  }
  function onCaptureClick(ev) {
    if (isUnlocked()) return;
    if (blockedTarget(ev.target)) {
      if (ev.preventDefault) ev.preventDefault();
      if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
      if (ev.stopPropagation) ev.stopPropagation();
      openModal();
    }
  }

  /* ---------- 초기화 ---------- */
  function refreshViews() {
    applyAllDetailLocks();
    try { if (window.EOV2 && typeof window.EOV2.refreshLock === 'function') window.EOV2.refreshLock(); } catch (e) {}
  }

  function bindUI() {
    var btn = $('gateBtn');
    if (btn) btn.addEventListener('click', function () {
      if (curRole) { toast('이미 잠금이 해제되어 있습니다 · 다시 잠그려면 [잠금] 을 누르세요'); return; }
      openModal();
    });
    var rl = $('relockBtn');
    if (rl) rl.addEventListener('click', function () { clear(); toast('🔒 다시 잠갔습니다.'); });
    var form = $('gateForm');
    if (form) form.addEventListener('submit', submitGate);
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      var og = t.closest('[data-open-gate]');
      if (og) { if (ev.preventDefault) ev.preventDefault(); openModal(); return; }
      if (t.closest('#gateModal [data-close], #gateModal .modal-backdrop')) closeModal();
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { var m = $('gateModal'); if (m && !m.hidden) closeModal(); }
    });
    document.addEventListener('click', onCaptureClick, true);

    /* 세부 탭 내용이 다시 그려지면(모듈 재빌드) 잠금 배너·숨김을 다시 적용 */
    Object.keys(DETAIL_ROOTS).forEach(function (k) {
      var root = $(DETAIL_ROOTS[k]); if (!root) return;
      try {
        new MutationObserver(function () { applyDetailLock(k); }).observe(root, { childList: true });
      } catch (e) {}
    });

    document.addEventListener('psj-gate-change', function () { refreshViews(); });

    updateUI();
    applyAllDetailLocks();
    applyAuctionLock();
  }

  window.EstateGate = {
    norm: norm, unlock: unlock, restore: restore, clear: clear,
    subtleOK: subtleOK, role: role, isUnlocked: isUnlocked,
    open: openModal, close: closeModal,
    applyDetailLock: applyDetailLock, applyAllDetailLocks: applyAllDetailLocks,
    applyAuctionLock: applyAuctionLock, refreshViews: refreshViews
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindUI);
  else bindUI();
})();
