/* 국토선점 × 탱크옥션 경매 레이더 v2 — 메인 스크립트
 *  메인 탭 = 알짜 경매 물건 리스트(필터·정렬·D-day·상세 모달)
 *  「참고 근거」 탭 = 3단 계획 · 2차 공공기관 지방이전 설명
 *  무료 = 요약 통계 + 기일 임박 맛보기 2건 + 참고 근거 탭
 *  잠금 상세 = 코드 해제 시 LandRadarGate 로 복호화한 details 병합
 */
(function () {
  'use strict';

  var D = window.LAND_RADAR;
  if (!D) return;
  var META = D.meta || {};

  var state = {
    tab: 'radar',
    role: null,
    details: null,       // id -> detail
    filters: { group: 'all', type: 'all', disc: 'all', axis: 'all', sort: 'dday', soon: false }
  };

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- 숫자 포맷 ---------- */
  function comma(n) {
    if (n == null || isNaN(n)) return '-';
    return String(Math.round(Number(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function wonShort(n) {
    if (n == null || isNaN(n)) return '-';
    var eok = n / 100000000;
    if (eok >= 1) {
      var v = Math.round(eok * 10) / 10;
      return v + '억';
    }
    var man = Math.round(n / 10000);
    return comma(man) + '만';
  }
  function wonFull(n) { return n == null ? '-' : comma(n) + '원'; }
  function shortDate(d) { return d ? d.slice(5).replace('-', '.') : ''; }
  function dow(d) {
    try {
      var p = d.split('-'); var dt = new Date(+p[0], +p[1] - 1, +p[2]);
      return '일월화수목금토'.charAt(dt.getDay());
    } catch (e) { return ''; }
  }
  function ddayText(d) { return d > 0 ? ('D-' + d) : (d === 0 ? 'D-DAY' : ('D+' + (-d))); }
  function ddayCls(d) { return d <= 7 ? '' : (d <= 21 ? 'warm' : 'cool'); }

  /* ---------- 용도 그룹 ---------- */
  var TYPE_GROUPS = ['토지(대지)', '농지·임야', '주택', '공장·지식산업센터', '기타'];
  function typeGroup(t) {
    t = String(t || '');
    if (t.indexOf('지식산업센터') >= 0) return '공장·지식산업센터';
    if (t.indexOf('공장') >= 0) return '공장·지식산업센터';
    if (t.indexOf('주택') >= 0) return '주택';
    if (t.indexOf('대지') >= 0) return '토지(대지)';
    if (t.indexOf('답') >= 0 || t.indexOf('전') === 0 || t.indexOf('임야') >= 0 || t.indexOf('잡종지') >= 0) return '농지·임야';
    return '기타';
  }

  /* ---------- 데이터 병합 ---------- */
  function itemsAll() {
    var det = state.details || {};
    return D.items.map(function (t) {
      if (!t.locked) return t;
      var d = det[t.id];
      if (!d) return t;
      var m = {};
      Object.keys(t).forEach(function (k) { m[k] = t[k]; });
      Object.keys(d).forEach(function (k) { if (d[k] !== undefined) m[k] = d[k]; });
      m.locked = false; m.unlockedDetail = true;
      return m;
    });
  }

  function discardBucket(r) {
    if (r <= 20) return 'low';
    if (r <= 30) return 'mid';
    return 'high';
  }

  function filtered() {
    var f = state.filters;
    var arr = itemsAll().filter(function (it) {
      if (f.group !== 'all' && it.region_group !== f.group) return false;
      if (f.type !== 'all' && typeGroup(it.type) !== f.type) return false;
      if (f.disc !== 'all' && discardBucket(it.ratio_pct) !== f.disc) return false;
      if (f.axis !== 'all') {
        var at = (it.basis && it.basis.axis_title) || it.axis_title || '';
        if (at !== f.axis) return false;
      }
      if (f.soon && it.d_day > 14) return false;
      return true;
    });
    if (f.sort === 'dday') arr.sort(function (a, b) { return a.d_day - b.d_day || b.pick_score - a.pick_score; });
    else if (f.sort === 'disc') arr.sort(function (a, b) { return a.ratio_pct - b.ratio_pct || a.d_day - b.d_day; });
    else arr.sort(function (a, b) { return b.pick_score - a.pick_score || a.d_day - b.d_day; });
    return arr;
  }

  /* ---------- 통계 ---------- */
  function renderStats() {
    var s = META.stats || {};
    var el = $('#statsRow');
    if (!el) return;
    var cells = [
      { k: '추천 경매 물건', v: s.total, u: '건', s: '기일 지난 물건 제외' },
      { k: '탱크옥션 직접 확인', v: s.verified, u: '건', s: '2026-12-26 상세페이지' },
      { k: '제휴 비서 보고', v: s.partner, u: '건', s: '미검증 배지로 구분' },
      { k: '평균 할인율', v: s.avg_discount, u: '%', s: '최저입찰가 ÷ 감정가' },
      { k: '14일 내 기일', v: s.within_14, u: '건', s: '7일 내 ' + (s.within_7 || 0) + '건' },
      { k: '최고 할인', v: s.best_discount, u: '%', s: '감정가 대비 최저가' }
    ];
    el.innerHTML = cells.map(function (c) {
      return '<div class="stat"><div class="k">' + esc(c.k) + '</div><div class="v">' + esc(c.v) + '<small>' + esc(c.u) + '</small></div><div class="s">' + esc(c.s) + '</div></div>';
    }).join('');
  }

  /* ---------- 필터 UI ---------- */
  function fillFilters() {
    var groups = {};
    var axes = {};
    D.items.forEach(function (it) {
      groups[it.region_group] = (groups[it.region_group] || 0) + 1;
      var at = (it.basis && it.basis.axis_title) || it.axis_title || '';
      if (at) axes[at] = (axes[at] || 0) + 1;
    });
    var gsel = $('#fGroup');
    gsel.innerHTML = '<option value="all">전체 지역</option>' + Object.keys(groups).map(function (g) {
      return '<option value="' + esc(g) + '">' + esc(g) + ' (' + groups[g] + ')</option>';
    }).join('');
    var tsel = $('#fType');
    tsel.innerHTML = '<option value="all">전체 용도</option>' + TYPE_GROUPS.map(function (g) {
      var n = D.items.filter(function (it) { return typeGroup(it.type) === g; }).length;
      return n ? '<option value="' + esc(g) + '">' + esc(g) + ' (' + n + ')</option>' : '';
    }).join('');
    var asel = $('#fAxis');
    asel.innerHTML = '<option value="all">전체 선점축</option>' + Object.keys(axes).sort().map(function (a) {
      return '<option value="' + esc(a) + '">' + esc(a) + ' (' + axes[a] + ')</option>';
    }).join('');
  }

  /* ---------- 카드 ---------- */
  function sourceBadge(it) {
    if (it.source === 'verified_tankauction') return '<span class="badge b-src-ok">탱크옥션 확인</span>';
    return '<span class="badge b-src-partner">제휴 비서 보고</span>';
  }

  function cardHtml(it) {
    var lock = !!it.locked;
    var axis = (it.basis && it.basis.axis_title) || it.axis_title || '';
    var flags = it.flags || [];
    var flagsHtml = '';
    if (!lock) {
      flagsHtml = flags.slice(0, 3).map(function (f) { return '<span class="tag warn">' + esc(f) + '</span>'; }).join('');
      if (it.rights_level === '주의') flagsHtml = '<span class="tag warn">권리 주의</span>' + flagsHtml;
    }
    var ddayBadge = '<span class="badge b-dday ' + ddayCls(it.d_day) + '">' + esc(ddayText(it.d_day)) + '</span>';
    var discBadge = '<span class="badge b-disc">감정가 대비 ' + esc(it.ratio_pct) + '%</span>';
    var freeBadge = it.is_free_preview ? '<span class="badge b-free">무료 맛보기</span>' : '';
    var lockBadge = lock ? '<span class="badge b-lock">🔒 상세 잠금</span>' : '';
    var title, body;
    if (lock) {
      title = '<h3 class="card-title">' + esc(it.region) + ' · ' + esc(it.type) + '<span class="sub">기일 ' + esc(it.bid_date) + ' (' + esc(dow(it.bid_date)) + ') ' + esc(it.bid_time) + '</span></h3>';
      body = '' +
        '<div class="card-meta">' +
          (axis ? '<span class="tag axis">' + esc(axis) + '</span>' : '') +
        '</div>' +
        '<div class="card-lockline"><span>🔒</span><span class="bar"></span><span>사건번호·주소·권리</span></div>' +
        '<div class="card-foot"><span class="note">이용 코드로 상세 열람</span><button type="button" class="card-btn gold" data-open-locked="' + esc(it.id) + '">코드 입력하고 열기</button></div>';
    } else {
      title = '<h3 class="card-title">' + esc(it.case_no) + ' <span class="sub">' + esc(it.address) + '</span></h3>';
      body = '' +
        '<div class="card-nums">' +
          '<div class="n"><span>감정가</span><b>' + esc(wonShort(it.appraised)) + '</b></div>' +
          '<div class="n"><span>최저입찰가</span><b>' + esc(wonShort(it.min_bid)) + '</b></div>' +
          '<div class="n"><span>유찰</span><b>' + esc(it.fail_count == null ? '-' : it.fail_count) + '회' + (it.current_round ? ' (' + esc(it.current_round) + '차)' : '') + '</b></div>' +
        '</div>' +
        '<div class="card-meta">' +
          '<span class="tag">' + esc(it.type) + '</span>' +
          (axis ? '<span class="tag axis">' + esc(axis) + '</span>' : '') +
          flagsHtml +
        '</div>' +
        '<div class="card-foot"><span class="note">' + esc(shortDate(it.bid_date)) + ' (' + esc(dow(it.bid_date)) + ') ' + esc(it.bid_time) + ' · ' + esc(it.court || '') + '</span><button type="button" class="card-btn teal" data-open-detail="' + esc(it.id) + '">상세 보기</button></div>';
    }
    return '<article class="card ' + (it.locked ? 'is-locked' : '') + (it.is_free_preview ? ' is-free' : '') + '" data-id="' + esc(it.id) + '">' +
      '<div class="card-top"><span class="rank">#' + esc(it.rank) + '</span>' + ddayBadge + discBadge + freeBadge + lockBadge + sourceBadge(it) + '</div>' +
      title + body + '</article>';
  }

  function renderList() {
    var arr = filtered();
    var grid = $('#listGrid');
    grid.innerHTML = arr.map(cardHtml).join('');
    $('#emptyState').hidden = arr.length > 0;
    var total = D.items.length;
    var lockedN = D.items.filter(function (x) { return x.locked; }).length;
    var unlockedN = total - lockedN;
    var txt = '<b>' + arr.length + '건</b> 표시 <small>· 전체 ' + total + '건 · 상세 열람 ' + unlockedN + '건 · 잠금 ' + lockedN + '건</small>';
    if (state.role) txt += ' <small>· ' + (state.role === 'owner' ? '대표 모드' : '이용 코드 해제') + '</small>';
    $('#listCount').innerHTML = txt;
  }

  /* ---------- 잠금 상태 UI ---------- */
  function renderLockState() {
    var lockedN = D.items.filter(function (x) { return x.locked; }).length;
    var total = D.items.length;
    var unlocked = !!state.role;
    $('#lockBanner').hidden = unlocked;
    $('#unlockBanner').hidden = !unlocked;
    var el1 = $('#lockedCountTxt'); if (el1) el1.textContent = lockedN;
    var el2 = $('#gateLockedCount'); if (el2) el2.textContent = lockedN;
    var el3 = $('#totalCountTxt'); if (el3) el3.textContent = total;
    var chip = $('#roleChip');
    if (unlocked) {
      chip.hidden = false;
      chip.textContent = state.role === 'owner' ? '👑 대표 모드' : '🔓 PRO 이용 중';
      $('#gateBtn').textContent = '🔓 해제됨';
      $('#unlockTitle').textContent = state.role === 'owner' ? '대표 모드로 열렸습니다.' : '잠금 해제 완료.';
    } else {
      chip.hidden = true;
      chip.textContent = '';
      $('#gateBtn').textContent = '🔑 코드 입력';
    }
    renderList();
  }

  /* ---------- 모달 공통 ---------- */
  var lastFocus = null;
  function openModal(id) {
    lastFocus = document.activeElement;
    var m = $('#' + id);
    if (m) { m.hidden = false; document.body.style.overflow = 'hidden'; }
  }
  function closeModal(id) {
    var m = $('#' + id);
    if (m) m.hidden = true;
    if ($('#gateModal').hidden && $('#detailModal').hidden) document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }
  function closeAllModals() { closeModal('gateModal'); closeModal('detailModal'); }

  function toast(msg) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.hidden = true; }, 2600);
  }

  /* ---------- 코드 입력 게이트 ---------- */
  function openGate() {
    $('#gateErr').hidden = true;
    $('#gateCode').value = '';
    openModal('gateModal');
    setTimeout(function () { try { $('#gateCode').focus(); } catch (e) {} }, 60);
  }

  function submitGate(e) {
    if (e) e.preventDefault();
    var code = $('#gateCode').value;
    var errEl = $('#gateErr');
    var btn = $('#gateSubmit');
    errEl.hidden = true;
    if (!code.trim()) { errEl.textContent = '코드를 입력해 주세요.'; errEl.hidden = false; return; }
    btn.disabled = true; btn.textContent = '확인 중…';
    window.LandRadarGate.unlock(code).then(function (res) {
      state.role = res.role; state.details = res.details;
      btn.disabled = false; btn.textContent = '잠금 해제';
      closeModal('gateModal');
      renderLockState();
      toast(res.role === 'owner' ? '👑 대표 모드로 전체 상세가 열렸습니다.' : '🔓 잠금 해제 완료 — 전체 상세가 열렸습니다.');
    }).catch(function (err) {
      btn.disabled = false; btn.textContent = '잠금 해제';
      var m = err && err.message;
      var msg = '코드가 올바르지 않습니다. 다시 확인해 주세요.';
      if (m === 'insecure') msg = '이 브라우저에서는 https 주소로 열었을 때만 코드 확인이 됩니다.';
      else if (m === 'empty') msg = '코드를 입력해 주세요.';
      else if (m === 'nogate') msg = '잠금 정보를 불러오지 못했습니다. 페이지를 새로고침해 주세요.';
      errEl.textContent = msg; errEl.hidden = false;
    });
  }

  function relock() {
    window.LandRadarGate.clear();
    state.role = null; state.details = null;
    renderLockState();
    toast('🔒 다시 잠갔습니다.');
  }

  /* ---------- 상세 모달 ---------- */
  function findItem(id) {
    var arr = itemsAll();
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
    return null;
  }

  function openDetail(id) {
    var it = findItem(id);
    if (!it) return;
    if (it.locked) { openGate(); return; }
    var flags = (it.flags || []).map(function (f) { return '<span class="tag warn">' + esc(f) + '</span>'; }).join('');
    var notes = (it.notes || []).map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('');
    var b = it.basis || {};
    var html = '' +
      '<div class="d-head">' +
        '<span class="rank">#' + esc(it.rank) + '</span>' +
        '<span class="badge b-dday ' + ddayCls(it.d_day) + '">' + esc(ddayText(it.d_day)) + '</span>' +
        '<span class="badge b-disc">감정가 대비 ' + esc(it.ratio_pct) + '%</span>' +
        sourceBadge(it) +
        (it.is_free_preview ? '<span class="badge b-free">무료 맛보기</span>' : '') +
        (it.rights_level ? '<span class="tag ' + (it.rights_level === '주의' ? 'warn' : '') + '">권리분석 ' + esc(it.rights_level) + '</span>' : '') +
      '</div>' +
      '<h2 class="d-title" id="detailTitle">' + esc(it.case_no) + ' · ' + esc(it.type) + '</h2>' +
      '<p class="d-addr">' + esc(it.address) + '</p>' +
      '<div class="d-grid">' +
        '<div class="d-cell"><div class="k">감정가</div><div class="v">' + esc(wonShort(it.appraised)) + '</div><div class="s">' + esc(wonFull(it.appraised)) + '</div></div>' +
        '<div class="d-cell hl"><div class="k">최저입찰가</div><div class="v">' + esc(wonShort(it.min_bid)) + '</div><div class="s">' + esc(wonFull(it.min_bid)) + '</div></div>' +
        '<div class="d-cell"><div class="k">매각기일</div><div class="v">' + esc(shortDate(it.bid_date)) + ' (' + esc(dow(it.bid_date)) + ') ' + esc(it.bid_time) + '</div><div class="s">' + esc(it.bid_date) + '</div></div>' +
        '<div class="d-cell"><div class="k">유찰 · 회차</div><div class="v">' + esc(it.fail_count == null ? '-' : it.fail_count) + '회' + (it.current_round ? ' · ' + esc(it.current_round) + '차' : '') + '</div></div>' +
        '<div class="d-cell"><div class="k">면적</div><div class="v" style="font-size:14px">' + esc(it.area_text || '-') + '</div></div>' +
        '<div class="d-cell"><div class="k">담당 법원</div><div class="v" style="font-size:14px">' + esc(it.court || '-') + '</div><div class="s">' + esc(it.court_tel || '') + '</div></div>' +
      '</div>' +

      '<div class="d-sec"><h3>권리 · 점유 유의사항</h3><p>' + esc(it.rights_note || '-') + '</p>' +
        ((flags || it.special_tag) ? '<div class="d-tags">' + (it.special_tag ? '<span class="tag warn">' + esc(it.special_tag) + '</span>' : '') + flags + '</div>' : '') +
      '</div>' +

      (notes ? '<div class="d-sec"><h3>메모</h3><ul class="d-list">' + notes + '</ul></div>' : '') +

      '<div class="d-sec"><h3>용도지역지구</h3><p>' + esc(it.land_use || '-') + '</p></div>' +

      '<div class="d-sec"><h3>3단 계획 · 지방이전 근거</h3>' +
        '<div class="d-basis">' + esc(it.basis_3tier || it.partner_basis_3tier || '-') + '</div>' +
        (b.axis_title ? '<div class="d-tags"><span class="tag axis">선점축: ' + esc(b.axis_title) + '</span>' +
           (b.axis_district ? '<span class="tag">' + esc(b.axis_district) + '</span>' : '') +
           (b.axis_stage ? '<span class="tag">' + esc(b.axis_stage) + (b.axis_term ? ' · ' + esc(b.axis_term) : '') + '</span>' : '') + '</div>' : '') +
      '</div>' +

      '<div class="d-sec"><h3>사건 정보</h3>' +
        '<div class="d-kv">' +
          '<div><span class="k">사건번호</span><span>' + esc(it.case_no) + '</span></div>' +
          '<div><span class="k">탱크옥션 tid</span><span>' + esc(it.tid) + '</span></div>' +
          '<div><span class="k">소유자</span><span>' + esc(it.owner || '-') + '</span></div>' +
          '<div><span class="k">채무자</span><span>' + esc(it.debtor || '-') + '</span></div>' +
          '<div><span class="k">채권자</span><span>' + esc(it.creditor || '-') + '</span></div>' +
          '<div><span class="k">개시결정</span><span>' + esc((it.commence_date || '-') + ' ' + (it.commence_type || '')) + '</span></div>' +
          '<div><span class="k">말소기준일</span><span>' + esc(it.malso_date || '-') + '</span></div>' +
          '<div><span class="k">배당요구종기</span><span>' + esc(it.dividend_deadline || '-') + '</span></div>' +
          '<div><span class="k">감정 가격시점</span><span>' + esc(it.price_base_date || '-') + '</span></div>' +
          '<div><span class="k">감정원</span><span>' + esc(it.appraiser || '-') + '</span></div>' +
        '</div>' +
      '</div>' +

      '<div class="d-actions">' +
        (it.url ? '<a class="btn btn-primary" href="' + esc(it.url) + '" target="_blank" rel="noopener noreferrer">탱크옥션 원문 상세 열기 ↗</a>' : '') +
        '<button type="button" class="btn btn-line" data-close="detailModal">닫기</button>' +
      '</div>' +
      '<p class="d-disc">' + esc(it.source_label || '') + ' · 확인일 ' + esc(it.verified_at || '-') + (it.source === 'partner_reported' ? ' · 제휴 비서 보고값은 우리 측 재검증 전입니다.' : '') + '</p>' +
      '<p class="d-disc">본 자료는 투자 권유가 아니며, 권리·점유·배당은 입찰 전 법원 공부로 반드시 재확인하세요.</p>';
    $('#detailBody').innerHTML = html;
    openModal('detailModal');
    setTimeout(function () {
      var mc = $('#detailModal .modal-card');
      if (mc) mc.scrollTop = 0;
    }, 30);
  }

  /* ---------- 참고 근거 탭 ---------- */
  function renderBasis() {
    var el = $('#basisContent');
    if (!el) return;
    var rel = D.relocation || [];
    var regs = D.region_axes || [];
    var h = [];

    h.push('<div class="basis-block">' +
      '<h2>한눈에 — 알짜 레이더가 보는 4단 근거</h2>' +
      '<div class="flow">' +
        '<span class="step">① 제5차 국토종합계획</span><span class="arr">→</span>' +
        '<span class="step">② 시·도 도시기본계획</span><span class="arr">→</span>' +
        '<span class="step">③ 도시관리계획(지구단위·고시)</span><span class="arr">→</span>' +
        '<span class="step">④ 2차 공공기관 지방이전 (2026-12-23)</span>' +
      '</div>' +
      '<p style="margin-top:10px">물건 카드의 <b>선점축</b> 배지는 이 4단 근거를 한 줄로 묶은 것입니다. 위에서부터 「국토 → 기본 → 관리 · 지방이전」 순서로 근거를 확인하세요.</p>' +
      '<p><small>※ 이 탭은 정책·계획 설명입니다. 추천 물건 목록은 「알짜 레이더」 탭에 있습니다.</small></p>' +
    '</div>');

    if (rel.length) {
      h.push('<div class="basis-block"><h2>2차 공공기관 지방이전 배치 (2026-12-23)</h2>' +
        '<p>정부가 확정한 지역별 배치 수와 기관입니다. 지방이전은 「이전확정」 단계로, 배후 수요(주거·상가·업무)를 가장 직접 끌어올리는 축입니다.</p>' +
        '<table class="reloc-table"><thead><tr><th>지역</th><th>곳</th><th>기관(예시)</th><th>특징</th></tr></thead><tbody>' +
        rel.map(function (r) {
          return '<tr><td><b>' + esc(r.name) + '</b></td><td>' + esc(r.count) + '</td><td>' + esc(r.orgs || '') + '</td><td>' + esc(r.focus || '') + '</td></tr>';
        }).join('') +
        '</tbody></table>' +
        (rel[0] && rel[0].timing ? '<p style="margin-top:8px"><small>일정 예시: ' + esc(rel[0].timing) + '</small></p>' : '') +
      '</div>');
    }

    h.push('<div class="basis-block"><h2>권역별 3단 계획 · 선점축 (' + regs.length + '개 시·도)</h2>' +
      '<p>지역을 누르면 그 시·도의 국토종합계획 연계, 도시기본계획, 도시관리계획과 선점축을 펼쳐 볼 수 있습니다.</p>' +
      regs.map(function (r) {
        var pm = r.publicMove || {};
        var axes = r.axes || [];
        return '<details class="reg"><summary>' +
          esc(r.short) + ' <span class="cnt">선점축 ' + axes.length + '</span>' +
          (pm.count ? '<span class="cnt">지방이전 ' + esc(pm.count) + '곳</span>' : '') +
          '<span class="arrow">▶</span></summary>' +
          '<div class="reg-body">' +
            (r.vision ? '<h4>시·도 비전</h4><p>' + esc(r.vision) + '</p>' : '') +
            (r.nationalLink ? '<h4>국토종합계획 연계</h4><p>' + esc(r.nationalLink) + '</p>' : '') +
            '<h4>도시기본계획</h4><p><b>' + esc((r.metro && r.metro.title) || '') + '</b>' + (r.metro && r.metro.status ? ' <small>(' + esc(r.metro.status) + ')</small>' : '') + '</p>' +
            ((r.metro && r.metro.structure) ? '<p>' + esc(r.metro.structure) + '</p>' : '') +
            ((r.metro && r.metro.vision) ? '<p>비전: ' + esc(r.metro.vision) + '</p>' : '') +
            ((r.metro && r.metro.note) ? '<p><small>' + esc(r.metro.note) + '</small></p>' : '') +
            '<h4>도시관리계획</h4><p><b>' + esc((r.manage && r.manage.title) || '') + '</b>' + (r.manage && r.manage.status ? ' <small>· ' + esc(r.manage.status) + '</small>' : '') + '</p>' +
            '<ul class="d-list">' + ((r.manage && r.manage.points) || []).map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' +
            (pm.count ? '<h4>2차 공공기관 지방이전</h4><p>' + esc(pm.note || '') + (pm.orgs && pm.orgs.length ? ' — ' + esc(pm.orgs.join(', ')) : '') + '</p>' : '') +
            (axes.length ? '<h4>선점축</h4>' + axes.map(function (a) {
              return '<div class="axis-card">' +
                '<div class="at">' + esc(a.title) + '</div>' +
                '<div class="am">' + esc(a.district) + ' · ' + esc(a.stage || '') + (a.term ? ' · ' + esc(a.term) : '') + '</div>' +
                '<div class="ae"><b>국토</b> ' + esc((a.evidence && a.evidence.national) || '') + '<br><b>기본</b> ' + esc((a.evidence && a.evidence.metro) || '') + '<br><b>관리</b> ' + esc((a.evidence && a.evidence.manage) || '') + '</div>' +
                (((a.risk || []).length) ? '<div class="ae"><b>유의</b> ' + esc(a.risk.join(' / ')) + '</div>' : '') +
                '</div>';
            }).join('') : '') +
          '</div></details>';
      }).join('') +
    '</div>');

    el.innerHTML = h.join('');
  }

  /* ---------- 탭 ---------- */
  var TABS = [
    { key: 'radar', view: 'viewRadar', tab: 'tabRadar' },
    { key: 'quick', view: 'viewQuick', tab: 'tabQuick' },
    { key: 'basis', view: 'viewBasis', tab: 'tabBasis' },
    { key: 'lectures', view: 'viewLectures', tab: 'tabLectures' }
  ];
  function switchTab(tab) {
    if (!TABS.some(function (t) { return t.key === tab; })) tab = 'radar';
    state.tab = tab;
    TABS.forEach(function (t) {
      var on = t.key === tab;
      var view = $('#' + t.view);
      var btn = $('#' + t.tab);
      if (view) view.hidden = !on;
      if (btn) {
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-selected', on ? 'true' : 'false');
      }
    });
    try { history.replaceState(null, '', tab === 'radar' ? location.pathname + location.search : '#' + tab); } catch (e) {}
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }

  /* ---------- 이벤트 ---------- */
  function wire() {
    $('#tabRadar').addEventListener('click', function () { switchTab('radar'); });
    $('#tabQuick').addEventListener('click', function () { switchTab('quick'); });
    $('#tabBasis').addEventListener('click', function () { switchTab('basis'); });
    $('#tabLectures').addEventListener('click', function () { switchTab('lectures'); });
    $('#heroBasisBtn').addEventListener('click', function () { switchTab('basis'); });
    $('#gateBasisLink').addEventListener('click', function (e) { e.preventDefault(); closeModal('gateModal'); switchTab('basis'); });

    ['#gateBtn', '#heroGateBtn', '#bannerGateBtn', '#qkGateBtn'].forEach(function (sel) {
      var b = $(sel); if (b) b.addEventListener('click', function () {
        if (state.role) { toast('이미 열려 있습니다 · 다시 잠그려면 [잠금] 을 누르세요'); return; }
        openGate();
      });
    });
    $('#relockBtn').addEventListener('click', relock);
    $('#gateForm').addEventListener('submit', submitGate);

    var topInstall = $('#topInstall');
    if (topInstall) topInstall.addEventListener('click', function () {
      if (window.PWAInstall && window.PWAInstall.open) window.PWAInstall.open();
      else alert('브라우저 메뉴의 [앱 설치] 또는 [홈 화면에 추가]를 이용해 주세요.');
    });

    // 필터
    $('#fGroup').addEventListener('change', function (e) { state.filters.group = e.target.value; renderList(); });
    $('#fType').addEventListener('change', function (e) { state.filters.type = e.target.value; renderList(); });
    $('#fDisc').addEventListener('change', function (e) { state.filters.disc = e.target.value; renderList(); });
    $('#fAxis').addEventListener('change', function (e) { state.filters.axis = e.target.value; renderList(); });
    $('#fSort').addEventListener('change', function (e) { state.filters.sort = e.target.value; renderList(); });
    $('#fSoon').addEventListener('change', function (e) { state.filters.soon = e.target.checked; renderList(); });
    $('#fReset').addEventListener('click', function () {
      state.filters = { group: 'all', type: 'all', disc: 'all', axis: 'all', sort: 'dday', soon: false };
      $('#fGroup').value = 'all'; $('#fType').value = 'all'; $('#fDisc').value = 'all';
      $('#fAxis').value = 'all'; $('#fSort').value = 'dday'; $('#fSoon').checked = false;
      renderList();
    });

    // 카드 클릭 (위임)
    document.addEventListener('click', function (e) {
      var t = e.target;
      var openLocked = t.closest ? t.closest('[data-open-locked]') : null;
      if (openLocked) { e.stopPropagation(); openGate(); return; }
      var openDet = t.closest ? t.closest('[data-open-detail]') : null;
      if (openDet) { e.stopPropagation(); openDetail(openDet.getAttribute('data-open-detail')); return; }
      var card = t.closest ? t.closest('.card') : null;
      if (card && card.classList.contains('is-locked')) { openGate(); return; }
      var closer = t.closest ? t.closest('[data-close]') : null;
      if (closer) { closeModal(closer.getAttribute('data-close')); return; }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeAllModals();
    });
  }

  /* ---------- 초기화 ---------- */
  function init() {
    renderStats();
    fillFilters();
    renderBasis();
    wire();
    if (location.hash === '#basis') switchTab('basis');
    else if (location.hash === '#quick') switchTab('quick');
    else if (location.hash === '#lectures') switchTab('lectures');

    // 저장된 해제 상태 복원
    if (window.LandRadarGate && window.LandRadarGate.subtleOK && window.LandRadarGate.subtleOK()) {
      window.LandRadarGate.restore().then(function (res) {
        if (res && res.details) {
          state.role = res.role; state.details = res.details;
        }
        renderLockState();
      }).catch(function () { renderLockState(); });
    } else {
      renderLockState();
    }
    renderLockState();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
