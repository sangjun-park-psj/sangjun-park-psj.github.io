/* ============================================================
   부동산 가격 레이더 v2.0 (구 부동산 시세 예보) — 앱 로직
   · 외부 요청 0건: 모든 계산·차트(SVG)·아이콘(인라인 SVG)·파일 처리는 브라우저 안에서만.
   · 모든 수치는 예시·추정 시나리오 데이터입니다.
   ============================================================ */
(function () {
  'use strict';

  var EO = window.EO;
  var LS_KEY = 'siseforecast_v1_state';
  var APP_URL = (typeof location !== 'undefined' && location.href ? location.href.split('#')[0].split('?')[0] : './');
  var $ = function (id) { return document.getElementById(id); };

  /* ============================================================
     1. 3D 글로시 인라인 SVG 아이콘 (46종)
     ============================================================ */
  var GLYPHS = {
    gauge: '<path d="M15 43a17 17 0 1 1 34 0" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M32 43l11-11" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/><circle cx="32" cy="43" r="4.5"/><circle cx="23" cy="31" r="2.3"/><circle cx="41" cy="31" r="2.3"/>',
    up: '<path d="M15 43l11-11 8 7 15-18" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M38 20h12v12" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>',
    down: '<path d="M15 21l11 11 8-7 15 18" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M38 44h12V32" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>',
    flat: '<rect x="16" y="24" width="32" height="6" rx="3"/><rect x="16" y="35" width="32" height="6" rx="3" opacity=".85"/><path d="M22 16h20" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
    home: '<path d="M32 12L12 30h6v21h11V38h6v13h11V30h6L32 12z"/>',
    land: '<rect x="13" y="13" width="38" height="38" rx="9" fill="none" stroke="#fff" stroke-width="4"/><path d="M32 19c-5.5 0-9 4.2-9 8.8 0 6.6 9 15.2 9 15.2s9-8.6 9-15.2c0-4.6-3.5-8.8-9-8.8z"/><circle cx="32" cy="28" r="3.4" fill="#00000055"/>',
    store: '<path d="M14 26l4-10h28l4 10v4H14z"/><path d="M16 32h32v18H16z" opacity=".92"/><rect x="22" y="36" width="8" height="14" rx="2" fill="#00000052"/><rect x="34" y="36" width="10" height="8" rx="2" fill="#00000052"/>',
    percent: '<circle cx="22" cy="22" r="6" fill="none" stroke="#fff" stroke-width="5"/><circle cx="42" cy="42" r="6" fill="none" stroke="#fff" stroke-width="5"/><path d="M43 19L21 45" stroke="#fff" stroke-width="6" stroke-linecap="round"/>',
    bank: '<path d="M32 12L12 24h40L32 12z"/><rect x="17" y="27" width="6" height="18" rx="2"/><rect x="29" y="27" width="6" height="18" rx="2"/><rect x="41" y="27" width="6" height="18" rx="2"/><rect x="13" y="47" width="38" height="5" rx="2.5"/>',
    building: '<rect x="20" y="12" width="24" height="40" rx="4"/><rect x="15" y="40" width="10" height="12" rx="2" opacity=".85"/><rect x="38" y="32" width="12" height="20" rx="2" opacity=".85"/><g fill="#00000052"><rect x="25" y="18" width="5" height="5" rx="1"/><rect x="34" y="18" width="5" height="5" rx="1"/><rect x="25" y="27" width="5" height="5" rx="1"/><rect x="34" y="27" width="5" height="5" rx="1"/><rect x="25" y="36" width="5" height="5" rx="1"/><rect x="34" y="36" width="5" height="5" rx="1"/></g>',
    key: '<circle cx="22" cy="32" r="9" fill="none" stroke="#fff" stroke-width="6"/><path d="M30 32h22M44 32v8M52 32v6" stroke="#fff" stroke-width="6" stroke-linecap="round"/>',
    bars: '<rect x="14" y="34" width="8" height="16" rx="3" opacity=".8"/><rect x="28" y="24" width="8" height="26" rx="3"/><rect x="42" y="14" width="8" height="36" rx="3" opacity=".9"/>',
    people: '<circle cx="24" cy="24" r="7"/><path d="M11 48c0-8 6-13 13-13s13 5 13 13z"/><circle cx="42" cy="26" r="5.5" opacity=".85"/><path d="M34 48c0-6 4-10 10-10 4 0 7 2 9 5v5z" opacity=".85"/>',
    wallet: '<rect x="12" y="20" width="40" height="28" rx="7"/><path d="M42 29h11v10H42a5 5 0 0 1 0-10z" fill="#00000052"/><circle cx="44" cy="34" r="2.5"/>',
    policy: '<path d="M32 12v38M20 50h24M32 18L16 24M32 18l16 6" stroke="#fff" stroke-width="4.5" stroke-linecap="round" fill="none"/><path d="M16 24l-7 12a8 8 0 0 0 14 0z"/><path d="M48 24l-7 12a8 8 0 0 0 14 0z"/>',
    heart: '<path d="M32 50S13 38 13 25a9.5 9.5 0 0 1 19-4 9.5 9.5 0 0 1 19 4c0 13-19 25-19 25z"/>',
    compass: '<circle cx="32" cy="32" r="20" fill="none" stroke="#fff" stroke-width="5"/><path d="M32 18l6 14-6 14-6-14z"/><circle cx="32" cy="32" r="3" fill="#00000052"/>',
    wave: '<path d="M10 36c6-12 12-12 18 0s12 12 18 0 12-12 18 0" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M12 48h40" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".55"/>',
    bolt: '<path d="M36 10L16 36h13l-3 18 22-28H34z"/>',
    columns: '<rect x="14" y="16" width="9" height="34" rx="3"/><rect x="28" y="26" width="9" height="24" rx="3" opacity=".88"/><rect x="42" y="12" width="9" height="38" rx="3" opacity=".78"/>',
    upload: '<path d="M32 12v28M20 24l12-12 12 12" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 42v6a4 4 0 0 0 4 4h28a4 4 0 0 0 4-4v-6" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/>',
    download: '<path d="M32 14v28M20 30l12 12 12-12" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 44v4a4 4 0 0 0 4 4h28a4 4 0 0 0 4-4v-4" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/>',
    shield: '<path d="M32 11l18 6v14c0 11-8 18-18 22-10-4-18-11-18-22V17z"/><path d="M23 32l6 6 12-13" fill="none" stroke="#1e293b" stroke-opacity=".55" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
    print: '<path d="M18 24V12h28v12" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><rect x="12" y="24" width="40" height="22" rx="6"/><rect x="20" y="38" width="24" height="14" rx="3"/><circle cx="45" cy="31" r="2.5" fill="#00000055"/>',
    share: '<circle cx="18" cy="32" r="6"/><circle cx="46" cy="17" r="6"/><circle cx="46" cy="47" r="6"/><path d="M23 29l18-9M23 35l18 9" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/>',
    text: '<text x="32" y="44" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="29" font-weight="900" fill="#fff">Aa</text>',
    star: '<path d="M32 11l6.4 13.2 14.6 2-10.6 10.2 2.6 14.6L32 44l-13 7 2.6-14.6L11 26.2l14.6-2z"/>',
    check: '<circle cx="32" cy="32" r="20"/><path d="M22 32l7 7 13-14" fill="none" stroke="#059669" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>',
    warn: '<path d="M32 12L10 50h44z"/><rect x="29" y="25" width="6" height="13" rx="3" fill="#00000060"/><circle cx="32" cy="44" r="3.4" fill="#00000060"/>',
    info: '<circle cx="32" cy="32" r="20"/><circle cx="32" cy="21" r="3.2" fill="#00000060"/><rect x="29" y="28" width="6" height="15" rx="3" fill="#00000060"/>',
    target: '<circle cx="32" cy="32" r="20" fill="none" stroke="#fff" stroke-width="5"/><circle cx="32" cy="32" r="11" fill="none" stroke="#fff" stroke-width="5"/><circle cx="32" cy="32" r="5"/>',
    calendar: '<rect x="12" y="17" width="40" height="36" rx="7"/><path d="M12 29h40v-5a7 7 0 0 0-7-7H19a7 7 0 0 0-7 7z" fill="#00000042"/><rect x="20" y="11" width="5" height="11" rx="2.5"/><rect x="39" y="11" width="5" height="11" rx="2.5"/><g fill="#00000052"><rect x="20" y="35" width="6" height="6" rx="1.5"/><rect x="29" y="35" width="6" height="6" rx="1.5"/><rect x="38" y="35" width="6" height="6" rx="1.5"/></g>',
    lock: '<rect x="15" y="28" width="34" height="24" rx="7"/><path d="M22 28v-6a10 10 0 0 1 20 0v6" fill="none" stroke="#fff" stroke-width="6"/><circle cx="32" cy="39" r="4" fill="#00000055"/>',
    refresh: '<path d="M49 28a17 17 0 0 0-30-7M15 36a17 17 0 0 0 30 7" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/><path d="M49 15v13H36M15 49V36h13" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>',
    file: '<path d="M18 11h20l10 10v32H18z"/><path d="M38 11v10h10" fill="#00000042"/><path d="M24 30h16M24 37h16M24 44h10" stroke="#00000055" stroke-width="3.5" stroke-linecap="round"/>',
    sparkle: '<path d="M32 10c2 12 8 18 20 22-12 4-18 10-20 22-2-12-8-18-20-22 12-4 18-10 20-22z"/><circle cx="48" cy="16" r="3" opacity=".9"/><circle cx="15" cy="46" r="2.5" opacity=".9"/>',
    bulb: '<path d="M32 11a14 14 0 0 0-9 25c2 2 3 4 3 7h12c0-3 1-5 3-7a14 14 0 0 0-9-25z"/><rect x="25" y="45" width="14" height="4" rx="2"/><rect x="27" y="51" width="10" height="4" rx="2"/>',
    map: '<path d="M11 19l12-5 18 7 12-5v29l-12 5-18-7-12 5z" fill="none" stroke="#fff" stroke-width="4.5" stroke-linejoin="round"/><path d="M23 14v29M41 21v29" stroke="#fff" stroke-width="4"/>',
    coins: '<ellipse cx="32" cy="20" rx="17" ry="7"/><path d="M15 20v9c0 4 8 7 17 7s17-3 17-7v-9" opacity=".85"/><path d="M15 33v9c0 4 8 7 17 7s17-3 17-7v-9" opacity=".7"/>',
    chart: '<path d="M14 14v36h36" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M20 40l9-9 7 5 13-16" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
    search: '<circle cx="28" cy="28" r="13" fill="none" stroke="#fff" stroke-width="6"/><path d="M38 38l12 12" stroke="#fff" stroke-width="7" stroke-linecap="round"/>',
    globe: '<circle cx="32" cy="32" r="20" fill="none" stroke="#fff" stroke-width="5"/><ellipse cx="32" cy="32" rx="9" ry="20" fill="none" stroke="#fff" stroke-width="4"/><path d="M12 32h40M16 21h32M16 43h32" stroke="#fff" stroke-width="3.5"/>',
    clock: '<circle cx="32" cy="32" r="20" fill="none" stroke="#fff" stroke-width="5"/><path d="M32 20v13l9 6" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
    flag: '<path d="M17 11v43" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/><path d="M19 14h27l-6 9 6 9H19z"/>',
    book: '<path d="M32 18c-5-4-12-5-20-4v30c8-1 15 0 20 4 5-4 12-5 20-4V14c-8-1-15 0-20 4z"/><path d="M32 18v30" stroke="#00000045" stroke-width="3.5"/>',
    link: '<path d="M27 37l10-10" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/><path d="M23 29l-4 4a8 8 0 0 0 11 11l5-5M41 35l4-4a8 8 0 0 0-11-11l-5 5" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/>'
  };
  var TONES = {
    gauge: 'ind', up: 'em', down: 'coral', flat: 'amb', home: 'sky', land: 'teal', store: 'pink', percent: 'amb',
    bank: 'ind', building: 'ind', key: 'amb', bars: 'sky', people: 'teal', wallet: 'em', policy: 'vio', heart: 'coral',
    compass: 'sky', wave: 'vio', bolt: 'amb', columns: 'ind', upload: 'em', download: 'sky', shield: 'teal', print: 'slate',
    share: 'ind', text: 'vio', star: 'amb', check: 'em', warn: 'amb', info: 'sky', target: 'coral', calendar: 'sky',
    lock: 'slate', refresh: 'em', file: 'ind', sparkle: 'amb', bulb: 'amb', map: 'teal', coins: 'amb', chart: 'em',
    search: 'ind', globe: 'sky', clock: 'ind', flag: 'coral', book: 'vio', link: 'teal'
  };
  function icon(name, tone, cls) {
    var g = GLYPHS[name] || GLYPHS.info;
    var t = tone || TONES[name] || 'ind';
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 64 64" aria-hidden="true" focusable="false">' +
      '<rect x="5" y="5" width="54" height="54" rx="17" fill="url(#eog-' + t + ')"/>' +
      '<path d="M5 24C5 13 13 5 24 5h14c-9 5-15 11-19 21-3 5-8 8-14 9z" fill="#fff" opacity=".26"/>' +
      '<ellipse cx="32" cy="55.5" rx="18" ry="2.6" fill="#0b1b4d" opacity=".16"/>' +
      '<g fill="#fff" filter="url(#eog-soft)">' + g + '</g></svg>';
  }
  function brandLogoSvg() {
    return '<svg viewBox="0 0 64 64" aria-hidden="true"><defs>' +
      '<linearGradient id="eoLogoBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#34d399"/><stop offset=".4" stop-color="#38bdf8"/><stop offset=".72" stop-color="#6366f1"/><stop offset="1" stop-color="#8b5cf6"/></linearGradient>' +
      '<linearGradient id="eoLogoCard" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e0f2fe"/></linearGradient></defs>' +
      '<rect x="2" y="2" width="60" height="60" rx="17" fill="url(#eoLogoBg)"/>' +
      '<path d="M2 22C2 11 11 2 22 2h15c-8 4-14 10-18 19-3 5-9 8-17 9z" fill="#fff" opacity=".3"/>' +
      '<rect x="12" y="19" width="40" height="31" rx="9" fill="url(#eoLogoCard)"/>' +
      '<rect x="19" y="33" width="7" height="12" rx="2.5" fill="#fb7185"/><rect x="29" y="28" width="7" height="17" rx="2.5" fill="#f59e0b"/><rect x="39" y="24" width="7" height="21" rx="2.5" fill="#10b981"/>' +
      '<path d="M18 34l9-6 7 3 11-10" fill="none" stroke="#047857" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M39 20h7v7" fill="none" stroke="#047857" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="49" cy="15" r="8" fill="#ffffff" opacity=".92"/><circle cx="49" cy="15" r="5" fill="none" stroke="#0ea5e9" stroke-width="3"/><path d="M53 19l6 6" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>';
  }

  /* ============================================================
     2. 상태 · 저장
     ============================================================ */
  function clamp(v) { return Math.max(-100, Math.min(100, Math.round(v))); }
  var REGION_ALIAS = {
    'gangnam': 'seoul-gangnam', 'mapo-seongdong': 'seoul-mapo', 'bundang-pangyo': 'gyeonggi-seongnam-bundang',
    'songdo': 'incheon-yeonsu', 'pohang-north': 'gyeongbuk-pohang-buk', 'pohang-south': 'gyeongbuk-pohang-nam',
    'sejong': 'sejong-sejong', 'gyeongju': 'gyeongbuk-gyeongju'
  };
  function regionById(id) {
    if (REGION_ALIAS[id]) id = REGION_ALIAS[id];
    for (var i = 0; i < EO.REGIONS.length; i++) if (EO.REGIONS[i].id === id) return EO.REGIONS[i];
    return EO.REGIONS[0];
  }
  function regionDisplayName(reg) { return state && state.detailLabel ? state.detailLabel : (state && state.customRegion ? state.customRegion + ' (직접 입력)' : reg.name); }
  function notifyV2(type) { try { document.dispatchEvent(new CustomEvent('eo:statechange', { detail: { type: type } })); } catch (e) { /* 구형 브라우저 무시 */ } }
  function assetById(id) { for (var i = 0; i < EO.ASSETS.length; i++) if (EO.ASSETS[i].id === id) return EO.ASSETS[i]; return EO.ASSETS[0]; }
  function stageByKey(key) { for (var i = 0; i < EO.STAGES.length; i++) if (EO.STAGES[i].key === key) return EO.STAGES[i]; return EO.STAGES[0]; }
  function stressById(id) { for (var i = 0; i < EO.STRESS.length; i++) if (EO.STRESS[i].id === id) return EO.STRESS[i]; return null; }
  function ltPolicy(id) { for (var i = 0; i < EO.LT_POLICIES.length; i++) if (EO.LT_POLICIES[i].id === id) return EO.LT_POLICIES[i]; return null; }
  function varsFor(assetId) { return EO.VAR_SETS[assetId] || EO.VAR_SETS.apt; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  function buildDefaults(regionId) {
    var reg = regionById(regionId), out = {};
    EO.ASSETS.forEach(function (a) { out[a.id] = { vals: reg.vals[a.id].slice(), weights: a.weights.slice() }; });
    return out;
  }
  function freshState() {
    return {
      tab: 'dashboard', asset: 'apt', regionId: 'gyeongbuk-pohang-buk', fs: 0, stress: null,
      cycleYear: 2026, customRegion: '', detailLabel: '', regionFilter: 'all', regionQuery: '',
      compare: { asset: 'apt', r: ['gyeongbuk-pohang-buk', 'gyeongbuk-pohang-nam', 'gyeongbuk-gyeongju'] },
      lt: { customName: '', market: 32000, bid: 25600, costs: 1200, loan: 0, rate: 4.5, pop: 0, policy: 'neutral', policyFine: 0 },
      byAsset: buildDefaults('gyeongbuk-pohang-buk')
    };
  }
  var state = null;
  function validByAsset(b) {
    if (!b || typeof b !== 'object') return false;
    for (var k in { apt: 1, land: 1, com: 1 }) {
      if (!b[k] || !Array.isArray(b[k].vals) || !Array.isArray(b[k].weights) || b[k].vals.length !== 10 || b[k].weights.length !== 10) return false;
    }
    return true;
  }
  function loadState() {
    var s = freshState();
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          if (['dashboard', 'sim', 'longterm', 'nonapt', 'evidence', 'cycle', 'data', 'market', 'listing', 'heat', 'aiscore', 'guide10'].indexOf(o.tab) >= 0) s.tab = o.tab;
          if (['apt', 'land', 'com'].indexOf(o.asset) >= 0) s.asset = o.asset;
          if (o.regionId) s.regionId = regionById(o.regionId).id;
          if (typeof o.customRegion === 'string') s.customRegion = o.customRegion.slice(0, 30);
          if (typeof o.detailLabel === 'string') s.detailLabel = o.detailLabel.slice(0, 40);
          if (o.regionFilter && (o.regionFilter === 'all' || EO.SIDO.some(function (x) { return x.id === o.regionFilter; }))) s.regionFilter = o.regionFilter;
          if ([0, 1, 2].indexOf(o.fs) >= 0) s.fs = o.fs;
          if (o.stress && stressById(o.stress)) s.stress = o.stress;
          if (o.cycleYear >= 2006 && o.cycleYear <= 2026) s.cycleYear = Math.round(o.cycleYear);
          if (o.compare && Array.isArray(o.compare.r) && o.compare.r.length === 3) {
            s.compare.asset = ['apt', 'land', 'com'].indexOf(o.compare.asset) >= 0 ? o.compare.asset : 'apt';
            s.compare.r = o.compare.r.map(function (id) { return regionById(id).id; });
          }
          if (validByAsset(o.byAsset)) {
            s.byAsset = {};
            ['apt', 'land', 'com'].forEach(function (k) {
              s.byAsset[k] = {
                vals: o.byAsset[k].vals.map(function (v) { return clamp(Number(v) || 0); }),
                weights: o.byAsset[k].weights.map(function (w) { return Math.max(0, Math.min(10, Math.round(Number(w) || 0))); })
              };
            });
          }
          if (o.lt && typeof o.lt === 'object') {
            if (typeof o.lt.customName === 'string') s.lt.customName = o.lt.customName.slice(0, 24);
            if (isFinite(Number(o.lt.market)) && Number(o.lt.market) > 0) s.lt.market = Math.max(100, Math.round(Number(o.lt.market)));
            if (isFinite(Number(o.lt.bid)) && Number(o.lt.bid) > 0) s.lt.bid = Math.max(100, Math.round(Number(o.lt.bid)));
            if (isFinite(Number(o.lt.costs)) && Number(o.lt.costs) >= 0) s.lt.costs = Math.round(Number(o.lt.costs));
            if (isFinite(Number(o.lt.loan)) && Number(o.lt.loan) >= 0) s.lt.loan = Math.round(Number(o.lt.loan));
            if (isFinite(Number(o.lt.rate)) && Number(o.lt.rate) >= 0) s.lt.rate = Number(o.lt.rate);
            if (isFinite(Number(o.lt.pop))) s.lt.pop = Math.max(-2, Math.min(2, Number(o.lt.pop)));
            if (isFinite(Number(o.lt.policyFine))) s.lt.policyFine = Math.max(-50, Math.min(50, Math.round(Number(o.lt.policyFine))));
            if (ltPolicy(o.lt.policy)) s.lt.policy = o.lt.policy;
          }
        }
      }
    } catch (e) { /* 저장값이 손상되면 기본값 사용 */ }
    return s;
  }
  var saveTimer = null;
  function saveState() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) { /* 저장 불가 환경 무시 */ }
    }, 120);
  }
  function saveNow() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) {}
  }
  function curData() { return state.byAsset[state.asset]; }

  /* ============================================================
     3. 계산 엔진 (지수 · 확률 · 밴드)
     ============================================================ */
  function round1(x) { return Math.round(x * 10) / 10; }
  function stageFor(index) {
    if (index >= 38) return 'peak';
    if (index >= 12) return 'rise';
    if (index >= -18) return 'recover';
    return 'decline';
  }
  function roundTo100(raw) {
    var floors = raw.map(Math.floor), sum = floors[0] + floors[1] + floors[2], rem = 100 - sum;
    var order = [0, 1, 2].sort(function (a, b) { return (raw[b] - floors[b]) - (raw[a] - floors[a]); });
    for (var i = 0; i < rem; i++) floors[order[i % 3]]++;
    return floors;
  }
  function compute(vals, weights, assetId) {
    var sw = 0, sv = 0, i, w;
    for (i = 0; i < 10; i++) { w = Math.max(0, Number(weights[i]) || 0); sw += w; sv += w * vals[i]; }
    var index = sw > 0 ? sv / sw : 0;
    index = Math.max(-100, Math.min(100, index));
    var disp = 0;
    if (sw > 0) { for (i = 0; i < 10; i++) { w = Math.max(0, Number(weights[i]) || 0); disp += w * Math.pow(vals[i] - index, 2); } disp = Math.sqrt(disp / sw); }
    // 확률 분포: softmax([지수/T, 0.25 - |지수|/140, -지수/T]), T=38
    var T = 38;
    var lg = [index / T, 0.25 - Math.abs(index) / 140, -index / T];
    var ex = [Math.exp(lg[0]), Math.exp(lg[1]), Math.exp(lg[2])], sum = ex[0] + ex[1] + ex[2];
    var probs = roundTo100([ex[0] / sum * 100, ex[1] / sum * 100, ex[2] / sum * 100]);
    // 변동성·기대 변동률
    var asset = assetById(assetId);
    var sig12 = asset.vol + disp * 0.035;
    var sig24 = sig12 * 1.45;
    var d12 = index * 0.085, d24 = index * 0.15;
    function band(d, sig) {
      var upLo = Math.max(0.5, d + 0.5 * sig), upHi = Math.max(upLo + 0.6, d + 1.6 * sig);
      var dnHi = Math.min(-0.5, d - 0.5 * sig), dnLo = Math.min(dnHi - 0.6, d - 1.6 * sig);
      return { up: [round1(upLo), round1(upHi)], flat: [-1.0, 1.0], down: [round1(dnLo), round1(dnHi)] };
    }
    function q(t) {
      var c = t <= 12 ? d12 * (t / 12) : d12 + (d24 - d12) * ((t - 12) / 12);
      var s = t <= 12 ? sig12 * Math.sqrt(t / 12) : sig12 + (sig24 - sig12) * ((t - 12) / 12);
      return { c: c, s: s };
    }
    return {
      index: index, disp: disp, probs: probs, sig12: sig12, sig24: sig24, d12: d12, d24: d24,
      b12: band(d12, sig12), b24: band(d24, sig24), q: q, stage: stageFor(index), sw: sw
    };
  }
  function stressCompute() {
    var S = state.stress ? stressById(state.stress) : null;
    if (!S) return null;
    var cur = curData();
    var vals = cur.vals.slice();
    (S.apply[state.asset] || []).forEach(function (t) { vals[t[0]] = clamp(vals[t[0]] + t[1]); });
    return { S: S, vals: vals, R: compute(vals, cur.weights, state.asset), base: compute(cur.vals, cur.weights, state.asset) };
  }
  function fmtIndex(v) { return (v > 0 ? '+' : '') + Math.round(v); }
  function fmtPct(v) { return (v > 0 ? '+' : '') + v.toFixed(1) + '%'; }
  function fmtRange(b) { return (b[0] > 0 ? '+' : '') + b[0].toFixed(1) + '% ~ ' + (b[1] > 0 ? '+' : '') + b[1].toFixed(1) + '%'; }
  function fmtRangeShort(b) { return fmtPct(b[0]) + ' ~ ' + fmtPct(b[1]); }
  function toneClass(tone) { return tone === 'em' ? 'em' : tone === 'amber' ? 'amb' : tone; }

  /* ============================================================
     4. SVG 차트
     ============================================================ */
  function gaugeSvg(R) {
    var cx = 160, cy = 160, r = 112, sw = 26;
    function pt(ang, rad) { var a = ang * Math.PI / 180; return [cx + rad * Math.cos(a), cy - rad * Math.sin(a)]; }
    function arc(a0, a1, rad) {
      var p0 = pt(a0, rad), p1 = pt(a1, rad);
      var large = (a0 - a1) > 180 ? 1 : 0;
      return 'M' + p0[0].toFixed(2) + ' ' + p0[1].toFixed(2) + ' A' + rad + ' ' + rad + ' 0 ' + large + ' 1 ' + p1[0].toFixed(2) + ' ' + p1[1].toFixed(2);
    }
    function angOf(v) { return 90 - v * 0.9; }
    var bounds = [-100, -18, 12, 38, 100];
    var defs = '<defs>' +
      '<linearGradient id="gg0" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fda4af"/><stop offset="1" stop-color="#e11d48"/></linearGradient>' +
      '<linearGradient id="gg1" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fcd34d"/><stop offset="1" stop-color="#f59e0b"/></linearGradient>' +
      '<linearGradient id="gg2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6ee7b7"/><stop offset="1" stop-color="#059669"/></linearGradient>' +
      '<linearGradient id="gg3" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c084fc"/><stop offset="1" stop-color="#7c3aed"/></linearGradient>' +
      '</defs>';
    var segs = '';
    for (var i = 0; i < 4; i++) {
      var a0 = angOf(bounds[i]) - (i === 0 ? 0 : 2.4);
      var a1 = angOf(bounds[i + 1]) + (i === 3 ? 0 : 2.4);
      segs += '<path d="' + arc(a0, a1, r) + '" fill="none" stroke="url(#gg' + i + ')" stroke-width="' + sw + '" stroke-linecap="butt" opacity="' + (R.stage === ['decline', 'recover', 'rise', 'peak'][i] ? '1' : '.38') + '"/>';
      var pm = pt((a0 + a1) / 2, r);
      segs += '<circle cx="' + pm[0].toFixed(1) + '" cy="' + pm[1].toFixed(1) + '" r="' + (R.stage === ['decline', 'recover', 'rise', 'peak'][i] ? 8 : 5) + '" fill="#fff" stroke="url(#gg' + i + ')" stroke-width="3.5"/>';
    }
    var na = angOf(Math.max(-100, Math.min(100, R.index)));
    var np = pt(na, r - 30), n0 = pt(na, 20);
    var st = stageByKey(R.stage);
    var idxStr = fmtIndex(R.index);
    var idxColor = R.index > 4 ? '#047857' : R.index < -4 ? '#be123c' : '#92400e';
    var svg = '<svg viewBox="0 0 320 196" role="img" aria-label="시장 국면 고리 게이지: 종합 전망 지수 ' + idxStr + ', ' + st.name + '">' + defs +
      '<path d="' + arc(180, 0, r) + '" fill="none" stroke="rgba(99,102,241,.09)" stroke-width="' + (sw + 8) + '" stroke-linecap="round"/>' +
      segs +
      '<line x1="' + n0[0].toFixed(1) + '" y1="' + n0[1].toFixed(1) + '" x2="' + np[0].toFixed(1) + '" y2="' + np[1].toFixed(1) + '" stroke="#1e293b" stroke-width="5" stroke-linecap="round" opacity=".55"/>' +
      '<circle cx="' + np[0].toFixed(1) + '" cy="' + np[1].toFixed(1) + '" r="7" fill="#1e293b"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="14" fill="#fff" stroke="#6366f1" stroke-width="4"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="5" fill="#6366f1"/>' +
      '<text x="' + cx + '" y="112" text-anchor="middle" font-size="40" font-weight="900" fill="' + idxColor + '" font-family="system-ui,-apple-system,sans-serif">' + idxStr + '</text>' +
      '<text x="' + cx + '" y="132" text-anchor="middle" font-size="12" font-weight="800" fill="#5a6b8c" font-family="system-ui,-apple-system,sans-serif">종합 전망 지수</text>' +
      '<text x="' + cx + '" y="154" text-anchor="middle" font-size="17" font-weight="900" fill="#13203e" font-family="system-ui,-apple-system,sans-serif">' + st.name + '</text>' +
      '<text x="24" y="186" font-size="11" font-weight="800" fill="#be123c" font-family="system-ui,-apple-system,sans-serif">−100</text>' +
      '<text x="296" y="186" text-anchor="end" font-size="11" font-weight="800" fill="#6d28d9" font-family="system-ui,-apple-system,sans-serif">+100</text>' +
      '</svg>';
    var chips = '<div class="stage-chips">';
    EO.STAGES.forEach(function (s) {
      var on = s.key === R.stage;
      chips += '<span class="stage-chip ' + s.tone + (on ? ' on' : '') + '">' + s.name + '</span>';
    });
    chips += '</div>';
    return svg + chips;
  }

  function fanSvg(R) {
    var W = 640, H = 310, L = 52, Rt = 16, T = 28, B = 40;
    var maxAbs = 4;
    for (var t = 0; t <= 24; t += 2) { var qq = R.q(t); maxAbs = Math.max(maxAbs, Math.abs(qq.c) + 1.28 * qq.s); }
    var top = Math.ceil((maxAbs + 0.8) / 4) * 4, bot = -top;
    function xs(t) { return L + (W - L - Rt) * (t / 24); }
    function ys(p) { return T + (H - T - B) * (top - p) / (top - bot); }
    var p10 = [], p90 = [], p25 = [], p75 = [], pc = [];
    for (var m = 0; m <= 24; m++) {
      var q = R.q(m);
      p10.push([xs(m), ys(q.c - 1.28 * q.s)]);
      p90.push([xs(m), ys(q.c + 1.28 * q.s)]);
      p25.push([xs(m), ys(q.c - 0.674 * q.s)]);
      p75.push([xs(m), ys(q.c + 0.674 * q.s)]);
      pc.push([xs(m), ys(q.c)]);
    }
    function poly(a, b) { return a.concat(b.slice().reverse()).map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '); }
    function line(a) { return a.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' '); }
    var defs = '<defs><linearGradient id="fanBand" x1="0" y1="1" x2="0" y2="0">' +
      '<stop offset="0" stop-color="#fb7185"/><stop offset=".48" stop-color="#fbbf24"/><stop offset="1" stop-color="#10b981"/></linearGradient></defs>';
    var grid = '';
    for (var k = 0; k < 5; k++) {
      var val = top - (top - bot) * k / 4;
      var gy = ys(val);
      grid += '<line x1="' + L + '" y1="' + gy.toFixed(1) + '" x2="' + (W - Rt) + '" y2="' + gy.toFixed(1) + '" stroke="rgba(99,102,241,' + (Math.abs(val) < 0.01 ? '.5' : '.14') + ')" stroke-width="' + (Math.abs(val) < 0.01 ? 1.6 : 1) + '"' + (Math.abs(val) < 0.01 ? ' stroke-dasharray="5 4"' : '') + '/>';
      grid += '<text x="' + (L - 7) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" font-size="11" font-weight="700" fill="#5a6b8c" font-family="system-ui,sans-serif">' + (val > 0 ? '+' : '') + val.toFixed(0) + '%</text>';
    }
    [[0, '현재'], [6, '6개월'], [12, '12개월'], [18, '18개월'], [24, '24개월']].forEach(function (xl) {
      grid += '<text x="' + xs(xl[0]).toFixed(1) + '" y="' + (H - 14) + '" text-anchor="middle" font-size="11.5" font-weight="800" fill="#5a6b8c" font-family="system-ui,sans-serif">' + xl[1] + '</text>';
    });
    [[12, '#8b5cf6'], [24, '#6366f1']].forEach(function (mk) {
      grid += '<line x1="' + xs(mk[0]).toFixed(1) + '" y1="' + T + '" x2="' + xs(mk[0]).toFixed(1) + '" y2="' + (H - B) + '" stroke="' + mk[1] + '" stroke-opacity=".35" stroke-width="1.5" stroke-dasharray="4 4"/>';
    });
    var end = R.q(24), endMid = R.q(12);
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="12개월과 24개월 3시나리오 팬차트: 12개월 기대 ' + fmtPct(endMid.c) + ', 24개월 기대 ' + fmtPct(end.c) + '">' + defs +
      grid +
      '<polygon points="' + poly(p90, p10) + '" fill="url(#fanBand)" opacity=".28"/>' +
      '<polygon points="' + poly(p75, p25) + '" fill="url(#fanBand)" opacity=".34"/>' +
      '<path d="' + line(pc) + '" fill="none" stroke="#4338ca" stroke-width="3.2" stroke-linecap="round"/>' +
      '<circle cx="' + xs(12).toFixed(1) + '" cy="' + p90[12][1].toFixed(1) + '" r="4" fill="#059669"/><circle cx="' + pc[12][0].toFixed(1) + '" cy="' + pc[12][1].toFixed(1) + '" r="4.5" fill="#fff" stroke="#4338ca" stroke-width="3"/><circle cx="' + xs(12).toFixed(1) + '" cy="' + p10[12][1].toFixed(1) + '" r="4" fill="#e11d48"/>' +
      '<text x="' + (xs(12) - 8).toFixed(1) + '" y="' + (p90[12][1] - 8).toFixed(1) + '" text-anchor="end" font-size="11.5" font-weight="900" fill="#047857" font-family="system-ui,sans-serif">상승 ' + fmtPct(R.b12.up[1]) + '</text>' +
      '<text x="' + (xs(12) - 8).toFixed(1) + '" y="' + (p10[12][1] + 16).toFixed(1) + '" text-anchor="end" font-size="11.5" font-weight="900" fill="#be123c" font-family="system-ui,sans-serif">하락 ' + fmtPct(R.b12.down[0]) + '</text>' +
      '<text x="' + (W - Rt - 4) + '" y="' + (p90[24][1] - 7).toFixed(1) + '" text-anchor="end" font-size="11.5" font-weight="900" fill="#047857" font-family="system-ui,sans-serif">24M 상승 ' + fmtPct(R.b24.up[1]) + '</text>' +
      '<text x="' + (W - Rt - 4) + '" y="' + (p10[24][1] + 15).toFixed(1) + '" text-anchor="end" font-size="11.5" font-weight="900" fill="#be123c" font-family="system-ui,sans-serif">24M 하락 ' + fmtPct(R.b24.down[0]) + '</text>' +
      '<text x="' + (L + 8) + '" y="' + (T - 8) + '" font-size="11" font-weight="800" fill="#7c3aed" font-family="system-ui,sans-serif">예시·추정 시나리오 · 바깥 밴드 = 기대 ±1.28σ</text>' +
      '</svg>';
    return svg;
  }

  function cycleSvg(selYear) {
    var W = 760, H = 330, L = 46, Rt = 20, T = 30, B = 40;
    var y0 = T + (H - T - B) / 2, amp = (H - T - B) / 2 - 26;
    function longV(y) { return 0.70 * Math.sin(2 * Math.PI * (y - 2004.5) / 10) + 0.16 * Math.sin(2 * Math.PI * (y - 2006) / 5 + 0.6); }
    function shortV(y) { return 0.40 * Math.sin(2 * Math.PI * (y - 2005.2) / 5 + 0.6) + 0.11 * Math.sin(2 * Math.PI * (y - 2006) / 2.5); }
    function xs(y) { return L + (W - L - Rt) * (y - 2006) / 20; }
    function ys(v) { return y0 - v * amp; }
    function path(fn) { var d = ''; for (var y = 2006; y <= 2026.001; y += 0.2) { d += (d ? 'L' : 'M') + xs(y).toFixed(1) + ' ' + ys(fn(y)).toFixed(1); } return d; }
    var grid = '<line x1="' + L + '" y1="' + y0 + '" x2="' + (W - Rt) + '" y2="' + y0 + '" stroke="rgba(99,102,241,.35)" stroke-width="1.5" stroke-dasharray="5 4"/>';
    for (var yr = 2006; yr <= 2026; yr += 2) {
      grid += '<line x1="' + xs(yr).toFixed(1) + '" y1="' + (T - 4) + '" x2="' + xs(yr).toFixed(1) + '" y2="' + (H - B) + '" stroke="rgba(99,102,241,.12)" stroke-width="1"/>';
      grid += '<text x="' + xs(yr).toFixed(1) + '" y="' + (H - 14) + '" text-anchor="middle" font-size="11.5" font-weight="700" fill="#5a6b8c" font-family="system-ui,sans-serif">' + yr + '</text>';
    }
    var sx = xs(selYear);
    var st = stageByKey(EO.CYCLE.yearStage[selYear] || 'recover');
    var ly = ys(longV(selYear)), sy = ys(shortV(selYear));
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="2006년부터 2026년까지 주택 장기 파동과 단기 경기 파동 모식도, 선택 연도 ' + selYear + '년">' +
      '<defs>' +
      '<linearGradient id="cycLong" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c084fc"/><stop offset=".5" stop-color="#6366f1"/><stop offset="1" stop-color="#7c3aed"/></linearGradient>' +
      '<linearGradient id="cycShort" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6ee7b7"/><stop offset="1" stop-color="#0ea5e9"/></linearGradient>' +
      '</defs>' + grid +
      '<path d="' + path(shortV) + '" fill="none" stroke="url(#cycShort)" stroke-width="3" stroke-linecap="round" stroke-dasharray="8 5" opacity=".9"/>' +
      '<path d="' + path(longV) + '" fill="none" stroke="url(#cycLong)" stroke-width="5.5" stroke-linecap="round"/>' +
      '<line x1="' + sx.toFixed(1) + '" y1="' + (T - 6) + '" x2="' + sx.toFixed(1) + '" y2="' + (H - B) + '" stroke="#1e293b" stroke-width="2" stroke-dasharray="4 4" opacity=".6"/>' +
      '<circle cx="' + sx.toFixed(1) + '" cy="' + sy.toFixed(1) + '" r="6.5" fill="#0ea5e9" stroke="#fff" stroke-width="3"/>' +
      '<circle cx="' + sx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" r="8.5" fill="#6366f1" stroke="#fff" stroke-width="3.5"/>' +
      '<g><rect x="' + (Math.min(Math.max(sx - 62, L), W - Rt - 124)).toFixed(1) + '" y="' + (T - 26) + '" width="124" height="24" rx="12" fill="#1e293b" opacity=".9"/>' +
      '<text x="' + (Math.min(Math.max(sx - 62, L), W - Rt - 124) + 62).toFixed(1) + '" y="' + (T - 9) + '" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff" font-family="system-ui,sans-serif">' + selYear + '년 · ' + st.name + '</text></g>' +
      '<g font-family="system-ui,sans-serif"><rect x="' + (L + 8) + '" y="' + (T + 4) + '" width="240" height="24" rx="12" fill="#fff" opacity=".82"/><line x1="' + (L + 20) + '" y1="' + (T + 16) + '" x2="' + (L + 44) + '" y2="' + (T + 16) + '" stroke="url(#cycLong)" stroke-width="5" stroke-linecap="round"/><text x="' + (L + 50) + '" y="' + (T + 20) + '" font-size="11.5" font-weight="800" fill="#4338ca">주택 장기 파동 (10년 주기설 모식)</text></g>' +
      '<g font-family="system-ui,sans-serif"><rect x="' + (L + 8) + '" y="' + (T + 32) + '" width="226" height="24" rx="12" fill="#fff" opacity=".82"/><line x1="' + (L + 20) + '" y1="' + (T + 44) + '" x2="' + (L + 44) + '" y2="' + (T + 44) + '" stroke="url(#cycShort)" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="8 5"/><text x="' + (L + 50) + '" y="' + (T + 48) + '" font-size="11.5" font-weight="800" fill="#0369a1">단기 경기·주식 변동성 (5년 주기설 모식)</text></g>' +
      '<text x="' + (W - Rt) + '" y="' + (T + 20) + '" text-anchor="end" font-size="11" font-weight="800" fill="#b45309" font-family="system-ui,sans-serif">교육·참고용 모식도 (실제 지수 아님)</text>' +
      '</svg>';
    return svg;
  }

  function stressChart(st) {
    if (!st) return '<p class="fine">위 시나리오 버튼을 누르면 기본 전망과의 비교 차트가 표시됩니다.</p>';
    var W = 720, H = 430;
    var base = st.base, R = st.R;
    var names = ['상승', '보합', '하락'];
    var toneCols = ['#10b981', '#f59e0b', '#fb7185'];
    var baseCol = '#818cf8';
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="스트레스 테스트 결과 비교 차트">';
    svg += '<text x="8" y="18" font-size="13" font-weight="900" fill="#13203e" font-family="system-ui,sans-serif">① 시나리오 확률 비교 (%)</text>';
    svg += '<g font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#5a6b8c"><rect x="420" y="7" width="10" height="10" rx="3" fill="' + baseCol + '"/><text x="435" y="16">기본 전망</text><rect x="495" y="7" width="10" height="10" rx="3" fill="#7c3aed"/><text x="510" y="16">스트레스 적용</text></g>';
    for (var s = 0; s < 3; s++) {
      var y = 34 + s * 54;
      svg += '<text x="8" y="' + (y + 26) + '" font-size="12.5" font-weight="900" fill="' + toneCols[s] + '" font-family="system-ui,sans-serif">' + names[s] + '</text>';
      var wb = base.probs[s] * 4.2, ws = R.probs[s] * 4.2;
      svg += '<rect x="52" y="' + (y + 4) + '" width="' + Math.max(2, wb).toFixed(1) + '" height="17" rx="8.5" fill="' + baseCol + '" opacity=".55"/>';
      svg += '<rect x="52" y="' + (y + 25) + '" width="' + Math.max(2, ws).toFixed(1) + '" height="17" rx="8.5" fill="' + toneCols[s] + '" opacity=".9"/>';
      svg += '<text x="' + (58 + Math.max(wb, ws)).toFixed(1) + '" y="' + (y + 19) + '" font-size="11.5" font-weight="800" fill="#5a6b8c" font-family="system-ui,sans-serif">기본 ' + base.probs[s] + '%</text>';
      var dlt = R.probs[s] - base.probs[s];
      svg += '<text x="' + (58 + Math.max(wb, ws)).toFixed(1) + '" y="' + (y + 40) + '" font-size="11.5" font-weight="900" fill="' + (dlt > 0 ? '#047857' : dlt < 0 ? '#be123c' : '#5a6b8c') + '" font-family="system-ui,sans-serif">적용 ' + R.probs[s] + '% (' + (dlt > 0 ? '+' : '') + dlt + '%p)</text>';
    }
    // ② 12개월 밴드 비교
    var minV = -4, maxV = 4;
    ['b12'].forEach(function () {
      [base.b12, R.b12].forEach(function (b) {
        minV = Math.min(minV, b.down[0]); maxV = Math.max(maxV, b.up[1]);
      });
    });
    var pad = Math.max(1, (maxV - minV) * 0.08);
    minV -= pad; maxV += pad;
    minV = Math.floor(minV); maxV = Math.ceil(maxV);
    var ax0 = 100, ax1 = 700;
    function X(v) { return ax0 + (ax1 - ax0) * (v - minV) / (maxV - minV); }
    var yb = 250;
    svg += '<text x="8" y="' + (yb - 28) + '" font-size="13" font-weight="900" fill="#13203e" font-family="system-ui,sans-serif">② 12개월 시나리오 밴드 비교 (변동률 %)</text>';
    svg += '<line x1="' + ax0 + '" y1="' + (yb - 12) + '" x2="' + ax1 + '" y2="' + (yb - 12) + '" stroke="rgba(99,102,241,.35)" stroke-width="1.4"/>';
    for (var t = 0; t <= 4; t++) {
      var tv = minV + (maxV - minV) * t / 4, tx = X(tv);
      svg += '<line x1="' + tx.toFixed(1) + '" y1="' + (yb - 16) + '" x2="' + tx.toFixed(1) + '" y2="' + (H - 24) + '" stroke="rgba(99,102,241,.12)" stroke-width="1"/>';
      svg += '<text x="' + tx.toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#5a6b8c" font-family="system-ui,sans-serif">' + (tv > 0 ? '+' : '') + tv.toFixed(0) + '%</text>';
    }
    var x0 = X(0);
    svg += '<line x1="' + x0.toFixed(1) + '" y1="' + (yb - 16) + '" x2="' + x0.toFixed(1) + '" y2="' + (H - 24) + '" stroke="rgba(15,23,42,.4)" stroke-width="1.5" stroke-dasharray="4 4"/>';
    for (var s2 = 0; s2 < 3; s2++) {
      var by = yb + 6 + s2 * 48;
      var bBase = s2 === 0 ? base.b12.up : s2 === 1 ? base.b12.flat : base.b12.down;
      var bStr = s2 === 0 ? R.b12.up : s2 === 1 ? R.b12.flat : R.b12.down;
      svg += '<text x="8" y="' + (by + 25) + '" font-size="12" font-weight="900" fill="' + toneCols[s2] + '" font-family="system-ui,sans-serif">' + names[s2] + '</text>';
      svg += '<rect x="' + X(bBase[0]).toFixed(1) + '" y="' + (by + 4) + '" width="' + Math.max(3, X(bBase[1]) - X(bBase[0])).toFixed(1) + '" height="15" rx="7.5" fill="' + baseCol + '" opacity=".5"/>';
      svg += '<rect x="' + X(bStr[0]).toFixed(1) + '" y="' + (by + 23) + '" width="' + Math.max(3, X(bStr[1]) - X(bStr[0])).toFixed(1) + '" height="15" rx="7.5" fill="' + toneCols[s2] + '" opacity=".92"/>';
      svg += '<text x="' + (X(bStr[1]) + 6).toFixed(1) + '" y="' + (by + 35) + '" font-size="10.5" font-weight="800" fill="#3d4d70" font-family="system-ui,sans-serif">' + fmtRangeShort(bStr) + '</text>';
      svg += '<text x="' + (X(bBase[1]) + 6).toFixed(1) + '" y="' + (by + 16) + '" font-size="10.5" font-weight="700" fill="#7a89a8" font-family="system-ui,sans-serif">기본 ' + fmtRangeShort(bBase) + '</text>';
    }
    svg += '</svg>';
    return svg;
  }

  function compareChart(rows) {
    var W = 720, H = 230, top = 26, bottom = 46, mid = (H - bottom + top) / 2;
    var scale = (H - bottom - top) / 2 / 100;
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="3개 권역 종합 전망 지수 비교 막대 차트">';
    svg += '<line x1="20" y1="' + mid.toFixed(1) + '" x2="' + (W - 20) + '" y2="' + mid.toFixed(1) + '" stroke="rgba(15,23,42,.35)" stroke-width="1.5" stroke-dasharray="5 4"/>';
    svg += '<text x="20" y="' + (mid - 8).toFixed(1) + '" font-size="11" font-weight="800" fill="#5a6b8c" font-family="system-ui,sans-serif">0</text>';
    var colW = (W - 60) / 3;
    var colors = { em: '#10b981', amb: '#f59e0b', vio: '#8b5cf6', coral: '#fb7185' };
    rows.forEach(function (r, i) {
      var cx = 30 + colW * i + colW / 2;
      var h = Math.abs(r.R.index) * scale;
      var y = r.R.index >= 0 ? mid - h : mid;
      var col = colors[stageByKey(r.R.stage).tone] || '#6366f1';
      svg += '<rect x="' + (cx - 48).toFixed(1) + '" y="' + y.toFixed(1) + '" width="96" height="' + Math.max(3, h).toFixed(1) + '" rx="12" fill="' + col + '" opacity=".88"/>';
      svg += '<text x="' + cx.toFixed(1) + '" y="' + (r.R.index >= 0 ? y - 8 : y + h + 17).toFixed(1) + '" text-anchor="middle" font-size="17" font-weight="900" fill="' + col + '" font-family="system-ui,sans-serif">' + fmtIndex(r.R.index) + '</text>';
      svg += '<text x="' + cx.toFixed(1) + '" y="' + (H - 22) + '" text-anchor="middle" font-size="12.5" font-weight="800" fill="#13203e" font-family="system-ui,sans-serif">' + esc(r.reg.short) + '</text>';
      svg += '<text x="' + cx.toFixed(1) + '" y="' + (H - 7) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#5a6b8c" font-family="system-ui,sans-serif">' + stageByKey(r.R.stage).name + '</text>';
    });
    svg += '</svg>';
    return svg;
  }

  function csvChart(analysis) {
    var W = 720, H = 300, L = 54, Rt = 18, T = 26, B = 54;
    var labels = analysis.labels, series = analysis.series.slice(0, 2);
    var all = [];
    series.forEach(function (s) { s.values.forEach(function (v) { if (v != null) all.push(v); }); });
    var mn = Math.min.apply(null, all), mx = Math.max.apply(null, all);
    if (mx === mn) { mx += 1; mn -= 1; }
    var pad = (mx - mn) * 0.12; mn -= pad; mx += pad;
    var n = labels.length;
    function xs(i) { return L + (W - L - Rt) * (n <= 1 ? 0.5 : i / (n - 1)); }
    function ys(v) { return T + (H - T - B) * (mx - v) / (mx - mn); }
    var cols = ['#6366f1', '#10b981'];
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="CSV 추세와 3기간 이동평균 차트">';
    for (var g = 0; g <= 4; g++) {
      var gv = mx - (mx - mn) * g / 4, gy = ys(gv);
      svg += '<line x1="' + L + '" y1="' + gy.toFixed(1) + '" x2="' + (W - Rt) + '" y2="' + gy.toFixed(1) + '" stroke="rgba(99,102,241,.14)" stroke-width="1"/>';
      svg += '<text x="' + (L - 7) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" font-size="11" font-weight="700" fill="#5a6b8c" font-family="system-ui,sans-serif">' + gv.toFixed(1) + '</text>';
    }
    var step = Math.max(1, Math.ceil(n / 8));
    for (var i = 0; i < n; i += step) {
      svg += '<text x="' + xs(i).toFixed(1) + '" y="' + (H - 30) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#5a6b8c" font-family="system-ui,sans-serif">' + esc(String(labels[i]).slice(0, 10)) + '</text>';
    }
    series.forEach(function (s, si) {
      var d = '', started = false;
      s.values.forEach(function (v, idx) {
        if (v == null) return;
        d += (started ? 'L' : 'M') + xs(idx).toFixed(1) + ' ' + ys(v).toFixed(1) + ' ';
        started = true;
      });
      svg += '<path d="' + d + '" fill="none" stroke="' + cols[si] + '" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>';
      var lastIdx = -1; s.values.forEach(function (v, idx) { if (v != null) lastIdx = idx; });
      if (lastIdx >= 0) svg += '<circle cx="' + xs(lastIdx).toFixed(1) + '" cy="' + ys(s.values[lastIdx]).toFixed(1) + '" r="5" fill="' + cols[si] + '" stroke="#fff" stroke-width="2.5"/>';
    });
    var ma = analysis.ma3[0];
    if (ma) {
      var dm = '', st2 = false;
      ma.forEach(function (v, idx) {
        if (v == null) return;
        dm += (st2 ? 'L' : 'M') + xs(idx).toFixed(1) + ' ' + ys(v).toFixed(1) + ' ';
        st2 = true;
      });
      svg += '<path d="' + dm + '" fill="none" stroke="#f59e0b" stroke-width="2.6" stroke-dasharray="7 5" stroke-linecap="round"/>';
    }
    // legend
    var lgx = L + 4;
    series.forEach(function (s, si) {
      svg += '<rect x="' + lgx + '" y="' + (H - 14) + '" width="14" height="6" rx="3" fill="' + cols[si] + '"/><text x="' + (lgx + 19) + '" y="' + (H - 7) + '" font-size="11" font-weight="800" fill="#3d4d70" font-family="system-ui,sans-serif">' + esc(s.name) + '</text>';
      lgx += 30 + Math.min(250, s.name.length * 11);
    });
    svg += '<rect x="' + lgx + '" y="' + (H - 14) + '" width="14" height="6" rx="3" fill="#f59e0b"/><text x="' + (lgx + 19) + '" y="' + (H - 7) + '" font-size="11" font-weight="800" fill="#3d4d70" font-family="system-ui,sans-serif">3기간 이동평균 (' + esc(series[0].name) + ')</text>';
    svg += '</svg>';
    return svg;
  }

  /* ============================================================
     5. 렌더 — 헤더 · 대시보드
     ============================================================ */
  function curCompute() { var c = curData(); return compute(c.vals, c.weights, state.asset); }

  function renderHeaderBits() {
    $('brandLogo').innerHTML = brandLogoSvg();
    $('shareIcon').innerHTML = icon('share', 'ind', 'sm');
    $('heroEyebrowIc').innerHTML = icon('compass');
    $('heroVisual').innerHTML = heroSvg();
    $('honestIc').innerHTML = icon('warn');
    $('guideIc').innerHTML = icon('bulb');
    $('footLogo').innerHTML = brandLogoSvg();
    document.querySelectorAll('.fs-btn').forEach(function (b) { b.classList.toggle('active', Number(b.getAttribute('data-size')) === state.fs); });
    document.documentElement.setAttribute('data-fs', String(state.fs));
  }

  function heroSvg() {
    // 자체 제작 3D 글로시 인라인 SVG 히어로 일러스트
    var s = '<svg viewBox="0 0 460 380" aria-hidden="true">';
    s += '<defs>' +
      '<linearGradient id="hvCard" x1="0" y1="0" x2="0.6" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#e6f0ff"/></linearGradient>' +
      '<linearGradient id="hvBand" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fb7185"/><stop offset=".5" stop-color="#fbbf24"/><stop offset="1" stop-color="#10b981"/></linearGradient>' +
      '<linearGradient id="hvEm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6ee7b7"/><stop offset="1" stop-color="#059669"/></linearGradient>' +
      '<linearGradient id="hvInd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a5b4fc"/><stop offset="1" stop-color="#4338ca"/></linearGradient>' +
      '<linearGradient id="hvVio" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d8b4fe"/><stop offset="1" stop-color="#7c3aed"/></linearGradient>' +
      '<linearGradient id="hvAmb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fde68a"/><stop offset="1" stop-color="#d97706"/></linearGradient>' +
      '<linearGradient id="hvCoral" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fda4af"/><stop offset="1" stop-color="#e11d48"/></linearGradient>' +
      '<filter id="hvShadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="14" stdDeviation="14" flood-color="#3730a3" flood-opacity=".25"/></filter>' +
      '</defs>';
    s += '<circle cx="380" cy="60" r="66" fill="#c7d2fe" opacity=".55"/><circle cx="74" cy="300" r="54" fill="#a7f3d0" opacity=".6"/><circle cx="420" cy="310" r="40" fill="#fbcfe8" opacity=".55"/>';
    s += '<g filter="url(#hvShadow)"><rect x="44" y="52" width="340" height="248" rx="34" fill="url(#hvCard)" stroke="#fff" stroke-width="3"/>';
    s += '<text x="74" y="92" font-size="15" font-weight="900" fill="#13203e" font-family="system-ui,sans-serif">부동산 가격 레이더 · 12개월 전망</text>';
    s += '<text x="74" y="112" font-size="11.5" font-weight="700" fill="#5a6b8c" font-family="system-ui,sans-serif">상승 / 보합 / 하락 3시나리오 밴드 (예시·추정)</text>';
    s += '<line x1="74" y1="210" x2="356" y2="210" stroke="#94a3b8" stroke-opacity=".4" stroke-dasharray="5 4"/>';
    s += '<polygon points="74,210 122,190 168,176 214,158 260,132 306,112 356,86 356,144 306,160 260,174 214,186 168,196 122,204 74,210" fill="url(#hvBand)" opacity=".32"/>';
    s += '<polygon points="74,210 122,198 168,190 214,180 260,162 306,146 356,126 356,144 306,160 260,174 214,186 168,196 122,204 74,210" fill="url(#hvBand)" opacity=".42"/>';
    s += '<path d="M74 210 L122 196 L168 184 L214 172 L260 154 L306 138 L356 112" fill="none" stroke="#4338ca" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>';
    s += '<circle cx="214" cy="172" r="6" fill="#fff" stroke="#4338ca" stroke-width="3.5"/><circle cx="306" cy="138" r="6" fill="#fff" stroke="#4338ca" stroke-width="3.5"/>';
    s += '</g>';
    s += '<g filter="url(#hvShadow)"><rect x="306" y="24" width="124" height="74" rx="24" fill="#fff" opacity=".96"/><circle cx="342" cy="61" r="20" fill="url(#hvEm)"/><path d="M333 63l6 6 12-13" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><text x="370" y="58" font-size="13" font-weight="900" fill="#047857" font-family="system-ui,sans-serif">상승 57%</text><text x="370" y="75" font-size="10.5" font-weight="700" fill="#5a6b8c" font-family="system-ui,sans-serif">+2.3% ~ +6.8%</text></g>';
    s += '<g filter="url(#hvShadow)"><rect x="20" y="232" width="120" height="78" rx="24" fill="#fff" opacity=".96"/><circle cx="58" cy="271" r="20" fill="url(#hvCoral)"/><path d="M49 280l7-7 5 4 9-11" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><text x="86" y="267" font-size="13" font-weight="900" fill="#be123c" font-family="system-ui,sans-serif">하락 14%</text><text x="86" y="284" font-size="10.5" font-weight="700" fill="#5a6b8c" font-family="system-ui,sans-serif">−5.9% ~ −2.2%</text></g>';
    s += '<g filter="url(#hvShadow)"><rect x="252" y="278" width="190" height="70" rx="24" fill="#fff" opacity=".96"/><circle cx="288" cy="313" r="19" fill="url(#hvInd)"/><circle cx="288" cy="313" r="10" fill="none" stroke="#fff" stroke-width="3.5"/><path d="M288 306v8l5 4" stroke="#fff" stroke-width="3.2" stroke-linecap="round" fill="none"/><text x="316" y="308" font-size="12.5" font-weight="900" fill="#3730a3" font-family="system-ui,sans-serif">10대 변수 시뮬레이터</text><text x="316" y="325" font-size="10.5" font-weight="700" fill="#5a6b8c" font-family="system-ui,sans-serif">실시간 재계산 · 오프라인</text></g>';
    s += '<g filter="url(#hvShadow)"><rect x="372" y="128" width="76" height="76" rx="22" fill="#fff" opacity=".95"/><circle cx="410" cy="166" r="24" fill="url(#hvVio)"/><path d="M398 172a15 15 0 1 1 24 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M410 172l8-8" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="410" cy="172" r="3.4" fill="#fff"/></g>';
    s += '</svg>';
    return s;
  }

  function renderAssetSwitch() {
    var html = '';
    EO.ASSETS.forEach(function (a) {
      html += '<button type="button" class="asset-btn' + (a.id === state.asset ? ' active' : '') + '" data-asset="' + a.id + '" aria-pressed="' + (a.id === state.asset) + '">' +
        icon(a.icon) + '<span>' + a.name + '</span><small>' + (a.id === 'apt' ? '주거' : a.id === 'land' ? '개발·지가' : '수익형') + '</small></button>';
    });
    $('assetSwitch').innerHTML = html;
    var reg = regionById(state.regionId);
    $('currentRegionChip').innerHTML = icon('land', 'teal', 'sm') + '<span>' + esc(regionDisplayName(reg)) + '</span>';
  }

  function renderTabs() {
    var tabs = [
      { id: 'dashboard', label: '기본 전망(v1.1)', icon: 'gauge' },
      { id: 'sim', label: '10대 변수 시뮬레이터', icon: 'target' },
      { id: 'longterm', label: '장기 시세 시뮬레이터', icon: 'calendar' },
      { id: 'nonapt', label: '비아파트 분리 추정', icon: 'building' },
      { id: 'evidence', label: '근거 카드', icon: 'book' },
      { id: 'cycle', label: '사이클 · 3곳 비교', icon: 'wave' },
      { id: 'data', label: '데이터 · 도구', icon: 'file' }
    ];
    if (window.EOV2 && window.EOV2.tabs && window.EOV2.tabs.length) tabs = tabs.concat(window.EOV2.tabs);
    var html = '';
    tabs.forEach(function (t) {
      html += '<button type="button" class="tab-btn' + (t.cls ? ' ' + t.cls : '') + (t.id === state.tab ? ' active' : '') + '" data-tab="' + t.id + '" role="tab" aria-selected="' + (t.id === state.tab) + '">' + (t.icon ? icon(t.icon) : '') + '<span>' + t.label + '</span></button>';
    });
    $('tabbar').innerHTML = html;
    document.querySelectorAll('.tab-panel').forEach(function (p) { p.classList.toggle('active', p.getAttribute('data-panel') === state.tab); });
  }

  function renderDashboard() {
    var reg = regionById(state.regionId), asset = assetById(state.asset);
    var cur = curData();
    var R = compute(cur.vals, cur.weights, state.asset);
    var st = stageByKey(R.stage);

    $('dashHeadIc').innerHTML = icon('gauge');
    $('fanHeadIc').innerHTML = icon('chart');
    $('topUpIc').innerHTML = icon('up');
    $('topDownIc').innerHTML = icon('down');
    $('regionHeadIc').innerHTML = icon('compass');

    $('gaugeBox').innerHTML = gaugeSvg(R);
    $('indexVal').textContent = fmtIndex(R.index);
    $('dashRegionName').textContent = regionDisplayName(reg);
    $('dashAssetName').textContent = asset.name + ' · ' + asset.unit;
    $('stageDesc').innerHTML = '<b>' + st.name + '</b> — ' + esc(st.desc) +
      ' <span class="badge amber">' + reg.badge + '</span>' + (state.customRegion ? ' <span class="badge vio">직접 입력 지역</span>' : '');

    $('scUp').innerHTML = scCard('상승 시나리오', 'up', R.probs[0], R.b12.up, R.b24.up, 'up');
    $('scFlat').innerHTML = scCard('보합 시나리오', 'flat', R.probs[1], R.b12.flat, R.b24.flat, 'flat');
    $('scDown').innerHTML = scCard('하락 시나리오', 'down', R.probs[2], R.b12.down, R.b24.down, 'down');

    $('fanChart').innerHTML = fanSvg(R);

    var vars = varsFor(state.asset);
    var items = [];
    for (var i = 0; i < 10; i++) items.push({ i: i, v: cur.vals[i], w: cur.weights[i], c: cur.weights[i] * cur.vals[i], def: vars[i] });
    var ups = items.filter(function (x) { return x.c > 0; }).sort(function (a, b) { return b.c - a.c; }).slice(0, 3);
    var downs = items.filter(function (x) { return x.c < 0; }).sort(function (a, b) { return a.c - b.c; }).slice(0, 3);
    $('topUpList').innerHTML = ups.length ? ups.map(function (x) { return reasonHtml(x, true); }).join('') :
      '<div class="empty-reason">현재 설정에서는 뚜렷한 상승 근거 변수가 없습니다. 시뮬레이터에서 변수 값을 조정해 보세요.</div>';
    $('topDownList').innerHTML = downs.length ? downs.map(function (x) { return reasonHtml(x, false); }).join('') :
      '<div class="empty-reason">현재 설정에서는 뚜렷한 하락 근거 변수가 없습니다. 시뮬레이터에서 변수 값을 조정해 보세요.</div>';

    renderRegionPicker();
  }

  /* ---------- 전국 17개 시·도 · 전체 시·군·구 선택기 ---------- */
  function normQ(s) { return String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ''); }
  function matchedRegions() {
    var q = normQ(state.regionQuery);
    var out = EO.REGIONS.filter(function (r) {
      if (state.regionFilter !== 'all' && r.sido !== state.regionFilter) return false;
      if (!q) return true;
      var hay = normQ(r.name + r.short + r.sidoName + r.sidoShort + r.profileLabel + r.type + r.area + r.profile);
      return hay.indexOf(q) >= 0;
    });
    if (q) {
      out.sort(function (a, b) {
        var as = normQ(a.name).indexOf(q) >= 0 ? 0 : 1, bs = normQ(b.name).indexOf(q) >= 0 ? 0 : 1;
        return as - bs;
      });
    }
    return out;
  }
  function renderSidoChips() {
    var counts = {};
    EO.REGIONS.forEach(function (r) { counts[r.sido] = (counts[r.sido] || 0) + 1; });
    var html = '<button type="button" class="sido-chip' + (state.regionFilter === 'all' ? ' active' : '') + '" data-sido="all">전체<small>' + EO.REGIONS.length + '</small></button>';
    EO.SIDO.forEach(function (s) {
      html += '<button type="button" class="sido-chip' + (state.regionFilter === s.id ? ' active' : '') + '" data-sido="' + s.id + '">' + esc(s.short) + '<small>' + (counts[s.id] || 0) + '</small></button>';
    });
    $('sidoChips').innerHTML = html;
  }
  function renderRegionCount() {
    var list = matchedRegions(), reg = regionById(state.regionId);
    $('regionCount').textContent = '전국 ' + EO.REGIONS.length + '개 시·군·구 중 ' + list.length + '곳 표시 · 현재 선택: ' + regionDisplayName(reg) +
      ' (' + reg.sidoName + ' ' + reg.type + ' · ' + reg.profileLabel + ') · 내장값은 구조화 참고 프로파일(실측 아님)';
  }
  function renderRegionGridOnly() {
    var asset = assetById(state.asset);
    var list = matchedRegions();
    var html = '';
    list.forEach(function (r) {
      var rr = compute(r.vals[asset.id], asset.weights, asset.id);
      var rst = stageByKey(rr.stage);
      html += '<button type="button" class="region-btn' + (r.id === state.regionId ? ' active' : '') + '" data-region="' + r.id + '" aria-pressed="' + (r.id === state.regionId) + '" title="' + esc(r.sidoName + ' ' + r.name + ' · ' + r.profileLabel) + '">' +
        '<span class="rb-top">' + icon(r.icon) + '<span><strong>' + esc(r.name) + '</strong><br><small>' + esc(r.sidoShort) + '</small></span><span class="rb-type">' + esc(r.type) + '</span></span>' +
        '<span class="rb-profile">' + esc(r.profileLabel) + '</span>' +
        '<span class="rb-meta"><span class="rb-index">지수 ' + fmtIndex(rr.index) + '</span><span class="rb-stage ' + rst.tone + '">' + rst.name + '</span></span></button>';
    });
    if (!list.length) html = '<div class="region-empty">검색 결과가 없습니다. 다른 키워드로 찾아보거나, 위 <b>“목록에 없으면 직접 입력”</b>으로 지역명을 입력해 주세요.</div>';
    $('regionGrid').innerHTML = html;
  }
  function renderRegionSuggest() {
    var box = $('regionSuggest');
    var q = normQ(state.regionQuery);
    if (!q) { box.hidden = true; $('regionSearch').setAttribute('aria-expanded', 'false'); return; }
    var list = EO.REGIONS.filter(function (r) {
      return normQ(r.name + r.short + r.sidoName + r.sidoShort + r.profileLabel + r.type + r.area).indexOf(q) >= 0;
    });
    list.sort(function (a, b) {
      var as = normQ(a.name).indexOf(q) === 0 ? 0 : (normQ(a.name).indexOf(q) > 0 ? 1 : 2);
      var bs = normQ(b.name).indexOf(q) === 0 ? 0 : (normQ(b.name).indexOf(q) > 0 ? 1 : 2);
      return as - bs;
    });
    list = list.slice(0, 8);
    var html = '';
    if (!list.length) {
      html = '<div class="sug-empty">일치하는 시·군·구가 없습니다. “목록에 없으면 직접 입력”으로 지역명을 적용할 수 있습니다.</div>';
    } else {
      var asset = assetById(state.asset);
      list.forEach(function (r) {
        var rr = compute(r.vals[asset.id], asset.weights, asset.id);
        html += '<button type="button" role="option" data-sug="' + r.id + '"><span>' + esc(r.name) + ' <small style="color:#7c3aed">' + esc(r.profileLabel) + '</small></span><small>' + esc(r.sidoName) + ' · ' + esc(r.type) + ' · 지수 ' + fmtIndex(rr.index) + '</small></button>';
      });
    }
    box.innerHTML = html; box.hidden = false; $('regionSearch').setAttribute('aria-expanded', 'true');
  }
  function renderRegionPicker() {
    $('regionHeadIc').innerHTML = icon('compass');
    $('regionSearchIc').innerHTML = icon('search', 'ind', 'sm');
    var total = $('regionTotalBadge'); if (total) total.textContent = EO.REGIONS.length + '곳';
    $('quickRegions').innerHTML = '<span class="qr-label">대표 빠른 선택</span>' + EO.QUICK_IDS.map(function (id) {
      var r = regionById(id);
      return '<button type="button" class="quick-chip' + (r.id === state.regionId ? ' active' : '') + '" data-quick="' + r.id + '">' + esc(r.short) + '</button>';
    }).join('');
    renderSidoChips();
    renderRegionCount();
    renderRegionGridOnly();
    // 자유 지역 직접 입력 상태
    var hasCustom = !!state.customRegion;
    $('btnClearCustom').hidden = !hasCustom;
    $('customRegionNote').hidden = !hasCustom;
    if (hasCustom) $('customRegionNote').innerHTML = '자유 직접 입력 지역 <b>' + esc(state.customRegion) + '</b> 적용 중 — 기준 프로파일은 <b>' + esc(regionById(state.regionId).name) + '</b>이며, 지역명 표시만 직접 입력 값으로 바뀝니다. 변수값은 시뮬레이터에서 자유롭게 수정할 수 있습니다.';
    if (document.activeElement !== $('customRegionInput')) $('customRegionInput').value = state.customRegion || '';
    if (!state.regionQuery) { $('regionSuggest').hidden = true; $('regionSearch').setAttribute('aria-expanded', 'false'); }
    if ($('btnRegionSearchClear')) $('btnRegionSearchClear').hidden = !state.regionQuery;

    // 선택 권역 요약
    var reg = regionById(state.regionId), asset = assetById(state.asset);
    var cur = curData();
    var items = [];
    for (var i = 0; i < 10; i++) items.push({ v: cur.vals[i], w: cur.weights[i], c: cur.weights[i] * cur.vals[i], def: varsFor(state.asset)[i] });
    var topVar = items.slice().sort(function (a, b) { return b.c - a.c; })[0];
    var botVar = items.slice().sort(function (a, b) { return a.c - b.c; })[0];
    $('regionSummary').innerHTML = '<strong>' + esc(regionDisplayName(reg)) + '</strong> <small>(' + esc(reg.sidoName) + ' ' + esc(reg.name) + ' · ' + esc(reg.type) + ' · ' + esc(reg.profileLabel) + ')</small> — ' + esc(reg.summary) +
      '<div class="rs-tags"><span class="badge amber">' + esc(reg.badge) + ' · 실측 공공데이터 아님</span><span class="badge em">' + esc(asset.name) + ' 기준</span>' +
      '<span class="badge ind">최대 상승 기여: ' + esc(topVar.def.name) + ' (' + (topVar.c > 0 ? '+' : '') + Math.round(topVar.c) + ')</span>' +
      '<span class="badge coral">최대 하락 기여: ' + esc(botVar.def.name) + ' (' + Math.round(botVar.c) + ')</span>' +
      '<span class="badge violet">수치 직접 수정: 시뮬레이터 슬라이더 · CSV 업로드로 덮어쓰기 가능</span></div>';
  }

  function scCard(title, cls, prob, b12, b24, icName) {
    return '<div class="sc-head"><span>' + icon(icName) + ' ' + title + '</span></div>' +
      '<div class="sc-prob sc-prob">' + prob + '<small>%</small></div>' +
      '<div class="sc-range"><span>12개월 <b>' + fmtRangeShort(b12) + '</b></span><span>24개월 <b>' + fmtRangeShort(b24) + '</b></span></div>';
  }
  function reasonHtml(x, up) {
    var lv = EO.levelInfo(x.v);
    return '<div class="reason-item">' + icon(x.def.icon) +
      '<div><strong>' + esc(x.def.name) + '</strong><span>' + esc(up ? x.def.up : x.def.down) + ' · 가정값 ' + (x.v > 0 ? '+' : '') + x.v + ' · 중요도 ' + x.w + '</span></div>' +
      '<span class="rv ' + (x.c >= 0 ? 'pos' : 'neg') + '">' + (x.c > 0 ? '+' : '') + Math.round(x.c) + '</span></div>';
  }

  /* ============================================================
     6. 렌더 — 시뮬레이터 · 스트레스
     ============================================================ */
  function renderSim() {
    var cur = curData(), vars = varsFor(state.asset);
    $('simHeadIc').innerHTML = icon('target');
    $('simSumIc').innerHTML = icon('gauge');
    $('stressHeadIc').innerHTML = icon('bolt');
    var html = '';
    for (var i = 0; i < 10; i++) {
      var v = cur.vals[i], w = cur.weights[i], def = vars[i];
      html += '<div class="var-item" data-i="' + i + '">' +
        '<span class="vi-ic">' + icon(def.icon) + '</span>' +
        '<div class="vi-main">' +
        '<div class="vi-head"><span class="vi-name"><small>0' + (i + 1) + '</small>' + esc(def.name) + '</span><span class="vi-dir" data-role="dir"></span></div>' +
        '<div class="vi-sliders">' +
        '<div class="sl-field"><label for="val' + i + '"><span>압력값 (−100 ~ +100)</span><b data-role="vlabel">' + (v > 0 ? '+' : '') + v + '</b></label>' +
        '<input id="val' + i + '" type="range" class="eo-range" data-role="val" min="-100" max="100" step="5" value="' + v + '" aria-label="' + esc(def.name) + ' 압력값"></div>' +
        '<div class="sl-field"><label for="w' + i + '"><span>중요도 (가중치 0 ~ 10)</span><b data-role="wlabel">' + w + '</b></label>' +
        '<input id="w' + i + '" type="range" class="eo-range w-range" data-role="w" min="0" max="10" step="1" value="' + w + '" aria-label="' + esc(def.name) + ' 중요도"></div>' +
        '</div></div></div>';
    }
    $('varSliders').innerHTML = html;
    for (var j = 0; j < 10; j++) updateVarItem(document.querySelector('.var-item[data-i="' + j + '"]'), j);
    renderSimSummary();
    renderStress();
  }
  function updateVarItem(item, i) {
    if (!item) return;
    var cur = curData(), def = varsFor(state.asset)[i];
    var v = cur.vals[i], w = cur.weights[i], lv = EO.levelInfo(v);
    var dir = item.querySelector('[data-role="dir"]');
    dir.className = 'vi-dir ' + lv.tone;
    dir.textContent = lv.label + ' · ' + (v > 0 ? '+' : '') + v;
    var vl = item.querySelector('[data-role="vlabel"]'); if (vl) vl.textContent = (v > 0 ? '+' : '') + v;
    var wl = item.querySelector('[data-role="wlabel"]'); if (wl) wl.textContent = String(w);
  }
  function renderSimSummary() {
    var R = curCompute();
    var reg = regionById(state.regionId), asset = assetById(state.asset), st = stageByKey(R.stage);
    var cls = R.index > 4 ? 'pos' : R.index < -4 ? 'neg' : '';
    var html = '<div class="sim-index"><div class="si-val ' + cls + '">' + fmtIndex(R.index) + '</div>' +
      '<div class="si-meta"><b>' + st.name + ' · ' + esc(asset.name) + '</b><span>' + esc(reg.short) + ' · 가중합계 ' + R.sw + '</span></div></div>';
    html += '<div class="prob-bars">' +
      probRow('up', '상승', R.probs[0]) + probRow('flat', '보합', R.probs[1]) + probRow('down', '하락', R.probs[2]) + '</div>';
    html += '<div class="sim-bands">' +
      '<div class="sim-band up"><span>12M 상승 범위</span><b>' + fmtRangeShort(R.b12.up) + '</b></div>' +
      '<div class="sim-band flat"><span>12M 보합 범위</span><b>' + fmtRangeShort(R.b12.flat) + '</b></div>' +
      '<div class="sim-band down"><span>12M 하락 범위</span><b>' + fmtRangeShort(R.b12.down) + '</b></div>' +
      '<div class="sim-band up"><span>24M 상승 범위</span><b>' + fmtRangeShort(R.b24.up) + '</b></div>' +
      '<div class="sim-band down"><span>24M 하락 범위</span><b>' + fmtRangeShort(R.b24.down) + '</b></div></div>';
    html += '<p class="sim-note">기대 중심선 12개월 <b>' + fmtPct(R.d12) + '</b> · 24개월 <b>' + fmtPct(R.d24) + '</b> · 변동성 σ₁₂ <b>' + R.sig12.toFixed(1) + '%p</b><br>모든 값은 예시·추정 시나리오이며 투자 권유가 아닙니다.</p>';
    $('simSummary').innerHTML = html;
  }
  function probRow(cls, label, p) {
    return '<div class="pb-row ' + cls + '"><span>' + label + '</span><div class="pb-track"><div class="pb-fill" style="width:' + p + '%"></div></div><span class="pb-val">' + p + '%</span></div>';
  }

  function renderStress() {
    var cur = curData();
    var S = state.stress ? stressById(state.stress) : null;
    var btns = '';
    EO.STRESS.forEach(function (s) {
      btns += '<button type="button" class="stress-btn' + (S && S.id === s.id ? ' active' : '') + '" data-stress="' + s.id + '">' + icon(s.icon) + '<span>' + s.label + '</span></button>';
    });
    if (S) btns += '<button type="button" class="stress-btn clear" data-stress="">해제</button>';
    $('stressButtons').innerHTML = btns;
    var st = stressCompute();
    if (!st) {
      $('stressResult').innerHTML = '기본 전망: 지수 <b>' + fmtIndex(curCompute().index) + '</b> · 시나리오 버튼을 눌러 가정 충격을 적용해 보세요.';
      $('stressChart').innerHTML = stressChart(null);
      return;
    }
    var dIdx = st.R.index - st.base.index;
    var dUp = st.R.probs[0] - st.base.probs[0];
    $('stressResult').innerHTML = '<b>' + esc(st.S.label) + '</b> 적용 — 종합 지수 <b>' + fmtIndex(st.base.index) + ' → ' + fmtIndex(st.R.index) + '</b> ' +
      '<span class="' + (dIdx >= 0 ? 'delta-pos' : 'delta-neg') + '">(' + (dIdx > 0 ? '+' : '') + Math.round(dIdx) + ')</span> · ' +
      '상승 확률 ' + st.base.probs[0] + '% → ' + st.R.probs[0] + '% <span class="' + (dUp >= 0 ? 'delta-pos' : 'delta-neg') + '">(' + (dUp > 0 ? '+' : '') + dUp + '%p)</span> · ' +
      '12개월 상승 범위 ' + fmtRangeShort(st.R.b12.up) + '<br><span class="sim-note">' + esc(st.S.note) + '</span>';
    $('stressChart').innerHTML = stressChart(st);
  }

  /* ============================================================
     7. 렌더 — 근거 카드
     ============================================================ */
  function renderEvidence() {
    var cur = curData(), vars = varsFor(state.asset);
    $('evidHeadIc').innerHTML = icon('book');
    var html = '';
    for (var i = 0; i < 10; i++) {
      var v = cur.vals[i], w = cur.weights[i], def = vars[i], lv = EO.levelInfo(v), p = EO.portal(def.source);
      html += '<article class="ev-card" data-ev="' + i + '">' +
        '<div class="ev-head">' + icon(def.icon) + '<div><small>변수 0' + (i + 1) + ' · 중요도 ' + w + '</small><strong>' + esc(def.name) + '</strong></div></div>' +
        '<div class="ev-tags"><span class="vi-dir ' + lv.tone + '">' + lv.label + '</span><span class="ev-assume">현재 가정값 ' + (v > 0 ? '+' : '') + v + ' / ±100</span><span class="badge amber">예시·추정</span></div>' +
        '<p class="ev-desc">' + esc(def.desc) + '</p>' +
        '<div class="ev-why"><div class="w-up">' + icon('up', 'em', 'sm') + '<span><b>왜 오르나:</b> ' + esc(def.up) + '</span></div>' +
        '<div class="w-down">' + icon('down', 'coral', 'sm') + '<span><b>왜 내리나:</b> ' + esc(def.down) + '</span></div></div>' +
        '<div class="ev-foot"><a class="ev-src" href="' + p.url + '" target="_blank" rel="noopener noreferrer">' + icon('link', 'teal', 'sm') + '공식 확인처: ' + esc(p.short) + ' ↗</a>' +
        '<span class="sim-note">기여도 ' + (w * v > 0 ? '+' : '') + Math.round(w * v) + '</span></div></article>';
    }
    $('evidenceBoard').innerHTML = html;
  }

  /* ============================================================
     8. 렌더 — 사이클 · 자산 프레임 · 3곳 비교
     ============================================================ */
  function renderCycle() {
    $('cycleHeadIc').innerHTML = icon('wave');
    $('frameHeadIc').innerHTML = icon('columns');
    $('cmpHeadIc').innerHTML = icon('columns');
    $('cycleChart').innerHTML = cycleSvg(state.cycleYear);
    $('cycleYearLabel').textContent = state.cycleYear + '년';
    var slider = $('cycleSlider'); if (Number(slider.value) !== state.cycleYear) slider.value = state.cycleYear;
    var stKey = EO.CYCLE.yearStage[state.cycleYear] || 'recover';
    var st = stageByKey(stKey);
    $('cycleStageInfo').innerHTML = '<strong>' + state.cycleYear + '년 · ' + st.name + '</strong> — ' + esc(EO.CYCLE.notes[state.cycleYear] || '') +
      '<div class="ci-note">' + esc(st.desc) + '</div>';
    var html = '<h4>국면별 체크리스트 — <span class="badge ' + st.tone + '">' + st.name + ' (현재 선택 연도)</span></h4><div class="check-grid">';
    st.checks.forEach(function (c) { html += '<div class="check-item now">' + icon('check', 'em', 'sm') + '<span>' + esc(c) + '</span></div>'; });
    html += '</div><h4>다른 국면의 체크리스트</h4><div class="check-grid">';
    EO.STAGES.forEach(function (s) {
      if (s.key === st.key) return;
      html += '<div class="check-item"><div><span class="badge ' + s.tone + '">' + s.name + '</span><div style="margin-top:4px">' + esc(s.checks[0]) + ' · ' + esc(s.checks[1]) + '</div></div></div>';
    });
    html += '</div>';
    $('cycleChecklist').innerHTML = html;

    // 자산 프레임 3카드
    var frames = '';
    EO.ASSETS.forEach(function (a) {
      var vs = varsFor(a.id), r = compute(regionById(state.regionId).vals[a.id], a.weights, a.id);
      frames += '<div class="af-card' + (a.id === state.asset ? ' active' : '') + '">' +
        '<div class="af-head">' + icon(a.icon) + '<div><strong>' + a.name + '</strong><small>' + esc(a.unit) + ' 기준</small></div></div>' +
        '<p class="af-tag">' + esc(a.tagline) + '</p>' +
        '<ul class="af-list">' + vs.map(function (d, i) {
          return '<li>' + icon(d.icon, null, 'sm') + '<b>' + esc(d.name.split(' ')[0]) + '</b><span>' + (state.regionId ? '' : '') + '중요도 ' + a.weights[i] + '</span></li>';
        }).join('') + '</ul>' +
        '<div class="af-head" style="margin-top:2px"><span class="badge ' + stageByKey(r.stage).tone + '">예시 ' + fmtIndex(r.index) + ' · ' + stageByKey(r.stage).name + '</span></div>' +
        '<button type="button" class="btn small af-btn" data-frame-asset="' + a.id + '">' + (a.id === state.asset ? '현재 적용 중' : '이 프레임으로 전환') + '</button></div>';
    });
    $('assetFrames').innerHTML = frames;
    renderCompare();
  }

  function renderCompare() {
    var as = $('cmpAsset'), r1 = $('cmpR1'), r2 = $('cmpR2'), r3 = $('cmpR3');
    if (!as.options.length) {
      EO.ASSETS.forEach(function (a) { as.add(new Option(a.name, a.id)); });
      [r1, r2, r3].forEach(function (sel) {
        EO.SIDO.forEach(function (s) {
          var og = document.createElement('optgroup'); og.label = s.name;
          EO.REGIONS.forEach(function (r) { if (r.sido === s.id) og.appendChild(new Option(r.name, r.id)); });
          sel.appendChild(og);
        });
      });
    }
    as.value = state.compare.asset; r1.value = state.compare.r[0]; r2.value = state.compare.r[1]; r3.value = state.compare.r[2];
    var asset = assetById(state.compare.asset);
    var rows = state.compare.r.map(function (id) {
      var reg = regionById(id);
      return { reg: reg, R: compute(reg.vals[asset.id], asset.weights, asset.id) };
    });
    $('cmpChart').innerHTML = compareChart(rows);
    var vars = varsFor(asset.id);
    function topVars(reg, R, dir) {
      var arr = [];
      for (var i = 0; i < 10; i++) arr.push({ i: i, v: reg.vals[asset.id][i], c: asset.weights[i] * reg.vals[asset.id][i] });
      arr.sort(function (a, b) { return dir === 'up' ? b.c - a.c : a.c - b.c; });
      return arr.slice(0, 2).map(function (x) {
        return '<b>' + esc(vars[x.i].name.split(' ')[0]) + '</b> ' + (x.v > 0 ? '+' : '') + x.v;
      }).join('<br>');
    }
    function cell(fn) { return rows.map(function (r) { return '<td>' + fn(r) + '</td>'; }).join(''); }
    var html = '<table class="eo-table cmp-table"><thead><tr><th>비교 항목</th>' +
      rows.map(function (r) { return '<th>' + esc(r.reg.name) + ' <span class="badge amber">예시</span></th>'; }).join('') + '</tr></thead><tbody>' +
      '<tr><td><b>자산 유형</b></td>' + cell(function () { return esc(asset.name) + ' · ' + esc(asset.unit); }) + '</tr>' +
      '<tr><td><b>현재 국면</b></td>' + cell(function (r) { var s = stageByKey(r.R.stage); return '<span class="badge ' + s.tone + '">' + s.name + '</span>'; }) + '</tr>' +
      '<tr><td><b>종합 전망 지수</b></td>' + cell(function (r) { return '<b>' + fmtIndex(r.R.index) + '</b> / ±100'; }) + '</tr>' +
      '<tr><td><b>상승 확률</b></td>' + cell(function (r) { return r.R.probs[0] + '%'; }) + '</tr>' +
      '<tr><td><b>상승 기대 범위 (12개월)</b></td>' + cell(function (r) { return fmtRange(r.R.b12.up); }) + '</tr>' +
      '<tr><td><b>보합 확률 · 범위</b></td>' + cell(function (r) { return r.R.probs[1] + '% · ' + fmtRangeShort(r.R.b12.flat); }) + '</tr>' +
      '<tr><td><b>하락 확률</b></td>' + cell(function (r) { return r.R.probs[2] + '%'; }) + '</tr>' +
      '<tr><td><b>하락 기대 범위 (12개월)</b></td>' + cell(function (r) { return fmtRange(r.R.b12.down); }) + '</tr>' +
      '<tr><td><b>상승 기대 범위 (24개월)</b></td>' + cell(function (r) { return fmtRange(r.R.b24.up); }) + '</tr>' +
      '<tr><td><b>하락 기대 범위 (24개월)</b></td>' + cell(function (r) { return fmtRange(r.R.b24.down); }) + '</tr>' +
      '<tr><td><b>강점 변수 (상위 2)</b></td>' + cell(function (r) { return topVars(r.reg, r.R, 'up'); }) + '</tr>' +
      '<tr><td><b>주의 변수 (하위 2)</b></td>' + cell(function (r) { return topVars(r.reg, r.R, 'down'); }) + '</tr>' +
      '</tbody></table>';
    $('cmpTable').innerHTML = html;
  }

  /* ============================================================
     9. 렌더 — 데이터 도구 (포털 · 비교표 · 리포트 · CSV)
     ============================================================ */
  function renderDataStatic() {
    $('csvHeadIc').innerHTML = icon('upload');
    $('portalHeadIc').innerHTML = icon('globe');
    $('cmpTableHeadIc').innerHTML = icon('columns');
    $('reportHeadIc').innerHTML = icon('print');
    $('csvUploadIc').innerHTML = icon('upload', 'ind', 'sm');
    $('printIc').innerHTML = icon('print', 'ind', 'sm');

    var pg = '';
    EO.PORTALS.forEach(function (p) {
      pg += '<a class="portal-card" href="' + p.url + '" target="_blank" rel="noopener noreferrer">' + icon(p.icon) +
        '<span><strong>' + esc(p.name) + '</strong><small>' + esc(p.desc) + '</small><span class="pc-url">' + esc(p.url) + ' ↗</span></span></a>';
    });
    $('portalGrid').innerHTML = pg;

    var fl = '';
    EO.PORTALS.forEach(function (p) { fl += '<a href="' + p.url + '" target="_blank" rel="noopener noreferrer">' + esc(p.short) + ' ↗</a>'; });
    $('footerLinks').innerHTML = fl;

    var cols = ['구분', '비용', '실시간 조정', '시나리오 제시', '근거 공개', '개인정보 처리'];
    var ct = '<table class="eo-table"><thead><tr>' + cols.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody>';
    EO.COMPARE.forEach(function (r) {
      ct += '<tr class="' + (r.mine ? 'mine' : '') + '"><td><b>' + esc(r.cat) + '</b></td><td>' + esc(r.cost) + '</td><td>' + esc(r.live) + '</td><td>' + esc(r.scenario) + '</td><td>' + esc(r.evidence) + '</td><td>' + esc(r.privacy) + '</td></tr>';
    });
    ct += '</tbody></table>';
    $('compareTable').innerHTML = ct;
  }

  function relTime() {
    var d = new Date();
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function dateStamp() {
    var d = new Date();
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate());
  }

  /* 공통 리포트 본문 HTML 생성 (인쇄 리포트 · 미리보기 · HTML 백업 공용) */
  function buildReportBody(opts) {
    opts = opts || {};
    var reg = regionById(state.regionId), asset = assetById(state.asset);
    var cur = curData(), R = compute(cur.vals, cur.weights, state.asset);
    var vars = varsFor(state.asset), st = stageByKey(R.stage);
    var items = [];
    for (var i = 0; i < 10; i++) items.push({ i: i, v: cur.vals[i], w: cur.weights[i], c: cur.weights[i] * cur.vals[i], def: vars[i] });
    var ups = items.filter(function (x) { return x.c > 0; }).sort(function (a, b) { return b.c - a.c; }).slice(0, 3);
    var downs = items.filter(function (x) { return x.c < 0; }).sort(function (a, b) { return a.c - b.c; }).slice(0, 3);
    var stx = stressCompute();
    var h = '<div class="rpt">';
    h += '<h1><span>' + brandLogoSvg() + '</span>부동산 가격 레이더 — 고객 브리핑 리포트</h1>';
    h += '<p class="rpt-sub">작성일 ' + esc(relTime()) + ' · ' + esc(regionDisplayName(reg)) + ' (' + esc(reg.sidoName) + ' ' + esc(reg.name) + ' · 구조화 참고 프로파일) · ' + esc(asset.name) + ' (' + esc(asset.unit) + ') · 구 부동산 시세 예보 · 올인원 부동산 빅데이터 분석 v' + EO.VERSION + '</p>';
    h += '<div class="rpt-badges"><span class="rpt-badge">예시·추정 데이터 기반 참고용</span><span class="rpt-badge">3시나리오 범위·확률</span><span class="rpt-badge">외부 전송 0건 · 브라우저 로컬 처리</span><span class="rpt-badge">투자 자문 아님</span></div>';
    h += '<div class="rpt-kpis">' +
      '<div class="rpt-kpi"><small>현재 국면</small><strong>' + st.name + '</strong></div>' +
      '<div class="rpt-kpi"><small>종합 전망 지수</small><strong>' + fmtIndex(R.index) + ' / ±100</strong></div>' +
      '<div class="rpt-kpi"><small>3시나리오 확률</small><strong>상승 ' + R.probs[0] + '% · 보합 ' + R.probs[1] + '% · 하락 ' + R.probs[2] + '%</strong></div>' +
      '<div class="rpt-kpi"><small>기대 중심선 (12M / 24M)</small><strong>' + fmtPct(R.d12) + ' / ' + fmtPct(R.d24) + '</strong></div></div>';
    h += '<h2>1. 3시나리오 전망 (상승 / 보합 / 하락)</h2>';
    h += '<table><thead><tr><th>시나리오</th><th>확률</th><th>12개월 기대 범위</th><th>24개월 기대 범위</th></tr></thead><tbody>' +
      '<tr><td><b>상승</b></td><td>' + R.probs[0] + '%</td><td>' + fmtRange(R.b12.up) + '</td><td>' + fmtRange(R.b24.up) + '</td></tr>' +
      '<tr><td><b>보합</b></td><td>' + R.probs[1] + '%</td><td>' + fmtRange(R.b12.flat) + '</td><td>' + fmtRange(R.b24.flat) + '</td></tr>' +
      '<tr><td><b>하락</b></td><td>' + R.probs[2] + '%</td><td>' + fmtRange(R.b12.down) + '</td><td>' + fmtRange(R.b24.down) + '</td></tr></tbody></table>';
    h += '<p class="rpt-sub">※ 범위는 예시·추정 시나리오 모델의 기대 변동률 밴드이며, 실제 시세를 보장하지 않습니다.</p>';
    h += '<h2>2. 핵심 상승 근거 / 하락 근거</h2><table><thead><tr><th>구분</th><th>변수</th><th>가정값</th><th>근거 요약</th></tr></thead><tbody>';
    ups.forEach(function (x) { h += '<tr><td>상승 근거</td><td>' + esc(x.def.name) + '</td><td>+' + x.v + ' (중요도 ' + x.w + ')</td><td>' + esc(x.def.up) + ' — ' + esc(x.def.desc) + '</td></tr>'; });
    downs.forEach(function (x) { h += '<tr><td>하락 근거</td><td>' + esc(x.def.name) + '</td><td>' + x.v + ' (중요도 ' + x.w + ')</td><td>' + esc(x.def.down) + ' — ' + esc(x.def.desc) + '</td></tr>'; });
    if (!ups.length && !downs.length) h += '<tr><td colspan="4">현재 설정에서 뚜렷한 근거 변수가 없습니다.</td></tr>';
    h += '</tbody></table>';
    h += '<h2>3. 10대 변수 가정값과 공식 확인처</h2><table><thead><tr><th>#</th><th>변수</th><th>가정값</th><th>중요도</th><th>방향</th><th>공식 확인처</th></tr></thead><tbody>';
    for (var k = 0; k < 10; k++) {
      var x = items[k], lv = EO.levelInfo(x.v), p = EO.portal(x.def.source);
      h += '<tr><td>' + (k + 1) + '</td><td>' + esc(x.def.name) + '</td><td>' + (x.v > 0 ? '+' : '') + x.v + '</td><td>' + x.w + '</td><td>' + lv.label + '</td><td>' + esc(p.short) + ' (' + esc(p.url) + ')</td></tr>';
    }
    h += '</tbody></table>';
    if (stx) {
      h += '<h2>4. 스트레스 테스트 요약 — ' + esc(stx.S.label) + '</h2><table><thead><tr><th>구분</th><th>종합 지수</th><th>상승 확률</th><th>보합 확률</th><th>하락 확률</th><th>12M 상승 범위</th></tr></thead><tbody>' +
        '<tr><td>기본 전망</td><td>' + fmtIndex(stx.base.index) + '</td><td>' + stx.base.probs[0] + '%</td><td>' + stx.base.probs[1] + '%</td><td>' + stx.base.probs[2] + '%</td><td>' + fmtRange(stx.base.b12.up) + '</td></tr>' +
        '<tr><td>스트레스 적용</td><td>' + fmtIndex(stx.R.index) + '</td><td>' + stx.R.probs[0] + '%</td><td>' + stx.R.probs[1] + '%</td><td>' + stx.R.probs[2] + '%</td><td>' + fmtRange(stx.R.b12.up) + '</td></tr>' +
        '</tbody></table><p class="rpt-sub">※ ' + esc(stx.S.note) + '</p>';
    }
    // 장기 시세 시뮬레이션 (모듈 11)
    var L = ltCompute();
    var ltRegionLabel = (state.lt.customName && state.lt.customName.trim()) ? state.lt.customName.trim() + ' (직접 입력)' : regionDisplayName(reg);
    var secLt = stx ? 5 : 4;
    h += '<h2>' + secLt + '. 장기 시세 시뮬레이션 — 1·3·5·10년 (경매 낙찰·매입가 기준)</h2>';
    h += '<div class="rpt-kpis"><div class="rpt-kpi"><small>대상</small><strong>' + esc(ltRegionLabel) + ' · ' + esc(asset.name) + '</strong></div>' +
      '<div class="rpt-kpi"><small>현재 시세 / 낙찰가(매입가)</small><strong>' + fmtEok(L.market) + ' / ' + fmtEok(L.bid) + ' (할인율 ' + fmtSignPct(L.discount) + ')</strong></div>' +
      '<div class="rpt-kpi"><small>부대비용 · 원가 합계</small><strong>' + fmtEok(L.costs) + ' · ' + fmtEok(L.allIn) + ' (원가 할인율 ' + fmtSignPct(L.allInDiscount) + ')</strong></div>' +
      '<div class="rpt-kpi"><small>가정 (인구 · 정책 · 연 기대 변동률)</small><strong>연 ' + (L.pop > 0 ? '+' : '') + L.pop.toFixed(1) + '% · ' + esc(L.pol.label) + ' · ' + fmtSignPct(L.drift) + '</strong></div></div>';
    h += '<table><thead><tr><th>시점</th><th>상승 시나리오 (확률 · 범위)</th><th>보합 시나리오 (확률 · 범위)</th><th>하락 시나리오 (확률 · 범위)</th><th>기대 중심 시세</th><th>수익률 · 단순(중심)</th><th>수익률 · 부대비용 반영(중심)</th></tr></thead><tbody>';
    L.hs.forEach(function (x) {
      h += '<tr><td><b>' + x.t + '년</b></td><td>' + x.probs[0] + '% · ' + fmtEokRange(x.up) + '</td><td>' + x.probs[1] + '% · ' + fmtEokRange(x.flat) + '</td><td>' + x.probs[2] + '% · ' + fmtEokRange(x.down) + '</td><td>' + fmtEok(x.centerPrice) + '</td><td>' + fmtSignPct(x.centerRetSimple) + '</td><td>' + fmtSignPct(x.centerRetAllIn) + '</td></tr>';
    });
    h += '</tbody></table>';
    h += '<p class="rpt-sub">근거: 인구 유출입 연 ' + (L.pop > 0 ? '+' : '') + L.pop.toFixed(1) + '%(' + (L.popDelta >= 0 ? '+' : '') + L.popDelta.toFixed(2) + '%p) · 정책 ' + esc(L.pol.label) + '(' + (L.polDelta >= 0 ? '+' : '') + L.polDelta.toFixed(2) + '%p) · 금리 압력값 ' + (cur.vals[0] > 0 ? '+' : '') + cur.vals[0] + ' · 공급 압력값 ' + (cur.vals[2] > 0 ? '+' : '') + cur.vals[2] + ' · 단순 기준=(예상−낙찰가)÷낙찰가, 부대비용 반영=(예상−낙찰가−부대비용)÷(낙찰가+부대비용).</p>';
    h += '<p class="rpt-sub">※ 3·5·10년 초장기 시나리오는 거시경제·인구·정책 가정에 크게 좌우되는 교육·참고용 시뮬레이션이며 실제 미래 가격이나 수익을 보장하지 않습니다.</p>';
    var v2r = (window.EOV2 && window.EOV2.reportHtml) ? window.EOV2.reportHtml(secLt + 1) : '';
    if (v2r) h += v2r;
    h += '<h2>' + (secLt + 1 + (v2r ? 1 : 0)) + '. 공식 공공 포털 출처</h2><ul>';
    EO.PORTALS.forEach(function (p) { h += '<li><b>' + esc(p.name) + '</b> — ' + esc(p.url) + ' (' + esc(p.desc) + ')</li>'; });
    h += '</ul>';
    h += '<div class="rpt-box"><b>가정 및 면책 고지</b><br>· 어떤 AI·통계 모델도 부동산 가격의 “무조건 상승/하락”을 100% 보장할 수 없습니다. 본 리포트의 모든 수치는 화면 체험용 예시·추정 데이터로 실제 시세와 다를 수 있습니다.<br>· 3·5·10년 초장기 시나리오는 금리·인구·정책·공급 가정에 크게 좌우되는 교육·참고용 시뮬레이션이며 실제 미래 가격이나 수익을 보장하지 않습니다.<br>· 본 자료는 참고·교육 목적이며 특정 부동산의 매매·임대 권유 또는 투자 자문이 아닙니다. 계약·투자·입찰 판단 전 공식 공공 포털의 실거래·통계 원문과 법원 경매 공고를 직접 확인하세요.<br>· 정적 웹앱 특성상 실시간 정부 OpenAPI를 자동 호출하지 않으며, 모든 입력·파일 처리는 이용자 브라우저 안에서만 이뤄지고 외부로 전송되지 않습니다.</div>';
    h += '<p class="rpt-foot">부동산 가격 레이더 v' + EO.VERSION + ' (구 부동산 시세 예보) · 올인원 부동산 빅데이터 분석 · 오프라인 PWA · SW 캐시 estate-outlook-v2.0 · ' + esc(APP_URL) + '</p>';
    h += '</div>';
    return h;
  }
  function renderReport() {
    var html = buildReportBody();
    $('reportPreview').innerHTML = html;
    $('printReport').innerHTML = html;
  }
  function renderData() {
    renderDataStatic();
    renderReport();
    if (csvState) renderCsv(csvState);
  }

  /* ============================================================
     9-B. 경매 낙찰·매입가 기준 1·3·5·10년 장기 시세 시뮬레이터 (모듈 11)
     ============================================================ */
  function fmtEok(v) {
    v = Number(v) || 0;
    if (Math.abs(v) >= 10000) return (v / 10000).toFixed(2) + '억 원';
    return Math.round(v).toLocaleString('ko-KR') + '만 원';
  }
  function fmtEokShort(v) {
    v = Number(v) || 0;
    if (Math.abs(v) >= 10000) { var e = v / 10000; return (Math.abs(e) >= 100 ? e.toFixed(0) : e.toFixed(1)) + '억'; }
    return Math.round(v).toLocaleString('ko-KR') + '만';
  }
  function fmtEokRange(r) { return fmtEokShort(r.lo) + ' ~ ' + fmtEokShort(r.hi); }
  function fmtSignPct(v) { return (v > 0 ? '+' : '') + v.toFixed(1) + '%'; }

  function ltCompute() {
    var lt = state.lt;
    var cur = curData();
    var R = compute(cur.vals, cur.weights, state.asset);
    var asset = assetById(state.asset);
    var baseDrift = R.index * 0.06;               // 장기 연 기대 변동률(%): 현재 지수 × 완화 계수
    var pol = ltPolicy(lt.policy) || EO.LT_POLICIES[1];
    var polDelta = pol.delta + ((Number(lt.policyFine) || 0) / 50) * 0.8;
    var pop = Math.max(-2, Math.min(2, Number(lt.pop) || 0));
    var popDelta = pop * 0.45;
    var drift = baseDrift + popDelta + polDelta;
    var sig1 = R.sig12;
    var market = Math.max(100, Number(lt.market) || 0);
    var bid = Math.max(100, Number(lt.bid) || 0);
    var costs = Math.max(0, Number(lt.costs) || 0);
    var loan = Math.max(0, Number(lt.loan) || 0);
    var rate = Math.max(0, Number(lt.rate) || 0);
    var discount = market > 0 ? (market - bid) / market * 100 : 0;
    var allIn = bid + costs;
    var allInDiscount = market > 0 ? (market - allIn) / market * 100 : 0;
    var z = Math.max(-100, Math.min(100, R.index + (drift - baseDrift) * 100 / 0.085));

    function horizon(t) {
      var c = (Math.pow(1 + drift / 100, t) - 1) * 100;    // 누적 기대 변동률(%)
      var sig = sig1 * Math.sqrt(t) * (1 + 0.03 * (t - 1));
      var f = 1.2 + 0.55 * t;                                // 보합 범위 ±(1.75%→6.7%) 확대
      var upLo = Math.max(0.5, c + 0.5 * sig), upHi = Math.max(upLo + 0.6, c + 1.6 * sig);
      var dnHi = Math.min(-0.5, c - 0.5 * sig), dnLo = Math.min(dnHi - 0.6, c - 1.6 * sig);
      function price(pct) { return Math.max(0, market * (1 + pct / 100)); }
      var T = 38 * Math.pow(t, 0.55);
      var lg = [z / T, 0.25 - Math.abs(z) / 140, -z / T];
      var ex = [Math.exp(lg[0]), Math.exp(lg[1]), Math.exp(lg[2])], sm = ex[0] + ex[1] + ex[2];
      var probs = roundTo100([ex[0] / sm * 100, ex[1] / sm * 100, ex[2] / sm * 100]);
      function ret(P, withCosts) { return withCosts ? (P - bid - costs) / (bid + costs) * 100 : (P - bid) / bid * 100; }
      var centerPrice = price(c);
      var pUpLo = price(upLo), pUpHi = price(upHi), pDnLo = price(dnLo), pDnHi = price(dnHi);
      return {
        t: t, cum: c, sig: sig, probs: probs, centerPrice: centerPrice,
        centerRetSimple: ret(centerPrice, false), centerRetAllIn: ret(centerPrice, true),
        up: { lo: pUpLo, hi: pUpHi }, flat: { lo: price(-f), hi: price(f) }, down: { lo: pDnLo, hi: pDnHi },
        retUpLoAllIn: ret(pUpLo, true), retUpHiAllIn: ret(pUpHi, true), retUpHiSimple: ret(pUpHi, false),
        retDnLoAllIn: ret(pDnLo, true), retDnHiAllIn: ret(pDnHi, true), retDnLoSimple: ret(pDnLo, false)
      };
    }
    var hs = [1, 3, 5, 10].map(horizon);
    return {
      R: R, asset: asset, drift: drift, baseDrift: baseDrift, popDelta: popDelta, polDelta: polDelta, pol: pol, pop: pop,
      market: market, bid: bid, costs: costs, loan: loan, rate: rate, discount: discount, allIn: allIn,
      allInDiscount: allInDiscount, hs: hs, sig1: sig1, z: z
    };
  }

  function ltFanSvg(L) {
    var W = 720, H = 350, Lm = 68, Rt = 22, T = 32, B = 48;
    var market = L.market, drift = L.drift, sig1 = L.sig1;
    function centerPct(t) { return (Math.pow(1 + drift / 100, t) - 1) * 100; }
    function sigAt(t) { return sig1 * Math.sqrt(t) * (1 + 0.03 * (t - 1)); }
    var maxP = Math.max(market, L.bid, L.allIn), minP = Math.min(market, L.bid);
    for (var t = 0; t <= 10.001; t += 0.1) {
      var c = centerPct(t), s = sigAt(t);
      maxP = Math.max(maxP, market * (1 + (c + 1.28 * s) / 100));
      minP = Math.min(minP, market * (1 + (c - 1.28 * s) / 100));
    }
    var pad = (maxP - minP) * 0.08; maxP += pad; minP = Math.max(0, minP - pad);
    function xs(t) { return Lm + (W - Lm - Rt) * (t / 10); }
    function ys(p) { return T + (H - T - B) * (maxP - p) / (maxP - minP); }
    var p10 = [], p90 = [], p25 = [], p75 = [], pc = [];
    for (var k = 0; k <= 100; k++) {
      var tt = k / 10, cc = centerPct(tt), ss = sigAt(tt);
      p10.push([xs(tt), ys(market * (1 + (cc - 1.28 * ss) / 100))]);
      p90.push([xs(tt), ys(market * (1 + (cc + 1.28 * ss) / 100))]);
      p25.push([xs(tt), ys(market * (1 + (cc - 0.674 * ss) / 100))]);
      p75.push([xs(tt), ys(market * (1 + (cc + 0.674 * ss) / 100))]);
      pc.push([xs(tt), ys(market * (1 + cc / 100))]);
    }
    function poly(a, b) { return a.concat(b.slice().reverse()).map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '); }
    function line(a) { return a.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' '); }
    var defs = '<defs><linearGradient id="ltBand" x1="0" y1="1" x2="0" y2="0">' +
      '<stop offset="0" stop-color="#fb7185"/><stop offset=".5" stop-color="#fbbf24"/><stop offset="1" stop-color="#10b981"/></linearGradient></defs>';
    var grid = '';
    for (var g = 0; g <= 4; g++) {
      var gv = maxP - (maxP - minP) * g / 4, gy = ys(gv);
      grid += '<line x1="' + Lm + '" y1="' + gy.toFixed(1) + '" x2="' + (W - Rt) + '" y2="' + gy.toFixed(1) + '" stroke="rgba(99,102,241,.14)" stroke-width="1"/>';
      grid += '<text x="' + (Lm - 7) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" font-size="11" font-weight="700" fill="#5a6b8c" font-family="system-ui,sans-serif">' + fmtEokShort(gv) + '</text>';
    }
    var marks = [[1, '1년'], [3, '3년'], [5, '5년'], [10, '10년']];
    grid += '<text x="' + xs(0).toFixed(1) + '" y="' + (H - 16) + '" text-anchor="middle" font-size="11.5" font-weight="800" fill="#5a6b8c" font-family="system-ui,sans-serif">현재</text>';
    marks.forEach(function (m) {
      grid += '<line x1="' + xs(m[0]).toFixed(1) + '" y1="' + T + '" x2="' + xs(m[0]).toFixed(1) + '" y2="' + (H - B) + '" stroke="#8b5cf6" stroke-opacity=".32" stroke-width="1.5" stroke-dasharray="4 4"/>';
      grid += '<text x="' + xs(m[0]).toFixed(1) + '" y="' + (H - 16) + '" text-anchor="middle" font-size="11.5" font-weight="800" fill="#5a6b8c" font-family="system-ui,sans-serif">' + m[1] + '</text>';
    });
    // 낙찰가 · 손익분기(낙찰가+부대비용) 기준선 (두 선이 가까우면 라벨을 위·아래로 엇갈리게 배치)
    var yyBid = ys(L.bid), yyAllIn = ys(L.allIn);
    var closeLines = Math.abs(yyAllIn - yyBid) < 18;
    function hline(val, yy, color, label, labelBelow) {
      return '<line x1="' + Lm + '" y1="' + yy.toFixed(1) + '" x2="' + (W - Rt) + '" y2="' + yy.toFixed(1) + '" stroke="' + color + '" stroke-width="2" stroke-dasharray="7 5" opacity=".85"/>' +
        '<text x="' + (Lm + 6) + '" y="' + (labelBelow ? yy + 15 : yy - 6).toFixed(1) + '" font-size="11" font-weight="900" fill="' + color + '" font-family="system-ui,sans-serif">' + label + '</text>';
    }
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="1·3·5·10년 장기 시세 시나리오 팬차트">' + defs + grid +
      '<polygon points="' + poly(p90, p10) + '" fill="url(#ltBand)" opacity=".26"/>' +
      '<polygon points="' + poly(p75, p25) + '" fill="url(#ltBand)" opacity=".34"/>' +
      '<path d="' + line(pc) + '" fill="none" stroke="#4338ca" stroke-width="3.2" stroke-linecap="round"/>' +
      hline(L.bid, yyBid, '#be123c', '낙찰가 ' + fmtEokShort(L.bid), closeLines && yyBid > yyAllIn) +
      hline(L.allIn, yyAllIn, '#b45309', '손익분기(낙찰가+부대비용) ' + fmtEokShort(L.allIn), closeLines && yyAllIn > yyBid);
    L.hs.forEach(function (h, i) {
      var cx = xs(h.t), cy = ys(h.centerPrice);
      svg += '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + (i === 3 ? 6 : 4.5) + '" fill="#fff" stroke="#4338ca" stroke-width="3"/>';
      if (i === 0 || i === 2 || i === 3) {
        svg += '<text x="' + (cx + (i === 3 ? -6 : 8)).toFixed(1) + '" y="' + (cy - 10).toFixed(1) + '" text-anchor="' + (i === 3 ? 'end' : 'start') + '" font-size="11.5" font-weight="900" fill="#3730a3" font-family="system-ui,sans-serif">' + h.t + '년 ' + fmtEokShort(h.centerPrice) + '</text>';
      }
    });
    svg += '<text x="' + (Lm + 6) + '" y="' + (T - 8) + '" font-size="11" font-weight="800" fill="#7c3aed" font-family="system-ui,sans-serif">교육·참고용 장기 시뮬레이션 · 실제 미래 가격 보장 아님 · 바깥 밴드 ±1.28σ</text>';
    svg += '</svg>';
    return svg;
  }

  function syncLTInputs() {
    var lt = state.lt;
    var selR = $('ltRegion');
    if (selR && !selR.options.length) {
      EO.SIDO.forEach(function (s) {
        var og = document.createElement('optgroup'); og.label = s.name;
        EO.REGIONS.forEach(function (r) { if (r.sido === s.id) og.appendChild(new Option(r.name, r.id)); });
        selR.appendChild(og);
      });
    }
    if (selR) selR.value = state.regionId;
    var selP = $('ltPolicy');
    if (selP && !selP.options.length) EO.LT_POLICIES.forEach(function (p) { selP.add(new Option(p.label, p.id)); });
    if (selP) selP.value = lt.policy;
    if (document.activeElement !== $('ltCustomName')) $('ltCustomName').value = lt.customName || '';
    if (document.activeElement !== $('ltMarket')) $('ltMarket').value = lt.market;
    if (document.activeElement !== $('ltBid')) $('ltBid').value = lt.bid;
    if (document.activeElement !== $('ltCosts')) $('ltCosts').value = lt.costs;
    if (document.activeElement !== $('ltLoan')) $('ltLoan').value = lt.loan;
    if (document.activeElement !== $('ltRate')) $('ltRate').value = lt.rate;
    $('ltPop').value = lt.pop;
    $('ltPolicyFine').value = lt.policyFine;
  }

  function renderLongterm() {
    $('ltHeadIc').innerHTML = icon('calendar');
    $('ltChartIc').innerHTML = icon('chart');
    $('ltTableIc').innerHTML = icon('columns');
    $('ltReasonIc').innerHTML = icon('bulb');
    syncLTInputs();
    renderLongtermOutputs();
  }

  function renderLongtermOutputs() {
    var lt = state.lt, reg = regionById(state.regionId), asset = assetById(state.asset);
    var L = ltCompute();
    var regionLabel = (lt.customName && lt.customName.trim()) ? lt.customName.trim() + ' (직접 입력)' : regionDisplayName(reg);
    $('ltMarketEok').textContent = '= ' + fmtEok(L.market);
    $('ltBidEok').textContent = '= ' + fmtEok(L.bid);
    $('ltCostsNote').textContent = '낙찰가의 ' + (L.bid > 0 ? (L.costs / L.bid * 100).toFixed(1) : '0') + '% · 원가 합계 ' + fmtEok(L.allIn);
    $('ltLoanNote').textContent = L.loan > 0 ? ('연 이자 약 ' + Math.round(L.loan * L.rate / 100).toLocaleString('ko-KR') + '만원 · 월 약 ' + Math.round(L.loan * L.rate / 100 / 12).toLocaleString('ko-KR') + '만원 (단순 참고)') : '대출 0 · 무차입 가정 (단순 참고)'; 
    $('ltPopLabel').textContent = (L.pop > 0 ? '+' : '') + L.pop.toFixed(1) + '%' + (L.pop > 0 ? ' 유입' : L.pop < 0 ? ' 유출' : ' 중립');
    $('ltPolicyFineLabel').textContent = (lt.policyFine > 0 ? '+' : '') + lt.policyFine;
    $('ltUnitHint').textContent = '기준: ' + regionLabel + ' · ' + asset.name + ' · 인구 가정 연 ' + (L.popDelta > 0 ? '+' : '') + L.popDelta.toFixed(2) + '%p · 정책 가정 연 ' + (L.polDelta > 0 ? '+' : '') + L.polDelta.toFixed(2) + '%p → 연 기대 변동률 ' + fmtSignPct(L.drift);

    // KPI 카드
    var kpi = '';
    kpi += ltKpi('시세 대비 할인율 (안전 마진)', fmtSignPct(L.discount), (L.discount >= 0 ? '안전 마진 ' + fmtEok(L.market - L.bid) : '시세보다 ' + fmtEok(L.bid - L.market) + ' 높음'), L.discount >= 0 ? 'pos' : 'neg');
    kpi += ltKpi('부대비용 반영 원가', fmtEokShort(L.allIn), '원가 할인율 ' + fmtSignPct(L.allInDiscount) + ' · 손익분기 시세 ' + fmtEokShort(L.allIn), L.allInDiscount >= 0 ? 'pos' : 'neg');
    kpi += ltKpi('10년 기대 중심 시세', fmtEok(L.hs[3].centerPrice), '낙찰가 대비 단순 ' + fmtSignPct(L.hs[3].centerRetSimple) + ' · 부대비용 반영 ' + fmtSignPct(L.hs[3].centerRetAllIn), L.hs[3].centerRetAllIn >= 0 ? 'pos' : 'neg');
    kpi += ltKpi('연 기대 변동률 (가정)', fmtSignPct(L.drift), '기본(10대 변수 지수) ' + fmtSignPct(L.baseDrift) + ' + 인구 ' + (L.popDelta >= 0 ? '+' : '') + L.popDelta.toFixed(2) + ' + 정책 ' + (L.polDelta >= 0 ? '+' : '') + L.polDelta.toFixed(2), L.drift >= 0 ? 'pos' : 'neg');
    kpi += ltKpi('보유 가정 (선택)', L.loan > 0 ? ('대출 ' + fmtEokShort(L.loan) + ' · 연 ' + L.rate + '%') : '무차입 가정', L.loan > 0 ? ('연 이자 약 ' + Math.round(L.loan * L.rate / 100).toLocaleString('ko-KR') + '만원 (단순 참고)') : '대출·금리 입력 시 이자 부담을 참고로 표시', '');
    kpi += ltKpi('현재 국면 · 지수', fmtIndex(L.R.index) + ' · ' + stageByKey(L.R.stage).name, regionLabel + ' · ' + asset.name + ' · 예시·추정', '');
    $('ltKpis').innerHTML = kpi + '<p class="sim-note">모든 수치는 예시·추정 시나리오이며 실제 경매·매매 결과를 보장하지 않습니다.</p>';

    // 팬차트
    $('ltChart').innerHTML = ltFanSvg(L);

    // 표 1: 시점별 3시나리오 예상 시세
    var t1 = '<table class="eo-table lt-table"><thead><tr><th>시점</th><th>상승 시나리오 (확률 · 범위)</th><th>보합 시나리오 (확률 · 범위)</th><th>하락 시나리오 (확률 · 범위)</th><th>기대 중심 시세</th></tr></thead><tbody>';
    L.hs.forEach(function (h) {
      t1 += '<tr><td><b>' + h.t + '년</b></td>' +
        '<td><b style="color:#047857">' + h.probs[0] + '%</b> · ' + fmtEokRange(h.up) + '</td>' +
        '<td><b style="color:#92400e">' + h.probs[1] + '%</b> · ' + fmtEokRange(h.flat) + '</td>' +
        '<td><b style="color:#be123c">' + h.probs[2] + '%</b> · ' + fmtEokRange(h.down) + '</td>' +
        '<td><b>' + fmtEok(h.centerPrice) + '</b><br><span class="sim-note">' + fmtSignPct(h.cum) + ' (연 ' + fmtSignPct(L.drift) + ' 복리)</span></td></tr>';
    });
    t1 += '</tbody></table>';
    t1 += '<p class="csv-note">낙찰가(매입가) ' + fmtEok(L.bid) + ' · 부대비용 ' + fmtEok(L.costs) + ' · 원가 합계 ' + fmtEok(L.allIn) + ' · 현재 시세 ' + fmtEok(L.market) + ' 기준. 범위는 예시·추정 시나리오 밴드입니다.</p>';
    $('ltTable').innerHTML = t1;

    // 표 2: 기대 차익 & 수익률
    var t2 = '<table class="eo-table lt-table"><thead><tr><th>시점</th><th>기대 중심 시세</th><th>시세차익 (중심 − 낙찰가)</th><th>수익률 · 단순 기준 (중심)</th><th>수익률 · 부대비용 반영 (중심)</th><th>부대비용 반영 (상승 상단 ~ 하락 하단)</th></tr></thead><tbody>';
    L.hs.forEach(function (h) {
      t2 += '<tr><td><b>' + h.t + '년</b></td><td>' + fmtEok(h.centerPrice) + '</td><td>' + (h.centerPrice - L.bid >= 0 ? '+' : '−') + fmtEok(Math.abs(h.centerPrice - L.bid)) + '</td>' +
        '<td class="' + (h.centerRetSimple >= 0 ? 'pos-txt' : 'neg-txt') + '"><b>' + fmtSignPct(h.centerRetSimple) + '</b></td>' +
        '<td class="' + (h.centerRetAllIn >= 0 ? 'pos-txt' : 'neg-txt') + '"><b>' + fmtSignPct(h.centerRetAllIn) + '</b></td>' +
        '<td>' + fmtSignPct(h.retUpHiAllIn) + ' ~ ' + fmtSignPct(h.retDnLoAllIn) + '</td></tr>';
    });
    t2 += '</tbody></table>';
    t2 += '<p class="csv-note">· 단순 기준 = (예상 시세 − 낙찰가) ÷ 낙찰가 · 부대비용 반영 기준 = (예상 시세 − 낙찰가 − 부대비용) ÷ (낙찰가 + 부대비용). 세금·임대수익·공실·수선비·대출이자는 제외한 단순 참고 수치입니다.</p>';
    $('ltReturns').innerHTML = t2;

    // 근거 문장 (인구 · 정책 · 금리 · 공급)
    var vars = varsFor(state.asset), cur = curData();
    var vRate = cur.vals[0], vSup = cur.vals[2];
    var popTxt, popTone;
    if (L.pop > 0.05) { popTxt = '인구·세대 순유입 연 +' + L.pop.toFixed(1) + '% 가정 → 연 ' + (L.popDelta >= 0 ? '+' : '') + L.popDelta.toFixed(2) + '%p 상승 요인으로 작동합니다.'; popTone = 'em'; }
    else if (L.pop < -0.05) { popTxt = '인구·세대 순유출 연 ' + L.pop.toFixed(1) + '% 가정 → 연 ' + L.popDelta.toFixed(2) + '%p 하락 요인으로 작용합니다.'; popTone = 'coral'; }
    else { popTxt = '인구 유출입 0% 중립 가정 → 장기 수요 기반 변화는 없다고 보았습니다.'; popTone = 'amb'; }
    var polTxt = '[' + L.pol.label + '] ' + L.pol.desc + ' → 연 ' + (L.polDelta >= 0 ? '+' : '') + L.polDelta.toFixed(2) + '%p 반영.';
    var rateTxt = vRate >= 25 ? ('금리 여건 우호적(압력값 +' + vRate + ') → 할인율 하락·매수 여력 개선 요인.') : vRate <= -25 ? ('금리 여건 부담(압력값 ' + vRate + ') → 이자·조달 부담으로 하방 압력.') : ('금리 영향 중립(압력값 ' + (vRate > 0 ? '+' : '') + vRate + ').');
    var supTxt = vSup >= 25 ? (vars[2].name + ' 우호적(압력값 +' + vSup + ') → ' + vars[2].up + ' 요인.') : vSup <= -25 ? (vars[2].name + ' 부담(압력값 ' + vSup + ') → ' + vars[2].down + ' 요인.') : (vars[2].name + ' 중립(압력값 ' + (vSup > 0 ? '+' : '') + vSup + ').');
    var rh = '';
    rh += ltReason('people', '인구 유출입', popTxt, popTone);
    rh += ltReason(L.pol.icon, '국가 정책 시나리오', polTxt, L.pol.tone);
    rh += ltReason('percent', '금리', rateTxt, vRate >= 25 ? 'em' : vRate <= -25 ? 'coral' : 'amb');
    rh += ltReason('building', '공급', supTxt, vSup >= 25 ? 'em' : vSup <= -25 ? 'coral' : 'amb');
    var upDriver = '상승 시나리오: ' + (L.drift >= 0 ? '연 ' + fmtSignPct(L.drift) + ' 복리 성장 가정' : '기본 성장 가정은 약하지만') + ' + 1.6σ 변동성 확대 시 ' + fmtEok(L.hs[3].up.hi) + ' (10년)까지 열어 둡니다. ' + (L.pop > 0.05 ? '인구 순유입과 ' : '') + (L.polDelta > 0.05 ? '정책 완화·개발 호재가 ' : '거래 회복이 ') + '상단 밴드를 밀어 올립니다.';
    var downDriver = '하락 시나리오: ' + (L.drift < 0 ? '연 ' + fmtSignPct(L.drift) + ' 역성장 가정' : '성장 가정을 뒤집고') + ' − 1.6σ 충격이 겹치면 10년 ' + fmtEok(L.hs[3].down.lo) + '까지 내려갈 수 있습니다. ' + (L.pop < -0.05 ? '인구 유출, ' : '') + (L.polDelta < -0.05 ? '규제 강화, ' : '') + (vRate <= -25 ? '고금리, ' : '') + (vSup <= -25 ? '공급 부담' : '거래 위축') + '이 하방을 키웁니다.';
    var flatDriver = '보합 시나리오: 인구·정책·금리 요인이 서로 상쇄되어 거래가 횡보한다고 보는 가정입니다. 10년 보합 범위는 ' + fmtEokRange(L.hs[3].flat) + ' 수준입니다.';
    rh += ltReason('up', '상승 시나리오 근거', upDriver, 'em');
    rh += ltReason('flat', '보합 시나리오 근거', flatDriver, 'amb');
    rh += ltReason('down', '하락 시나리오 근거', downDriver, 'coral');
    $('ltReasons').innerHTML = rh;
  }
  function ltKpi(label, value, sub, cls) {
    return '<div class="lt-kpi"><small>' + esc(label) + '</small><strong class="' + (cls || '') + '">' + esc(value) + '</strong><span>' + esc(sub) + '</span></div>';
  }
  function ltReason(icName, title, text, tone) {
    return '<div class="reason-item">' + icon(icName, tone) + '<div><strong>' + esc(title) + '</strong><span>' + esc(text) + '</span></div></div>';
  }

  /* ============================================================
     10. CSV / JSON 로컬 분석기
     ============================================================ */
  var csvState = null;
  function splitCsvLine(line) {
    var out = [], cur = '', q = false;
    for (var i = 0; i < line.length; i++) {
      var ch = line[i];
      if (q) {
        if (ch === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; }
        else cur += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',') { out.push(cur); cur = ''; }
      else cur += ch;
    }
    out.push(cur);
    return out;
  }
  function parseCSV(text) {
    text = String(text || '').replace(/^\uFEFF/, '').trim();
    var lines = text.split(/\r?\n/).filter(function (l) { return l.trim() !== ''; });
    if (lines.length < 2) throw new Error('행이 2개 미만인 CSV입니다.');
    var rows = lines.map(splitCsvLine);
    var delim = 'auto';
    if (rows[0].length === 1 && lines[0].indexOf('\t') >= 0) {
      rows = lines.map(function (l) { return l.split('\t'); });
    }
    if (rows[0].length === 1 && lines[0].indexOf(';') >= 0) {
      rows = lines.map(function (l) { return l.split(';'); });
    }
    var headers = rows[0].map(function (h, i) { return String(h || '').trim() || ('열' + (i + 1)); });
    return { headers: headers, rows: rows.slice(1) };
  }
  function parseJSONTable(text) {
    var obj = JSON.parse(text);
    var arr = null;
    if (Array.isArray(obj)) arr = obj;
    else if (obj && Array.isArray(obj.data)) arr = obj.data;
    else if (obj && Array.isArray(obj.items)) arr = obj.items;
    else if (obj && Array.isArray(obj.rows)) arr = obj.rows;
    if (!arr || !arr.length) throw new Error('JSON에서 배열(data/items/rows 또는 최상위 배열)을 찾지 못했습니다.');
    if (typeof arr[0] !== 'object' || arr[0] === null) {
      return { headers: ['기간', '값'], rows: arr.map(function (v, i) { return ['#' + (i + 1), String(v)]; }) };
    }
    var keys = [];
    arr.forEach(function (o) { if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); }); });
    var rows = arr.map(function (o) { return keys.map(function (k) { var v = o ? o[k] : ''; return (v === null || v === undefined) ? '' : String(v); }); });
    return { headers: keys, rows: rows };
  }
  function toNum(s) {
    if (typeof s === 'number') return isFinite(s) ? s : NaN;
    if (s === null || s === undefined) return NaN;
    var t = String(s).replace(/[,\s%원₩]/g, '');
    if (t === '' || t === '-' || t === '–' || t === '.') return NaN;
    var n = Number(t);
    return isFinite(n) ? n : NaN;
  }
  function analyzeTable(headers, rows, fileName) {
    var nRows = rows.length, nCols = headers.length;
    var numeric = [];
    for (var c = 0; c < nCols; c++) {
      var cnt = 0;
      for (var r = 0; r < nRows; r++) { if (!isNaN(toNum(rows[r][c]))) cnt++; }
      if (cnt >= Math.max(2, Math.ceil(nRows * 0.6))) numeric.push(c);
    }
    var labelCol = -1;
    for (var lc = 0; lc < nCols; lc++) { if (numeric.indexOf(lc) < 0) { labelCol = lc; break; } }
    var labels = rows.map(function (r, i) {
      var l = labelCol >= 0 ? String(r[labelCol] == null ? '' : r[labelCol]).trim() : '';
      return l || ('#' + (i + 1));
    });
    if (!numeric.length) throw new Error('수치형 열을 찾지 못했습니다. 숫자가 들어 있는 CSV/JSON인지 확인해 주세요.');
    var series = numeric.slice(0, 4).map(function (ci) {
      var vals = rows.map(function (r) { var n = toNum(r[ci]); return isNaN(n) ? null : n; });
      var firstIdx = -1, lastIdx = -1;
      vals.forEach(function (v, i) { if (v != null) { if (firstIdx < 0) firstIdx = i; lastIdx = i; } });
      var first = firstIdx >= 0 ? vals[firstIdx] : 0, last = lastIdx >= 0 ? vals[lastIdx] : 0;
      var total = first !== 0 ? (last / first - 1) * 100 : 0;
      var prevIdx = Math.max(0, lastIdx - 3);
      var prevVal = lastIdx - 3 >= 0 ? vals[lastIdx - 3] : (vals[0] != null ? vals[0] : first);
      var recent = prevVal ? (last / prevVal - 1) * 100 : 0;
      var ma = [], win = [];
      vals.forEach(function (v, i) {
        if (v != null) { win.push(v); if (win.length > 3) win.shift(); }
        if (win.length) { ma.push(win.reduce(function (a, b) { return a + b; }, 0) / win.length); } else ma.push(null);
      });
      return { name: headers[ci], col: ci, values: vals, first: first, last: last, total: total, recent: recent, ma: ma, firstIdx: firstIdx, lastIdx: lastIdx };
    });
    return {
      fileName: fileName || '불러온 데이터',
      headers: headers, rows: rows, labels: labels, nRows: nRows, nCols: nCols,
      series: series, ma3: series.map(function (s) { return s.ma; }),
      loadedAt: relTime()
    };
  }
  function analyzeText(text, fileName) {
    var isJson = /\.json$/i.test(fileName || '') || /^[\s\uFEFF]*[\[{]/.test(text);
    if (isJson) {
      var t = parseJSONTable(text);
      return analyzeTable(t.headers, t.rows, fileName);
    }
    var t2 = parseCSV(text);
    return analyzeTable(t2.headers, t2.rows, fileName);
  }
  function renderCsv(a) {
    var s0 = a.series[0];
    var stats = '<div class="csv-stats">' +
      '<div class="csv-stat"><small>파일 · 기간</small><strong style="font-size:.86rem">' + esc(a.fileName) + '</strong><span class="csv-note">' + a.nRows + '행 · ' + a.nCols + '열 · ' + a.series.length + '개 수치열</span></div>';
    a.series.slice(0, 3).forEach(function (s) {
      stats += '<div class="csv-stat"><small>' + esc(s.name) + ' 전체 변동률</small><strong class="' + (s.total > 0 ? 'pos' : s.total < 0 ? 'neg' : '') + '">' + fmtPct(s.total) + '</strong>' +
        '<span class="csv-note">' + s.first + ' → ' + s.last + ' · 최근 3기간 ' + fmtPct(s.recent) + '</span></div>';
    });
    stats += '</div><p class="csv-note">✔ 파일은 브라우저 안에서만 읽었고 어디로도 전송되지 않았습니다. 추세선(실선) · 3기간 이동평균(점선) · 변동률을 표시합니다.</p>';
    $('csvSummary').innerHTML = stats;
    $('csvChart').innerHTML = csvChart(a);
    var prev = '<table class="eo-table"><thead><tr>' + a.headers.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>';
    a.rows.slice(0, 6).forEach(function (r) {
      prev += '<tr>' + a.headers.map(function (h, i) { return '<td>' + esc(r[i] == null ? '' : r[i]) + '</td>'; }).join('') + '</tr>';
    });
    prev += '</tbody></table>';
    if (a.nRows > 6) prev += '<p class="csv-note">… 외 ' + (a.nRows - 6) + '행 (차트에는 전체 ' + a.nRows + '행 반영)</p>';
    $('csvPreview').innerHTML = prev;
  }

  /* ============================================================
     11. 백업 · 복원 · 공유 · 모달 · 토스트
     ============================================================ */
  var toastTimer = null;
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }
  function downloadBlob(name, content, mime) {
    try {
      var blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = name; a.style.display = 'none';
      document.body.appendChild(a); a.click();
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} if (a.parentNode) a.parentNode.removeChild(a); }, 1200);
      return true;
    } catch (e) { toast('파일을 만들지 못했습니다.'); return false; }
  }
  function exportState() {
    return { app: 'Jipgap Radar', brand: '부동산 가격 레이더', version: EO.VERSION, savedAt: relTime(),
      state: { asset: state.asset, regionId: state.regionId, customRegion: state.customRegion, detailLabel: state.detailLabel, fs: state.fs, stress: state.stress, cycleYear: state.cycleYear, compare: state.compare, lt: state.lt, byAsset: state.byAsset } };
  }
  function backupText() {
    var reg = regionById(state.regionId), asset = assetById(state.asset), cur = curData();
    var R = compute(cur.vals, cur.weights, state.asset), vars = varsFor(state.asset), st = stageByKey(R.stage);
    var t = '【부동산 가격 레이더 v' + EO.VERSION + ' (구 부동산 시세 예보) — 설정 백업】\n';
    t += '저장 시각: ' + relTime() + '\n';
    t += '권역: ' + regionDisplayName(reg) + ' (' + reg.sidoName + ' ' + reg.name + ' · ' + reg.badge + ')\n자산 유형: ' + asset.name + ' (' + asset.unit + ')\n';
    t += '현재 국면: ' + st.name + '\n종합 전망 지수: ' + fmtIndex(R.index) + ' / ±100\n';
    t += '시나리오 확률: 상승 ' + R.probs[0] + '% / 보합 ' + R.probs[1] + '% / 하락 ' + R.probs[2] + '%\n';
    t += '12개월 범위: 상승 ' + fmtRange(R.b12.up) + ' / 보합 ' + fmtRange(R.b12.flat) + ' / 하락 ' + fmtRange(R.b12.down) + '\n';
    t += '24개월 범위: 상승 ' + fmtRange(R.b24.up) + ' / 보합 ' + fmtRange(R.b24.flat) + ' / 하락 ' + fmtRange(R.b24.down) + '\n';
    t += '\n[10대 변수 가정값 · 중요도]\n';
    for (var i = 0; i < 10; i++) t += (i + 1) + '. ' + vars[i].name + ' : 압력값 ' + (cur.vals[i] > 0 ? '+' : '') + cur.vals[i] + ' / 중요도 ' + cur.weights[i] + ' (' + EO.levelInfo(cur.vals[i]).label + ')\n';
    var L = ltCompute();
    t += '\n[장기 시세 시뮬레이션 — 1·3·5·10년 (교육·참고용)]\n';
    t += '현재 시세 ' + fmtEok(L.market) + ' / 낙찰가(매입가) ' + fmtEok(L.bid) + ' / 할인율 ' + fmtSignPct(L.discount) + ' / 부대비용 ' + fmtEok(L.costs) + ' / 원가 합계 ' + fmtEok(L.allIn) + '\n';
    t += '가정: 인구 유출입 연 ' + (L.pop > 0 ? '+' : '') + L.pop.toFixed(1) + '% · 정책 ' + L.pol.label + ' · 연 기대 변동률 ' + fmtSignPct(L.drift) + '\n';
    L.hs.forEach(function (h) {
      t += h.t + '년: 상승 ' + h.probs[0] + '% (' + fmtEokRange(h.up) + ') / 보합 ' + h.probs[1] + '% (' + fmtEokRange(h.flat) + ') / 하락 ' + h.probs[2] + '% (' + fmtEokRange(h.down) + ') / 중심 ' + fmtEok(h.centerPrice) + ' / 부대비용 반영 수익률(중심) ' + fmtSignPct(h.centerRetAllIn) + '\n';
    });
    t += '\n※ 모든 수치는 예시·추정 데이터이며 투자 자문이 아닙니다. 공식 확인처: ' + EO.PORTALS.map(function (p) { return p.short + ' ' + p.url; }).join(' / ') + '\n';
    return t;
  }
  function backupCsv() {
    var reg = regionById(state.regionId), asset = assetById(state.asset), cur = curData();
    var R = compute(cur.vals, cur.weights, state.asset), vars = varsFor(state.asset), st = stageByKey(R.stage);
    function q(s) { return '"' + String(s).replace(/"/g, '""') + '"'; }
    var lines = [];
    lines.push(['구분', '항목', '값'].map(q).join(','));
    [['권역', reg.name], ['자산 유형', asset.name], ['현재 국면', st.name], ['종합 전망 지수', fmtIndex(R.index)],
     ['상승 확률(%)', R.probs[0]], ['보합 확률(%)', R.probs[1]], ['하락 확률(%)', R.probs[2]],
     ['12개월 상승 범위', fmtRange(R.b12.up)], ['12개월 하락 범위', fmtRange(R.b12.down)],
     ['24개월 상승 범위', fmtRange(R.b24.up)], ['24개월 하락 범위', fmtRange(R.b24.down)], ['기준 시각', relTime()]
    ].forEach(function (r) { lines.push(['요약', r[0], r[1]].map(q).join(',')); });
    lines.push('');
    lines.push(['변수', '압력값', '중요도', '방향', '가격 상승 시', '가격 하락 시', '공식 확인처'].map(q).join(','));
    for (var i = 0; i < 10; i++) {
      lines.push([vars[i].name, cur.vals[i], cur.weights[i], EO.levelInfo(cur.vals[i]).label, vars[i].up, vars[i].down, EO.portal(vars[i].source).url].map(q).join(','));
    }
    lines.push('');
    var Lc = ltCompute();
    lines.push(['장기 시세 시뮬레이션 (교육·참고용)', '현재 시세(만원)', Lc.market].map(q).join(','));
    lines.push(['장기 시세 시뮬레이션 (교육·참고용)', '낙찰가·매입가(만원)', Lc.bid].map(q).join(','));
    lines.push(['장기 시세 시뮬레이션 (교육·참고용)', '시세 대비 할인율(%)', round1(Lc.discount)].map(q).join(','));
    lines.push(['장기 시세 시뮬레이션 (교육·참고용)', '부대비용 합계(만원)', Lc.costs].map(q).join(','));
    lines.push(['장기 시세 시뮬레이션 (교육·참고용)', '인구 유출입 가정(연 %)', Lc.pop].map(q).join(','));
    lines.push(['장기 시세 시뮬레이션 (교육·참고용)', '정책 시나리오', Lc.pol.label].map(q).join(','));
    lines.push(['장기 시세 시뮬레이션 (교육·참고용)', '연 기대 변동률(%)', round1(Lc.drift)].map(q).join(','));
    lines.push(['시점', '상승 확률(%)', '상승 범위(만원)', '보합 확률(%)', '보합 범위(만원)', '하락 확률(%)', '하락 범위(만원)', '중심 시세(만원)', '단순 수익률(%)', '부대비용 반영 수익률(%)'].map(q).join(','));
    Lc.hs.forEach(function (x) {
      lines.push([x.t + '년', x.probs[0], fmtEokRange(x.up), x.probs[1], fmtEokRange(x.flat), x.probs[2], fmtEokRange(x.down), Math.round(x.centerPrice), round1(x.centerRetSimple), round1(x.centerRetAllIn)].map(q).join(','));
    });
    return '\uFEFF' + lines.join('\r\n');
  }
  function standaloneHtml() {
    var body = buildReportBody();
    return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>부동산 가격 레이더 — 브리핑 리포트 백업</title>' +
      '<style>body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Malgun Gothic",sans-serif;color:#13203e;max-width:860px;margin:24px auto;padding:0 18px;line-height:1.6}' +
      '.rpt h1{font-size:1.4rem}.rpt h1 span{display:inline-block;width:30px;height:30px;vertical-align:middle;margin-right:6px}.rpt h2{font-size:1.05rem;margin:18px 0 6px;padding-left:9px;border-left:4px solid #6366f1}' +
      '.rpt table{width:100%;border-collapse:collapse;font-size:.82rem;margin:6px 0}.rpt th,.rpt td{border:1px solid #dbe2f5;padding:5px 7px;text-align:left;vertical-align:top}.rpt th{background:#eef2ff}' +
      '.rpt .rpt-kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.rpt .rpt-kpi{border:1px solid #dbe2f5;border-radius:10px;padding:8px}.rpt .rpt-kpi small{display:block;color:#5a6b8c}' +
      '.rpt .rpt-box{border:1px solid #f5c36b;background:#fffbeb;border-radius:10px;padding:9px 12px;font-size:.8rem}.rpt .rpt-badges{margin:6px 0}.rpt .rpt-badge{font-size:.7rem;font-weight:800;padding:3px 9px;border-radius:999px;background:#eef2ff;margin-right:4px}' +
      '.rpt .rpt-sub{color:#5a6b8c;font-size:.78rem}.rpt .rpt-foot{margin-top:14px;border-top:1px solid #dbe2f5;padding-top:8px;font-size:.72rem;color:#5a6b8c}@media print{@page{size:A4;margin:12mm}}</style></head><body>' + body + '</body></html>';
  }

  function openFormula() {
    var R = curCompute(), cur = curData(), vars = varsFor(state.asset), reg = regionById(state.regionId), asset = assetById(state.asset);
    var st = stageByKey(R.stage);
    var rows = '';
    var tot = 0;
    for (var i = 0; i < 10; i++) {
      var c = cur.weights[i] * cur.vals[i]; tot += c;
      rows += '<tr><td>' + esc(vars[i].name) + '</td><td>' + (cur.vals[i] > 0 ? '+' : '') + cur.vals[i] + '</td><td>' + cur.weights[i] + '</td><td>' + (c > 0 ? '+' : '') + c + '</td></tr>';
    }
    var body = '<p><b>' + esc(reg.name) + ' · ' + esc(asset.name) + '</b> 기준 현재 계산값입니다. 모든 산식은 공개되어 있으며 누구나 손으로 검산할 수 있습니다.</p>' +
      '<h4>① 종합 전망 지수 (−100 ~ +100)</h4><div class="fml">종합 전망 지수 = Σ(변수 압력값 vᵢ × 중요도 wᵢ) ÷ Σ wᵢ\n변수 압력값 vᵢ ∈ [−100, +100] (가격을 밀어 올리면 +, 내리면 −)\n중요도 wᵢ ∈ [0, 10]</div>' +
      '<div class="fml">현재: 가중합 ' + fmtIndex(tot) + ' ÷ 가중합계 ' + R.sw + ' = ' + R.index.toFixed(1) + ' → <b>' + fmtIndex(R.index) + '</b></div>' +
      '<h4>② 시장 국면 4단계 판정</h4><div class="fml">지수 ≥ +38 → 과열·정점\n+12 ≤ 지수 < +38 → 상승기\n−18 ≤ 지수 < +12 → 회복기\n지수 < −18 → 조정·하락기</div>' +
      '<div class="fml">현재 판정: ' + st.name + '</div>' +
      '<h4>③ 상승 / 보합 / 하락 확률</h4><div class="fml">logit = [ 지수 ÷ 38,  0.25 − |지수| ÷ 140,  −지수 ÷ 38 ]\n(상승, 보합, 하락 순 · 온도 T = 38)\n확률 = softmax(logit) × 100 → 정수 합 100으로 반올림</div>' +
      '<div class="fml">현재: 상승 ' + R.probs[0] + '% · 보합 ' + R.probs[1] + '% · 하락 ' + R.probs[2] + '%</div>' +
      '<h4>④ 기대 변동률과 변동성(밴드)</h4><div class="fml">12개월 기대 중심선 d₁₂ = 지수 × 0.085 (%)\n24개월 기대 중심선 d₂₄ = 지수 × 0.15 (%)\n기본 변동성: 아파트 3.0 · 토지 4.0 · 상가·수익형 4.4\nσ₁₂ = 기본 변동성 + 가중 표준편차 × 0.035\nσ₂₄ = σ₁₂ × 1.45,  σ(t) = σ₁₂ × √(t/12) (t ≤ 12)</div>' +
      '<div class="fml">시나리오 범위(12개월):\n· 상승 [ d + 0.5σ ,  d + 1.6σ ]  (최소 +0.5%)\n· 보합 [ −1.0% , +1.0% ]\n· 하락 [ d − 1.6σ ,  d − 0.5σ ]  (최대 −0.5%)\n팬차트 바깥 밴드 = 중심선 ± 1.28σ, 안쪽 밴드 = ± 0.674σ</div>' +
      '<div class="fml">현재: σ₁₂ = ' + R.sig12.toFixed(2) + ' · d₁₂ = ' + fmtPct(R.d12) + ' · d₂₄ = ' + fmtPct(R.d24) + '\n12개월 상승 ' + fmtRange(R.b12.up) + ' · 하락 ' + fmtRange(R.b12.down) + '\n24개월 상승 ' + fmtRange(R.b24.up) + ' · 하락 ' + fmtRange(R.b24.down) + '</div>' +
      '<h4>⑤ 현재 변수별 기여 (wᵢ × vᵢ)</h4><table><thead><tr><th>변수</th><th>압력값</th><th>중요도</th><th>기여</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<h4>한계 고지</h4><ul><li>이 모델은 통계적 인과를 단순화한 <b>교육·참고용 시나리오 도구</b>이며 미래 가격을 예측·보장하지 않습니다.</li>' +
      '<li>모든 기본 수치는 <b>예시·추정 데이터</b>입니다. 공식 공공 포털의 실거래·통계 원문을 직접 확인하세요.</li>' +
      '<li>실시간 정부 OpenAPI를 자동 호출하지 않으며, 입력과 파일은 브라우저 밖으로 나가지 않습니다.</li></ul>';
    $('formulaIc').innerHTML = icon('gauge');
    $('formulaBody').innerHTML = body;
    $('formulaModal').hidden = false;
  }
  function closeFormula() { $('formulaModal').hidden = true; }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }
  function doShare() {
    var reg = regionById(state.regionId), asset = assetById(state.asset);
    var url = location.href.split('#')[0] || APP_URL;
    var title = '부동산 가격 레이더';
    var text = title + ' — ' + regionDisplayName(reg) + ' · ' + asset.name + ' 10대 변수 3시나리오 시세 전망';
    var payload = title + '\n' + text + '\n' + url;
    if (navigator.share) {
      navigator.share({ title: title, text: text, url: url }).then(function () { toast('공유 창을 열었습니다'); })
        .catch(function (err) {
          if (err && err.name === 'AbortError') return;
          copyText(payload).then(function (ok) { toast(ok ? '링크가 클립보드에 복사되었습니다' : '주소를 복사해 주세요: ' + url); });
        });
    } else {
      copyText(payload).then(function (ok) { toast(ok ? '링크가 클립보드에 복사되었습니다' : '주소를 복사해 주세요: ' + url); });
    }
  }

  /* ============================================================
     12. 전체 렌더 · 탭 전환 · 이벤트
     ============================================================ */
  function renderAll() {
    renderHeaderBits();
    renderAssetSwitch();
    renderTabs();
    renderDashboard();
    renderSim();
    renderLongterm();
    renderEvidence();
    renderCycle();
    renderData();
    notifyV2('full');
  }
  function renderLiveOnly() {
    // 슬라이더 조작 시: 슬라이더 DOM 재생성 없이 결과만 갱신
    renderDashboard();
    renderSimSummary();
    renderEvidence();
    renderStress();
    notifyV2('live');
  }
  function setTab(tab) {
    state.tab = tab;
    renderTabs();
    saveState();
    var p = document.querySelector('.tab-panel[data-panel="' + tab + '"]');
    if (p && p.scrollIntoView) { try { window.scrollTo({ top: 0, behavior: 'auto' }); } catch (e) { window.scrollTo(0, 0); } }
    notifyV2('tab');
  }
  function setAsset(assetId) {
    if (state.asset === assetId) return;
    state.asset = assetId; state.stress = null;
    renderAll(); saveState();
    toast(assetById(assetId).name + ' 프레임으로 전환했습니다');
  }
  function setRegion(regionId) {
    var reg = regionById(regionId);
    state.regionId = reg.id;
    state.customRegion = '';
    state.detailLabel = '';
    state.byAsset = buildDefaults(reg.id);
    state.stress = null;
    state.lt.market = reg.market;
    state.lt.bid = Math.max(100, Math.round(reg.market * 0.8 / 100) * 100);
    state.lt.costs = Math.max(0, Math.round(reg.market * 0.04 / 100) * 100);
    renderAll(); saveState();
    toast(reg.sidoShort + ' ' + reg.name + ' 참고 프로파일을 불러왔습니다');
  }
  function setRegionDetail(regionId, detailName) {
    var reg = regionById(regionId);
    var detail = String(detailName == null ? '' : detailName).trim().slice(0, 20);
    state.regionId = reg.id;
    state.customRegion = '';
    state.detailLabel = detail ? (reg.sidoName + ' ' + reg.name + ' ' + detail) : '';
    state.byAsset = buildDefaults(reg.id);
    state.stress = null;
    state.lt.market = reg.market;
    state.lt.bid = Math.max(100, Math.round(reg.market * 0.8 / 100) * 100);
    state.lt.costs = Math.max(0, Math.round(reg.market * 0.04 / 100) * 100);
    renderAll(); saveState();
    toast(state.detailLabel ? state.detailLabel + ' — 상위 ' + reg.name + ' 참고 프로파일로 연결했습니다' : reg.sidoShort + ' ' + reg.name + ' 참고 프로파일을 불러왔습니다');
  }

  function bindEvents() {
    $('shareIcon');
    $('btnShare').addEventListener('click', doShare);
    document.querySelectorAll('.fs-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        state.fs = Number(b.getAttribute('data-size')) || 0;
        renderHeaderBits(); saveState();
      });
    });
    $('assetSwitch').addEventListener('click', function (e) {
      var b = e.target.closest('[data-asset]'); if (!b) return; setAsset(b.getAttribute('data-asset'));
    });
    $('tabbar').addEventListener('click', function (e) {
      var b = e.target.closest('[data-tab]'); if (!b) return; setTab(b.getAttribute('data-tab'));
    });
    $('btnFormula').addEventListener('click', openFormula);
    $('btnCloseFormula').addEventListener('click', closeFormula);
    $('formulaModal').addEventListener('click', function (e) { if (e.target && e.target.getAttribute('data-close')) closeFormula(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('formulaModal').hidden) closeFormula(); });

    // 권역 카드 + 전국 시·군·구 선택기 (검색·자동완성·시·도 칩·빠른 선택·자유 직접 입력)
    $('regionGrid').addEventListener('click', function (e) {
      var b = e.target.closest('[data-region]'); if (!b) return; setRegion(b.getAttribute('data-region'));
    });
    function selectSuggestion(id) {
      var reg = regionById(id);
      state.regionQuery = '';
      $('regionSuggest').hidden = true;
      $('regionSearch').setAttribute('aria-expanded', 'false');
      $('regionSearch').value = reg.name;
      $('btnRegionSearchClear').hidden = true;
      setRegion(reg.id);
    }
    $('regionSearch').addEventListener('input', function () {
      state.regionQuery = $('regionSearch').value;
      $('btnRegionSearchClear').hidden = !state.regionQuery;
      renderRegionSuggest();
      renderRegionGridOnly();
      renderRegionCount();
    });
    $('regionSearch').addEventListener('focus', function () { if (state.regionQuery) renderRegionSuggest(); });
    $('regionSearch').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        var first = document.querySelector('#regionSuggest [data-sug]');
        if (first) { e.preventDefault(); selectSuggestion(first.getAttribute('data-sug')); }
      } else if (e.key === 'Escape') { $('regionSuggest').hidden = true; $('regionSearch').setAttribute('aria-expanded', 'false'); }
    });
    $('regionSuggest').addEventListener('mousedown', function (e) {
      e.preventDefault();
      var b = e.target.closest('[data-sug]'); if (!b) return;
      selectSuggestion(b.getAttribute('data-sug'));
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest || !e.target.closest('.region-search-wrap')) { $('regionSuggest').hidden = true; }
    });
    $('btnRegionSearchClear').addEventListener('click', function () {
      state.regionQuery = ''; $('regionSearch').value = ''; $('btnRegionSearchClear').hidden = true;
      $('regionSuggest').hidden = true; $('regionSearch').setAttribute('aria-expanded', 'false');
      renderRegionGridOnly(); renderRegionCount(); $('regionSearch').focus();
    });
    $('sidoChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-sido]'); if (!b) return;
      state.regionFilter = b.getAttribute('data-sido');
      renderSidoChips(); renderRegionGridOnly(); renderRegionCount();
    });
    $('quickRegions').addEventListener('click', function (e) {
      var b = e.target.closest('[data-quick]'); if (!b) return; setRegion(b.getAttribute('data-quick'));
    });
    $('btnApplyCustom').addEventListener('click', function () {
      var v = ($('customRegionInput').value || '').trim().slice(0, 30);
      if (!v) { toast('적용할 지역명을 입력해 주세요'); return; }
      state.customRegion = v;
      state.detailLabel = '';
      renderAll(); saveState();
      toast('“' + v + '”(을)를 자유 직접 입력 지역으로 적용했습니다');
    });
    $('customRegionInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('btnApplyCustom').click(); } });
    $('btnClearCustom').addEventListener('click', function () {
      state.customRegion = ''; renderAll(); saveState(); toast('자유 직접 입력 지역을 해제했습니다');
    });

    // 변수 슬라이더 (이벤트 위임)
    $('varSliders').addEventListener('input', function (e) {
      var t = e.target; var role = t.getAttribute('data-role');
      if (role !== 'val' && role !== 'w') return;
      var item = t.closest('.var-item'); if (!item) return;
      var i = Number(item.getAttribute('data-i'));
      var cur = curData();
      if (role === 'val') cur.vals[i] = clamp(Number(t.value));
      else cur.weights[i] = Math.max(0, Math.min(10, Math.round(Number(t.value))));
      state.stress = null;
      updateVarItem(item, i);
      renderLiveOnly();
      saveState();
    });
    $('btnResetVars').addEventListener('click', function () {
      state.byAsset[state.asset] = { vals: regionById(state.regionId).vals[state.asset].slice(), weights: assetById(state.asset).weights.slice() };
      state.stress = null;
      renderSim(); renderLiveOnly(); saveState();
      toast('권역 기본값으로 되돌렸습니다');
    });

    // 스트레스 테스트
    $('stressButtons').addEventListener('click', function (e) {
      var b = e.target.closest('[data-stress]'); if (!b) return;
      var id = b.getAttribute('data-stress') || '';
      state.stress = (!id || state.stress === id) ? null : id;
      renderStress(); saveState();
    });

    // 사이클 슬라이더
    $('cycleSlider').addEventListener('input', function (e) {
      state.cycleYear = Number(e.target.value) || 2026;
      renderCycle(); saveState();
    });

    // 자산 프레임 전환 버튼
    $('assetFrames').addEventListener('click', function (e) {
      var b = e.target.closest('[data-frame-asset]'); if (!b) return; setAsset(b.getAttribute('data-frame-asset'));
    });

    // 3곳 비교
    ['cmpAsset', 'cmpR1', 'cmpR2', 'cmpR3'].forEach(function (id) {
      $(id).addEventListener('change', function () {
        state.compare.asset = $('cmpAsset').value;
        state.compare.r = [$('cmpR1').value, $('cmpR2').value, $('cmpR3').value];
        renderCompare(); saveState();
      });
    });

    // 장기 시세 시뮬레이터 (모듈 11)
    $('ltRegion').addEventListener('change', function () { setRegion($('ltRegion').value); });
    $('ltCustomName').addEventListener('input', function () { state.lt.customName = $('ltCustomName').value.slice(0, 24); renderLongtermOutputs(); saveState(); });
    function ltNumField(id, key, min, max) {
      $(id).addEventListener('input', function () {
        var v = Number($(id).value);
        if ($(id).value === '' || !isFinite(v)) return;
        if (v < min) v = min; if (max != null && v > max) v = max;
        state.lt[key] = v;
        renderLongtermOutputs(); saveState();
      });
    }
    ltNumField('ltMarket', 'market', 100);
    ltNumField('ltBid', 'bid', 100);
    ltNumField('ltCosts', 'costs', 0);
    ltNumField('ltLoan', 'loan', 0);
    ltNumField('ltRate', 'rate', 0, 20);
    $('ltPop').addEventListener('input', function () { state.lt.pop = Number($('ltPop').value) || 0; renderLongtermOutputs(); saveState(); });
    $('ltPolicyFine').addEventListener('input', function () { state.lt.policyFine = Number($('ltPolicyFine').value) || 0; renderLongtermOutputs(); saveState(); });
    $('ltPolicy').addEventListener('change', function () { state.lt.policy = $('ltPolicy').value; renderLongtermOutputs(); saveState(); });
    $('ltFillExample').addEventListener('click', function () {
      var reg = regionById(state.regionId);
      state.lt.market = reg.market;
      state.lt.bid = Math.max(100, Math.round(reg.market * 0.8 / 100) * 100);
      state.lt.costs = Math.max(0, Math.round(reg.market * 0.04 / 100) * 100);
      syncLTInputs(); renderLongtermOutputs(); saveState();
      toast(reg.short + ' 예시 시세를 채웠습니다');
    });

    // CSV / JSON 분석기
    $('csvFile').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          csvState = analyzeText(String(reader.result || ''), f.name);
          renderCsv(csvState);
          toast(f.name + ' 분석 완료 (' + csvState.nRows + '행, 브라우저 안에서만 처리)');
        } catch (err) {
          toast('분석 실패: ' + (err && err.message ? err.message : '파일 형식을 확인해 주세요'));
        }
        e.target.value = '';
      };
      reader.onerror = function () { toast('파일을 읽지 못했습니다.'); e.target.value = ''; };
      reader.readAsText(f);
    });
    $('btnLoadSample').addEventListener('click', function () {
      try {
        csvState = analyzeText(EO.SAMPLE_CSV, '샘플_예시_지수.csv');
        renderCsv(csvState);
        toast('샘플 데이터를 불러왔습니다 (예시용 가상 지수)');
      } catch (err) { toast('샘플 분석 실패: ' + err.message); }
    });
    $('btnApplyCsv').addEventListener('click', function () {
      if (!csvState || !csvState.series || !csvState.series.length) { toast('먼저 CSV·JSON 데이터를 불러와 주세요'); return; }
      var s = csvState.series[0];
      var valid = s.values.filter(function (v) { return v != null; });
      if (valid.length < 2) { toast('수치가 2개 미만이라 덮어쓸 수 없습니다'); return; }
      var mn = Math.min.apply(null, valid), mx = Math.max.apply(null, valid);
      var last = valid.slice(-10);
      while (last.length < 10) last.push(last[last.length - 1]);
      var cur = curData();
      cur.vals = last.map(function (v) {
        var pct = mx > mn ? (v - mn) / (mx - mn) : 0.5;
        return clamp(Math.round(pct * 200 - 100));
      });
      state.stress = null;
      renderAll(); saveState();
      toast('업로드 데이터 “' + s.name + '” 최근 10개 값을 현재 10대 변수 압력값에 덮어썼습니다');
    });
    $('btnDownloadSample').addEventListener('click', function () {
      if (downloadBlob('siseforecast_sample_index.csv', '\uFEFF' + EO.SAMPLE_CSV, 'text/csv;charset=utf-8')) toast('샘플 CSV를 내려받았습니다');
    });

    // 인쇄 리포트 · 백업 · 복원
    $('btnPrint').addEventListener('click', function () {
      renderReport();
      try { window.print(); } catch (e) { toast('이 브라우저에서는 인쇄를 지원하지 않습니다'); }
    });
    $('btnBkHtml').addEventListener('click', function () {
      if (downloadBlob('siseforecast_backup_' + dateStamp() + '.html', standaloneHtml(), 'text/html;charset=utf-8')) toast('HTML 백업 파일을 내려받았습니다');
    });
    $('btnBkTxt').addEventListener('click', function () {
      if (downloadBlob('siseforecast_backup_' + dateStamp() + '.txt', backupText(), 'text/plain;charset=utf-8')) toast('TXT 백업 파일을 내려받았습니다');
    });
    $('btnBkCsv').addEventListener('click', function () {
      if (downloadBlob('siseforecast_backup_' + dateStamp() + '.csv', backupCsv(), 'text/csv;charset=utf-8')) toast('CSV(BOM) 백업 파일을 내려받았습니다');
    });
    $('btnBkJson').addEventListener('click', function () {
      if (downloadBlob('siseforecast_backup_' + dateStamp() + '.json', JSON.stringify(exportState(), null, 2), 'application/json;charset=utf-8')) toast('JSON 백업 파일을 내려받았습니다');
    });
    $('restoreFile').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var o = JSON.parse(String(reader.result || ''));
          var s = o && o.state ? o.state : o;
          if (!s || !validByAsset(s.byAsset)) throw new Error('백업 형식이 아닙니다');
          if (['apt', 'land', 'com'].indexOf(s.asset) >= 0) state.asset = s.asset;
          if (s.regionId) state.regionId = regionById(s.regionId).id;
          state.customRegion = typeof s.customRegion === 'string' ? s.customRegion.slice(0, 30) : '';
          state.detailLabel = typeof s.detailLabel === 'string' ? s.detailLabel.slice(0, 40) : '';
          state.byAsset = {};
          ['apt', 'land', 'com'].forEach(function (k) {
            state.byAsset[k] = {
              vals: s.byAsset[k].vals.map(function (v) { return clamp(Number(v) || 0); }),
              weights: s.byAsset[k].weights.map(function (w) { return Math.max(0, Math.min(10, Math.round(Number(w) || 0))); })
            };
          });
          if (s.lt && typeof s.lt === 'object') {
            var d = freshState().lt;
            if (typeof s.lt.customName === 'string') state.lt.customName = s.lt.customName.slice(0, 24);
            if (isFinite(Number(s.lt.market)) && Number(s.lt.market) > 0) state.lt.market = Math.max(100, Math.round(Number(s.lt.market)));
            if (isFinite(Number(s.lt.bid)) && Number(s.lt.bid) > 0) state.lt.bid = Math.max(100, Math.round(Number(s.lt.bid)));
            if (isFinite(Number(s.lt.costs)) && Number(s.lt.costs) >= 0) state.lt.costs = Math.round(Number(s.lt.costs));
            if (isFinite(Number(s.lt.loan)) && Number(s.lt.loan) >= 0) state.lt.loan = Math.round(Number(s.lt.loan));
            if (isFinite(Number(s.lt.rate)) && Number(s.lt.rate) >= 0) state.lt.rate = Number(s.lt.rate);
            if (isFinite(Number(s.lt.pop))) state.lt.pop = Math.max(-2, Math.min(2, Number(s.lt.pop)));
            if (isFinite(Number(s.lt.policyFine))) state.lt.policyFine = Math.max(-50, Math.min(50, Math.round(Number(s.lt.policyFine))));
            if (ltPolicy(s.lt.policy)) state.lt.policy = s.lt.policy;
          }
          if (s.cycleYear >= 2006 && s.cycleYear <= 2026) state.cycleYear = Math.round(s.cycleYear);
          if (s.compare && Array.isArray(s.compare.r) && s.compare.r.length === 3) {
            state.compare.asset = ['apt', 'land', 'com'].indexOf(s.compare.asset) >= 0 ? s.compare.asset : 'apt';
            state.compare.r = s.compare.r.map(function (id) { return regionById(id).id; });
          }
          state.stress = s.stress && stressById(s.stress) ? s.stress : null;
          saveNow(); renderAll();
          toast('백업을 복원했습니다');
        } catch (err) { toast('복원 실패: ' + (err && err.message ? err.message : 'JSON 파일을 확인해 주세요')); }
        e.target.value = '';
      };
      reader.onerror = function () { toast('파일을 읽지 못했습니다.'); e.target.value = ''; };
      reader.readAsText(f);
    });
  }

  /* ============================================================
     13. 초기화 + 서비스워커
     ============================================================ */
  function init() {
    state = loadState();
    bindEvents();
    renderAll();
    saveState();
    // 서비스워커 등록 (오프라인 셸 캐시 siseforecast-shell-v1.1.0)
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').catch(function () { /* 오프라인 미지원 환경 무시 */ });
      });
    }
    // 테스트·진단용 공개 핸들 (민감 정보 없음)
    window.__SISEFORECAST__ = {
      version: EO.VERSION,
      compute: compute,
      getState: function () { return JSON.parse(JSON.stringify(state)); },
      getContext: function () {
        var reg = regionById(state.regionId), asset = assetById(state.asset);
        return {
          regionId: state.regionId, regionName: reg.name, sidoName: reg.sidoName, sidoShort: reg.sidoShort,
          displayName: regionDisplayName(reg), detailLabel: state.detailLabel || '', customRegion: state.customRegion || '',
          asset: state.asset, assetName: asset.name, tab: state.tab, fs: state.fs
        };
      },
      setTab: setTab,
      setRegion: setRegion,
      setRegionDetail: setRegionDetail,
      regionById: regionById,
      esc: esc,
      toast: toast
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
