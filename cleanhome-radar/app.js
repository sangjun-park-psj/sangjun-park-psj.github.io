/* 위장임차인 판별기 — app.js */
(function () {
  'use strict';
  var DATA = window.CH_DATA;
  var ENG = window.CHA_ENGINE;
  var BASE_DATE = '2026-12-26';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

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
  var VIEWS = { radar: ['tabRadar', 'viewRadar'], analyzer: ['tabAnalyzer', 'viewAnalyzer'], vacant: ['tabVacant', 'viewVacant'], guide: ['tabGuide', 'viewGuide'] };
  function switchTab(key, push) {
    Object.keys(VIEWS).forEach(function (k) {
      var btn = document.getElementById(VIEWS[k][0]), view = document.getElementById(VIEWS[k][1]);
      var on = (k === key);
      if (btn) { btn.classList.toggle('is-active', on); btn.setAttribute('aria-selected', on ? 'true' : 'false'); }
      if (view) view.classList.toggle('is-active', on);
    });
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
    if (cnt) cnt.textContent = '표시 ' + items.length + '건 / 전체 ' + allItems().length + '건';
    var grid = $('#cardGrid');
    if (!items.length) { grid.innerHTML = '<div class="empty">조건에 맞는 물건이 없습니다. 필터를 조정해 보세요.</div>'; return; }
    grid.innerHTML = items.map(function (x) {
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

  function openModal(id) { var m = document.getElementById(id); if (m) { m.hidden = false; document.body.style.overflow = 'hidden'; } }
  function closeModal(id) { var m = document.getElementById(id); if (m) { m.hidden = true; document.body.style.overflow = ''; } }

  function showDetail(tid) {
    var x = findItem(tid); if (!x) return;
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

  var currentLabel = '';

  function prefillAnalyzer(tid) {
    var x = findItem(tid); if (!x) return;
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
      if (!lastResult) { toast('먼저 [판별 실행]을 해 주세요'); return; }
      var arr = loadSaved();
      arr.unshift({ ts: new Date().toISOString(), label: lastResult.label || '수동 입력 판별', score: lastResult.res.score, gradeLabel: lastResult.res.grade.label, inp: lastResult.inp, checked: lastResult.checked });
      writeSaved(arr); renderSaved(); toast('판별 결과를 이 기기에 저장했습니다');
    });
    var bE = $('#btnExport'); if (bE) bE.addEventListener('click', function () {
      if (!lastResult) { toast('먼저 [판별 실행]을 해 주세요'); return; }
      var payload = { app: '위장임차인 판별기', generatedAt: new Date().toISOString(), input: lastResult.inp, checked: lastResult.checked, score: lastResult.res.score, grade: lastResult.res.grade.label, domainScores: lastResult.res.domainScores.map(function (d) { return { domain: d.dom.name, score: d.score, weight: d.dom.weight }; }), evidence: lastResult.res.cards.map(function (c) { return { domain: c.dom.name, item: c.it.label, points: c.it.w, meaning: c.it.ev.mean, law: c.it.ev.law, prove: c.it.ev.prove, source: c.it.ev.src }; }) };
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = '위장임차인_판별결과_' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      toast('JSON 파일로 내보냈습니다');
    });
    var bP = $('#btnPrint'); if (bP) bP.addEventListener('click', function () { if (!lastResult) { toast('먼저 [판별 실행]을 해 주세요'); return; } window.print(); });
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

  /* ================= 초기화 ================= */
  document.addEventListener('DOMContentLoaded', function () {
    bindRadarFilters(); initRegionFilter(); renderStats(); renderRadar();
    bindAnalyzer(); renderSaved(); bindVacant();
    // 히어로 버튼
    var ha = $('#heroAnalyzerBtn'); if (ha) ha.addEventListener('click', function () { switchTab('analyzer'); });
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
    // 탭 버튼 외부에서 switchTab 호출용
    window.__chaSwitchTab = switchTab;
  });
})();
