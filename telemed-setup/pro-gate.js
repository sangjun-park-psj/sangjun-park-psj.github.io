/* ============================================================
   원격진료세팅 v4 — PRO 게이트 (유료 이용 코드 잠금)
   - 무료 체험: 자동 해결 도우미 시나리오 앞 3개(whatis · revisit · sido7)만 열람
   - 나머지 39개 · 준법 엔진 · 문서·페이지 생성팩 · GEO · 운영·리텐션은 유료 이용 코드 전용
   - 정적 GitHub Pages 환경이므로 코드 원문은 싣지 않고
     SHA-256 해시(소금 포함)로만 대조합니다.
   - 해제 상태는 이 브라우저 localStorage에만 저장됩니다.
   - 안내: 정적 사이트 잠금은 일반 방문·링크 공유를 차단하는 수준이며,
     서버급 보안이 필요하면 추후 Firebase Auth/결제 연동으로 전환합니다.
   ============================================================ */
(function () {
  "use strict";

  var STORAGE_KEY = "telemed-setup-v4-pro";
  var STATE_VERSION = 4;
  var SALT = "telemed-setup-v4|";

  /* SHA-256(SALT + 정규화 코드) — 코드 원문은 포함하지 않습니다.
     [0] 포스타입 구매자용 · [1] 크몽 구매자용 · [2] 대표자 전용 마스터(OWNER) · [3] 전자책 구매자 공용 */
  var HASHES = [
    "f6f0a8311d26420b0714557c300f5807d24138afa9321d05e34d01bbb0984dcb",
    "6121ae24788120529c7f57765d245cce6089a0000864319f1f84c06b361d8ba0",
    "3312f1bb11d0ec80bf0d5e58ad14c5ddc592dfd73cbf99621be4dba46fee3742",
    "b3d6351ce82df360c5cae432cdb56504179a428d761aec91a5d3a06ace53d389" /* [3] 전자책 구매자 공용 (BOOK 코드, 하이픈 무시) */
  ];

  /* 무료 체험으로 열어 주는 시나리오(앞 3개) */
  var FREE_SCEN = ["whatis", "revisit", "sido7"];
  var BUY_URL = "https://www.postype.com/@marketing30steps/post/24002507";

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- SHA-256 (동기 · 외부 의존성 없음) ---------- */
  var K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }
  function strToBytes(s) {
    var out = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) & 0xff;
    return out;
  }
  function sha256Hex(str) {
    var s = String(str == null ? "" : str);
    var msg = (typeof TextEncoder !== "undefined") ? new TextEncoder().encode(s) : strToBytes(s);
    var len = msg.length;
    var padLen = ((len + 9 + 63) >> 6) << 6;
    var buf = new Uint8Array(padLen);
    buf.set(msg);
    buf[len] = 0x80;
    var dv = new DataView(buf.buffer);
    var bits = len * 8;
    dv.setUint32(padLen - 8, Math.floor(bits / 4294967296));
    dv.setUint32(padLen - 4, bits >>> 0);
    var h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var w = new Array(64);
    for (var off = 0; off < padLen; off += 64) {
      for (var t = 0; t < 16; t++) w[t] = dv.getUint32(off + t * 4);
      for (t = 16; t < 64; t++) {
        var s0 = (rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3)) >>> 0;
        var s1 = (rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10)) >>> 0;
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
      }
      var a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], hh = h[7];
      for (t = 0; t < 64; t++) {
        var S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
        var ch = ((e & f) ^ (~e & g)) >>> 0;
        var t1 = (hh + S1 + ch + K[t] + w[t]) >>> 0;
        var S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
        var maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
        var t2 = (S0 + maj) >>> 0;
        hh = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h[0] = (h[0] + a) >>> 0; h[1] = (h[1] + b) >>> 0; h[2] = (h[2] + c) >>> 0; h[3] = (h[3] + d) >>> 0;
      h[4] = (h[4] + e) >>> 0; h[5] = (h[5] + f) >>> 0; h[6] = (h[6] + g) >>> 0; h[7] = (h[7] + hh) >>> 0;
    }
    var out = "";
    for (var i = 0; i < 8; i++) out += ("00000000" + h[i].toString(16)).slice(-8);
    return out;
  }

  /* ---------- 코드 검증 ---------- */
  function normalize(code) {
    return String(code == null ? "" : code).toUpperCase().replace(/[^A-Z0-9]/g, "");
  }
  function verify(code) {
    var norm = normalize(code);
    if (norm.length < 8) return -1;
    return HASHES.indexOf(sha256Hex(SALT + norm));
  }
  function readState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var st = JSON.parse(raw);
      if (st && st.v === STATE_VERSION && typeof st.h === "string" && HASHES.indexOf(st.h) >= 0) return st;
    } catch (e) { /* 저장소 사용 불가 환경 무시 */ }
    return null;
  }
  function isUnlocked() { return !!readState(); }

  function unlock(code) {
    var idx = verify(code);
    if (idx < 0) return { ok: false, msg: "코드가 일치하지 않습니다. 코드 전체(영문·숫자)를 다시 확인해 주세요." };
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ v: STATE_VERSION, h: HASHES[idx], t: Date.now(), role: idx === 2 ? "owner" : "buyer" })); } catch (e) {}
    applyState();
    return { ok: true };
  }
  function lock() {
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    applyState();
  }

  /* ---------- 화면 상태 ---------- */
  function applyState() {
    var on = isUnlocked();
    var root = document.documentElement;
    if (root) root.classList.toggle("pro-locked", !on);
    $$(".pro-target").forEach(function (el) {
      if (on) el.removeAttribute("inert"); else el.setAttribute("inert", "");
    });
    var lockedInfo = $("#proLockedInfo"), badge = $("#proBadge"), openBtn = $("#proOpenBtn"),
        buyBtn = $("#proBuyBtn"), lockBtn = $("#proLockBtn");
    if (lockedInfo) lockedInfo.hidden = on;
    if (badge) badge.hidden = !on;
    if (openBtn) openBtn.hidden = on;
    if (buyBtn) buyBtn.hidden = on;
    if (lockBtn) lockBtn.hidden = !on;
    try {
      document.dispatchEvent(new CustomEvent("telemedpro:change", { detail: { unlocked: on } }));
    } catch (e) {}
  }

  /* ---------- 잠금 카드 HTML (정적 커버와 같은 모양) ---------- */
  function lockCardHtml(des, ex) {
    return '<div class="pro-cover-card">' +
      '<div class="pro-cover-ico" aria-hidden="true">🔒</div>' +
      '<b>유료 이용 코드 전용</b>' +
      '<p>' + (des || "유료 이용 코드를 입력하면 이 기능이 바로 열립니다.") + '</p>' +
      (ex ? '<p class="pro-ex">' + ex + '</p>' : '') +
      '<div class="pro-cover-btns">' +
        '<button type="button" class="btn btn-primary btn-sm" data-pro-open="1">유료 코드 입력해서 열기</button>' +
        '<a class="btn btn-line btn-sm" href="' + BUY_URL + '" target="_blank" rel="noopener">포스타입·크몽에서 이용권 구매</a>' +
      '</div>' +
    '</div>';
  }

  /* ---------- 이용 코드 입력 모달 ---------- */
  var lastFocus = null;
  function openModal(msg) {
    var m = $("#proModal");
    if (!m) return;
    if (!m.hidden) {
      var e0 = $("#proErr"); if (e0 && msg) { e0.textContent = msg; e0.classList.remove("ok"); }
      return;
    }
    lastFocus = document.activeElement;
    m.hidden = false;
    document.body.style.overflow = "hidden";
    var err = $("#proErr");
    if (err) { err.textContent = msg || ""; err.classList.remove("ok"); }
    var inp = $("#proCode");
    if (inp) {
      inp.value = "";
      setTimeout(function () { try { inp.focus(); } catch (e) {} }, 30);
    }
  }
  function closeModal() {
    var m = $("#proModal");
    if (!m || m.hidden) return;
    m.hidden = true;
    document.body.style.overflow = "";
    var inp = $("#proCode"); if (inp) inp.value = "";
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }

  function bindModal() {
    var form = $("#proForm"), close = $("#proModalClose"), modal = $("#proModal"),
        inp = $("#proCode"), err = $("#proErr");
    if (form) form.addEventListener("submit", function (e) {
      e.preventDefault();
      var res = unlock(inp ? inp.value : "");
      if (res.ok) {
        if (err) { err.textContent = "인증 완료 — 잠금이 해제되었습니다."; err.classList.add("ok"); }
        if (inp) inp.value = "";
        setTimeout(closeModal, 380);
      } else {
        if (err) { err.textContent = res.msg; err.classList.remove("ok"); }
        if (inp) inp.focus();
      }
    });
    if (close) close.addEventListener("click", closeModal);
    if (modal) modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && modal && !modal.hidden) closeModal();
    });
    var lockBtn = $("#proLockBtn");
    if (lockBtn) lockBtn.addEventListener("click", function () {
      var ok = true;
      try { ok = window.confirm("유료 코드 잠금을 해제하고 로그아웃할까요? 다시 잠금 상태로 돌아갑니다."); } catch (e) {}
      if (ok) { lock(); closeModal(); }
    });
  }

  /* ---------- 잠긴 요소 클릭 → 코드 모달 ---------- */
  function bindClicks() {
    document.addEventListener("click", function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest("[data-pro-open]")) { e.preventDefault(); openModal(); return; }
      if (t.closest("[data-locked='1'], .plocked")) { e.preventDefault(); openModal(); return; }
      if (t.closest("a")) return;
      if (t.closest(".pro-cover, .plist-blur")) { openModal(); return; }
    });
  }

  function init() {
    applyState();
    bindModal();
    bindClicks();
  }

  window.TelemedPRO = {
    isUnlocked: isUnlocked,
    unlock: unlock,
    lock: lock,
    openModal: openModal,
    closeModal: closeModal,
    isFreeScenario: function (id) { return FREE_SCEN.indexOf(id) >= 0; },
    freeScenarios: FREE_SCEN.slice(),
    lockCardHtml: lockCardHtml,
    buyUrl: BUY_URL,
    _hash: function (code) { return sha256Hex(SALT + normalize(code)); }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
