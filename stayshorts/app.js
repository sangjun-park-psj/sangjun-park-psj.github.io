/* ============================================================
   스테이쇼츠 (StayShorts) — 앱 로직 (v1.0 · 오픈 베타)
   탭: 홈 허브 · 수요 레이더 · 키워드 엔진 · 숏폼 스튜디오 · 링크 허브 · 수익 시뮬레이터
   ============================================================ */
(function () {
  'use strict';

  var D = window.SS_DATA;
  var A = window.SSAnalytics;

  var TAB_IDS = ['home', 'radar', 'keywords', 'studio', 'linkhub', 'revenue'];
  var LINKS_KEY = 'stayshorts_links_v1';

  var state = {
    tab: 'home',
    tabHistory: ['home'],
    filters: { region: 'all', theme: 'all', q: '' },
    kw: { out: null },
    studio: { pack: null, channel: 1, campaign: null, input: null, risks: [] },
    links: [],
    visitor: false,
    includeSeed: true
  };

  /* ---------------- utils ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function escAttr(s) { return esc(s).replace(/\n/g, ' '); }
  function fmt(n) { return Math.round(Number(n) || 0).toLocaleString('ko-KR'); }
  function pad2(n) { n = Number(n) || 0; return (n < 10 ? '0' : '') + n; }
  function clampNum(v, min, max) {
    v = Number(String(v).replace(/[^\d.-]/g, '')) || 0;
    if (min != null && v < min) v = min;
    if (max != null && v > max) v = max;
    return v;
  }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function slug(s) {
    return String(s || 'stayshorts').trim().toLowerCase().replace(/\s+/g, '_').replace(/[^\w\uac00-\ud7a3-]/g, '').slice(0, 40) || 'stayshorts';
  }

  var toastTimer = null;
  function toast(msg) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  function copyText(text, okMsg) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      toast(ok ? (okMsg || '📋 복사했어요') : '복사에 실패했어요 — 직접 선택해 복사해 주세요');
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg || '📋 복사했어요'); }).catch(fallback);
    } else fallback();
  }

  function download(filename, text, mime) {
    try {
      var blob = new Blob([text], { type: (mime || 'text/plain') + ';charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} if (a.parentNode) a.parentNode.removeChild(a); }, 900);
    } catch (e) { toast('파일 저장에 실패했어요'); }
  }

  /* ---------------- lookups ---------------- */
  function regionById(id) { for (var i = 0; i < D.regions.length; i++) if (D.regions[i].id === id) return D.regions[i]; return D.regions[0]; }
  function themeById(id) { for (var i = 0; i < D.themes.length; i++) if (D.themes[i].id === id) return D.themes[i]; return null; }
  function seasonById(id) { for (var i = 0; i < D.seasons.length; i++) if (D.seasons[i].id === id) return D.seasons[i]; return D.seasons[0]; }
  function audienceById(id) { for (var i = 0; i < D.audiences.length; i++) if (D.audiences[i].id === id) return D.audiences[i]; return D.audiences[0]; }
  function providerById(id) { for (var i = 0; i < D.affiliates.length; i++) if (D.affiliates[i].id === id) return D.affiliates[i]; return D.affiliates[0]; }
  function stayById(id) { for (var i = 0; i < D.stays.length; i++) if (D.stays[i].id === id) return D.stays[i]; return null; }
  function pinnedById(id) { for (var i = 0; i < D.pinned.length; i++) if (D.pinned[i].id === id) return D.pinned[i]; return null; }
  function regionLabelOf(id) { return regionById(id).label; }
  function themeLabelOf(id) { var t = themeById(id); return t ? t.label : (id || ''); }
  function seasonNowId() {
    var m = new Date().getMonth() + 1;
    if (m === 12 || m <= 2) return 'winter';
    if (m <= 5) return 'spring';
    if (m <= 8) return 'summer';
    return 'autumn';
  }

  function inferRegion(text) {
    var t = String(text || '');
    if (/경주|보문채|보문단지|천북/.test(t)) return 'gyeongju';
    if (/포항|마초마린|흥해|영일대/.test(t)) return 'pohang';
    if (/제주|서귀포|애월|성산/.test(t)) return 'jeju';
    if (/강릉|경포|안목/.test(t)) return 'gangneung';
    if (/여수|돌산/.test(t)) return 'yeosu';
    if (/부산|해운대|기장|광안리/.test(t)) return 'busan';
    return null;
  }
  function inferTheme(text) {
    var t = String(text || '');
    if (/불멍|화로|숯불|바베큐/.test(t)) return 'fire';
    if (/오션뷰|호캉스|해변|바다/.test(t)) return 'ocean';
    if (/풀빌라|프라이빗\s*풀|개별\s*풀/.test(t)) return 'pool';
    if (/가족|아이|6인|8인|10인|단체/.test(t)) return 'family';
    if (/가성비|특가|할인/.test(t)) return 'value';
    return null;
  }
  function audienceForTheme(themeId) {
    var map = { fire: 'couple', ocean: 'couple', pool: 'family', family: 'family', value: 'friends' };
    return map[themeId] || 'family';
  }

  /* ---------------- modal ---------------- */
  function openModal(title, bodyHtml) {
    $('#modalTitle').textContent = title;
    $('#modalBody').innerHTML = bodyHtml;
    $('#ssModal').classList.add('open');
  }
  function closeModal() { $('#ssModal').classList.remove('open'); }
  function hasOpenModal() { return $('#ssModal').classList.contains('open'); }

  /* ---------------- tab navigation ---------------- */
  function switchTab(id, opts) {
    opts = opts || {};
    if (TAB_IDS.indexOf(id) < 0) id = 'home';
    if (state.tab === id && !opts.force) {
      if (opts.url !== false && location.hash !== '#' + id) { try { history.replaceState({ tab: id }, '', '#' + id); } catch (e) {} }
      return;
    }
    var prev = state.tab;
    state.tab = id;
    $$('.panel').forEach(function (p) { p.classList.toggle('active', p.getAttribute('data-panel') === id); });
    $$('[data-tab]').forEach(function (b) {
      var on = b.getAttribute('data-tab') === id;
      b.classList.toggle('active', on);
      if (b.getAttribute('role') === 'tab') b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if (opts.record !== false && prev !== id) state.tabHistory.push(id);
    if (opts.url !== false) {
      try { history.pushState({ tab: id }, '', '#' + id); } catch (e) {}
      /* 공용 /shared/mobile-back.js 가 해시 탭 이동을 감지하도록 알려 줍니다 (뒤로가기 = 이전 탭). */
      try { window.dispatchEvent(new Event('hashchange')); } catch (e) {}
    }
    if (id === 'radar') renderRadar();
    if (id === 'linkhub') renderLinkHub();
    if (id === 'revenue') renderSim();
    if (id === 'studio') {
      if (!state.studio.pack) generateStudio({ track: false });
      else autoGrowScript();
    }
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function goBackTab() {
    if (state.tabHistory.length > 1) {
      state.tabHistory.pop();
      var prev = state.tabHistory[state.tabHistory.length - 1];
      switchTab(prev, { record: false, url: false, force: true });
      try { history.replaceState({ tab: prev }, '', '#' + prev); } catch (e) {}
      return true;
    }
    return false;
  }

  /* ============================================================
     HOME — pinned, filters, stays
     ============================================================ */
  function renderPinned() {
    var html = D.pinned.map(function (p) {
      var facts = p.facts.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('');
      var links = p.links.map(function (l) {
        return '<a class="link-pill' + (l.primary ? ' primary' : '') + '" href="' + escAttr(l.url) + '" target="_blank" rel="noopener" data-pin-link="' + p.id + '">' + esc(l.label) + ' ↗</a>';
      }).join('');
      return '<article class="pinned-card" data-pinned="' + p.id + '">' +
        '<div class="pin-top"><span class="badge-real">✦ ' + esc(p.realLabel) + '</span><span class="badge-region">' + esc(p.regionLabel) + '</span></div>' +
        '<h3 class="pin-name">' + esc(p.name) + '</h3>' +
        '<div class="pin-en">' + esc(p.nameEn) + '</div>' +
        '<p class="pin-address">' + esc(p.address) + '</p>' +
        '<ul class="pin-facts">' + facts + '</ul>' +
        '<p class="pin-points">' + esc(p.points) + '</p>' +
        '<div class="pin-meta"><span><b>요금</b> ' + esc(p.price) + '</span><span><b>이용</b> ' + esc(p.hours) + '</span></div>' +
        '<div class="pin-links">' + links + '</div>' +
        '<div class="pin-actions">' +
          '<button type="button" class="btn-campaign" data-campaign="' + p.id + '">⚡ 이 숙소로 숏폼 캠페인 만들기</button>' +
          '<button type="button" class="btn-soft" data-open-linkhub="1">🔗 링크 허브 보기</button>' +
        '</div>' +
      '</article>';
    }).join('');
    $('#pinnedGrid').innerHTML = html;
  }

  function renderFilters() {
    var rh = '<span class="filter-label">지역</span>' + D.regions.map(function (r) {
      return '<button type="button" class="filter-chip' + (state.filters.region === r.id ? ' active' : '') + '" data-filter-region="' + r.id + '" aria-pressed="' + (state.filters.region === r.id) + '">' + esc(r.label) + '</button>';
    }).join('');
    var th = '<span class="filter-label">테마</span>' + D.themes.map(function (t) {
      return '<button type="button" class="filter-chip' + (state.filters.theme === t.id ? ' active' : '') + '" data-filter-theme="' + t.id + '" aria-pressed="' + (state.filters.theme === t.id) + '">' + esc(t.label) + '</button>';
    }).join('');
    $('#regionFilter').innerHTML = rh;
    $('#themeFilter').innerHTML = th;
  }

  function filteredStays() {
    var f = state.filters;
    return D.stays.filter(function (s) {
      if (f.region !== 'all' && s.regionId !== f.region) return false;
      if (f.theme !== 'all' && s.themeIds.indexOf(f.theme) < 0) return false;
      if (f.q) {
        var hay = (s.name + ' ' + s.hook + ' ' + s.tags.join(' ') + ' ' + regionLabelOf(s.regionId)).toLowerCase();
        var words = f.q.toLowerCase().split(/\s+/).filter(Boolean);
        var hit = words.some(function (w) { return hay.indexOf(w) >= 0; });
        if (!hit) return false;
      }
      return true;
    });
  }

  function renderStays() {
    var list = filteredStays();
    var html = list.map(function (s) {
      var pv = providerById(s.provider);
      return '<article class="stay-card" data-stay-card="' + s.id + '">' +
        '<div class="stay-badges"><span class="badge-demo">예시 데이터 · 제휴 슬롯</span><span class="badge-aff">' + esc(pv.badge) + '</span><span class="badge-region">' + esc(regionLabelOf(s.regionId)) + '</span></div>' +
        '<h3 class="stay-name">' + esc(s.name) + '</h3>' +
        '<p class="stay-hook">' + esc(s.hook) + '</p>' +
        '<div class="stay-tags">' + s.tags.map(function (t) { return '<span class="tag-soft">#' + esc(t) + '</span>'; }).join('') + '</div>' +
        '<div class="stay-foot">' +
          '<div class="stay-price">' + esc(s.price) + '</div>' +
          '<div class="stay-actions">' +
            '<button type="button" class="btn-campaign" data-campaign="stay:' + s.id + '">⚡ 이 숙소로 숏폼 캠페인 만들기</button>' +
            '<button type="button" class="btn-mini" data-demo-link="' + s.id + '">제휴 링크 데모</button>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('');
    $('#stayGrid').innerHTML = html;
    $('#stayEmpty').hidden = list.length > 0;
    var meta = '총 ' + D.stays.length + '곳 중 <b>' + list.length + '곳</b> · 지역 <b>' + esc(regionLabelOf(state.filters.region)) + '</b> · 테마 <b>' + esc(themeLabelOf(state.filters.theme)) + '</b>';
    if (state.filters.q) meta += ' · 검색어 <b>"' + esc(state.filters.q) + '"</b>';
    $('#homeResultMeta').innerHTML = meta;
  }

  function renderHeroQuick() {
    var rows = A.getTopQueries(5, true);
    var html = '<span class="lbl">🔥 인기 검색어</span>' + rows.map(function (r) {
      return '<button type="button" class="quick-chip" data-quick="' + escAttr(r.term) + '">' + esc(r.term) + '</button>';
    }).join('');
    $('#heroQuick').innerHTML = html;
  }

  function setFilter(kind, val) {
    state.filters[kind] = val;
    if (val !== 'all') {
      var meta = { source: 'filter' };
      var term;
      if (kind === 'region') {
        meta.region = val;
        term = regionLabelOf(val) + ' 숙소';
      } else {
        meta.theme = val;
        if (state.filters.region !== 'all') meta.region = state.filters.region;
        term = (state.filters.region !== 'all' ? regionLabelOf(state.filters.region) + ' ' : '') + themeLabelOf(val) + ' 숙소';
      }
      A.trackQuery(term, meta);
    }
    renderFilters();
    renderStays();
  }

  function pinnedMatch(term) {
    if (/보문\s*채|보문채|bomunchae/i.test(term)) return D.pinned[0];
    if (/마초\s*마린|마초마린|macho\s*marine/i.test(term)) return D.pinned[1];
    return null;
  }

  function heroSearch(term, fromChip) {
    term = String(term || '').trim();
    if (!term) { toast('검색어를 입력해 주세요'); return; }
    $('#homeSearchInput').value = term;
    var rid = inferRegion(term), tid = inferTheme(term);
    A.trackQuery(term, { source: fromChip ? 'quick-chip' : 'home-search', region: rid, theme: tid });
    var pin = pinnedMatch(term);
    if (pin) {
      state.filters.q = ''; state.filters.region = 'all'; state.filters.theme = 'all';
      renderFilters(); renderStays();
      var card = document.querySelector('[data-pinned="' + pin.id + '"]');
      if (card) {
        card.classList.add('pin-hit');
        try { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { card.scrollIntoView(); }
        setTimeout(function () { card.classList.remove('pin-hit'); }, 2600);
      }
      toast('🏡 실제 직거래 카드로 이동했어요 — ' + pin.name);
      return;
    }
    if (rid) state.filters.region = rid;
    if (tid) state.filters.theme = tid;
    state.filters.q = term;
    renderFilters(); renderStays();
    var grid = document.getElementById('stayGrid');
    if (grid) { try { grid.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }
    toast('🔍 "' + term + '" 수요를 캡처하고 숙소를 걸렀어요');
  }

  function demoLinkClick(id) {
    var s = stayById(id);
    if (!s) return;
    A.trackClick(s.name, { source: 'demo-link', region: s.regionId, theme: s.themeIds[0] });
    toast('예시 카드 — 제휴 콘솔에서 발급한 링크를 연결하면 이 클릭이 기록돼요');
  }

  function trackPinnedClick(id) {
    var p = pinnedById(id);
    if (!p) return;
    A.trackClick(p.name, { source: 'pinned-link', region: p.regionId });
  }
  function trackLinkOpen(id) {
    var l = findLink(id);
    if (!l) return;
    var rid = inferRegion(l.title + ' ' + l.url);
    A.trackClick(l.title, { source: 'linkhub-click', region: rid });
  }

  /* ============================================================
     DEMAND RADAR
     ============================================================ */
  function renderRadar() {
    var st = A.getStats();
    var topTerm = st.topTerm ? esc(st.topTerm) : '—';
    var topSize = st.topTerm && st.topTerm.length > 9 ? 16 : 24;
    $('#radarStats').innerHTML =
      '<div class="mini-stat"><div class="lbl"><span class="mini-badge actual">실측 기록</span> 캡처 수</div><div class="val">' + fmt(st.actualCaptures) + '</div><div class="sub">이 브라우저에서 캡처한 검색·필터 수</div></div>' +
      '<div class="mini-stat"><div class="lbl"><span class="mini-badge actual">실측 기록</span> 클릭 수</div><div class="val">' + fmt(st.actualClicks) + '</div><div class="sub">링크·카드 클릭 합계</div></div>' +
      '<div class="mini-stat"><div class="lbl"><span class="mini-badge actual">실측 기록</span> 고유 검색어</div><div class="val">' + fmt(st.uniqueTerms) + '</div><div class="sub">중복 제거 기준</div></div>' +
      '<div class="mini-stat"><div class="lbl"><span class="mini-badge actual">실측 기록</span> 1위 검색어</div><div class="val gold" style="font-size:' + topSize + 'px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + topTerm + '</div><div class="sub">' + (st.topTerm ? '실측 캡처 기준' : '아직 캡처 없음') + '</div></div>';

    /* TOP 10 */
    var rows = A.getTopQueries(10, state.includeSeed);
    var max = rows.length ? rows[0].total : 1;
    var topHtml;
    if (!rows.length) {
      topHtml = '<li class="top-empty">아직 실측 기록이 없어요. 위에서 검색어를 캡처하거나 ' +
        (state.includeSeed ? '' : "'예시 기준 포함'을 켜 ") + '보세요.</li>';
    } else {
      topHtml = rows.map(function (r, i) {
        var badges = '';
        if (r.seedCount > 0) badges += '<span class="mini-badge seed">예시 기준 ' + fmt(r.seedCount) + '</span>';
        if (r.actualCount > 0) badges += '<span class="mini-badge actual">실측 +' + fmt(r.actualCount) + '</span>';
        return '<li class="top-item" role="button" tabindex="0" data-top-term="' + escAttr(r.term) + '" data-top-region="' + escAttr(r.region || '') + '" data-top-theme="' + escAttr(r.theme || '') + '" aria-label="' + escAttr(r.term) + ' 캠페인 만들기">' +
          '<span class="top-rank">' + (i + 1) + '</span>' +
          '<div class="top-main">' +
            '<div class="top-head"><span class="top-term">' + esc(r.term) + '</span>' + badges + '</div>' +
            '<div class="top-bar"><i style="width:' + Math.max(6, Math.round(r.total / max * 100)) + '%"></i></div>' +
          '</div>' +
          '<div class="top-count"><b>' + fmt(r.total) + '</b><small>클릭 ' + fmt(r.clicks) + '</small></div>' +
          '<span class="top-go" aria-hidden="true">⚡</span>' +
        '</li>';
      }).join('');
    }
    $('#radarTop10').innerHTML = topHtml;

    /* Rising */
    var ris = A.getRising(state.includeSeed);
    var riseHtml = '';
    if (ris.actual.length) {
      riseHtml += '<div class="rise-block"><div class="rise-title">실측 급상승 <span class="mini-badge actual">실측 기록</span></div><div class="rise-chips">' +
        ris.actual.map(function (c) {
          return '<button type="button" class="rise-chip actual" data-rise-term="' + escAttr(c.label) + '" data-rise-theme="' + escAttr(c.themeId) + '">' + esc(c.label) + ' <b>' + esc(c.delta) + '</b></button>';
        }).join('') + '</div></div>';
    }
    if (ris.seed.length && state.includeSeed) {
      riseHtml += '<div class="rise-block"><div class="rise-title">급상승 숙소·여행 테마 <span class="mini-badge seed">예시 기준</span></div><div class="rise-chips">' +
        ris.seed.map(function (c) {
          return '<button type="button" class="rise-chip" data-rise-term="' + escAttr(c.label) + '" data-rise-theme="' + escAttr(c.themeId) + '">' + esc(c.label) + ' <b>' + esc(c.delta) + '</b></button>';
        }).join('') + '</div></div>';
    }
    if (!riseHtml) riseHtml = '<div class="event-empty">아직 급상승 데이터가 없어요. 검색어를 캡처해 보세요.</div>';
    $('#radarRising').innerHTML = riseHtml;

    /* Region bars */
    var regs = A.getRegionDemand(state.includeSeed);
    var rmax = 1;
    regs.forEach(function (r) { if (r.total > rmax) rmax = r.total; });
    $('#radarRegionBars').innerHTML = regs.map(function (r) {
      var sw = r.seedCount / rmax * 100, aw = r.actualCount / rmax * 100;
      return '<div class="hbar-row">' +
        '<span class="hbar-label">' + esc(r.label) + '</span>' +
        '<div class="hbar-track" title="' + esc(r.label) + ' · 예시 ' + r.seedCount + ' · 실측 ' + r.actualCount + '"><span class="seed" style="width:' + sw.toFixed(1) + '%"></span><span class="actual" style="width:' + aw.toFixed(1) + '%"></span></div>' +
        '<span class="hbar-val"><b>' + fmt(r.total) + '</b>' + (r.actualCount > 0 ? ' 실측+' + r.actualCount : '') + '</span>' +
      '</div>';
    }).join('');

    /* Heatmap */
    var hm = A.getHeatmap(state.includeSeed);
    var maxCell = 1;
    hm.regions.forEach(function (r) { hm.themes.forEach(function (t) { var c = hm.cells[r][t]; if (c.total > maxCell) maxCell = c.total; }); });
    var hmHtml = '<span class="hm-col"></span>' + hm.themes.map(function (t) { return '<span class="hm-col">' + esc(themeLabelOf(t)) + '</span>'; }).join('');
    hm.regions.forEach(function (r) {
      hmHtml += '<span class="hm-row">' + esc(regionLabelOf(r)) + '</span>';
      hm.themes.forEach(function (t) {
        var c = hm.cells[r][t];
        var ratio = c.total / maxCell;
        var alpha = c.total > 0 ? (0.10 + ratio * 0.80) : 0.04;
        var bg = 'rgba(2,132,199,' + alpha.toFixed(2) + ')';
        var color = alpha > 0.52 ? '#ffffff' : '#0c4a6e';
        hmHtml += '<button type="button" class="hm-cell" style="background:' + bg + ';color:' + color + '" data-heat-region="' + r + '" data-heat-theme="' + t + '" title="' + escAttr(regionLabelOf(r) + ' ' + themeLabelOf(t) + ' · 예시 ' + c.seed + ' · 실측 ' + c.actual) + '">' +
          '<span>' + c.total + '</span>' + (c.actual > 0 ? '<small>실측+' + c.actual + '</small>' : '') + '</button>';
      });
    });
    $('#radarHeatmap').innerHTML = hmHtml;

    /* Events */
    var evs = A.getRecentEvents(10);
    if (!evs.length) {
      $('#radarEvents').innerHTML = '<li class="event-empty">아직 실측 이벤트가 없어요. 홈 검색·필터·키워드 생성·캠페인 빌더를 실행하면 여기에 쌓입니다.</li>';
    } else {
      $('#radarEvents').innerHTML = evs.map(function (ev) {
        var d = new Date(ev.at);
        var hh = pad2(d.getHours()), mm = pad2(d.getMinutes()), ss = pad2(d.getSeconds());
        return '<li class="event-item">' +
          '<span class="ev-type ' + (ev.type === 'click' ? 'click' : '') + '">' + (ev.type === 'click' ? '클릭' : '검색') + '</span>' +
          '<span>' + esc(ev.term) + '</span>' +
          '<span class="ev-src">' + esc(ev.source || '') + '</span>' +
          '<time>' + hh + ':' + mm + ':' + ss + '</time>' +
        '</li>';
      }).join('');
    }
  }

  /* ============================================================
     KEYWORD ENGINE
     ============================================================ */
  function buildKeywordSet(sel) {
    var r = sel.region, th = sel.theme, se = sel.season, au = sel.audience;
    var R = r.label, T = th.label, S = se.word, Au = au.word;
    var isAllSeason = se.id === 'all';

    var titles = [
      R + ' ' + T + ' ' + Au + ' 숙소 — ' + S + '에 가면 꼭 봐야 할 3가지 #Shorts',
      R + ' 여행 간다면 ' + T + ' 숙소, 모르고 가면 손해 보는 이유',
      S + ' ' + R + ' ' + Au + ' 여행 — ' + T + ' 숙소 고르는 기준 30초 정리',
      R + ' ' + Au + ' 숙소 어디가 좋을까? ' + T + ' 기준으로 정리한 3곳',
      R + ' ' + T + ' 숙소 추천 — ' + Au + ' 여행 필수 체크 3가지'
    ];

    var extras = (D.regionKeywords[r.id] || []).slice();
    var prioritized = extras.filter(function (k) { return k.indexOf(T) >= 0 || k.indexOf(Au) >= 0; });
    var others = extras.filter(function (k) { return prioritized.indexOf(k) < 0; });
    var kwIdList = prioritized.concat(others).slice(0, 8);
    var generated = [
      R + ' ' + T + ' 숙소',
      R + ' ' + Au + ' 숙소',
      R + ' ' + T + ' ' + Au + ' 숙소',
      (isAllSeason ? '사계절 ' : S + ' ') + R + ' 여행',
      R + ' 1박2일 숙소',
      R + ' 여행 숙소 추천',
      R + ' ' + T + ' 펜션',
      R + ' 가볼만한곳'
    ];
    var searchKeywords = [];
    kwIdList.concat(generated).forEach(function (k) { if (searchKeywords.indexOf(k) < 0) searchKeywords.push(k); });
    searchKeywords = searchKeywords.slice(0, 14);

    var tags = [
      '#' + R + '여행', '#' + R + T, '#' + R + T + '숙소', '#' + R + Au + '숙소',
      isAllSeason ? '#사계절여행' : '#' + S + R + '여행',
      '#' + R + '1박2일', '#' + R + '가볼만한곳', '#' + T + '숙소', '#' + (th.hashtag || T),
      '#' + R + '숙소추천', '#' + R + '숙소', '#' + R + '여행코스', '#' + Au + '여행',
      isAllSeason ? '#국내여행추천' : '#' + S + R, '#국내여행'
    ];
    tags = tags.map(function (t) { return t.replace(/\s+/g, ''); }).slice(0, 15);

    var blogTags = [];
    kwIdList.slice(0, 5).concat(searchKeywords.slice(0, 5).concat(generated)).forEach(function (k) { if (blogTags.indexOf(k) < 0) blogTags.push(k); });
    blogTags = blogTags.slice(0, 10);

    var blogTitles = [
      R + ' ' + T + ' 숙소 추천｜' + S + ' ' + Au + ' 여행, 예약 전 한눈에 정리',
      S + ' ' + R + ' 여행 숙소｜' + T + '·' + Au + ' 기준 체크리스트 7',
      R + ' ' + T + ' 숙소, 예약 전에 꼭 확인할 3가지 (' + S + ' 기준)'
    ];

    var titlesText = titles.map(function (t, i) { return (i + 1) + '. ' + t; }).join('\n');
    var tagsText = '[검색 키워드 ' + searchKeywords.length + ']\n' + searchKeywords.map(function (k, i) { return (i + 1) + '. ' + k; }).join('\n') +
      '\n\n[인스타·틱톡 해시태그 ' + tags.length + ']\n' + tags.join(' ') +
      '\n\n[블로그 발행 태그 ' + blogTags.length + ']\n' + blogTags.join(', ');
    var blogText = blogTitles.map(function (t, i) { return (i + 1) + '. ' + t; }).join('\n');

    return {
      sel: sel, titles: titles, searchKeywords: searchKeywords, tags: tags, blogTags: blogTags, blogTitles: blogTitles,
      titlesText: titlesText, tagsText: tagsText, blogText: blogText
    };
  }

  function kwGenerate(opts) {
    opts = opts || {};
    var sel = {
      region: regionById($('#kwRegion').value),
      theme: themeById($('#kwTheme').value) || D.themes[1],
      season: seasonById($('#kwSeason').value),
      audience: audienceById($('#kwAudience').value)
    };
    var set = buildKeywordSet(sel);
    state.kw.out = set;

    $('#kwTitles').innerHTML = '<ol>' + set.titles.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>';
    $('#kwTags').innerHTML =
      '<div class="kw-sec">검색 키워드 ' + set.searchKeywords.length + '</div><div>' + set.searchKeywords.map(function (k) { return esc(k); }).join(' · ') + '</div>' +
      '<div class="kw-sec">인스타·틱톡 해시태그 ' + set.tags.length + ' (최대 15)</div><div class="tags-line">' + esc(set.tags.join(' ')) + '</div>' +
      '<div class="kw-sec">블로그 발행 태그 ' + set.blogTags.length + '</div><div class="tags-line">' + esc(set.blogTags.join(', ')) + '</div>';
    $('#kwBlog').innerHTML = '<ol>' + set.blogTitles.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>' +
      '<div class="kw-note">제목 앞머리에 지역+테마를, 뒤에 계절·타깃·혜택을 배치했습니다.</div>';
    $('#kwMeta').innerHTML = '선택: <b>' + esc(sel.region.label + ' · ' + sel.theme.label + ' · ' + sel.season.label + ' · ' + sel.audience.label) + '</b> — 표준셋 A등급 키워드 ' + (D.regionKeywords[sel.region.id] || []).length + '개 결합 · 금지 표현 자동 배제';

    if (opts.track !== false) {
      A.trackQuery(sel.region.label + ' ' + sel.theme.label + ' ' + sel.audience.label + ' 숙소', { source: 'keyword-engine', region: sel.region.id, theme: sel.theme.id });
    }
    if (!opts.silent) toast('🔑 키워드 ' + (set.titles.length + set.searchKeywords.length + set.blogTitles.length) + '개를 세공했어요');
    return set;
  }

  function copyKw(kind) {
    var o = state.kw.out;
    if (!o) { toast('먼저 키워드를 생성해 주세요'); return; }
    if (kind === 'titles') copyText(o.titlesText, '📋 숏폼 후킹 제목 5선을 복사했어요');
    else if (kind === 'tags') copyText(o.tagsText, '📋 검색 키워드·해시태그 세트를 복사했어요');
    else if (kind === 'blog') copyText(o.blogText, '📋 블로그 SEO 제목 3선을 복사했어요');
  }

  /* ============================================================
     STUDIO — 5채널 생성 엔진
     ============================================================ */
  var NAME_LOC = {
    bomunchae: { en: 'Bomunchae Pension', ja: 'ポムンチェペンション', zh: '宝文彩民宿' },
    macho: { en: 'Macho Marine Cafe', ja: 'マチョマリンカフェ', zh: '马乔马林咖啡' }
  };

  var GLOSSARY = {
    en: [
      ['사계절 실내 숯불 바베큐', 'all-season indoor charcoal BBQ'], ['사계절 실내 바베큐', 'all-season indoor BBQ'], ['실내 숯불 바베큐', 'indoor charcoal BBQ'], ['숯불 바베큐', 'charcoal BBQ'], ['바베큐', 'BBQ'],
      ['무료 불멍', 'free fire pit'], ['불멍', 'fire pit'], ['화로', 'fire pit'], ['복층형', 'duplex'], ['복층', 'duplex'], ['원룸형', 'studio type'], ['원룸', 'studio'],
      ['최대 10인', 'up to 10 guests'], ['최대 8인', 'up to 8 guests'], ['최대 6인', 'up to 6 guests'], ['최대 4인', 'up to 4 guests'],
      ['4인', 'for 4'], ['기준 4인', 'standard 4 guests'], ['기준 2인', 'standard 2 guests'],
      ['사계절', 'all-season'], ['실내', 'indoor'], ['대형 난로', 'large heaters'], ['난로', 'heater'], ['마당', 'yard'],
      ['실제 선박', 'real ship'], ['선박', 'ship'], ['포토존', 'photo zone'], ['운항 없음', 'not sailing'], ['운항', 'sailing'],
      ['별관 단체석 20명 정도', 'group seating for about 20'], ['단체석', 'group seating'], ['단체', 'group'], ['브런치', 'brunch'],
      ['뱅쇼', 'mulled wine'], ['아포가토', 'affogato'], ['빠네 양송이 스프', 'mushroom soup in a bread bowl'], ['크루통 샐러드', 'crouton salad'],
      ['대표번호', 'main line'], ['영업', 'open hours'], ['화요일 휴무', 'closed on Tuesdays'], ['마당 무료 주차', 'free on-site parking'], ['무료 주차', 'free parking'],
      ['차로 약 3분', 'about 3 min by car'], ['차로 약 10분', 'about 10 min by car'], ['차로 약 40분', 'about 40 min by car'],
      ['보문관광단지에서 차로 약 10분', 'about 10 min by car from Bomun Tourist Complex'], ['보문관광단지', 'Bomun Tourist Complex'],
      ['KTX 포항역에서 차로 약 3분(약 1.1km)', 'about 3 min by car from KTX Pohang Station (1.1 km)'], ['KTX 포항역', 'KTX Pohang Station'],
      ['입실', 'Check-in'], ['퇴실', 'Check-out'], ['평일', 'Weekdays'], ['금요일', 'Friday'], ['토요일', 'Saturday'], ['공휴일', 'holidays'],
      ['성수기 별도 문의', 'peak season: inquire separately'], ['성수기', 'peak season'], ['별도 문의', 'inquire separately'], ['요금', 'rate'], ['가격', 'price'],
      ['입실 15:00', 'Check-in 15:00'], ['퇴실 11:00', 'Check-out 11:00'], ['원', ' won'], ['무료', 'free'], ['할인', 'discount'], ['예약', 'booking'], ['실시간', 'real-time'],
      ['객실', 'room'], ['스프', 'soup'], ['샐러드', 'salad'], ['음료', 'drink'], ['빵', 'bread'], ['직접 구운', 'freshly baked'], ['포항역', 'Pohang Station'], ['경주', 'Gyeongju']
    ],
    ja: [
      ['사계절 실내 숯불 바베큐', '通年 室内炭火バーベキュー'], ['실내 숯불 바베큐', '室内炭火バーベキュー'], ['숯불 바베큐', '炭火バーベキュー'], ['바베큐', 'バーベキュー'],
      ['무료 불멍', '無料焚き火'], ['불멍', '焚き火'], ['화로', '焚き火'], ['복층형', 'メゾネット'], ['복층', 'メゾネット'], ['원룸형', 'ワンルームタイプ'], ['원룸', 'ワンルーム'],
      ['최대 10인', '最大10名'], ['최대 8인', '最大8名'], ['최대 6인', '最大6名'], ['최대 4인', '最大4名'],
      ['4인', '4名'], ['기준 4인', '定員4名'], ['기준 2인', '定員2名'],
      ['사계절', '通年'], ['실내', '室内'], ['대형 난로', '大型ストーブ'], ['난로', 'ストーブ'], ['마당', '庭'],
      ['실제 선박', '実際の船'], ['선박', '船'], ['포토존', 'フォトゾーン'], ['운항 없음', '運航なし'], ['운항', '運航'],
      ['별관 단체석 20명 정도', '別館団体席 約20名'], ['단체석', '団体席'], ['단체', '団体'], ['브런치', 'ブランチ'],
      ['뱅쇼', 'ヴァンショー'], ['아포가토', 'アフォガート'], ['빠네 양송이 스프', 'マッシュルームスープのパン包み'], ['크루통 샐러드', 'クルトンサラダ'],
      ['대표번호', '代表番号'], ['영업', '営業'], ['화요일 휴무', '火曜定休'], ['마당 무료 주차', '庭に無料駐車場'], ['무료 주차', '無料駐車場'],
      ['차로 약 3분', '車で約3分'], ['차로 약 10분', '車で約10分'], ['차로 약 40분', '車で約40分'],
      ['보문관광단지에서 차로 약 10분', '普門観光団地から車で約10分'], ['보문관광단지', '普門観光団地'],
      ['KTX 포항역에서 차로 약 3분(약 1.1km)', 'KTX浦項駅から車で約3分（約1.1km）'], ['KTX 포항역', 'KTX浦項駅'],
      ['입실', 'チェックイン'], ['퇴실', 'チェックアウト'], ['평일', '平日'], ['금요일', '金曜'], ['토요일', '土曜'], ['공휴일', '祝日'],
      ['성수기 별도 문의', '繁忙期は別途お問い合わせ'], ['성수기', '繁忙期'], ['별도 문의', '別途お問い合わせ'], ['요금', '料金'], ['가격', '料金'],
      ['원', 'ウォン'], ['무료', '無料'], ['할인', '割引'], ['예약', '予約'], ['실시간', 'リアルタイム'],
      ['객실', '客室'], ['스프', 'スープ'], ['샐러드', 'サラダ'], ['음료', 'ドリンク'], ['빵', 'パン'], ['직접 구운', '焼きたて'], ['포항역', '浦項駅'], ['경주', '慶州']
    ],
    zh: [
      ['사계절 실내 숯불 바베큐', '四季室内炭火烧烤'], ['실내 숯불 바베큐', '室内炭火烧烤'], ['숯불 바베큐', '炭火烧烤'], ['바베큐', '烧烤'],
      ['무료 불멍', '免费篝火'], ['불멍', '篝火'], ['화로', '篝火'], ['복층형', '复式'], ['복층', '复式'], ['원룸형', '一室户型'], ['원룸', '一室'],
      ['최대 10인', '最多10人'], ['최대 8인', '最多8人'], ['최대 6인', '最多6人'], ['최대 4인', '最多4人'],
      ['4인', '4人'], ['기준 4인', '标准4人'], ['기준 2인', '标准2人'],
      ['사계절', '四季'], ['실내', '室内'], ['대형 난로', '大型取暖炉'], ['난로', '取暖炉'], ['마당', '庭院'],
      ['실제 선박', '真实船舶'], ['선박', '船舶'], ['포토존', '拍照区'], ['운항 없음', '不航行'], ['운항', '航行'],
      ['별관 단체석 20명 정도', '别馆团体座约20人'], ['단체석', '团体座'], ['단체', '团体'], ['브런치', '早午餐'],
      ['뱅쇼', '热红酒'], ['아포가토', '阿芙佳朵'], ['빠네 양송이 스프', '面包盅蘑菇汤'], ['크루통 샐러드', '面包丁沙拉'],
      ['대표번호', '代表号码'], ['영업', '营业'], ['화요일 휴무', '周二休息'], ['마당 무료 주차', '院内免费停车'], ['무료 주차', '免费停车'],
      ['차로 약 3분', '车程约3分钟'], ['차로 약 10분', '车程约10分钟'], ['차로 약 40분', '车程约40分钟'],
      ['보문관광단지에서 차로 약 10분', '距宝门观光园区车程约10分钟'], ['보문관광단지', '宝门观光园区'],
      ['KTX 포항역에서 차로 약 3분(약 1.1km)', '距KTX浦项站车程约3分钟（约1.1公里）'], ['KTX 포항역', 'KTX浦项站'],
      ['입실', '入住'], ['퇴실', '退房'], ['평일', '平日'], ['금요일', '周五'], ['토요일', '周六'], ['공휴일', '节假日'],
      ['성수기 별도 문의', '旺季另询'], ['성수기', '旺季'], ['별도 문의', '另询'], ['요금', '价格'], ['가격', '价格'],
      ['원', '韩元'], ['무료', '免费'], ['할인', '优惠'], ['예약', '预订'], ['실시간', '实时'],
      ['객실', '客房'], ['스프', '汤'], ['샐러드', '沙拉'], ['음료', '饮品'], ['빵', '面包'], ['직접 구운', '现烤'], ['포항역', '浦项站'], ['경주', '庆州']
    ]
  };

  function localizeText(text, lang) {
    if (!text || lang === 'ko') return text || '';
    var g = GLOSSARY[lang] || [];
    var out = text;
    for (var i = 0; i < g.length; i++) out = out.split(g[i][0]).join(g[i][1]);
    return out.replace(/\s+/g, ' ').trim();
  }

  function localizePrice(price, lang) {
    if (!price) return '';
    if (lang === 'ko') return price;
    return localizeText(price, lang);
  }

  function nameForLang(inp, lang) {
    if (lang === 'ko') return inp.name;
    if (/보문채/.test(inp.name)) return NAME_LOC.bomunchae[lang];
    if (/마초마린/.test(inp.name)) return NAME_LOC.macho[lang];
    return inp.name;
  }

  var THEME_POINTS = {
    fire: ['불멍 화로·fire pit', '겨울에도 따뜻한 실내', '감성 조명 포토 스팟'],
    ocean: ['오션뷰 바다 전망', '일출·일몰 감상 포인트', '해변 도보권'],
    pool: ['프라이빗 풀', '가족·친구 단위 이용', '야외 선베드 공간'],
    family: ['가족 단위 넓은 객실', '아이와 편한 구조', '단체 이용 상담 가능'],
    value: ['평일 합리적인 가격', '실속 있는 구성', '예약 전 가격 비교']
  };

  function splitPoints(raw) {
    /* 천단위 쉼표(4인 30,000원 · 99,000원)는 자르지 않고, 구분자 쉼표만 자릅니다. */
    var PROTECT = '\u0001';
    return String(raw || '')
      .replace(/(\d),(?=\d{3}(?:\D|$))/g, '$1' + PROTECT)
      .split(/\s*[·,|\n]\s*/)
      .map(function (s) { return s.replace(new RegExp(PROTECT, 'g'), ',').trim(); })
      .filter(Boolean);
  }

  function factsFor(inp) {
    var n = inp.name || '';
    if (/보문채/.test(n)) {
      return {
        address: '경북 경주시 천북면 천북남로 516-595 · 보문관광단지에서 차로 약 10분',
        distance: '보문관광단지에서 차로 약 10분',
        info: '입실 15:00 · 퇴실 11:00',
        rooms: ['원룸형 99,000 / 119,000 / 169,000원', '복층형 119,000 / 149,000 / 179,000원', 'A동 201·202호 149,000 / 179,000 / 229,000원', 'B·C동 201호 209,000 / 239,000 / 289,000원 (성수기 별도 문의)'],
        faq: [
          ['보문채펜션은 어디에 있나요?', '경북 경주시 천북면 천북남로 516-595로, 보문관광단지에서 차로 약 10분 거리입니다.'],
          ['바베큐장은 겨울에도 되나요?', '사계절 실내 숯불 바베큐장으로 운영하며 17:00~23:00, 4인 기준 30,000원입니다.'],
          ['불멍은 무료인가요?', '네. 무료 불멍을 18:00~22:00에 이용할 수 있습니다.'],
          ['객실은 몇 명까지 묵을 수 있나요?', '총 11실로 원룸형·복층형은 최대 6인, A동은 최대 8인, B·C동 201호는 최대 10인까지 이용할 수 있습니다.']
        ]
      };
    }
    if (/마초마린/.test(n)) {
      return {
        address: '경북 포항시 북구 흥해읍 이인로20번길 6-7 · KTX 포항역에서 차로 약 3분(약 1.1km)',
        distance: 'KTX 포항역에서 차로 약 3분(약 1.1km)',
        info: '영업 09:00~22:00 · 화요일 휴무 · 대표번호 054-262-2488',
        rooms: [],
        faq: [
          ['마초마린카페는 어디에 있나요?', '경북 포항시 북구 흥해읍 이인로20번길 6-7로, KTX 포항역에서 차로 약 3분 거리이고 마당 무료 주차가 됩니다.'],
          ['영업시간과 휴무일은 언제인가요?', '매일 09:00~22:00 운영하며 매주 화요일이 정기 휴무입니다. 브런치는 11:00부터 주문할 수 있습니다.'],
          ['매장의 배는 실제 선박인가요?', '네. 마당에 9.77톤 실제 선박 MACHO MARINE을 옮겨 와 갑판·조타실·선실을 포토존과 카페 공간으로 쓰는 배 위 카페입니다(운항하지 않습니다).'],
          ['단체 모임도 가능한가요?', '별관 단체석에 20명 정도 앉을 수 있고, 10인 이상 단체 예약 시 배 위 공간을 우선 배정해 상담합니다. 예약·문의는 054-262-2488입니다.']
        ]
      };
    }
    return { address: '', distance: '', info: '', rooms: [], faq: [] };
  }

  function makeCtx(inp) {
    var r = regionById(inp.regionId);
    var pv = providerById(inp.providerId);
    var pts = inp.pointsArr && inp.pointsArr.length ? inp.pointsArr.slice() : splitPoints(inp.pointsRaw);
    var facts = factsFor(inp);
    var isCafe = /카페|브런치|음료/.test(inp.name + ' ' + inp.pointsRaw);
    var tId = isCafe ? null : (inferTheme(inp.name + ' ' + inp.pointsRaw + ' ' + (inp.title || '')) || 'fire');
    var tObj = tId ? themeById(tId) : null;
    var theme = {
      id: tId,
      ko: isCafe ? '카페' : (tObj ? tObj.label : '숙소'),
      en: isCafe ? 'cafe' : (tObj ? tObj.en : 'stay'),
      ja: isCafe ? 'カフェ' : (tObj ? tObj.ja : '宿'),
      zh: isCafe ? '咖啡' : (tObj ? tObj.zh : '住宿')
    };
    return {
      inp: inp, name: inp.name,
      regions: r, rLabel: r.label, rEn: r.en || r.label, rJa: r.ja || r.label, rZh: r.zh || r.label,
      theme: theme, pts: pts, facts: facts, pv: pv,
      price: (inp.price || '').trim(), title: (inp.title || '').trim(),
      link: (inp.link || '').trim() || 'https://example.com/stayshorts-link',
      disclosure: pv.disclosure, info: facts.info, distance: facts.distance, address: facts.address
    };
  }

  function hookForLang(c, lang) {
    var name = nameForLang(c.inp, lang);
    var price = localizePrice(c.price, lang);
    if (lang === 'ko') {
      if (c.title) return c.title;
      return c.rLabel + ' ' + c.theme.ko + ' 숙소' + (price ? ' ' + price : '') + ' — 3초면 판단됩니다';
    }
    var ps = priceShortFor(c, lang);
    if (lang === 'en') {
      var tEn = c.theme.en.toLowerCase();
      return ps ? 'Planning a trip to ' + c.rEn + '? This ' + tEn + ' stay starts from ' + ps + '.' : 'Planning a trip to ' + c.rEn + '? Don\'t miss this ' + tEn + ' stay.';
    }
    if (lang === 'ja') {
      return ps ? c.rJa + 'の旅なら、' + ps + 'から泊まれるこの' + c.theme.ja + 'ステイをチェック。' : c.rJa + 'の旅なら、この' + c.theme.ja + 'ステイをチェック。';
    }
    return ps ? '去' + c.rZh + '旅行？这家' + c.theme.zh + '住宿' + ps + '起。' : '去' + c.rZh + '旅行？别错过这家' + c.theme.zh + '住宿。';
  }

  function priceShortFor(c, lang) {
    var m = String(c.price || '').match(/([\d,]+)\s*원/);
    if (!m) return '';
    if (lang === 'en') return m[1] + ' won';
    if (lang === 'ja') return m[1] + 'ウォン';
    if (lang === 'zh') return m[1] + '韩元';
    return m[1] + '원';
  }

  function visualLineFor(c, lang) {
    var nm = nameForLang(c.inp, lang);
    var p1 = localizeText(c.pts[0] || '', lang);
    if (lang === 'ko') return (c.distance ? c.distance + '. ' : '') + c.name + '입니다.' + (p1 ? ' ' + p1 + '.' : '');
    if (lang === 'en') return (c.distance ? localizeText(c.distance, 'en') + '. ' : '') + nm + (p1 ? ' — ' + p1 + '.' : '.');
    if (lang === 'ja') return (c.distance ? localizeText(c.distance, 'ja') + '。' : '') + nm + (p1 ? ' — ' + p1 + '。' : '。');
    return (c.distance ? localizeText(c.distance, 'zh') + '。' : '') + nm + (p1 ? ' — ' + p1 + '。' : '。');
  }

  function pointsLineFor(c, lang) {
    var pts = c.pts.slice(0, 3).map(function (p) { return localizeText(p, lang); });
    if (!pts.length) return lang === 'ko' ? '핵심 포인트는 프로필 링크에서 확인하세요.' : (lang === 'en' ? 'See the profile link for all the details.' : lang === 'ja' ? '詳しくはプロフィールのリンクから。' : '详情请查看主页链接。');
    var marks = ['①', '②', '③'];
    return pts.map(function (p, i) { return marks[i] + ' ' + p; }).join('  ');
  }

  function priceLineFor(c, lang) {
    var info = c.info ? localizeText(c.info, lang) : '';
    if (lang === 'ko') return [c.price, info].filter(Boolean).join(' · ');
    var m = String(c.price || '').match(/([\d,]+)\s*원/);
    var weekday = /평일/.test(c.price || '');
    var price;
    if (m) {
      if (lang === 'en') price = (weekday ? 'From ' : 'From ') + m[1] + ' won' + (weekday ? ' on weekdays' : '');
      else if (lang === 'ja') price = (weekday ? '平日 ' : '') + m[1] + 'ウォンから';
      else price = (weekday ? '平日 ' : '') + m[1] + '韩元起';
    } else price = localizePrice(c.price, lang);
    return [price, info].filter(Boolean).join(' · ');
  }

  function ctaFor(lang) {
    if (lang === 'en') return 'Full details and booking are in the pinned comment and profile link. Save this before you go!';
    if (lang === 'ja') return '詳細と予約は固定コメントとプロフィールのリンクから。保存して旅の前に確認してください。';
    if (lang === 'zh') return '详情和预约请查看置顶评论与主页链接。出发前记得收藏！';
    return '자세한 객실과 예약은 고정댓글·프로필 링크에서 확인하세요. 저장해 두고 떠나기 전에 꼭 확인하세요!';
  }

  function scriptForLang(c, lang) {
    var hook = hookForLang(c, lang);
    var name = nameForLang(c.inp, lang);
    var visual = visualLineFor(c, lang);
    var pts = pointsLineFor(c, lang);
    var price = priceLineFor(c, lang) || (lang === 'en' ? 'See the booking link for current rates.' : lang === 'ja' ? '料金は予約リンクで確認してください。' : lang === 'zh' ? '价格请查看预订链接。' : '요금은 예약 링크에서 확인하세요.');
    var cta = ctaFor(lang);

    if (lang === 'en') {
      return [
        '[0–3s · HOOK]', '"' + hook + '"', 'On-screen · ' + c.rEn.toUpperCase() + ' ' + c.theme.en.toUpperCase() + ' STAY', '',
        '[3–8s · VISUAL]', '"' + visual + '"', 'On-screen · ' + name, '',
        '[8–17s · POINT]', '"' + pts + '"', 'On-screen · ' + (c.pts.length ? '3 highlights' : 'Highlights'), '',
        '[17–23s · PRICE]', '"' + price + '"', '',
        '[23–30s · CTA]', '"' + cta + '"', 'On-screen · Link in bio · Save this'
      ].join('\n');
    }
    if (lang === 'ja') {
      return [
        '[0–3秒 · HOOK]', '「' + hook + '」', '字幕 · ' + c.rJa + ' ' + c.theme.ja + 'ステイ', '',
        '[3–8秒 · VISUAL]', '「' + visual + '」', '字幕 · ' + name, '',
        '[8–17秒 · POINT]', '「' + pts + '」', '字幕 · ポイント3つ', '',
        '[17–23秒 · PRICE]', '「' + price + '」', '',
        '[23–30秒 · CTA]', '「' + cta + '」', '字幕 · プロフィールのリンク · 保存'
      ].join('\n');
    }
    if (lang === 'zh') {
      return [
        '[0–3秒 · HOOK]', '「' + hook + '」', '字幕 · ' + c.rZh + ' ' + c.theme.zh + '住宿', '',
        '[3–8秒 · VISUAL]', '「' + visual + '」', '字幕 · ' + name, '',
        '[8–17秒 · POINT]', '「' + pts + '」', '字幕 · 三大亮点', '',
        '[17–23秒 · PRICE]', '「' + price + '」', '',
        '[23–30秒 · CTA]', '「' + cta + '」', '字幕 · 主页链接 · 收藏'
      ].join('\n');
    }
    return [
      '[0–3초 · HOOK]', '"' + hook + '"', '화면 자막 · ' + c.rLabel + ' ' + c.theme.ko + ' 숙소' + (c.price ? ' ' + c.price : ''), '',
      '[3–8초 · VISUAL]', '"' + visual + '"', '화면 자막 · ' + c.name, '',
      '[8–17초 · POINT]', '"' + pts + '"', '화면 자막 · ① ② ③ 핵심 포인트', '',
      '[17–23초 · PRICE]', '"' + price + '"', '',
      '[23–30초 · CTA]', '"' + cta + '"', '화면 자막 · 프로필 링크 · 고정댓글 확인'
    ].join('\n');
  }

  function storyboardFor(c, lang) {
    var hook = hookForLang(c, lang);
    return [
      '컷 1 · 0–3초 · HOOK',
      '· 장면: ' + c.name + ' 대표 컷(외관·마당·객실 중 가장 밝은 컷) 클로즈업, 첫 프레임에 자막 고정',
      '· 카메라: 슬로우 푸시인 (9:16 · 1080×1920 · 30fps)',
      '· 화면 자막: "' + hook + '"',
      '· AI 영상 지시서: "세로 9:16, 실제 촬영 사진 기반 3초 슬로우 줌인, 자연광, 과장 CG·가짜 시설 금지"',
      '· AI 표시: 합성·AI 생성 장면이면 유튜브 "콘텐츠 변형·합성" 표시 ON',
      '',
      '컷 2 · 3–8초 · VISUAL',
      '· 장면: ' + (c.distance || '이동 동선') + ' → ' + c.name + ' 전경·간판·공간 와이드 컷',
      '· 카메라: 좌→우 팬 후 정지, 2배속 타임랩스 1컷',
      '· 화면 자막: "' + nameForLang(c.inp, lang) + '"',
      '· AI 영상 지시서: "세로 9:16, 현장 스틸 2~3장을 이어 붙이는 2.5D 슬라이드, 색감은 밝고 따뜻하게"',
      '',
      '컷 3 · 8–17초 · POINT',
      '· 장면: 핵심 포인트 3개를 3분할·컷 전환으로 1개씩 (①→②→③)',
      '· 카메라: 빠른 컷 전환(0.8~1.2초), 클로즈업 인서트',
      '· 화면 자막: "' + pointsLineFor(c, lang).replace(/"/g, "'") + '"',
      '· AI 영상 지시서: "실제 공간 사진에 숫자·아이콘 모션그래픽 오버레이, 시설 과장 금지"',
      '',
      '컷 4 · 17–30초 · PRICE + CTA',
      '· 장면: 요금·이용 정보 자막 → 예약 화면·프로필 링크 클로즈업 → 저장 유도 엔딩',
      '· 카메라: 정지 화면 + 자막 페이드, 마지막 2초는 로고·프로필 아이콘',
      '· 화면 자막: "' + (priceLineFor(c, lang) || '요금은 프로필 링크에서 확인') + '" → "프로필 링크 · 고정댓글 확인"',
      '· AI 영상 지시서: "정적인 예약 화면 슬라이드 + 커서 모션, 실제 화면 캡처만 사용"'
    ].join('\n');
  }

  function complianceBlock(c) {
    return {
      disclosure: c.disclosure,
      disclosureNote: '공정위 「추천·보증 등에 관한 표시·광고 심사지침」에 따른 경제적 이해관계 표기입니다. 영상 자막 하단·고정댓글 첫 줄·블로그 본문 하단·인스타 캡션 첫 문단에 넣어 주세요.',
      aiNote: '유튜브 AI 생성 콘텐츠 표시 = 예 — 합성·AI 생성 장면이 있으면 유튜브 스튜디오의 "콘텐츠 변형·합성" 표시를 켜 주세요.',
      copyright: [
        '직접 촬영한 사진·영상만 사용 (제휴사·예약 사이트 이미지 무단 사용 금지)',
        '초상권: 얼굴이 나온 인물은 동의 확인 또는 모자이크',
        '음원: 라이선스가 확인된 BGM만 사용 (무료 라이브러리 포함)',
        'AI 생성·합성 장면은 유튜브·인스타 AI 표시 설정',
        '숙소명·가격·운영시간 등 사실 정보는 공식 안내 기준으로 최종 확인'
      ]
    };
  }

  function channel2Text(c, comp) {
    var p = c.pts.slice(0, 3);
    var price = c.price || '요금은 예약 페이지에서 확인';
    var lines = [
      '[고정댓글]',
      '📍 ' + c.name + ' (' + c.rLabel + ')',
      p.map(function (x) { return '· ' + x; }).join('\n'),
      '💰 ' + price + (c.info ? ' · ' + c.info : ''),
      '👉 예약·자세히 보기: ' + c.link,
      comp.disclosure,
      '🎬 AI 보조 도구로 편집·자막을 만들었습니다. (합성 장면은 AI 표시)',
      '',
      '[자동 DM]',
      '안녕하세요! 관심 감사합니다 😊',
      '요청하신 ' + c.name + ' 링크 보내드려요.',
      '🔗 ' + c.link,
      '💰 ' + price,
      comp.disclosure,
      '※ 예약·결제·환불은 예약 사업자(숙소·제휴사)의 약관에 따라 처리됩니다.'
    ];
    if (p.length < 3) lines = lines.filter(function (l, i) { return true; });
    return lines.filter(function (l) { return l !== undefined && l !== null; }).join('\n').replace(/\n{3,}/g, '\n\n');
  }

  function channel3Text(c, comp) {
    var faq = c.facts.faq.length ? c.facts.faq : [
      [c.name + ' 예약은 어디서 하나요?', c.link + ' 에서 확인할 수 있습니다.'],
      ['주차는 되나요?', '세부 이용 조건은 예약 페이지에서 확인해 주세요.'],
      ['가격은 얼마인가요?', (c.price || '요금') + ' — 날짜별 요금은 예약 페이지에서 확인해 주세요.']
    ];
    var faqText = faq.slice(0, 4).map(function (f, i) { return 'Q' + (i + 1) + '. ' + f[0] + '\nA' + (i + 1) + '. ' + f[1]; }).join('\n\n');
    var rooms = c.facts.rooms.length ? '\n\n[객실 유형]\n' + c.facts.rooms.map(function (x) { return '· ' + x; }).join('\n') : '';
    return [
      '[제목]',
      c.rLabel + ' ' + c.theme.ko + ' 숙소 추천｜' + c.name + ' 한눈에 정리',
      '',
      '[메타 설명]',
      c.rLabel + ' ' + c.theme.ko + ' 숙소를 찾는다면? ' + c.name + '의 위치·핵심 포인트·가격·예약 방법을 한 페이지에 정리했습니다.',
      '',
      '[본문 초안]',
      '## 1. ' + c.name + ', 한눈에 보기',
      c.rLabel + '에서 ' + c.theme.ko + '을 찾는다면 ' + c.name + '을 먼저 확인해 보세요. ' + (c.pts[0] ? c.pts[0] + '이 핵심입니다. ' : '') + (c.price ? '가격은 ' + c.price + '부터입니다.' : ''),
      '',
      '## 2. 위치와 이용 정보',
      (c.address ? c.address + '. ' : '정확한 위치는 예약 페이지에서 확인해 주세요. ') + (c.info ? c.info + '.' : ''),
      '',
      '## 3. 핵심 포인트 3가지',
      c.pts.slice(0, 3).map(function (x, i) { return '① ② ③'.split(' ')[i] + ' ' + x; }).join('\n') + rooms,
      '',
      '## 4. 가격과 예약 방법',
      (c.price ? '요금: ' + c.price : '요금은 날짜별로 다르니 예약 페이지에서 확인해 주세요.') + '\n예약 링크: ' + c.link,
      '',
      '## 5. 자주 묻는 질문 (FAQ)',
      faqText,
      '',
      '[SEO 체크리스트]',
      '✓ 제목 앞머리에 지역+테마 키워드',
      '✓ 첫 문단 100자 안에 핵심 요약',
      '✓ 소제목 H2 4개 이상',
      '✓ 이미지 alt에 지역·숙소명 넣기',
      '✓ 내부 링크: 스테이쇼츠 링크 허브',
      '✓ 제휴 표기를 본문 하단에 표기',
      '✓ 가격·운영시간은 공식 안내 기준 최종 확인',
      '',
      comp.disclosure
    ].join('\n');
  }

  function channel4Text(c, comp, kwTagsLine) {
    var p = c.pts;
    var p1 = p[0] || '핵심 포인트 1';
    var p2 = p[1] || '핵심 포인트 2';
    var p3 = p[2] || '핵심 포인트 3';
    var hook = hookForLang(c, 'ko');
    var tags = kwTagsLine || '#스테이쇼츠 #숙소추천 #여행숏폼 #국내여행';
    return [
      '[1장 · 표지]',
      hook,
      c.rLabel + ' ' + c.theme.ko + ' 숙소 | 저장해 두고 보기',
      '',
      '[2장 · POINT 1]',
      '① ' + p1,
      '→ 사진 1장 + 한 줄 설명',
      '',
      '[3장 · POINT 2]',
      '② ' + p2,
      '→ 사진 1장 + 한 줄 설명',
      '',
      '[4장 · POINT 3 + 가격]',
      '③ ' + p3,
      '💰 ' + (c.price || '요금은 예약 페이지에서 확인'),
      '',
      '[5장 · CTA]',
      '자세한 내용은 프로필 링크에서 확인하세요',
      '🔗 ' + c.link,
      comp.disclosure,
      '',
      '[캡션]',
      '📍 ' + c.rLabel + ' ' + c.theme.ko + ' 숙소 · ' + c.name,
      hook,
      '· 저장해 두고 떠나기 전에 꼭 확인하세요 ✨',
      tags,
      comp.disclosure
    ].join('\n');
  }

  var GLOBAL_HASHTAGS = {
    en: ['#GyeongjuTravel', '#GyeongjuStay', '#FirePitStay', '#KoreaTravel', '#StayShorts'],
    ja: ['#慶州旅行', '#慶州宿', '#焚き火', '#韓国旅行', '#ステイショーツ'],
    zh: ['#庆州旅行', '#庆州住宿', '#篝火', '#韩国旅行', '#StayShorts']
  };

  function globalDisclosure(pvId, lang) {
    var direct = pvId === 'direct';
    if (lang === 'en') return direct ? 'Disclosure: This content is an official booking notice from the property operator.' : 'Disclosure: This post contains affiliate links and we may earn a commission at no extra cost to you.';
    if (lang === 'ja') return direct ? '開示：本コンテンツは事業者が直接運営する宿泊施設の予約案内です。' : '開示：本コンテンツはアフィリエイトプログラムの一環として、予約発生時に手数料を受け取る場合があります。';
    return direct ? '说明：本内容为经营者直接运营住宿的预约介绍。' : '说明：本内容参与联盟营销项目，通过链接预订时我们可能获得佣金，不会增加您的费用。';
  }

  function buildGlobalPack(c) {
    var langs = ['en', 'ja', 'zh'];
    return langs.map(function (lang) {
      var flags = { en: '🇬🇧 English', ja: '🇯🇵 日本語', zh: '🇨🇳 中文' };
      var regionKey = { en: 'rEn', ja: 'rJa', zh: 'rZh' }[lang];
      var themeKey = { en: 'en', ja: 'ja', zh: 'zh' }[lang];
      var hook = hookForLang(c, lang);
      var name = nameForLang(c.inp, lang);
      var visual = visualLineFor(c, lang);
      var pts = pointsLineFor(c, lang);
      var price = priceLineFor(c, lang);
      var cta = ctaFor(lang);
      var baseTags = { en: ['#' + (c.rEn || 'Korea').replace(/\s+/g, '') + 'Travel', '#' + (c.rEn || 'Korea').replace(/\s+/g, '') + 'Stay', '#KoreaTravel', '#StayShorts', '#' + c.theme.en.replace(/\s+/g, '') + 'Stay'], ja: ['#' + (c.rJa || '韓国').replace(/\s+/g, '') + '旅行', '#韓国旅行', '#' + c.theme.ja.replace(/\s+/g, '') + 'ステイ', '#StayShorts'], zh: ['#' + (c.rZh || '韩国').replace(/\s+/g, '') + '旅行', '#韩国旅行', '#' + c.theme.zh.replace(/\s+/g, '') + '住宿', '#StayShorts'] }[lang];
      return {
        lang: lang, flag: flags[lang],
        text: [
          '[' + flags[lang] + ']',
          'Title: ' + hook,
          '',
          'Script (15–20s):',
          '0–3s "' + hook + '"',
          '3–8s "' + visual + '"',
          '8–15s "' + pts + '"',
          '15–20s "' + (price ? price + '. ' : '') + cta + '"',
          '',
          'Caption:',
          '📍 ' + c[regionKey] + ' · ' + name + ' — ' + hook,
          '🔗 ' + c.link,
          globalDisclosure(c.pv.id, lang),
          '',
          'Hashtags: ' + baseTags.join(' ')
        ].join('\n')
      };
    });
  }

  function buildPack(inp) {
    var c = makeCtx(inp);
    var comp = complianceBlock(c);
    var kwSet = state.kw.out || buildKeywordSet({ region: c.regions, theme: themeById(c.theme.id || 'fire') || D.themes[1], season: seasonById(seasonNowId()), audience: audienceById('family') });
    var kwTagsLine = kwSet.tags.slice(0, 10).join(' ');

    var scripts = { ko: scriptForLang(c, 'ko'), en: scriptForLang(c, 'en'), ja: scriptForLang(c, 'ja'), zh: scriptForLang(c, 'zh') };
    var storyboard = storyboardFor(c, inp.lang || 'ko');
    var complianceText =
      '[공정위 제휴·광고 표기]\n' + comp.disclosure + '\n· 표기 위치: 영상 자막 하단 · 고정댓글 첫 줄 · 블로그 본문 하단 · 인스타 캡션 첫 문단\n\n' +
      '[유튜브 AI 표시] 예 — ' + comp.aiNote + '\n\n' +
      '[사진·영상 저작권 체크리스트]\n' + comp.copyright.map(function (x) { return '□ ' + x; }).join('\n');

    var ch1Text = scripts[inp.lang || 'ko'] + '\n\n[4컷 AI 영상·편집 지시서]\n' + storyboard + '\n\n' + complianceText;
    var globalText = buildGlobalPack(c).map(function (g) { return g.text; }).join('\n\n────────────────────\n\n');

    var channels = {
      1: { key: 'script', label: '① 쇼츠·릴스 대본', text: ch1Text },
      2: { key: 'comment', label: '② 고정댓글·자동 DM', text: channel2Text(c, comp) },
      3: { key: 'blog', label: '③ 블로그 SEO 초안', text: channel3Text(c, comp) },
      4: { key: 'carousel', label: '④ 인스타 캐러셀 5장', text: channel4Text(c, comp, kwTagsLine) },
      5: { key: 'global', label: '⑤ 글로벌 다국어 (EN·JA·ZH)', text: globalText }
    };

    return {
      inp: inp, ctx: c, comp: comp, scripts: scripts, storyboard: storyboard, complianceText: complianceText,
      global: buildGlobalPack(c), channels: channels
    };
  }

  function readStudioInput() {
    var r = regionById($('#stRegion').value);
    return {
      name: ($('#stName').value || '').trim() || '이름 없는 코스',
      regionId: r.id, regionLabel: r.label,
      pointsRaw: ($('#stPoints').value || '').trim(),
      price: ($('#stPrice').value || '').trim(),
      link: ($('#stLink').value || '').trim(),
      providerId: $('#stProvider').value,
      lang: $('#stLang').value || 'ko',
      title: ($('#stTitle').value || '').trim(),
      aiChecked: $('#stAiCheck').checked
    };
  }

  function generateStudio(opts) {
    opts = opts || {};
    var inp = readStudioInput();
    inp.pointsArr = splitPoints(inp.pointsRaw);
    var pack = buildPack(inp);
    state.studio.pack = pack;
    state.studio.input = inp;
    renderStudioPack();
    analyzeContent();
    if (opts.track !== false) {
      A.trackQuery(inp.name, { source: 'studio', region: inp.regionId, theme: pack.ctx.theme.id || null });
    }
    return pack;
  }

  function renderStudioPack() {
    var pack = state.studio.pack;
    if (!pack) return;
    var inp = pack.inp;
    var lang = inp.lang || 'ko';
    var langName = { ko: '한국어', en: 'English', ja: '日本語', zh: '中文' }[lang] || '한국어';
    $('#ch1LangLabel').textContent = '· 선택 언어: ' + langName + (lang === 'ko' ? '' : ' (EN·JA·ZH 전체는 ⑤ 글로벌 다국어 탭)');
    $('#stScript').value = pack.scripts[lang] || pack.scripts.ko;
    autoGrowScript();
    $('#ch1Storyboard').textContent = pack.storyboard;

    var comp = pack.comp;
    $('#ch1Compliance').innerHTML =
      '<div class="comp-box"><h4>공정위 제휴·광고 표기 (자동 매칭: ' + esc(pack.ctx.pv.shortName) + ')</h4><div class="out-text">' + esc(comp.disclosure) + '\n\n' + esc(comp.disclosureNote) + '</div></div>' +
      '<div class="comp-box gold"><h4>유튜브 AI 표시 = 예 · 사진 저작권 체크리스트</h4><div class="out-text">' + esc(comp.aiNote) + '\n\n' + comp.copyright.map(function (x) { return '□ ' + esc(x); }).join('\n') + '</div></div>';

    $('#ch2Text').textContent = pack.channels[2].text;
    $('#ch3Text').textContent = pack.channels[3].text;
    $('#ch4Text').textContent = pack.channels[4].text;
    $('#ch5Text').textContent = pack.channels[5].text;
  }

  function autoGrowScript() {
    var ta = $('#stScript');
    if (!ta) return;
    try {
      ta.style.height = 'auto';
      ta.style.height = Math.max(228, Math.min(640, ta.scrollHeight + 8)) + 'px';
    } catch (e) {}
  }

  function getChannelText(n) {
    var pack = state.studio.pack;
    if (!pack) return '';
    if (Number(n) === 1) {
      var script = $('#stScript') ? $('#stScript').value : (pack.scripts[pack.inp.lang] || pack.scripts.ko);
      return script + '\n\n[4컷 AI 영상·편집 지시서]\n' + pack.storyboard + '\n\n' + pack.complianceText;
    }
    return (pack.channels[n] && pack.channels[n].text) || '';
  }

  function getAllChannelsText() {
    var parts = [1, 2, 3, 4, 5].map(function (n) {
      var label = state.studio.pack ? state.studio.pack.channels[n].label : ('CH' + n);
      return '===== ' + label + ' =====\n' + getChannelText(n);
    });
    return parts.join('\n\n');
  }

  function setChannel(n) {
    state.studio.channel = Number(n) || 1;
    $$('.otab').forEach(function (b) {
      var on = Number(b.getAttribute('data-ch')) === state.studio.channel;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $$('.channel-pane').forEach(function (p) {
      p.classList.toggle('active', Number(p.getAttribute('data-ch-pane')) === state.studio.channel);
    });
    if (state.studio.channel === 1) autoGrowScript();
  }

  /* ---------- 100점 판독기 ---------- */
  function analyzeContent() {
    var title = ($('#stTitle').value || '').trim();
    var scriptEl = $('#stScript');
    var script = scriptEl ? scriptEl.value : '';
    var providerId = $('#stProvider').value || 'direct';
    var pv = providerById(providerId);
    var name = ($('#stName').value || '').trim();
    var regionId = $('#stRegion').value;
    var regionLabel = regionLabelOf(regionId);
    var aiChecked = $('#stAiCheck').checked;
    var pointsRaw = $('#stPoints').value || '';
    var isCafe = /카페|브런치|음료/.test(name + ' ' + pointsRaw);
    var themeId = isCafe ? null : (inferTheme(name + ' ' + pointsRaw + ' ' + title) || null);
    var themeObj = themeId ? themeById(themeId) : null;
    var themeWord = isCafe ? '카페' : (themeObj ? themeObj.label : '');
    var hookText = title + ' ' + script.slice(0, 220);

    /* --- 첫 3초 후킹 --- */
    var h = 0, hookMiss = [];
    var tlen = title.length;
    if (tlen >= 12 && tlen <= 34) h += 20;
    else if (tlen >= 8 && tlen <= 44) { h += 12; hookMiss.push('length'); }
    else { h += 5; hookMiss.push('length'); }

    var hasNum = /[0-9]|[한두세네]\s*(가지|곳|컷|분)|3가지|5선/.test(hookText);
    if (hasNum) h += 15; else hookMiss.push('number');

    var hasCuriosity = /[?？]|실화|진짜|왜|비밀|모르면|후회|이유|방법|기준|3가지|체크|판단/.test(hookText);
    if (hasCuriosity) h += 15; else hookMiss.push('curiosity');

    if (title.indexOf(regionLabel) >= 0 || (themeWord && title.indexOf(themeWord) >= 0)) h += 15; else hookMiss.push('region');

    var benefitRe = /[0-9][0-9,]*\s*원|만\s*원|할인|무료|특가|가성비|가격/;
    if (benefitRe.test(hookText)) h += 15; else hookMiss.push('benefit');

    var urgencyRe = /저장|지금|오늘|이번|주말|놓치|확인|멈춰|보기/;
    if (urgencyRe.test(hookText)) h += 10; else hookMiss.push('urgency');

    var hookRisky = false;
    D.riskDict.forEach(function (r) {
      var re = new RegExp(r.re.source, 'g');
      if (hookText.match(re)) hookRisky = true;
    });
    if (!hookRisky) h += 10; else hookMiss.push('risky');
    h = Math.min(100, h);

    /* --- SEO --- */
    var seo = 0, seoMiss = [];
    if (title.indexOf(regionLabel) >= 0) seo += 20; else seoMiss.push('region');
    if (themeWord && (title.indexOf(themeWord) >= 0 || script.indexOf(themeWord) >= 0)) seo += 15; else seoMiss.push('theme');
    if (benefitRe.test(title) || benefitRe.test(script)) seo += 15; else seoMiss.push('benefit');
    if (/예약|링크|댓글|프로필|DM|디엠|문의|저장/.test(script)) seo += 15; else seoMiss.push('cta');
    if (tlen >= 15 && tlen <= 40) seo += 15; else { seo += 7; seoMiss.push('titlelen'); }
    var slen = script.replace(/\s/g, '').length;
    if (slen >= 160 && slen <= 900) seo += 10; else { seo += 4; seoMiss.push('scriptlen'); }
    var nameCount = 0;
    if (name) nameCount += script.split(name).length - 1;
    nameCount += script.split(regionLabel).length - 1;
    if (nameCount >= 2) seo += 10; else { seo += nameCount >= 1 ? 5 : 0; seoMiss.push('repeat'); }
    seo = Math.min(100, seo);

    /* --- 리스크 --- */
    var riskText = title + '\n' + script;
    var risks = [];
    D.riskDict.forEach(function (r) {
      var re = new RegExp(r.re.source, 'g');
      var m = riskText.match(re);
      if (m && m.length) risks.push({ label: r.label, severity: r.severity, why: r.why, count: m.length });
    });
    var hasDisclosure = /수수료|제휴|일환|파트너/.test(script);
    if (providerId !== 'direct' && !hasDisclosure) {
      risks.push({ label: '제휴 표기 누락', severity: 'high', why: '제휴 콘텐츠에는 경제적 이해관계 표기가 필수예요 — 하단에 제휴 표기 문구를 넣으세요.', count: 1 });
    }
    if (!aiChecked) {
      risks.push({ label: 'AI 표시 꺼짐', severity: 'mid', why: 'AI로 생성·합성한 장면이 있으면 유튜브·인스타의 AI 콘텐츠 표시를 켜야 해요.', count: 1 });
    }
    state.studio.risks = risks;

    /* --- 렌더 --- */
    $('#hookScore').textContent = h;
    $('#hookBar').style.width = h + '%';
    $('#seoScore').textContent = seo;
    $('#seoBar').style.width = seo + '%';

    var hookTips = {
      length: '제목은 12~34자 안팎이 숏폼에서 읽기 좋아요.',
      number: "제목에 숫자를 넣어 보세요 — '경주 불멍 펜션 3곳, 평일 9.9만 원'처럼 구체 숫자가 시선을 붙잡습니다.",
      curiosity: "질문형·호기심 표현을 넣어 보세요 — '실화?', '왜', '모르면 후회'처럼.",
      region: "제목 앞머리에 지역명·테마를 넣으세요 — 검색·추천 노출에 유리합니다.",
      benefit: "가격·혜택을 숫자로 보여 주세요 — '평일 99,000원~'.",
      urgency: "'저장해 두고 떠나기 전에 확인' 같은 저장 유도 문구를 넣어 보세요.",
      risky: '과장·단정 표현을 빼면 광고 리스크가 줄고 후킹도 깔끔해집니다.'
    };
    var hookTip = h >= 100 ? '좋아요! 첫 3초에 지역·숫자·혜택·호기심이 모두 들어갔습니다.' : '💡 ' + (hookTips[hookMiss[0]] || '좋아요! 거의 완성됐어요.');
    $('#hookTip').textContent = hookTip;

    var seoTips = {
      region: '제목 앞머리에 지역명(예: ' + regionLabel + ')을 넣으세요.',
      theme: '제목·본문에 테마 키워드(예: 불멍·오션뷰)를 넣어 검색 노출을 높이세요.',
      benefit: '가격·혜택을 숫자로 보여 주세요(예: 평일 99,000원~).',
      cta: "대본 끝에 '프로필 링크·고정댓글 확인' 같은 CTA를 넣으세요.",
      titlelen: '제목은 15~40자 안팎이 검색·숏폼에 좋아요.',
      scriptlen: '대본은 160~900자(15~30초 분량)로 맞춰 보세요.',
      repeat: '숙소명·지역명을 대본에 두 번 이상 자연스럽게 노출하세요.'
    };
    var seoTip = seo >= 100 ? '좋아요! 지역·테마·혜택·CTA·키워드 반복이 모두 갖춰졌습니다.' : '💡 ' + (seoTips[seoMiss[0]] || '조금만 더 다듬어 보세요.');
    $('#seoTip').textContent = seoTip;

    var high = risks.filter(function (r) { return r.severity === 'high'; }).length;
    var level = high ? '위험' : (risks.length ? '주의' : '안전');
    $('#riskLevel').textContent = level;
    $('#riskCount').textContent = risks.length + '건';
    var rc = $('#riskCard');
    rc.classList.toggle('danger', level === '위험');
    rc.classList.toggle('warn', level === '주의');
    if (!risks.length) {
      $('#riskList').innerHTML = '<div class="risk-ok">✅ 발견된 리스크 없음 — 과장·단정 표현, 제휴 표기, AI 표시 모두 통과!</div>';
    } else {
      $('#riskList').innerHTML = risks.map(function (r) {
        return '<div class="risk-item ' + r.severity + '"><b>' + esc(r.label) + ' ×' + r.count + '</b>' + esc(r.why) + '</div>';
      }).join('');
    }
    $('#safeRewriteBtn').hidden = risks.length === 0;
  }

  function safeRewrite() {
    var t = $('#stTitle'), s = $('#stScript');
    var title = t.value, script = s.value;
    D.riskDict.forEach(function (r) {
      var re = new RegExp(r.re.source, 'g');
      title = title.replace(re, r.safe);
      script = script.replace(re, r.safe);
    });
    var pv = providerById($('#stProvider').value);
    if (pv.id !== 'direct' && !/수수료|제휴|일환|파트너/.test(script)) {
      script = script.replace(/\s+$/, '') + '\n\n' + pv.disclosure;
    }
    t.value = title;
    s.value = script;
    if (!$('#stAiCheck').checked) $('#stAiCheck').checked = true;
    analyzeContent();
    toast('🛡 안전 문구로 자동 수정했어요');
  }

  /* ---------- 원클릭 캠페인 빌더 ---------- */
  function itemFromPinned(p, titleOverride) {
    return {
      campaignKey: 'pinned:' + p.id, name: p.name, regionId: p.regionId,
      themeId: p.themeIds[0], points: p.points, price: p.price, link: p.link,
      providerId: p.provider, title: titleOverride || p.hook, real: true
    };
  }
  function autoTitleForStay(s) {
    var r = regionById(s.regionId).label;
    var th = themeById(s.themeIds[0]) ? themeById(s.themeIds[0]).label : '숙소';
    return r + ' ' + th + ' 숙소 ' + s.price + ' — 모르면 손해 보는 3가지';
  }
  function itemFromStay(s) {
    var tp = THEME_POINTS[s.themeIds[0]] || THEME_POINTS.fire;
    return {
      campaignKey: 'stay:' + s.id, name: s.name, regionId: s.regionId, themeId: s.themeIds[0],
      points: tp.slice(0, 3).join(' · '), price: s.price, link: '', providerId: s.provider,
      title: autoTitleForStay(s), demo: true
    };
  }
  function defaultProviderForRegion(regionId) {
    if (regionId === 'jeju' || regionId === 'busan') return 'tripcom';
    return 'herego';
  }
  function itemFromTerm(term, regionId, themeId) {
    term = String(term || '').trim();
    if (!term) return null;
    if (/보문\s*채|보문채/.test(term)) {
      var p1 = D.pinned[0];
      return itemFromPinned(p1, /경주|불멍/.test(term) ? p1.hook : (term + ' — ' + p1.hook.replace('경주 불멍 펜션 ', '')));
    }
    if (/마초\s*마린|마초마린/.test(term)) {
      var p2 = D.pinned[1];
      return itemFromPinned(p2, p2.hook);
    }
    regionId = regionId || inferRegion(term) || 'gyeongju';
    themeId = themeId || inferTheme(term) || 'fire';
    var tp = THEME_POINTS[themeId] || THEME_POINTS.fire;
    var title = /[?？]$/.test(term) ? term : (term + ' — 지금 확인해야 할 3가지');
    return {
      campaignKey: 'term:' + term, name: term, regionId: regionId, themeId: themeId,
      points: tp.slice(0, 3).join(' · '), price: '', link: '', providerId: defaultProviderForRegion(regionId),
      title: title, demo: true
    };
  }

  function launchCampaign(item) {
    if (!item) return;
    $('#stName').value = item.name;
    $('#stRegion').value = item.regionId;
    $('#stPoints').value = item.points || '';
    $('#stPrice').value = item.price || '';
    $('#stLink').value = item.link || 'https://example.com/stayshorts-demo-link';
    $('#stProvider').value = item.providerId || 'direct';
    $('#stTitle').value = item.title || '';
    $('#stLang').value = 'ko';
    $('#stAiCheck').checked = true;

    $('#kwRegion').value = item.regionId;
    $('#kwTheme').value = item.themeId || 'fire';
    $('#kwSeason').value = seasonNowId();
    $('#kwAudience').value = audienceForTheme(item.themeId);
    kwGenerate({ track: true, silent: true });

    var pack = generateStudio({ track: false });
    var nextNum = nextLinkNum();
    state.studio.campaign = { item: item, linkNum: nextNum, registered: false, linkId: null };
    renderCampaignBar();
    switchTab('studio');
    A.trackQuery(item.name, { source: 'campaign-builder', region: item.regionId, theme: pack.ctx.theme.id || item.themeId || null });
    toast('⚡ 3초 캠페인 준비 완료 — 키워드·5채널 팩·링크 허브 등록 버튼이 열렸어요');
  }

  function launchCampaignById(id) {
    if (!id) return;
    if (id === 'bomunchae' || id === 'macho') {
      var p = pinnedById(id);
      if (p) launchCampaign(itemFromPinned(p));
      return;
    }
    if (id.indexOf('stay:') === 0) {
      var s = stayById(id.slice(5));
      if (s) launchCampaign(itemFromStay(s));
    }
  }

  function launchCampaignFromTerm(term, regionId, themeId) {
    var item = itemFromTerm(term, regionId, themeId);
    if (item) launchCampaign(item);
  }

  function renderCampaignBar() {
    var c = state.studio.campaign;
    var bar = $('#campaignBar');
    if (!c) { bar.hidden = true; return; }
    bar.hidden = false;
    $('#pipeSteps').innerHTML = '<span class="pipe-title">원클릭 캠페인 빌더</span>' +
      '<span class="pipe-step done">✓ 숙소·키워드 입력</span>' +
      '<span class="pipe-step done">✓ 키워드 세공</span>' +
      '<span class="pipe-step done">✓ 5채널 팩</span>' +
      '<span class="pipe-step' + (c.registered ? ' done' : '') + '">' + (c.registered ? '✓ 링크 허브 #' + pad2(c.linkNum) + ' 등록' : '→ 링크 허브 #' + pad2(c.linkNum)) + '</span>';
    var btn = $('#campaignRegisterBtn');
    if (c.registered) {
      btn.classList.add('done');
      btn.textContent = '✓ #' + pad2(c.linkNum) + ' 등록됨 · 링크 허브 보기';
    } else {
      btn.classList.remove('done');
      btn.textContent = '🔗 링크 허브에 #' + pad2(c.linkNum) + ' 자동 등록';
    }
  }

  function campaignRegister() {
    var c = state.studio.campaign;
    if (!c) return;
    if (c.registered) { switchTab('linkhub'); return; }
    var title = ($('#stTitle').value || '').trim() || c.item.name;
    var url = c.item.link || ($('#stLink').value || '').trim() || 'https://example.com/stayshorts-demo-link';
    var link = addLink({
      title: title, url: url, provider: c.item.providerId || 'direct',
      note: '숏폼 캠페인 자동 등록' + (c.item.demo ? ' · 예시 링크 교체 필요' : '')
    });
    c.registered = true; c.linkId = link.id; c.linkNum = link.num;
    renderCampaignBar();
    renderLinkHub();
    toast('🔗 링크 허브 #' + pad2(link.num) + '에 자동 등록했어요');
  }

  /* ============================================================
     LINK HUB
     ============================================================ */
  function loadLinks() {
    try {
      var raw = localStorage.getItem(LINKS_KEY);
      var arr = raw ? JSON.parse(raw) : null;
      if (Array.isArray(arr)) { state.links = arr; return; }
    } catch (e) {}
    state.links = D.defaultLinks.map(function (l) { return Object.assign({}, l); });
    saveLinks();
  }
  function saveLinks() {
    try { localStorage.setItem(LINKS_KEY, JSON.stringify(state.links)); } catch (e) {}
  }
  function nextLinkNum() {
    var mx = 0;
    state.links.forEach(function (l) { if (Number(l.num) > mx) mx = Number(l.num); });
    return mx + 1;
  }
  function findLink(id) { for (var i = 0; i < state.links.length; i++) if (state.links[i].id === id) return state.links[i]; return null; }
  function addLink(data) {
    var pv = providerById(data.provider || 'direct');
    var link = {
      id: 'lk-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      num: nextLinkNum(),
      title: data.title || '',
      url: data.url || '',
      provider: pv.id,
      note: data.note || '',
      createdAt: new Date().toISOString()
    };
    state.links.push(link);
    saveLinks();
    renderLinkHub();
    return link;
  }
  function deleteLink(id) {
    var l = findLink(id);
    if (!l) return;
    state.links = state.links.filter(function (x) { return x.id !== id; });
    saveLinks();
    renderLinkHub();
    toast('🗑 #' + pad2(l.num) + ' 링크를 삭제했어요');
  }

  function sortedLinks() {
    return state.links.slice().sort(function (a, b) { return Number(a.num) - Number(b.num); });
  }

  function renderLinkHub() {
    /* pinned */
    var ph = '';
    D.pinned.forEach(function (p) {
      var primary = p.links[0];
      var subs = p.links.slice(1).map(function (l) {
        return '<a href="' + escAttr(l.url) + '" target="_blank" rel="noopener" data-pin-sub="' + p.id + '">' + esc(l.label) + ' ↗</a>';
      }).join('');
      var pinTitle = p.id === 'bomunchae' ? '보문채펜션 직거래 예약' : '마초마린카페 디지털 명함';
      var pinSub = p.id === 'bomunchae' ? '수수료 0% · 실시간 예약' : 'KTX 포항역 차로 약 3분 · 054-262-2488';
      ph += '<a class="lh-pin" href="' + escAttr(primary.url) + '" target="_blank" rel="noopener" data-lh-pin="' + p.id + '">' +
        '<span class="lh-pin-ico">' + (p.id === 'bomunchae' ? '🏡' : '☕') + '</span>' +
        '<span class="lh-pin-text"><strong>' + pinTitle + '</strong><small>' + pinSub + '</small></span>' +
        '<span class="lh-pin-go" aria-hidden="true">↗</span></a>';
      if (subs) ph += '<div class="lh-pin-subs">' + subs + '</div>';
    });
    $('#linkPinned').innerHTML = ph;

    /* preview list */
    var list = sortedLinks();
    if (!list.length) {
      $('#linkList').innerHTML = '<div class="ed-empty">아직 등록된 링크가 없어요. 오른쪽 [＋ 새 링크 추가] 또는 캠페인 빌더의 자동 등록을 사용해 보세요.</div>';
    } else {
      $('#linkList').innerHTML = list.map(function (l) {
        var pv = providerById(l.provider);
        return '<div class="lh-item-wrap" style="display:flex;gap:5px;align-items:stretch">' +
          '<a class="lh-item" style="flex:1;min-width:0" href="' + escAttr(l.url) + '" target="_blank" rel="noopener" data-link-open="' + l.id + '">' +
            '<span class="lh-num' + (pv.id === 'direct' ? ' gold' : '') + '">#' + pad2(l.num) + '</span>' +
            '<span class="lh-title">' + esc(l.title) + '</span>' +
            '<span class="lh-badge">' + esc(pv.badge) + '</span>' +
          '</a>' +
          '<span class="lh-edit"><button type="button" data-link-edit="' + l.id + '" aria-label="링크 편집">✎</button><button type="button" data-link-del="' + l.id + '" aria-label="링크 삭제">🗑</button></span>' +
        '</div>';
      }).join('');
    }

    /* editor list */
    if (!list.length) {
      $('#linkEditorList').innerHTML = '<div class="ed-empty">등록된 링크가 없습니다. [＋ 새 링크 추가]로 첫 링크를 만들어 보세요.</div>';
    } else {
      $('#linkEditorList').innerHTML = list.map(function (l) {
        var pv = providerById(l.provider);
        return '<div class="ed-item">' +
          '<span class="lh-num' + (pv.id === 'direct' ? ' gold' : '') + '">#' + pad2(l.num) + '</span>' +
          '<div class="ed-main"><strong>' + esc(l.title) + '</strong><small>' + esc(l.url) + '</small><small>' + esc(pv.badge) + (l.note ? ' · ' + esc(l.note) : '') + '</small></div>' +
          '<div class="ed-actions"><button type="button" class="btn-mini" data-link-edit="' + l.id + '">편집</button><button type="button" class="btn-mini" data-link-del="' + l.id + '">삭제</button></div>' +
        '</div>';
      }).join('');
    }

    $('#panel-linkhub').classList.toggle('visitor-mode', state.visitor);
  }

  function openLinkModal(existing) {
    var isEdit = !!existing;
    var l = existing || { title: '', url: '', provider: 'herego', note: '' };
    var opts = D.affiliates.map(function (a) {
      return '<option value="' + a.id + '"' + (a.id === l.provider ? ' selected' : '') + '>' + esc(a.name) + ' (' + esc(a.badge) + ')</option>';
    }).join('');
    openModal(isEdit ? '링크 편집 · #' + pad2(l.num) : '새 링크 추가',
      '<form id="linkForm" autocomplete="off">' +
        '<div class="field"><label for="lfTitle">제목</label><input id="lfTitle" type="text" required value="' + escAttr(l.title) + '" placeholder="예: 경주 불멍 펜션 평일 9.9만 원 실화?"></div>' +
        '<div class="field"><label for="lfUrl">URL</label><input id="lfUrl" type="url" required value="' + escAttr(l.url) + '" placeholder="https://..."></div>' +
        '<div class="field"><label for="lfProvider">제휴사 · 배지</label><select id="lfProvider">' + opts + '</select></div>' +
        '<div class="field"><label for="lfNote">메모 (선택)</label><input id="lfNote" type="text" value="' + escAttr(l.note || '') + '" placeholder="예: 숏폼 #03"></div>' +
        '<div class="modal-actions"><button type="submit" class="btn-primary" id="lfSave">' + (isEdit ? '저장' : '추가') + '</button><button type="button" class="btn-ghost" id="lfCancel">취소</button></div>' +
        '<p class="modal-note">번호는 자동으로 부여됩니다(#01, #02…). 링크는 이 브라우저(localStorage)에만 저장돼요.</p>' +
      '</form>');
    var form = document.getElementById('linkForm');
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var title = document.getElementById('lfTitle').value.trim();
      var url = document.getElementById('lfUrl').value.trim();
      if (!title) { toast('제목을 입력해 주세요'); return; }
      if (!url) { toast('URL을 입력해 주세요'); return; }
      if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
      var provider = document.getElementById('lfProvider').value;
      var note = document.getElementById('lfNote').value.trim();
      if (isEdit) {
        var target = findLink(l.id);
        if (target) { target.title = title; target.url = url; target.provider = provider; target.note = note; }
        saveLinks(); renderLinkHub(); closeModal();
        toast('✎ 링크를 수정했어요');
      } else {
        var added = addLink({ title: title, url: url, provider: provider, note: note });
        closeModal();
        toast('＋ 새 링크 #' + pad2(added.num) + '을 추가했어요');
      }
    });
    document.getElementById('lfCancel').addEventListener('click', closeModal);
  }

  /* ============================================================
     REVENUE SIMULATOR
     ============================================================ */
  function syncSimField(rangeId, numId, outId, fmtFn) {
    var range = document.getElementById(rangeId), num = document.getElementById(numId), out = document.getElementById(outId);
    range.addEventListener('input', function () {
      num.value = range.value;
      out.textContent = fmtFn(Number(range.value));
      renderSim();
    });
    num.addEventListener('input', function () {
      var v = Number(num.value);
      if (!isNaN(v)) {
        var min = Number(range.min), max = Number(range.max);
        var rv = Math.max(min, Math.min(max, v));
        range.value = rv;
        out.textContent = fmtFn(v);
      }
      renderSim();
    });
  }

  function readSim() {
    return {
      views: clampNum(document.getElementById('simViewsNum').value, 0),
      ctr: clampNum(document.getElementById('simCtrNum').value, 0),
      cvr: clampNum(document.getElementById('simCvrNum').value, 0),
      price: clampNum(document.getElementById('simPriceNum').value, 0)
    };
  }

  function commissionOf(aff, bookings, price) {
    var base = bookings * price * aff.rate;
    var incentive = 0;
    if (aff.id === 'herego' && base >= 500000) {
      var r = base >= 5000000 ? 0.15 : base >= 3000000 ? 0.10 : base >= 1000000 ? 0.07 : 0.05;
      incentive = Math.min(base * r, 3000000);
    }
    return { base: base, incentive: incentive, total: base + incentive };
  }

  function renderSim() {
    var s = readSim();
    var clicks = s.views * s.ctr / 100;
    var bookings = clicks * s.cvr / 100;
    var gross = bookings * s.price;

    var rows = D.affiliates.filter(function (a) { return a.id !== 'direct'; }).map(function (a) {
      var cm = commissionOf(a, bookings, s.price);
      return { aff: a, base: cm.base, incentive: cm.incentive, total: cm.total };
    });
    var maxAff = 1;
    rows.forEach(function (r) { if (r.total > maxAff) maxAff = r.total; });
    var best = rows.slice().sort(function (x, y) { return y.total - x.total; })[0];

    $('#simSummary').innerHTML =
      '<div class="mini-stat"><div class="lbl">월 링크 클릭</div><div class="val">' + fmt(Math.round(clicks)) + '</div><div class="sub">조회수 × 클릭률 ' + s.ctr + '%</div></div>' +
      '<div class="mini-stat"><div class="lbl">예상 예약</div><div class="val">' + bookings.toFixed(1) + '</div><div class="sub">클릭 × 전환율 ' + s.cvr + '%</div></div>' +
      '<div class="mini-stat"><div class="lbl">직거래 매출 전액 · 수수료 0%</div><div class="val gold">' + fmt(gross) + '<span style="font-size:13px">원</span></div><div class="sub">예약 ' + bookings.toFixed(1) + '건 × ' + fmt(s.price) + '원</div></div>' +
      '<div class="mini-stat"><div class="lbl">제휴 최대 수수료</div><div class="val">' + fmt(best ? best.total : 0) + '<span style="font-size:13px">원</span></div><div class="sub">' + esc(best ? best.aff.shortName : '—') + ' 기준</div></div>';

    var chart = '<div class="sim-row direct">' +
      '<div class="sim-row-head"><span class="who">🏡 보문채 직거래 (수수료 0%)</span><span class="amt">' + fmt(gross) + '원</span></div>' +
      '<div class="bar"><i style="width:' + (gross > 0 ? 100 : 0) + '%"></i></div>' +
      '<small>예약 ' + bookings.toFixed(1) + '건 × ' + fmt(s.price) + '원 전액이 사업장 매출로 귀속(운영 원가·세금·결제 수수료 별도) · 제휴 수수료 0%</small>' +
    '</div>';

    chart += rows.map(function (r) {
      var w = r.total > 0 ? Math.max(4, Math.round(r.total / maxAff * 100)) : 0;
      var sub = '예약 1건당 수수료 ' + fmt(s.price * r.aff.rate) + '원 (' + esc(r.aff.rateLabel) + ')';
      if (r.incentive > 0) sub += ' + 인센티브 ' + fmt(r.incentive) + '원';
      return '<div class="sim-row">' +
        '<div class="sim-row-head"><span class="who">' + r.aff.emoji + ' ' + esc(r.aff.name) + ' <span class="badge-aff">' + esc(r.aff.badge) + '</span></span><span class="amt">' + fmt(r.total) + '원</span></div>' +
        '<div class="bar"><i style="width:' + w + '%"></i></div>' +
        '<small>' + sub + ' · ' + esc(r.aff.caution) + '</small>' +
      '</div>';
    }).join('');
    $('#simChart').innerHTML = chart;

    var herego = rows.filter(function (r) { return r.aff.id === 'herego'; })[0];
    $('#simInsight').innerHTML = '같은 예약 <b>' + bookings.toFixed(1) + '건</b>을 모두 보문채 직거래로 받으면 숙박 매출 전액 <b>' + fmt(gross) + '원</b>(수수료 0%). 같은 예약이 여기어때 제휴로 성사됐다면 수수료는 <b>' + fmt(herego ? herego.total : 0) + '원</b>입니다. 직거래 비중을 높일수록 수수료 0%의 혜택이 커집니다.' +
      (gross > 0 ? ' <br>→ 여기어때 6% 기준 수수료만 ' + fmt(herego ? herego.base : 0) + '원 차이.' : '');
  }

  function renderAffTable() {
    $('#affTableBody').innerHTML = D.affiliates.map(function (a) {
      return '<tr class="' + (a.id === 'direct' ? 'direct' : '') + '">' +
        '<td class="name">' + a.emoji + ' ' + esc(a.name) + '</td>' +
        '<td class="rate">' + esc(a.rateLabel) + '</td>' +
        '<td>' + esc(a.difficulty) + '</td>' +
        '<td>' + esc(a.cookie) + '</td>' +
        '<td>' + esc(a.minPayout) + '</td>' +
        '<td>' + esc(a.caution) + (a.incentive && a.incentive !== '없음' ? '<br><span style="color:#b45309;font-weight:700">인센티브: ' + esc(a.incentive) + '</span>' : '') + '</td>' +
      '</tr>';
    }).join('');
  }

  /* ============================================================
     SELECT FILLING + EVENTS + INIT
     ============================================================ */
  function fillOptions(sel, items, valKey, labelFn, selected) {
    sel.innerHTML = items.map(function (it) {
      return '<option value="' + escAttr(it[valKey]) + '"' + (String(it[valKey]) === String(selected) ? ' selected' : '') + '>' + esc(labelFn(it)) + '</option>';
    }).join('');
  }

  function fillSelects() {
    fillOptions($('#kwRegion'), D.regions.filter(function (r) { return r.id !== 'all'; }), 'id', function (r) { return r.label; }, 'gyeongju');
    fillOptions($('#kwTheme'), D.themes.filter(function (t) { return t.id !== 'all'; }), 'id', function (t) { return t.label; }, 'fire');
    fillOptions($('#kwSeason'), D.seasons, 'id', function (s) { return s.label; }, seasonNowId());
    fillOptions($('#kwAudience'), D.audiences, 'id', function (a) { return a.label; }, 'family');
    fillOptions($('#stRegion'), D.regions.filter(function (r) { return r.id !== 'all'; }), 'id', function (r) { return r.label; }, 'gyeongju');
    fillOptions($('#stProvider'), D.affiliates, 'id', function (a) { return a.name + ' · ' + a.badge; }, 'direct');
  }

  function bindEvents() {
    /* top nav + bottom nav tabs */
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!(t instanceof Element)) return;

      var tabBtn = t.closest('[data-tab]');
      if (tabBtn) { switchTab(tabBtn.getAttribute('data-tab')); return; }

      var camp = t.closest('[data-campaign]');
      if (camp) { launchCampaignById(camp.getAttribute('data-campaign')); return; }

      var rf = t.closest('[data-filter-region]');
      if (rf) { setFilter('region', rf.getAttribute('data-filter-region')); return; }

      var tf = t.closest('[data-filter-theme]');
      if (tf) { setFilter('theme', tf.getAttribute('data-filter-theme')); return; }

      var quick = t.closest('[data-quick]');
      if (quick) { heroSearch(quick.getAttribute('data-quick'), true); return; }

      var demo = t.closest('[data-demo-link]');
      if (demo) { demoLinkClick(demo.getAttribute('data-demo-link')); return; }

      var top = t.closest('[data-top-term]');
      if (top) { launchCampaignFromTerm(top.getAttribute('data-top-term'), top.getAttribute('data-top-region') || null, top.getAttribute('data-top-theme') || null); return; }

      var rise = t.closest('[data-rise-term]');
      if (rise) { launchCampaignFromTerm(rise.getAttribute('data-rise-term'), null, rise.getAttribute('data-rise-theme') || null); return; }

      var heat = t.closest('[data-heat-region]');
      if (heat) { launchCampaignFromTerm(regionLabelOf(heat.getAttribute('data-heat-region')) + ' ' + themeLabelOf(heat.getAttribute('data-heat-theme')) + ' 숙소', heat.getAttribute('data-heat-region'), heat.getAttribute('data-heat-theme')); return; }

      var ckw = t.closest('[data-copy-kw]');
      if (ckw) { copyKw(ckw.getAttribute('data-copy-kw')); return; }

      var otab = t.closest('.otab');
      if (otab) { setChannel(otab.getAttribute('data-ch')); return; }

      var lhEdit = t.closest('[data-link-edit]');
      if (lhEdit) { e.preventDefault(); openLinkModal(findLink(lhEdit.getAttribute('data-link-edit'))); return; }

      var lhDel = t.closest('[data-link-del]');
      if (lhDel) { e.preventDefault(); deleteLink(lhDel.getAttribute('data-link-del')); return; }

      var lhOpen = t.closest('[data-link-open]');
      if (lhOpen) { trackLinkOpen(lhOpen.getAttribute('data-link-open')); return; }

      var pinA = t.closest('a[data-pin-link]');
      if (pinA) { trackPinnedClick(pinA.getAttribute('data-pin-link')); return; }

      var lhPin = t.closest('a[data-lh-pin]');
      if (lhPin) { trackPinnedClick(lhPin.getAttribute('data-lh-pin')); return; }

      var pinSub = t.closest('a[data-pin-sub]');
      if (pinSub) { trackPinnedClick(pinSub.getAttribute('data-pin-sub')); return; }

      var openLh = t.closest('[data-open-linkhub]');
      if (openLh) { switchTab('linkhub'); return; }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && hasOpenModal()) { closeModal(); return; }
      if ((e.key === 'Enter' || e.key === ' ') && e.target instanceof Element && e.target.matches('[data-top-term]')) {
        e.preventDefault();
        e.target.click();
      }
    });

    /* modal close */
    $('#modalClose').addEventListener('click', closeModal);
    $('#ssModal').addEventListener('click', function (e) { if (e.target === $('#ssModal')) closeModal(); });

    /* home */
    $('#homeSearchForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = ($('#homeSearchInput').value || '').trim();
      if (!v) {
        state.filters.q = ''; state.filters.region = 'all'; state.filters.theme = 'all';
        renderFilters(); renderStays();
        toast('검색 필터를 초기화했어요');
        return;
      }
      heroSearch(v, false);
    });

    /* radar */
    $('#radarSearchForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var input = $('#radarSearchInput');
      var term = (input.value || '').trim();
      if (!term) { toast('검색어를 입력해 주세요'); return; }
      var rid = inferRegion(term), tid = inferTheme(term);
      A.trackQuery(term, { source: 'radar-search', region: rid, theme: tid });
      input.value = '';
      renderRadar();
      toast('📡 "' + term + '" 수요를 캡처했어요');
    });
    $('#radarIncludeSeed').addEventListener('change', function () {
      state.includeSeed = this.checked;
      renderRadar();
    });
    $('#radarResetBtn').addEventListener('click', function () {
      A.reset();
      renderRadar();
      toast('실측 기록을 초기화했어요 (예시 기준선은 유지)');
    });

    /* keywords */
    $('#kwGenerate').addEventListener('click', function () { kwGenerate({ track: true }); });

    /* studio */
    $('#studioForm').addEventListener('submit', function (e) {
      e.preventDefault();
      generateStudio({ track: true });
      toast('⚡ 5채널 팩을 생성했어요 — 탭을 눌러 채널별로 복사·저장하세요');
    });
    $('#stReset').addEventListener('click', function () {
      $('#stName').value = '경주 보문채펜션';
      $('#stRegion').value = 'gyeongju';
      $('#stPoints').value = '사계절 실내 숯불 바베큐(4인 30,000원) · 무료 불멍 18~22시 · 복층형 최대 6인';
      $('#stPrice').value = '평일 원룸형 99,000원~';
      $('#stLink').value = 'https://www.bookingplay.co.kr/booking/1/1911';
      $('#stProvider').value = 'direct';
      $('#stLang').value = 'ko';
      $('#stTitle').value = '경주 불멍 펜션 평일 99,000원~ 실화?';
      $('#stAiCheck').checked = true;
      state.studio.campaign = null;
      renderCampaignBar();
      generateStudio({ track: false });
      toast('입력값을 초기화했어요');
    });
    $('#stLang').addEventListener('change', function () {
      if (state.studio.pack) generateStudio({ track: false });
    });
    ['stTitle', 'stScript', 'stProvider', 'stName', 'stRegion', 'stPoints', 'stAiCheck'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', analyzeContent);
        el.addEventListener('change', analyzeContent);
        if (id === 'stScript') el.addEventListener('input', autoGrowScript);
      }
    });
    $('#safeRewriteBtn').addEventListener('click', safeRewrite);

    $('#copyChannel').addEventListener('click', function () {
      if (!state.studio.pack) { toast('먼저 5채널 팩을 생성해 주세요'); return; }
      copyText(getChannelText(state.studio.channel), '📋 ' + state.studio.pack.channels[state.studio.channel].label + ' 내용을 복사했어요');
    });
    $('#copyAll').addEventListener('click', function () {
      if (!state.studio.pack) { toast('먼저 5채널 팩을 생성해 주세요'); return; }
      copyText(getAllChannelsText(), '📋 5채널 전체를 복사했어요');
    });
    $('#dlChannelMd').addEventListener('click', function () {
      if (!state.studio.pack) return;
      var nm = slug(state.studio.input ? state.studio.input.name : 'stayshorts');
      download('stayshorts_' + nm + '_ch' + state.studio.channel + '.md', '# 스테이쇼츠 · ' + state.studio.pack.channels[state.studio.channel].label + '\n\n' + getChannelText(state.studio.channel) + '\n', 'text/markdown');
      toast('⬇ .md 파일을 내려받았어요');
    });
    $('#dlChannelTxt').addEventListener('click', function () {
      if (!state.studio.pack) return;
      var nm = slug(state.studio.input ? state.studio.input.name : 'stayshorts');
      download('stayshorts_' + nm + '_ch' + state.studio.channel + '.txt', getChannelText(state.studio.channel) + '\n', 'text/plain');
      toast('⬇ .txt 파일을 내려받았어요');
    });
    $('#dlAllMd').addEventListener('click', function () {
      if (!state.studio.pack) return;
      var nm = slug(state.studio.input ? state.studio.input.name : 'stayshorts');
      download('stayshorts_' + nm + '_5ch.md', '# 스테이쇼츠 (StayShorts) — 5채널 동시 생성팩\n\n' + getAllChannelsText() + '\n', 'text/markdown');
      toast('⬇ 5채널 .md 파일을 내려받았어요');
    });

    $('#campaignRegisterBtn').addEventListener('click', campaignRegister);
    $('#campaignGoLinkhub').addEventListener('click', function () { switchTab('linkhub'); });

    /* linkhub */
    $('#addLinkBtn').addEventListener('click', function () { openLinkModal(null); });
    $('#visitorModeToggle').addEventListener('change', function () {
      state.visitor = this.checked;
      $('#panel-linkhub').classList.toggle('visitor-mode', state.visitor);
      toast(state.visitor ? '👀 방문자 화면 미리보기로 전환했어요' : '✎ 편집 화면으로 돌아왔어요');
    });

    /* simulator */
    syncSimField('simViews', 'simViewsNum', 'simViewsOut', function (v) { return fmt(v); });
    syncSimField('simCtr', 'simCtrNum', 'simCtrOut', function (v) { return v + '%'; });
    syncSimField('simCvr', 'simCvrNum', 'simCvrOut', function (v) { return v.toFixed(1) + '%'; });
    syncSimField('simPrice', 'simPriceNum', 'simPriceOut', function (v) { return fmt(v) + '원'; });

    /* analytics live updates */
    A.subscribe(function () {
      if (state.tab === 'radar') renderRadar();
    });

    /* browser history / hash */
    window.addEventListener('popstate', function () {
      var id = (location.hash || '').replace('#', '');
      if (TAB_IDS.indexOf(id) >= 0) switchTab(id, { record: false, url: false });
    });
  }

  function init() {
    fillSelects();
    loadLinks();
    renderPinned();
    renderFilters();
    renderStays();
    renderHeroQuick();
    renderAffTable();
    renderLinkHub();
    renderSim();
    renderRadar();

    $('#kwRegion').value = 'gyeongju';
    $('#kwTheme').value = 'fire';
    $('#kwSeason').value = seasonNowId();
    $('#kwAudience').value = 'family';
    kwGenerate({ track: false, silent: true });

    generateStudio({ track: false });

    bindEvents();

    var hash = (location.hash || '').replace('#', '');
    if (TAB_IDS.indexOf(hash) >= 0 && hash !== 'home') switchTab(hash, { record: false, url: false });
    else { try { history.replaceState({ tab: 'home' }, '', '#home'); } catch (e) {} }

    /* service worker (prefix-isolated cache stayshorts-v1) */
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        try { navigator.serviceWorker.register('./sw.js').catch(function () {}); } catch (e) {}
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* 외부 제어용 핸들 (뒤로가기 버튼·검증 스크립트) */
  window.SSApp = {
    state: state,
    switchTab: switchTab,
    goBackTab: goBackTab,
    closeModal: closeModal,
    hasOpenModal: hasOpenModal,
    launchCampaignById: launchCampaignById,
    launchCampaignFromTerm: launchCampaignFromTerm,
    generateStudio: generateStudio,
    analyzeContent: analyzeContent,
    kwGenerate: kwGenerate,
    renderRadar: renderRadar,
    renderLinkHub: renderLinkHub,
    renderSim: renderSim,
    safeRewrite: safeRewrite,
    setChannel: setChannel,
    getChannelText: getChannelText,
    getAllChannelsText: getAllChannelsText,
    toast: toast
  };
})();
