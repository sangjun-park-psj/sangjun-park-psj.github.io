/* ⚡ 온비드 빠른입찰 전략 탭 — 1~6회차 예상가·입찰보증금 계산기 + 실전 체크리스트
 *  - 계산기 입력값  localStorage 'landRadarQuickCalcV1'
 *  - 체크리스트 상태 localStorage 'landRadarQuickCheckV1'
 *  - 참고용 계산 (실제 조건은 온비드 공매 공고 우선)
 */
(function () {
  'use strict';

  var LS_CALC = 'landRadarQuickCalcV1';
  var LS_CHECK = 'landRadarQuickCheckV1';
  var DEFAULTS = { appraisal: 300000000, rate: 10, mode: 'flat', target: 70, dep: 10 };
  var ROUNDS = 6;
  var CHECK_TOTAL = 8;

  function $(s) { return document.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }

  function comma(n) {
    if (n == null || isNaN(n)) return '-';
    return String(Math.round(Number(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function won(n) { return comma(n) + '원'; }
  function toNum(v) {
    if (v == null) return NaN;
    var s = String(v).replace(/[^0-9.\-]/g, '');
    if (!s || s === '-' || s === '.') return NaN;
    var x = Number(s);
    return isFinite(x) ? x : NaN;
  }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function lsGet(k) {
    try { var raw = localStorage.getItem(k); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }
  function lsSet(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장 불가 환경 무시 */ }
  }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }

  /* ---------- 계산 ---------- */
  function readCalc() {
    var rawApp = toNum($('#qkAppraisal').value);
    var rate = toNum($('#qkRate').value);
    var mode = $('#qkMode').value === 'compound' ? 'compound' : 'flat';
    var rawTarget = toNum($('#qkTarget').value);
    var rawDep = toNum($('#qkDep').value);
    var valid = isFinite(rawApp) && rawApp > 0;
    var c = {
      appraisal: valid ? Math.round(rawApp) : DEFAULTS.appraisal,
      rate: isFinite(rate) ? clamp(rate, 0, 100) : DEFAULTS.rate,
      mode: mode,
      target: isFinite(rawTarget) ? clamp(rawTarget, 1, 100) : DEFAULTS.target,
      dep: isFinite(rawDep) ? clamp(rawDep, 0, 100) : DEFAULTS.dep,
      valid: valid
    };
    return c;
  }

  function calcRows(c) {
    var rows = [];
    for (var n = 1; n <= ROUNDS; n++) {
      var ratio;
      if (c.mode === 'compound') ratio = Math.pow(1 - c.rate / 100, n - 1);
      else ratio = 1 - (c.rate / 100) * (n - 1);
      ratio = Math.max(0, ratio);
      var price = Math.round(c.appraisal * ratio);
      var pct = c.appraisal > 0 ? (price / c.appraisal) * 100 : 0;
      var deposit = Math.round(price * c.dep / 100);
      var hit = price > 0 && pct <= c.target + 1e-9;
      rows.push({ n: n, ratio: ratio, price: price, pct: pct, deposit: deposit, hit: hit });
    }
    return rows;
  }

  function renderCalc(silentSave) {
    var c = readCalc();
    if (silentSave !== false) lsSet(LS_CALC, {
      appraisal: c.appraisal, rate: c.rate, mode: c.mode, target: c.target, dep: c.dep
    });

    var sumEl = $('#qkSummary');
    var gridEl = $('#qkGrid');
    if (!sumEl || !gridEl) return;

    if (!c.valid) {
      sumEl.innerHTML = '<span class="qk-chip warn">감정가를 0보다 큰 숫자(원)로 입력해 주세요.</span>';
      gridEl.innerHTML = '';
      return;
    }

    var rows = calcRows(c);
    var hitRows = rows.filter(function (r) { return r.hit; });
    var totalDep = rows.reduce(function (a, r) { return a + r.deposit; }, 0);
    var targetWon = Math.round(c.appraisal * c.target / 100);
    var depLabel = '입찰보증금 (' + (Math.round(c.dep * 10) / 10) + '%)';

    sumEl.innerHTML =
      '<span class="qk-chip gold">🎯 내 목표가 <b>' + won(targetWon) + '</b> <small>(감정가의 ' + (Math.round(c.target * 10) / 10) + '%)</small></span>' +
      '<span class="qk-chip teal">✅ 목표 구간 <b>' + hitRows.length + '개 회차</b>' +
        (hitRows.length ? ' <small>(' + hitRows.map(function (r) { return r.n; }).join('·') + '회차)</small>' : ' <small>(없음)</small>') + '</span>' +
      '<span class="qk-chip">💰 1~6회차 모두 입찰 시 보증금 합계 <b>' + won(totalDep) + '</b></span>';

    gridEl.innerHTML = rows.map(function (r) {
      return '<div class="qk-rcard' + (r.hit ? ' hit' : '') + '" data-round="' + r.n + '">' +
        '<div class="qk-rhead">' +
          '<span class="qk-rname">' + r.n + '회차</span>' +
          '<span class="qk-badge ' + (r.hit ? 'hit' : 'wait') + '">' + (r.hit ? '목표 구간' : '관망') + '</span>' +
        '</div>' +
        '<div class="qk-price">' + won(r.price) + '</div>' +
        '<dl>' +
          '<div><dt>감정가 대비</dt><dd>' + (Math.round(r.pct * 10) / 10).toFixed(1) + '%</dd></div>' +
          '<div><dt>' + depLabel + '</dt><dd>' + won(r.deposit) + '</dd></div>' +
        '</dl>' +
      '</div>';
    }).join('');
  }

  function formatAppraisalInput() {
    var el = $('#qkAppraisal');
    if (!el) return;
    var digits = el.value.replace(/[^0-9]/g, '');
    if (digits.length > 15) digits = digits.slice(0, 15);
    el.value = digits ? comma(Number(digits)) : '';
  }

  function applyCalc(c) {
    $('#qkAppraisal').value = comma(c.appraisal);
    var rateSel = $('#qkRate');
    var rateStr = String(c.rate);
    if (!Array.prototype.some.call(rateSel.options, function (o) { return o.value === rateStr; })) rateStr = String(DEFAULTS.rate);
    rateSel.value = rateStr;
    $('#qkMode').value = c.mode === 'compound' ? 'compound' : 'flat';
    $('#qkTarget').value = c.target;
    $('#qkDep').value = c.dep;
  }

  function wireCalc() {
    var appEl = $('#qkAppraisal');
    if (!appEl) return;
    appEl.addEventListener('input', function () { formatAppraisalInput(); renderCalc(); });
    ['#qkRate', '#qkMode', '#qkTarget', '#qkDep'].forEach(function (sel) {
      var el = $(sel);
      if (el) el.addEventListener('input', function () { renderCalc(); });
      if (el) el.addEventListener('change', function () { renderCalc(); });
    });
    $('#qkReset').addEventListener('click', function () {
      lsDel(LS_CALC);
      applyCalc(DEFAULTS);
      renderCalc(false);
      lsSet(LS_CALC, DEFAULTS);
    });
  }

  /* ---------- 체크리스트 ---------- */
  function readChecked() {
    var arr = $$('#qkChecks input[data-qk-check]');
    var out = [];
    arr.forEach(function (el) { if (el.checked) out.push(el.getAttribute('data-qk-check')); });
    return out;
  }

  function renderCheck() {
    var boxes = $$('#qkChecks input[data-qk-check]');
    var done = 0;
    boxes.forEach(function (el) {
      var lab = el.closest ? el.closest('.qk-check') : el.parentNode;
      var on = !!el.checked;
      if (on) done++;
      if (lab && lab.classList) lab.classList.toggle('is-done', on);
    });
    var total = boxes.length || CHECK_TOTAL;
    var pct = Math.round(done / total * 100);
    var txt = $('#qkProgTxt');
    var fill = $('#qkProgFill');
    var bar = $('#qkProgBar');
    if (txt) txt.textContent = done + ' / ' + total + ' 완료 · ' + pct + '%';
    if (fill) fill.style.width = pct + '%';
    if (bar) bar.setAttribute('aria-valuenow', String(pct));
    lsSet(LS_CHECK, readChecked());
  }

  function wireCheck() {
    var boxes = $$('#qkChecks input[data-qk-check]');
    if (!boxes.length) return;
    var saved = lsGet(LS_CHECK);
    if (Array.isArray(saved) && saved.length) {
      boxes.forEach(function (el) {
        if (saved.indexOf(el.getAttribute('data-qk-check')) >= 0) el.checked = true;
      });
    }
    boxes.forEach(function (el) { el.addEventListener('change', renderCheck); });
    var reset = $('#qkCheckReset');
    if (reset) reset.addEventListener('click', function () {
      boxes.forEach(function (el) { el.checked = false; });
      renderCheck();
    });
    renderCheck();
  }

  /* ---------- 초기화 ---------- */
  function init() {
    if (!$('#viewQuick')) return;
    var saved = lsGet(LS_CALC);
    var c = DEFAULTS;
    if (saved && typeof saved === 'object') {
      c = {
        appraisal: isFinite(toNum(saved.appraisal)) && toNum(saved.appraisal) > 0 ? Math.round(toNum(saved.appraisal)) : DEFAULTS.appraisal,
        rate: isFinite(toNum(saved.rate)) ? clamp(toNum(saved.rate), 0, 100) : DEFAULTS.rate,
        mode: saved.mode === 'compound' ? 'compound' : 'flat',
        target: isFinite(toNum(saved.target)) ? clamp(toNum(saved.target), 1, 100) : DEFAULTS.target,
        dep: isFinite(toNum(saved.dep)) ? clamp(toNum(saved.dep), 0, 100) : DEFAULTS.dep
      };
    }
    applyCalc(c);
    wireCalc();
    renderCalc(false);
    wireCheck();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
