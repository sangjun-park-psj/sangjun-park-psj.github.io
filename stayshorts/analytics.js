/* ============================================================
   스테이쇼츠 (StayShorts) — Demand Radar 수요 캡칭 어댑터 (analytics.js)
   ------------------------------------------------------------
   - v1.0 오픈 베타에서는 브라우저 localStorage에만 저장합니다(실측 기록).
   - 배포 시에는 같은 trackQuery / trackClick 호출이 그대로
     Firebase Firestore 컬렉션(stayshorts_queries / stayshorts_clicks)으로
     기록되도록 어댑터 계층(FIRESTORE_PLAN)을 분리해 두었습니다.
   - 데이터 구조는 Firestore 문서 형태(평평한 필드 + 누적 카운트)와 1:1입니다.
   ============================================================ */
(function () {
  'use strict';

  var STORAGE_KEY = 'stayshorts_analytics_v1';
  var MAX_EVENTS = 120;
  var listeners = [];
  var memState = null;

  /* ---------- 배포 시 Firestore 연결 지점 (오픈 베타에서는 비활성) ---------- */
  var FIRESTORE_PLAN = {
    enabled: false,                       // 배포 시 true + firebase 초기화
    collections: {
      queries: 'stayshorts_queries',      // 문서 ID = 검색어 slug
      clicks: 'stayshorts_clicks'         // 문서 ID = 검색어 slug (클릭 누적)
    },
    /* 배포 예시:
       import { getFirestore, doc, setDoc, increment, serverTimestamp } from 'firebase/firestore';
       const db = getFirestore(app);
       await setDoc(doc(db, 'stayshorts_queries', slug), {
         term: q.term, region: q.region || null, theme: q.theme || null,
         count: increment(1), lastSource: meta.source || 'unknown',
         updatedAt: serverTimestamp()
       }, { merge: true });
       await setDoc(doc(db, 'stayshorts_clicks', slug), {
         term: q.term, clicks: increment(1), updatedAt: serverTimestamp()
       }, { merge: true });
    */
    docId: function (kind, term) {
      return kind + '_' + slug(term);
    },
    payload: function (kind, record, meta) {
      return {
        term: record.term,
        region: record.region || null,
        theme: record.theme || null,
        source: (meta && meta.source) || 'unknown',
        count: record.count,
        clicks: record.clicks,
        betaSession: true,
        updatedAt: new Date().toISOString()
      };
    },
    write: function (kind, record, meta) {
      // 오픈 베타: 네트워크 호출 없음. Firestore 연동 시 firebase/firestore setDoc으로 교체.
      if (!FIRESTORE_PLAN.enabled) return Promise.resolve({ skipped: true });
      return Promise.resolve({ queued: true, kind: kind, id: FIRESTORE_PLAN.docId(kind, record.term), payload: FIRESTORE_PLAN.payload(kind, record, meta) });
    }
  };

  function slug(term) {
    return String(term).trim().toLowerCase().replace(/\s+/g, '-').replace(/[^\w\uac00-\ud7a3-]/g, '').slice(0, 60) || 'term';
  }

  function norm(term) {
    return String(term == null ? '' : term).replace(/\s+/g, ' ').trim();
  }

  function blankState() {
    return { v: 1, sessionId: 'ss-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7), queries: {}, events: [], startedAt: new Date().toISOString() };
  }

  function load() {
    if (memState) return memState;
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      if (parsed && parsed.v === 1 && parsed.queries) {
        memState = parsed;
        if (!memState.events) memState.events = [];
        if (!memState.sessionId) memState.sessionId = blankState().sessionId;
        return memState;
      }
    } catch (e) { /* 저장소 접근 불가 시 메모리 상태만 사용 */ }
    memState = blankState();
    return memState;
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(memState)); } catch (e) {}
  }

  function emit(type, detail) {
    var info = Object.assign({ type: type }, detail || {});
    try { window.dispatchEvent(new CustomEvent('stayshorts:analytics', { detail: info })); } catch (e) {}
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](info); } catch (e) {}
    }
  }

  function pushEvent(ev) {
    memState.events.push(ev);
    if (memState.events.length > MAX_EVENTS) memState.events = memState.events.slice(-MAX_EVENTS);
  }

  /* ---------- 기록 ---------- */
  function trackQuery(term, meta) {
    term = norm(term);
    if (!term) return null;
    meta = meta || {};
    var st = load();
    var key = term.toLowerCase();
    var q = st.queries[key];
    if (!q) {
      q = st.queries[key] = { term: term, count: 0, clicks: 0, region: meta.region || null, theme: meta.theme || null, sources: {}, firstAt: new Date().toISOString(), lastAt: null };
    }
    q.count += 1;
    if (meta.region && !q.region) q.region = meta.region;
    if (meta.theme && !q.theme) q.theme = meta.theme;
    var src = meta.source || 'unknown';
    q.sources[src] = (q.sources[src] || 0) + 1;
    q.lastAt = new Date().toISOString();
    pushEvent({ id: 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), type: 'query', term: q.term, region: q.region, theme: q.theme, source: src, at: q.lastAt });
    save();
    FIRESTORE_PLAN.write('queries', q, meta);
    emit('query', { term: q.term, region: q.region, theme: q.theme, source: src });
    return q;
  }

  function trackClick(term, meta) {
    term = norm(term);
    if (!term) return null;
    meta = meta || {};
    var st = load();
    var key = term.toLowerCase();
    var q = st.queries[key];
    if (!q) {
      q = st.queries[key] = { term: term, count: 0, clicks: 0, region: meta.region || null, theme: meta.theme || null, sources: {}, firstAt: new Date().toISOString(), lastAt: null };
    }
    q.clicks += 1;
    if (meta.region && !q.region) q.region = meta.region;
    if (meta.theme && !q.theme) q.theme = meta.theme;
    var src = meta.source || 'linkhub-click';
    q.sources[src] = (q.sources[src] || 0) + 1;
    q.lastAt = new Date().toISOString();
    pushEvent({ id: 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), type: 'click', term: q.term, region: q.region, theme: q.theme, source: src, at: q.lastAt });
    save();
    FIRESTORE_PLAN.write('clicks', q, meta);
    emit('click', { term: q.term, region: q.region, theme: q.theme, source: src });
    return q;
  }

  /* ---------- 조회 (예시 기준선 + 실측 기록 합산) ---------- */
  function seed() {
    var d = (window.SS_DATA && window.SS_DATA.seedDemand) || { queries: [], regions: {}, themes: {}, heatmap: {}, rising: [] };
    return d;
  }

  function regionLabel(id) {
    var list = (window.SS_DATA && window.SS_DATA.regions) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i].label;
    return id || '기타';
  }

  function themeLabel(id) {
    var list = (window.SS_DATA && window.SS_DATA.themes) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i].label;
    return id || '기타';
  }

  function getTopQueries(limit, includeSeed) {
    if (includeSeed === undefined) includeSeed = true;
    limit = limit || 10;
    var st = load();
    var sd = seed();
    var rows = [];
    var seen = {};

    function actualOf(term) {
      var q = st.queries[String(term).toLowerCase()];
      return q ? q : null;
    }

    if (includeSeed) {
      for (var i = 0; i < sd.queries.length; i++) {
        var s = sd.queries[i];
        var a = actualOf(s.term);
        seen[s.term.toLowerCase()] = true;
        rows.push({
          term: s.term,
          region: s.region || (a && a.region) || null,
          theme: s.theme || (a && a.theme) || null,
          seedCount: s.count, seedClicks: s.clicks || 0,
          actualCount: a ? a.count : 0,
          actualClicks: a ? a.clicks : 0,
          total: s.count + (a ? a.count : 0),
          clicks: (s.clicks || 0) + (a ? a.clicks : 0),
          hasActual: !!(a && a.count > 0),
          isSeed: true
        });
      }
    }
    Object.keys(st.queries).forEach(function (k) {
      if (seen[k]) return;
      var a = st.queries[k];
      rows.push({
        term: a.term, region: a.region || null, theme: a.theme || null,
        seedCount: 0, seedClicks: 0, actualCount: a.count, actualClicks: a.clicks,
        total: a.count, clicks: a.clicks, hasActual: a.count > 0, isSeed: false
      });
    });
    if (!includeSeed) rows = rows.filter(function (r) { return r.hasActual; });
    rows.sort(function (x, y) { return (y.total - x.total) || (y.clicks - x.clicks) || x.term.localeCompare(y.term); });
    return rows.slice(0, limit);
  }

  function actualThemeCounts() {
    var st = load();
    var out = {};
    Object.keys(st.queries).forEach(function (k) {
      var q = st.queries[k];
      if (q.theme) out[q.theme] = (out[q.theme] || 0) + q.count;
    });
    return out;
  }

  function actualRegionCounts() {
    var st = load();
    var out = {};
    Object.keys(st.queries).forEach(function (k) {
      var q = st.queries[k];
      if (q.region) out[q.region] = (out[q.region] || 0) + q.count;
    });
    return out;
  }

  function getRegionDemand(includeSeed) {
    if (includeSeed === undefined) includeSeed = true;
    var sd = seed();
    var actual = actualRegionCounts();
    var ids = ['gyeongju', 'pohang', 'jeju', 'gangneung', 'yeosu', 'busan'];
    var rows = ids.map(function (id) {
      var s = includeSeed ? (sd.regions[id] || 0) : 0;
      var a = actual[id] || 0;
      return { id: id, label: regionLabel(id), seedCount: s, actualCount: a, total: s + a };
    });
    rows.sort(function (x, y) { return y.total - x.total; });
    return rows;
  }

  function getThemeDemand(includeSeed) {
    if (includeSeed === undefined) includeSeed = true;
    var sd = seed();
    var actual = actualThemeCounts();
    var ids = ['fire', 'family', 'ocean', 'pool', 'value'];
    return ids.map(function (id) {
      var s = includeSeed ? (sd.themes[id] || 0) : 0;
      var a = actual[id] || 0;
      return { id: id, label: themeLabel(id), seedCount: s, actualCount: a, total: s + a };
    }).sort(function (x, y) { return y.total - x.total; });
  }

  function getHeatmap(includeSeed) {
    if (includeSeed === undefined) includeSeed = true;
    var st = load();
    var sd = seed();
    var regions = ['gyeongju', 'pohang', 'jeju', 'gangneung', 'yeosu', 'busan'];
    var themes = ['fire', 'family', 'ocean', 'pool', 'value'];
    var actual = {};
    Object.keys(st.queries).forEach(function (k) {
      var q = st.queries[k];
      if (!q.region || !q.theme) return;
      actual[q.region] = actual[q.region] || {};
      actual[q.region][q.theme] = (actual[q.region][q.theme] || 0) + q.count;
    });
    var out = { regions: regions, themes: themes, cells: {} };
    regions.forEach(function (r) {
      out.cells[r] = {};
      themes.forEach(function (t) {
        var s = includeSeed ? ((sd.heatmap[r] && sd.heatmap[r][t]) || 0) : 0;
        var a = (actual[r] && actual[r][t]) || 0;
        out.cells[r][t] = { seed: s, actual: a, total: s + a };
      });
    });
    return out;
  }

  function getRising(includeSeed) {
    if (includeSeed === undefined) includeSeed = true;
    var sd = seed();
    var actual = actualThemeCounts();
    var actualChips = Object.keys(actual).filter(function (id) { return actual[id] > 0; })
      .map(function (id) { return { label: themeLabel(id), delta: '실측 ' + actual[id] + '건', themeId: id, actual: true }; })
      .sort(function (a, b) { return actual[b.themeId] - actual[a.themeId]; });
    var seedChips = includeSeed ? (sd.rising || []) : [];
    return { actual: actualChips, seed: seedChips };
  }

  function getStats() {
    var st = load();
    var terms = Object.keys(st.queries);
    var total = 0, clicks = 0;
    terms.forEach(function (k) { total += st.queries[k].count; clicks += st.queries[k].clicks; });
    var top = null;
    terms.forEach(function (k) { if (!top || st.queries[k].count > top.count) top = st.queries[k]; });
    return {
      actualCaptures: total,
      actualClicks: clicks,
      uniqueTerms: terms.length,
      events: st.events.length,
      topTerm: top ? top.term : null,
      sessionId: st.sessionId
    };
  }

  function getRecentEvents(limit) {
    var st = load();
    return st.events.slice(-1 * (limit || 8)).reverse();
  }

  function reset() {
    memState = blankState();
    save();
    emit('reset', {});
  }

  function subscribe(fn) {
    listeners.push(fn);
    return function () { listeners = listeners.filter(function (f) { return f !== fn; }); };
  }

  window.SSAnalytics = {
    trackQuery: trackQuery,
    trackClick: trackClick,
    getTopQueries: getTopQueries,
    getRegionDemand: getRegionDemand,
    getThemeDemand: getThemeDemand,
    getHeatmap: getHeatmap,
    getRising: getRising,
    getStats: getStats,
    getRecentEvents: getRecentEvents,
    subscribe: subscribe,
    reset: reset,
    regionLabel: regionLabel,
    themeLabel: themeLabel,
    FIRESTORE_PLAN: FIRESTORE_PLAN,
    STORAGE_KEY: STORAGE_KEY
  };
})();
