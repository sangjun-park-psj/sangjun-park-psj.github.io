/* =====================================================================
   부동산 가격 레이더 v2.0 — 비아파트 땅값·건물값 분리 추정 + 오차 범위 공개 + 상속·증여 모의 (아이템 36-1)
   · 100% 브라우저 안에서 동작 · 외부 요청 0건 · 참고용 추정(감정평가 아님)
   ===================================================================== */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var PY = 3.305785;
  var KEY = 'siseforecast_nonapt_v1';
  var EO = window.EO || {};

  var TYPES = {
    commercial: { name: '상가 (근린·상업)', gongsi: 1200000, rebuild: 1900000, rent: 400, vac: 8 },
    lodging: { name: '숙박 (모텔·호텔·펜션)', gongsi: 500000, rebuild: 2300000, rent: 500, vac: 30 },
    warehouse: { name: '창고', gongsi: 350000, rebuild: 900000, rent: 200, vac: 5 },
    factory: { name: '공장', gongsi: 300000, rebuild: 1200000, rent: 250, vac: 5 },
    land: { name: '토지 (나대지)', gongsi: 250000, rebuild: 0, rent: 0, vac: 0 }
  };
  var STRUCTS = { rc: { name: '철근콘크리트', life: 50 }, steel: { name: '철골', life: 40 }, panel: { name: '조립식 판넬', life: 25 }, wood: { name: '목구조', life: 30 } };
  var REL = { spouse: { label: '배우자', ded: 600000000 }, child: { label: '성인 자녀', ded: 50000000 }, minor: { label: '미성년 자녀', ded: 20000000 }, other: { label: '기타', ded: 10000000 } };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function nf(v, d) { var x = Number(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(x) ? x : (d || 0); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function fmtWon(v) { if (!isFinite(v)) return '—'; var r = Math.round(v); if (Math.abs(r) >= 100000000) return (r / 100000000).toFixed(2) + '억원'; if (Math.abs(r) >= 10000) return Math.round(r / 10000).toLocaleString('ko-KR') + '만원'; return r.toLocaleString('ko-KR') + '원'; }
  function fmtMan(v) { if (!isFinite(v)) return '—'; if (Math.abs(v) >= 10000) return (v / 10000).toFixed(2) + '억원'; return Math.round(v).toLocaleString('ko-KR') + '만원'; }
  function fmtNum(v, d) { if (!isFinite(v)) return '—'; return Number(v).toLocaleString('ko-KR', { maximumFractionDigits: d == null ? 0 : d, minimumFractionDigits: d == null ? 0 : d }); }
  function today() { var d = new Date(); var p = function (x) { return (x < 10 ? '0' : '') + x; }; return d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); }
  function dateStamp() { var d = new Date(); var p = function (x) { return (x < 10 ? '0' : '') + x; }; return '' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()); }
  function toast(msg) { var t = $('toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 2400); }
  function lsGet() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function lsSet(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }

  function curRegion() {
    try {
      var st = window.__SISEFORECAST__ && window.__SISEFORECAST__.getState ? window.__SISEFORECAST__.getState() : null;
      if (!st || !st.regionId || !EO.REGIONS) return null;
      for (var i = 0; i < EO.REGIONS.length; i++) if (EO.REGIONS[i].id === st.regionId) return EO.REGIONS[i];
    } catch (e) {}
    return null;
  }
  function regionFactor(reg) { return reg ? clamp((reg.market || 50000) / 50000, 0.4, 2.2) : 1; }

  function bracketTax(base) {
    if (!(base > 0)) return 0;
    var br = [[100000000, 0.10, 0], [500000000, 0.20, 10000000], [1000000000, 0.30, 60000000], [3000000000, 0.40, 160000000], [5000000000, 0.50, 360000000], [Infinity, 0.60, 660000000]];
    for (var i = 0; i < br.length; i++) if (base <= br[i][0]) return Math.max(0, base * br[i][1] - br[i][2]);
    return 0;
  }

  function estimate() {
    var type = $('naType').value, T = TYPES[type] || TYPES.commercial;
    var landArea = Math.max(0, nf($('naLandArea').value, 0));
    var bldgArea = Math.max(0, nf($('naBldgArea').value, 0));
    var age = Math.max(0, nf($('naAge').value, 0));
    var st = STRUCTS[$('naStruct').value] || STRUCTS.rc;
    var gongsi = Math.max(0, nf($('naGongsi').value, 0));
    var reflect = clamp(nf($('naReflect').value, 150), 50, 300) / 100;
    var rebuild = Math.max(0, nf($('naRebuild').value, 0));
    var rentMan = Math.max(0, nf($('naRent').value, 0));
    var vac = clamp(nf($('naVac').value, 0), 0, 90);

    var remaining = clamp(1 - (age / st.life) * 0.9, 0.10, 1);
    var landVal = landArea * gongsi * reflect;              /* 원 */
    var bldgVal = bldgArea * rebuild * remaining;           /* 원 */
    var total = landVal + bldgVal;
    var landShare = total > 0 ? landVal / total : 0;
    var band = total > 0 ? ((landVal * 0.18 + bldgVal * 0.15) / total) : 0;   /* 토지 ±18% · 건물 ±15% 가중 */
    var lo = total * (1 - band), hi = total * (1 + band);
    var annual = rentMan * 12 * (1 - vac / 100) * 10000;    /* 원 */
    var yieldPct = total > 0 ? annual / total * 100 : 0;
    var perLand = landArea > 0 ? total / landArea : 0;
    var perBldg = bldgArea > 0 ? total / bldgArea : 0;
    return { type: type, T: T, landArea: landArea, bldgArea: bldgArea, age: age, st: st, gongsi: gongsi, reflect: reflect, rebuild: rebuild, rentMan: rentMan, vac: vac,
      remaining: remaining, landVal: landVal, bldgVal: bldgVal, total: total, landShare: landShare, band: band, lo: lo, hi: hi, annual: annual, yieldPct: yieldPct, perLand: perLand, perBldg: perBldg };
  }

  function taxCalc(E) {
    var baseMan = nf($('naTaxBase').value, 0);
    var base = baseMan > 0 ? baseMan * 10000 : E.total;
    var rel = REL[$('naGiftRel').value] || REL.child;
    var prior = Math.max(0, nf($('naPriorGift').value, 0)) * 10000;
    var giftTaxable = Math.max(0, (base + prior) - rel.ded);
    var giftRaw = bracketTax(giftTaxable);
    var giftAfter = giftRaw * 0.97;   /* 신고세액공제 3% 가정 */
    var spouse = $('naSpouse').checked;
    var kids = Math.max(0, Math.floor(nf($('naChildren').value, 0)));
    var personal = Math.max(500000000, 200000000 + kids * 50000000);
    var spouseDed = spouse ? 500000000 : 0;
    var inheritDed = personal + spouseDed;
    var inheritTaxable = Math.max(0, base - inheritDed);
    var inheritTax = bracketTax(inheritTaxable);
    return { base: base, rel: rel, prior: prior, giftDed: rel.ded, giftTaxable: giftTaxable, giftRaw: giftRaw, giftAfter: giftAfter,
      spouse: spouse, kids: kids, personal: personal, spouseDed: spouseDed, inheritDed: inheritDed, inheritTaxable: inheritTaxable, inheritTax: inheritTax };
  }

  var lastE = null, lastT = null;

  function render() {
    if (!$('naKpis')) return;
    var E = estimate(), T = taxCalc(E), reg = curRegion();
    lastE = E; lastT = T;
    if ($('naLandPyeong')) $('naLandPyeong').textContent = '= ' + fmtNum(E.landArea / PY, 1) + '평';
    if ($('naBldgPyeong')) $('naBldgPyeong').textContent = '= ' + fmtNum(E.bldgArea / PY, 1) + '평 · ㎡당 ' + fmtWon(E.perBldg) + '/㎡';
    if ($('naRemainNote')) $('naRemainNote').textContent = E.st.name + ' 내용연수 ' + E.st.life + '년 · 잔존율 ' + Math.round(E.remaining * 100) + '%';
    if ($('naRegionChip')) $('naRegionChip').textContent = reg ? (reg.sidoShort + ' ' + reg.name) : '권역 미선택';
    if ($('naRegionNote')) $('naRegionNote').textContent = reg ? ('권역 시세 참고 배수 ×' + regionFactor(reg).toFixed(2)) : '상단에서 권역을 선택하면 예시값을 불러올 수 있습니다.';

    $('naKpis').innerHTML =
      '<div class="na-kpi land"><span>토지(땅값) 평가액</span><strong>' + esc(fmtWon(E.landVal)) + '</strong><em>대지 ' + fmtNum(E.landArea) + '㎡ × 공시지가 ' + fmtNum(E.gongsi) + '원 × 반영률 ' + Math.round(E.reflect * 100) + '%</em></div>' +
      '<div class="na-kpi bldg"><span>건물 평가액 (감가 반영)</span><strong>' + esc(fmtWon(E.bldgVal)) + '</strong><em>연면적 ' + fmtNum(E.bldgArea) + '㎡ × 재조달 ' + fmtNum(E.rebuild) + '원 × 잔존율 ' + Math.round(E.remaining * 100) + '%</em></div>' +
      '<div class="na-kpi"><span>추정 시세 합계</span><strong>' + esc(fmtWon(E.total)) + '</strong><em>토지 ' + Math.round(E.landShare * 100) + '% · 건물 ' + Math.round((1 - E.landShare) * 100) + '%</em></div>' +
      '<div class="na-kpi"><span>오차 범위 (공개)</span><strong>± ' + (E.band * 100).toFixed(1) + '%</strong><em>' + esc(fmtWon(E.lo)) + ' ~ ' + esc(fmtWon(E.hi)) + '</em></div>' +
      '<div class="na-kpi"><span>임대 수익률 (참고)</span><strong>' + E.yieldPct.toFixed(2) + '%</strong><em>' + esc(fmtMan(E.annual / 10000)) + '/년 (월 ' + fmtNum(E.rentMan) + '만원 · 공실 ' + E.vac + '%)</em></div>' +
      '<div class="na-kpi"><span>대지 ㎡당 단가</span><strong>' + esc(fmtWon(E.perLand)) + '</strong><em>' + esc(fmtWon(E.total / PY / (E.landArea / PY || 1))) + '/평 환산</em></div>';

    $('naBar').innerHTML = '<div class="na-bar-row"><span>토지 ' + Math.round(E.landShare * 100) + '%</span><span>건물 ' + Math.round((1 - E.landShare) * 100) + '%</span></div>' +
      '<div class="na-bar-track"><i class="na-bar-land" style="width:' + (E.landShare * 100).toFixed(1) + '%"></i><i class="na-bar-bldg" style="width:' + ((1 - E.landShare) * 100).toFixed(1) + '%"></i></div>' +
      '<div class="na-range">추정 시세 <b>' + esc(fmtWon(E.total)) + '</b> — 오차 범위 <b>' + esc(fmtWon(E.lo)) + ' ~ ' + esc(fmtWon(E.hi)) + '</b> (±' + (E.band * 100).toFixed(1) + '%)</div>';

    $('naTable').innerHTML = '<table class="eo-table na-tbl"><thead><tr><th>구분</th><th>산정 근거</th><th>금액</th></tr></thead><tbody>' +
      '<tr><td><b>토지</b></td><td>대지면적 ' + fmtNum(E.landArea, 1) + '㎡ × 공시지가 ' + fmtNum(E.gongsi) + '원/㎡ × 시세 반영률 ' + Math.round(E.reflect * 100) + '%</td><td><b>' + esc(fmtWon(E.landVal)) + '</b></td></tr>' +
      '<tr><td><b>건물</b></td><td>연면적 ' + fmtNum(E.bldgArea, 1) + '㎡ × 재조달 단가 ' + fmtNum(E.rebuild) + '원/㎡ × 잔존율 ' + Math.round(E.remaining * 100) + '% (' + E.st.name + ' ' + E.age + '년 경과)</td><td><b>' + esc(fmtWon(E.bldgVal)) + '</b></td></tr>' +
      '<tr><td><b>합계</b></td><td>토지 + 건물 (감정평가·실거래 아님 · 참고 추정)</td><td><b>' + esc(fmtWon(E.total)) + '</b></td></tr>' +
      '<tr><td>오차 범위</td><td>토지 ±18% · 건물 ±15% 가중 → ±' + (E.band * 100).toFixed(1) + '%</td><td>' + esc(fmtWon(E.lo)) + ' ~ ' + esc(fmtWon(E.hi)) + '</td></tr></tbody></table>';
    $('naErrorNote').textContent = '* 오차 폭은 공시지가·재조달 단가·잔존율의 불확실성을 가정한 예시 밴드입니다. 거래 사례가 적거나 특수 입지(모퉁이·이면도로·형상·지하)이면 오차가 더 커질 수 있습니다.';

    /* 과세가액 자동 반영: 사용자가 직접 고치지 않은 경우만 */
    var tb = $('naTaxBase');
    if (document.activeElement !== tb) {
      var cur = Math.round(E.total / 10000);
      if (tb.getAttribute('data-auto') !== '0' || !tb.value) { tb.value = cur; }
    }
    T = taxCalc(E); lastT = T;

    var giftWin = T.giftAfter <= T.inheritTax;
    $('naTaxResult').innerHTML =
      '<div class="na-tax-card' + (giftWin ? ' win' : '') + '"><h4>🎁 증여세 모의 (관계: ' + esc(T.rel.label) + ')</h4>' +
      '<div class="na-tax-big">' + esc(fmtWon(T.giftAfter)) + '</div><div class="fine">산출세액 ' + esc(fmtWon(T.giftRaw)) + ' · 신고세액공제 3% 반영</div>' +
      '<dl><dt>과세가액 (시세 + 사전증여)</dt><dd>' + esc(fmtWon(T.base + T.prior)) + '</dd>' +
      '<dt>증여재산공제 (10년 합산)</dt><dd class="neg">− ' + esc(fmtWon(T.giftDed)) + '</dd>' +
      '<dt>과세표준</dt><dd>' + esc(fmtWon(T.giftTaxable)) + '</dd>' +
      '<dt>세율 구간</dt><dd>' + esc(T.giftTaxable <= 0 ? '과세 없음' : T.giftTaxable <= 100000000 ? '10%' : T.giftTaxable <= 500000000 ? '20%' : T.giftTaxable <= 1000000000 ? '30%' : T.giftTaxable <= 3000000000 ? '40%' : T.giftTaxable <= 5000000000 ? '50%' : '60%') + '</dd></dl></div>' +
      '<div class="na-tax-card' + (!giftWin ? ' win' : '') + '"><h4>🕯️ 상속세 모의 (배우자 ' + (T.spouse ? '있음' : '없음') + ' · 자녀 ' + T.kids + '명)</h4>' +
      '<div class="na-tax-big">' + esc(fmtWon(T.inheritTax)) + '</div><div class="fine">참고 개략 (감면·특례 미반영)</div>' +
      '<dl><dt>상속재산가액</dt><dd>' + esc(fmtWon(T.base)) + '</dd>' +
      '<dt>배우자 공제 (최소 5억 가정)</dt><dd class="neg">− ' + esc(fmtWon(T.spouseDed)) + '</dd>' +
      '<dt>일괄·인적공제</dt><dd class="neg">− ' + esc(fmtWon(T.personal)) + '</dd>' +
      '<dt>과세표준</dt><dd>' + esc(fmtWon(T.inheritTaxable)) + '</dd>' +
      '<dt>세율 구간</dt><dd>' + esc(T.inheritTaxable <= 0 ? '과세 없음' : T.inheritTaxable <= 100000000 ? '10%' : T.inheritTaxable <= 500000000 ? '20%' : T.inheritTaxable <= 1000000000 ? '30%' : T.inheritTaxable <= 3000000000 ? '40%' : T.inheritTaxable <= 5000000000 ? '50%' : '60%') + '</dd></dl></div>';
    var diff = T.inheritTax - T.giftAfter;
    var diffEl = document.getElementById('naTaxDiff');
    if (!diffEl) { diffEl = document.createElement('div'); diffEl.id = 'naTaxDiff'; diffEl.className = 'na-diff'; $('naTaxResult').parentNode.insertBefore(diffEl, $('naTaxResult').nextSibling); }
    diffEl.textContent = diff > 0
      ? '현재 가정에서는 증여세(' + fmtWon(T.giftAfter) + ')가 상속세(' + fmtWon(T.inheritTax) + ')보다 약 ' + fmtWon(diff) + ' 적습니다. 단, 10년 내 사전증여 합산·증여 후 상속 시 합산 과세·세대생략 등은 별도 확인이 필요합니다.'
      : '현재 가정에서는 상속세(' + fmtWon(T.inheritTax) + ')가 증여세(' + fmtWon(T.giftAfter) + ')보다 약 ' + fmtWon(-diff) + ' 적습니다. 배우자 공제·일괄공제 한도와 실제 상속분은 공식 기준 확인이 필요합니다.';
  }

  function save() {
    lsSet({ type: $('naType').value, struct: $('naStruct').value, landArea: $('naLandArea').value, bldgArea: $('naBldgArea').value, age: $('naAge').value,
      gongsi: $('naGongsi').value, reflect: $('naReflect').value, rebuild: $('naRebuild').value, rent: $('naRent').value, vac: $('naVac').value,
      giftRel: $('naGiftRel').value, prior: $('naPriorGift').value, spouse: $('naSpouse').checked, children: $('naChildren').value });
  }
  function load() {
    var s = lsGet(); if (!s) { applyRegionDefaults(true); return; }
    if (s.type && TYPES[s.type]) $('naType').value = s.type;
    if (s.struct && STRUCTS[s.struct]) $('naStruct').value = s.struct;
    ['landArea', 'bldgArea', 'age', 'gongsi', 'reflect', 'rebuild', 'rent', 'vac', 'giftRel', 'prior', 'children'].forEach(function (k) {
      var map = { landArea: 'naLandArea', bldgArea: 'naBldgArea', age: 'naAge', gongsi: 'naGongsi', reflect: 'naReflect', rebuild: 'naRebuild', rent: 'naRent', vac: 'naVac', giftRel: 'naGiftRel', prior: 'naPriorGift', children: 'naChildren' };
      if (s[k] != null && $(map[k])) $(map[k]).value = s[k];
    });
    if (typeof s.spouse === 'boolean') $('naSpouse').checked = s.spouse;
  }
  function applyRegionDefaults(silent) {
    var reg = curRegion(), f = regionFactor(reg);
    var T = TYPES[$('naType').value] || TYPES.commercial;
    $('naGongsi').value = Math.round(T.gongsi * f / 10000) * 10000;
    $('naRebuild').value = Math.round(T.rebuild * clamp(0.85 + 0.15 * f, 0.85, 1.15) / 10000) * 10000;
    $('naRent').value = Math.round(T.rent * clamp(0.7 + 0.3 * f, 0.7, 1.3));
    $('naVac').value = T.vac;
    $('naTaxBase').setAttribute('data-auto', '1');
    if (!silent) toast((reg ? reg.sidoShort + ' ' + reg.name : '전국 기준') + ' 예시값을 불러왔습니다 — 실제 공시지가·단가로 꼭 바꿔 넣으세요.');
  }

  function reportText() {
    var E = lastE || estimate(), T = lastT || taxCalc(E);
    var L = [];
    L.push('【부동산 가격 레이더 v2.0 · 비아파트 땅값·건물값 분리 추정 + 상속·증여 모의】');
    L.push('작성: ' + today());
    L.push('유형: ' + E.T.name + ' · 구조 ' + E.st.name + ' · 경과 ' + E.age + '년');
    L.push('대지 ' + fmtNum(E.landArea, 1) + '㎡ / 건물 연면적 ' + fmtNum(E.bldgArea, 1) + '㎡');
    L.push('토지 평가액: ' + fmtWon(E.landVal) + ' (공시지가 ' + fmtNum(E.gongsi) + '원/㎡ × 반영률 ' + Math.round(E.reflect * 100) + '%)');
    L.push('건물 평가액: ' + fmtWon(E.bldgVal) + ' (재조달 ' + fmtNum(E.rebuild) + '원/㎡ × 잔존율 ' + Math.round(E.remaining * 100) + '%)');
    L.push('추정 시세 합계: ' + fmtWon(E.total) + ' · 오차 범위 ±' + (E.band * 100).toFixed(1) + '% (' + fmtWon(E.lo) + ' ~ ' + fmtWon(E.hi) + ')');
    L.push('임대 수익률(참고): ' + E.yieldPct.toFixed(2) + '% (연 ' + fmtMan(E.annual / 10000) + ', 월 ' + fmtNum(E.rentMan) + '만원 · 공실 ' + E.vac + '%)');
    L.push('');
    L.push('— 상속·증여 모의 (개략) —');
    L.push('과세가액 기준: ' + fmtWon(T.base) + ' · 증여 관계: ' + T.rel.label + ' · 10년 내 사전증여: ' + fmtWon(T.prior));
    L.push('증여세: 과세표준 ' + fmtWon(T.giftTaxable) + ' → 산출세액 ' + fmtWon(T.giftRaw) + ' → 신고세액공제 3% 후 ' + fmtWon(T.giftAfter));
    L.push('상속세: 배우자 ' + (T.spouse ? '있음' : '없음') + ' · 자녀 ' + T.kids + '명 → 공제 ' + fmtWon(T.inheritDed) + ' → 과세표준 ' + fmtWon(T.inheritTaxable) + ' → ' + fmtWon(T.inheritTax));
    L.push('');
    L.push('※ 예시·입력값 기반 참고 추정이며 감정평가·세무 자문이 아닙니다. 실제 세액·공제 한도·과세 기준은 공식 공고·세무 전문가 확인이 필요합니다.');
    L.push('부동산 가격 레이더 v2.0 · ' + location.href.split('#')[0]);
    return L.join('\n');
  }

  function reportHtml() {
    var E = lastE || estimate(), T = lastT || taxCalc(E);
    return '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>부동산 가격 레이더 v2.0 — 비아파트 가치 분리 추정 리포트</title>' +
      '<style>@page{size:A4;margin:14mm}*{box-sizing:border-box}body{margin:0;background:#f4f6ff;color:#1e1b4b;font-family:"Pretendard","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",system-ui,sans-serif;font-size:10.5pt;line-height:1.55}' +
      '.sheet{max-width:190mm;margin:0 auto;background:#fff;padding:14mm 13mm 12mm;border-radius:6px}.top{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #4f46e5;padding-bottom:8px;margin-bottom:12px}.top h1{margin:0;font-size:16pt;color:#312e81}.top .sub{font-size:8.5pt;color:#6b7280}' +
      'h2{font-size:11pt;color:#3730a3;margin:14px 0 6px;padding-left:8px;border-left:4px solid #8b5cf6}table{width:100%;border-collapse:collapse;font-size:9.5pt}th,td{border:1px solid #e5e7eb;padding:5px 8px;text-align:left;vertical-align:top}th{background:#eef2ff;color:#4b5563}' +
      '.kpi{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0}.kpi div{border:1px solid #e5e7eb;border-radius:8px;padding:6px 8px}.kpi span{display:block;font-size:8pt;color:#6b7280}.kpi b{font-size:11pt;color:#312e81}' +
      '.notice{margin-top:14px;padding:10px 12px;border:1px solid #fde68a;background:#fffbeb;border-radius:8px;font-size:8.8pt;color:#78350f;line-height:1.6}.foot{margin-top:12px;padding-top:8px;border-top:1px solid #e5e7eb;font-size:8pt;color:#6b7280}@media print{body{background:#fff}.sheet{padding:0}}</style></head><body><div class="sheet">' +
      '<div class="top"><div><h1>부동산 가격 레이더 v2.0 · 비아파트 땅값·건물값 분리 추정</h1><div class="sub">상가·숙박·창고·공장·토지 — 오차 범위 공개 + 상속·증여 모의</div></div><div class="sub">' + esc(today()) + '</div></div>' +
      '<h2>추정 결과</h2><div class="kpi"><div><span>토지(땅값)</span><b>' + fmtWon(E.landVal) + '</b></div><div><span>건물(감가 반영)</span><b>' + fmtWon(E.bldgVal) + '</b></div><div><span>추정 시세 합계</span><b>' + fmtWon(E.total) + '</b></div>' +
      '<div><span>오차 범위</span><b>±' + (E.band * 100).toFixed(1) + '%</b></div><div><span>범위</span><b>' + fmtWon(E.lo) + ' ~ ' + fmtWon(E.hi) + '</b></div><div><span>임대 수익률</span><b>' + E.yieldPct.toFixed(2) + '%</b></div></div>' +
      '<h2>산정 근거</h2><table><tr><th>구분</th><th>근거</th><th>금액</th></tr>' +
      '<tr><td>토지</td><td>대지 ' + fmtNum(E.landArea, 1) + '㎡ × 공시지가 ' + fmtNum(E.gongsi) + '원/㎡ × 반영률 ' + Math.round(E.reflect * 100) + '%</td><td>' + fmtWon(E.landVal) + '</td></tr>' +
      '<tr><td>건물</td><td>연면적 ' + fmtNum(E.bldgArea, 1) + '㎡ × 재조달 ' + fmtNum(E.rebuild) + '원/㎡ × 잔존율 ' + Math.round(E.remaining * 100) + '% (' + esc(E.st.name + ' ' + E.age + '년') + ')</td><td>' + fmtWon(E.bldgVal) + '</td></tr>' +
      '<tr><td>합계</td><td>토지 + 건물</td><td><b>' + fmtWon(E.total) + '</b></td></tr></table>' +
      '<h2>상속·증여 모의 (개략)</h2><table><tr><th>구분</th><th>과세표준</th><th>예상 세액</th></tr>' +
      '<tr><td>증여세 (' + esc(T.rel.label) + ')</td><td>' + fmtWon(T.giftTaxable) + '</td><td><b>' + fmtWon(T.giftAfter) + '</b></td></tr>' +
      '<tr><td>상속세 (배우자 ' + (T.spouse ? '있음' : '없음') + ' · 자녀 ' + T.kids + '명)</td><td>' + fmtWon(T.inheritTaxable) + '</td><td><b>' + fmtWon(T.inheritTax) + '</b></td></tr></table>' +
      '<div class="notice"><b>참고용 안내 —</b> 이 리포트는 입력값과 예시 단가를 바탕으로 한 참고 추정이며 감정평가·세무 자문이 아닙니다. 공시지가·실거래가·재조달 단가는 공공 원천에서 직접 확인하시고, 세액·공제 한도·과세 기준은 공식 세법과 세무 전문가 확인이 필요합니다.</div>' +
      '<div class="foot">부동산 가격 레이더 v2.0 (구 부동산 시세 예보) · 모든 계산은 브라우저 안에서만 처리 · 인쇄: Ctrl+P → A4</div></div></body></html>';
  }

  function copyText(text) {
    var ok = false;
    try { var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', 'readonly'); ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0'; document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); document.body.removeChild(ta); } catch (e) { ok = false; }
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(function () { toast('요약을 복사했습니다.'); }, function () { toast(ok ? '요약을 복사했습니다.' : '복사가 제한되었습니다.'); }); }
    else toast(ok ? '요약을 복사했습니다.' : '복사가 제한되었습니다.');
  }
  function download(html) {
    try {
      var blob = new Blob([html], { type: 'text/html;charset=utf-8' }); var url = URL.createObjectURL(blob);
      var a = document.createElement('a'); a.href = url; a.download = '부동산시세예보_비아파트분리추정_' + dateStamp() + '.html'; a.style.display = 'none';
      document.body.appendChild(a); a.click(); setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 800);
      toast('A4 리포트 HTML을 저장했습니다.');
    } catch (e) { toast('파일을 저장하지 못했습니다.'); }
  }

  var BIND_IDS = ['naType', 'naStruct', 'naLandArea', 'naBldgArea', 'naAge', 'naGongsi', 'naReflect', 'naRebuild', 'naRent', 'naVac', 'naTaxBase', 'naGiftRel', 'naPriorGift', 'naSpouse', 'naChildren'];

  function boot() {
    if (!$('naKpis')) return;
    load();
    render();
    BIND_IDS.forEach(function (id) {
      var el = $(id); if (!el) return;
      el.addEventListener('input', function () {
        if (id === 'naTaxBase') el.setAttribute('data-auto', '0');
        if (id === 'naType') { applyRegionDefaults(true); }
        save(); render();
      });
      el.addEventListener('change', function () {
        if (id === 'naTaxBase') el.setAttribute('data-auto', '0');
        if (id === 'naType') applyRegionDefaults(false);
        save(); render();
      });
    });
    $('naLoadRegion').addEventListener('click', function () { applyRegionDefaults(false); save(); render(); });
    $('naCalcBtn').addEventListener('click', function () { save(); render(); toast('땅값·건물값을 다시 추정했습니다.'); });
    $('naCopyBtn').addEventListener('click', function () { copyText(reportText()); });
    $('naPrintBtn').addEventListener('click', function () { download(reportHtml()); });

    /* 탭 진입 시마다 최신 권역 반영 */
    var tb = $('tabbar');
    if (tb) tb.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-tab]') : null;
      if (b && b.getAttribute('data-tab') === 'nonapt') setTimeout(render, 0);
    });
    /* 헤더 아이콘 자리 */
    ['naHeadIc', 'naInputIc', 'naResultIc', 'naTaxIc'].forEach(function (id, i) { var el = $(id); if (el) el.textContent = ['🏢', '✏️', '📊', '🧾'][i]; });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.__SISEFORECAST_NONAPT__ = { estimate: estimate, tax: taxCalc, reportText: reportText };
})();
