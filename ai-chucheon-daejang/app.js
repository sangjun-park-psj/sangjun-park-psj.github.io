/* ============================================================
   AI추천대장 — 앱 로직 (v0.6 · 4단계 누수 진단 & 후기 QR 세팅팩 추가)
   - 무료 AI 추천 진단: 질문 30개 발굴 → 답변 붙여넣기 → 규칙 기반 판독 → AI 추천 지수
   - 콘텐츠 공장: FAQ형 · 비교형 · 답변 페이지형 + JSON-LD + llms.txt
   - AI 운영팀: 30일 작전판(localStorage 체크) + 대장 보고서 샘플
   - 호스팅 대시보드: 데모 데이터 시각화 + 요금제(가안)
   ※ 외부 API 호출 없음. 모든 판독은 이 브라우저 안에서 규칙 기반으로 처리합니다.
   ============================================================ */
(function () {
  'use strict';

  var AID = window.AID;
  var HAS_OWN = Object.prototype.hasOwnProperty;

  /* ---------- localStorage 키 ---------- */
  var K_PROFILE = 'aid_profile_v1';
  var K_QUESTIONS = 'aid_questions_v1';
  var K_REPORT = 'aid_report_v1';
  var K_ANS = 'aid_ans_';
  var K_PLAN = 'aid_plan_';
  var K_FQ = 'aid_factory_q_v1';
  var K_FT = 'aid_factory_type_v1';
  var K_LP = 'aid_lp_';          /* 지역 프로필 점검 — 항목별 체크 상태 */
  var K_LPBIZ = 'aid_lp_biz_v1'; /* 마지막으로 보던 사업장 탭 */

  var state = {
    profile: null,
    questions: [],
    report: null,
    answers: {},
    diagStep: 0,
    factoryType: 'faq',
    factoryQ: '',
    draft: null,
    qFilter: 'all',
    autoGen: false,
    planTasks: null,
    lpBiz: 'machomarine',
    pmFields: null,
    pmReport: null,
    lkBiz: 'machomarine',  /* v0.6 4단계 누수 진단 — 사업장 */
    lkTab: 'check',        /* v0.6 — 하위 탭: check | map4 | qr */
    lkQr: null             /* v0.6 — 후기 QR 안내문 입력값 */
  };

  /* ---------- 작은 도우미 ---------- */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function lsGet(k, def) {
    try { var v = localStorage.getItem(k); return v === null ? def : v; } catch (e) { return def; }
  }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function lsJSON(k, def) {
    try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; }
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function compact(s) { return String(s || '').replace(/\s+/g, '').toLowerCase(); }
  function clip(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

  var toastTimer = 0;
  function toast(msg) {
    var t = $('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  function copyText(text) {
    return new Promise(function (resolve) {
      function legacy() {
        try {
          var ta = document.createElement('textarea');
          ta.value = text; ta.setAttribute('readonly', '');
          ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
          document.body.appendChild(ta); ta.focus(); ta.select(); ta.setSelectionRange(0, text.length);
          var ok = document.execCommand('copy');
          document.body.removeChild(ta);
          resolve(ok);
        } catch (e) { resolve(false); }
      }
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () { resolve(true); }, legacy);
        } else legacy();
      } catch (e) { legacy(); }
    });
  }

  /* ============================================================
     질문 생성 — 업종 템플릿 + 지역·상황·예산·강점·경쟁사 조합
     ============================================================ */
  function buildQuestions(p) {
    var ind = AID.industryOf(p.industry);
    var r = p.region;
    var noun = (p.detail || ind.noun);
    var st = p.strengths || [];
    var comps = p.competitors || [];
    var sits = ind.situations, at = ind.attrs;
    var qs = [], seen = {};

    function add(text, type, weight) {
      text = String(text || '').replace(/\s+/g, ' ').trim();
      if (!text || seen[text] || qs.length >= 30) return;
      seen[text] = 1;
      qs.push({ id: 'q' + pad2(qs.length + 1), text: text, type: type, weight: weight });
    }

    /* A. 지역 발견형 (8) */
    add(r + ' ' + noun + ' 추천해줘', 'discovery', 1.3);
    add(r + ' ' + noun + ' 어디가 좋아?', 'discovery', 1.2);
    add(r + ' ' + noun + ' 순위 TOP 5 알려줘', 'discovery', 1.2);
    add(r + ' ' + noun + ' 후기 좋은 곳 추천해줘', 'discovery', 1.2);
    add(r + ' ' + noun + ' 가성비 좋은 곳 알려줘', 'discovery', 1.0);
    add(r + ' ' + noun + ' 주차 편한 곳 추천', 'discovery', 1.0);
    add(r + ' ' + noun + ' 예약·운영시간 알려줘', 'discovery', 1.0);
    add(r + ' ' + noun + ' 잘하는 곳 추천해줘', 'discovery', 1.1);

    /* B. 상황·조건·예산형 (7~8) */
    add(r + ' ' + noun + ' ' + sits[0] + ' 가기 좋은 곳', 'situation', 1.0);
    add(r + ' ' + noun + ' ' + sits[1] + ' 추천', 'situation', 1.0);
    add(r + ' ' + noun + ' ' + sits[2] + '에 어디가 좋아?', 'situation', 0.9);
    add(r + ' ' + noun + ' ' + sits[3] + ' 가능한 곳', 'situation', 0.9);
    add(r + ' ' + noun + ' ' + ind.budget + ' 예산이면 어디가 좋아?', 'situation', 0.9);
    add(r + ' ' + at[0] + ' 좋은 ' + noun, 'situation', 1.0);
    add(r + ' ' + at[0] + ' ' + at[1] + ' 좋은 ' + noun + ' 추천', 'situation', 0.9);
    if (st[0]) add(r + ' ' + st[0] + ' 잘하는 ' + noun, 'situation', 1.0);

    /* C. 브랜드·비교형 (4~7) */
    add(p.name + ' 어때?', 'brand', 1.2);
    add(p.name + ' 후기 알려줘', 'brand', 1.1);
    add(p.name + ' 위치·이용 방법 알려줘', 'brand', 0.9);
    add(p.name + ' 장점이 뭐야?', 'brand', 0.9);
    if (comps.length) {
      add(p.name + '와 ' + comps[0] + ' 비교해줘', 'compare', 1.1);
      add(comps[0] + ' 말고 ' + r + ' 다른 ' + noun + ' 추천해줘', 'compare', 1.0);
      add(p.name + ' vs ' + comps[0] + ' 어디가 나아?', 'compare', 1.0);
    } else {
      add(p.name + ' vs ' + r + ' 다른 ' + noun + ' 비교해줘', 'compare', 0.9);
    }

    /* D. 업종 특화형 (6) */
    ind.specific.forEach(function (t) {
      add(t.replace(/\{r\}/g, r).replace(/\{noun\}/g, noun), 'specific', 1.0);
    });

    return qs;
  }

  function findQ(qid) {
    for (var i = 0; i < state.questions.length; i++) if (state.questions[i].id === qid) return state.questions[i];
    return null;
  }
  function findPlatform(key) {
    for (var i = 0; i < AID.PLATFORMS.length; i++) if (AID.PLATFORMS[i].key === key) return AID.PLATFORMS[i];
    return null;
  }

  /* ============================================================
     답변 판독 (규칙 기반 파서)
     ============================================================ */
  var URL_RE = /https?:\/\/[^\s)\]}>"'<,]+/g;

  function hostOf(url) {
    try { return new URL(url).hostname.replace(/^www\./i, '').toLowerCase(); } catch (e) { return ''; }
  }
  function siteHost(site) {
    if (!site) return '';
    var s = String(site).trim();
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    return hostOf(s);
  }
  function normalizeSite(site) {
    if (!site) return '';
    var s = String(site).trim();
    if (!s) return '';
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    return s;
  }

  var SOURCE_HINTS = [
    { re: /네이버\s*블로그|blog\.naver/i, label: '네이버 블로그' },
    { re: /네이버\s*플레이스|place\.naver|네이버\s*지도/i, label: '네이버 플레이스' },
    { re: /네이버\s*카페|cafe\.naver/i, label: '네이버 카페' },
    { re: /티스토리|tistory/i, label: '티스토리' },
    { re: /인스타그램|instagram/i, label: '인스타그램' },
    { re: /유튜브|youtube/i, label: '유튜브' },
    { re: /카카오\s*맵|kakaomap|kakao\.com\/map/i, label: '카카오맵' },
    { re: /구글\s*지도|구글\s*맵|google\.[a-z.]+\/maps/i, label: '구글 지도' },
    { re: /야놀자|여기어때|에어비앤비|airbnb/i, label: '숙박 예약 플랫폼' },
    { re: /쿠팡|coupang/i, label: '쿠팡' },
    { re: /디시인사이드|클리앙|레딧|reddit/i, label: '커뮤니티' }
  ];

  function extractSources(text) {
    var out = [], seen = {};
    function push(label, url) {
      var key = (label + '|' + (url || '')).toLowerCase();
      if (!label || seen[key] || out.length >= 6) return;
      seen[key] = 1;
      out.push({ label: label, url: url || '' });
    }
    var m, re = new RegExp(URL_RE.source, 'g');
    while ((m = re.exec(text)) !== null) {
      var u = m[0].replace(/[.,;:]+$/, '');
      var h = hostOf(u);
      if (h) push(h, u);
    }
    SOURCE_HINTS.forEach(function (s) { if (s.re.test(text)) push(s.label, ''); });
    return out;
  }

  function detectRank(text, nameCompact) {
    var lines = text.split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
    function hasName(s) { return compact(s).indexOf(nameCompact) >= 0; }
    var i, j;

    /* ① 줄머리 번호 목록: 1. / 1) / ① / - • */
    var numbered = [];
    for (i = 0; i < lines.length; i++) {
      var m = lines[i].match(/^(?:(\d{1,2})[.)]\s*|(\d{1,2})\s+(?=\S)|([①②③④⑤⑥⑦⑧⑨⑩])\s*)/);
      if (m) {
        var num = m[1] ? parseInt(m[1], 10) : (m[2] ? parseInt(m[2], 10) : ('①②③④⑤⑥⑦⑧⑨⑩'.indexOf(m[3]) + 1));
        if (num >= 1 && num <= 10) numbered.push({ num: num, line: lines[i] });
      }
    }
    if (numbered.length >= 2) {
      for (i = 0; i < numbered.length; i++) if (hasName(numbered[i].line)) return numbered[i].num;
    }

    /* ② 불릿 목록 */
    var bullets = lines.filter(function (l) { return /^[-*•·]\s+/.test(l); });
    if (bullets.length >= 2) {
      for (i = 0; i < bullets.length; i++) if (hasName(bullets[i])) return i + 1;
    }

    /* ③ 마크다운 표: | 1 | 이름 | ... */
    for (i = 0; i < lines.length; i++) {
      if (lines[i].charAt(0) !== '|' || !hasName(lines[i])) continue;
      var cells = lines[i].split('|');
      for (j = 0; j < cells.length; j++) {
        var c = cells[j].trim();
        if (/^\d{1,2}$/.test(c)) { var n2 = parseInt(c, 10); if (n2 >= 1 && n2 <= 10) return n2; }
        if (/^[①-⑩]$/.test(c)) return '①②③④⑤⑥⑦⑧⑨⑩'.indexOf(c) + 1;
      }
    }

    /* ④ 한 문단 안의 인라인 번호: "1. ... 2. ... 3. ..." */
    var idx = [];
    var ire = /(?:^|\s)(\d{1,2})[.)]\s+/g, im;
    while ((im = ire.exec(text)) !== null) idx.push({ num: parseInt(im[1], 10), start: im.index, end: im.index + im[0].length });
    if (idx.length >= 2) {
      for (i = 0; i < idx.length; i++) {
        if (idx[i].num < 1 || idx[i].num > 10) continue;
        var segEnd = (i + 1 < idx.length) ? idx[i + 1].start : text.length;
        var seg = text.slice(idx[i].start, segEnd);
        if (hasName(seg)) return idx[i].num;
      }
    }
    return null;
  }

  function parseAnswer(text, p) {
    var t = String(text || '');
    var nameC = compact(p.name);
    var mentioned = !!nameC && compact(t).indexOf(nameC) >= 0;
    var rank = mentioned ? detectRank(t, nameC) : null;

    var sources = extractSources(t);
    var own = siteHost(p.site);
    var ownCited = false;
    if (own) {
      if (compact(t).indexOf(own.replace(/\s+/g, '')) >= 0) ownCited = true;
      for (var i = 0; i < sources.length; i++) {
        if (sources[i].url && hostOf(sources[i].url).indexOf(own) >= 0) { ownCited = true; break; }
      }
    }
    var compHits = [];
    (p.competitors || []).forEach(function (c) {
      var cc = compact(c);
      if (cc.length >= 2 && compact(t).indexOf(cc) >= 0) compHits.push(c);
    });

    /* 점수: 언급 45 + 순위 최대 40 + 자사 출처 인용 15 = 최대 100 */
    var score = 0;
    if (mentioned) {
      score += 45;
      if (rank === 1) score += 40;
      else if (rank === 2) score += 32;
      else if (rank === 3) score += 26;
      else if (rank && rank <= 5) score += 18;
      else if (rank) score += 10;
      else score += 8;
      if (ownCited) score += 15;
    } else if (ownCited) {
      score += 10;
    }
    score = Math.max(0, Math.min(100, score));

    return {
      mentioned: mentioned, rank: rank, score: score,
      sources: sources, competitors: compHits, ownCited: ownCited
    };
  }

  function statusOf(r) {
    if (!r.answered) return { badge: '미측정', cls: 'b-none', key: 'none' };
    if (!r.mentioned) return { badge: '미언급', cls: 'b-low', key: 'low' };
    if (r.rank === 1) return { badge: '1위', cls: 'b-good', key: 'good' };
    if (r.rank === 2 || r.rank === 3) return { badge: r.rank + '위', cls: 'b-good', key: 'good' };
    if (r.rank && r.rank <= 5) return { badge: r.rank + '위', cls: 'b-mid', key: 'mid' };
    if (r.rank) return { badge: r.rank + '위', cls: 'b-mid', key: 'mid' };
    return { badge: '언급(순위 불명)', cls: 'b-mid', key: 'mid' };
  }

  function gradeOf(score, answered) {
    if (!answered) return { cls: 'g-none', label: '측정 전', desc: '답변이 없어 점수를 계산할 수 없습니다. AI 답변을 붙여넣거나 예시 답변으로 시연해 보세요.' };
    if (score >= 85) return { cls: 'g-top', label: '최상위 추천', desc: 'AI가 우리를 먼저 부르는 단계입니다. 1위와 인용 출처를 유지하세요.' };
    if (score >= 70) return { cls: 'g-high', label: '상위 추천 진입', desc: '추천 목록 상위에 자주 등장합니다. 1위 질문을 늘리고 출처를 보강하세요.' };
    if (score >= 55) return { cls: 'g-mid', label: '추천 목록 중간', desc: '추천 목록에 들어갑니다. 부족 질문을 채우면 상위로 올라갈 수 있습니다.' };
    if (score >= 35) return { cls: 'g-mid', label: '가끔 언급', desc: '가끔 언급됩니다. 기본 정보·콘텐츠·출처를 함께 보강하세요.' };
    if (score > 0) return { cls: 'g-low', label: '추천 밖', desc: '아직 AI가 우리를 잘 모릅니다. 1주차 기본 정비부터 시작하세요.' };
    return { cls: 'g-low', label: '미언급', desc: '측정한 답변에서 우리 이름이 한 번도 나오지 않았습니다. 1주차 기본 정비부터 시작하세요.' };
  }

  /* ============================================================
     리포트 분석
     ============================================================ */
  function analyze(p, questions, answers) {
    var ind = AID.industryOf(p.industry);
    var total = questions.length;
    var results = [];
    var answered = 0, wSum = 0, sSum = 0, mentionCount = 0;
    var rankSum = 0, rankCnt = 0, compOnly = 0, noMention = 0, lowRank = 0, ownCitedCnt = 0, sourceCnt = 0;
    var compHits = {};
    var allText = '';

    questions.forEach(function (q) {
      var a = String(answers[q.id] || '').trim();
      var r = { qid: q.id, text: q.text, type: q.type, weight: q.weight, answered: !!a, score: null, mentioned: null, rank: null, sources: [], competitors: [], ownCited: false };
      if (a) {
        var pr = parseAnswer(a, p);
        r.mentioned = pr.mentioned; r.rank = pr.rank; r.score = pr.score;
        r.sources = pr.sources; r.competitors = pr.competitors; r.ownCited = pr.ownCited;
        answered++; wSum += q.weight; sSum += pr.score * q.weight;
        allText += ' ' + a;
        if (pr.mentioned) {
          mentionCount++;
          if (pr.rank) { rankSum += pr.rank; rankCnt++; }
          if (pr.rank === null || pr.rank >= 3) lowRank++;
          if (pr.ownCited) ownCitedCnt++;
        } else {
          noMention++;
          if (pr.competitors.length) compOnly++;
        }
        if (pr.sources.length) sourceCnt++;
        pr.competitors.forEach(function (c) { compHits[c] = (compHits[c] || 0) + 1; });
      }
      results.push(r);
    });

    var score = wSum > 0 ? Math.round(sSum / wSum) : 0;
    var grade = gradeOf(score, answered);
    var unans = total - answered;

    /* 부족한 질문 TOP 5: 답변 있는 것 중 점수 낮은 순 → 모자라면 미측정(가중치 높은 순) */
    var answeredWeak = results.filter(function (r) { return r.answered; }).slice();
    answeredWeak.sort(function (a, b) { return (a.score - b.score) || (b.weight - a.weight); });
    var unansWeak = results.filter(function (r) { return !r.answered; }).slice();
    unansWeak.sort(function (a, b) { return b.weight - a.weight; });
    var weak = answeredWeak.concat(unansWeak).slice(0, 5).map(function (r) {
      var why;
      if (!r.answered) why = '아직 측정하지 않은 질문 — 이번 주에 AI에게 물어보세요';
      else if (!r.mentioned) why = (r.competitors.length ? '경쟁사(' + r.competitors.join(', ') + ')만 언급 · 우리 이름 없음' : '우리 이름이 언급되지 않음') + ' · ' + r.score + '점';
      else if (r.rank === null) why = '언급은 됐지만 순위 불명 · ' + r.score + '점';
      else why = r.rank + '위 언급 · ' + r.score + '점 — 1~2위로 올리기';
      return { qid: r.qid, text: r.text, score: r.score, answered: r.answered, why: why };
    });

    /* 누락 원인 */
    var causes = [];
    var compNames = Object.keys(compHits).sort(function (a, b) { return compHits[b] - compHits[a]; });
    if (noMention > 0) causes.push('답변 <b>' + answered + '개</b> 중 <b>' + noMention + '개</b>에서 우리 이름이 아예 언급되지 않았습니다 — AI가 확인할 공식 정보(홈페이지·소개글·지도)가 부족합니다.');
    if (compOnly > 0) causes.push('<b>' + compOnly + '개</b> 질문에서는 경쟁사(' + esc(compNames.slice(0, 3).join(', ')) + ')가 대신 추천됐습니다 — 비교·차별 포인트 콘텐츠가 필요합니다.');
    if (!p.site) causes.push('홈페이지가 비어 있습니다 — AI가 찾을 공식 주소(URL)가 없습니다.');
    else if (ownCitedCnt === 0) causes.push('우리 홈페이지가 어떤 답변의 인용 출처에도 나오지 않았습니다 — 공식 주소를 글·구조화 데이터에 연결하세요.');
    if (mentionCount > 0 && lowRank > 0) causes.push('언급은 됐지만 <b>' + lowRank + '개</b> 질문은 3위 이하이거나 순위가 불명확합니다 — 1~2위로 올릴 FAQ·비교 글이 필요합니다.');
    var stMiss = (p.strengths || []).filter(function (s) { return compact(s) && compact(allText).indexOf(compact(s)) < 0; });
    if (stMiss.length) causes.push('강점 키워드(<b>' + esc(stMiss.join(', ')) + '</b>)가 어떤 답변에도 나오지 않았습니다 — 그대로 제목·본문에 쓰세요.');
    if (unans > 0) causes.push('아직 묻지 않은 질문이 <b>' + unans + '개</b> 있습니다 — 같은 질문으로 다시 측정해야 변화를 알 수 있습니다.');
    if (!causes.length) causes.push('뚜렷한 누락 원인이 없습니다. 상위 순위 유지와 인용 출처 확보에 집중하세요.');

    /* 개선 우선순위 1~5 */
    var noun = p.detail || ind.noun;
    var sList = p.strengths && p.strengths.length ? p.strengths.join(', ') : ind.attrs.slice(0, 2).join(', ');
    var w0 = weak[0] ? weak[0].text : (p.region + ' ' + noun + ' 추천해줘');
    var w1 = weak[1] ? weak[1].text : (p.region + ' ' + noun + ' 추천해줘');
    var w2 = weak[2] ? weak[2].text : (p.name + ' 후기 알려줘');
    var priorities = [
      {
        title: '기본 정보를 한 문장으로 통일',
        desc: p.name + ' — ' + p.region + ' ' + noun + '. ' + sList + '. 이 표현을 네이버 플레이스·구글 프로필·홈페이지에 똑같이 적어 주세요.' + (p.site ? '' : ' 공식 홈페이지(주소)부터 만들고 입력란에 넣으세요.')
      },
      {
        title: '부족 질문 TOP 3에 답하는 글 발행',
        desc: '「' + w0 + '」, 「' + w1 + '」, 「' + w2 + '」를 콘텐츠 공장에서 FAQ형·비교형으로 만들어 블로그·홈페이지에 올리세요.'
      },
      {
        title: '구조화 데이터 + llms.txt 설치',
        desc: '콘텐츠 공장에서 만든 JSON-LD(LocalBusiness·FAQPage)와 llms.txt를 홈페이지에 붙여 AI가 우리 정보를 읽기 쉽게 만드세요.'
      },
      compOnly > 0 ? {
        title: '경쟁사 대신 추천된 질문 공략',
        desc: '「' + (compNames[0] || '경쟁사') + '」가 언급된 질문에 비교표·차별점 글을 올리고, 같은 내용을 네이버 블로그·지도·인스타에 요약해 AI가 인용할 출처를 늘리세요.'
      } : {
        title: '공식 채널·인용 출처 연결',
        desc: '홈페이지·네이버 플레이스·지도·블로그가 같은 정보를 말하도록 연결하고, 글마다 공식 링크를 넣으세요.'
      },
      {
        title: '매주 같은 질문으로 재측정',
        desc: '같은 질문 ' + total + '개를 5개 AI에 다시 묻고 대시보드 추이로 변화를 확인하세요. 30일 작전판 4주차에 넣어 두었습니다.'
      }
    ];

    return {
      date: todayStr(),
      score: score, answered: answered, total: total,
      mentionCount: mentionCount, noMention: noMention, compOnly: compOnly, lowRank: lowRank,
      ownCitedCnt: ownCitedCnt, sourceCnt: sourceCnt, unans: unans,
      avgRank: rankCnt ? (Math.round((rankSum / rankCnt) * 10) / 10) : null,
      grade: grade, weak: weak, causes: causes, priorities: priorities, results: results,
      stMiss: stMiss
    };
  }

  /* ============================================================
     데모 답변 (시연용 가상 답변)
     ============================================================ */
  function buildDemoAnswers(p, questions) {
    var ind = AID.industryOf(p.industry);
    var noun = p.detail || ind.noun;
    var comps = p.competitors || [];
    var compA = comps[0] || ('가상의 경쟁 ' + noun + ' A');
    var compB = comps[1] || ('가상의 경쟁 ' + noun + ' B');
    var st = p.strengths || [];
    var s1 = st[0] || ind.attrs[0];
    var s2 = st[1] || ind.attrs[1];
    var s3 = st[2] || ind.attrs[2];
    var own = p.site || '';
    var out = {};
    var nDemo = Math.min(questions.length, 16);

    function pickComp() { return Math.random() < 0.5 ? compA : compB; }
    function otherComp(c) { return c === compA ? compB : compA; }

    for (var i = 0; i < nDemo; i++) {
      var q = questions[i];
      var k = i % 5;
      var t = '';
      if (k === 0) {
        /* 1위 언급 */
        t = p.region + ' ' + noun + ' 추천을 정리하면 다음과 같습니다.\n\n' +
          '1. ' + p.name + ' — ' + s1 + ', ' + s2 + '이(가) 강점인 ' + p.region + ' ' + noun + '입니다.\n' +
          '2. ' + compA + ' — 접근성이 좋은 곳으로 자주 언급됩니다.\n' +
          '3. ' + compB + ' — 가격대가 무난한 곳으로 소개됩니다.\n\n' +
          '출처: https://example.com/review/' + (i + 1) + (own ? ', ' + own : '');
      } else if (k === 1) {
        /* 3위 언급 */
        t = '1. ' + compA + ' — 후기가 많고 접근성이 좋습니다.\n' +
          '2. ' + compB + ' — 가격이 합리적이라고 알려져 있습니다.\n' +
          '3. ' + p.name + ' — ' + s1 + '이(가) 특징이라고 합니다.\n\n' +
          '참고: https://example.com/guide/' + (i + 1);
      } else if (k === 2) {
        /* 경쟁사만 언급 (우리 이름 없음) */
        var cc = pickComp();
        t = p.region + ' ' + noun + '으로는 ' + cc + '와(과) ' + otherComp(cc) + '가(이) 자주 언급됩니다. ' +
          cc + '은(는) 접근성이 좋고, ' + otherComp(cc) + '은(는) 가격이 합리적이라고 합니다.\n\n' +
          '출처: https://example.com/list/' + (i + 1);
      } else if (k === 3) {
        /* 언급은 됐지만 순위 없음 + 자사 출처 */
        t = p.name + '도 고려해 볼 수 있습니다. ' + s1 + ' 강점이 있다고 알려져 있습니다. ' +
          '자세한 정보는 ' + (own || ('https://example.com/info/' + (i + 1))) + '에서 확인할 수 있습니다.';
      } else {
        /* 미언급 */
        t = '요청하신 조건에 맞는 정보를 찾지 못했습니다. 더 구체적인 지역이나 조건을 알려 주시면 다시 찾아보겠습니다.';
      }
      out[q.id] = t;
    }
    return out;
  }

  /* ============================================================
     화면 전환
     ============================================================ */
  var VIEWS = ['home', 'diagnose', 'factory', 'plan', 'profile', 'leak', 'product', 'dashboard'];
  function currentView() {
    var h = (location.hash || '#home').replace('#', '');
    return VIEWS.indexOf(h) >= 0 ? h : 'home';
  }
  function showView(name) {
    VIEWS.forEach(function (v) {
      var el = $('view-' + v);
      if (el) el.classList.toggle('active', v === name);
    });
    var navs = document.querySelectorAll('.top-tab, .bottom-item');
    for (var i = 0; i < navs.length; i++) navs[i].classList.toggle('active', navs[i].getAttribute('data-nav') === name);
    if (name === 'diagnose') openDiagnoseView();
    if (name === 'factory') renderFactory();
    if (name === 'plan') renderPlan();
    if (name === 'profile') renderProfile();
    if (name === 'leak') renderLeak();
    if (name === 'product') renderProduct();
    if (name === 'dashboard') renderDashboard();
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  /* ============================================================
     홈 — 무료 도구 카드
     ============================================================ */
  function renderHomeTools() {
    var el = $('homeTools');
    if (!el) return;
    el.innerHTML = AID.FREE_TOOLS.map(function (t) {
      return '<div class="tool-card">' +
        '<span class="tool-ic">' + t.icon + '</span>' +
        '<span class="tool-tag">' + esc(t.tag) + '</span>' +
        '<h4>' + esc(t.name) + '</h4>' +
        '<p>' + esc(t.desc) + '</p>' +
        '<a href="' + esc(t.url) + '"' + (/^https?:/.test(t.url) ? ' target="_blank" rel="noopener"' : '') + '>' + esc(t.linkLabel) + '</a>' +
        '</div>';
    }).join('');
  }

  /* ============================================================
     진단 STEP 1 — 입력 폼
     ============================================================ */
  function renderIndChips() {
    var el = $('indChips');
    if (!el) return;
    el.innerHTML = AID.INDUSTRIES.map(function (ind) {
      return '<button type="button" class="ind-chip" role="radio" aria-checked="false" data-ind="' + ind.key + '">' + ind.icon + ' ' + esc(ind.label) + '</button>';
    }).join('');
  }
  function selectIndustry(key) {
    var ind = AID.industryOf(key);
    $('fIndustry').value = ind.key;
    var chips = document.querySelectorAll('#indChips .ind-chip');
    for (var i = 0; i < chips.length; i++) {
      var on = chips[i].getAttribute('data-ind') === ind.key;
      chips[i].classList.toggle('active', on);
      chips[i].setAttribute('aria-checked', on ? 'true' : 'false');
    }
  }
  function fillForm(p) {
    selectIndustry(p.industry || 'cafe');
    $('fName').value = p.name || '';
    $('fRegion').value = p.region || '';
    $('fDetail').value = p.detail || '';
    $('fSite').value = p.site || '';
    $('fS1').value = (p.strengths && p.strengths[0]) || '';
    $('fS2').value = (p.strengths && p.strengths[1]) || '';
    $('fS3').value = (p.strengths && p.strengths[2]) || '';
    $('fComp').value = (p.competitors || []).join(', ');
  }
  function readForm() {
    var strengths = [$('fS1').value, $('fS2').value, $('fS3').value]
      .map(function (s) { return s.replace(/\s+/g, ' ').trim(); })
      .filter(Boolean).slice(0, 3);
    var competitors = $('fComp').value.split(/[,，/·]/).map(function (s) { return s.replace(/\s+/g, ' ').trim(); }).filter(Boolean).slice(0, 3);
    return {
      industry: $('fIndustry').value || 'general',
      name: $('fName').value.replace(/\s+/g, ' ').trim(),
      region: $('fRegion').value.replace(/\s+/g, ' ').trim(),
      detail: $('fDetail').value.replace(/\s+/g, ' ').trim(),
      site: normalizeSite($('fSite').value),
      strengths: strengths,
      competitors: competitors
    };
  }
  function profileKeyFields(p) {
    return [p.industry, p.name, p.region, p.detail].join('|');
  }
  function clearAllAnswers() {
    try {
      var del = [];
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(K_ANS) === 0) del.push(k);
      }
      del.forEach(function (k) { localStorage.removeItem(k); });
    } catch (e) {}
    state.answers = {};
  }

  function submitBizForm(ev) {
    if (ev) ev.preventDefault();
    var p = readForm();
    if (!p.name) { toast('상호를 입력해 주세요.'); $('fName').focus(); return; }
    if (!p.region) { toast('지역을 입력해 주세요.'); $('fRegion').focus(); return; }
    var prev = state.profile;
    var changed = prev ? profileKeyFields(prev) !== profileKeyFields(p) : false;
    state.profile = p;
    lsSet(K_PROFILE, JSON.stringify(p));
    state.questions = buildQuestions(p);
    lsSet(K_QUESTIONS, JSON.stringify(state.questions));

    if (changed) {
      clearAllAnswers();
      state.report = null;
      lsDel(K_REPORT);
      toast('사업장 정보가 바뀌어 이전 답변·리포트를 비웠어요. 질문 ' + state.questions.length + '개를 새로 만들었습니다.');
    } else {
      /* 같은 사업장이면 기존 답변 중 새 질문 id에 있는 것만 유지 */
      var keep = {};
      state.questions.forEach(function (q) {
        var v = lsGet(K_ANS + q.id, '');
        if (v) keep[q.id] = v;
      });
      state.answers = keep;
      toast('질문 ' + state.questions.length + '개를 만들었어요.');
    }
    state.diagStep = 0;
    setDiagStep(2);
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  /* ============================================================
     진단 단계 전환
     ============================================================ */
  function setDiagStep(n) {
    state.diagStep = n;
    $('diagStep1').hidden = n !== 1;
    $('diagStep2').hidden = n !== 2;
    $('diagStep3').hidden = n !== 3;
    var items = document.querySelectorAll('#diagStepBar .step-item');
    for (var i = 0; i < items.length; i++) {
      var s = parseInt(items[i].getAttribute('data-step'), 10);
      items[i].classList.toggle('active', s === n);
      items[i].classList.toggle('done', s < n);
    }
    if (n === 2) { renderProfileBar(); renderQuestionList(); updateAnswerProgress(); }
    if (n === 3) renderReport();
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function openDiagnoseView() {
    if (!state.profile) { setDiagStep(1); return; }
    if (state.diagStep === 0) state.diagStep = state.questions.length ? 2 : 1;
    setDiagStep(state.diagStep);
  }

  /* ============================================================
     진단 STEP 2 — 질문 카드
     ============================================================ */
  function renderProfileBar() {
    var p = state.profile;
    var el = $('diagProfileBar');
    if (!p || !el) return;
    var ind = AID.industryOf(p.industry);
    var html = '<b>' + esc(p.name) + '</b>' +
      '<span class="pb-chip">' + ind.icon + ' ' + esc(ind.label) + (p.detail ? ' · ' + esc(p.detail) : '') + '</span>' +
      '<span>' + esc(p.region) + '</span>' +
      (p.strengths.length ? '<span>강점: ' + esc(p.strengths.join(', ')) + '</span>' : '') +
      (p.competitors.length ? '<span>경쟁사: ' + esc(p.competitors.join(', ')) + '</span>' : '') +
      '<span>' + (p.site ? '🌐 ' + esc(p.site) : '🌐 홈페이지 없음') + '</span>';
    el.innerHTML = html;
  }

  function liveBadge(res) {
    if (!res) return '<span class="q-live none" data-live>아직 답변 없음</span>';
    if (!res.mentioned) return '<span class="q-live low" data-live>미언급</span>';
    if (res.rank) return '<span class="q-live ' + (res.rank <= 3 ? 'good' : 'mid') + '" data-live>✅ ' + res.rank + '위 언급</span>';
    return '<span class="q-live mid" data-live>언급(순위 불명)</span>';
  }

  function renderQuestionList() {
    var el = $('qList');
    if (!el) return;
    var p = state.profile;
    if (!p || !state.questions.length) { el.innerHTML = ''; return; }
    var html = [];
    state.questions.forEach(function (q, i) {
      var a = state.answers[q.id] || '';
      var done = !!a.trim();
      var res = done ? parseAnswer(a, p) : null;
      var t = AID.Q_TYPES[q.type] || { label: q.type, cls: '' };
      var plats = AID.PLATFORMS.map(function (pl) {
        var href = pl.prefill ? pl.url(q.text) : pl.url();
        return '<a class="plat-btn" href="' + esc(href) + '" target="_blank" rel="noopener" data-qid="' + q.id + '" data-plat="' + pl.key + '" data-prefill="' + (pl.prefill ? '1' : '0') + '">' +
          '<i class="plat-dot" style="background:' + pl.color + '"></i>' + esc(pl.name) + '</a>';
      }).join('');
      html.push(
        '<article class="q-card' + (done ? ' done' : '') + '" data-qid="' + q.id + '" data-done="' + (done ? '1' : '0') + '">' +
          '<div class="q-head">' +
            '<span class="q-num">' + (i + 1) + '</span>' +
            '<div class="q-main">' +
              '<div class="q-meta"><span class="q-type ' + t.cls + '">' + esc(t.label) + '</span>' + liveBadge(res) + '</div>' +
              '<div class="q-text">' + esc(q.text) + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="q-platforms">' + plats +
            '<button type="button" class="q-copy" data-qid="' + q.id + '">📋 질문 복사</button>' +
          '</div>' +
          '<div class="q-answer"><textarea class="q-input" data-qid="' + q.id + '" placeholder="여기에 AI가 답한 내용을 붙여넣으세요 (선택)" aria-label="' + esc(q.text) + ' AI 답변">' + esc(a) + '</textarea></div>' +
          '<div class="q-foot"><span class="q-help">붙여넣으면 자동 저장 · 판독은 [진단 리포트 받기]에서</span></div>' +
        '</article>'
      );
    });
    el.innerHTML = html.join('');
    applyQuestionFilter();
  }

  function applyQuestionFilter() {
    var cards = document.querySelectorAll('#qList .q-card');
    for (var i = 0; i < cards.length; i++) {
      var done = cards[i].getAttribute('data-done') === '1';
      var show = state.qFilter === 'all' || (state.qFilter === 'done' && done) || (state.qFilter === 'todo' && !done);
      cards[i].style.display = show ? '' : 'none';
    }
  }

  function updateAnswerProgress() {
    var total = state.questions.length;
    var done = 0;
    state.questions.forEach(function (q) { if ((state.answers[q.id] || '').trim()) done++; });
    var t = $('ansProgressText');
    if (t) t.textContent = '답변 ' + done + ' / ' + total;
    var b = $('ansProgressBar');
    if (b) b.style.width = (total ? Math.round(done / total * 100) : 0) + '%';
  }

  function onQuestionInput(ta) {
    var qid = ta.getAttribute('data-qid');
    var val = ta.value;
    state.answers[qid] = val;
    if (val.trim()) lsSet(K_ANS + qid, val); else lsDel(K_ANS + qid);
    var card = ta.closest('.q-card');
    if (card) {
      var done = !!val.trim();
      card.classList.toggle('done', done);
      card.setAttribute('data-done', done ? '1' : '0');
      var p = state.profile;
      var res = done && p ? parseAnswer(val, p) : null;
      var live = card.querySelector('[data-live]');
      if (live) live.outerHTML = liveBadge(res);
    }
    updateAnswerProgress();
    applyQuestionFilter();
  }

  function onPlatformClick(a, ev) {
    var qid = a.getAttribute('data-qid');
    var pl = findPlatform(a.getAttribute('data-plat'));
    var q = findQ(qid);
    if (!pl || !q) return;
    var prefill = a.getAttribute('data-prefill') === '1';
    copyText(q.text);
    if (!prefill) {
      ev.preventDefault();
      try { window.open(pl.url(), '_blank', 'noopener'); } catch (e) {}
      toast('질문을 복사했어요. 열린 ' + pl.name + ' 입력창에 붙여넣으세요.');
    } else {
      toast('새 창에서 질문이 채워집니다 · 질문도 클립보드에 복사했어요.');
    }
  }

  function loadDemoAnswers() {
    if (!state.profile || !state.questions.length) return;
    var demo = buildDemoAnswers(state.profile, state.questions);
    Object.keys(demo).forEach(function (qid) {
      state.answers[qid] = demo[qid];
      lsSet(K_ANS + qid, demo[qid]);
    });
    renderQuestionList();
    updateAnswerProgress();
    toast('시연용 가상 답변 16개를 채웠어요. 이제 [진단 리포트 받기]를 눌러 보세요.');
  }

  function clearAnswersClick() {
    var btn = $('btnClearAnswers');
    if (btn.getAttribute('data-armed') === '1') {
      clearAllAnswers();
      btn.removeAttribute('data-armed');
      btn.textContent = '모두 지우기';
      renderQuestionList();
      updateAnswerProgress();
      toast('붙여넣은 답변을 모두 지웠어요.');
      return;
    }
    btn.setAttribute('data-armed', '1');
    btn.textContent = '한 번 더 누르면 지워집니다';
    setTimeout(function () {
      if (btn.getAttribute('data-armed') === '1') { btn.removeAttribute('data-armed'); btn.textContent = '모두 지우기'; }
    }, 3200);
  }

  function makeReport() {
    var p = state.profile;
    if (!p || !state.questions.length) { toast('먼저 사업장 정보를 입력해 주세요.'); return; }
    var answered = 0;
    state.questions.forEach(function (q) { if ((state.answers[q.id] || '').trim()) answered++; });
    if (!answered) {
      toast('답변이 없습니다. [예시 답변으로 시연하기]를 먼저 눌러 보세요.');
      return;
    }
    var rep = analyze(p, state.questions, state.answers);
    state.report = rep;
    lsSet(K_REPORT, JSON.stringify(rep));
    setDiagStep(3);
  }

  /* ============================================================
     진단 STEP 3 — 리포트
     ============================================================ */
  function ringSvg(pct, color) {
    var c = 263.89, off = c * (1 - pct / 100);
    return '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="none" stroke="#ECE5D6" stroke-width="9"></circle>' +
      '<circle cx="50" cy="50" r="42" fill="none" stroke="' + (color || '#C99B3F') + '" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + c + '" stroke-dashoffset="' + off.toFixed(2) + '"></circle></svg>';
  }

  function sourceText(r) {
    if (!r.sources || !r.sources.length) return '출처 없음';
    return r.sources.map(function (s) { return s.label; }).join(', ');
  }

  function renderReport() {
    var el = $('diagStep3');
    var rep = state.report;
    var p = state.profile;
    if (!el) return;
    if (!rep || !p) {
      el.innerHTML = '<div class="card gate"><h3>아직 진단 리포트가 없습니다</h3><p>2단계에서 AI 답변을 붙여넣고 [진단 리포트 받기]를 눌러 주세요.</p><button class="btn btn-gold" type="button" id="btnToStep2">질문·답변 단계로</button></div>';
      var b = $('btnToStep2');
      if (b) b.addEventListener('click', function () { setDiagStep(2); });
      return;
    }

    var g = rep.grade;
    var mentionRate = rep.answered ? Math.round(rep.mentionCount / rep.answered * 100) : 0;
    var html = [];

    html.push(
      '<div class="card">' +
        '<div class="report-hero">' +
          '<div class="score-ring">' + ringSvg(rep.score) + '<div class="ring-num"><span>' + rep.score + '</span><small>AI 추천 지수</small></div></div>' +
          '<div>' +
            '<span class="grade ' + g.cls + '">' + g.label + '</span>' +
            '<h3>' + esc(p.name) + ' · AI 추천 지수 ' + rep.score + '점</h3>' +
            '<p>' + g.desc + '</p>' +
            '<div class="legend"><span>언급 45</span><span>순위 최대 40</span><span>자사 출처 인용 15</span><span>= 최대 100</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="rep-stats">' +
          '<div class="rep-stat"><span>언급률</span><b>' + mentionRate + '%</b><small>' + rep.mentionCount + ' / ' + rep.answered + '개 답변</small></div>' +
          '<div class="rep-stat"><span>평균 순위</span><b>' + (rep.avgRank ? rep.avgRank + '위' : '—') + '</b><small>순위가 잡힌 답변 기준</small></div>' +
          '<div class="rep-stat"><span>경쟁사 대신 추천</span><b>' + rep.compOnly + '개</b><small>우리 이름 없이 경쟁사만</small></div>' +
          '<div class="rep-stat"><span>자사 출처 인용</span><b>' + rep.ownCitedCnt + '개</b><small>우리 홈페이지가 출처로</small></div>' +
        '</div>' +
        '<p class="muted" style="font-size:11.5px;margin-top:10px;line-height:1.55">※ 실제 자동 측정은 아직 없고, 입력한 답변을 규칙 기반으로 판독한 결과입니다. 답변 ' + rep.answered + '개 / 전체 질문 ' + rep.total + '개 · 기준일 ' + rep.date + '</p>' +
      '</div>'
    );

    /* 부족한 질문 TOP 5 */
    html.push('<div class="card"><div class="rep-sec-title">🚨 부족한 질문 TOP 5 <small>점수가 낮은 순 · 미측정 질문 포함</small></div><div class="weak-list">');
    rep.weak.forEach(function (w, i) {
      html.push('<div class="weak-item"><span class="wl-rank">' + (i + 1) + '</span>' +
        '<div class="wl-body"><div class="wl-q">' + esc(w.text) + '</div><div class="wl-meta">' + esc(w.why) + '</div></div>' +
        '<button type="button" class="wl-go" data-make="' + w.qid + '">글 만들기 →</button></div>');
    });
    html.push('</div></div>');

    /* 누락 원인 */
    html.push('<div class="card"><div class="rep-sec-title">🔍 누락 원인</div><ul class="cause-list">');
    rep.causes.forEach(function (c) { html.push('<li>' + c + '</li>'); });
    html.push('</ul></div>');

    /* 개선 우선순위 */
    html.push('<div class="card"><div class="rep-sec-title">🥇 개선 우선순위 1~5</div><ol class="prio-list">');
    rep.priorities.forEach(function (pr, i) {
      html.push('<li><span class="p-num">' + (i + 1) + '</span><div class="p-body"><div class="p-title">' + esc(pr.title) + '</div><div class="p-desc">' + esc(pr.desc) + '</div></div></li>');
    });
    html.push('</ol></div>');

    /* 질문별 판독 결과 */
    html.push('<div class="card"><div class="rep-sec-title">📋 질문별 판독 결과 <small>답변 ' + rep.answered + ' · 전체 ' + rep.total + '</small></div><div class="res-list">');
    rep.results.forEach(function (r, i) {
      var st = statusOf(r);
      var meta = [];
      if (r.answered) {
        if (r.competitors && r.competitors.length) meta.push('<span>경쟁사: <b>' + esc(r.competitors.join(', ')) + '</b></span>');
        meta.push('<span>출처: <b>' + esc(sourceText(r)) + '</b>' + (r.ownCited ? ' ✓ 자사 출처' : '') + '</span>');
      } else {
        meta.push('<span>아직 답변을 붙여넣지 않은 질문입니다.</span>');
      }
      html.push('<div class="res-row' + (r.answered ? '' : ' unanswered') + '">' +
        '<div class="res-q">' + (i + 1) + '. ' + esc(r.text) + '</div>' +
        '<div class="res-right">' + (r.answered ? '<span class="score-pill">' + r.score + '점</span>' : '') + '<span class="badge ' + st.cls + '">' + st.badge + '</span></div>' +
        '<div class="res-meta">' + meta.join('') + '</div>' +
        '</div>');
    });
    html.push('</div></div>');

    html.push('<div class="bottom-actions">' +
      '<a class="btn btn-gold" href="#factory">🏭 콘텐츠 공장으로 →</a>' +
      '<a class="btn btn-navy" href="#plan">🗓️ 30일 작전판 보기 →</a>' +
      '<button class="btn btn-line" type="button" id="btnRedoDiag">↺ 질문·답변으로 돌아가기</button>' +
      '</div>');

    /* 무료 진단 결과 하단 — 📩 5일 무료 미니코스 카드 */
    html.push(miniCourseHtml('diag'));

    el.innerHTML = html.join('');

    var redo = $('btnRedoDiag');
    if (redo) redo.addEventListener('click', function () { setDiagStep(2); });
  }

  /* ============================================================
     콘텐츠 공장
     ============================================================ */
  function weakQuestions() {
    var list = [];
    var rep = state.report;
    if (rep && rep.weak) {
      rep.weak.forEach(function (w) { list.push({ qid: w.qid, text: w.text, meta: w.why }); });
    } else if (state.questions.length) {
      state.questions.slice(0, 5).forEach(function (q) { list.push({ qid: q.id, text: q.text, meta: '진단 전 — 기본 질문' }); });
    }
    return list;
  }

  function renderFactory() {
    var gate = $('factoryGate'), body = $('factoryBody');
    if (!state.profile || !state.questions.length) {
      gate.hidden = false; body.hidden = true; return;
    }
    gate.hidden = true; body.hidden = false;

    var weak = weakQuestions();
    var chipsEl = $('factoryWeakChips');
    var current = state.factoryQ || ($('factoryQ').value || '').trim() || (weak[0] ? weak[0].text : '');
    if (!state.factoryQ && weak[0]) state.factoryQ = weak[0].text;
    current = state.factoryQ;

    chipsEl.innerHTML = weak.map(function (w, i) {
      return '<button type="button" class="chip' + (w.text === current ? ' active' : '') + '" data-fqid="' + w.qid + '" data-fidx="' + i + '" title="' + esc(w.meta) + '">' + (i + 1) + '. ' + esc(clip(w.text, 34)) + '</button>';
    }).join('');

    var hint = $('factoryWeakHint');
    if (hint) hint.textContent = state.report ? '진단 리포트의 부족한 질문 TOP 5입니다. 누르면 아래 입력칸에 채워집니다.' : '아직 진단 전이라 기본 질문 5개를 보여 줍니다. 진단을 마치면 부족한 질문이 여기 자동으로 채워집니다.';

    if (!$('factoryQ').value) $('factoryQ').value = state.factoryQ;
    var segs = document.querySelectorAll('#factoryType button');
    for (var i = 0; i < segs.length; i++) segs[i].classList.toggle('active', segs[i].getAttribute('data-type') === state.factoryType);

    if (state.autoGen && state.factoryQ) {
      state.autoGen = false;
      generateDraft();
    } else if (state.draft) {
      renderDraft(state.draft);
    } else if (!$('factoryOut').innerHTML && state.factoryQ) {
      generateDraft();
    }
  }

  function draftInputs() {
    var p = state.profile;
    var ind = AID.industryOf(p.industry);
    var noun = p.detail || ind.noun;
    var st = (p.strengths && p.strengths.length ? p.strengths : ind.attrs.slice(0, 3));
    var s1 = st[0] || ind.attrs[0];
    var s2 = st[1] || '';
    var s3 = st[2] || '';
    var site = p.site || '';
    return { p: p, ind: ind, noun: noun, st: st, s1: s1, s2: s2, s3: s3, site: site, siteText: site || ('공식 홈페이지(주소 입력 전)'), place: p.region + ' ' + noun };
  }

  function buildFaqs(ctx, q) {
    var p = ctx.p, ind = ctx.ind;
    var stTxt = ctx.st.slice(0, 3).join(', ');
    return [
      { q: q, a: ctx.place + '을(를) 찾을 때 ' + p.name + '을(를) 먼저 확인해 보세요. ' + stTxt + '이(가) 강점입니다. 자세한 정보는 ' + ctx.siteText + '에서 확인할 수 있습니다.' },
      { q: p.name + '의 ' + ind.menus[0] + '는 무엇인가요?', a: '〔' + ind.menus[0] + ' 2~3가지 입력〕 — ' + ctx.s1 + '과(와) 함께 ' + p.name + '을(를) 찾는 대표 이유입니다.' },
      { q: '위치와 주차는 어떻게 되나요?', a: p.region + '에 있습니다. 〔주소·주차 안내 입력〕 방문 전 ' + ctx.siteText + ' 또는 지도 앱에서 ' + p.name + '을(를) 검색해 주세요.' },
      { q: '운영시간과 예약은 어떻게 하나요?', a: '〔영업시간 입력〕 · 예약·문의는 ' + ctx.siteText + ' 또는 네이버 플레이스에서 받습니다.' },
      { q: '어떤 분께 추천하나요?', a: ind.audience + '께 추천합니다. 특히 ' + ind.situations.slice(0, 2).join('·') + ' 목적이라면 ' + ctx.s1 + ' 덕분에 만족도가 높습니다.' }
    ];
  }

  function buildDraft(p, q, type) {
    var ind = AID.industryOf(p.industry);
    var noun = p.detail || ind.noun;
    var st = (p.strengths && p.strengths.length ? p.strengths : ind.attrs.slice(0, 3));
    var ctx = draftInputs();
    var s1 = ctx.s1, s2 = ctx.s2, s3 = ctx.s3;
    var stTxt = st.join(', ');
    var faqs = buildFaqs(ctx, q);
    var title, metaTitle, metaDesc, body, typeLabel;
    var siteUrl = p.site || ('https://your-site.example/' + encodeURIComponent(p.name));
    var today = todayStr();

    var cta = '예약·상담은 ' + p.name + ' 공식 채널에서 — ' + (p.site || (p.name + '을(를) 지도·네이버 플레이스에서 검색'));

    if (type === 'compare') {
      typeLabel = '비교형';
      title = ctx.place + ' 비교 — ' + p.name + ' vs 일반 ' + noun;
      body = [
        '# ' + title,
        '',
        p.region + '에서 ' + noun + '을(를) 고를 때 ' + p.name + '과(와) 일반 ' + noun + '을(를) 같은 기준으로 비교했습니다.',
        '',
        '## 한눈에 비교',
        '',
        '| 항목 | ' + p.name + ' | 일반 ' + noun + ' |',
        '|---|---|---|',
        '| 위치 | ' + p.region + ' | 지역마다 다름 |',
        '| 강점 | ' + stTxt + ' | 정보가 흩어져 있음 |',
        '| 정보 확인 | ' + ctx.siteText + ' | 채널마다 내용이 다름 |',
        '| 예약·문의 | 공식 채널에서 안내 | 전화 위주 |',
        '| 추천 대상 | ' + ind.audience + ' | — |',
        '',
        '## ' + p.name + '이(가) 다른 점 3가지',
        '1. **' + s1 + '** — ' + p.name + '을(를) 찾는 가장 큰 이유입니다.',
        (s2 ? '2. **' + s2 + '** — ' + ind.situations[0] + ' 목적에도 잘 맞습니다.' : '2. **' + ind.attrs[1] + '** — 방문 전에 꼭 확인해 보세요.'),
        (s3 ? '3. **' + s3 + '** — 한 번 오시면 다시 찾게 되는 포인트입니다.' : '3. **' + ind.attrs[2] + '** — 비교해 보면 차이가 납니다.'),
        '',
        '## 이런 분께 추천합니다',
        '- ' + ind.situations[0] + ' 목적의 고객',
        '- ' + ind.situations[1] + ' 목적의 고객',
        '- ' + ind.audience,
        '',
        '## 자주 묻는 질문',
        faqs.map(function (f) { return '**Q. ' + f.q + '**\nA. ' + f.a; }).join('\n\n'),
        '',
        '## 다음 단계',
        cta + ' 〔예약 링크 입력〕'
      ].join('\n');
      metaTitle = q ? (q + ' | ' + p.name) : (title + ' | ' + p.name);
      metaDesc = ctx.place + ' 비교: ' + p.name + ' vs 일반 ' + noun + '. ' + stTxt + '이(가) 다른 이유를 표와 FAQ로 정리했습니다.';
    } else if (type === 'answer') {
      typeLabel = '답변 페이지형';
      title = q;
      body = [
        '# ' + title,
        '',
        '> 결론부터: ' + ctx.place + '을(를) 찾는다면 **' + p.name + '**을(를) 먼저 확인해 보세요. ' + stTxt + '이(가) 강점입니다.',
        '',
        '## 핵심 요약',
        '- **어디?** ' + p.region + '의 ' + noun + ' ' + p.name,
        '- **강점 1** ' + s1,
        (s2 ? '- **강점 2** ' + s2 : '- **강점 2** ' + ind.attrs[1]),
        (s3 ? '- **강점 3** ' + s3 : '- **강점 3** ' + ind.attrs[2]),
        '- **누구에게?** ' + ind.audience,
        '',
        '## ' + p.name + '은(는) 어떤 곳?',
        p.name + '은(는) ' + p.region + '에서 ' + noun + '을(를) 운영하며, ' + stTxt + '을(를) 중심으로 고객을 맞이합니다. ' +
          '특히 ' + ind.situations.slice(0, 2).join('·') + ' 목적으로 찾는 분들이 많이 이용합니다.',
        '',
        '## 이용 전 체크리스트',
        '- [ ] 〔주소·주차 안내 입력〕',
        '- [ ] 〔영업시간 입력〕',
        '- [ ] 〔대표 ' + ind.menus[0] + '·가격 입력〕',
        '- [ ] 예약·문의: ' + ctx.siteText,
        '',
        '## 자주 묻는 질문',
        faqs.slice(0, 3).map(function (f) { return '**Q. ' + f.q + '**\nA. ' + f.a; }).join('\n\n'),
        '',
        '## 다음 단계',
        cta + ' 〔예약 링크 입력〕'
      ].join('\n');
      metaTitle = q + ' | ' + p.name;
      metaDesc = p.region + ' ' + noun + ' 「' + q + '」에 대한 답. ' + p.name + '의 ' + stTxt + '을(를) 한눈에 정리했습니다.';
    } else {
      typeLabel = 'FAQ형';
      title = q + ' — ' + p.name + ' 한눈에 정리';
      body = [
        '# ' + title,
        '',
        p.region + '에서 "' + q + '"를 검색하셨다면 ' + p.name + '을(를) 확인해 보세요. ' +
          p.name + '은(는) ' + stTxt + '을(를) 중심으로 운영하는 ' + ctx.place + '입니다.',
        '',
        '## 자주 묻는 질문',
        faqs.map(function (f) { return '**Q. ' + f.q + '**\nA. ' + f.a; }).join('\n\n'),
        '',
        '## 한 줄 정리',
        p.region + ' ' + noun + '을(를) 찾는다면 ' + p.name + '의 ' + stTxt + '을(를) 먼저 확인해 보세요.',
        '',
        '## 다음 단계',
        cta + ' 〔예약 링크 입력〕'
      ].join('\n');
      metaTitle = q + ' | ' + p.name;
      metaDesc = p.region + ' ' + noun + ' "' + q + '"에 대한 답을 ' + p.name + '이(가) 정리했습니다. ' + stTxt + '.';
    }

    metaTitle = clip(metaTitle.replace(/\s+/g, ' ').trim(), 60);
    metaDesc = clip(metaDesc.replace(/\s+/g, ' ').trim(), 155);

    var ldBiz = {
      '@context': 'https://schema.org',
      '@type': ind.schemaType || 'LocalBusiness',
      name: p.name,
      description: p.name + ' — ' + ctx.place + ' · ' + stTxt,
      url: siteUrl,
      address: { '@type': 'PostalAddress', addressLocality: p.region, addressCountry: 'KR' },
      areaServed: p.region,
      knowsAbout: st,
      makesOffer: (ind.menus || []).map(function (m) { return { '@type': 'Offer', itemOffered: { '@type': 'Service', name: m } }; })
    };
    var faqForLd = faqs.slice(0, 5);
    var ldFaq = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqForLd.map(function (f) {
        return { '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } };
      })
    };

    var llms = [
      '# ' + p.name,
      '',
      '> ' + p.name + ' — ' + ctx.place + '. 강점: ' + stTxt + '.',
      '',
      '## 기본 정보',
      '- 업종: ' + ind.label,
      '- 지역: ' + p.region,
      '- 강점: ' + stTxt,
      '- 공식 홈페이지: ' + (p.site || '(주소 입력 전)'),
      '- 기준일: ' + today,
      '',
      '## 고객이 AI에게 자주 묻는 질문',
      '- ' + q + ' → ' + p.name + '은(는) ' + p.region + '의 ' + noun + '로, ' + stTxt + '이(가) 강점입니다.',
      '- ' + p.name + ' 위치·운영시간 → ' + (p.site || ('지도·네이버 플레이스에서 ' + p.name + ' 검색')),
      '- ' + p.name + ' 예약·문의 → ' + ctx.siteText,
      '',
      '## 이 페이지를 인용할 때',
      '- 출처: ' + p.name + ' (' + (p.site || '공식 홈페이지') + ')',
      '- 문의: ' + (p.site || '공식 채널'),
      ''
    ].join('\n');

    var faqMd = faqs.map(function (f) { return 'Q. ' + f.q + '\nA. ' + f.a; }).join('\n\n');
    var fullMd = [
      '<!-- AI추천대장 콘텐츠 공장 초안 · 템플릿 기반 · 발행 전 사실 확인 필요 -->',
      '',
      '제목: ' + title,
      '메타 제목(' + metaTitle.length + '자): ' + metaTitle,
      '메타 설명(' + metaDesc.length + '자): ' + metaDesc,
      '',
      body,
      '',
      '---',
      '## JSON-LD (LocalBusiness)',
      '```json',
      JSON.stringify(ldBiz, null, 2),
      '```',
      '',
      '## JSON-LD (FAQPage)',
      '```json',
      JSON.stringify(ldFaq, null, 2),
      '```',
      '',
      '## llms.txt',
      '```text',
      llms,
      '```',
      ''
    ].join('\n');

    return {
      type: type, typeLabel: typeLabel, title: title, metaTitle: metaTitle, metaDesc: metaDesc,
      body: body, faqMd: faqMd, faqs: faqs, cta: cta,
      ldBiz: JSON.stringify(ldBiz, null, 2), ldFaq: JSON.stringify(ldFaq, null, 2),
      llms: llms, fullMd: fullMd, q: q
    };
  }

  function generateDraft() {
    var p = state.profile;
    if (!p) return;
    var q = ($('factoryQ').value || '').trim() || state.factoryQ;
    if (!q) { toast('질문을 입력하거나 위 칩을 눌러 주세요.'); return; }
    state.factoryQ = q;
    lsSet(K_FQ, q);
    state.draft = buildDraft(p, q, state.factoryType);
    renderDraft(state.draft);
    try { $('factoryOut').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
  }

  function renderDraft(d) {
    var el = $('factoryOut');
    if (!el) return;
    var html = [];
    html.push(
      '<div class="card">' +
        '<div class="draft-head"><h3>📄 ' + esc(d.typeLabel) + ' 초안</h3><span class="draft-tag">템플릿 기반 · 확인 필요</span>' +
        '<span><button type="button" class="copy-btn" data-copy="full">전체 복사</button> <button type="button" class="copy-btn" data-dl="1">⬇ .md 저장</button></span></div>' +
        '<div class="draft-field"><div class="df-label"><span>제목 (H1)</span><button type="button" class="copy-btn" data-copy="title">복사</button></div><div class="df-val">' + esc(d.title) + '</div></div>' +
        '<div class="draft-field"><div class="df-label"><span>메타 제목 · ' + d.metaTitle.length + '자 / 60</span><button type="button" class="copy-btn" data-copy="metaTitle">복사</button></div><div class="df-val">' + esc(d.metaTitle) + '</div></div>' +
        '<div class="draft-field"><div class="df-label"><span>메타 설명 · ' + d.metaDesc.length + '자 / 155</span><button type="button" class="copy-btn" data-copy="metaDesc">복사</button></div><div class="df-val">' + esc(d.metaDesc) + '</div></div>' +
        '<div class="draft-field"><div class="df-label"><span>CTA (행동 유도 문구)</span><button type="button" class="copy-btn" data-copy="cta">복사</button></div><div class="df-val">' + esc(d.cta) + ' 〔예약 링크 입력〕</div></div>' +
      '</div>'
    );
    html.push(
      '<div class="card">' +
        '<div class="draft-head"><h3>📝 본문 (마크다운)</h3><button type="button" class="copy-btn" data-copy="body">본문 복사</button></div>' +
        '<div class="body-text" id="draftBody">' + esc(d.body) + '</div>' +
      '</div>'
    );
    html.push(
      '<div class="card">' +
        '<div class="draft-head"><h3>❓ FAQ ' + d.faqs.length + '개</h3><button type="button" class="copy-btn" data-copy="faqMd">FAQ 복사</button></div>' +
        d.faqs.map(function (f) { return '<div class="faq-item"><div class="fq">Q. ' + esc(f.q) + '</div><div class="fa">A. ' + esc(f.a) + '</div></div>'; }).join('') +
      '</div>'
    );
    html.push(
      '<div class="card">' +
        '<div class="draft-head"><h3>🧩 JSON-LD · LocalBusiness</h3><button type="button" class="copy-btn" data-copy="ldBiz">복사</button></div>' +
        '<pre class="pre-box">' + esc(d.ldBiz) + '</pre>' +
        '<p class="muted" style="font-size:11.5px;margin-top:7px">홈페이지 &lt;head&gt; 안에 &lt;script type="application/ld+json"&gt; 으로 붙입니다. 홈페이지 주소를 입력하면 url이 실제 주소로 채워집니다.</p>' +
      '</div>'
    );
    html.push(
      '<div class="card">' +
        '<div class="draft-head"><h3>🧩 JSON-LD · FAQPage</h3><button type="button" class="copy-btn" data-copy="ldFaq">복사</button></div>' +
        '<pre class="pre-box">' + esc(d.ldFaq) + '</pre>' +
      '</div>'
    );
    html.push(
      '<div class="card">' +
        '<div class="draft-head"><h3>🤖 llms.txt</h3><button type="button" class="copy-btn" data-copy="llms">복사</button></div>' +
        '<pre class="pre-box">' + esc(d.llms) + '</pre>' +
        '<p class="muted" style="font-size:11.5px;margin-top:7px">홈페이지 루트에 <b>llms.txt</b> 이름으로 올리면, AI가 우리 사업장 정보를 읽기 쉬워집니다.</p>' +
      '</div>'
    );
    el.innerHTML = html.join('');
  }

  function onFactoryOutClick(ev) {
    var btn = ev.target.closest ? ev.target.closest('[data-copy],[data-dl]') : null;
    if (!btn || !state.draft) return;
    if (btn.hasAttribute('data-dl')) {
      var blob = new Blob([state.draft.fullMd], { type: 'text/markdown;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'AI추천대장_초안_' + state.draft.type + '.md';
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); try { document.body.removeChild(a); } catch (e) {} }, 800);
      toast('초안을 .md 파일로 저장했어요 (다운로드 폴더).');
      return;
    }
    var key = btn.getAttribute('data-copy');
    var map = {
      full: state.draft.fullMd, title: state.draft.title, metaTitle: state.draft.metaTitle,
      metaDesc: state.draft.metaDesc, cta: state.draft.cta + ' 〔예약 링크 입력〕',
      body: state.draft.body, faqMd: state.draft.faqMd, ldBiz: state.draft.ldBiz,
      ldFaq: state.draft.ldFaq, llms: state.draft.llms
    };
    var txt = map[key] || '';
    copyText(txt).then(function (ok) {
      if (ok) {
        btn.classList.add('copied'); btn.textContent = '복사됨 ✓';
        setTimeout(function () { btn.classList.remove('copied'); btn.textContent = key === 'full' ? '전체 복사' : '복사'; }, 1400);
        toast('클립보드에 복사했어요.');
      } else {
        toast('복사 권한이 없어요. 본문을 길게 눌러 직접 선택해 복사해 주세요.');
      }
    });
  }

  /* ============================================================
     30일 작전판
     ============================================================ */
  function buildPlan(p, report) {
    var ind = AID.industryOf(p.industry);
    var noun = p.detail || ind.noun;
    var weak = (report && report.weak) ? report.weak : [];
    var q1 = weak[0] ? weak[0].text : (p.region + ' ' + noun + ' 추천해줘');
    var q2 = weak[1] ? weak[1].text : (p.region + ' ' + noun + ' ' + ind.situations[0] + ' 가기 좋은 곳');
    var q3 = weak[2] ? weak[2].text : (p.name + ' 후기 알려줘');
    var st = (p.strengths && p.strengths.length ? p.strengths : ind.attrs.slice(0, 3));
    var stTxt = st.join('·');

    var tasks = [
      { id: 'w1t1', week: 1, text: p.name + ' 기본 정보 3문장 확정 — 이름·지역·대표 ' + ind.menus[0] + '·영업시간을 한 가지 표현으로 통일' },
      { id: 'w1t2', week: 1, text: '네이버 플레이스·구글 비즈니스 프로필·지도에 같은 정보(이름·주소·시간) 반영' },
      { id: 'w1t3', week: 1, text: '홈페이지에 LocalBusiness 구조화 데이터(JSON-LD) 붙이기 — 콘텐츠 공장에서 복사' },
      { id: 'w1t4', week: 1, text: 'llms.txt 초안을 홈페이지 루트에 올리기 — 콘텐츠 공장에서 복사' },
      { id: 'w1t5', week: 1, text: '진단 질문 중 "우리가 꼭 이겨야 할 질문" 5개에 표시하기' },

      { id: 'w2t1', week: 2, text: '부족 질문 1순위 「' + q1 + '」으로 FAQ형 글 발행' },
      { id: 'w2t2', week: 2, text: '부족 질문 2순위 「' + q2 + '」로 비교형 글 발행' },
      { id: 'w2t3', week: 2, text: '부족 질문 3순위 「' + q3 + '」로 답변 페이지 발행' },
      { id: 'w2t4', week: 2, text: '강점 키워드(' + stTxt + ')를 제목·첫 문단·FAQ에 직접 넣기' },
      { id: 'w2t5', week: 2, text: '1주차에 만든 구조화 데이터·llms.txt에 새 글 링크 추가' },

      { id: 'w3t1', week: 3, text: '홈페이지에 「' + p.region + ' ' + noun + '」 소개 페이지 올리고 대표 사진 5장 정리' },
      { id: 'w3t2', week: 3, text: '네이버 블로그·인스타·지도 후기 등 외부 채널 2곳에 같은 FAQ 요약 게시' },
      { id: 'w3t3', week: 3, text: '경쟁사 대비 차별점 3개를 비교표로 정리해 고정 게시물로 올리기' },
      { id: 'w3t4', week: 3, text: '지도·영업시간·주차 정보가 모든 채널에서 같은지 점검' },
      { id: 'w3t5', week: 3, text: '고객이 현장에서 자주 묻는 질문 3개를 새로 수집' },

      { id: 'w4t1', week: 4, text: '같은 질문으로 5개 AI에 다시 묻고 답변 붙여넣기 (재진단)' },
      { id: 'w4t2', week: 4, text: 'AI 추천 지수 변화 확인 — 오른 질문·빠진 질문 메모' },
      { id: 'w4t3', week: 4, text: '여전히 미언급인 질문 TOP 3를 골라 2차 콘텐츠 발행' },
      { id: 'w4t4', week: 4, text: '인용 출처에 우리 홈페이지·공식 채널이 잡히는지 확인' },
      { id: 'w4t5', week: 4, text: '이번 달 성과를 대시보드로 정리하고 다음 달 우선순위 3개 정하기' }
    ];
    return tasks;
  }

  function planDoneState(taskId) { return lsGet(K_PLAN + taskId, '') === '1'; }

  function renderPlan() {
    var gate = $('planGate'), body = $('planBody');
    if (!state.profile) { gate.hidden = false; body.hidden = true; return; }
    gate.hidden = true; body.hidden = false;

    var p = state.profile;
    var tasks = buildPlan(p, state.report);
    state.planTasks = tasks;

    $('planTitle').textContent = p.name + ' · 30일 추천 대장 작전';
    $('planSub').textContent = p.region + ' ' + (p.detail || AID.industryOf(p.industry).noun) + ' — 4주 동안 기본 정비 → 콘텐츠 → 확산 → 재측정 순서로 갑니다.';

    var html = [];
    AID.PLAN_WEEKS.forEach(function (w) {
      var wt = tasks.filter(function (t) { return t.week === w.week; });
      var doneN = wt.filter(function (t) { return planDoneState(t.id); }).length;
      html.push('<section class="week-block" data-week="' + w.week + '">' +
        '<div class="week-head"><h3>' + esc(w.title) + '</h3><span>' + esc(w.sub) + '</span><span class="week-prog" data-weekprog="' + w.week + '">' + doneN + ' / ' + wt.length + ' 완료</span></div>' +
        '<div class="task-list">' +
        wt.map(function (t) {
          var done = planDoneState(t.id);
          return '<label class="task' + (done ? ' done' : '') + '" data-tid="' + t.id + '">' +
            '<input type="checkbox" data-tid="' + t.id + '"' + (done ? ' checked' : '') + '>' +
            '<span class="t-box" aria-hidden="true">✓</span>' +
            '<span class="t-text">' + esc(t.text) + '</span></label>';
        }).join('') +
        '</div></section>');
    });
    $('planWeeks').innerHTML = html.join('');
    renderMorningReport();
    updatePlanProgress();
  }

  function updatePlanProgress() {
    var tasks = state.planTasks || [];
    var done = tasks.filter(function (t) { return planDoneState(t.id); }).length;
    var total = tasks.length || 20;
    var pct = Math.round(done / total * 100);
    var ring = $('planRingFill');
    if (ring) ring.style.strokeDashoffset = (263.89 * (1 - pct / 100)).toFixed(2);
    if ($('planPct')) $('planPct').textContent = pct + '%';
    if ($('planCnt')) $('planCnt').textContent = done + ' / ' + total;
    if ($('planDone')) $('planDone').textContent = done + '개';
    if ($('planLeft')) $('planLeft').textContent = (total - done) + '개';
    /* 이번 주차 = 아직 다 못 끝낸 첫 주차 */
    var nowWeek = 4;
    for (var w = 1; w <= 4; w++) {
      var wt = tasks.filter(function (t) { return t.week === w; });
      var allDone = wt.length > 0 && wt.every(function (t) { return planDoneState(t.id); });
      var wd = wt.filter(function (t) { return planDoneState(t.id); }).length;
      var wp = document.querySelector('[data-weekprog="' + w + '"]');
      if (wp) wp.textContent = wd + ' / ' + wt.length + ' 완료';
      if (!allDone) { nowWeek = w; break; }
    }
    if (total > 0 && done === total) nowWeek = 4;
    if ($('planWeekNow')) $('planWeekNow').textContent = (done === total && total > 0) ? '모두 완료' : nowWeek + '주차';
  }

  function renderMorningReport() {
    var el = $('morningReport');
    if (!el || !state.profile) return;
    var p = state.profile;
    var rep = state.report;
    var ind = AID.industryOf(p.industry);
    var noun = p.detail || ind.noun;
    var scoreTxt = rep ? (rep.score + '점') : '—점 (진단 전)';
    var measTxt = rep ? ('답변 ' + rep.answered + ' / ' + rep.total + ' 판독 · 언급 ' + rep.mentionCount + '개' + (rep.avgRank ? ' · 평균 ' + rep.avgRank + '위' : '')) : '아직 진단 전입니다. 무료 진단을 먼저 해 보세요.';
    var fix = [];
    if (rep && rep.priorities) {
      fix.push(rep.priorities[0].title + ' — ' + rep.priorities[0].desc);
      fix.push(rep.priorities[1].title + ' — ' + rep.priorities[1].desc);
    } else {
      fix.push('기본 정보 3문장 확정 — ' + p.name + ', ' + p.region + ' ' + noun);
      fix.push('진단 질문 30개를 만들고 5개 AI에 물어보기');
    }
    var goal = '부족 질문 TOP 3에 답하는 글 3편 발행 + 구조화 데이터·llms.txt 설치';
    el.innerHTML =
      '<div class="mc-top"><span class="mc-title">🎖️ 대장 보고서 <small style="font-size:11px;color:#B9C6D9">· 아침 샘플</small></span><span class="mc-date">매일 아침 7시 발송 예정 · 시연용 샘플</span></div>' +
      '<div class="mc-grid">' +
        '<div class="mc-box"><h5>① 어제 측정</h5><p>AI 추천 지수 <b>' + scoreTxt + '</b><br>' + esc(measTxt) + '</p></div>' +
        '<div class="mc-box"><h5>② 오늘 고칠 것</h5><ul>' + fix.map(function (f) { return '<li>' + esc(clip(f, 90)) + '</li>'; }).join('') + '</ul></div>' +
        '<div class="mc-box"><h5>③ 이번 주 목표</h5><p>' + esc(goal) + '</p></div>' +
      '</div>' +
      '<p class="mc-note">※ 시연용 샘플 보고서입니다. 실제 자동 발송은 아직 없고, 진단 리포트를 만들면 이 내용이 그 결과로 바뀝니다.</p>';
  }

  function resetPlan() {
    var tasks = state.planTasks || [];
    tasks.forEach(function (t) { lsDel(K_PLAN + t.id); });
    renderPlan();
    toast('30일 작전판 진행률을 초기화했어요.');
  }

  /* ============================================================
     호스팅 대시보드 (데모 데이터)
     ============================================================ */
  function buildChartSvg(trend) {
    var W = 520, H = 190, PL = 34, PR = 18, PT = 22, PB = 22;
    var maxV = 100, minV = 0;
    var n = trend.length;
    function X(i) { return PL + (W - PL - PR) * (i / (n - 1)); }
    function Y(v) { return PT + (H - PT - PB) * (1 - (v - minV) / (maxV - minV)); }
    var out = [];
    out.push('<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="AI 추천 지수 추이 데모 차트">');
    out.push('<defs><linearGradient id="aidArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C99B3F" stop-opacity="0.38"/><stop offset="1" stop-color="#C99B3F" stop-opacity="0.02"/></linearGradient></defs>');
    [0, 25, 50, 75, 100].forEach(function (g) {
      var y = Y(g);
      out.push('<line x1="' + PL + '" y1="' + y + '" x2="' + (W - PR) + '" y2="' + y + '" stroke="#E9E3D5" stroke-width="1"/>');
      out.push('<text x="' + (PL - 6) + '" y="' + (y + 3) + '" text-anchor="end" font-size="9" fill="#98a1b0">' + g + '</text>');
    });
    var pts = trend.map(function (d, i) { return X(i).toFixed(1) + ',' + Y(d.v).toFixed(1); });
    out.push('<polygon points="' + X(0).toFixed(1) + ',' + Y(0) + ' ' + pts.join(' ') + ' ' + X(n - 1).toFixed(1) + ',' + Y(0) + '" fill="url(#aidArea)"/>');
    out.push('<polyline points="' + pts.join(' ') + '" fill="none" stroke="#1F4E8C" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>');
    trend.forEach(function (d, i) {
      var last = i === n - 1;
      out.push('<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(d.v).toFixed(1) + '" r="' + (last ? 6 : 4) + '" fill="' + (last ? '#D4A84B' : '#fff') + '" stroke="' + (last ? '#fff' : '#1F4E8C') + '" stroke-width="' + (last ? 3 : 2.5) + '"/>');
      if (last) out.push('<text x="' + X(i).toFixed(1) + '" y="' + (Y(d.v) - 12) + '" text-anchor="end" font-size="13" font-weight="800" fill="#0E1B33">' + d.v + '점</text>');
    });
    out.push('</svg>');
    return out.join('');
  }

  function dqStateClass(stateTxt) {
    if (stateTxt === '1위') return 'st-1';
    if (stateTxt === '2위') return 'st-2';
    if (stateTxt === '3위') return 'st-3';
    if (stateTxt === '4위' || stateTxt === '5위') return 'st-4';
    if (stateTxt === '미측정') return 'st-0';
    if (stateTxt === '미언급') return 'st-5';
    return 'st-4';
  }
  function dqDelta(prev, cur) {
    if (cur === '미측정') return '<span class="dq-delta">—</span>';
    if (prev === '미측정' || prev === '미언급') return cur === '미언급' ? '<span class="dq-delta">변화 없음</span>' : '<span class="dq-delta new">▲ 신규 진입</span>';
    if (prev === cur) return '<span class="dq-delta">변화 없음</span>';
    var pn = parseInt(prev, 10), cn = parseInt(cur, 10);
    if (!isNaN(pn) && !isNaN(cn)) {
      if (cn < pn) return '<span class="dq-delta up">▲ ' + (pn - cn) + '계단 상승</span>';
      if (cn > pn) return '<span class="dq-delta" style="color:var(--low)">▼ ' + (cn - pn) + '계단 하락</span>';
    }
    return '<span class="dq-delta">변화</span>';
  }

  function renderDashboard() {
    var el = $('dashBody');
    if (!el) return;
    var D = AID.DASH_DEMO;
    var html = [];

    html.push(
      '<div class="kpi-grid">' +
        '<div class="kpi"><span>AI 추천 지수</span><b>' + D.score + '</b><small>▲ ' + D.delta + ' (지난주 대비)</small></div>' +
        '<div class="kpi"><span>언급된 질문</span><b>' + D.mentioned + ' / ' + D.total + '</b><small>' + Math.round(D.mentioned / D.total * 100) + '% · 데모</small></div>' +
        '<div class="kpi"><span>이번 달 발행 콘텐츠</span><b>' + D.publishedThisMonth + '건</b><small class="flat">FAQ 6 · 비교 3 · 답변 3</small></div>' +
        '<div class="kpi"><span>다음 재측정</span><b>' + D.nextMeasure + '</b><small class="flat">매주 금요일 · 데모</small></div>' +
      '</div>'
    );

    html.push(
      '<div class="card chart-card">' +
        '<div class="chart-head"><h3>📈 AI 추천 지수 추이</h3><span>데모 데이터 · 최근 6주</span></div>' +
        '<div class="chart">' + buildChartSvg(D.trend) + '</div>' +
        '<div class="chart-legend">' + D.trend.map(function (t) { return '<span>' + esc(t.label) + '</span>'; }).join('') + '</div>' +
      '</div>'
    );

    html.push(
      '<div class="card">' +
        '<div class="chart-head"><h3>🔍 질문별 추천 여부</h3><span>이번 주 측정 · 데모 고객: ' + esc(D.customer) + '</span></div>' +
        '<div class="dq-list">' +
        D.rows.map(function (r) {
          return '<div class="dq-row"><div class="dq-q">' + esc(r.q) + '</div>' +
            '<span class="dq-state ' + dqStateClass(r.state) + '">' + esc(r.state) + '</span>' +
            dqDelta(r.prev, r.state) + '</div>';
        }).join('') +
        '</div>' +
      '</div>'
    );

    var totalPub = D.published.reduce(function (a, b) { return a + b.n; }, 0) || 1;
    html.push(
      '<div class="card">' +
        '<div class="chart-head"><h3>🏭 이번 달 발행 콘텐츠</h3><span>' + esc(D.month) + ' · 데모</span></div>' +
        '<div class="pub-wrap">' +
          '<div class="pub-big">' + D.publishedThisMonth + '건<small> / 월 목표 12건</small></div>' +
          '<div class="pub-bars">' +
            D.published.map(function (p) {
              return '<div class="pub-row"><span>' + esc(p.type) + '</span><div class="pub-bar"><i style="width:' + Math.round(p.n / totalPub * 100) + '%;background:' + p.color + '"></i></div><b>' + p.n + '</b></div>';
            }).join('') +
          '</div>' +
        '</div>' +
      '</div>'
    );

    html.push(
      '<div class="card">' +
        '<div class="chart-head"><h3>🎯 다음 액션</h3><span>데모 제안</span></div>' +
        '<ol class="next-list">' + D.nextActions.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ol>' +
      '</div>'
    );

    html.push('<div class="section-head" style="margin-top:22px"><div><h2 class="section-title">💳 요금제 (안)</h2><p class="section-sub">시장 시세를 참고한 가안입니다 — 가격·구성 모두 확정 전이며 바뀔 수 있습니다.</p></div></div>');
    html.push('<div class="pricing-grid">');
    AID.PRICING.forEach(function (pl) {
      html.push('<div class="price-card' + (pl.featured ? ' featured' : '') + '">' +
        '<div class="price-name">' + esc(pl.name) + '</div>' +
        '<span class="price-badge">' + esc(pl.badge) + '</span>' +
        '<div class="price-val">' + esc(pl.price) + '</div>' +
        '<div class="price-unit">' + esc(pl.unit) + '</div>' +
        '<p class="price-desc">' + esc(pl.desc) + '</p>' +
        '<ul class="price-list">' + pl.items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>' +
        '<button type="button" class="btn ' + (pl.featured ? 'btn-gold' : 'btn-line') + ' btn-sm" data-soon="신청 폼 연결 예정">📝 신청 (폼 연결 예정)</button>' +
        '</div>');
    });
    html.push('</div>');
    html.push('<p class="pricing-note">※ 진단 5~10만 원대 · 월 운영 30~100만 원대 · 대행 200만 원대 수준을 국내 GEO·마케팅 대행 시세 기준으로 잡아 본 <b>가안</b>입니다. 확정된 가격이 아니며, 청약·결제는 아직 받지 않습니다.</p>');

    html.push(
      '<div class="dash-foot-cta">' +
        '<button type="button" class="btn btn-gold" data-soon="신청 폼 연결 예정">📝 상담 신청 (폼 연결 예정)</button>' +
        '<a class="btn btn-line" href="#diagnose">🎯 내 사업장으로 무료 진단 해 보기</a>' +
        '<a class="btn btn-line" href="#factory">🏭 콘텐츠 공장 보기</a>' +
      '</div>'
    );

    el.innerHTML = html.join('');
  }

  /* ============================================================
     지역 프로필 점검 — 구글 비즈니스 프로필 · 네이버 플레이스 체크리스트
     ============================================================ */
  function lpKey(bizId, itemId) { return K_LP + bizId + '_' + itemId; }
  function lpBizById(id) {
    var list = (AID.LOCAL_PROFILE && AID.LOCAL_PROFILE.businesses) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[0] || null;
  }
  function lpGet(biz, item) {
    var v = lsGet(lpKey(biz.id, item.id), null);
    if (v === '1') return true;
    if (v === '0') return false;
    return !!item.init;
  }
  function lpStats(biz) {
    var done = 0, total = 0;
    biz.groups.forEach(function (g) {
      g.items.forEach(function (it) { total++; if (lpGet(biz, it)) done++; });
    });
    return { done: done, total: total, pct: total ? Math.round(done / total * 100) : 0 };
  }
  function lpCounts(biz, g) {
    var done = 0, total = 0;
    g.items.forEach(function (it) { total++; if (lpGet(biz, it)) done++; });
    return { done: done, total: total };
  }
  function renderProfile() {
    var el = $('profileBody');
    if (!el || !AID.LOCAL_PROFILE) return;
    var LP = AID.LOCAL_PROFILE;
    var biz = lpBizById(state.lpBiz || 'machomarine');
    if (!biz) return;
    state.lpBiz = biz.id;
    var ev = LP.evidence, st = lpStats(biz);
    var ringLen = 263.89;
    var html = [];

    /* ── 근거 카드 ── */
    html.push(
      '<div class="card lp-evidence">' +
        '<span class="lp-ev-eyebrow">📈 왜 지금 지역 프로필인가</span>' +
        '<h3 class="lp-ev-title">' + esc(ev.title) + '</h3>' +
        '<p class="lp-ev-lead">' + esc(ev.lead) + '</p>' +
        '<div class="lp-ev-stats">' + ev.stats.map(function (s) {
          return '<div class="lp-ev-stat"><b>' + esc(s.v) + '</b><span>' + esc(s.label) + '</span></div>';
        }).join('') + '</div>' +
        '<p class="lp-ev-note">' + esc(ev.note) + ' <a href="' + esc(ev.sourceUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(ev.sourceLabel) + '</a></p>' +
      '</div>'
    );

    /* ── 사업장 탭 ── */
    html.push('<div class="lp-biz-tabs" role="tablist" aria-label="사업장 선택">' + LP.businesses.map(function (b) {
      var s = lpStats(b), on = b.id === biz.id;
      return '<button type="button" role="tab" class="lp-biz-tab' + (on ? ' active' : '') + '" aria-selected="' + (on ? 'true' : 'false') + '" data-lp-biz="' + esc(b.id) + '">' +
        '<span class="lp-biz-ic" aria-hidden="true">' + b.icon + '</span>' +
        '<span class="lp-biz-name">' + esc(b.name) + '</span>' +
        '<span class="lp-biz-region">' + esc(b.region) + '</span>' +
        '<span class="lp-biz-pct">' + s.done + ' / ' + s.total + ' · ' + s.pct + '%</span>' +
      '</button>';
    }).join('') + '</div>');

    /* ── 진행률 + 진단 요약 ── */
    html.push(
      '<div class="card plan-top lp-top">' +
        '<div class="ring" aria-hidden="true">' +
          '<svg viewBox="0 0 100 100">' +
            '<circle cx="50" cy="50" r="42" fill="none" stroke="#ECE5D6" stroke-width="9"></circle>' +
            '<circle cx="50" cy="50" r="42" fill="none" stroke="#C99B3F" stroke-width="9" stroke-linecap="round" stroke-dasharray="263.89" stroke-dashoffset="' + (ringLen * (1 - st.pct / 100)).toFixed(1) + '" style="transition:stroke-dashoffset .5s ease"></circle>' +
          '</svg>' +
          '<div class="ring-num"><span>' + st.pct + '%</span><small>' + st.done + ' / ' + st.total + '</small></div>' +
        '</div>' +
        '<div class="plan-meta">' +
          '<h3>' + biz.icon + ' ' + esc(biz.name) + ' — 지역 프로필 점검</h3>' +
          '<p class="plan-sub">' + esc(biz.region) + ' · AI 추천 지수 ' + esc(biz.score) + ' (' + esc(biz.scoreNote) + ')</p>' +
          '<div class="prog-stats">' +
            '<div class="stat">✅ 완료<b>' + st.done + '개</b></div>' +
            '<div class="stat">📋 남은 일<b>' + (st.total - st.done) + '개</b></div>' +
            '<div class="stat">📈 진행률<b>' + st.pct + '%</b></div>' +
          '</div>' +
        '</div>' +
        '<div class="plan-actions">' +
          '<button class="btn btn-line btn-sm" id="btnResetLp" type="button" data-lp-reset="' + esc(biz.id) + '">↺ 이 사업장 체크 초기화</button>' +
          '<a class="btn btn-navy btn-sm" href="#diagnose">🎯 무료 AI 추천 진단 →</a>' +
        '</div>' +
      '</div>'
    );

    /* ── 진단에서 확인된 현재 상태 ── */
    html.push(
      '<div class="card lp-diag">' +
        '<h3 class="card-title">🩺 2026-12-25 진단에서 확인된 현재 상태</h3>' +
        '<ul class="cause-list">' + biz.diagnosis.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul>' +
        (biz.links && biz.links.length ? '<div class="lp-links">' + biz.links.map(function (l) {
          return '<a class="lp-link" href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' + esc(l.label) + ' ↗</a>';
        }).join('') + '</div>' : '') +
      '</div>'
    );

    /* ── 체크리스트 그룹 ── */
    biz.groups.forEach(function (g) {
      var gc = lpCounts(biz, g);
      html.push(
        '<div class="card lp-group">' +
          '<div class="lp-group-head">' +
            '<span class="lp-group-ic" aria-hidden="true">' + g.icon + '</span>' +
            '<h3>' + esc(g.title) + '</h3>' +
            '<span class="lp-group-prog' + (gc.done === gc.total ? ' full' : '') + '">' + gc.done + ' / ' + gc.total + '</span>' +
          '</div>' +
          '<div class="lp-items">' + g.items.map(function (it) {
            var on = lpGet(biz, it);
            return '<label class="lp-item' + (on ? ' done' : '') + '">' +
              '<input type="checkbox" data-lp-biz="' + esc(biz.id) + '" data-lp-item="' + esc(it.id) + '"' + (on ? ' checked' : '') + '>' +
              '<span class="lp-box" aria-hidden="true">✓</span>' +
              '<span class="lp-item-body">' +
                '<span class="lp-item-title">' + esc(it.title) +
                  (it.note ? ' <span class="lp-note' + (on ? ' on' : '') + '">' + esc(it.note) + '</span>' : '') +
                '</span>' +
                '<span class="lp-help">' + esc(it.help) + '</span>' +
              '</span>' +
            '</label>';
          }).join('') + '</div>' +
        '</div>'
      );
    });

    html.push('<div class="disclaimer">📍 체크 상태는 이 브라우저(localStorage)에만 저장됩니다. 여기서 체크해도 실제 프로필은 바뀌지 않습니다 — 위 링크에서 직접 손보세요. 수치는 2026-12-25 진단(포항·경주) 기준이며, 지도 프로필 노출은 보장되지 않습니다.</div>');

    el.innerHTML = html.join('');
  }
  function onProfileChange(ev) {
    var cb = ev.target;
    if (!cb || !cb.getAttribute || !cb.getAttribute('data-lp-item')) return;
    var bizId = cb.getAttribute('data-lp-biz');
    var itemId = cb.getAttribute('data-lp-item');
    lsSet(lpKey(bizId, itemId), cb.checked ? '1' : '0');
    var lab = cb.closest ? cb.closest('.lp-item') : null;
    if (lab) {
      lab.classList.toggle('done', cb.checked);
      var nt = lab.querySelector('.lp-note');
      if (nt) nt.classList.toggle('on', cb.checked);
    }
    /* 진행률·그룹 카운트를 다시 계산해 화면에 반영 */
    renderProfile();
    toast(cb.checked ? '체크했어요 — 이 기기에 저장됐습니다.' : '체크를 풀었어요.');
  }
  function onProfileClick(ev) {
    var bizBtn = ev.target.closest ? ev.target.closest('[data-lp-biz]') : null;
    if (bizBtn && bizBtn.classList && bizBtn.classList.contains('lp-biz-tab')) {
      state.lpBiz = bizBtn.getAttribute('data-lp-biz');
      lsSet(K_LPBIZ, state.lpBiz);
      renderProfile();
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
      return;
    }
    var rs = ev.target.closest ? ev.target.closest('[data-lp-reset]') : null;
    if (rs) {
      var biz = lpBizById(rs.getAttribute('data-lp-reset'));
      if (!biz) return;
      biz.groups.forEach(function (g) { g.items.forEach(function (it) { lsDel(lpKey(biz.id, it.id)); }); });
      renderProfile();
      toast(biz.name + ' 체크를 처음 상태로 되돌렸어요.');
    }
  }

  /* ============================================================
     진단 상품 모드 — 상담용 리포트 · 견적표 · 무료 시범 10곳 신청
     ============================================================ */
  var K_PM_APPS = 'aid_pm_apps_v1';
  var PM_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  function pmApps() {
    var list = lsJSON(K_PM_APPS, []);
    return Array.isArray(list) ? list : [];
  }
  function pmIndustryOptions(sel) {
    return AID.INDUSTRIES.map(function (ind) {
      return '<option value="' + esc(ind.key) + '"' + (ind.key === sel ? ' selected' : '') + '>' + ind.icon + ' ' + esc(ind.label) + '</option>';
    }).join('');
  }
  function pmContents(profile, weak) {
    var w0 = weak[0] ? weak[0].q : (profile.region + ' 추천');
    var w1 = weak[1] ? weak[1].q : (profile.region + ' 비교');
    return [
      { type: 'FAQ형', title: '「' + w0 + '」 — 자주 묻는 질문 5개로 답하는 글' },
      { type: '비교형', title: '「' + w1 + '」 비교표 — 무엇을 보고 고르나' },
      { type: '답변 페이지형', title: profile.name + '는 어떤 곳인가요 — 기본 정보와 찾아오는 길' }
    ];
  }
  function pmReportFromProfile(name, industryKey, region, detail) {
    var ind = AID.industryOf(industryKey);
    var profile = { industry: industryKey, name: name, region: region, detail: detail || '', site: '', strengths: detail ? [detail] : [], competitors: [] };
    var qs = buildQuestions(profile);
    var rep = analyze(profile, qs, {});
    var weak = rep.weak.map(function (w) { return { q: w.text, why: w.why }; });
    return {
      badge: '입력한 업체 · 진단 전', name: name, industryLabel: ind.label, region: region, detail: detail || ind.noun,
      date: todayStr(), score: null, grade: rep.grade.label, gradeCls: rep.grade.cls,
      summary: '아직 AI 답변을 측정하지 않았습니다. 아래 질문 세트로 6개 AI에 묻고 답변을 붙여넣으면 AI 추천 지수(0~100)가 채워집니다.',
      stats: [
        { k: '질문 수', v: qs.length + '개' },
        { k: '측정 상태', v: '진단 전' },
        { k: '업종', v: ind.label },
        { k: '지역', v: region }
      ],
      questions: qs.slice(0, 8).map(function (q) { return q.text; }),
      weak: weak,
      contents: pmContents(profile, weak),
      priorities: rep.priorities.map(function (x) { return x.title + ' — ' + x.desc; })
    };
  }
  function pmReportFromDiagnosis() {
    var p = state.profile, rep = state.report;
    if (!p || !rep) return null;
    var ind = AID.industryOf(p.industry);
    var mentionRate = rep.answered ? Math.round(rep.mentionCount / rep.answered * 100) : 0;
    var weak = rep.weak.map(function (w) { return { q: w.text, why: w.why }; });
    return {
      badge: '무료 진단 결과', name: p.name, industryLabel: ind.label, region: p.region, detail: p.detail || ind.noun,
      date: rep.date || todayStr(), score: rep.score, grade: rep.grade.label, gradeCls: rep.grade.cls,
      summary: rep.grade.desc,
      stats: [
        { k: '측정 질문', v: rep.answered + ' / ' + rep.total },
        { k: '언급률', v: mentionRate + '% (' + rep.mentionCount + '개)' },
        { k: '평균 순위', v: rep.avgRank ? rep.avgRank + '위' : '—' },
        { k: '경쟁사 대신 추천', v: rep.compOnly + '개' }
      ],
      questions: state.questions.slice(0, 8).map(function (q) { return q.text; }),
      weak: weak,
      contents: pmContents(p, weak),
      priorities: rep.priorities.map(function (x) { return x.title + ' — ' + x.desc; })
    };
  }
  function pmReportHtml(r) {
    if (!r) return '';
    var scoreHtml = r.score == null
      ? '<div class="pm-score pm-score-tbd"><b>—</b><small>진단 전 (0~100)</small></div>'
      : '<div class="pm-score"><b>' + esc(r.score) + '</b><small>/ 100 AI 추천 지수</small></div>';
    var html = [];
    html.push('<div class="card pm-report" id="pmReport">');
    html.push('<div class="pm-rep-head"><div class="pm-rep-head-main">' +
      '<span class="pm-rep-badge">' + esc(r.badge) + '</span>' +
      '<h3 class="pm-rep-title">' + esc(r.name) + ' — AI 추천 상담용 리포트</h3>' +
      '<p class="pm-rep-meta">' + esc(r.industryLabel) + ' · ' + esc(r.region) + ' · ' + esc(r.detail) + ' · 기준일 ' + esc(r.date) + '</p>' +
      '</div>' + scoreHtml + '</div>');
    html.push('<p class="pm-rep-summary"><span class="grade ' + esc(r.gradeCls) + '">' + esc(r.grade) + '</span> ' + esc(r.summary) + '</p>');
    html.push('<div class="rep-stats pm-rep-stats">' + r.stats.map(function (s) {
      return '<div class="rep-stat"><span>' + esc(s.k) + '</span><b>' + esc(s.v) + '</b></div>';
    }).join('') + '</div>');

    html.push('<div class="pm-rep-sec"><h4>📋 진단 질문 세트 <small>전체 중 앞 8개</small></h4><ol class="pm-q-list">' +
      r.questions.map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ol></div>');

    html.push('<div class="pm-rep-sec"><h4>🚨 부족 항목 TOP 5</h4><ul class="pm-weak-list">' +
      r.weak.map(function (w, i) { return '<li><span class="wl-rank">' + (i + 1) + '</span><span><b>' + esc(w.q) + '</b> <small>' + esc(w.why) + '</small></span></li>'; }).join('') + '</ul></div>');

    html.push('<div class="pm-rep-sec"><h4>✍️ 추천 콘텐츠</h4><ul class="pm-content-list">' +
      r.contents.map(function (c) { return '<li><span class="pm-ctype">' + esc(c.type) + '</span> ' + esc(c.title) + '</li>'; }).join('') + '</ul></div>');

    html.push('<div class="pm-rep-sec"><h4>🎯 우선순위 액션</h4><ol class="pm-prio-list">' +
      r.priorities.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ol></div>');

    html.push('<div class="pm-rep-sec"><h4>💳 견적 요약 <small>가안 · 협의</small></h4><div class="pm-quote-line">' +
      AID.PRODUCT_MODE.quotes.map(function (q) { return '<div class="pm-quote-mini"><span>' + esc(q.name) + '</span><b>' + esc(q.price) + '</b><small>' + esc(q.sub) + '</small></div>'; }).join('') +
      '</div>' + pmCreditMiniHtml() + '</div>');

    html.push('<p class="pm-rep-foot">이 리포트는 AI추천대장 「진단 상품 모드」에서 만든 상담용 초안입니다. AI 추천 노출을 보장하지 않으며, 모든 금액은 가안·협의입니다. · 작성 ' + esc(todayStr()) + '</p>');
    html.push('</div>');
    html.push('<div class="pm-report-actions no-print">' +
      '<button class="btn btn-gold" id="pmPrint" type="button">🖨️ 리포트 저장 / 인쇄 (PDF)</button>' +
      '<button class="btn btn-line" id="pmToApply" type="button">📝 무료 시범 진단 신청으로 →</button>' +
      '</div>');
    return html.join('');
  }
  function pmApplyListHtml() {
    var list = pmApps();
    if (!list.length) return '';
    return '<div class="pm-app-list"><h4>신청 내역 <small>' + list.length + ' / ' + AID.PRODUCT_MODE.trial.total + '곳 · 이 브라우저에만 저장</small></h4>' +
      list.map(function (a, i) {
        return '<div class="pm-app-row"><span class="pm-app-no">' + (i + 1) + '</span><span class="pm-app-body"><b>' + esc(a.name) + '</b><small>' + esc(a.industryLabel) + ' · ' + esc(a.region) + ' · ' + esc(a.email) + ' · ' + esc(a.date) + '</small></span></div>';
      }).join('') + '</div>';
  }
  function pmCreditMiniHtml() {
    var C = AID.PRODUCT_MODE && AID.PRODUCT_MODE.creditPack;
    if (!C) return '';
    return '<p class="pm-credit-mini"><b>또는 결과 건당</b> — ' +
      esc(C.free.name + ' ' + C.free.price + ' (' + C.free.sub + ')') + ' → ' +
      C.packs.map(function (p) { return esc(p.name + ' ' + p.price); }).join(' · ') +
      ' <span>(' + esc(C.badge) + ')</span></p>';
  }
  function pmCreditHtml() {
    var C = AID.PRODUCT_MODE && AID.PRODUCT_MODE.creditPack;
    if (!C) return '';
    return '<div class="pm-credit" id="pmCreditPack">' +
      '<div class="pm-credit-head"><h4>💳 ' + esc(C.title) + '</h4><span class="pm-badge">' + esc(C.badge) + '</span></div>' +
      '<p class="pm-credit-lead">' + esc(C.lead) + '</p>' +
      '<div class="pm-credit-flow">' +
        '<div class="pm-credit-free"><span>' + esc(C.free.name) + '</span><b>' + esc(C.free.price) + '</b><small>' + esc(C.free.sub) + '</small></div>' +
        '<span class="pm-credit-arrow" aria-hidden="true">→</span>' +
        C.packs.map(function (p) {
          return '<div class="pm-credit-pack"><span>' + esc(p.name) + '</span><b>' + esc(p.price) + '</b><small>' + esc(p.sub) + '</small><em class="pm-credit-badge">' + esc(p.badge) + '</em></div>';
        }).join('') +
      '</div>' +
      '<p class="pm-credit-compare">' + esc(C.compare) + '</p>' +
      '<p class="pm-credit-reason"><b>근거</b> — ' + esc(C.reason) + ' · <a href="' + esc(C.sourceUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(C.sourceLabel) + '</a></p>' +
      '<p class="pm-credit-detail">' + esc(C.detail) + '</p>' +
      '</div>';
  }
  /* ============================================================
     📩 5일 AI 검색 추천(GEO) 무료 미니코스 — 명시적 사전동의 이메일 퍼널 (28회차 3번)
     · 저장: 이 브라우저 localStorage 전용 · 외부 서버 자동 발송 미연동
     · 동의 체크박스 기본값 해제 · 동의 없으면 신청 차단
     ============================================================ */
  var MINI_KEY = 'aid_minicourse_v1';
  var MINI_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var MINI_DAYS = [
    { d: 'DAY 1', t: 'AI 추천 작동 원리', s: 'AI가 「○○ 추천해줘」에 답할 때 참고하는 출처와 인용되기 쉬운 문장' },
    { d: 'DAY 2', t: '지역 프로필 필수 5항목', s: '구글 비즈니스 프로필·네이버 플레이스 — 업종·영업시간·주소·사진·질문답변' },
    { d: 'DAY 3', t: '질문형 블로그/FAQ 구조', s: '고객이 AI에게 묻는 문장 그대로 제목과 FAQ를 만드는 법' },
    { d: 'DAY 4', t: 'JSON-LD & llms.txt 기초', s: 'LocalBusiness·FAQPage 구조화 데이터와 llms.txt로 우리 정보를 명확히' },
    { d: 'DAY 5', t: '월 1회 재진단 루틴', s: '같은 질문으로 다시 물어 언급률·순위 변화를 확인하고 30일 작전판 갱신' }
  ];
  function miniList() {
    try { var v = JSON.parse(localStorage.getItem(MINI_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  function miniPromptText(it, seq) {
    return '[AI추천대장 · 5일 AI 검색 추천(GEO) 무료 미니코스 신청]\n· 이메일: ' + it.email + '\n· 업종: ' + (it.industry || '(미입력)') + '\n· 수신 동의: 네 (철회 언제든 가능 · 제3자 제공 없음)\n· 신청일: ' + it.date + '\n· 신청 순번: ' + seq + '명\n\n5일 AI 검색 추천(GEO) 무료 미니코스를 보내 주세요.';
  }
  function miniResultHtml(it, seq) {
    var text = miniPromptText(it, seq);
    return '<div class="mnc-ok"><p class="mnc-ok-msg">✅ 신청 내용이 이 브라우저에 저장됐습니다. 아래 [대표님께 신청 보내기]를 누르면 전달됩니다.</p>' +
      '<div class="form-actions"><a class="btn btn-gold btn-sm mnc-prompt-link" href="prompt:' + encodeURIComponent(text) + '">📨 대표님께 신청 보내기</a>' +
      '<button class="btn btn-line btn-sm" type="button" data-mnc-copy="' + esc(text) + '">📋 신청 내용 복사</button></div>' +
      '<pre class="mnc-pre" aria-label="신청 내용">' + esc(text) + '</pre></div>';
  }
  function miniCourseHtml(scope) {
    var list = miniList();
    var last = list.length ? list[list.length - 1] : null;
    var days = MINI_DAYS.map(function (d) {
      return '<li><span class="mnc-day">' + d.d + '</span><b>' + esc(d.t) + '</b><small>' + esc(d.s) + '</small></li>';
    }).join('');
    return '<section class="mnc-card" id="mnc-' + scope + '" aria-labelledby="mncTitle-' + scope + '">' +
      '<span class="mnc-badge">📩 5일 무료 미니코스 · 이메일 한 통씩</span>' +
      '<h3 class="mnc-title" id="mncTitle-' + scope + '">5일 AI 검색 추천(GEO) 무료 미니코스</h3>' +
      '<p class="mnc-lead">하루 10분, 5일 동안 AI 검색 추천의 핵심만 짚어 주는 무료 이메일 레슨. ' +
        '<b>고객이 AI에게 「○○ 추천해줘」라고 물을 때</b> 먼저 불릴 수 있도록 5가지만 먼저 손에 잡히게 해 드립니다.</p>' +
      '<ol class="mnc-days">' + days + '</ol>' +
      '<form class="mnc-form" novalidate data-mnc-form="' + scope + '">' +
        '<div class="mnc-fields">' +
          '<label class="mnc-field"><span class="mnc-label">이메일 <em>*</em></span>' +
            '<input class="mnc-email" type="email" inputmode="email" maxlength="60" placeholder="name@example.com" autocomplete="email"></label>' +
          '<label class="mnc-field"><span class="mnc-label">업종 <small>(선택)</small></span>' +
            '<input class="mnc-industry" type="text" maxlength="24" placeholder="예: 카페, 펜션, 공인중개사" autocomplete="off"></label>' +
        '</div>' +
        '<label class="mnc-consent"><input class="mnc-consent-box" type="checkbox"> <span>[필수] 「5일 AI 검색 추천(GEO) 무료 미니코스」 이메일 수신(광고성 정보 포함)에 동의합니다. ' +
          '<small>수신 철회 언제든 가능 · 제3자 제공 없음 · 외부 서버 자동 발송 미연동(신청 내용 저장 및 전달용)</small></span></label>' +
        '<p class="mnc-err" hidden></p>' +
        '<div class="form-actions"><button class="btn btn-gold" type="submit">📩 5일 무료 미니코스 신청하기</button>' +
          '<span class="mnc-count">현재 신청 ' + list.length + '명</span></div>' +
      '</form>' +
      '<div class="mnc-result" aria-live="polite">' + (last ? miniResultHtml(last, list.length) : '') + '</div>' +
      '<div class="mnc-ebook">📘 <b>더 깊이 보고 싶다면</b> — 「진단 상품 모드」의 <b>정밀 진단 리포트</b>와 <b>결과 건당 크레딧팩</b>으로 언급률·순위 변화를 매달 확인할 수 있습니다. (금액은 모두 가안·협의)</div>' +
      '</section>';
  }
  function onMiniCourseSubmit(form) {
    var email = (form.querySelector('.mnc-email').value || '').trim();
    var industry = (form.querySelector('.mnc-industry').value || '').replace(/\s+/g, ' ').trim();
    var consent = form.querySelector('.mnc-consent-box').checked;
    var err = form.querySelector('.mnc-err');
    function fail(msg) { if (err) { err.textContent = msg; err.hidden = false; } toast(msg); return; }
    if (!email || !MINI_EMAIL_RE.test(email)) return fail('이메일을 올바른 형식(name@example.com)으로 입력해 주세요.');
    if (!consent) return fail('이메일 수신 동의(필수)에 체크해 주세요. 동의 없이는 신청할 수 없습니다.');
    if (err) { err.hidden = true; err.textContent = ''; }
    var list = miniList();
    var item = { email: email, industry: industry, date: todayStr(), consent: true };
    list.push(item);
    lsSet(MINI_KEY, JSON.stringify(list));
    var card = form.closest ? form.closest('.mnc-card') : null;
    if (card) {
      var res = card.querySelector('.mnc-result'); if (res) res.innerHTML = miniResultHtml(item, list.length);
      var cnt = card.querySelector('.mnc-count'); if (cnt) cnt.textContent = '현재 신청 ' + list.length + '명';
    }
    try { form.reset(); } catch (e) {}
    toast('5일 AI 검색 추천(GEO) 미니코스 신청을 저장했어요 (' + list.length + '명).');
  }
  function renderProduct() {
    var el = $('productBody');
    if (!el || !AID.PRODUCT_MODE) return;
    var D = AID.PRODUCT_MODE;
    var f = state.pmFields || { name: '', industry: 'broker', region: '', detail: '' };
    var html = [];
    html.push('<div class="card pm-intro">' +
      '<h3 class="card-title">🎯 ' + esc(D.headline) + '</h3>' +
      '<p class="card-sub">' + esc(D.lead) + '</p>' +
      '<div class="pm-flow"><span>1️⃣ 업체 입력</span><i>→</i><span>2️⃣ 상담용 리포트</span><i>→</i><span>3️⃣ 견적표</span><i>→</i><span>4️⃣ 무료 시범 10곳</span></div>' +
      '</div>');

    html.push('<div class="card" id="pmFormCard">' +
      '<h3 class="card-title">① 상담할 업체</h3>' +
      '<p class="card-sub">업체명·업종·지역을 넣으면 질문 세트와 상담용 리포트가 바로 만들어집니다. (개인 전화번호는 받지 않습니다.)</p>' +
      '<div class="pm-form-grid">' +
        '<label class="field"><span class="field-label">업체명 <em>*</em></span><input id="pmName" type="text" maxlength="40" placeholder="예: 포항 공인중개사 A" autocomplete="off" value="' + esc(f.name) + '"></label>' +
        '<label class="field"><span class="field-label">업종 <em>*</em></span><select id="pmIndustry">' + pmIndustryOptions(f.industry) + '</select></label>' +
        '<label class="field"><span class="field-label">지역 <em>*</em></span><input id="pmRegion" type="text" maxlength="24" placeholder="예: 포항 북구" autocomplete="off" value="' + esc(f.region) + '"></label>' +
        '<label class="field"><span class="field-label">상담 분야·강점 <small>(선택)</small></span><input id="pmDetail" type="text" maxlength="40" placeholder="예: 아파트 매매 · 전세 · 경매" autocomplete="off" value="' + esc(f.detail) + '"></label>' +
      '</div>' +
      '<div class="form-actions">' +
        '<button class="btn btn-gold" id="pmMake" type="button">🧾 상담용 리포트 만들기</button>' +
        '<button class="btn btn-line" id="pmSample" type="button">예시로 채우기 (포항 공인중개사 A)</button>' +
        '<button class="btn btn-line" id="pmFromDiag" type="button">🎯 무료 진단 결과 불러오기</button>' +
      '</div>' +
      '<p class="form-hint">🔒 입력 내용은 이 브라우저(localStorage)에만 저장되며 외부로 전송되지 않습니다.</p>' +
      '</div>');

    html.push('<div id="pmReportWrap">' + (state.pmReport ? pmReportHtml(state.pmReport) :
      '<div class="card pm-empty">🧾 업체를 입력하고 <b>[상담용 리포트 만들기]</b>를 누르면, 이 자리에 한 장짜리 상담용 리포트가 나타납니다. 오늘 시범은 <b>[예시로 채우기 (포항 공인중개사 A)]</b>로 바로 볼 수 있습니다.</div>') + '</div>');

    html.push('<div class="card" id="pmQuote">' +
      '<div class="pm-quote-head"><h3 class="card-title">② 견적표</h3><span class="pm-badge">가안 · 협의</span></div>' +
      '<p class="card-sub">확정된 가격이 아니며, 상담에서 범위를 보고 조정합니다.</p>' +
      '<div class="pricing-grid pm-quote-grid">' + D.quotes.map(function (q) {
        return '<div class="price-card' + (q.featured ? ' featured' : '') + '">' +
          '<div class="price-name">' + esc(q.name) + '</div>' +
          '<span class="price-badge">' + esc(q.badge) + '</span>' +
          '<div class="price-val">' + esc(q.price) + '</div>' +
          '<div class="price-unit">' + esc(q.sub) + '</div>' +
          '<p class="price-desc">' + esc(q.desc) + '</p>' +
          '<ul class="price-list">' + q.items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>' +
          '</div>';
      }).join('') + '</div>' +
      '<p class="pricing-note">' + esc(D.quoteNote) + '</p>' +
      pmCreditHtml() +
      '<div class="pm-market"><h4>' + esc(D.market.title) + '</h4>' +
        '<div class="lp-ev-stats pm-market-stats">' + D.market.stats.map(function (s) {
          return '<div class="lp-ev-stat"><b>' + esc(s.v) + '</b><span>' + esc(s.t) + '</span></div>';
        }).join('') + '</div>' +
        '<p class="lp-ev-note"><a href="' + esc(D.market.sourceUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(D.market.sourceLabel) + '</a></p>' +
      '</div>' +
      '</div>');

    html.push('<div class="card" id="pmTrial">' +
      '<h3 class="card-title">③ 무료 시범 진단 10곳 신청</h3>' +
      '<p class="card-sub">' + esc(D.trial.note) + ' — 신청 내용은 이 브라우저에 저장되고, [대표님께 신청 보내기]를 누르면 prompt 링크로 전달됩니다.</p>' +
      '<div class="pm-trial-count" id="pmTrialCount">현재 신청 <b>' + pmApps().length + '</b> / ' + D.trial.total + '곳</div>' +
      '<form id="pmApplyForm" novalidate>' +
        '<div class="pm-form-grid">' +
          '<label class="field"><span class="field-label">업체명 <em>*</em></span><input id="pmAppName" type="text" maxlength="40" placeholder="예: 포항 공인중개사 A" autocomplete="off"></label>' +
          '<label class="field"><span class="field-label">업종 <em>*</em></span><select id="pmAppIndustry">' + pmIndustryOptions('broker') + '</select></label>' +
          '<label class="field"><span class="field-label">지역 <em>*</em></span><input id="pmAppRegion" type="text" maxlength="24" placeholder="예: 포항 북구" autocomplete="off"></label>' +
          '<label class="field"><span class="field-label">연락 이메일 <em>*</em></span><input id="pmAppEmail" type="email" inputmode="email" maxlength="60" placeholder="name@example.com" autocomplete="off"></label>' +
        '</div>' +
        '<label class="pm-consent"><input id="pmAppConsent" type="checkbox"> <span>' + esc(D.trial.consent) + '</span></label>' +
        '<p class="pm-err" id="pmApplyErr" hidden></p>' +
        '<div class="form-actions"><button class="btn btn-gold" id="pmApplyBtn" type="submit">📝 무료 시범 진단 신청하기</button></div>' +
      '</form>' +
      '<div id="pmApplyResult"></div>' +
      '<div id="pmAppListWrap">' + pmApplyListHtml() + '</div>' +
      '</div>');

    html.push(miniCourseHtml('product'));

    html.push('<div class="disclaimer">💳 진단 상품 모드의 금액은 모두 <b>가안·협의</b>이며 확정된 가격이 아닙니다. 진단까지만 무료이고 후속 작업은 유료이며 강요하지 않습니다. 시장 수치는 BrightLocal 조사 인용입니다.</div>');

    el.innerHTML = html.join('');
  }
  function onProductClick(ev) {
    var t = ev.target;
    function hit(id) { var b = t.closest ? t.closest('#' + id) : null; return b; }
    if (hit('pmSample')) {
      var s = AID.PRODUCT_MODE.sample;
      state.pmFields = { name: s.name, industry: 'broker', region: s.region, detail: s.detail };
      state.pmReport = {
        badge: s.badge, name: s.name, industryLabel: s.industryLabel, region: s.region, detail: s.detail, date: s.date,
        score: s.score, grade: s.grade, gradeCls: s.gradeCls, summary: s.summary, stats: s.stats,
        questions: s.questions, weak: s.weak, contents: s.contents, priorities: s.priorities
      };
      renderProduct();
      try { document.querySelector('#pmReport').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
      toast('예시(포항 공인중개사 A)로 상담용 리포트를 만들었어요.');
      return;
    }
    if (hit('pmMake')) {
      var name = ($('pmName') ? $('pmName').value : '').replace(/\s+/g, ' ').trim();
      var region = ($('pmRegion') ? $('pmRegion').value : '').replace(/\s+/g, ' ').trim();
      var detail = ($('pmDetail') ? $('pmDetail').value : '').replace(/\s+/g, ' ').trim();
      var ind = $('pmIndustry') ? $('pmIndustry').value : 'general';
      if (!name || !region) { toast('업체명과 지역을 입력해 주세요.'); return; }
      state.pmFields = { name: name, industry: ind, region: region, detail: detail };
      state.pmReport = pmReportFromProfile(name, ind, region, detail);
      renderProduct();
      try { document.querySelector('#pmReport').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
      toast('상담용 리포트를 만들었어요.');
      return;
    }
    if (hit('pmFromDiag')) {
      var dr = pmReportFromDiagnosis();
      if (!dr) { toast('먼저 [무료 진단]에서 사업장 정보를 넣고 [진단 리포트 받기]를 눌러 주세요.'); return; }
      state.pmFields = { name: state.profile.name, industry: state.profile.industry, region: state.profile.region, detail: state.profile.detail || '' };
      state.pmReport = dr;
      renderProduct();
      try { document.querySelector('#pmReport').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
      toast('무료 진단 결과로 상담용 리포트를 만들었어요.');
      return;
    }
    if (hit('pmPrint')) { try { window.print(); } catch (e) {} return; }
    if (hit('pmToApply')) {
      var el = $('pmTrial'); if (el) { try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }
      var n = $('pmAppName'); if (n) { try { n.focus({ preventScroll: true }); } catch (e) {} }
      return;
    }
    var cp = t.closest ? t.closest('[data-pm-copy]') : null;
    if (cp) {
      copyText(String(cp.getAttribute('data-pm-copy') || '')).then(function (ok) { toast(ok ? '신청 내용을 복사했어요.' : '복사 권한이 없어요. 길게 눌러 복사해 주세요.'); });
    }
  }
  function onProductSubmit(ev) {
    if (!ev.target || ev.target.id !== 'pmApplyForm') return;
    ev.preventDefault();
    var D = AID.PRODUCT_MODE;
    var name = ($('pmAppName').value || '').replace(/\s+/g, ' ').trim();
    var region = ($('pmAppRegion').value || '').replace(/\s+/g, ' ').trim();
    var email = ($('pmAppEmail').value || '').trim();
    var indKey = $('pmAppIndustry').value || 'general';
    var consent = $('pmAppConsent').checked;
    var err = $('pmApplyErr');
    function fail(msg) { if (err) { err.textContent = msg; err.hidden = false; } toast(msg); return; }
    if (!name) return fail('업체명을 입력해 주세요.');
    if (!region) return fail('지역을 입력해 주세요.');
    if (!email || !PM_EMAIL_RE.test(email)) return fail('연락 이메일을 올바른 형식(name@example.com)으로 입력해 주세요.');
    if (!consent) return fail('안내 동의에 체크해 주세요. (진단까지만 무료 · 후속 유료 · 강요 없음)');
    if (err) err.hidden = true;
    var list = pmApps();
    var ind = AID.industryOf(indKey);
    var item = { name: name, industry: indKey, industryLabel: ind.label, region: region, email: email, date: todayStr() };
    list.push(item);
    lsSet(K_PM_APPS, JSON.stringify(list));
    var promptText = '[AI추천대장 무료 시범 진단 신청]\n· 업체명: ' + name + '\n· 업종: ' + ind.label + '\n· 지역: ' + region + '\n· 연락 이메일: ' + email + '\n· 안내 확인: ' + D.trial.consent + '\n· 신청일: ' + item.date + '\n\n신청 순번: ' + list.length + ' / ' + D.trial.total + '곳';
    var res = $('pmApplyResult');
    if (res) {
      res.innerHTML = '<div class="pm-app-result"><p class="pm-app-ok">✅ 신청 내용이 이 브라우저에 저장됐습니다. 아래 [대표님께 신청 보내기]를 누르면 대표님께 전달됩니다.</p>' +
        '<div class="form-actions"><a class="btn btn-gold" id="pmPromptLink" href="prompt:' + encodeURIComponent(promptText) + '">📨 대표님께 신청 보내기</a>' +
        '<button class="btn btn-line" type="button" data-pm-copy="' + esc(promptText) + '">📋 신청 내용 복사</button></div>' +
        '<pre class="pm-prompt-pre" aria-label="신청 내용">' + esc(promptText) + '</pre></div>';
    }
    var w = $('pmAppListWrap'); if (w) w.innerHTML = pmApplyListHtml();
    var c = $('pmTrialCount'); if (c) c.innerHTML = '현재 신청 <b>' + list.length + '</b> / ' + D.trial.total + '곳';
    ev.target.reset();
    if (list.length >= D.trial.total) toast('무료 시범 10곳이 모두 찼습니다. 다음 차수는 유료입니다.');
    else toast('무료 시범 진단 신청을 저장했어요 (' + list.length + ' / ' + D.trial.total + '곳).');
  }

  /* ============================================================
     🕳️ 4단계 누수 진단 & 후기 QR 세팅팩 (v0.6 · 39회차 2번)
     · ① 4단계 누수 체크표 — 클릭 → 저장 → 길찾기/전화 → 리뷰
     · ② 지도 4곳 정보 통일 — 네이버 플레이스 · 카카오맵 · 구글맵 · 당근 비즈프로필
     · ③ 후기 QR 안내문 1장 생성기 — A4 / 카드형(A6) · 인쇄(window.print) · 내장 QR
     ============================================================ */
  var K_LK = 'aid_leak_v1_';      /* 4단계 체크 — 사업장×항목 */
  var K_LKBIZ = 'aid_leak_biz_v1';
  var K_LKTAB = 'aid_leak_tab_v1';
  var K_LK4 = 'aid_lk4_v1_';      /* 지도 4곳 일치 체크 */
  var K_LKQR = 'aid_lkqr_v1';     /* 후기 QR 안내문 입력값 */
  var LK_TABS = ['check', 'map4', 'qr'];

  function lkKit() { return AID.LEAK_KIT || null; }
  function lkBizList() { var L = lkKit(); return (L && L.biz) || []; }
  function lkBizById(id) {
    var list = lkBizList();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[0] || null;
  }
  function lkGet(bizId, itemId) { return lsGet(K_LK + bizId + '_' + itemId, null) === '1'; }
  function lkSet(bizId, itemId, on) { lsSet(K_LK + bizId + '_' + itemId, on ? '1' : '0'); }
  function lkStats(biz) {
    var done = 0, total = 0;
    lkKit().stages.forEach(function (st) {
      st.items.forEach(function (it) { total++; if (lkGet(biz.id, it.id)) done++; });
    });
    return { done: done, total: total, pct: total ? Math.round(done / total * 100) : 0 };
  }
  function lkStageStats(biz, st) {
    var done = 0, total = st.items.length;
    st.items.forEach(function (it) { if (lkGet(biz.id, it.id)) done++; });
    var leak = total - done;
    return { done: done, total: total, leak: leak, pct: total ? Math.round(done / total * 100) : 0, leakPct: total ? Math.round(leak / total * 100) : 0 };
  }
  function lkBottleneckTip(s) {
    if (s.id === 'click') return '검색·지도 카드에서 클릭이 안 되면 뒤 3단계는 아예 시작되지 않습니다. 대표 사진·지역+업종 키워드·최근 리뷰부터 손보세요.';
    if (s.id === 'save') return '들어온 손님이 저장을 눌러야 다시 찾습니다. 영업시간·메뉴 가격(텍스트)·주차·소식·예약 경로를 한 번에 채우세요.';
    if (s.id === 'go') return '저장한 손님이 헤매면 도착 전에 이탈합니다. 지도 핀·입구 사진·주차 안내·전화 응대를 점검하세요.';
    return '다녀간 손님이 후기를 남겨야 다음 손님이 옵니다. 리뷰 요청 접점(후기 QR 안내문)과 24시간 내 답글을 만드세요.';
  }
  function lkAnalyze(bizId) {
    var L = lkKit(); var biz = lkBizById(bizId);
    if (!L || !biz) return null;
    var stages = L.stages.map(function (st) {
      var s = lkStageStats(biz, st);
      s.id = st.id; s.no = st.no; s.title = st.title; s.icon = st.icon; s.sub = st.sub;
      s.weight = (L.stageWeights && L.stageWeights[st.id]) || 1;
      s.score = Math.round(s.leakPct * s.weight * 10) / 10;
      return s;
    });
    var done = 0, total = 0;
    stages.forEach(function (s) { done += s.done; total += s.total; });
    var checkedAny = done > 0;
    var bottleneck = null;
    if (checkedAny) {
      stages.forEach(function (s) {
        if (s.leak <= 0) return;
        if (!bottleneck || s.score > bottleneck.score || (s.score === bottleneck.score && s.no < bottleneck.no)) bottleneck = s;
      });
    }
    /* 우선순위 3 — 체크 안 된 항목을 앞 단계부터, 남는 자리는 「유지 점검」으로 채움 */
    var fixes = [];
    L.stages.forEach(function (st) {
      st.items.forEach(function (it) {
        if (!lkGet(biz.id, it.id)) {
          fixes.push({ kind: 'fix', stageNo: st.no, stageTitle: st.title, stageId: st.id, icon: st.icon, title: it.title, help: it.help });
        }
      });
    });
    var priorities = fixes.slice(0, 3);
    var mi = 0;
    while (priorities.length < 3 && L.maintain && mi < L.maintain.length) {
      var m = L.maintain[mi++];
      priorities.push({ kind: 'keep', stageNo: 0, stageTitle: '유지 점검', stageId: 'keep', icon: '♻️', title: m.title, help: m.help });
    }
    mi = 0;
    while (priorities.length < 3 && L.maintain && L.maintain.length) {
      var m2 = L.maintain[mi++ % L.maintain.length];
      priorities.push({ kind: 'keep', stageNo: 0, stageTitle: '유지 점검', stageId: 'keep', icon: '♻️', title: m2.title, help: m2.help });
    }
    return {
      biz: biz, stages: stages, done: done, total: total,
      pct: total ? Math.round(done / total * 100) : 0,
      checkedAny: checkedAny, bottleneck: bottleneck, fixes: fixes, priorities: priorities
    };
  }
  function lkPrioText(an) {
    var lines = ['[' + an.biz.name + ' · 4단계 누수 진단 우선순위 3]'];
    if (an.bottleneck) lines.push('가장 큰 병목: ' + an.bottleneck.title + ' — ' + an.bottleneck.total + '개 중 ' + an.bottleneck.leak + '개 누수 (' + an.bottleneck.leakPct + '%)');
    else lines.push('가장 큰 병목: 없음 — 4단계 전부 통과');
    lines.push('통과율: ' + an.pct + '% (' + an.done + ' / ' + an.total + ')');
    an.priorities.forEach(function (p, i) { lines.push((i + 1) + '. [' + p.stageTitle + '] ' + p.title + ' — ' + p.help); });
    lines.push('※ ' + todayStr() + ' 기준 · AI추천대장 4단계 누수 진단');
    return lines.join('\n');
  }
  function lkSummaryHtml(an) {
    if (!an) return '';
    if (!an.checkedAny) {
      return '<div class="card lk-summary lk-summary-empty" id="lkSummaryCard">' +
        '<h3 class="card-title">🩺 아직 체크한 항목이 없습니다</h3>' +
        '<p class="card-sub">아래 4단계 체크표에서 우리 가게에 해당하는 항목을 체크하세요. 체크하는 순간 <b>가장 큰 병목 단계</b>와 <b>바로 고칠 우선순위 3가지</b>가 이 자리에 자동으로 계산됩니다. (15개 항목 · 이 브라우저에만 저장)</p>' +
        '</div>';
    }
    var b = an.bottleneck;
    var ringLen = 263.89;
    var html = [];
    html.push('<div class="card lk-summary" id="lkSummaryCard">');
    html.push('<div class="lk-sum-top">' +
      '<div class="ring" aria-hidden="true"><svg viewBox="0 0 100 100">' +
        '<circle cx="50" cy="50" r="42" fill="none" stroke="#ECE5D6" stroke-width="9"></circle>' +
        '<circle cx="50" cy="50" r="42" fill="none" stroke="#C99B3F" stroke-width="9" stroke-linecap="round" stroke-dasharray="263.89" stroke-dashoffset="' + (ringLen * (1 - an.pct / 100)).toFixed(1) + '" style="transition:stroke-dashoffset .5s ease"></circle>' +
      '</svg><div class="ring-num"><span>' + an.pct + '%</span><small>' + an.done + ' / ' + an.total + '</small></div></div>' +
      '<div class="lk-bottleneck">' +
        '<span class="lk-bot-eyebrow">🕳️ 가장 큰 병목 단계</span>' +
        (b ? '<h3 class="lk-bot-title"><span class="lk-bot-ic">' + b.icon + '</span>' + esc(b.title) + '</h3>' +
             '<p class="lk-bot-desc">' + b.total + '개 중 <b>' + b.leak + '개 누수</b> (누수율 ' + b.leakPct + '%). ' + esc(lkBottleneckTip(b)) + '</p>'
           : '<h3 class="lk-bot-title"><span class="lk-bot-ic">🎉</span>병목 없음 — 4단계 전부 통과</h3>' +
             '<p class="lk-bot-desc">15개 항목이 모두 체크됐습니다. 아래 <b>유지 점검</b>으로 지금 상태를 지키고, 30일마다 다시 점검하세요.</p>') +
      '</div>' +
    '</div>');
    html.push('<div class="lk-funnel">' + an.stages.map(function (s) {
      var cls = s.leak === 0 ? 'ok' : (s.leakPct >= 50 ? 'low' : 'mid');
      var bot = (b && b.id === s.id) ? ' is-bottleneck' : '';
      var shortName = s.title.replace(/^\d+\s*단계\s*·\s*/, '');
      return '<div class="lk-fn-item ' + cls + bot + '" data-lk-fn="' + s.id + '">' +
        '<div class="lk-fn-top"><span class="lk-fn-no">' + s.no + '단계</span><span class="lk-fn-name">' + esc(shortName) + '</span>' +
          (bot ? '<span class="lk-fn-bot">병목</span>' : (s.leak === 0 ? '<span class="lk-fn-ok">통과</span>' : '')) + '</div>' +
        '<div class="lk-fn-bar"><i style="width:' + s.pct + '%"></i></div>' +
        '<div class="lk-fn-meta"><span>' + s.done + ' / ' + s.total + '</span><b>누수 ' + s.leakPct + '%</b></div>' +
      '</div>';
    }).join('') + '</div>');
    html.push('<div class="lk-prio-head"><h4>⚡ 바로 고칠 우선순위 3</h4><button type="button" class="btn btn-line btn-sm" id="lkCopyPrio">📋 복사</button></div>');
    html.push('<ol class="lk-prio-list">' + an.priorities.map(function (p, i) {
      return '<li class="lk-prio' + (p.kind === 'keep' ? ' keep' : '') + '">' +
        '<span class="lk-prio-no">' + (i + 1) + '</span>' +
        '<div class="lk-prio-body">' +
          '<span class="lk-prio-stage">' + (p.icon ? p.icon + ' ' : '') + esc(p.stageTitle) + '</span>' +
          '<b class="lk-prio-title">' + esc(p.title) + '</b>' +
          '<span class="lk-prio-help">' + esc(p.help) + '</span>' +
        '</div></li>';
    }).join('') + '</ol>');
    html.push('<p class="lk-method">계산 기준 · 병목 점수 = 단계 누수율 × 가중치(클릭 1.3 · 저장 1.2 · 길찾기 1.15 · 리뷰 1.1). 누수가 가장 큰 단계를 「병목」으로, 체크 안 된 항목을 앞 단계부터 3개까지 「우선순위」로 고릅니다.</p>');
    html.push('</div>');
    return html.join('');
  }
  function lkSubtabsHtml() {
    var tabs = [
      { id: 'check', label: '🕳️ 4단계 누수 체크표' },
      { id: 'map4', label: '🗺️ 지도 4곳 정보 통일' },
      { id: 'qr', label: '🖼️ 후기 QR 안내문' }
    ];
    return '<div class="lk-subtabs" id="lkSubtabs" role="tablist" aria-label="4단계 누수 진단 &amp; QR 팩 메뉴">' + tabs.map(function (t) {
      var on = state.lkTab === t.id;
      return '<button type="button" role="tab" id="lkTab-' + t.id + '" aria-selected="' + (on ? 'true' : 'false') + '" aria-controls="lkPanel-' + t.id + '" class="lk-subtab' + (on ? ' active' : '') + '" data-lk-tab="' + t.id + '">' + t.label + '</button>';
    }).join('') + '</div>';
  }
  function lkBizTabsHtml(biz) {
    return '<div class="lk-biz-tabs" role="tablist" aria-label="진단할 사업장">' + lkBizList().map(function (b) {
      var s = lkStats(b), on = b.id === biz.id;
      return '<button type="button" role="tab" aria-selected="' + (on ? 'true' : 'false') + '" class="lk-biz-tab' + (on ? ' active' : '') + '" data-lk-biz="' + esc(b.id) + '">' +
        '<span class="lk-biz-ic" aria-hidden="true">' + b.icon + '</span>' +
        '<span class="lk-biz-name">' + esc(b.name) + '</span>' +
        '<span class="lk-biz-region">' + esc(b.region) + '</span>' +
        '<span class="lk-biz-pct">' + s.done + ' / ' + s.total + ' · ' + s.pct + '%</span>' +
      '</button>';
    }).join('') + '</div>';
  }
  function lkCheckPanelHtml(biz) {
    var L = lkKit(); var an = lkAnalyze(biz.id);
    var html = [];
    html.push(lkBizTabsHtml(biz));
    html.push('<div id="lkSummary">' + lkSummaryHtml(an) + '</div>');
    html.push('<div class="lk-tools">' +
      '<button type="button" class="btn btn-line btn-sm" id="lkReset" data-lk-reset="' + esc(biz.id) + '">↺ 이 사업장 체크 초기화</button>' +
      '<a class="btn btn-line btn-sm" href="#profile">📍 지역 프로필 점검과 함께 보기</a>' +
      '<button type="button" class="btn btn-navy btn-sm" id="lkGoQr" data-lk-tab="qr">🖼️ 후기 QR 안내문 만들기 →</button>' +
      '</div>');
    L.stages.forEach(function (st) {
      var ss = lkStageStats(biz, st);
      html.push('<div class="card lk-stage" data-lk-stage="' + st.id + '">' +
        '<div class="lk-stage-head">' +
          '<span class="lk-stage-ic" aria-hidden="true">' + st.icon + '</span>' +
          '<div class="lk-stage-title"><h3>' + esc(st.title) + '</h3><p>' + esc(st.sub) + '</p></div>' +
          '<span class="lk-stage-prog' + (ss.leak === 0 ? ' full' : '') + '" id="lkStageProg-' + st.id + '">' + ss.done + ' / ' + ss.total + (ss.leak === 0 ? ' · 통과' : ' · 누수 ' + ss.leakPct + '%') + '</span>' +
        '</div>' +
        '<div class="lk-items">' + st.items.map(function (it) {
          var on = lkGet(biz.id, it.id);
          return '<label class="lk-item' + (on ? ' done' : '') + '">' +
            '<input type="checkbox" data-lk-biz="' + esc(biz.id) + '" data-lk-item="' + esc(it.id) + '"' + (on ? ' checked' : '') + '>' +
            '<span class="lk-box" aria-hidden="true">✓</span>' +
            '<span class="lk-item-body"><span class="lk-item-title">' + esc(it.title) + '</span>' +
            '<span class="lk-help">' + esc(it.help) + '</span></span></label>';
        }).join('') + '</div>' +
      '</div>');
    });
    html.push('<div class="disclaimer">🕳️ 체크 상태는 이 브라우저(localStorage)에만 저장되며 실제 플레이스는 바뀌지 않습니다. 2026-12-28 기준 항목으로, 업종마다 맞지 않는 항목은 도움말을 보고 판단해 주세요.</div>');
    return html.join('');
  }
  function lkRefreshCheck(bizId) {
    var biz = lkBizById(bizId);
    if (!biz || state.lkBiz !== bizId) return;
    var an = lkAnalyze(bizId);
    var sum = $('lkSummary');
    if (sum) sum.innerHTML = lkSummaryHtml(an);
    var pct = document.querySelector('.lk-biz-tab[data-lk-biz="' + bizId + '"] .lk-biz-pct');
    if (pct) pct.textContent = an.done + ' / ' + an.total + ' · ' + an.pct + '%';
    lkKit().stages.forEach(function (st) {
      var el = $('lkStageProg-' + st.id);
      if (!el) return;
      var ss = lkStageStats(biz, st);
      el.textContent = ss.done + ' / ' + ss.total + (ss.leak === 0 ? ' · 통과' : ' · 누수 ' + ss.leakPct + '%');
      el.classList.toggle('full', ss.leak === 0);
    });
  }

  /* ---------- ② 지도 4곳 정보 통일 ---------- */
  function lk4Get(bizId, rowId, platId) { return lsGet(K_LK4 + bizId + '_' + rowId + '_' + platId, null) === '1'; }
  function lk4Stats(bizId) {
    var L = lkKit();
    var total = L.mapRows.length * L.platforms.length, done = 0;
    var perPlat = {}, perRow = {};
    L.platforms.forEach(function (p) { perPlat[p.id] = 0; perRow[p.id] = []; });
    var rowMiss = {};
    L.mapRows.forEach(function (r) {
      rowMiss[r.id] = [];
      L.platforms.forEach(function (p) {
        if (lk4Get(bizId, r.id, p.id)) { done++; perPlat[p.id]++; }
        else { rowMiss[r.id].push(p.id); }
      });
    });
    return { done: done, total: total, pct: total ? Math.round(done / total * 100) : 0, perPlat: perPlat, rowMiss: rowMiss };
  }
  function lk4SummaryHtml(biz) {
    var L = lkKit(); var s = lk4Stats(biz.id);
    var html = [];
    html.push('<div class="lk4-sum">' +
      '<div class="lk4-sum-head"><b>4곳 일치율</b> <span>' + s.done + ' / ' + s.total + ' · ' + s.pct + '%</span></div>' +
      '<div class="lk4-plats">' + L.platforms.map(function (p) {
        var n = s.perPlat[p.id], full = n === L.mapRows.length;
        return '<span class="lk4-plat-chip' + (full ? ' full' : '') + '">' + esc(p.name) + ' <b>' + n + ' / ' + L.mapRows.length + '</b>' + (full ? ' ✓' : '') + '</span>';
      }).join('') + '</div>');
    var missLines = [];
    L.platforms.forEach(function (p) {
      var miss = L.mapRows.filter(function (r) { return s.rowMiss[r.id].indexOf(p.id) >= 0; }).map(function (r) { return r.name; });
      if (miss.length) missLines.push('<li><b>' + esc(p.name) + '</b> — ' + esc(miss.join(' · ')) + '</li>');
    });
    if (!missLines.length) html.push('<p class="lk4-allok">✅ 4곳 모두 같은 문장으로 통일됐습니다. 이제 4단계 리뷰(QR 안내문)로 넘어가세요.</p>');
    else html.push('<p class="lk4-miss-title">빠진 곳 — 이 지도에 아직 같은 문장이 없습니다</p><ul class="lk4-miss">' + missLines.join('') + '</ul>');
    html.push('</div>');
    return html.join('');
  }
  function lkMapPanelHtml(biz) {
    var L = lkKit();
    var s = lk4Stats(biz.id);
    var html = [];
    html.push(lkBizTabsHtml(biz));
    html.push('<div class="notice notice-info">🗺️ 같은 사실은 <b>4곳에 같은 문장</b>으로. 손님이 어느 지도에서 보든 영업시간·대표메뉴·주차·소개글이 다르면 저장·길찾기 전에 신뢰가 깎입니다. 각 칸은 「그 지도에 기준값과 똑같이 적혀 있는지」를 체크합니다.</div>');
    html.push('<div class="card lk4-card">');
    html.push('<div class="lk4-head"><h3 class="card-title">🗺️ 지도 4곳 정보 통일 체크리스트</h3><span class="lk4-count" id="lk4Count">' + s.done + ' / ' + s.total + ' 일치</span></div>');
    html.push('<p class="card-sub">' + biz.icon + ' ' + esc(biz.name) + ' 기준값입니다. 기준값을 복사해 4곳에 같은 문장으로 붙여 넣고, 일치하는 곳을 체크하세요.</p>');
    html.push('<div class="lk4-scroll"><table class="lk4-table"><thead><tr><th scope="col" class="lk4-th-base">기준 항목 · 기준값</th>' +
      L.platforms.map(function (p) {
        return '<th scope="col" class="lk4-th-plat"><a href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer" title="' + esc(p.name) + ' 열기 ↗">' + esc(p.name) + '<span aria-hidden="true"> ↗</span></a></th>';
      }).join('') + '</tr></thead><tbody>');
    L.mapRows.forEach(function (row) {
      var base = (biz.base && biz.base[row.id]) || '';
      html.push('<tr><th scope="row" class="lk4-rowhead">' +
        '<span class="lk4-rowname">' + row.icon + ' ' + esc(row.name) + '</span>' +
        '<span class="lk4-base">' + esc(base) + '</span>' +
        '<button type="button" class="lk4-copy" data-lk4-copy="' + esc(base) + '" aria-label="' + esc(row.name) + ' 기준값 복사">📋 기준값 복사</button>' +
        '<span class="lk4-rowhelp">' + esc(row.help) + '</span>' +
        '</th>' +
        L.platforms.map(function (p) {
          var on = lk4Get(biz.id, row.id, p.id);
          return '<td class="lk4-td"><label class="lk4-cell' + (on ? ' done' : '') + '" title="' + esc(p.name + ' · ' + row.name) + '">' +
            '<input type="checkbox" data-lk4-biz="' + esc(biz.id) + '" data-lk4-row="' + esc(row.id) + '" data-lk4-plat="' + esc(p.id) + '"' + (on ? ' checked' : '') + ' aria-label="' + esc(p.name + ' ' + row.name + ' 일치') + '">' +
            '<span class="lk4-box" aria-hidden="true">✓</span></label></td>';
        }).join('') + '</tr>');
    });
    html.push('</tbody></table></div>');
    html.push('<div id="lk4Summary">' + lk4SummaryHtml(biz) + '</div>');
    html.push('<div class="lk-tools"><button type="button" class="btn btn-line btn-sm" id="lk4Reset" data-lk4-reset="' + esc(biz.id) + '">↺ 이 사업장 통일 체크 초기화</button></div>');
    html.push('</div>');
    html.push('<div class="disclaimer">🗺️ 4곳 = 네이버 플레이스 · 카카오맵 · 구글맵 · 당근 비즈프로필(당근마켓 「내 가게」). 체크 상태는 이 브라우저에만 저장됩니다.</div>');
    return html.join('');
  }
  function lkRefreshMap4(bizId) {
    var biz = lkBizById(bizId);
    if (!biz || state.lkBiz !== bizId) return;
    var s = lk4Stats(bizId);
    var sum = $('lk4Summary');
    if (sum) sum.innerHTML = lk4SummaryHtml(biz);
    var cnt = $('lk4Count');
    if (cnt) cnt.textContent = s.done + ' / ' + s.total + ' 일치';
  }

  /* ---------- ③ 후기 QR 안내문 1장 생성기 ---------- */
  function lkQrDefault() { return { name: '', intro: '', benefit: '', link: '', format: 'a4' }; }
  function lkQrLoad() {
    var d = lkQrDefault();
    var v = lsJSON(K_LKQR, null);
    if (v && typeof v === 'object') {
      ['name', 'intro', 'benefit', 'link', 'format'].forEach(function (k) { if (typeof v[k] === 'string') d[k] = v[k]; });
    }
    if (d.format !== 'card') d.format = 'a4';
    return d;
  }
  function lkQrSave() { try { lsSet(K_LKQR, JSON.stringify(state.lkQr || lkQrDefault())); } catch (e) {} }
  function qrLinkValid(link) { return /^https?:\/\/[^\s]+$/i.test(String(link || '').trim()); }
  function qrSvgFor(link) {
    if (typeof qrcode !== 'function' || !link) return '';
    try {
      if (qrcode.stringToBytesFuncs && qrcode.stringToBytesFuncs['UTF-8']) qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
      var q = qrcode(0, 'M');
      q.addData(link);
      q.make();
      return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true, alt: '후기 작성 QR 코드' });
    } catch (e) { return ''; }
  }
  function lkQrPanelHtml(biz) {
    var L = lkKit(); var q = state.lkQr || lkQrDefault();
    var P = L.qrPresets || {};
    var isCard = q.format === 'card';
    var html = [];
    html.push('<div class="card lk-qr-form" id="lkQrForm">');
    html.push('<h3 class="card-title">🖼️ 후기 QR 안내문 1장 만들기</h3>');
    html.push('<p class="card-sub">매장명·안내 문구·리뷰 링크를 넣으면 QR이 들어간 안내문 미리보기가 바로 만들어집니다. 아래 <b>[인쇄 / PDF 저장]</b>으로 A4 포스터나 카드형(A6)으로 뽑으세요.</p>');
    html.push('<div class="lk-presets"><span class="lk-presets-label">원클릭 예시</span>' +
      Object.keys(P).map(function (k) {
        return '<button type="button" class="btn btn-line btn-sm lk-preset" data-lkqr-preset="' + esc(k) + '">' + esc(P[k].label) + '</button>';
      }).join('') + '</div>');
    html.push('<div class="lk-qr-grid">' +
      '<label class="field"><span class="field-label">매장명 <em>*</em></span><input id="qrName" type="text" maxlength="30" placeholder="예: 마초마린카페" autocomplete="off" value="' + esc(q.name) + '"></label>' +
      '<label class="field"><span class="field-label">한 줄 소개 <small>(선택)</small></span><input id="qrIntro" type="text" maxlength="70" placeholder="예: 포항역 차로 3분 · 9.77톤 배가 전시된 카페 · 09:00~22:00 (화요일 휴무)" autocomplete="off" value="' + esc(q.intro) + '"></label>' +
      '<label class="field"><span class="field-label">리뷰 안내·혜택 문구 <small>(선택)</small></span><input id="qrBenefit" type="text" maxlength="70" placeholder="예: 사진 3장·200자 리뷰 시 아메리카노/디저트" autocomplete="off" value="' + esc(q.benefit) + '"></label>' +
      '<label class="field"><span class="field-label">리뷰 링크 <em>*</em> <small>— 네이버 플레이스 「방문자 리뷰」 주소</small></span><input id="qrLink" type="url" inputmode="url" maxlength="220" placeholder="https://m.place.naver.com/restaurant/…/review/visitor" autocomplete="off" value="' + esc(q.link) + '"></label>' +
    '</div>');
    html.push('<p class="lk-qr-err" id="qrErr" role="alert" hidden></p>');
    html.push('<div class="lk-caution">⚠️ <b>안내</b> — ' + esc(L.qrCaution) + '</div>');
    html.push('<div class="lk-format-row"><span class="field-label">형식</span><div class="seg lk-fmt-seg" role="group" aria-label="안내문 형식">' +
      '<button type="button" data-lkqr-format="a4" class="' + (!isCard ? 'active' : '') + '" aria-pressed="' + (!isCard ? 'true' : 'false') + '">📄 A4 포스터</button>' +
      '<button type="button" data-lkqr-format="card" class="' + (isCard ? 'active' : '') + '" aria-pressed="' + (isCard ? 'true' : 'false') + '">🪪 카드형 (A6)</button>' +
    '</div></div>');
    html.push('<div class="form-actions">' +
      '<button type="button" class="btn btn-gold" id="qrMake">✨ 안내문 만들기</button>' +
      '<button type="button" class="btn btn-navy" id="qrPrint">🖨️ 인쇄 / PDF 저장</button>' +
      '<button type="button" class="btn btn-line" id="qrCopyText">📋 안내문 문구 복사</button>' +
    '</div>');
    html.push('</div>');
    html.push('<div class="card lk-qr-preview-card">' +
      '<div class="lk-qr-preview-head no-print"><h3 class="card-title">👀 미리보기</h3><span class="lk-qr-preview-note" id="qrSizeNote">' + (isCard ? '카드형 A6 · 105×148mm' : 'A4 포스터 (A4 210×297mm 기준)') + '</span></div>' +
      '<div id="qrSheet" class="qr-sheet ' + (isCard ? 'qr-card' : 'qr-a4') + '" aria-label="후기 QR 안내문 미리보기"></div>' +
    '</div>');
    html.push('<div class="disclaimer">🖼️ 안내문은 이 브라우저에서만 만들어지며 외부로 전송되지 않습니다. QR은 내장 생성기로 그려 외부 CDN을 쓰지 않습니다. 인쇄 창에서 「PDF로 저장」을 고르면 파일로도 남길 수 있습니다.</div>');
    return html.join('');
  }
  function readQrInputs() {
    var q = state.lkQr || lkQrDefault();
    if ($('qrName')) q.name = $('qrName').value.replace(/\s+/g, ' ').trim();
    if ($('qrIntro')) q.intro = $('qrIntro').value.replace(/\s+/g, ' ').trim();
    if ($('qrBenefit')) q.benefit = $('qrBenefit').value.replace(/\s+/g, ' ').trim();
    if ($('qrLink')) q.link = $('qrLink').value.trim();
    state.lkQr = q;
    return q;
  }
  function renderQrSheet() {
    var sheet = $('qrSheet');
    if (!sheet) return;
    var q = state.lkQr || lkQrDefault();
    var name = String(q.name || '').trim();
    var intro = String(q.intro || '').trim();
    var benefit = String(q.benefit || '').trim();
    var link = String(q.link || '').trim();
    var hasLink = qrLinkValid(link);
    var svg = hasLink ? qrSvgFor(link) : '';
    var err = $('qrErr');
    if (err) {
      if (link && !hasLink) { err.textContent = '리뷰 링크는 http:// 또는 https://로 시작하는 주소여야 합니다.'; err.hidden = false; }
      else if (!link && name) { err.textContent = '리뷰 링크를 넣어야 QR이 만들어집니다.'; err.hidden = false; }
      else { err.hidden = true; err.textContent = ''; }
    }
    sheet.className = 'qr-sheet ' + (q.format === 'card' ? 'qr-card' : 'qr-a4');
    var codeHtml = svg
      ? '<div class="qr-code" id="qrCode">' + svg + '</div>'
      : '<div class="qr-code qr-code-empty" id="qrCode"><span>' + (link && !hasLink ? '링크 형식을 확인하세요' : '리뷰 링크를 입력하면<br>QR이 여기에 생깁니다') + '</span></div>';
    sheet.innerHTML = '<div class="qr-inner">' +
      '<div class="qr-head"><span class="qr-badge">NAVER REVIEW</span><span class="qr-head-sub">네이버 플레이스 방문자 리뷰</span></div>' +
      '<h3 class="qr-store' + (name ? '' : ' is-empty') + '">' + (name ? esc(name) : '매장명을 입력하세요') + '</h3>' +
      (intro ? '<p class="qr-intro">' + esc(intro) + '</p>' : '') +
      '<div class="qr-code-wrap">' + codeHtml +
        '<div class="qr-scan"><b>휴대폰 카메라로<br>QR을 찍어 주세요</b><span>네이버 앱 카메라·렌즈로도 열립니다</span></div>' +
      '</div>' +
      (benefit ? '<div class="qr-benefit">' + esc(benefit) + '</div>' : '<div class="qr-benefit qr-benefit-empty">솔직한 후기 한 줄을 남겨 주시면 큰 힘이 됩니다</div>') +
      '<ol class="qr-steps"><li><i>1</i><span>QR 찍기</span></li><li><i>2</i><span>네이버 로그인</span></li><li><i>3</i><span>사진·후기 남기기</span></li></ol>' +
      (benefit ? '<p class="qr-consent">※ 혜택을 받고 후기를 남기셨다면 그 사실을 함께 밝혀 주세요.</p>' : '') +
      (hasLink ? '<p class="qr-link"><span>리뷰 링크</span><code>' + esc(link) + '</code></p>' : '') +
      '<p class="qr-foot">' + (name ? esc(name) + ' · ' : '') + '함께해 주셔서 감사합니다</p>' +
    '</div>';
  }
  function applyQrPreset(key) {
    var L = lkKit(); var p = L.qrPresets && L.qrPresets[key];
    if (!p) return;
    var fmt = (state.lkQr && state.lkQr.format) || 'a4';
    state.lkQr = { name: p.name, intro: p.intro, benefit: p.benefit, link: p.link, format: fmt };
    var map = { qrName: p.name, qrIntro: p.intro, qrBenefit: p.benefit, qrLink: p.link };
    Object.keys(map).forEach(function (id) { var el = $(id); if (el) el.value = map[id]; });
    lkQrSave();
    renderQrSheet();
    toast(p.name + ' 예시를 불러왔어요 — 미리보기와 QR이 바뀌었습니다.');
    try { var s = $('qrSheet'); if (s && s.scrollIntoView) s.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
  }
  function updateQrFormatUi() {
    var q = state.lkQr || lkQrDefault();
    var btns = document.querySelectorAll('#lkQrForm [data-lkqr-format]');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-lkqr-format') === q.format;
      btns[i].classList.toggle('active', on);
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    var note = $('qrSizeNote');
    if (note) note.textContent = q.format === 'card' ? '카드형 A6 · 105×148mm' : 'A4 포스터 (A4 210×297mm 기준)';
  }
  function qrPlainText() {
    var q = state.lkQr || lkQrDefault();
    var parts = [];
    if (q.name) parts.push('[' + q.name + ' 후기 안내]');
    if (q.intro) parts.push(q.intro);
    parts.push('휴대폰 카메라로 QR을 찍어 네이버 방문자 리뷰를 남겨 주세요.');
    if (q.benefit) parts.push(q.benefit);
    if (qrLinkValid(q.link)) parts.push('리뷰 링크: ' + q.link);
    if (q.benefit) parts.push('※ 혜택을 받고 후기를 남기셨다면 그 사실을 함께 밝혀 주세요.');
    return parts.join('\n');
  }
  function printQrSheet() {
    var q = readQrInputs();
    renderQrSheet();
    if (!qrLinkValid(q.link)) { toast('리뷰 링크를 먼저 입력해 주세요.'); var l = $('qrLink'); if (l) { try { l.focus(); } catch (e) {} } return; }
    if (!String(q.name || '').trim()) { toast('매장명을 먼저 입력해 주세요.'); var n = $('qrName'); if (n) { try { n.focus(); } catch (e) {} } return; }
    lkQrSave();
    document.body.classList.add('print-qr');
    try { window.print(); } catch (e) {}
  }
  function renderLeak() {
    var el = $('leakBody');
    var L = lkKit();
    if (!el || !L) return;
    var biz = lkBizById(state.lkBiz || 'machomarine');
    if (!biz) return;
    state.lkBiz = biz.id;
    if (LK_TABS.indexOf(state.lkTab) < 0) state.lkTab = 'check';
    if (!state.lkQr) state.lkQr = lkQrLoad();
    var html = [];
    html.push(lkSubtabsHtml());
    html.push('<div class="lk-panel" id="lkPanel-' + state.lkTab + '" role="tabpanel" aria-labelledby="lkTab-' + state.lkTab + '">');
    if (state.lkTab === 'map4') html.push(lkMapPanelHtml(biz));
    else if (state.lkTab === 'qr') html.push(lkQrPanelHtml(biz));
    else html.push(lkCheckPanelHtml(biz));
    html.push('</div>');
    el.innerHTML = html.join('');
    if (state.lkTab === 'qr') renderQrSheet();
  }
  function onLeakChange(ev) {
    var t = ev.target;
    if (!t || !t.getAttribute) return;
    var itemId = t.getAttribute('data-lk-item');
    if (itemId) {
      var bizId = t.getAttribute('data-lk-biz');
      lkSet(bizId, itemId, t.checked);
      var lab = t.closest ? t.closest('.lk-item') : null;
      if (lab) lab.classList.toggle('done', t.checked);
      lkRefreshCheck(bizId);
      toast(t.checked ? '체크했어요 — 병목과 우선순위를 다시 계산했습니다.' : '체크를 풀었어요.');
      return;
    }
    var rowId = t.getAttribute('data-lk4-row');
    if (rowId) {
      var platId = t.getAttribute('data-lk4-plat');
      var bId = t.getAttribute('data-lk4-biz');
      lsSet(K_LK4 + bId + '_' + rowId + '_' + platId, t.checked ? '1' : '0');
      var cell = t.closest ? t.closest('.lk4-cell') : null;
      if (cell) cell.classList.toggle('done', t.checked);
      lkRefreshMap4(bId);
      toast(t.checked ? '일치 확인 — 이 기기에 저장됐습니다.' : '일치 체크를 풀었어요.');
    }
  }
  function onLeakClick(ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var sub = t.closest('[data-lk-tab]');
    if (sub) {
      state.lkTab = sub.getAttribute('data-lk-tab');
      lsSet(K_LKTAB, state.lkTab);
      renderLeak();
      try { window.scrollTo(0, 0); } catch (e) {}
      return;
    }
    var bizBtn = t.closest('.lk-biz-tab');
    if (bizBtn) {
      state.lkBiz = bizBtn.getAttribute('data-lk-biz');
      lsSet(K_LKBIZ, state.lkBiz);
      renderLeak();
      return;
    }
    var rs = t.closest('[data-lk-reset]');
    if (rs) {
      var b = lkBizById(rs.getAttribute('data-lk-reset'));
      if (!b) return;
      lkKit().stages.forEach(function (st) { st.items.forEach(function (it) { lsDel(K_LK + b.id + '_' + it.id); }); });
      renderLeak();
      toast(b.name + ' 4단계 체크를 처음으로 되돌렸어요.');
      return;
    }
    var r4 = t.closest('[data-lk4-reset]');
    if (r4) {
      var b4 = lkBizById(r4.getAttribute('data-lk4-reset'));
      if (!b4) return;
      lkKit().mapRows.forEach(function (r) { lkKit().platforms.forEach(function (p) { lsDel(K_LK4 + b4.id + '_' + r.id + '_' + p.id); }); });
      renderLeak();
      toast(b4.name + ' 지도 4곳 일치 체크를 처음으로 되돌렸어요.');
      return;
    }
    var cp4 = t.closest('[data-lk4-copy]');
    if (cp4) {
      copyText(String(cp4.getAttribute('data-lk4-copy') || '')).then(function (ok) { toast(ok ? '기준값을 복사했어요 — 그대로 붙여 넣으세요.' : '복사 권한이 없어요. 길게 눌러 복사해 주세요.'); });
      return;
    }
    if (t.closest('#lkCopyPrio')) {
      var an = lkAnalyze(state.lkBiz);
      if (!an || !an.checkedAny) { toast('먼저 체크표에서 항목을 체크해 주세요.'); return; }
      copyText(lkPrioText(an)).then(function (ok) { toast(ok ? '우선순위 3가지를 복사했어요.' : '복사 권한이 없어요.'); });
      return;
    }
    var pre = t.closest('[data-lkqr-preset]');
    if (pre) { applyQrPreset(pre.getAttribute('data-lkqr-preset')); return; }
    var fmt = t.closest('[data-lkqr-format]');
    if (fmt) {
      state.lkQr = state.lkQr || lkQrDefault();
      state.lkQr.format = fmt.getAttribute('data-lkqr-format') === 'card' ? 'card' : 'a4';
      lkQrSave();
      updateQrFormatUi();
      renderQrSheet();
      return;
    }
    if (t.closest('#qrMake')) {
      readQrInputs(); lkQrSave(); renderQrSheet();
      var q = state.lkQr;
      if (!qrLinkValid(q.link)) toast('리뷰 링크를 넣으면 QR이 만들어집니다.');
      else toast('후기 QR 안내문을 만들었어요.');
      try { var sh = $('qrSheet'); if (sh && sh.scrollIntoView) sh.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
      return;
    }
    if (t.closest('#qrPrint')) { printQrSheet(); return; }
    if (t.closest('#qrCopyText')) {
      readQrInputs();
      copyText(qrPlainText()).then(function (ok) { toast(ok ? '안내문 문구를 복사했어요.' : '복사 권한이 없어요.'); });
      return;
    }
  }
  function onLeakInput(ev) {
    var t = ev.target;
    if (!t || !t.id) return;
    if (['qrName', 'qrIntro', 'qrBenefit', 'qrLink'].indexOf(t.id) < 0) return;
    readQrInputs();
    lkQrSave();
    renderQrSheet();
  }

  /* ============================================================
     이벤트 연결
     ============================================================ */
  function bindEvents() {
    /* 상단 앱 설치 버튼 */
    var ti = $('topInstall');
    if (ti) ti.addEventListener('click', function () {
      if (window.PWAInstall && window.PWAInstall.open) window.PWAInstall.open();
      else toast('브라우저 메뉴의 [앱 설치]를 이용해 주세요.');
    });

    /* 업종 칩 */
    var indEl = $('indChips');
    if (indEl) indEl.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('.ind-chip') : null;
      if (b) selectIndustry(b.getAttribute('data-ind'));
    });

    /* 예시 채우기 */
    var dc = $('demoFillCafe'), dp = $('demoFillPension');
    if (dc) dc.addEventListener('click', function () { fillForm(AID.DEMO_PROFILES.cafe); toast('카페 예시(마초마린카페 · 포항 흥해)를 채웠어요.'); });
    if (dp) dp.addEventListener('click', function () { fillForm(AID.DEMO_PROFILES.pension); toast('펜션 예시(보문채펜션 · 경주 천북)를 채웠어요.'); });

    /* 사업장 폼 */
    var form = $('bizForm');
    if (form) form.addEventListener('submit', submitBizForm);

    /* 단계 바 */
    var sb = $('diagStepBar');
    if (sb) sb.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('.step-item') : null;
      if (!b) return;
      var s = parseInt(b.getAttribute('data-step'), 10);
      if (s === 1) { fillForm(state.profile || AID.DEMO_PROFILES.cafe); if (!state.profile) fillForm({ industry: 'cafe', name: '', region: '', detail: '', site: '', strengths: [], competitors: [] }); setDiagStep(1); return; }
      if (!state.profile || !state.questions.length) { toast('먼저 사업장 정보를 입력해 주세요.'); setDiagStep(1); return; }
      if (s === 2) { setDiagStep(2); return; }
      if (s === 3) {
        if (!state.report) { toast('먼저 [진단 리포트 받기]를 눌러 주세요.'); setDiagStep(2); return; }
        setDiagStep(3);
      }
    });

    /* 2단계 버튼 */
    var b1 = $('btnDemoAnswers'); if (b1) b1.addEventListener('click', loadDemoAnswers);
    var b2 = $('btnClearAnswers'); if (b2) b2.addEventListener('click', clearAnswersClick);
    var b3 = $('btnMakeReport'); if (b3) b3.addEventListener('click', makeReport);
    var b4 = $('btnMakeReport2'); if (b4) b4.addEventListener('click', makeReport);
    var b5 = $('btnEditProfile'); if (b5) b5.addEventListener('click', function () { fillForm(state.profile); setDiagStep(1); });

    /* 질문 필터 */
    var qf = $('qFilter');
    if (qf) qf.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('.chip') : null;
      if (!b) return;
      state.qFilter = b.getAttribute('data-filter');
      var chips = qf.querySelectorAll('.chip');
      for (var i = 0; i < chips.length; i++) chips[i].classList.toggle('active', chips[i] === b);
      applyQuestionFilter();
    });

    /* 질문 카드 이벤트 (위임) */
    var ql = $('qList');
    if (ql) {
      ql.addEventListener('input', function (ev) {
        if (ev.target && ev.target.classList && ev.target.classList.contains('q-input')) onQuestionInput(ev.target);
      });
      ql.addEventListener('click', function (ev) {
        var t = ev.target;
        var a = t.closest ? t.closest('a.plat-btn') : null;
        if (a) { onPlatformClick(a, ev); return; }
        var c = t.closest ? t.closest('.q-copy') : null;
        if (c) {
          var q = findQ(c.getAttribute('data-qid'));
          if (q) copyText(q.text).then(function (ok) { toast(ok ? '질문을 복사했어요.' : '복사 권한이 없어요. 질문을 길게 눌러 복사해 주세요.'); });
        }
      });
    }

    /* 리포트 — 부족 질문 '글 만들기' */
    var rp = $('diagStep3');
    if (rp) rp.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-make]') : null;
      if (!b) return;
      var q = findQ(b.getAttribute('data-make'));
      if (!q) return;
      state.factoryQ = q.text;
      state.factoryType = 'faq';
      state.autoGen = true;
      lsSet(K_FQ, q.text); lsSet(K_FT, 'faq');
      location.hash = '#factory';
    });

    /* 콘텐츠 공장 */
    var fc = $('factoryWeakChips');
    if (fc) fc.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('.chip') : null;
      if (!b) return;
      var qid = b.getAttribute('data-fqid');
      var q = findQ(qid);
      var txt = q ? q.text : '';
      if (!txt) return;
      $('factoryQ').value = txt;
      state.factoryQ = txt;
      lsSet(K_FQ, txt);
      var chips = fc.querySelectorAll('.chip');
      for (var i = 0; i < chips.length; i++) chips[i].classList.toggle('active', chips[i] === b);
    });
    var fqInput = $('factoryQ');
    if (fqInput) fqInput.addEventListener('input', function () { state.factoryQ = fqInput.value.trim(); lsSet(K_FQ, state.factoryQ); });
    var ft = $('factoryType');
    if (ft) ft.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('button') : null;
      if (!b) return;
      state.factoryType = b.getAttribute('data-type');
      lsSet(K_FT, state.factoryType);
      var bs = ft.querySelectorAll('button');
      for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('active', bs[i] === b);
    });
    var bg = $('btnGenerate'); if (bg) bg.addEventListener('click', generateDraft);
    var fo = $('factoryOut'); if (fo) fo.addEventListener('click', onFactoryOutClick);

    /* 30일 작전판 */
    var pw = $('planWeeks');
    if (pw) pw.addEventListener('change', function (ev) {
      var cb = ev.target;
      if (!cb || !cb.getAttribute || !cb.getAttribute('data-tid')) return;
      var tid = cb.getAttribute('data-tid');
      var lab = cb.closest('.task');
      if (cb.checked) lsSet(K_PLAN + tid, '1'); else lsDel(K_PLAN + tid);
      if (lab) lab.classList.toggle('done', cb.checked);
      updatePlanProgress();
    });
    var rpb = $('btnResetPlan'); if (rpb) rpb.addEventListener('click', resetPlan);

    /* 지역 프로필 점검 */
    var pv = $('view-profile');
    if (pv) {
      pv.addEventListener('change', onProfileChange);
      pv.addEventListener('click', onProfileClick);
    }

    /* 🕳️ 4단계 누수 진단 & 후기 QR 세팅팩 (v0.6) */
    var lv = $('view-leak');
    if (lv) {
      lv.addEventListener('change', onLeakChange);
      lv.addEventListener('click', onLeakClick);
      lv.addEventListener('input', onLeakInput);
    }
    window.addEventListener('beforeprint', function () {
      if (currentView() === 'leak' && state.lkTab === 'qr' && $('qrSheet')) document.body.classList.add('print-qr');
      else document.body.classList.remove('print-qr');
    });
    window.addEventListener('afterprint', function () { document.body.classList.remove('print-qr'); });

    /* 진단 상품 모드 */
    var pdv = $('view-product');
    if (pdv) {
      pdv.addEventListener('click', onProductClick);
      pdv.addEventListener('submit', onProductSubmit);
    }

    /* 📩 5일 무료 미니코스 신청·복사 (진단 결과·진단 상품 모드 공통 위임) */
    document.addEventListener('submit', function (ev) {
      var f = ev.target;
      if (!f || !f.classList || !f.classList.contains('mnc-form')) return;
      ev.preventDefault();
      onMiniCourseSubmit(f);
    });
    document.addEventListener('click', function (ev) {
      var cp = ev.target.closest ? ev.target.closest('[data-mnc-copy]') : null;
      if (!cp) return;
      copyText(String(cp.getAttribute('data-mnc-copy') || '')).then(function (ok) { toast(ok ? '신청 내용을 복사했어요.' : '복사 권한이 없어요. 길게 눌러 복사해 주세요.'); });
    });

    /* '폼 연결 예정' 자리 버튼 */
    document.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-soon]') : null;
      if (!b) return;
      toast(b.getAttribute('data-soon') + ' — 아직 연결되지 않은 체험판 버튼입니다.');
    });
  }

  /* ============================================================
     초기화
     ============================================================ */
  function init() {
    renderIndChips();
    renderHomeTools();
    bindEvents();

    state.profile = lsJSON(K_PROFILE, null);
    state.questions = lsJSON(K_QUESTIONS, []);
    state.report = lsJSON(K_REPORT, null);
    state.factoryType = lsGet(K_FT, 'faq') || 'faq';
    state.factoryQ = lsGet(K_FQ, '') || '';
    state.lpBiz = lsGet(K_LPBIZ, 'machomarine') || 'machomarine';
    if (!lpBizById(state.lpBiz)) state.lpBiz = 'machomarine';
    if (['faq', 'compare', 'answer'].indexOf(state.factoryType) < 0) state.factoryType = 'faq';
    /* v0.6 4단계 누수 진단 & 후기 QR 세팅팩 상태 불러오기 */
    state.lkBiz = lsGet(K_LKBIZ, 'machomarine') || 'machomarine';
    if (!lkBizById(state.lkBiz)) state.lkBiz = 'machomarine';
    state.lkTab = lsGet(K_LKTAB, 'check') || 'check';
    if (LK_TABS.indexOf(state.lkTab) < 0) state.lkTab = 'check';
    state.lkQr = lkQrLoad();

    /* 저장된 답변 불러오기 */
    state.answers = {};
    state.questions.forEach(function (q) {
      var v = lsGet(K_ANS + q.id, '');
      if (v) state.answers[q.id] = v;
    });

    if (state.profile) fillForm(state.profile);
    else selectIndustry('cafe');

    if (state.profile && state.questions.length && !state.report) {
      /* 질문은 있는데 리포트가 없으면 2단계로 이어서 */
      state.diagStep = 2;
    } else if (state.profile && state.report) {
      state.diagStep = 3;
    }

    if ($('factoryQ')) $('factoryQ').value = state.factoryQ;

    window.addEventListener('hashchange', function () { showView(currentView()); });
    showView(currentView());

    /* PWA 서비스워커 등록 (pwa-install.js의 data-sw와 같은 주소 — 중복 등록은 브라우저가 합칩니다) */
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      try { navigator.serviceWorker.register('./sw.js').catch(function () {}); } catch (e) {}
    }

    /* 디버그·검증용 핸들 (읽기 전용) */
    window.AIDDebug = {
      parseAnswer: function (text) { return state.profile ? parseAnswer(text, state.profile) : null; },
      analyze: function () { return state.profile ? analyze(state.profile, state.questions, state.answers) : null; },
      state: function () { return { view: currentView(), step: state.diagStep, profile: state.profile, questionCount: state.questions.length, report: state.report ? { score: state.report.score, answered: state.report.answered, total: state.report.total } : null, lpBiz: state.lpBiz, pmReport: state.pmReport ? state.pmReport.name : null, pmApps: pmApps().length, minicourse: miniList().length, lkBiz: state.lkBiz, lkTab: state.lkTab }; }, 
      minicourse: function () { return miniList(); },
      leak: function () {
        var an = lkAnalyze(state.lkBiz);
        if (!an) return null;
        return {
          biz: state.lkBiz, tab: state.lkTab, done: an.done, total: an.total, pct: an.pct, checkedAny: an.checkedAny,
          bottleneck: an.bottleneck ? { id: an.bottleneck.id, no: an.bottleneck.no, title: an.bottleneck.title, leak: an.bottleneck.leak, leakPct: an.bottleneck.leakPct, score: an.bottleneck.score } : null,
          stages: an.stages.map(function (s) { return { id: s.id, done: s.done, total: s.total, leak: s.leak, leakPct: s.leakPct, score: s.score }; }),
          priorities: an.priorities.map(function (p) { return { kind: p.kind, stageTitle: p.stageTitle, title: p.title }; })
        };
      },
      leak4: function () {
        var s = lk4Stats(state.lkBiz);
        return { biz: state.lkBiz, done: s.done, total: s.total, pct: s.pct, perPlat: s.perPlat };
      },
      qr: function () {
        var q = state.lkQr || lkQrDefault();
        return { name: q.name, intro: q.intro, benefit: q.benefit, link: q.link, format: q.format, hasQr: !!document.querySelector('#qrCode svg') };
      },
      localProfile: function () {
        if (!AID.LOCAL_PROFILE) return null;
        return AID.LOCAL_PROFILE.businesses.map(function (b) { var s = lpStats(b); return { id: b.id, done: s.done, total: s.total, pct: s.pct }; });
      }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
