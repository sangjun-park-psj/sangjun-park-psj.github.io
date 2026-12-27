/* 재개발·재건축 알짜 선점 레이더 — 앱 로직 */
(function () {
  'use strict';
  var RR = window.REDEV_RADAR || {};
  var STAGE_NAMES = {};
  (RR.stages || []).forEach(function (s) { STAGE_NAMES[s.n] = s.name; });

  var FREE_ITEMS = (RR.items || []).map(function (x) { x.locked = false; return x; });
  var LOCKED_COUNT = (RR.locked && RR.locked.count) || 0;

  var state = {
    tab: 'radar',
    unlocked: null,          // {role, payload:{items, sim}}
    items: [],               // 전체(해제 시) — free + locked
    sim: null,
    filters: { region: 'all', type: 'all', stage: 'all', dday: 'all', risk: 'all', sort: 'score' }
  };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function trimNum(v) { return String(Math.round(v * 1000) / 1000); }
  function fmtWon(n) {
    if (n == null || isNaN(n)) return '-';
    n = Number(n);
    if (Math.abs(n) >= 1e8) return trimNum(n / 1e8) + '억';
    if (Math.abs(n) >= 1e4) return Math.round(n / 1e4).toLocaleString('ko-KR') + '만';
    return n.toLocaleString('ko-KR');
  }
  function fmtWonFull(n) {
    if (n == null || isNaN(n)) return '-';
    n = Number(n);
    if (Math.abs(n) >= 1e8) return trimNum(n / 1e8) + '억원 (' + n.toLocaleString('ko-KR') + '원)';
    return Math.round(n / 1e4).toLocaleString('ko-KR') + '만원';
  }
  function won(n) { return n == null ? '-' : Number(n).toLocaleString('ko-KR') + '원'; }
  function ddayTxt(d) { return d <= 0 ? (d === 0 ? 'D-DAY' : '기일경과') : 'D-' + d; }
  function riskCls(lv) { return lv === '안전' ? 'ok' : lv === '주의' ? 'warn' : lv === '위험' ? 'bad' : ''; }
  function segClass(st) { return st === 1 ? 's1' : st === 2 ? 's2' : st === 4 ? 's4' : st === 5 ? 's5' : ''; }
  function segbar(stage) {
    var h = '<div class="segbar" aria-label="진행 단계 ' + stage + '/7">';
    for (var i = 1; i <= 7; i++) h += '<i class="' + (i < stage ? 'on' : i === stage ? 'cur' : '') + '"></i>';
    return h + '</div>';
  }

  /* ================= 상태 반영 ================= */
  function allItems() {
    if (state.unlocked && state.unlocked.payload && state.unlocked.payload.items) {
      return FREE_ITEMS.concat(state.unlocked.payload.items);
    }
    return FREE_ITEMS.slice();
  }
  function lockedAggregates() {
    var meta = RR.meta || {};
    var out = { regions: [], stages: [] };
    (meta.regions || []).forEach(function (r) {
      var f = FREE_ITEMS.filter(function (x) { return x.region_group === r.name; }).length;
      if (r.count - f > 0) out.regions.push(r.name + ' ' + (r.count - f) + '건');
    });
    (meta.stages || []).forEach(function (s) {
      var f = FREE_ITEMS.filter(function (x) { return x.zone.stage === s.n; }).length;
      if (s.count - f > 0) out.stages.push(s.n + '단계 ' + (s.name || '') + ' ' + (s.count - f) + '건');
    });
    return out;
  }

  function renderRole() {
    var chip = $('roleChip'), btn = $('gateBtn');
    var pstat = $('pricingStatus');
    if (state.unlocked) {
      var isOwner = state.unlocked.role === 'owner';
      chip.className = 'chip ' + (isOwner ? 'chip-owner' : 'chip-pro');
      chip.textContent = isOwner ? '👑 대표 모드 · 전체 ' + (FREE_ITEMS.length + state.unlocked.payload.items.length) + '건' : '🔓 PRO 활성 · 전체 ' + (FREE_ITEMS.length + state.unlocked.payload.items.length) + '건';
      btn.textContent = '🔓 잠금';
      btn.className = 'btn btn-danger';
      var ld = $('simLockDot'); if (ld) ld.style.display = 'none';
      if (pstat) {
        pstat.className = 'price-status on';
        pstat.textContent = (isOwner ? '👑 대표 모드' : '🔓 구독 코드 인증 완료') + ' — 현재 이 기기에서 실매물 전체 ' + (FREE_ITEMS.length + state.unlocked.payload.items.length) + '건과 시뮬레이터 3종을 이용 중입니다.';
      }
    } else {
      chip.className = 'chip chip-lock';
      chip.textContent = '🔒 무료 맛보기 · ' + FREE_ITEMS.length + '건 공개';
      btn.textContent = '🔑 코드 입력';
      btn.className = 'btn btn-gold';
      var ld2 = $('simLockDot'); if (ld2) ld2.style.display = '';
      if (pstat) {
        pstat.className = 'price-status';
        pstat.textContent = '현재 무료 맛보기 상태입니다 — 발급된 체험·구독 코드를 입력하면 즉시 잠금이 해제됩니다.';
      }
    }
  }

  function renderStats() {
    var meta = RR.meta || {};
    var items = allItems();
    var unlocked = !!state.unlocked;
    var minRatio = Math.min.apply(null, items.map(function (x) { return x.ratio_pct; }));
    var d14 = items.filter(function (x) { return x.d_day <= 14; }).length;
    var safe = items.filter(function (x) { return x.rights_level === '안전'; }).length;
    var cells = [
      { k: '수록 실매물', v: (meta.total || items.length) + '<small>건</small>' },
      { k: '무료 공개 맛보기', v: FREE_ITEMS.length + '<small>건</small>' },
      { k: unlocked ? '현재 열람 가능' : 'PRO 잠금 물건', v: (unlocked ? items.length : LOCKED_COUNT) + '<small>건</small>', cls: unlocked ? 'em' : 'gold' },
      { k: '권역', v: (meta.regions || []).length + '<small>개 권역</small>' },
      { k: 'D-14 이내 임박', v: d14 + '<small>건</small>', cls: 'gold' },
      { k: '조회 범위', v: '단계 1~5<small>단계</small>' },
      { k: '권리분석 안전', v: safe + '<small>/ ' + items.length + '건</small>' },
      { k: '최저 최저가율', v: minRatio + '<small>%</small>', cls: 'em' }
    ];
    $('statsRow').innerHTML = cells.map(function (c) {
      return '<div class="stat ' + (c.cls || '') + '"><span class="k">' + esc(c.k) + '</span><span class="v">' + c.v + '</span></div>';
    }).join('');
  }

  function buildFilters() {
    var meta = RR.meta || {};
    var r = $('fRegion'), t = $('fType'), s = $('fStage');
    r.innerHTML = '<option value="all">전체 권역</option>' + (meta.regions || []).map(function (x) {
      return '<option value="' + esc(x.name) + '">' + esc(x.name) + ' (' + x.count + ')</option>';
    }).join('');
    t.innerHTML = '<option value="all">전체 유형</option>' + (meta.types || []).map(function (x) {
      return '<option value="' + esc(x.name) + '">' + esc(x.name) + ' (' + x.count + ')</option>';
    }).join('');
    s.innerHTML = '<option value="all">전체 단계</option>' + (meta.stages || []).map(function (x) {
      return '<option value="' + x.n + '">' + x.n + '단계 ' + esc(x.name) + ' (' + x.count + ')</option>';
    }).join('');
  }

  function filtered(items) {
    var f = state.filters;
    var arr = items.filter(function (x) {
      if (f.region !== 'all' && x.region_group !== f.region) return false;
      if (f.type !== 'all' && x.project_type !== f.type) return false;
      if (f.stage !== 'all' && String(x.zone.stage) !== String(f.stage)) return false;
      if (f.dday !== 'all' && x.d_day > Number(f.dday)) return false;
      if (f.risk !== 'all' && x.rights_level !== f.risk) return false;
      return true;
    });
    arr.sort(function (a, b) {
      if (f.sort === 'discount') return b.discount_pct - a.discount_pct || b.pick_score - a.pick_score;
      if (f.sort === 'dday') return a.d_day - b.d_day || b.pick_score - a.pick_score;
      if (f.sort === 'minbid') return a.min_bid - b.min_bid;
      return b.pick_score - a.pick_score || a.d_day - b.d_day;
    });
    return arr;
  }

  function cardHTML(x) {
    var z = x.zone, st = z.stage;
    var topRisks = (x.risks || []).slice(0, 3).map(function (r) {
      return '<span class="risk-chip ' + (r.level === '높음' ? 'high' : r.level === '중간' ? 'mid' : '') + '">' + esc(r.tag) + '</span>';
    }).join('');
    return '' +
      '<article class="card ' + (x.is_free_preview ? 'is-free' : '') + '" data-id="' + x.id + '">' +
        '<div class="card-top">' +
          '<span class="rank ' + (x.rank <= 3 ? 'top3' : '') + '">추천 ' + x.rank + '위</span>' +
          (x.is_free_preview ? '<span class="badge free">무료 맛보기</span>' : '') +
          '<span class="badge reg">' + esc(x.region_big) + ' ' + esc(x.sigungu) + '</span>' +
          '<span class="badge type">' + esc(x.project_type) + '</span>' +
          '<span class="badge dday ' + (x.d_day <= 7 ? 'soon' : '') + '">' + ddayTxt(x.d_day) + ' · ' + esc(x.bid_date.slice(5)) + ' ' + esc(x.bid_time) + '</span>' +
          '<span class="badge ' + riskCls(x.rights_level) + '">권리 ' + esc(x.rights_level) + '</span>' +
        '</div>' +
        '<h3>' + esc(x.title) + '</h3>' +
        '<p class="addr">' + esc(x.address_full) + '</p>' +
        '<div class="stage-row">' +
          '<div class="stage-line"><span class="stage-chip ' + segClass(st) + '">' + st + '단계 · ' + esc(z.stage_short) + '</span>' +
          '<span class="stage-zone">' + esc(z.name) + '</span></div>' +
          segbar(st) +
          '<div class="stage-line"><span class="badge ' + (z.stage_confirmed ? 'ok' : 'warn') + '">' + (z.stage_confirmed ? '단계 근거 확인' : '단계 추정') + '</span>' +
          '<span class="badge">' + esc(x.court) + ' ' + esc(x.dept) + '</span></div>' +
        '</div>' +
        '<div class="money"><span class="m-app">감정 ' + fmtWon(x.appraised) + '</span><span class="m-min">최저 ' + fmtWon(x.min_bid) + '</span>' +
          '<span class="m-ratio">' + x.ratio_pct + '% (' + x.fail_count + '회 유찰' + (x.round_cur ? ' · ' + x.round_cur + '차' : '') + ')</span>' +
          '<span class="m-disc">할인 ' + x.discount_pct + '%</span></div>' +
        '<div class="kv">' +
          '<p><span class="k">⏱ 예상 현금화 시점 <span class="tag tag-est">추정</span></span> ' + esc(x.cashout.window) + ' · ' + esc(x.cashout.years) + '</p>' +
          '<p><span class="k">🎯 추천 매도·현금화 전략</span> ' + esc(x.strategy.primary) + '</p>' +
        '</div>' +
        '<div class="risk-chips">' + topRisks + '</div>' +
        '<div class="card-foot"><span class="case">' + esc(x.case_no) + ' · ' + esc(x.court) + ' ' + esc(x.dept) + '</span>' +
          '<button class="card-btn" type="button" data-detail="' + x.id + '">상세 · 단계·전략 보기 →</button></div>' +
      '</article>';
  }

  function renderRadar() {
    var items = allItems();
    var arr = filtered(items);
    var grid = $('listGrid');
    if (!arr.length) {
      grid.innerHTML = '<div class="lock-panel" style="margin-top:0"><div class="lock-head"><span class="lock-ico">🫙</span><div><h3>조건에 맞는 물건이 없습니다</h3><p>필터를 초기화하거나 다른 조건을 선택해 보세요.</p></div></div></div>';
    } else {
      grid.innerHTML = arr.map(cardHTML).join('');
    }
    // 잠금 패널
    var lp = $('lockPanel');
    if (state.unlocked) {
      lp.hidden = true;
    } else {
      lp.hidden = false;
      var teaser = (RR.locked && RR.locked.teaser) || { lines: [] };
      $('lockList').innerHTML = (teaser.lines || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
      var agg = lockedAggregates();
      $('lockAgg').innerHTML = '<span class="agg">잠긴 물건 ' + LOCKED_COUNT + '건</span>' +
        agg.regions.map(function (s) { return '<span class="agg">📍 ' + esc(s) + '</span>'; }).join('') +
        agg.stages.map(function (s) { return '<span class="agg">🧩 ' + esc(s) + '</span>'; }).join('');
    }
    var note = $('filterNote');
    if (!state.unlocked) {
      note.className = 'filter-note warn';
      note.textContent = '🔒 현재 필터는 무료 공개 맛보기 ' + FREE_ITEMS.length + '건에만 적용됩니다. PRO 코드를 입력하면 실매물 ' + LOCKED_COUNT + '건이 합쳐져 전체 ' + (FREE_ITEMS.length + LOCKED_COUNT) + '건에 필터·정렬이 적용됩니다.';
    } else {
      note.className = 'filter-note';
      note.textContent = '🔓 전체 ' + items.length + '건 중 ' + arr.length + '건 표시 — 정렬: ' +
        ({ score: '추천점수순', discount: '할인율순', dday: '기일임박순', minbid: '최저가 낮은순' })[state.filters.sort];
    }
  }

  /* ================= 상세 모달 ================= */
  function detailHTML(x) {
    var z = x.zone, st = z.stage;
    var d = x;
    var labels = ['구역', '추진위', '조합', '시행', '관리', '이주', '준공'];
    var seglab = '';
    for (var i = 1; i <= 7; i++) seglab += '<span class="' + (i < st ? 'on' : i === st ? 'cur' : '') + '">' + labels[i - 1] + '</span>';
    var hist = (d.history || []).map(function (h) {
      return '<tr><td>' + h.round + '차</td><td>' + esc(h.date) + '</td><td>' + won(h.min) + '</td><td>' + esc(h.result) + '</td></tr>';
    }).join('');
    var opts = (x.strategy.options || []).map(function (o) {
      return '<div class="d-opt"><b>' + esc(o.t) + '</b><p>' + esc(o.d) + '</p></div>';
    }).join('');
    var risks = (x.risks || []).map(function (r) {
      return '<li><span class="lv ' + esc(r.level) + '">' + esc(r.level) + '</span><div><b>' + esc(r.tag) + '</b> — ' + esc(r.text) + '</div></li>';
    }).join('');
    var mile = (z.mile || []).map(function (m) { return '<span>' + esc(m) + '</span>'; }).join('');
    var notes = (d.notes || []).map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('');

    return '' +
      '<div class="d-top">' +
        '<span class="rank ' + (x.rank <= 3 ? 'top3' : '') + '">추천 ' + x.rank + '위 · 점수 ' + x.pick_score + '</span>' +
        (x.is_free_preview ? '<span class="badge free">무료 맛보기</span>' : '<span class="badge ok">PRO 열람</span>') +
        '<span class="badge reg">' + esc(x.region_group) + ' · ' + esc(x.region_big) + ' ' + esc(x.sigungu) + '</span>' +
        '<span class="badge type">' + esc(x.project_type) + '</span>' +
        '<span class="badge dday">' + ddayTxt(x.d_day) + ' · ' + esc(x.bid_date) + ' ' + esc(x.bid_time) + '</span>' +
        '<span class="badge ' + riskCls(x.rights_level) + '">권리분석 ' + esc(x.rights_level) + '</span>' +
      '</div>' +
      '<h2 id="detailTitle">' + esc(x.title) + '</h2>' +
      '<p class="d-addr">' + esc(x.address_full) + ' &nbsp;|&nbsp; 도로명: ' + esc(x.road) + ' &nbsp;|&nbsp; ' + esc(x.ptype) + '</p>' +

      '<div class="d-sec"><h4>📌 경매 기본 정보 <span class="r">탱크옥션 상세페이지 2026-12-26 직접 확인</span></h4>' +
        '<div class="d-grid">' +
          '<div class="d-cell"><span class="k">사건번호</span><span class="v">' + esc(x.case_no) + '</span></div>' +
          '<div class="d-cell"><span class="k">관할 법원</span><span class="v">' + esc(x.court) + ' ' + esc(x.dept) + '</span></div>' +
          '<div class="d-cell"><span class="k">매각기일</span><span class="v gold">' + esc(x.bid_date) + ' ' + esc(x.bid_time) + ' (' + ddayTxt(x.d_day) + ')</span></div>' +
          '<div class="d-cell"><span class="k">차수 · 유찰</span><span class="v">' + (x.round_cur || '-') + '차 · 유찰 ' + x.fail_count + '회</span></div>' +
          '<div class="d-cell"><span class="k">감정가</span><span class="v">' + won(x.appraised) + '</span></div>' +
          '<div class="d-cell"><span class="k">최저매각가격 (' + x.ratio_pct + '%)</span><span class="v gold">' + won(x.min_bid) + '</span></div>' +
          '<div class="d-cell"><span class="k">할인율</span><span class="v bad">-' + x.discount_pct + '%</span></div>' +
          '<div class="d-cell"><span class="k">입찰보증금 (10%)</span><span class="v">' + won(x.deposit) + '</span></div>' +
          '<div class="d-cell"><span class="k">대지권 / 건물면적</span><span class="v">' + (x.land_sqm != null ? x.land_sqm + '㎡' : '-') + ' / ' + (x.bldg_sqm != null ? x.bldg_sqm + '㎡' : '-') + '</span></div>' +
          '<div class="d-cell"><span class="k">사용승인일</span><span class="v">' + esc(x.use_approval || '-') + '</span></div>' +
          '<div class="d-cell"><span class="k">세대수</span><span class="v">' + (x.households ? x.households.toLocaleString('ko-KR') + '세대' : '-') + '</span></div>' +
          '<div class="d-cell"><span class="k">공시가격(26-01)</span><span class="v">' + (x.pub_price ? won(x.pub_price) : '-') + '</span></div>' +
          '<div class="d-cell"><span class="k">개시결정</span><span class="v">' + esc(x.commence_date || '-') + ' (' + esc(x.commence_type || '-') + ')</span></div>' +
          '<div class="d-cell"><span class="k">말소기준일</span><span class="v">' + esc(x.malso_date || '-') + '</span></div>' +
          '<div class="d-cell"><span class="k">배당요구종기일</span><span class="v">' + esc(x.dividend_deadline || '-') + '</span></div>' +
          '<div class="d-cell"><span class="k">감정원 · 가격시점</span><span class="v">' + esc(x.appraiser || '-') + ' · ' + esc(x.price_base_date || '-') + '</span></div>' +
          '<div class="d-cell"><span class="k">체납(관리비 등)</span><span class="v ' + (x.arrears ? 'bad' : 'ok') + '">' + (x.arrears ? won(x.arrears) + (x.arrears_months ? ' (' + x.arrears_months + '개월)' : '') : '없음(0원)') + '</span></div>' +
        '</div>' +
      '</div>' +

      '<div class="d-sec d-stage"><h4>🧩 ① 현재 진행 단계 — ' + st + '단계 ' + esc(z.stage_label) + ' <span class="r">' + (z.stage_confirmed ? '근거 확인' : '추정') + '</span></h4>' +
        segbar(st) + '<div class="labels">' + seglab + '</div>' +
        '<p class="d-basis"><b>정비사업 구역:</b> ' + esc(z.name) + '<br><b>단계 판독 근거:</b> ' + esc(z.stage_basis) + '</p>' +
        '<div class="d-mile">' + mile + '</div>' +
        '<p class="d-basis"><span class="tag tag-est">추정</span> 단계·일정·분담금은 공개 자료와 탱크옥션 사실조회 회신 기준이며, 이후 변동될 수 있습니다. 입찰 전 구청·조합 확인 필수.</p>' +
      '</div>' +

      '<div class="d-sec"><h4>⏱ ② 예상 현금화(매도) 시점 <span class="r"><span class="tag tag-est">추정</span></span></h4>' +
        '<div class="d-grid">' +
          '<div class="d-cell" style="grid-column:span 2"><span class="k">예상 현금화 시점</span><span class="v gold">' + esc(x.cashout.window) + '</span></div>' +
          '<div class="d-cell"><span class="k">잔여 예상 기간</span><span class="v">' + esc(x.cashout.years) + '</span></div>' +
        '</div>' +
        '<p class="d-basis" style="margin-top:8px">' + esc(x.cashout.detail) + '</p>' +
      '</div>' +

      '<div class="d-sec"><h4>🎯 ③ 추천 매도·현금화 전략</h4>' +
        '<div class="d-strategy"><div class="primary">' + esc(x.strategy.primary) + '</div>' + opts +
        '<p class="d-tip">💡 ' + esc(x.strategy.tip) + '</p></div>' +
      '</div>' +

      '<div class="d-sec"><h4>⚠️ ④ 리스크 체크 <span class="r">권리분석: ' + esc(x.rights_level) + '</span></h4>' +
        '<ul class="d-risks">' + risks + '</ul>' +
        '<p class="d-basis" style="margin-top:8px"><b>임차인 현황:</b> ' + esc(x.tenant_summary) + '<br><b>권리분석 요약:</b> ' + esc(x.rights_summary) + '</p>' +
      '</div>' +

      (hist ? '<div class="d-sec"><h4>📅 기일·가격 이력</h4><table class="d-hist"><thead><tr><th>차수</th><th>매각기일</th><th>최저매각가격</th><th>결과</th></tr></thead><tbody>' + hist + '</tbody></table></div>' : '') +

      (notes ? '<div class="d-sec"><h4>📝 현장·시세 메모</h4><ul class="d-notes">' + notes + '</ul></div>' : '') +

      '<div class="d-sec d-src"><a href="' + esc(x.source.url) + '" target="_blank" rel="noopener noreferrer">탱크옥션 원문 상세 보기 ↗</a>' +
        '<span>출처: ' + esc(x.source.label) + ' · 검증일 ' + esc(x.source.verified_at) + ' · tid ' + x.tid + '</span></div>' +
      '<p class="d-disc">투자 권유 아님 · 입찰 전 법원 공부(등기부등본·매각물건명세서·현황조사서·감정평가서)와 구청·조합·세무사 확인 필수. 단계·현금화 시점·분담금·세금은 추정이며 실제와 다를 수 있습니다.</p>';
  }

  function openDetail(id) {
    var items = allItems();
    var x = null;
    for (var i = 0; i < items.length; i++) if (items[i].id === id) { x = items[i]; break; }
    if (!x) return;
    $('detailBody').innerHTML = detailHTML(x);
    var m = $('detailModal');
    m.hidden = false; m.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeDetail() {
    var m = $('detailModal');
    m.hidden = true; m.classList.remove('open');
    document.body.style.overflow = '';
  }

  /* ================= 절차 가이드 ================= */
  function renderGuide() {
    var g = RR.guide || {};
    var meta = RR.meta || {};
    var stageCount = {};
    (meta.stages || []).forEach(function (s) { stageCount[s.n] = s.count; });
    var h = '';
    h += '<div class="gblock"><h3>① 한눈에 보는 7단계 타임라인</h3><p class="gsub">기본계획·구역지정 → 추진위 → 조합설립 → 사업시행인가 → 관리처분인가 → 이주·철거·착공 → 준공·입주. 아래 배지는 이 레이더에 수록된 실매물 중 해당 단계 물건 수입니다.</p><div class="timeline">';
    (g.timeline || []).forEach(function (s) {
      h += '<div class="tl-step"><span class="num">' + s.n + '</span><h4>' + esc(s.name) + '</h4><p>' + esc(s.desc) + '</p>' +
        '<div class="tl-meta"><span class="badge ' + (stageCount[s.n] ? 'ok' : '') + '">수록 물건 ' + (stageCount[s.n] || 0) + '건</span>' +
        '<span class="badge">' + esc(s.key) + '</span></div></div>';
    });
    h += '</div></div>';

    if (g.compare) {
      h += '<div class="gblock"><h3>② 재개발 vs 재건축 핵심 차이 비교표</h3><p class="gsub">노후도·안전진단·상가·대지지분·조합원 지위 양도 제한·재건축초과이익환수제까지.</p><div class="tbl-wrap"><table class="tbl"><thead><tr>';
      g.compare.cols.forEach(function (c) { h += '<th>' + esc(c) + '</th>'; });
      h += '</tr></thead><tbody>';
      g.compare.rows.forEach(function (r) {
        h += '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>';
      });
      h += '</tbody></table></div></div>';
    }

    if (g.matrix) {
      h += '<div class="gblock"><h3>③ 단계별 최적 진입 시점 vs 최적 매도(현금화) 시점 전략 매트릭스</h3><p class="gsub">★는 참고 지표(추정)이며 개별 물건의 입지·분담금·자금 구조에 따라 달라집니다.</p><div class="tbl-wrap"><table class="tbl"><thead><tr>';
      g.matrix.cols.forEach(function (c) { h += '<th>' + esc(c) + '</th>'; });
      h += '</tr></thead><tbody>';
      g.matrix.rows.forEach(function (r) {
        h += '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>';
      });
      h += '</tbody></table></div></div>';
    }

    if (g.cashout_rules) {
      h += '<div class="gblock"><h3>④ 단계별 예상 현금화 시점 규칙 <span class="tag tag-est">추정</span></h3><p class="gsub">개별 물건의 예상 현금화 시점을 매길 때 쓰는 기본 규칙입니다(입지·조합 속도에 따라 ±).</p><div class="tbl-wrap"><table class="tbl"><thead><tr><th>단계</th><th>잔여 예상 기간</th><th>대략적 현금화 창</th><th>기준 액션</th></tr></thead><tbody>';
      g.cashout_rules.forEach(function (c) {
        var st = (g.timeline || []).filter(function (s) { return s.n === c.stage; })[0] || {};
        h += '<tr><td>' + c.stage + '단계 ' + esc(st.short || '') + '</td><td>' + esc(c.years) + '</td><td>' + esc(c.window) + '</td><td>' + esc((st.desc || '').split('.')[0]) + '</td></tr>';
      });
      h += '</tbody></table></div></div>';
    }

    if (g.glossary) {
      h += '<div class="gblock"><h3>⑤ 꼭 알아야 할 용어 9</h3><p class="gsub">비례율·권리가액·분담금·입주권·현금청산·권리산정기준일 등.</p><div class="gloss">';
      g.glossary.forEach(function (it) { h += '<div><b>' + esc(it[0]) + '</b>' + esc(it[1]) + '</div>'; });
      h += '</div></div>';
    }

    h += '<div class="gblock"><h3>⑥ 이 레이더가 기존 정비사업 플랫폼과 다른 점</h3><div class="gloss">' +
      '<div><b>경매 실매물 직결</b>법원 경매(탱크옥션) 진행 중 물건의 감정가·최저가·유찰 이력·임차인·권리분석을 그대로 붙였습니다.</div>' +
      '<div><b>단계 + 현금화 시점</b>지자체 정비사업 공개 자료와 대조해 1~7단계를 판독하고, 예상 현금화 시점과 잔여 기간을 추정치로 제시합니다.</div>' +
      '<div><b>매도·현금화 전략 3종</b>단계별로 입주권 프리미엄 매도 / 보유 후 준공 매도 / 실거주·전세 활용 등 선택지를 물건마다 제시합니다.</div>' +
      '<div><b>낙찰가 기준 분담금 계산</b>비례율·권리가액·추정 분담금 계산기로 “낙찰가 + 분담금 = 총투자비”를 직접 계산합니다.</div>' +
      '<div><b>지위양도·현금청산 판별</b>사업유형·규제지역·단계·취득방식 조합으로 조합원 자격·현금청산 리스크를 판정합니다.</div>' +
      '<div><b>정직한 표기</b>확인된 사실과 추정·확인 필요를 배지로 구분하고, 세무·권리는 전문가 확인을 전제로 합니다.</div>' +
      '</div></div>';

    $('guideRoot').innerHTML = h;
    $('guideFoot').textContent = g.disclaimer || '';
  }

  /* ================= 시뮬레이터 ================= */
  function renderSim() {
    var locked = !state.unlocked;
    $('simLock').hidden = !locked;
    $('simRoot').hidden = locked;
    if (locked) { $('simRoot').innerHTML = ''; return; }
    var sim = state.sim || {};
    var items = allItems();
    var opts = items.map(function (x) {
      return '<option value="' + x.id + '">' + esc(x.region_big + ' ' + x.sigungu + ' · ' + x.complex + ' · 최저 ' + fmtWon(x.min_bid)) + '</option>';
    }).join('');

    $('simRoot').innerHTML = '' +
      '<div class="sim-grid">' +

      /* ① 비례율·권리가액·분담금 */
      '<div class="sim-card" id="sim1"><h3>① 비례율·권리가액·추정 분담금 계산기</h3><p class="gsub">낙찰가 + 추정 분담금 = 총투자비, 주변 신축 시세와 비교해 안전마진·ROI를 봅니다.</p>' +
        '<div class="sim-fields">' +
          '<label class="full">물건 불러오기 (감정가·최저가 자동 입력)<select id="s1_item"><option value="">— 직접 입력 —</option>' + opts + '</select></label>' +
          '<label>종전자산 감정가 (만원)<input id="s1_app" type="number" inputmode="numeric" value="50000"></label>' +
          '<label>비례율 (%)<input id="s1_rate" type="number" inputmode="decimal" value="100"></label>' +
          '<label>조합원 분양가 (만원)<input id="s1_price" type="number" inputmode="numeric" value="70000"></label>' +
          '<label>낙찰가 (만원)<input id="s1_bid" type="number" inputmode="numeric" value="40000"></label>' +
          '<label>주변 신축 시세 (만원)<input id="s1_mkt" type="number" inputmode="numeric" value="85000"></label>' +
          '<label>취득 부대비용률 (%)<input id="s1_cost" type="number" inputmode="decimal" value="1.5"></label>' +
        '</div>' +
        '<div class="sim-out" id="s1_out"></div>' +
        '<p class="sim-note">권리가액 = 종전자산 감정가 × 비례율 · 추정 분담금 = 조합원 분양가 − 권리가액 · 총투자비 = 낙찰가 + 취득부대비 + 분담금. 비례율·분양가는 관리처분인가 후 확정 — 조합·구청 확인 필요.</p>' +
      '</div>' +

      /* ② 매도 시점별 순수익 비교 */
      '<div class="sim-card" id="sim2"><h3>② 매도 시점별 순수익 비교기</h3><p class="gsub">단기(6개월) / 관리처분 전(2년) / 준공 후(5년) 매도 — 취득세·양도세·중개보수·금융비용을 개략 반영.</p>' +
        '<div class="sim-fields">' +
          '<label class="full">물건 불러오기 (낙찰가 자동 입력)<select id="s2_item"><option value="">— 직접 입력 —</option>' + opts + '</select></label>' +
          '<label>낙찰가 (만원)<input id="s2_bid" type="number" inputmode="numeric" value="40000"></label>' +
          '<label>취득 부대비용률 (%)<input id="s2_cost" type="number" inputmode="decimal" value="1.5"></label>' +
          '<label>연 금융비용률 (%)<input id="s2_rate" type="number" inputmode="decimal" value="5.0"></label>' +
          '<label>&nbsp;<button id="s2_auto" class="btn btn-sm btn-ghost" type="button" style="width:100%">예상 매도가 자동 채우기 (6% / 18% / 45%)</button></label>' +
          '<label>단기 매도가 (6개월, 만원)<input id="s2_p1" type="number" inputmode="numeric"></label>' +
          '<label>관리처분 전 매도가 (2년, 만원)<input id="s2_p2" type="number" inputmode="numeric"></label>' +
          '<label>준공 후 매도가 (5년, 만원)<input id="s2_p3" type="number" inputmode="numeric"></label>' +
          '<label>&nbsp;<span class="lock-hint" id="s2_hint">낙찰가 입력 후 자동 채우기를 누르세요</span></label>' +
        '</div>' +
        '<div class="sim-out" id="s2_out"></div>' +
        '<div class="sim-bars" id="s2_bars"></div>' +
        '<p class="sim-note">세금은 개략 참고치입니다(취득세 6억 이하 1.1%·6~9억 누진·9억 초과 3.3% / 양도세 보유 1년 미만 70%·1~2년 60%·2년 이상 기본세율+지방세 10% / 중개보수 0.45%씩). <b>세무사 확인 필요</b> — 1세대 1주택 비과세, 입주권·분양권 보유기간 특례, 다주택 중과는 반영하지 않았습니다.</p>' +
      '</div>' +

      /* ③ 지위양도·현금청산 리스크 판별 */
      '<div class="sim-card" id="sim3" style="grid-column:1/-1"><h3>③ 조합원 지위 양도·현금청산 리스크 판별기</h3><p class="gsub">사업유형·규제지역·단계·취득방식·권리산정기준일을 조합해 안전/주의/위험을 판정합니다.</p>' +
        '<div class="sim-fields" style="grid-template-columns:repeat(auto-fit,minmax(190px,1fr))">' +
          '<label>사업유형<select id="s3_type"><option value="재건축">재건축</option><option value="재개발(주택정비형)">재개발(주택정비형)</option><option value="재개발(도시정비형)">재개발(도시정비형)</option><option value="가로주택정비·모아타운">가로주택정비·모아타운</option></select></label>' +
          '<label>규제지역<select id="s3_reg"><option value="투기과열지구">투기과열지구</option><option value="조정대상지역">조정대상지역</option><option value="비규제">비규제(그 외)</option></select></label>' +
          '<label>진행단계<select id="s3_stage"><option value="1">1단계 정비구역 지정</option><option value="2">2단계 추진위원회</option><option value="3">3단계 조합설립인가</option><option value="4">4단계 사업시행인가</option><option value="5">5단계 관리처분인가</option><option value="6">6단계 이주·철거·착공</option><option value="7">7단계 준공·입주</option></select></label>' +
          '<label>취득 방법<select id="s3_method"><option value="경매">경매(법원 매각)</option><option value="매매">일반 매매</option><option value="상속·증여">상속·증여</option></select></label>' +
          '<label>권리산정기준일 대비 취득<select id="s3_basis"><option value="before">기준일 이전 취득</option><option value="after">기준일 이후 취득</option><option value="unknown">모름 / 해당 없음</option></select></label>' +
          '<label>공유지분 매각 물건 여부<select id="s3_share"><option value="no">아니오(단독 소유)</option><option value="yes">예(지분 매각)</option></select></label>' +
        '</div>' +
        '<div id="s3_out"></div>' +
        '<p class="sim-note">이 판정은 도시정비법 제39조(조합원의 자격)·시행령 제37조, 사업유형·규제지역·단계 기준의 개략 판정입니다. 금융기관 채권 경매·상속 등 시행령 예외, 구청·조합의 실제 해석에 따라 달라질 수 있으므로 <b>입찰 전 구청·조합·법무 확인 필수</b>.</p>' +
      '</div>' +

      '</div>';

    bindSim(sim);
    calcSim1(); calcSim2(); calcSim3();
  }

  function numVal(id, def) {
    var v = parseFloat(($(id) || {}).value);
    return isNaN(v) ? (def || 0) : v;
  }

  /* --- ① --- */
  function calcSim1() {
    if (!$('s1_out')) return;
    var app = numVal('s1_app') * 1e4;        // 원
    var rate = numVal('s1_rate') / 100;
    var price = numVal('s1_price') * 1e4;
    var bid = numVal('s1_bid') * 1e4;
    var mkt = numVal('s1_mkt') * 1e4;
    var costR = numVal('s1_cost') / 100;
    var right = app * rate;                    // 권리가액
    var burden = price - right;               // 추정 분담금
    var burdenShown = burden > 0 ? burden : 0;
    var costEtc = bid * costR;
    var total = bid + costEtc + burdenShown;
    var profit = mkt - total;
    var margin = mkt > 0 ? profit / mkt * 100 : 0;
    var roi = total > 0 ? profit / total * 100 : 0;
    var rows = [
      { l: '권리가액 (종전 감정가 × 비례율)', v: fmtWon(right), c: 'gold' },
      { l: '추정 분담금 (분양가 − 권리가액)', v: burden >= 0 ? fmtWon(burden) : '환급·초과분 ' + fmtWon(-burden), c: burden > 0 ? 'bad' : 'em' },
      { l: '취득 부대비용 (' + trimNum(numVal('s1_cost')) + '%)', v: fmtWon(costEtc) },
      { l: '총투자비 (낙찰가+부대비+분담금)', v: fmtWon(total), c: 'gold' },
      { l: '주변 신축 시세', v: fmtWon(mkt) },
      { l: '예상 차익 (시세 − 총투자비)', v: (profit >= 0 ? '+' : '') + fmtWon(profit), c: profit >= 0 ? 'em' : 'bad' },
      { l: '안전마진율 (차익 ÷ 시세)', v: trimNum(margin) + '%', c: margin >= 20 ? 'em' : margin >= 0 ? 'gold' : 'bad' },
      { l: 'ROI (차익 ÷ 총투자비)', v: trimNum(roi) + '%', c: roi >= 20 ? 'em' : roi >= 0 ? 'gold' : 'bad' }
    ];
    $('s1_out').innerHTML = rows.map(function (r) {
      return '<div class="row ' + (r.c || '') + '"><span>' + esc(r.l) + '</span><b>' + esc(r.v) + '</b></div>';
    }).join('');
  }

  /* --- ② --- */
  function acqRate(tax, base) {
    var tiers = tax.acq.tiers;
    if (base <= tiers[0][0]) return tiers[0][1];
    if (base <= tiers[1][0]) {
      var r0 = tiers[0][1], r1 = tiers[1][1];
      return r0 + (base - tiers[0][0]) / (tiers[1][0] - tiers[0][0]) * (r1 - r0);
    }
    return tiers[2][1];
  }
  function transferRate(tax, base, hold) {
    if (hold < 1) return tax.transfer.lt1y;
    if (hold < 2) return tax.transfer.lt2y;
    var br = tax.transfer.brackets || [[14000000, 0.06], [50000000, 0.15], [88000000, 0.24], [150000000, 0.35], [300000000, 0.38], [500000000, 0.40], [1000000000, 0.42], [null, 0.45]];
    var prevCap = 0, prevTax = 0;
    for (var i = 0; i < br.length; i++) {
      var cap = br[i][0], rate = br[i][1];
      if (cap == null || base <= cap) {
        return (prevTax + (base - prevCap) * rate) / (base || 1);
      }
      prevTax = prevTax + (cap - prevCap) * rate;
      prevCap = cap;
    }
    return 0.45;
  }
  function calcSim2() {
    if (!$('s2_out')) return;
    var sim = state.sim || {};
    var tax = (sim.tax) || null;
    if (!tax) return;
    var bid = numVal('s2_bid') * 1e4;
    var costR = numVal('s2_cost') / 100;
    var rate = numVal('s2_rate') / 100;
    var brokerR = (tax.broker && tax.broker.rate) || 0.0045;
    var sc = sim.scenarios || {
      short: { label: '단기 매도 (6개월)', hold_years: 0.5, default_gain_pct: 6 },
      before: { label: '관리처분 전 매도 (2년)', hold_years: 2, default_gain_pct: 18 },
      after: { label: '준공 후 매도 (5년)', hold_years: 5, default_gain_pct: 45 }
    };
    var p1 = numVal('s2_p1') * 1e4, p2 = numVal('s2_p2') * 1e4, p3 = numVal('s2_p3') * 1e4;
    var acqTax = bid * acqRate(tax, bid);
    var etc = bid * costR;
    var acqCost = bid + acqTax + etc;
    var rows = [], bars = [];
    [['short', p1], ['before', p2], ['after', p3]].forEach(function (pair) {
      var key = pair[0], sell = pair[1], s = sc[key];
      if (!sell) { rows.push({ label: s.label, empty: true }); return; }
      var hold = s.hold_years;
      var buyBroker = bid * brokerR, sellBroker = sell * brokerR;
      var gain = sell - acqCost;
      var tbase = Math.max(0, gain - buyBroker - sellBroker);
      var trate = tbase > 0 ? transferRate(tax, tbase, hold) : 0;
      var tTax = tbase * trate * (1 + ((tax.transfer && tax.transfer.local) || 0.10));
      var fin = bid * rate * hold;
      var net = gain - tTax - sellBroker - fin;
      var ret = acqCost > 0 ? net / acqCost * 100 : 0;
      rows.push({ label: s.label, sell: sell, hold: hold, acqTax: acqTax, tTax: tTax, broker: buyBroker + sellBroker, fin: fin, net: net, ret: ret });
      bars.push({ label: s.label, net: net, ret: ret });
    });
    var html = '';
    rows.forEach(function (r) {
      if (r.empty) { html += '<div class="row"><span>' + esc(r.label) + '</span><b>매도가 미입력</b></div>'; return; }
      html += '<div class="row"><span><b style="color:var(--gold-2)">' + esc(r.label) + '</b> · 매도가 ' + fmtWon(r.sell) + ' · ' + trimNum(r.hold) + '년</span><b></b></div>' +
        '<div class="row"><span>　취득세(개략)</span><b>' + fmtWon(r.acqTax) + '</b></div>' +
        '<div class="row"><span>　양도세(개략)</span><b>' + fmtWon(r.tTax) + '</b></div>' +
        '<div class="row"><span>　중개보수(매수+매도)</span><b>' + fmtWon(r.broker) + '</b></div>' +
        '<div class="row"><span>　보유 금융비용</span><b>' + fmtWon(r.fin) + '</b></div>' +
        '<div class="row ' + (r.net >= 0 ? 'em' : 'bad') + '"><span>　<b>순수익</b></span><b>' + (r.net >= 0 ? '+' : '') + fmtWon(r.net) + ' (' + trimNum(r.ret) + '%)</b></div>';
    });
    $('s2_out').innerHTML = html;
    var maxAbs = Math.max.apply(null, bars.map(function (b) { return Math.abs(b.ret); }).concat([1]));
    $('s2_bars').innerHTML = bars.map(function (b) {
      var w = Math.max(2, Math.abs(b.ret) / maxAbs * 100);
      return '<div class="sim-bar"><span>' + esc(b.label.split(' ')[0]) + ' 매도</span><div class="track"><div class="fill ' + (b.ret >= 0 ? 'em' : 'bad') + '" style="width:' + w + '%"></div></div><b>' + trimNum(b.ret) + '%</b></div>';
    }).join('');
  }

  /* --- ③ --- */
  function calcSim3() {
    if (!$('s3_out')) return;
    var type = $('s3_type').value, reg = $('s3_reg').value, stage = Number($('s3_stage').value);
    var method = $('s3_method').value, basis = $('s3_basis').value, share = $('s3_share').value;
    var reasons = []; // {lv:'bad'|'warn'|'ok', t}
    function add(lv, t) { reasons.push({ lv: lv, t: t }); }

    if (stage >= 5) {
      add('bad', '관리처분인가(또는 그 이후) 단계 취득 — 조합원 자격이 인정되지 않아 분양대상에서 제외되고, 감정가 기준 현금청산 대상이 될 수 있습니다(시행령 예외·법원 매각조건 확인).');
    } else if (stage >= 3) {
      if (type === '재건축' && reg === '투기과열지구') {
        add('bad', '투기과열지구 재건축 + 조합설립인가(사업시행자 지정) 이후 취득 — 원칙적으로 조합원 자격을 취득할 수 없습니다(도시정비법 제39조제2항). 금융기관 채권 경매 등 시행령 제37조제3항 예외에 해당하면 예외적으로 인정될 수 있습니다.');
      } else if (type === '재건축') {
        add('warn', '조합설립인가 이후 취득 — 재건축은 규제지역(투기과열지구·조정대상지역 등) 지정 여부와 사업시행자 지정 시점에 따라 조합원 자격 판단이 달라집니다. 구청·조합 확인 필수.');
      } else if (type === '재개발(주택정비형)' || type === '가로주택정비·모아타운') {
        add('warn', '조합설립인가 이후 취득 — 주택정비형 재개발·가로주택정비는 조합원 자격이 제한될 수 있습니다(시행령 예외 확인).');
      } else {
        add('warn', '도시정비형 재개발 조합설립인가 이후 취득 — 토지등소유자·조합원 자격 기준이 일반 재개발과 달라 구청·조합에 직접 확인해야 합니다.');
      }
    } else {
      add('ok', '조합설립인가 전 단계 — 조합원 지위 양도 제한이 적용되지 않는 구간입니다. 다만 권리산정기준일과 이후 단계에서의 자격 요건을 함께 봐야 합니다.');
    }

    if (basis === 'after') add('warn', '권리산정기준일 이후 취득 — 분양권·조합원 자격 판단에서 불리할 수 있습니다(기준일: 재건축 안전진단·재개발 정비구역 지정일 등, 구청 확인).');
    if (method === '경매') add('ok', '경매(법원 매각) 취득 — 법원 매각조건과 매각물건명세서를 확인하고, 시행령 예외(금융기관 채권 경매 등)에 해당하면 지위 승계가 인정될 수 있습니다.');
    if (method === '상속·증여') add('ok', '상속·증여 취득 — 피상속인·증여자의 조합원 지위를 승계하는 경우가 많아 취득 전후 자격을 구청·조합에 확인하세요.');
    if (reg === '투기과열지구' && type === '재건축' && stage < 3) add('warn', '투기과열지구 재건축 — 조합설립인가(사업시행자 지정) 전에 취득해야 조합원 자격 유지에 유리합니다.');
    if (share === 'yes') add('bad', '공유지분 매각 물건 — 지분만 취득하면 단독 조합원 지위를 확보하기 어렵습니다(공유물분할 등 별도 절차 필요).');

    var worst = 'ok';
    reasons.forEach(function (r) { if (r.lv === 'bad') worst = 'bad'; else if (r.lv === 'warn' && worst !== 'bad') worst = 'warn'; });
    var vLabel = worst === 'bad' ? '위험 — 지위 상실·현금청산 가능성' : worst === 'warn' ? '주의 — 조건부 확인 필요' : '안전 — 제한 구간 아님';
    var cls = worst === 'bad' ? 'bad' : worst === 'warn' ? 'warn' : '';
    var vTag = worst === 'bad' ? '⛔ 위험' : worst === 'warn' ? '⚠️ 주의' : '✅ 안전';
    $('s3_out').innerHTML = '<div class="verdict ' + cls + '"><div class="v-tag">' + vTag + '</div><h4>' + esc(vLabel) + '</h4><ul>' +
      reasons.map(function (r) { return '<li>' + esc(r.t) + '</li>'; }).join('') + '</ul></div>';
  }

  function bindSim(sim) {
    var itemMap = {};
    allItems().forEach(function (x) { itemMap[x.id] = x; });
    $('s1_item').addEventListener('change', function () {
      var x = itemMap[this.value]; if (!x) return;
      $('s1_app').value = Math.round(x.appraised / 1e4);
      $('s1_bid').value = Math.round(x.min_bid / 1e4);
      $('s1_price').value = Math.round(x.appraised * 1.15 / 1e4);
      $('s1_mkt').value = Math.round(x.appraised * 1.6 / 1e4);
      calcSim1();
    });
    ['s1_app', 's1_rate', 's1_price', 's1_bid', 's1_mkt', 's1_cost'].forEach(function (id) { $(id).addEventListener('input', calcSim1); });
    $('s2_item').addEventListener('change', function () {
      var x = itemMap[this.value]; if (!x) return;
      $('s2_bid').value = Math.round(x.min_bid / 1e4);
      autoFillS2();
    });
    $('s2_auto').addEventListener('click', autoFillS2);
    ['s2_bid', 's2_cost', 's2_rate', 's2_p1', 's2_p2', 's2_p3'].forEach(function (id) { $(id).addEventListener('input', calcSim2); });
    ['s3_type', 's3_reg', 's3_stage', 's3_method', 's3_basis', 's3_share'].forEach(function (id) { $(id).addEventListener('change', calcSim3); });
  }
  function autoFillS2() {
    var bid = numVal('s2_bid');
    if (!bid) return;
    var sc = (state.sim && state.sim.scenarios) || { short: { default_gain_pct: 6 }, before: { default_gain_pct: 18 }, after: { default_gain_pct: 45 } };
    $('s2_p1').value = Math.round(bid * (1 + sc.short.default_gain_pct / 100));
    $('s2_p2').value = Math.round(bid * (1 + sc.before.default_gain_pct / 100));
    $('s2_p3').value = Math.round(bid * (1 + sc.after.default_gain_pct / 100));
    $('s2_hint').textContent = '낙찰가의 +' + sc.short.default_gain_pct + '% / +' + sc.before.default_gain_pct + '% / +' + sc.after.default_gain_pct + '% 로 채움';
    calcSim2();
  }

  /* ================= 탭 ================= */
  function switchTab(name) {
    state.tab = name;
    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) tabs[i].classList.toggle('is-on', tabs[i].getAttribute('data-tab') === name);
    ['radar', 'guide', 'sim', 'pricing', 'lectures'].forEach(function (n) { $('view-' + n).hidden = (n !== name); });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ================= 게이트 ================= */
  function openGate() {
    $('gateMsg').textContent = ''; $('gateMsg').className = 'gate-msg';
    $('gateCode').value = '';
    var m = $('gateModal'); m.hidden = false; m.classList.add('open');
    document.body.style.overflow = 'hidden';
    setTimeout(function () { try { $('gateCode').focus(); } catch (e) {} }, 60);
  }
  function closeGate() {
    var m = $('gateModal'); m.hidden = true; m.classList.remove('open');
    document.body.style.overflow = '';
  }
  function submitGate() {
    var code = $('gateCode').value;
    var msg = $('gateMsg');
    if (!code.trim()) { msg.className = 'gate-msg err'; msg.textContent = '코드를 입력해 주세요.'; return; }
    if (!window.RedevGate || !window.RedevGate.subtleOK()) { msg.className = 'gate-msg err'; msg.textContent = '이 브라우저에서는 잠금 해제(암호화)를 지원하지 않습니다. 최신 Chrome·Safari에서 열어 주세요.'; return; }
    msg.className = 'gate-msg'; msg.textContent = '확인 중…';
    window.RedevGate.unlock(code).then(function (res) {
      applyUnlock(res);
      closeGate();
      var ld = $('simLockDot'); if (ld) ld.style.display = 'none';
      switchTab(state.tab);
    }).catch(function (err) {
      msg.className = 'gate-msg err';
      if (err && err.message === 'invalid') msg.textContent = '코드가 일치하지 않습니다. 대소문자·하이픈을 확인해 주세요.';
      else msg.textContent = '잠금 해제에 실패했습니다. (' + (err && err.message ? err.message : 'error') + ')';
    });
  }
  function applyUnlock(res) {
    state.unlocked = res;
    state.sim = res.payload.sim || null;
    renderRole();
    renderStats();
    renderRadar();
    renderSim();
  }
  function relock() {
    if (window.RedevGate) window.RedevGate.clear();
    state.unlocked = null; state.sim = null;
    renderRole();
    renderStats();
    renderRadar();
    renderSim();
    var ld = $('simLockDot'); if (ld) ld.style.display = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ================= 이벤트 ================= */
  function bind() {
    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener('click', function () { switchTab(this.getAttribute('data-tab')); });
    }
    $('gateBtn').addEventListener('click', function () {
      if (state.unlocked) relock(); else openGate();
    });
    $('lockUnlockBtn').addEventListener('click', openGate);
    $('simUnlockBtn').addEventListener('click', openGate);
    $('gateSubmit').addEventListener('click', submitGate);
    $('gateCode').addEventListener('keydown', function (e) { if (e.key === 'Enter') submitGate(); });
    $('topInstall').addEventListener('click', function () {
      if (window.PWAInstall && window.PWAInstall.open) window.PWAInstall.open();
      else alert('브라우저 메뉴에서 “홈 화면에 추가”를 눌러 설치할 수 있습니다.');
    });
    $('listGrid').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-detail]') : null;
      if (b) { openDetail(b.getAttribute('data-detail')); return; }
    });
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.closest) {
        var go = t.closest('[data-goto]');
        if (go) { switchTab(go.getAttribute('data-goto')); return; }
        var og = t.closest('[data-open-gate]');
        if (og) { openGate(); return; }
      }
      if (t && t.getAttribute && t.getAttribute('data-action') === 'close') {
        var m = t.closest('.modal');
        if (m) { if (m.id === 'gateModal') closeGate(); else closeDetail(); }
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (!$('gateModal').hidden) closeGate();
        if (!$('detailModal').hidden) closeDetail();
      }
    });
    var fl = ['fRegion', 'fType', 'fStage', 'fDday', 'fRisk', 'fSort'];
    var keys = ['region', 'type', 'stage', 'dday', 'risk', 'sort'];
    fl.forEach(function (id, i) {
      $(id).addEventListener('change', function () { state.filters[keys[i]] = this.value; renderRadar(); });
    });
    $('fReset').addEventListener('click', function () {
      state.filters = { region: 'all', type: 'all', stage: 'all', dday: 'all', risk: 'all', sort: 'score' };
      var vals = ['all', 'all', 'all', 'all', 'all', 'score'];
      fl.forEach(function (id, i) { $(id).value = vals[i]; });
      renderRadar();
    });
  }

  function init() {
    buildFilters();
    bind();
    renderRole();
    renderStats();
    renderRadar();
    renderGuide();
    renderSim();
    $('footSrc').textContent = '데이터 출처: ' + ((RR.meta && RR.meta.source_note) || '') + ' · ' + ((RR.meta && RR.meta.disclaimer) || '');
    if (location.hash === '#guide') switchTab('guide');
    else if (location.hash === '#sim') switchTab('sim');
    else if (location.hash === '#pricing') switchTab('pricing');
    else if (location.hash === '#lectures') switchTab('lectures');
    if (window.RedevGate) {
      window.RedevGate.restore().then(function (res) {
        if (res) { applyUnlock(res); }
      }).catch(function () {});
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
