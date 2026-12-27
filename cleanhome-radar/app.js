/* 위장임차인 판별기 — app.js */
(function () {
  'use strict';
  var DATA = window.CH_DATA;
  var ENG = window.CHA_ENGINE;
  var BASE_DATE = '2026-12-26';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ================= PRO 잠금 게이트 (gate.js) ================= */
  function gateApi() { return window.CleanGate || null; }
  function gateUnlocked() { var g = gateApi(); return !!(g && g.isUnlocked && g.isUnlocked()); }
  function openGate() { var g = gateApi(); if (g && g.open) g.open(); }
  var FREE_IDS = ['2398623', '2406545'];   /* 기일 임박순 상위 2건 — 무료 맛보기 */
  function isFreePreview(x) { return FREE_IDS.indexOf(String(x.id)) >= 0; }
  function itemLocked(x) { return !gateUnlocked() && !isFreePreview(x); }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function wonShort(w) {
    w = Number(w) || 0;
    var eok = Math.floor(w / 100000000), man = Math.round((w % 100000000) / 10000);
    if (eok > 0 && man > 0) return eok + '억 ' + man.toLocaleString('ko-KR') + '만 원';
    if (eok > 0) return eok + '억 원';
    return man.toLocaleString('ko-KR') + '만 원';
  }
  function manShort(man) { // 만원 단위 숫자 → 표기
    man = Number(man) || 0;
    if (man >= 10000) return Math.floor(man / 10000) + '억 ' + (man % 10000 ? (man % 10000).toLocaleString('ko-KR') + '만' : '') + ' 원';
    return man.toLocaleString('ko-KR') + '만 원';
  }
  function daysFromBase(dateStr) {
    var a = new Date(BASE_DATE + 'T00:00:00'), b = new Date(dateStr + 'T00:00:00');
    return Math.round((b - a) / 86400000);
  }
  function ddayLabel(dateStr) {
    var d = daysFromBase(dateStr);
    if (d === 0) return '오늘(D-DAY)';
    return d > 0 ? 'D-' + d : '기일경과(' + d + ')';
  }
  function toast(msg) {
    var t = $('#toast'); if (!t) return;
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast._tm); toast._tm = setTimeout(function () { t.hidden = true; }, 2600);
  }

  /* ================= 탭 ================= */
  var VIEWS = { radar: ['tabRadar', 'viewRadar'], analyzer: ['tabAnalyzer', 'viewAnalyzer'], market: ['tabMarket', 'viewMarket'], vacant: ['tabVacant', 'viewVacant'], guide: ['tabGuide', 'viewGuide'], lectures: ['tabLectures', 'viewLectures'] };
  function switchTab(key, push) {
    Object.keys(VIEWS).forEach(function (k) {
      var btn = document.getElementById(VIEWS[k][0]), view = document.getElementById(VIEWS[k][1]);
      var on = (k === key);
      if (btn) { btn.classList.toggle('is-active', on); btn.setAttribute('aria-selected', on ? 'true' : 'false'); }
      if (view) view.classList.toggle('is-active', on);
    });
    document.body.setAttribute('data-tab', key);
    if (push !== false) { try { history.replaceState(null, '', '#' + key); } catch (e) {} }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
  Object.keys(VIEWS).forEach(function (k) {
    var btn = document.getElementById(VIEWS[k][0]);
    if (btn) btn.addEventListener('click', function () { switchTab(k); });
  });

  /* ================= 레이더 ================= */
  var state = { type: 'all', region: 'all', price: 'all', sort: 'date' };

  function allItems() { return (DATA && DATA.items) || []; }
  function findItem(tid) { return allItems().filter(function (x) { return String(x.id) === String(tid); })[0]; }

  function renderStats() {
    var items = allItems();
    var a = items.filter(function (x) { return x.type === 'A'; }).length;
    var b = items.filter(function (x) { return x.type === 'B'; }).length;
    var regions = {}; items.forEach(function (x) { regions[x.region] = 1; });
    var disc = items.map(function (x) { return x.discountPct || 0; });
    var avg = disc.reduce(function (s, v) { return s + v; }, 0) / (disc.length || 1);
    var next = items.slice().sort(function (x, y) { return x.bidDate < y.bidDate ? -1 : 1; })[0];
    var el = $('#statsRow');
    el.innerHTML =
      '<div class="stat"><div class="k">전체 실매물</div><div class="v">' + items.length + '건</div><div class="s">임차인 점검 ' + a + ' · 빈집 검토 ' + b + '</div></div>' +
      '<div class="stat"><div class="k">전국 권역</div><div class="v">' + Object.keys(regions).length + '개</div><div class="s">' + Object.keys(regions).join(' · ') + '</div></div>' +
      '<div class="stat"><div class="k">평균 할인율</div><div class="v">' + avg.toFixed(1) + '%</div><div class="s">감정가 대비 최저가</div></div>' +
      '<div class="stat"><div class="k">가장 임박한 기일</div><div class="v">' + (next ? ddayLabel(next.bidDate) : '-') + '</div><div class="s">' + (next ? next.bidDate + ' · ' + esc(next.addrShort) : '') + '</div></div>';
  }

  function initRegionFilter() {
    var sel = $('#fRegion'); if (!sel) return;
    var regions = []; allItems().forEach(function (x) { if (regions.indexOf(x.region) < 0) regions.push(x.region); });
    regions.forEach(function (r) { var o = document.createElement('option'); o.value = r; o.textContent = r; sel.appendChild(o); });
  }

  function matchPrice(x, p) {
    var m = x.minBid || 0;
    if (p === 'p1') return m <= 50000000;
    if (p === 'p2') return m > 50000000 && m <= 80000000;
    if (p === 'p3') return m > 80000000 && m <= 100000000;
    if (p === 'p4') return m > 100000000;
    return true;
  }

  function renderRadar() {
    var items = allItems().slice();
    items = items.filter(function (x) {
      if (state.type !== 'all' && x.type !== state.type) return false;
      if (state.region !== 'all' && x.region !== state.region) return false;
      return matchPrice(x, state.price);
    });
    if (state.sort === 'date') items.sort(function (a, b) { return a.bidDate < b.bidDate ? -1 : a.bidDate > b.bidDate ? 1 : 0; });
    if (state.sort === 'discount') items.sort(function (a, b) { return (b.discountPct || 0) - (a.discountPct || 0); });
    if (state.sort === 'price') items.sort(function (a, b) { return (a.minBid || 0) - (b.minBid || 0); });

    var cnt = $('#radarCount');
    if (cnt) cnt.textContent = '표시 ' + items.length + '건 / 전체 ' + allItems().length + '건' + (gateUnlocked() ? ' · 잠금 해제' : ' · 무료 맛보기 ' + FREE_IDS.length + '건 · 잠금 ' + (allItems().length - FREE_IDS.length) + '건');
    var grid = $('#cardGrid');
    if (!items.length) { grid.innerHTML = '<div class="empty">조건에 맞는 물건이 없습니다. 필터를 조정해 보세요.</div>'; return; }
    grid.innerHTML = items.map(function (x) {
      if (itemLocked(x)) return lockedCardHtml(x);
      var d = daysFromBase(x.bidDate);
      var cls = x.type === 'A' ? 'type-A' : 'type-B';
      var bcls = x.type === 'A' ? 'badge-A' : 'badge-B';
      var checks = (x.checks || []).slice(0, 3).map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('');
      return '<article class="card ' + cls + '" data-id="' + esc(x.id) + '" data-type="' + x.type + '">' +
        '<div class="card-top"><span class="badge ' + bcls + '">' + esc(x.badge) + '</span><span class="dday">' + ddayLabel(x.bidDate) + ' · ' + esc(x.bidDate) + ' ' + esc(x.bidTime) + '</span></div>' +
        '<h3>' + esc(x.caseNo) + ' · ' + esc(x.kind) + '</h3>' +
        '<div class="loc">' + esc(x.addrShort) + ' · ' + esc(x.court) + '</div>' +
        '<p class="sum">' + esc(x.summary) + '</p>' +
        '<div class="price-row">' +
          '<div><div class="k">감정가</div><div class="v">' + wonShort(x.appraised) + '</div></div>' +
          '<div><div class="k">최저가</div><div class="v em">' + wonShort(x.minBid) + '</div></div>' +
          '<div><div class="k">할인율</div><div class="v">' + (x.discountPct != null ? x.discountPct : '-') + '%</div></div>' +
        '</div>' +
        '<div class="meta-row"><span>유찰 ' + esc(x.failCount) + '회</span><span>보증금 ' + wonShort(x.deposit) + '</span><span>권리분석: ' + esc(x.rightsLevel) + '</span>' + (x.usedApproval ? '<span>연식 ' + esc(String(x.usedApproval).slice(0, 4)) + '년</span>' : '') + '</div>' +
        '<ul class="checks">' + checks + '</ul>' +
        '<div class="card-actions">' +
          '<button type="button" class="btn btn-analyze" data-analyze="' + esc(x.id) + '">🕵️ 판별기에서 바로 분석</button>' +
          '<button type="button" class="btn btn-check" data-check="' + esc(x.id) + '">📋 입찰 전 서류 체크</button>' +
          '<button type="button" class="btn btn-detail" data-detail="' + esc(x.id) + '">상세 보기</button>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  function lockedCardHtml(x) {
    var cls = x.type === 'A' ? 'type-A' : 'type-B';
    var bcls = x.type === 'A' ? 'badge-A' : 'badge-B';
    return '<article class="card is-locked ' + cls + '" data-id="' + esc(x.id) + '" data-type="' + x.type + '" data-open-gate="1">' +
      '<div class="card-top"><span class="badge ' + bcls + '">' + esc(x.badge) + '</span><span class="badge b-lock">🔒 PRO 잠금</span><span class="dday">' + ddayLabel(x.bidDate) + ' · ' + esc(x.bidDate) + '</span></div>' +
      '<h3>🔒 사건번호 · 소재지 잠금</h3>' +
      '<div class="loc">' + esc(x.region) + ' · ' + esc(x.kind) + ' · 할인율 ' + (x.discountPct != null ? x.discountPct : '-') + '%</div>' +
      '<div class="lockline"><span>🔒</span><span class="bar"></span><span>사건번호 · 감정가 · 임차인 현황</span></div>' +
      '<div class="card-actions"><button type="button" class="btn btn-primary" data-open-gate="1">🔑 코드 입력하고 열기</button></div>' +
      '</article>';
  }

  function openModal(id) { var m = document.getElementById(id); if (m) { m.hidden = false; document.body.style.overflow = 'hidden'; } }
  function closeModal(id) { var m = document.getElementById(id); if (m) { m.hidden = true; document.body.style.overflow = ''; } }

  function showDetail(tid) {
    var x = findItem(tid); if (!x) return;
    if (itemLocked(x)) { openGate(); return; }
    var b = $('#detailBody');
    var bcls = x.type === 'A' ? 'badge-A' : 'badge-B';
    b.innerHTML =
      '<div class="d-title" id="detailTitle">' + esc(x.caseNo) + ' · ' + esc(x.kind) + ' <span class="badge ' + bcls + '">' + esc(x.badge) + '</span></div>' +
      '<div class="d-sub">' + esc(x.court) + ' · 매각기일 ' + esc(x.bidDate) + ' ' + esc(x.bidTime) + ' (' + ddayLabel(x.bidDate) + ') · 기준일 ' + BASE_DATE + '</div>' +
      '<div class="d-grid">' +
        cell('소재지', x.addrShort) + cell('도로명주소', x.road || '-') +
        cell('감정가', wonShort(x.appraised)) + cell('최저가(최저가율)', wonShort(x.minBid) + ' (' + x.ratioPct + '%)') +
        cell('할인율', x.discountPct + '%') + cell('보증금(입찰)', wonShort(x.deposit)) +
        cell('유찰횟수', x.failCount + '회') + cell('권리분석 요약', x.rightsLevel) +
        cell('토지면적', x.landSqm ? Number(x.landSqm).toLocaleString('ko-KR') + '㎡' : '-') + cell('건물면적', x.bldgSqm ? Number(x.bldgSqm).toLocaleString('ko-KR') + '㎡' : '-') +
        cell('사용승인', x.usedApproval && x.usedApproval.indexOf('0000') < 0 ? x.usedApproval : (x.usedApproval ? '확인 불가(구축)' : '-')) + cell('용도지역', x.landUse || '-') +
        cell('말소기준일', x.malsoDate || '-') + cell('배당요구종기일', x.dividendDeadline || '-') +
        cell('소유자/채무자', (x.owner || '-') + ' / ' + (x.debtor || '-')) + cell('채권자', x.creditor || '-') +
      '</div>' +
      '<div class="d-sec"><h4>핵심 체크 포인트</h4><ul class="checks">' + (x.checks || []).map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="d-sec"><h4>임차인 현황 · 현황조사 원문 요약 (법원 공고 기준)</h4><div class="d-raw">' + esc((x.tenantRaw || '') + '\n' + (x.tenantNote || '')) + '</div></div>' +
      '<div class="d-sec footnote">※ 위 임차인 현황은 법원 공고·현황조사서를 요약한 참고 정보입니다. 원문과 최신 변경은 법원 경매정보(courtauction.go.kr)에서 사건번호로 확인하세요.</div>' +
      '<div class="card-actions" style="margin-top:12px">' +
        '<button type="button" class="btn btn-analyze" data-analyze="' + esc(x.id) + '">🕵️ 판별기에서 바로 분석</button>' +
        '<button type="button" class="btn btn-check" data-check="' + esc(x.id) + '">📋 입찰 전 서류 체크</button>' +
      '</div>';
    openModal('detailModal');
  }
  function cell(k, v) { return '<div class="d-cell"><div class="k">' + esc(k) + '</div><div class="v">' + esc(v) + '</div></div>'; }

  var CHECK_A = [
    '매각물건명세서·현황조사서 원문 — 임차인 기재·비고란 확인(법원 경매정보 열람)',
    '등기부등본 갑구(경매개시)·을구(근저당·임차권등기) — 말소기준권리 설정일 확인',
    '전입세대열람(읍면동)·주민등록 초본 — 전입일·세대주 확인',
    '확정일자 부여현황(읍면동) — 전입일보다 빠르거나 늦은지 대조',
    '임대차계약서 사본 — 문건/송달내역에서 제출 여부·작성일 확인',
    '배당요구 내역·배당요구종기일 — 권리신고 시점 확인',
    '현장 임장 — 우편함·전기/수도 계량기·관리사무소·이웃 진술',
    '공과금 사용량(한전 i-ON·수도·가스) — 사실조회로 확인'
  ];
  var CHECK_B = [
    '등기부등본 — 소유권·근저당·가압류·공유지분 확인',
    '건축물대장·토지이용계획확인원 — 연식·위반건축물·용도지역',
    '토지에 농지(답·전)가 포함되면 농지취득자격증명 필요 여부 확인',
    '현황조사서·전입세대열람 — 폐문·공실 여부(전기·수도 사용량으로 추정)',
    '빈집애·그린대로·지자체 공고 — 빈집철거지원사업·농촌빈집은행 대상 여부',
    '상속 미분할·공유 지분·미등기 건물 여부',
    '현장 안전 확인 — 붕괴·누수·석면·담장, 인접 토지 경계(맹지)',
    '철거 후 공공 활용(주차장·텃밭 등) 조건 수용 여부 확인'
  ];
  function showService(tid) {
    var x = findItem(tid); if (!x) return;
    if (itemLocked(x)) { openGate(); return; }
    var list = x.type === 'A' ? CHECK_A : CHECK_B;
    var b = $('#serviceBody');
    b.innerHTML =
      '<div class="d-title" id="serviceTitle">입찰 전 서류 체크</div>' +
      '<div class="d-sub">' + esc(x.caseNo) + ' · ' + esc(x.kind) + ' · ' + esc(x.addrShort) + ' — ' + esc(x.badge) + '</div>' +
      '<ul class="chk-list">' + list.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>' +
      '<div class="d-sec footnote">※ 체크는 참고용이며, 법원 공부 원문(등기부등본·매각물건명세서·현황조사서·감정평가서)을 직접 확인하세요. 문서제출명령·사실조회(민사소송법 제344조·제294조)로 임대차계약서·금융·공과금 자료를 확보할 수 있습니다.</div>' +
      '<div class="card-actions" style="margin-top:10px"><button type="button" class="btn btn-analyze" data-analyze="' + esc(x.id) + '">🕵️ 판별기에서 바로 분석</button></div>';
    openModal('serviceModal');
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target.closest ? ev.target.closest('[data-analyze],[data-check],[data-detail],[data-close]') : null;
    if (!t) return;
    if (t.getAttribute('data-close')) { closeModal(t.getAttribute('data-close')); return; }
    if (t.hasAttribute('data-analyze')) { closeModal('detailModal'); closeModal('serviceModal'); prefillAnalyzer(t.getAttribute('data-analyze')); return; }
    if (t.hasAttribute('data-check')) { showService(t.getAttribute('data-check')); return; }
    if (t.hasAttribute('data-detail')) { showDetail(t.getAttribute('data-detail')); return; }
  });

  function bindRadarFilters() {
    var fType = $('#fType'), fRegion = $('#fRegion'), fPrice = $('#fPrice'), fSort = $('#fSort');
    if (fType) fType.addEventListener('change', function () { state.type = this.value; renderRadar(); });
    if (fRegion) fRegion.addEventListener('change', function () { state.region = this.value; renderRadar(); });
    if (fPrice) fPrice.addEventListener('change', function () { state.price = this.value; renderRadar(); });
    if (fSort) fSort.addEventListener('change', function () { state.sort = this.value; renderRadar(); });
  }

  /* ================= 판별기 ================= */
  function buildChecklist() {
    var wrap = $('#checklistWrap'); if (!wrap || wrap.dataset.built) return;
    wrap.innerHTML = ENG.DOMAINS.map(function (dom) {
      return '<div class="chk-domain">' +
        '<div class="chk-domain-head"><span class="num">' + dom.no + '</span><span class="nm">' + esc(dom.name) + '</span><span class="wt">' + dom.weight + '점</span><span class="hint">' + esc(dom.hint) + '</span></div>' +
        dom.items.map(function (it) {
          return '<label class="chk-item"><input type="checkbox" data-chk="' + it.id + '"><span>' + esc(it.label) + '<span class="w">' + it.w + '점</span></span></label>';
        }).join('') +
      '</div>';
    }).join('');
    wrap.dataset.built = '1';
  }

  function readInputs() {
    return {
      malsoDate: ($('#inMalsoDate') || {}).value || '',
      moveIn: ($('#inMoveIn') || {}).value || '',
      confirmDate: ($('#inConfirm') || {}).value || '',
      deposit: ($('#inDeposit') || {}).value || '',
      marketPrice: ($('#inMarket') || {}).value || '',
      regionClass: ($('#inRegion') || {}).value || 'other'
    };
  }
  function readChecked() {
    var o = {};
    $$('#checklistWrap input[data-chk]').forEach(function (c) { if (c.checked) o[c.getAttribute('data-chk')] = true; });
    return o;
  }
  function setInputs(inp) {
    if (!inp) inp = {};
    $('#inMalsoDate').value = inp.malsoDate || '';
    $('#inMoveIn').value = inp.moveIn || '';
    $('#inConfirm').value = inp.confirmDate || '';
    $('#inDeposit').value = inp.deposit || '';
    $('#inMarket').value = inp.marketPrice || '';
    $('#inRegion').value = inp.regionClass || 'other';
    $$('#checklistWrap input[data-chk]').forEach(function (c) { c.checked = !!(inp._checked && inp._checked[c.getAttribute('data-chk')]); });
  }
  function renderAutoChecks() {
    var box = $('#autoCheckBox'); if (!box) return;
    var list = ENG.autoChecks(readInputs());
    if (!list.length) { box.innerHTML = '<div class="auto-item neutral"><b>기본 정보를 입력하면 자동 정합성 점검이 표시됩니다</b><span>말소기준권리 설정일 · 전입일 · 확정일자 · 보증금을 입력하세요.</span></div>'; return; }
    box.innerHTML = list.map(function (a) {
      return '<div class="auto-item ' + a.lv + '"><b>' + esc(a.t) + '</b><span>' + esc(a.d) + '</span></div>';
    }).join('');
  }

  var lastResult = null;

  function runAnalyze() {
    var inp = readInputs();
    var checked = readChecked();
    var res = ENG.evaluate(inp, checked);
    lastResult = { inp: inp, checked: checked, res: res, ts: Date.now(), label: currentLabel || '수동 입력 판별' };
    renderResult(lastResult);
    try { localStorage.setItem('cha_last_v1', JSON.stringify(lastResult)); } catch (e) {}
  }

  function gradeCls(key) { return 'grade-' + key; }
  function gaugeColor(score) { return score >= 65 ? '#B3261E' : score >= 40 ? '#D9752B' : score >= 20 ? '#D99A2B' : '#0E8F7E'; }

  function renderResult(st) {
    var out = $('#analysisResult'); if (!out) return;
    if (!gateUnlocked()) { renderResultLocked(st); return; }
    var res = st.res, inp = st.inp;
    var domBars = res.domainScores.map(function (d) {
      var pct = Math.round(d.score / d.dom.weight * 100);
      return '<div class="dom-bar' + (pct >= 60 ? ' hot' : '') + '"><div class="t"><span>' + d.dom.no + '. ' + esc(d.dom.name) + '</span><span>' + d.score + '/' + d.dom.weight + '</span></div><div class="track"><div class="fill" style="width:' + pct + '%"></div></div></div>';
    }).join('');
    var autoHtml = res.auto.length ? res.auto.map(function (a) { return '<div class="auto-item ' + a.lv + '"><b>' + esc(a.t) + '</b><span>' + esc(a.d) + '</span></div>'; }).join('') : '<div class="auto-item neutral"><b>기본 정보가 비어 있습니다</b><span>입력하시면 대항력·확정일자·소액임차인 자동 점검이 함께 표시됩니다.</span></div>';

    var evHtml = res.cards.length ? res.cards.map(function (c) {
      var ev = c.it.ev;
      return '<div class="ev-card lv-' + c.lv + '">' +
        '<div class="ev-head"><span class="tag">' + c.dom.no + '. ' + esc(c.dom.name) + '</span><b>' + esc(c.it.label) + '</b><span class="tag">+' + c.it.w + '점</span></div>' +
        '<div class="ev-grid">' +
          '<div class="ev-cell wide"><div class="k">① 판별 근거 (무엇을 의미하나)</div><div class="v">' + esc(ev.mean) + '</div></div>' +
          '<div class="ev-cell"><div class="k">② 법령·대법원 판례 근거</div><div class="v">' + esc(ev.law) + '</div></div>' +
          '<div class="ev-cell"><div class="k">③ 입증 방법·필요 서류</div><div class="v">' + esc(ev.prove) + '</div></div>' +
          '<div class="ev-cell"><div class="k">④ 출처 구분</div><div class="v">' + esc(ev.src) + '</div></div>' +
        '</div></div>';
    }).join('') : '<div class="auto-item neutral"><b>체크된 체크리스트 항목이 없습니다</b><span>위 9개 영역에서 해당 항목을 체크하면 항목별 근거 카드(① 근거 ② 법령·판례 ③ 입증 서류 ④ 출처)가 이곳에 자동 생성됩니다.</span></div>';

    var casesHtml = ENG.CASES.map(function (c) {
      return '<div class="case-item"><b>대법원 ' + esc(c.no) + '</b><p>' + esc(c.title) + ' — ' + esc(c.text) + '</p></div>';
    }).join('');
    var roadHtml = ENG.ROADMAP.map(function (r) {
      return '<div class="road-col"><h5>' + esc(r.stage) + '</h5><ul>' + r.items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul></div>';
    }).join('');

    out.innerHTML =
      '<div class="res-card" id="resReport">' +
        '<div class="res-top">' +
          '<div class="gauge" style="--p:' + res.score + ';--gc:' + gaugeColor(res.score) + '"><div class="gauge-txt"><span class="n">' + res.score + '</span><span class="l">/ 100점</span></div></div>' +
          '<div style="flex:1;min-width:220px">' +
            '<div class="d-sub" style="margin:0 0 4px">' + esc(st.label || '위장임차인 판별 결과') + ' · ' + new Date(st.ts).toLocaleString('ko-KR') + '</div>' +
            '<span class="grade-badge ' + gradeCls(res.grade.key) + '">위험 등급: ' + esc(res.grade.label) + '</span>' +
            '<p class="res-desc">' + esc(res.grade.desc) + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="dom-bars">' + domBars + '</div>' +
        '<div class="d-sec"><h4>기본 정보 자동 정합성 진단</h4><div class="auto-checks">' + autoHtml + '</div></div>' +
        '<div class="d-sec"><h4>입력 요약</h4><div class="d-raw">말소기준권리: ' + esc(inp.malsoDate || '-') + ' | 전입일: ' + esc(inp.moveIn || '-') + ' | 확정일자: ' + esc(inp.confirmDate || '-') + ' | 보증금: ' + (inp.deposit ? manShort(inp.deposit) : '-') + ' | 주변 전세 시세: ' + (inp.marketPrice ? manShort(inp.marketPrice) : '-') + ' | 지역: ' + esc((ENG.REGIONS[inp.regionClass] || {}).label || '-') + '</div></div>' +
      '</div>' +
      '<div class="res-card"><h4 class="d-sec" style="margin-top:0">📌 항목별 1:1 근거 카드 <span class="opt">(' + res.cards.length + '개 항목 체크)</span></h4>' + evHtml + '</div>' +
      '<div class="res-card"><h4 style="margin:0 0 8px">⚖️ 관련 대법원 판례</h4><div class="case-list">' + casesHtml + '</div></div>' +
      '<div class="res-card"><h4 style="margin:0 0 8px">🧭 근거 기반 액션 로드맵</h4><div class="road">' + roadHtml + '</div></div>' +
      '<div class="disclaimer">법률 고지: 이 리포트는 참고용 의심 지표이며 위장 임대차 여부의 최종 판단은 법원의 증거 심리 결과에 따릅니다. 법령·시행령 기준(소액임차인 기준 시행 2026.7.1.)은 바뀔 수 있으므로 입찰·소송 전 최신 법령과 법원 공부를 확인하세요. 이 앱은 법률 자문이 아닙니다.</div>';
    out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* 위장임차인 판별기 — 잠김 상태: 점수·등급 + 첫 항목 근거 카드만 무료 맛보기, 상세 리포트는 잠금 */
  function renderResultLocked(st) {
    var out = $('#analysisResult'); if (!out) return;
    var res = st.res;
    var n = res.cards.length;
    var autoHtml = res.auto.length ? res.auto.map(function (a) { return '<div class="auto-item ' + a.lv + '"><b>' + esc(a.t) + '</b><span>' + esc(a.d) + '</span></div>'; }).join('') : '<div class="auto-item neutral"><b>기본 정보가 비어 있습니다</b><span>입력하시면 대항력·확정일자·소액임차인 자동 점검이 함께 표시됩니다.</span></div>';
    var firstCard = '';
    if (res.cards.length) {
      var c = res.cards[0], ev = c.it.ev;
      firstCard = '<div class="res-card"><h4 class="d-sec" style="margin-top:0">👀 무료 맛보기 — 첫 항목 근거 카드 <span class="opt">(체크 ' + n + '개 항목 중 1개)</span></h4>' +
        '<div class="ev-card lv-' + c.lv + '">' +
        '<div class="ev-head"><span class="tag">' + c.dom.no + '. ' + esc(c.dom.name) + '</span><b>' + esc(c.it.label) + '</b><span class="tag">+' + c.it.w + '점</span></div>' +
        '<div class="ev-grid">' +
          '<div class="ev-cell wide"><div class="k">① 판별 근거 (무엇을 의미하나)</div><div class="v">' + esc(ev.mean) + '</div></div>' +
          '<div class="ev-cell"><div class="k">② 법령·대법원 판례 근거</div><div class="v">' + esc(ev.law) + '</div></div>' +
          '<div class="ev-cell"><div class="k">③ 입증 방법·필요 서류</div><div class="v">' + esc(ev.prove) + '</div></div>' +
          '<div class="ev-cell"><div class="k">④ 출처 구분</div><div class="v">' + esc(ev.src) + '</div></div>' +
        '</div></div></div>';
    }
    out.innerHTML =
      '<div class="res-card" id="resReport">' +
        '<div class="res-top">' +
          '<div class="gauge" style="--p:' + res.score + ';--gc:' + gaugeColor(res.score) + '"><div class="gauge-txt"><span class="n">' + res.score + '</span><span class="l">/ 100점</span></div></div>' +
          '<div style="flex:1;min-width:220px">' +
            '<div class="d-sub" style="margin:0 0 4px">' + esc(st.label || '위장임차인 판별 결과') + ' · ' + new Date(st.ts).toLocaleString('ko-KR') + ' · 무료 맛보기</div>' +
            '<span class="grade-badge ' + gradeCls(res.grade.key) + '">위험 등급: ' + esc(res.grade.label) + '</span>' +
            '<p class="res-desc">' + esc(res.grade.desc) + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="d-sec"><h4>기본 정보 자동 정합성 진단</h4><div class="auto-checks">' + autoHtml + '</div></div>' +
      '</div>' +
      firstCard +
      '<div class="res-card lock-panel-card">' +
        '<div class="lock-head"><span aria-hidden="true">🔒</span> <b>PRO 잠금 · 상세 판정 리포트</b></div>' +
        '<p>9개 영역별 점수 막대 · 항목별 1:1 근거 카드 전체(' + n + '개 항목) · 관련 대법원 판례 · 근거 기반 액션 로드맵 · 결과 저장·JSON 내보내기·인쇄/PDF는 <b>이용 코드</b>를 입력하면 열립니다.</p>' +
        '<div class="lock-actions"><button type="button" class="btn btn-primary" data-open-gate="1">🔑 코드 입력하기</button></div>' +
      '</div>' +
      '<div class="disclaimer">법률 고지: 이 리포트는 참고용 의심 지표이며 위장 임대차 여부의 최종 판단은 법원의 증거 심리 결과에 따릅니다. 법령·시행령 기준(소액임차인 기준 시행 2026.7.1.)은 바뀔 수 있으므로 입찰·소송 전 최신 법령과 법원 공부를 확인하세요. 이 앱은 법률 자문이 아닙니다.</div>';
    out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  var currentLabel = '';

  function prefillAnalyzer(tid) {
    var x = findItem(tid); if (!x) return;
    if (itemLocked(x)) { openGate(); return; }
    buildChecklist();
    var p = x.prefill || {};
    $('#inMalsoDate').value = p.malsoDate || '';
    $('#inMoveIn').value = p.moveIn || '';
    $('#inConfirm').value = p.confirm || '';
    $('#inDeposit').value = p.deposit || '';
    $('#inMarket').value = '';
    $('#inRegion').value = p.regionClass || 'other';
    $$('#checklistWrap input[data-chk]').forEach(function (c) { c.checked = false; });
    currentLabel = x.caseNo + ' · ' + x.addrShort + ' (' + x.badge + ')';
    switchTab('analyzer');
    renderAutoChecks();
    runAnalyze();
    toast('판별기 기본값을 채웠습니다 — ' + x.caseNo);
  }
  window.__chaPrefill = prefillAnalyzer;

  /* 저장 목록 */
  var SAVED_KEY = 'cha_saved_v1';
  function loadSaved() { try { return JSON.parse(localStorage.getItem(SAVED_KEY) || '[]'); } catch (e) { return []; } }
  function writeSaved(arr) { try { localStorage.setItem(SAVED_KEY, JSON.stringify(arr.slice(0, 30))); } catch (e) {} }
  function renderSaved() {
    var box = $('#savedList'); if (!box) return;
    var arr = loadSaved();
    if (!arr.length) { box.innerHTML = '<div class="muted">저장된 기록이 없습니다. 판별 실행 후 [결과 저장]을 누르세요.</div>'; return; }
    box.innerHTML = arr.map(function (s, i) {
      return '<div class="saved-row"><span class="sc">' + s.score + '점</span><span>' + esc(s.label || '기록') + '</span><span class="muted">' + esc(s.gradeLabel || '') + ' · ' + esc((s.ts || '').slice(0, 10)) + '</span>' +
        '<button type="button" data-load="' + i + '">불러오기</button><button type="button" class="del" data-del="' + i + '">삭제</button></div>';
    }).join('');
  }
  document.addEventListener('click', function (ev) {
    var t = ev.target.closest ? ev.target.closest('[data-load],[data-del]') : null;
    if (!t) return;
    var arr = loadSaved();
    if (t.hasAttribute('data-load')) {
      var s = arr[Number(t.getAttribute('data-load'))]; if (!s) return;
      buildChecklist();
      setInputs(Object.assign({}, s.inp, { _checked: s.checked }));
      currentLabel = s.label || '';
      renderAutoChecks();
      var res = ENG.evaluate(s.inp, s.checked || {});
      lastResult = { inp: s.inp, checked: s.checked || {}, res: res, ts: s.ts ? new Date(s.ts).getTime() : Date.now(), label: s.label };
      renderResult(lastResult);
      toast('저장된 판별 결과를 불러왔습니다');
    } else if (t.hasAttribute('data-del')) {
      arr.splice(Number(t.getAttribute('data-del')), 1); writeSaved(arr); renderSaved();
    }
  });

  /* 판별기 버튼들 */
  function bindAnalyzer() {
    buildChecklist();
    renderAutoChecks();
    ['inMalsoDate', 'inMoveIn', 'inConfirm', 'inDeposit', 'inMarket', 'inRegion'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('input', function () { currentLabel = ''; renderAutoChecks(); });
      if (el) el.addEventListener('change', function () { currentLabel = ''; renderAutoChecks(); });
    });
    var bA = $('#btnAnalyze'); if (bA) bA.addEventListener('click', function () { if (!currentLabel) currentLabel = '수동 입력 판별'; runAnalyze(); });
    var bR = $('#btnReset'); if (bR) bR.addEventListener('click', function () {
      setInputs({});
      currentLabel = '';
      lastResult = null;
      try { localStorage.removeItem('cha_last_v1'); } catch (e) {}
      renderAutoChecks();
      var out = $('#analysisResult');
      out.innerHTML = '<div class="res-empty">기본 정보와 9개 영역 체크리스트를 입력한 뒤 <b>[판별 실행]</b>을 누르면 이곳에 <b>점수·등급 · 항목별 1:1 근거 카드(근거/법령·판례/입증서류/출처) · 관련 대법원 판례 · 액션 로드맵</b>이 표시됩니다.</div>';
      toast('입력과 체크를 초기화했습니다');
    });
    var bS = $('#btnSave'); if (bS) bS.addEventListener('click', function () {
      if (!gateUnlocked()) { openGate(); toast('코드 입력 후 상세 리포트를 저장할 수 있습니다'); return; }
      if (!lastResult) { toast('먼저 [판별 실행]을 해 주세요'); return; }
      var arr = loadSaved();
      arr.unshift({ ts: new Date().toISOString(), label: lastResult.label || '수동 입력 판별', score: lastResult.res.score, gradeLabel: lastResult.res.grade.label, inp: lastResult.inp, checked: lastResult.checked });
      writeSaved(arr); renderSaved(); toast('판별 결과를 이 기기에 저장했습니다');
    });
    var bE = $('#btnExport'); if (bE) bE.addEventListener('click', function () {
      if (!gateUnlocked()) { openGate(); toast('코드 입력 후 JSON으로 내보낼 수 있습니다'); return; }
      if (!lastResult) { toast('먼저 [판별 실행]을 해 주세요'); return; }
      var payload = { app: '위장임차인 판별기', generatedAt: new Date().toISOString(), input: lastResult.inp, checked: lastResult.checked, score: lastResult.res.score, grade: lastResult.res.grade.label, domainScores: lastResult.res.domainScores.map(function (d) { return { domain: d.dom.name, score: d.score, weight: d.dom.weight }; }), evidence: lastResult.res.cards.map(function (c) { return { domain: c.dom.name, item: c.it.label, points: c.it.w, meaning: c.it.ev.mean, law: c.it.ev.law, prove: c.it.ev.prove, source: c.it.ev.src }; }) };
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = '위장임차인_판별결과_' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      toast('JSON 파일로 내보냈습니다');
    });
    var bP = $('#btnPrint'); if (bP) bP.addEventListener('click', function () { if (!gateUnlocked()) { openGate(); toast('코드 입력 후 근거 포함 인쇄/PDF를 이용할 수 있습니다'); return; } if (!lastResult) { toast('먼저 [판별 실행]을 해 주세요'); return; } window.print(); });
    // library
    var lib = $('#libraryBody');
    if (lib) {
      lib.innerHTML = '<div class="lib-grid">' +
        '<div class="lib-box"><h3>📜 법령 (조문)</h3><ul class="lib-list">' + ENG.LIBRARY.laws.map(function (l) { return '<li><b>' + esc(l.name) + '</b> — ' + esc(l.desc) + '</li>'; }).join('') + '</ul></div>' +
        '<div class="lib-box"><h3>⚖️ 대법원 판례</h3><ul class="lib-list">' + ENG.CASES.map(function (c) { return '<li><b>' + esc(c.no) + '</b> — ' + esc(c.title) + '</li>'; }).join('') + '</ul></div>' +
        '<div class="lib-box"><h3>💰 소액임차인 최우선변제 기준 <span class="muted">(주임법 시행령 제10조·제11조, 시행 2026.7.1.)</span></h3><table class="tbl"><thead><tr><th>지역</th><th>우선변제 대상 보증금</th><th>최우선변제 한도(상한)</th></tr></thead><tbody>' +
          ENG.LIBRARY.smallDeposit.map(function (r) { return '<tr><td>' + esc(r.g) + '</td><td>' + esc(r.max) + '</td><td>' + esc(r.pri) + '</td></tr>'; }).join('') +
        '</tbody></table><p class="muted" style="margin:6px 0 0">※ 실제 우선변제액은 법 제8조 산정식·주택가액(1/2 한도)·다수 임차인 안분에 따라 달라지며, 말소기준권리 설정일 당시 기준이 적용됩니다.</p></div>' +
        '<div class="lib-box"><h3>✅ 판별 체크표 (9개 영역)</h3><table class="tbl"><thead><tr><th>영역</th><th>가중치</th><th>핵심 확인</th></tr></thead><tbody>' +
          ENG.DOMAINS.map(function (d) { return '<tr><td>' + d.no + '. ' + esc(d.name) + '</td><td>' + d.weight + '점</td><td>' + esc(d.hint) + '</td></tr>'; }).join('') +
        '</tbody></table></div>' +
      '</div>';
    }
  }

  /* ================= 빈집 허브 ================= */
  var PLATFORMS = [
    { name: '빈집애', org: '한국부동산원 · binzibe.kr', url: 'https://www.binzibe.kr',
      points: ['「빈집정비 통합지원시스템」 2026-02-11 정식 개통(기존 빈집애 개편)', 'AI 빈집 위험 예측 지도 — 전기 사용량 + 태양광·주민등록 결합', '거래 희망 빈집(빈집 거래 지원 서비스) — 매물·공인중개사 정보 공개', '빈집철거지원사업 온라인 신청 — 2026-05-25 도입(농식품부·국토부)', '유형별 정비·활용 방안, 매물 검색 챗봇'] },
    { name: '그린대로', org: '농림축산식품부 · greendaero.go.kr', url: 'https://www.greendaero.go.kr/svc/rfph/cpif/front/vacantlist.do',
      points: ['농촌 빈집은행 — 농촌지역 빈집 정보(시·군별)', '소유자 거래 동의·소유관계 확인을 거친 매물 등록', '디스코·한방·네이버부동산 등 민간 플랫폼 연계', '귀농귀촌 정책·교육·살아보기·귀농인의 집 연계'] },
    { name: '생활법령정보', org: '법제처 · easylaw.go.kr', url: 'https://www.easylaw.go.kr',
      points: ['빈집 정비·철거·활용 절차를 쉬운 법령으로 비교', '도시(빈집 및 소규모주택 정비 특례법) vs 농어촌(농어촌 빈집 특별법) 구분', '지자체 조례·지원 제도 확인 링크'] }
  ];
  function renderPlatformCards() {
    var box = $('#platformCards'); if (!box) return;
    box.innerHTML = PLATFORMS.map(function (p) {
      return '<div class="plat"><h3>' + esc(p.name) + '</h3><div class="org">' + esc(p.org) + '</div>' +
        '<ul>' + p.points.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
        '<a class="go" href="' + p.url + '" target="_blank" rel="noopener">공식 누리집 바로가기 ↗</a></div>';
    }).join('');
  }

  var AREA_TEXT = {
    eup: {
      title: '읍·면 (농어촌) — 「농어촌 빈집 정비 및 관리에 관한 특별법」',
      law: '농어촌 빈집 정비 및 관리에 관한 특별법(법률 제21796호, 2026-06-16 제정 · 2027-06-17 시행 예정). 적용범위는 읍·면으로 한정됩니다.',
      points: [
        '빈집 실태조사 → 5년 단위 빈집정비계획 → 빈집우선정비구역 지정의 전 과정을 규율',
        '빈집은행사업(매매·임대차 정보 제공) 근거를 명시(제28조) — 그린대로 농촌 빈집은행과 연계',
        '특정빈집에 대해 철거·개축·수리 명령, 불이행 시 직권 철거(제32조)',
        '시행 전까지는 현행 「농어촌정비법」·지자체 빈집정비계획·농림축산식품부 빈집철거지원사업(철거 후 일정기간 공공 활용 조건)을 함께 확인'
      ],
      links: [['그린대로 농촌 빈집은행', 'https://www.greendaero.go.kr/svc/rfph/cpif/front/vacantlist.do'], ['빈집애(온라인 철거 신청)', 'https://www.binzibe.kr']]
    },
    dong: {
      title: '동 지역 (도시) — 「빈집 및 소규모주택 정비에 관한 특례법」',
      law: '빈집 및 소규모주택 정비에 관한 특례법 — 2027-06 개정 시행 예정(참고). 시행 전에는 현행 법령·시행령·지자체 조례를 확인하세요.',
      points: [
        '도시 빈집 정비사업·소규모주택 정비사업(자율주택·블록형 단독주택 등) 절차 적용',
        '한국부동산원 「빈집정비 통합지원시스템」의 빈집 위험 예측 지도·거래 지원 서비스 활용',
        '빈집철거지원사업(농식품부·국토부) 온라인 신청은 농어촌 외 지자체에도 확대 운영 여부를 해당 시·군·구 공고로 확인',
        '관리비·재산세·안전(붕괴) 관리 의무와 지자체 직권 철거 절차 확인'
      ],
      links: [['빈집애', 'https://www.binzibe.kr'], ['생활법령정보', 'https://www.easylaw.go.kr']]
    }
  };
  function renderVacantCheck(area) {
    var box = $('#vacantCheckResult'); if (!box) return;
    var t = AREA_TEXT[area] || AREA_TEXT.eup;
    box.innerHTML =
      '<div class="vc-box"><h4>적용 법령</h4><p style="margin:0 0 6px;font-weight:700;color:var(--navy)">' + esc(t.title) + '</p><p style="margin:0;font-size:12.5px;color:#33424E">' + esc(t.law) + '</p></div>' +
      '<div class="vc-box"><h4>지원·절차 핵심</h4><ul>' + t.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' +
        '<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">' + t.links.map(function (l) { return '<a class="chip-btn" href="' + l[1] + '" target="_blank" rel="noopener">' + esc(l[0]) + ' ↗</a>'; }).join('') + '</div></div>' +
      '<div class="vc-note">※ 철거지원은 <b>철거 후 일정기간 공공용도(주차장·텃밭 등) 활용</b>을 조건으로 시·군·구가 시행합니다. 조건·예산·대상은 지자체 공고 필수 확인. 위 레이더의 “빈집 검토”는 <b>확인 대상</b>이며 지원이 확정된 것이 아닙니다.</div>';
  }

  var VACANT_CHECKS = [
    { h: '① 지원 제도 확인', items: ['관할 시·군·구 빈집정비계획·공고 확인(빈집 정의·대상 요건)', '빈집철거지원사업 — 철거 후 공공 활용 조건(기간·용도) 수용 여부', '농촌빈집은행(그린대로) — 소유자 거래 동의·소유관계 확인 매물인지', '보조금·융자·세제 감면 중복 여부와 소득·자산 요건'] },
    { h: '② 권리·법규 확인', items: ['등기부등본 — 소유자·근저당·가압류·공유지분', '상속 미분할·미등기 건물 여부(협의·소송 비용)', '토지에 농지 포함 시 농지취득자격증명 필요 여부', '건축물대장 — 위반건축물·미사용 승인·연식, 토지이용계획', '국유·군유 토지 경계 및 맹지 여부'] },
    { h: '③ 현장·안전·활용', items: ['붕괴·누수·석면·담장 붕괴 위험, 인접 건물과의 안전거리', '전기·수도·가스 계약 해지 여부(공과금 누적·채납)', '재산세·관리비 체납분 승계 여부', '리모델링 비용 vs 잔존 수명·철거 후 활용(주차장·텃밭·창업 공간)', '마을 주민 반대·마을계획·도로 접근성'] }
  ];
  function renderVacantChecklist() {
    var box = $('#vacantChecklist'); if (!box) return;
    box.innerHTML = VACANT_CHECKS.map(function (c) {
      return '<div class="chk-card"><h4>' + esc(c.h) + '</h4><ul>' + c.items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul></div>';
    }).join('');
  }
  function bindVacant() {
    renderPlatformCards(); renderVacantCheck('eup'); renderVacantChecklist();
    $$('.vc-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('.vc-btn').forEach(function (x) { x.classList.remove('is-active'); });
        b.classList.add('is-active');
        renderVacantCheck(b.getAttribute('data-area'));
      });
    });
    var go = $('#vacantGoRadarB'); if (go) go.addEventListener('click', function () {
      state.type = 'B'; state.region = 'all'; state.price = 'all'; state.sort = 'date';
      if ($('#fType')) $('#fType').value = 'B';
      if ($('#fRegion')) $('#fRegion').value = 'all';
      if ($('#fPrice')) $('#fPrice').value = 'all';
      renderRadar(); switchTab('radar');
    });
  }

  /* ================= 상가 대항력 체크 (2026-12-27 추가) ================= */
  function mkPad(n) { return (n < 10 ? '0' : '') + n; }
  function mkAddDays(dateStr, n) {
    var p = dateStr.split('-');
    var d = new Date(Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2]) + n));
    return d.getUTCFullYear() + '-' + mkPad(d.getUTCMonth() + 1) + '-' + mkPad(d.getUTCDate());
  }
  function mkDiffDays(a, b) { // b - a (일)
    var pa = a.split('-'), pb = b.split('-');
    return Math.round((Date.UTC(Number(pb[0]), Number(pb[1]) - 1, Number(pb[2])) - Date.UTC(Number(pa[0]), Number(pa[1]) - 1, Number(pa[2]))) / 86400000);
  }
  function mkDateKo(s) {
    if (!s) return '-';
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s); if (!m) return s;
    var d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    var w = ['일', '월', '화', '수', '목', '금', '토'][d.getUTCDay()];
    return m[1] + '년 ' + Number(m[2]) + '월 ' + Number(m[3]) + '일 (' + w + ')';
  }
  function mkNum(v) { var n = Number(v); return isFinite(n) && n > 0 ? n : 0; }
  function mkRead() {
    return {
      first: ($('#mkFirstReg') || {}).value || '',
      correct: ($('#mkCorrectReg') || {}).value || '',
      malso: ($('#mkMalso') || {}).value || '',
      delivered: ($('#mkDelivered') || {}).value || 'yes',
      split: ($('#mkSplit') || {}).value || 'no',
      own: ($('#mkOwnDeposit') || {}).value || '',
      other: ($('#mkOtherDeposit') || {}).value || '',
      debt: ($('#mkSeniorDebt') || {}).value || '',
      bid: ($('#mkBidPrice') || {}).value || '',
      confirm: ($('#mkConfirm') || {}).value || 'no'
    };
  }

  function mkEvaluate(inp) {
    var res = { tenancy: null, deposit: null, confirm: null, overall: 'idle' };

    /* ① 대항력 발생일 — 최초 사업자등록신청일 다음 날 vs 말소기준권리 */
    var t = { title: '① 대항력 발생일 판정', v: 'idle', label: '입력 대기', facts: [], notes: [] };
    if (!inp.first) {
      if (inp.correct) {
        t.v = 'caution'; t.label = '주의 — 최초 사업자등록신청일 확인 필요';
        t.facts.push(['정정신고일', esc(mkDateKo(inp.correct))]);
        t.notes.push('현황서의 <b>정정신고일</b>만으로는 대항력을 판정할 수 없습니다. 대항력은 <b>최초 사업자등록신청일의 다음 날</b>에 발생합니다. 최초 사업자등록신청일을 확인해 입력하세요.');
      } else {
        t.notes.push('최초 사업자등록신청일을 입력하세요. (상가건물 임대차현황서의 ‘사업자등록신청일’)');
      }
    } else {
      var occur = mkAddDays(inp.first, 1);
      t.facts.push(['최초 사업자등록신청일', esc(mkDateKo(inp.first))]);
      t.facts.push(['대항력 발생일 (신청일 다음 날)', '<b>' + esc(mkDateKo(occur)) + '</b>']);
      if (inp.correct) {
        t.facts.push(['정정신고일', esc(mkDateKo(inp.correct))]);
        if (inp.correct !== inp.first) {
          t.notes.push('정정신고일(' + esc(inp.correct) + ')이 최초 사업자등록신청일과 다릅니다. <b>대항력 발생일은 최초 사업자등록신청일 기준</b>이며 정정신고일은 대항력에 영향을 주지 않습니다. 2026-06-10 시행 개정 규칙부터 현황서에 두 날짜가 분리 병기됩니다.');
        } else {
          t.notes.push('정정신고일이 최초 사업자등록신청일과 같습니다.');
        }
      }
      if (inp.delivered === 'no') {
        t.v = 'caution'; t.label = '주의 — 건물 인도 전';
        t.notes.push('상가 대항력은 <b>건물 인도</b>와 <b>사업자등록 신청</b>을 모두 갖춰야 생깁니다. 인도 전이라면 아직 대항력이 발생하지 않았습니다.');
      } else if (!inp.malso) {
        t.v = 'caution'; t.label = '주의 — 말소기준권리 입력 필요';
        t.notes.push('말소기준권리 설정일을 입력하면 대항력 발생일과 비교해 인수 위험을 판정합니다.');
      } else {
        t.facts.push(['말소기준권리 설정일', esc(mkDateKo(inp.malso))]);
        if (occur <= inp.malso) {
          t.v = 'danger';
          t.label = (occur === inp.malso) ? '위험 — 같은 날 (대항력이 앞섬)' : '위험 — 대항력이 말소기준권리보다 앞섬';
          if (occur === inp.malso) {
            t.notes.push('대항력 발생일과 말소기준권리 설정일이 <b>같은 날</b>입니다. 대항력은 그날 0시에, 등기는 접수 시점에 생기므로 대항력이 앞서는 것으로 보아 위험으로 판정합니다. 등기 접수 시각과 공부 원문을 확인하세요.');
          } else {
            t.notes.push('대항력 발생일이 말소기준권리 설정일보다 <b>' + mkDiffDays(occur, inp.malso) + '일 빠릅니다</b>. 경매로 소멸하지 않고 매수인에게 임차권이 인수될 수 있습니다.');
          }
        } else {
          t.v = 'safe'; t.label = '안전 — 말소기준권리가 앞섬';
          t.notes.push('대항력 발생일이 말소기준권리 설정일보다 <b>' + mkDiffDays(inp.malso, occur) + '일 늦습니다</b>. 말소기준권리보다 후순위 임차권은 경매로 소멸합니다(배당은 확정일자·배당요구 등 별도 요건 확인).');
        }
      }
    }
    res.tenancy = t;

    /* ② 구분등기 미비 상가 — 전체 보증금 합산 */
    var own = mkNum(inp.own), other = mkNum(inp.other), debt = mkNum(inp.debt), bid = mkNum(inp.bid);
    var d = { title: '② 구분등기 미비 상가 — 전체 보증금 합산', v: 'idle', label: '입력 대기', facts: [], notes: [] };
    if (inp.split === 'no') d.notes.push('구분등기 미비 상가 — 상가 전체가 경매 대상이면 다른 호실 임차인의 보증금도 함께 배당을 다툽니다. 2026-06-10 시행 개정 규칙으로 ‘일반’용 정보제공 요청서에서 건물 전체의 임대차 정보를 받을 수 있습니다.');
    else d.notes.push('구분등기가 되어 있으면 해당 호실 단위로 경매 대상이 되어 전체 합산 위험은 달라집니다. 이 계산은 참고용입니다.');
    if (own + other > 0 || bid > 0) {
      var totalDep = own + other;
      var demand = totalDep + debt;
      d.facts.push(['본인(해당) 호실 보증금', manShort(own)]);
      d.facts.push(['다른 호실 선순위 보증금 합계', manShort(other)]);
      d.facts.push(['건물 전체 보증금 합계', '<b>' + manShort(totalDep) + '</b>']);
      d.facts.push(['선순위 담보권 채권액', manShort(debt)]);
      d.facts.push(['총 배당 수요 (보증금 + 선순위 담보권)', '<b>' + manShort(demand) + '</b>']);
      d.facts.push(['예상 낙찰가', manShort(bid)]);
      if (bid > 0) {
        var ratio = Math.round(demand / bid * 1000) / 10;
        d.facts.push(['예상 낙찰가 대비 비율', '<b>' + ratio + '%</b>']);
        d.facts.push(['여유 금액 (낙찰가 − 총 배당 수요)', (bid - demand >= 0 ? '+' : '−') + manShort(Math.abs(bid - demand))]);
        if (ratio <= 70) { d.v = 'safe'; d.label = '안전 — 여유 있음 (70% 이하)'; }
        else if (ratio <= 90) { d.v = 'caution'; d.label = '주의 — 여유가 적음 (70% 초과 ~ 90%)'; }
        else if (ratio <= 100) { d.v = 'danger'; d.label = '위험 — 여유 없음 (90% 초과)'; }
        else { d.v = 'danger'; d.label = '위험 — 배당 부족 (100% 초과)'; }
        if (ratio > 90) d.notes.push('총 배당 수요가 예상 낙찰가의 ' + ratio + '%입니다' + (ratio > 100 ? '. 예상 낙찰가로 배당 수요를 모두 채우지 못해 보증금 회수에 위험이 있습니다.' : '. 배당 여유가 거의 없어 다른 채권·비용에 따라 회수액이 달라질 수 있습니다.'));
      } else {
        d.v = 'caution'; d.label = '주의 — 예상 낙찰가 입력 필요';
        d.notes.push('예상 낙찰가를 입력하면 비율과 여유 금액을 계산합니다.');
      }
    } else {
      d.notes.push('본인 호실 보증금 · 다른 호실 선순위 보증금 · 예상 낙찰가를 입력하세요.');
    }
    res.deposit = d;

    /* ③ 확정일자 · 현황서 */
    var c = { title: '③ 확정일자 · 상가건물 임대차현황서', v: (inp.confirm === 'yes' ? 'safe' : 'caution'), label: (inp.confirm === 'yes' ? '확정일자 있음 — 우선변제권 요건 충족' : '확정일자 없음 — 우선변제권 없음'), facts: [], notes: [] };
    c.facts.push(['확정일자', (inp.confirm === 'yes' ? '있음' : '없음')]);
    c.notes.push(inp.confirm === 'yes' ? '대항력 요건(인도 + 사업자등록)과 확정일자를 갖추면 후순위 권리자보다 우선해 보증금을 배당받을 수 있습니다(상가건물 임대차보호법 제5조).' : '확정일자가 없어도 <b>대항력</b>은 건물 인도 + 사업자등록으로 생기지만, <b>우선변제권</b>은 확정일자가 있어야 합니다. 2026-02-20부터는 확정일자 없이도 상가건물 임대차현황서를 발급받을 수 있습니다.');
    res.confirm = c;

    /* 종합 판정 */
    var core = [t.v, d.v];
    if (core.indexOf('danger') >= 0) res.overall = 'danger';
    else if (core.indexOf('caution') >= 0) res.overall = 'caution';
    else if (core.indexOf('idle') >= 0) res.overall = (core[0] === 'idle' && core[1] === 'idle') ? 'idle' : 'caution';
    else res.overall = 'safe';
    return res;
  }

  var MK_HOWTO = '<div class="mk-howto">' +
    '<h4>📄 상가건물 임대차현황서 발급 안내 <span class="muted">(2026-02-20 제도 개선 · 2026-06-10 개정 규칙)</span></h4>' +
    '<ol class="mk-steps">' +
    '<li><b>어디서</b> — 국세청 홈택스(신청/제출 → 임대차 정보제공 요청서) 또는 상가 소재지 관할 세무서</li>' +
    '<li><b>누가</b> — 이해관계인(임대인·임차인, 건물 소유자, 등기된 권리자 등). 임대차계약을 체결하려는 자는 임대인의 동의를 받아 요청</li>' +
    '<li><b>서식</b> — 별지 제4호 ‘임대차 정보제공 요청서’ → 별지 제6호 ‘상가건물 임대차현황서’. 구분등기 미비 상가는 ‘일반’용으로 건물 전체 임대차 정보 요청 가능</li>' +
    '<li><b>준비물</b> — 신분증, 이해관계 증빙(임대차계약서·등기사항증명서 등). 계약 체결하려는 자는 임대인 동의서</li>' +
    '<li><b>처리</b> — 즉시(근무시간 내 3시간) · 수수료 없음 · 문의 국세청 126</li>' +
    '</ol>' +
    '<p class="muted" style="margin:6px 0 0">현황서에 <b>사업자등록신청일과 정정신고일이 분리 병기</b>되며, 확정일자 유무와 관계없이 발급됩니다.</p>' +
    '<div class="mk-links">' +
    '<a href="https://www.scourt.go.kr/portal/news/NewsViewAction.work?gubun=6&amp;seqnum=2945" target="_blank" rel="noopener">대법원 보도자료 ↗</a>' +
    '<a href="https://www.lawtimes.co.kr/news/articleView.html?idxno=219973" target="_blank" rel="noopener">법률신문 해설 ↗</a>' +
    '<a href="https://www.gov.kr/mw/AA020InfoCappView.do?CappBizCD=12100000288" target="_blank" rel="noopener">정부24 민원안내 ↗</a>' +
    '<a href="https://www.law.go.kr/LSW/lsLinkCommonInfo.do?chrClsCd=010202&amp;lsJoLnkSeq=1033113623" target="_blank" rel="noopener">상가건물 임대차보호법 제3조 ↗</a>' +
    '</div></div>';

  function mkBadgeCls(v) { return v === 'danger' ? 'grade-high' : v === 'caution' ? 'grade-caution' : v === 'safe' ? 'grade-low' : 'grade-idle'; }
  function mkCardHtml(c, extra) {
    var facts = c.facts.length ? '<div class="mk-facts">' + c.facts.map(function (f) { return '<div class="mk-f"><span class="k">' + f[0] + '</span><span class="v">' + f[1] + '</span></div>'; }).join('') + '</div>' : '';
    var notes = c.notes.length ? '<ul class="mk-notes">' + c.notes.map(function (n) { return '<li>' + n + '</li>'; }).join('') + '</ul>' : '';
    return '<div class="mk-card mk-' + c.v + '">' +
      '<div class="mk-card-head"><b>' + esc(c.title) + '</b><span class="grade-badge ' + mkBadgeCls(c.v) + '">' + esc(c.label) + '</span></div>' +
      facts + notes + (extra || '') + '</div>';
  }

  /* 상가 대항력 체크 — 잠김 상태: ① 대항력 발생일 판정만 무료 맛보기, 나머지·종합 판정은 잠금 */
  function renderMarketLocked(res) {
    var out = $('#mkResult'); if (!out) return;
    out.innerHTML =
      '<div class="res-card" id="mkReport"><div class="mk-sum">' +
        '<span class="grade-badge grade-idle">🔒 종합 판정 잠금</span>' +
        '<p class="res-desc">종합 판정과 전체 체크 결과(② 구분등기 미비 상가 전체 보증금 합산 · ③ 확정일자 · 상가건물 임대차현황서 발급 안내)는 <b>이용 코드</b>를 입력하면 열립니다. 아래 <b>① 대항력 발생일 판정</b>은 무료 맛보기로 제공됩니다.</p>' +
      '</div></div>' +
      mkCardHtml(res.tenancy) +
      '<div class="res-card lock-panel-card">' +
        '<div class="lock-head"><span aria-hidden="true">🔒</span> <b>PRO 잠금 · 전체 체크 결과</b></div>' +
        '<p>② 구분등기 미비 상가 — 전체 보증금 합산(예상 낙찰가 대비 배당 비율 판정) · ③ 확정일자 · 상가건물 임대차현황서 발급 안내 · 종합 판정 · 결과 인쇄/PDF는 <b>이용 코드</b>를 입력하면 열립니다.</p>' +
        '<div class="lock-actions"><button type="button" class="btn btn-primary" data-open-gate="1">🔑 코드 입력하기</button></div>' +
      '</div>' +
      '<div class="disclaimer"><b>법률 고지:</b> 이 리포트는 참고용 체크 결과이며 법률 자문이 아닙니다. 최종 권리분석·입찰 판단은 등기부등본·매각물건명세서·현황조사서·상가건물 임대차현황서 원문 확인이 필수입니다. 배당 비율 기준(70%·90%)은 이 도구의 참고 기준이며, 최우선변제·당해세·집행비용·배당순위는 반영하지 않았습니다.</div>';
  }

  function renderMarket(res) {
    var out = $('#mkResult'); if (!out) return;
    if (!gateUnlocked()) { renderMarketLocked(res); return; }
    var ov = res.overall;
    var lbl = ov === 'danger' ? '종합 판정: 위험 — 즉시 확인 필요' : ov === 'caution' ? '종합 판정: 주의 — 추가 확인 필요' : ov === 'safe' ? '종합 판정: 안전 — 입력 기준 통과' : '종합 판정: 입력 대기';
    var desc = ov === 'danger' ? '입력값 기준으로 대항력 인수 또는 배당에서 위험 신호가 있습니다. 등기부등본·매각물건명세서·상가건물 임대차현황서 원문으로 확인하세요.' : ov === 'caution' ? '입력이 더 필요하거나 경계에 있습니다. 빠진 항목을 채우고 공부 원문을 확인하세요.' : ov === 'safe' ? '입력값 기준으로 말소기준권리보다 늦고 배당 여유가 있습니다. 최종 판단은 등기부·매각물건명세서로 확인하세요.' : '왼쪽에 날짜와 금액을 입력한 뒤 [체크 실행]을 누르면 이곳에 판정 리포트가 표시됩니다.';
    out.innerHTML =
      '<div class="res-card" id="mkReport"><div class="mk-sum">' +
        '<span class="grade-badge ' + mkBadgeCls(ov) + '">' + lbl + '</span>' +
        '<p class="res-desc">' + desc + '</p>' +
      '</div></div>' +
      mkCardHtml(res.tenancy) +
      mkCardHtml(res.deposit) +
      mkCardHtml(res.confirm, MK_HOWTO) +
      '<div class="disclaimer"><b>법률 고지:</b> 이 리포트는 참고용 체크 결과이며 법률 자문이 아닙니다. 최종 권리분석·입찰 판단은 등기부등본·매각물건명세서·현황조사서·상가건물 임대차현황서 원문 확인이 필수입니다. 배당 비율 기준(70%·90%)은 이 도구의 참고 기준이며, 최우선변제·당해세·집행비용·배당순위는 반영하지 않았습니다.</div>';
  }

  function runMarket() {
    var inp = mkRead();
    renderMarket(mkEvaluate(inp));
  }

  function initMarket() {
    var ids = ['mkFirstReg', 'mkCorrectReg', 'mkMalso', 'mkDelivered', 'mkSplit', 'mkOwnDeposit', 'mkOtherDeposit', 'mkSeniorDebt', 'mkBidPrice', 'mkConfirm'];
    ids.forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', runMarket);
      el.addEventListener('change', runMarket);
    });
    var bRun = $('#mkRun'); if (bRun) bRun.addEventListener('click', function () { runMarket(); toast('상가 대항력 체크 결과를 갱신했습니다'); });
    var bR = $('#mkReset'); if (bR) bR.addEventListener('click', function () {
      ids.forEach(function (id) { var el = document.getElementById(id); if (!el) return; if (el.tagName === 'SELECT') el.selectedIndex = 0; else el.value = ''; });
      runMarket(); toast('입력을 초기화했습니다');
    });
    var bP = $('#mkPrint'); if (bP) bP.addEventListener('click', function () { if (!gateUnlocked()) { openGate(); toast('코드 입력 후 결과 인쇄/PDF를 이용할 수 있습니다'); return; } window.print(); });
    runMarket();
  }

  /* ================= 초기화 ================= */
  document.addEventListener('DOMContentLoaded', function () {
    bindRadarFilters(); initRegionFilter(); renderStats(); renderRadar();
    bindAnalyzer(); renderSaved(); bindVacant(); initMarket();
    // 히어로 버튼
    var ha = $('#heroAnalyzerBtn'); if (ha) ha.addEventListener('click', function () { switchTab('analyzer'); });
    var hm = $('#heroMarketBtn'); if (hm) hm.addEventListener('click', function () { switchTab('market'); });
    var hv = $('#heroVacantBtn'); if (hv) hv.addEventListener('click', function () { switchTab('vacant'); });
    var ti = $('#topInstall'); if (ti) ti.addEventListener('click', function () {
      if (window.PWAInstall && typeof window.PWAInstall.open === 'function') window.PWAInstall.open();
      else toast('브라우저 메뉴의 [홈 화면에 추가]를 이용해 주세요');
    });
    // 마지막 판별 결과 복원
    try {
      var last = JSON.parse(localStorage.getItem('cha_last_v1') || 'null');
      if (last && last.inp) {
        setInputs(Object.assign({}, last.inp, { _checked: last.checked }));
        currentLabel = last.label || '';
        renderAutoChecks();
        lastResult = last;
        renderResult(last);
      }
    } catch (e) {}
    // 해시 라우팅
    var h = (location.hash || '').replace('#', '');
    if (h && VIEWS[h]) switchTab(h, false);
    else document.body.setAttribute('data-tab', 'radar');
    // 탭 버튼 외부에서 switchTab 호출용
    window.__chaSwitchTab = switchTab;
    // 잠금 해제/재잠금 시 화면 즉시 갱신 (gate.js 가 psj-gate-change 발송)
    document.addEventListener('psj-gate-change', function () {
      renderRadar();
      if (lastResult) renderResult(lastResult);
      runMarket();
    });
  });
})();
