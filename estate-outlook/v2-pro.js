/* ============================================================
   부동산 가격 레이더 v2.0 — 올인원 부동산 빅데이터 분석 확장 모듈
   · 기존 v1.1(app.js/data.js/nonapt.js)은 그대로 보존하고, 별도 파일로 기능을 더합니다.
   · 상단 지역(읍·면·동 포함)·경매 사건번호 검색, 통합 예측 그래프, 예측 근거 보드,
     특별 찬스 개발호재 보드, 4개 세부 지표 탭(시장강도·공급 / 매물·지수·갭 / 5분위·단지비교 / AI점수·거시),
     사용법 10강, CSV/JSON 실측 데이터 연결, A4 리포트 추가 섹션.
   · 모든 내장 수치는 예시·추정 참고 프로파일(실측 아님)이며 외부 전송 0건.
   ============================================================ */
(function () {
  'use strict';

  var EO = window.EO || {};
  var LS_KEY = 'siseforecast_v2_state';
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- 작은 도우미 ---------- */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function r1(x) { return Math.round(x * 10) / 10; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function hashSeed(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function seeded(str) { var seed = hashSeed(str) || 1; return function () { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }; }
  function jit(str, amp) { return (seeded(str)() - 0.5) * 2 * amp; }
  function pct(v, d) { var n = Number(v) || 0; return (n > 0 ? '+' : '') + n.toFixed(d == null ? 1 : d) + '%'; }
  function sgn(v, d) { var n = Number(v) || 0; var s = d != null ? n.toFixed(d) : String(Math.round(n)); return (n > 0 ? '+' : '') + s; }
  function fmtMan(v) { v = Number(v) || 0; if (Math.abs(v) >= 10000) { var e = v / 10000; return (Math.abs(e) >= 100 ? e.toFixed(0) : e.toFixed(2)) + '억'; } return Math.round(v).toLocaleString('ko-KR') + '만'; }
  function fmtManWon(v) { v = Number(v) || 0; if (Math.abs(v) >= 10000) { var e = v / 10000; return (Math.abs(e) >= 100 ? e.toFixed(0) : e.toFixed(2)) + '억 원'; } return Math.round(v).toLocaleString('ko-KR') + '만 원'; }
  function fmtNum(v) { return (Number(v) || 0).toLocaleString('ko-KR'); }
  function toneOf(v, hi, lo) { hi = hi == null ? 8 : hi; lo = lo == null ? -8 : lo; return v >= hi ? 'up' : (v <= lo ? 'down' : 'flat'); }
  function sum(arr) { var s = 0; for (var i = 0; i < arr.length; i++) s += Number(arr[i]) || 0; return s; }
  function mean(arr) { return arr.length ? sum(arr) / arr.length : 0; }
  function monthLabels(n) {
    var out = [], d = new Date(); d.setDate(1);
    for (var i = n - 1; i >= 0; i--) { var t = new Date(d.getFullYear(), d.getMonth() - i, 1); out.push(t.getFullYear() + '-' + (t.getMonth() < 9 ? '0' : '') + (t.getMonth() + 1)); }
    return out;
  }
  function shortMonth(lb) { var p = String(lb).split('-'); return p.length > 1 ? parseInt(p[1], 10) + '월' : lb; }
  function regionById(id) { for (var i = 0; i < EO.REGIONS.length; i++) if (EO.REGIONS[i].id === id) return EO.REGIONS[i]; return EO.REGIONS[0]; }
  function regionFull(reg) { return reg.sidoName + ' ' + reg.name; }

  /* ---------- 탭 · 10강 커리큘럼 · 특별 찬스 · 물건 유형 ---------- */
  var V2_TABS = [
    { id: 'market', label: '📊 시장강도·공급', icon: null, cls: 'tab-v2' },
    { id: 'listing', label: '📈 매물·지수·갭', icon: null, cls: 'tab-v2' },
    { id: 'heat', label: '🗺️ 5분위·단지비교', icon: null, cls: 'tab-v2' },
    { id: 'aiscore', label: '🤖 AI점수·거시', icon: null, cls: 'tab-v2' },
    { id: 'guide10', label: '🎬 사용법 10강', icon: null, cls: 'tab-v2' }
  ];

  /* 사용법 10강 — 영상이 유튜브에 올라오면 youtubeId 값만 넣으면 이 탭에서 바로 재생됩니다. */
  var GUIDE_LECTURES = [
    { no: 1, title: '3분 만에 끝내는 부동산 가격 레이더 첫걸음', subtitle: '지역+읍·면·동 검색 · 통합 예측 그래프 · 근거 보드', duration: '약 2분 37초', video: 'videos/ep01.mp4', poster: 'videos/poster_ep01.jpg', sizeMB: 5.2, fileNote: '1280×720 MP4 · 5.2MB · 앱 내장', yt: 'https://youtu.be/h5c4WaJmAMk', tab: 'dashboard', tabLabel: '기본 전망(v1.1)',
      desc: '첫 화면에서 지역(읍·면·동까지)을 검색하고, 통합 예측 그래프와 근거 보드를 읽는 3분 첫걸음.',
      points: ['전국 17개 시·도 · 252개 시·군·구 + 읍·면·동 직접 입력 검색(예: 경상북도 포항시 북구 흥해읍)', '통합 예측 그래프 — 12·24개월 3시나리오 밴드와 3·5·10년 토글', '예측 근거 종합 보드 — 상승 vs 하락 압력, 핵심 지표 요약 칩으로 세부 탭 이동'],
      chapters: ['0:00 오프닝', '0:26 지역 + 읍·면·동 검색', '1:01 통합 예측 그래프', '1:32 예측 근거 종합 보드', '2:06 정직한 고지 · 정리'] },
    { no: 2, title: '경매 사건번호 입력 & 물건 유형별 그래프 변형 + 특별 찬스 개발호재 보드', subtitle: '2025타경1234 입력 · 5가지 물건 유형 · 특별 찬스 근거 보드', duration: '약 2분 33초', video: 'videos/ep02.mp4', poster: 'videos/poster_ep02.jpg', sizeMB: 5.2, fileNote: '1280×720 MP4 · 5.2MB · 앱 내장', tab: 'dashboard', tabLabel: '기본 전망(v1.1)',
      desc: '2025타경1234 형식의 사건번호를 넣고 물건 유형을 고르면 예측 그래프가 유형 전용 가중치로 바뀌고, 특별 찬스 개발호재 보드로 상방 모멘텀을 조정.',
      points: ['사건번호(예: 2025타경1234) 자동 파싱 — 연도·사건구분·번호', '물건 유형 5종(아파트·빌라·토지·상가·공장창고) 전용 가중치로 그래프 즉시 변형', '⭐ 특별 찬스 개발호재 보드 — 국토종합계획·도시계획·재개발·산업단지·토지보상'],
      chapters: ['0:00 오프닝', '0:16 사건번호 입력', '0:47 물건 유형별 그래프 변형', '1:22 정직한 한계 고지 (사건번호 원문 조회)', '1:53 특별 찬스 개발호재 보드 · 정리'] },
    { no: 3, title: '10대 핵심 변수로 12·24개월 시세 전망 읽기', subtitle: '압력값·중요도 슬라이더 · 실시간 전망 요약 · 사이클·3곳 비교', duration: '약 2분 34초', video: 'videos/ep03.mp4', poster: 'videos/poster_ep03.jpg', sizeMB: 5.3, fileNote: '1280×720 MP4 · 5.3MB · 앱 내장', tab: 'sim', tabLabel: '10대 변수 시뮬레이터',
      desc: '10대 핵심 변수의 압력값과 중요도를 움직여 12·24개월 3시나리오 전망을 읽고, 사이클·3곳 비교로 넓혀 보기.',
      points: ['10대 변수 압력값(−100~+100)·중요도(0~10) 슬라이더', '움직이면 지수·확률·밴드가 실시간으로 다시 계산', '사이클 · 3곳 비교 탭과 산식 투명 공개'],
      chapters: ['0:00 오프닝', '0:13 10대 변수 슬라이더', '0:47 슬라이더 조정 → 즉시 재계산', '1:29 전망 읽는 법 · 사이클 · 3곳 비교', '2:06 산식 투명 공개 · 정리'] },
    { no: 4, title: '스트레스 테스트(What-If)로 금리·공급 충격 보기', subtitle: '5개 원클릭 시나리오 · 기본 전망 vs 충격 비교 차트', duration: '약 2분 35초', video: 'videos/ep04.mp4', poster: 'videos/poster_ep04.jpg', sizeMB: 5.3, fileNote: '1280×720 MP4 · 5.3MB · 앱 내장', tab: 'sim', tabLabel: '10대 변수 시뮬레이터',
      desc: '금리 ±1%p, 공급 폭증 +40%, 개발 호재, 대출규제 강화 5개 시나리오를 눌러 기본 전망과 충격 결과를 비교.',
      points: ['원클릭 5종 — 금리↓ / 금리↑ / 공급+40% / 개발 호재 / 대출규제 강화', '기본 전망 vs 충격 시나리오를 겹친 비교 차트', '우리 지역이 어떤 충격에 민감한지 시나리오별 민감도 비교'],
      chapters: ['0:00 오프닝', '0:23 5개 원클릭 시나리오', '0:56 금리 급등 시나리오 적용', '1:25 시나리오별 민감도 비교', '1:57 고지 · 정리'] },
    { no: 5, title: '경매 낙찰가 1·3·5·10년 장기 수익 시뮬레이터', subtitle: '낙찰가·부대비용·대출 가정 · 할인율·안전마진 · 3시나리오 장기 팬차트', duration: '약 2분 40초', video: 'videos/ep05.mp4', poster: 'videos/poster_ep05.jpg', sizeMB: 5.3, fileNote: '1280×720 MP4 · 5.3MB · 앱 내장', tab: 'longterm', tabLabel: '장기 시세 시뮬레이터',
      desc: '현재 시세·낙찰가·부대비용·대출 가정·인구 유출입·정책 시나리오를 넣어 1·3·5·10년 기대 시세와 수익률을 확인.',
      points: ['현재 시세 · 내 낙찰가(매입가) · 부대비용 · 대출 가정 입력', '인구 유출입 슬라이더(−2.0~+2.0%) + 정책 시나리오 4종', '할인율·안전마진 → 1·3·5·10년 3시나리오 예상 시세와 수익률 표'],
      chapters: ['0:00 오프닝', '0:29 입력 ① 현재 시세·낙찰가·부대비용·대출', '0:59 입력 ② 인구 유출입·정책 시나리오', '1:36 결과 ① 할인율·안전마진·3시나리오 표', '2:14 고지 · 정리'] },
    { no: 6, title: '시장강도·공급률·전출입 한눈에 읽기', subtitle: '📊 시장강도·공급 탭 — 매매·전세 강도 게이지 · 3개년 공급률 · 인구·세대 순이동', duration: '약 2분 44초', video: 'videos/ep06.mp4', poster: 'videos/poster_ep06.jpg', sizeMB: 5.2, fileNote: '1280×720 MP4 · 5.2MB · 앱 내장', tab: 'market', tabLabel: '📊 시장강도·공급',
      desc: '매매·전세 시장강도 게이지, 3개년 적정 수요 대비 입주 예정 물량(공급률), 인구·세대 전출입 순이동을 읽고 직접 수정.',
      points: ['매매·전세 시장강도(−100~+100) 게이지', '3개년(2026~2028) 적정 수요 대비 입주물량 공급률(%) 배지', '인구·세대 전출입 직접 수정 → 브라우저 저장 → 첫 화면 통합 그래프 즉시 연동'],
      chapters: ['0:00 오프닝', '0:35 매매·전세 시장강도 계기판', '1:07 수요 대비 입주물량(공급률)', '1:39 인구·세대 전출입 + 직접 수정 → 첫 화면 연동', '2:17 고지 · 정리'] },
    { no: 7, title: '매물 증감·지수 변동·갭투자·학군 체크', subtitle: '📈 매물·지수·갭 탭 — 매물 증감률 · KB 매매/전세 지수 · 갭투자 계산기 · 학군·역세권 체크리스트', duration: '약 2분 35초', video: 'videos/ep07.mp4', poster: 'videos/poster_ep07.jpg', sizeMB: 5.2, fileNote: '1280×720 MP4 · 5.2MB · 앱 내장', tab: 'listing', tabLabel: '📈 매물·지수·갭',
      desc: '매매·전세 매물 증감률과 6개월 추이, KB 매매/전세 지수 변동 비교, 갭 금액·비율 계산기, 계약일 거래량, 학군·역세권 체크리스트.',
      points: ['매물 증감률과 최근 6개월 추이 — 잠김/출회 판독 배지', 'KB 매매지수 vs 전세지수 변동률 비교', '갭투자 계산기 · 계약일 거래량 · 학군·역세권 체크리스트(기기 저장)'],
      chapters: ['0:00 오프닝', '0:27 매물 증감률 + 6개월 추이', '0:58 KB 매매/전세 지수 변동 비교', '1:27 갭투자 계산기 · 계약일 거래량 · 학군·역세권 체크', '2:01 고지 · 정리'] },
    { no: 8, title: '5분위 가격 지도·신고가 판정·단지 비교', subtitle: '🗺️ 5분위·단지비교 탭 — 17개 시·도 5분위 히트맵 · 신고가/급락 판정 · 단지 비교표', duration: '약 2분 33초', video: 'videos/ep08.mp4', poster: 'videos/poster_ep08.jpg', sizeMB: 5.2, fileNote: '1280×720 MP4 · 5.2MB · 앱 내장', tab: 'heat', tabLabel: '🗺️ 5분위·단지비교',
      desc: '17개 시·도 5분위 가격 히트맵(매매가/전세가/전세가율), 최고가 대비 변동률 신고가·급락 판정, 관심 단지 나란히 비교표.',
      points: ['17개 시·도 5분위 가격 히트맵 — 매매가/전세가/전세가율 전환', '실거래 신고가 / 급락 판정 카드 — 최고가 대비 변동률 즉시 판정', '단지 나란히 비교표 — 추가·수정·삭제와 A4 인쇄 대응'],
      chapters: ['0:00 오프닝', '0:23 17개 시·도 5분위 히트맵', '1:00 실거래 신고가/급락 판정 카드', '1:35 단지 나란히 비교표', '2:05 고지 · 정리'] },
    { no: 9, title: 'AI 투자점수·거시지표·5대 입지 점수', subtitle: '🤖 AI점수·거시 탭 — AI 종합 투자점수(100점) · 거시지표 대시보드 · 5대 입지 점수', duration: '약 2분 39초', video: 'videos/ep09.mp4', poster: 'videos/poster_ep09.jpg', sizeMB: 5.3, fileNote: '1280×720 MP4 · 5.3MB · 앱 내장', tab: 'aiscore', tabLabel: '🤖 AI점수·거시',
      desc: '100점 만점 AI 종합 투자점수(S~D 등급), 기준금리·M2·소비자심리·매수우위 거시지표 조정, 학군·직장·교통·환경·학령인구 5대 입지 점수 직접 평가.',
      points: ['AI 종합 투자점수 100점 만점 · S/A/B/C/D 등급', '기준금리·M2 증가율·소비자심리지수·매수우위지수 거시지표 조정', '5대 입지 점수(학군·직장·교통·환경·학령인구) 직접 평가·저장'],
      chapters: ['0:00 오프닝', '0:27 AI 종합 투자점수 도넛 게이지', '1:05 거시지표 대시보드 조정', '1:42 5대 입지 점수 카드', '2:13 고지 · 정리'] },
    { no: 10, title: 'CSV 업로드·비아파트 땅값/상속세 계산 & 고객 브리핑 A4 리포트 출력법', subtitle: '데이터·도구 CSV 분석기 · 비아파트 분리 추정·상속·증여 모의 계산 · A4 고객 브리핑 리포트', duration: '약 2분 46초', video: 'videos/ep10.mp4', poster: 'videos/poster_ep10.jpg', sizeMB: 5.3, fileNote: '1280×720 MP4 · 5.3MB · 앱 내장', appTab: 'nonapt', appTabLabel: '비아파트 분리 추정', tab: 'data', tabLabel: '데이터 · 도구',
      desc: 'R-ONE·실거래가·ECOS·KOSIS CSV/JSON을 브라우저에서 불러 분석, 비아파트 땅값·건물값 분리 추정과 상속·증여 모의 계산, A4 고객 브리핑 리포트 출력·백업.',
      points: ['CSV/JSON 로컬 분석기 — 추세·3기간 이동평균·변동률, 변수 덮어쓰기(외부 전송 0건)', '비아파트 땅값·건물값 분리 추정 + 상속·증여 모의 계산', 'A4 고객 브리핑 리포트 인쇄·PDF + HTML/TXT/CSV/JSON 백업·복원'],
      chapters: ['0:00 오프닝', '0:28 CSV/JSON 로컬 분석기', '1:05 비아파트 땅값·건물값 분리 추정 + 상속·증여 모의 계산', '1:44 A4 고객 브리핑 리포트 · 백업/복원', '2:16 고지 · 시리즈 마무리'] }
  ];

  var CHANCES = [
    { key: 'natPlan', title: '제5차 국토종합계획(2020~2040)', desc: '권역별 성장축과 광역교통망(철도·고속도로)이 반영되는 지역인지 확인합니다.' },
    { key: 'cityPlan', title: '도시기본계획·도시관리계획', desc: '용도지역 변경·지구단위계획·역세권 개발 등 도시계획 결정 여부를 점검합니다.' },
    { key: 'redev', title: '재개발·재건축·정비구역', desc: '정비구역 지정·사업시행인가·관리처분 등 사업 단계별 진행 상황을 반영합니다.' },
    { key: 'industry', title: '공공기관 이전·산업단지·토지보상', desc: '공공기관 이전·산업단지 지정·토지보상 이슈로 인구·수요 유입이 기대되는지 봅니다.' }
  ];

  var PTYPES = {
    apt: { key: 'apt', name: '아파트', emoji: '🏢', assetKey: 'apt', desc: '입주물량 · 전세가율 · 학군 · 매물 증감 비중 ↑',
      w: { v1: 0.28, market: 0.09, supply: 0.14, pop: 0.08, listing: 0.12, kb: 0.05, jeonse: 0.06, macro: 0.05, loc: 0.07, chance: 0.06 },
      lw: [0.30, 0.15, 0.20, 0.20, 0.15] },
    villa: { key: 'villa', name: '빌라·다세대', emoji: '🏘️', assetKey: 'apt', desc: '전세가율 · 전세리스크 · 임대수익률 비중 ↑',
      w: { v1: 0.24, market: 0.07, supply: 0.06, pop: 0.07, listing: 0.09, kb: 0.03, jeonse: 0.17, macro: 0.10, loc: 0.13, chance: 0.04 },
      lw: [0.20, 0.12, 0.30, 0.20, 0.18] },
    land: { key: 'land', name: '토지(땅)', emoji: '🟩', assetKey: 'land', desc: '국토종합계획 · 도시기본계획 · 교통망 · 용도지역 비중 ↑',
      w: { v1: 0.30, market: 0.05, supply: 0.03, pop: 0.07, listing: 0.03, kb: 0.02, jeonse: 0.02, macro: 0.11, loc: 0.17, chance: 0.20 },
      lw: [0.05, 0.15, 0.30, 0.35, 0.15] },
    commercial: { key: 'commercial', name: '상가', emoji: '🏬', assetKey: 'com', desc: '공실률 · 배후수요 · 금리 · 소비심리 비중 ↑',
      w: { v1: 0.28, market: 0.08, supply: 0.05, pop: 0.07, listing: 0.07, kb: 0.03, jeonse: 0.05, macro: 0.13, loc: 0.17, chance: 0.07 },
      lw: [0.08, 0.30, 0.30, 0.12, 0.20] },
    factory: { key: 'factory', name: '공장·창고', emoji: '🏭', assetKey: 'land', desc: '산업단지 · 물류교통 · 제조경기 · 금리 비중 ↑',
      w: { v1: 0.26, market: 0.07, supply: 0.05, pop: 0.08, listing: 0.05, kb: 0.02, jeonse: 0.03, macro: 0.15, loc: 0.19, chance: 0.10 },
      lw: [0.04, 0.36, 0.40, 0.12, 0.08] }
  };
  var PTYPE_ORDER = ['apt', 'villa', 'land', 'commercial', 'factory'];

  var LOC_KEYS = ['school', 'job', 'traffic', 'env', 'student'];
  var LOC_LABELS = { school: '학군', job: '직장', traffic: '교통', env: '환경', student: '학령인구' };

  /* 권역 유형(profile)별 예시·추정 참고 프로파일 — 실측 아님 */
  var PROF = {
    metro_prime: { demand: 6000, sup: 76, jr: 47, loc: [86, 90, 90, 68, 55] },
    metro_core: { demand: 8000, sup: 84, jr: 51, loc: [80, 92, 88, 72, 58] },
    metro_mid: { demand: 9000, sup: 96, jr: 54, loc: [75, 78, 82, 74, 62] },
    metro_outer: { demand: 7000, sup: 94, jr: 57, loc: [68, 65, 74, 78, 64] },
    capital_newtown: { demand: 7000, sup: 104, jr: 63, loc: [82, 70, 80, 76, 70] },
    capital_general: { demand: 6500, sup: 112, jr: 60, loc: [68, 62, 70, 70, 62] },
    capital_county: { demand: 1800, sup: 102, jr: 66, loc: [55, 48, 55, 86, 48] },
    newtown_new: { demand: 5500, sup: 136, jr: 69, loc: [72, 62, 72, 70, 76] },
    industrial: { demand: 3500, sup: 102, jr: 60, loc: [60, 78, 66, 58, 50] },
    growth_hub: { demand: 3000, sup: 92, jr: 61, loc: [62, 70, 68, 72, 54] },
    regional_core: { demand: 5000, sup: 94, jr: 58, loc: [76, 72, 74, 70, 56] },
    regional_general: { demand: 2200, sup: 108, jr: 65, loc: [62, 56, 58, 68, 46] },
    regional_decline: { demand: 1300, sup: 124, jr: 69, loc: [52, 46, 50, 66, 38] },
    rural_shrink: { demand: 500, sup: 72, jr: 72, loc: [40, 35, 40, 82, 30] },
    coastal_tour: { demand: 900, sup: 96, jr: 63, loc: [48, 46, 46, 86, 34] },
    jeju_city: { demand: 2000, sup: 104, jr: 61, loc: [62, 62, 58, 86, 50] }
  };

  var CHECK_ITEMS = [
    { g: 'school', label: '초등학교 도보 10분 이내' },
    { g: 'school', label: '주변 학원가 형성' },
    { g: 'school', label: '학군 선호도 높음(학부모 문의 다수)' },
    { g: 'school', label: '학령인구 유입·유지' },
    { g: 'school', label: '교육 특구·특목고 진학 여건' },
    { g: 'station', label: '역·지하철역 도보 10분 이내' },
    { g: 'station', label: '광역버스·간선노선 인접' },
    { g: 'station', label: 'IC·고속도로 접근 양호' },
    { g: 'station', label: '초역세권 개발·교통 호재 예정' },
    { g: 'station', label: '주요 업무지구 30분 내 통근' }
  ];

  var CSV_TARGETS = [
    { key: 'listingSale', label: '매물 증감률 · 매매 (%)', n: 6, unit: '%', tab: 'listing' },
    { key: 'listingJeonse', label: '매물 증감률 · 전세 (%)', n: 6, unit: '%', tab: 'listing' },
    { key: 'kbSale', label: 'KB 매매지수 변동률 (전월비 %)', n: 6, unit: '%', tab: 'listing' },
    { key: 'kbJeonse', label: 'KB 전세지수 변동률 (전월비 %)', n: 6, unit: '%', tab: 'listing' },
    { key: 'volume', label: '계약일 기준 월별 거래량 (건)', n: 12, unit: '건', tab: 'listing' },
    { key: 'pop', label: '12개월 순이동 (명)', n: 12, unit: '명', tab: 'market' }
  ];

  var HZ = { 12: { label: '12개월' }, 24: { label: '24개월' }, 36: { label: '3년' }, 60: { label: '5년' }, 120: { label: '10년' } };

  /* ---------- v2 상태(localStorage) ---------- */
  var DEFAULT_COMPLEXES = [
    { id: 'c1', name: '예시단지 A · 학군형', households: 1200, age: 12, ppp: 1850, jr: 68, school: '상', memo: '초등학교 도보 8분 · 학원가 인접 (예시)' },
    { id: 'c2', name: '예시단지 B · 역세권형', households: 850, age: 6, ppp: 2100, jr: 74, school: '중상', memo: '역 도보 5분 · 신축 (예시)' },
    { id: 'c3', name: '예시단지 C · 가성비형', households: 1500, age: 24, ppp: 1320, jr: 61, school: '중', memo: '세대수 많음 · 재건축 논의 (예시)' }
  ];
  function freshV2() {
    return {
      popEdits: {}, supplyEdits: {}, checklist: {}, gapEdits: {}, locEdits: {},
      complexes: JSON.parse(JSON.stringify(DEFAULT_COMPLEXES)),
      macro: { rate: 2.75, m2: 4.8, csi: 96, buy: 102 },
      peak: { high: null, now: null },
      csv: {}, chances: {},
      auction: { caseNo: '', year: '', kind: '', num: '', ptype: 'apt', regionId: '', appraisal: null, minBid: null, applied: false, recent: [] },
      ui: { horizon: 24, heatMode: 'sale', heatSido: 'seoul', tsMode: 'region' }
    };
  }
  var V2 = null;
  function loadV2() {
    var s = freshV2();
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          if (o.popEdits && typeof o.popEdits === 'object') for (var k in o.popEdits) { var a = o.popEdits[k]; if (Array.isArray(a) && a.length === 12) s.popEdits[k] = a.map(function (v) { return Math.round(Number(v) || 0); }); }
          if (o.supplyEdits && typeof o.supplyEdits === 'object') for (var k1 in o.supplyEdits) { var se = o.supplyEdits[k1]; if (se && Array.isArray(se.d) && Array.isArray(se.s) && se.d.length === 3 && se.s.length === 3) s.supplyEdits[k1] = { d: se.d.map(function (v) { return Math.max(0, Math.round(Number(v) || 0)); }), s: se.s.map(function (v) { return Math.max(0, Math.round(Number(v) || 0)); }) }; }
          if (o.checklist && typeof o.checklist === 'object') s.checklist = o.checklist;
          if (o.gapEdits && typeof o.gapEdits === 'object') for (var k2 in o.gapEdits) { var ge = o.gapEdits[k2]; if (ge && isFinite(Number(ge.market)) && isFinite(Number(ge.jeonse))) s.gapEdits[k2] = { market: Math.max(0, Math.round(Number(ge.market))), jeonse: Math.max(0, Math.round(Number(ge.jeonse))) }; }
          if (o.locEdits && typeof o.locEdits === 'object') for (var k3 in o.locEdits) { var le = o.locEdits[k3]; if (Array.isArray(le) && le.length === 5) s.locEdits[k3] = le.map(function (v) { return clamp(Math.round(Number(v) || 0), 0, 100); }); }
          if (Array.isArray(o.complexes)) {
            s.complexes = o.complexes.filter(function (c) { return c && typeof c === 'object' && c.name; }).slice(0, 30).map(function (c, i) {
              return { id: String(c.id || ('c' + (Date.now() % 100000) + i)), name: String(c.name).slice(0, 40), households: Math.max(0, Math.round(Number(c.households) || 0)), age: Math.max(0, Math.round(Number(c.age) || 0)), ppp: Math.max(0, Math.round(Number(c.ppp) || 0)), jr: clamp(Math.round(Number(c.jr) || 0), 0, 100), school: String(c.school || '').slice(0, 10), memo: String(c.memo || '').slice(0, 80) };
            });
          }
          if (o.macro && typeof o.macro === 'object') {
            if (isFinite(Number(o.macro.rate))) s.macro.rate = clamp(Number(o.macro.rate), 0, 8);
            if (isFinite(Number(o.macro.m2))) s.macro.m2 = clamp(Number(o.macro.m2), -5, 15);
            if (isFinite(Number(o.macro.csi))) s.macro.csi = clamp(Number(o.macro.csi), 50, 150);
            if (isFinite(Number(o.macro.buy))) s.macro.buy = clamp(Number(o.macro.buy), 50, 150);
          }
          if (o.peak && typeof o.peak === 'object') { if (isFinite(Number(o.peak.high))) s.peak.high = Number(o.peak.high); if (isFinite(Number(o.peak.now))) s.peak.now = Number(o.peak.now); }
          if (o.csv && typeof o.csv === 'object') {
            for (var k4 in o.csv) {
              var cc = o.csv[k4];
              if (!cc || typeof cc !== 'object') continue;
              var out = {};
              CSV_TARGETS.forEach(function (T) { if (cc[T.key] && Array.isArray(cc[T.key].values) && cc[T.key].values.length) out[T.key] = { values: cc[T.key].values.map(Number).filter(function (v) { return isFinite(v); }), src: String(cc[T.key].src || ''), at: String(cc[T.key].at || '') }; });
              if (Object.keys(out).length) s.csv[k4] = out;
            }
          }
          if (o.chances && typeof o.chances === 'object') s.chances = o.chances;
          if (o.auction && typeof o.auction === 'object') {
            var au = o.auction;
            ['caseNo', 'year', 'kind', 'num', 'ptype', 'regionId'].forEach(function (f) { if (typeof au[f] === 'string') s.auction[f] = au[f].slice(0, 30); });
            if (!PTYPES[s.auction.ptype]) s.auction.ptype = 'apt';
            if (isFinite(Number(au.appraisal)) && Number(au.appraisal) > 0) s.auction.appraisal = Math.round(Number(au.appraisal));
            if (isFinite(Number(au.minBid)) && Number(au.minBid) > 0) s.auction.minBid = Math.round(Number(au.minBid));
            s.auction.applied = !!au.applied;
            if (Array.isArray(au.recent)) s.auction.recent = au.recent.filter(function (x) { return x && x.caseNo; }).slice(0, 8).map(function (x) { return { caseNo: String(x.caseNo).slice(0, 24), ptype: PTYPES[x.ptype] ? x.ptype : 'apt', regionId: String(x.regionId || ''), at: String(x.at || '') }; });
          }
          if (o.ui && typeof o.ui === 'object') {
            if ([12, 24, 36, 60, 120].indexOf(Number(o.ui.horizon)) >= 0) s.ui.horizon = Number(o.ui.horizon);
            if (['sale', 'jeonse', 'ratio'].indexOf(o.ui.heatMode) >= 0) s.ui.heatMode = o.ui.heatMode;
            if (o.ui.heatSido && EO.SIDO && EO.SIDO.some(function (x) { return x.id === o.ui.heatSido; })) s.ui.heatSido = o.ui.heatSido;
            if (['region', 'auction'].indexOf(o.ui.tsMode) >= 0) s.ui.tsMode = o.ui.tsMode;
          }
        }
      }
    } catch (e) { /* 손상된 저장값은 기본값 사용 */ }
    V2 = s;
  }
  function saveV2() { try { localStorage.setItem(LS_KEY, JSON.stringify(V2)); } catch (e) {} }

  /* ---------- v1.1 상태·계산 연결 ---------- */
  function getApi() { return window.__SISEFORECAST__; }
  function getState() { var api = getApi(); return api ? api.getState() : null; }
  function computeOn(st, assetKey) { var c = st.byAsset[assetKey] || st.byAsset.apt; return getApi().compute(c.vals, c.weights, assetKey); }
  function locAvgOf(loc, lw) { var s = 0; for (var i = 0; i < 5; i++) s += (Number(loc[i]) || 0) * (lw[i] || 0.2); return s; }
  function macroParts(macro) {
    var rate = clamp(Math.round(100 - macro.rate * 12), 10, 100);
    var m2 = clamp(Math.round(50 + (macro.m2 - 3) * 6), 5, 100);
    var csi = clamp(Math.round(50 + (macro.csi - 100) * 0.9), 5, 100);
    var buy = clamp(Math.round(50 + (macro.buy - 100) * 0.9), 5, 100);
    return { rate: rate, m2: m2, csi: csi, buy: buy, total: Math.round((rate + m2 + csi + buy) / 4) };
  }

  /* 예시·추정 참고 프로파일(권역 유형 + v1 10대 변수 기본값에서 결정적으로 파생) */
  function baseProfile(reg, st) {
    var id = reg.id, pf = PROF[reg.profile] || PROF.regional_general;
    var Rapt = computeOn(st, 'apt');
    var aptVals = st.byAsset.apt.vals;
    var sale = clamp(Math.round(Rapt.index * 0.92 + jit(id + 'ms', 5)), -100, 100);
    var jeonse = clamp(Math.round(sale * 0.78 + jit(id + 'mj', 9)), -100, 100);
    var sr = clamp(Math.round(pf.sup - aptVals[2] * 0.35 + jit(id + 'sr', 3)), 55, 170);
    var d = [], sp = [], y;
    for (y = 0; y < 3; y++) {
      var rnd = seeded(id + 'sup' + y);
      var dv = Math.max(40, Math.round(pf.demand * (1 + (y === 0 ? 0 : y * 0.004 * (Rapt.index / 40)) + (rnd() - 0.5) * 0.05)));
      var sv = Math.max(0, Math.round(dv * sr / 100 * (0.88 + rnd() * 0.24)));
      d.push(dv); sp.push(sv);
    }
    var sratio = clamp(Math.round((sp[0] + sp[1] + sp[2]) / Math.max(1, d[0] + d[1] + d[2]) * 100), 1, 400);
    var moveBase = Math.round(pf.demand * 1.6);
    var netBase = Math.round(Rapt.index * pf.demand * 0.0012);
    var net = [], inflow = [], outflow = [], i;
    for (i = 0; i < 12; i++) {
      var rn = seeded(id + 'pop' + i);
      var nv = Math.round(netBase * (0.72 + 0.5 * (i / 11)) + (rn() - 0.5) * Math.max(16, Math.abs(netBase) * 0.5));
      var gi = Math.max(0, Math.round(moveBase * 0.5 * (0.9 + rn() * 0.2)));
      var inf = Math.max(0, gi + Math.max(0, nv));
      var outf = Math.max(0, inf - nv);
      net.push(nv); inflow.push(inf); outflow.push(outf);
    }
    var listSale = [], listJeonse = [], kbSale = [], kbJeonse = [];
    for (i = 0; i < 6; i++) {
      listSale.push(r1(-(sale / 100) * 2.2 * (0.55 + 0.09 * i) + (seeded(id + 'ls' + i)() - 0.5) * 1.4));
      listJeonse.push(r1(-(jeonse / 100) * 1.8 * (0.55 + 0.09 * i) + (seeded(id + 'lj' + i)() - 0.5) * 1.2));
      kbSale.push(r1((sale / 100) * 1.2 * (0.65 + 0.07 * i) + (seeded(id + 'ks' + i)() - 0.5) * 0.5));
      kbJeonse.push(r1((jeonse / 100) * 1.0 * (0.65 + 0.07 * i) + (seeded(id + 'kj' + i)() - 0.5) * 0.4));
    }
    var season = [0.82, 0.86, 1.05, 1.08, 1.02, 0.96, 0.92, 0.9, 1.04, 1.1, 1.02, 0.95];
    var volBase = Math.round(pf.demand * 0.55 + 150);
    var vol = [], ml = monthLabels(12);
    for (i = 0; i < 12; i++) {
      var mo = parseInt(ml[i].split('-')[1], 10) - 1;
      vol.push(Math.max(1, Math.round(volBase * (0.78 + (sale + 100) / 200 * 0.42) * season[mo] * (0.9 + seeded(id + 'vol' + i)() * 0.2))));
    }
    var jr = clamp(Math.round(pf.jr + aptVals[4] * 0.08 + jit(id + 'jr', 2)), 35, 88);
    var loc = [];
    for (i = 0; i < 5; i++) loc.push(clamp(Math.round(pf.loc[i] + jit(id + 'loc' + i, 4) + (i === 4 ? aptVals[6] * 0.05 : 0)), 10, 98));
    return { sale: sale, jeonse: jeonse, supplyRatio: sratio, demand: d, supply: sp, net: net, inflow: inflow, outflow: outflow,
      outsideShare: 0.55 + seeded(id + 'os')() * 0.2, listSale: listSale, listJeonse: listJeonse, kbSale: kbSale, kbJeonse: kbJeonse,
      volume: vol, volBase: volBase, jeonseRatio: jr, loc: loc, moveBase: moveBase };
  }

  function pickSeries(ov, n, fallback) {
    if (!ov || !Array.isArray(ov.values) || !ov.values.length) return fallback ? fallback.slice() : null;
    var a = ov.values.slice(-n).map(Number);
    if (!a.length) return fallback ? fallback.slice() : null;
    while (a.length < n) a.unshift(a[0]);
    return a;
  }

  function probsFromBias(bias, t) {
    var T = 38 * Math.pow(Math.max(1, t / 12), 0.55);
    var lg = [bias / T, 0.25 - Math.abs(bias) / 140, -bias / T];
    var ex = [Math.exp(lg[0]), Math.exp(lg[1]), Math.exp(lg[2])], sm = ex[0] + ex[1] + ex[2];
    var raw = [ex[0] / sm * 100, ex[1] / sm * 100, ex[2] / sm * 100];
    var fl = raw.map(Math.floor), rem = 100 - (fl[0] + fl[1] + fl[2]);
    var order = [0, 1, 2].sort(function (a, b) { return (raw[b] - fl[b]) - (raw[a] - fl[a]); });
    for (var q = 0; q < rem; q++) fl[order[q % 3]]++;
    return fl;
  }

  /* 현재 상태 전체를 종합한 모델 */
  function getModel() {
    var api = getApi(); if (!api || !V2) return null;
    var st = api.getState();
    var reg = regionById(st.regionId);
    var id = reg.id;
    var P = baseProfile(reg, st);
    var dem = P.demand.slice(), sup = P.supply.slice();
    if (V2.supplyEdits[id]) { dem = V2.supplyEdits[id].d.slice(); sup = V2.supplyEdits[id].s.slice(); }
    var sratio = clamp(Math.round((sup[0] + sup[1] + sup[2]) / Math.max(1, dem[0] + dem[1] + dem[2]) * 100), 1, 400);
    var csv = V2.csv[id] || {};
    var listSale = pickSeries(csv.listingSale, 6, P.listSale);
    var listJeonse = pickSeries(csv.listingJeonse, 6, P.listJeonse);
    var kbSale = pickSeries(csv.kbSale, 6, P.kbSale);
    var kbJeonse = pickSeries(csv.kbJeonse, 6, P.kbJeonse);
    var vol = pickSeries(csv.volume, 12, P.volume);
    var net;
    if (csv.pop) net = pickSeries(csv.pop, 12, P.net).map(Math.round);
    else if (V2.popEdits[id]) net = V2.popEdits[id].slice();
    else net = P.net.slice();
    var inflow = [], outflow = [];
    for (var i = 0; i < 12; i++) {
      var baseIn = Math.max(0, P.inflow[i] - Math.max(0, P.net[i]));
      var nv = Math.round(Number(net[i]) || 0);
      var inf = Math.max(0, baseIn + Math.max(0, nv));
      inflow.push(inf); outflow.push(Math.max(0, inf - nv));
      net[i] = nv;
    }
    var gap = V2.gapEdits[id] || null;
    var gapMarket = gap && gap.market > 0 ? gap.market : reg.market;
    var gapJeonse = gap && gap.jeonse >= 0 ? gap.jeonse : Math.round(gapMarket * P.jeonseRatio / 100);
    var jr = gapMarket > 0 ? gapJeonse / gapMarket * 100 : P.jeonseRatio;
    var macro = V2.macro;
    var loc = V2.locEdits[id] ? V2.locEdits[id].slice() : P.loc.slice();
    var ch = V2.chances[id] || {}, yes = 0, unk = 0;
    CHANCES.forEach(function (c) { if (ch[c.key] === 'yes') yes++; else if (ch[c.key] !== 'no') unk++; });
    var chanceSignal = clamp(Math.round(yes * 25 + unk * 8), 0, 100);
    var au = V2.auction;
    var ptypeKey = (au.applied && PTYPES[au.ptype]) ? au.ptype : (st.asset === 'land' ? 'land' : st.asset === 'com' ? 'commercial' : 'apt');
    var ptype = PTYPES[ptypeKey];
    var R = computeOn(st, ptype.assetKey);
    var mp = macroParts(macro);
    var avgListing3 = mean(listSale.slice(-3)), avgKb3 = mean(kbSale.slice(-3));
    var net12 = sum(net);
    var sV1 = clamp(Math.round(R.index), -100, 100);
    var sMarket = P.sale;
    var sSupply = clamp(Math.round((100 - sratio) * 1.4), -100, 100);
    var sPop = clamp(Math.round(net12 / Math.max(1, P.moveBase * 12) * 300), -100, 100);
    var sListing = clamp(Math.round(-avgListing3 * 25), -100, 100);
    var sKb = clamp(Math.round(avgKb3 * 60), -100, 100);
    var sJeonse = clamp(Math.round((65 - jr) * 2.2), -100, 100);
    var sMacro = clamp(Math.round((mp.total - 55) * 2.0), -100, 100);
    var locAvg = locAvgOf(loc, ptype.lw);
    var sLoc = clamp(Math.round((locAvg - 60) * 2.2), -100, 100);
    var sChance = chanceSignal;
    var sig = { v1: sV1, market: sMarket, supply: sSupply, pop: sPop, listing: sListing, kb: sKb, jeonse: sJeonse, macro: sMacro, loc: sLoc, chance: sChance };
    var W = ptype.w, bias = 0, k;
    for (k in W) bias += W[k] * (sig[k] || 0);
    bias = clamp(Math.round(bias), -100, 100);
    var marketScore = clamp(Math.round((P.sale + 100) / 2), 0, 100);
    var supplyScore = clamp(Math.round(100 - (sratio - 70) * 1.2), 5, 100);
    var jeonseScore = clamp(Math.round(100 - (jr - 55) * 1.6), 25, 100);
    var aiScore = clamp(Math.round(locAvg * 0.44 + marketScore * 0.14 + supplyScore * 0.14 + jeonseScore * 0.10 + mp.total * 0.12 + chanceSignal * 0.06), 0, 100);
    var grade = aiScore >= 85 ? 'S' : aiScore >= 75 ? 'A' : aiScore >= 60 ? 'B' : aiScore >= 45 ? 'C' : 'D';
    var d12 = bias * 0.085, d24 = bias * 0.15, sig12 = Math.max(0.8, Number(R.sig12) || 3);
    function centerSigma(t) {
      var c;
      if (t <= 12) c = d12 * (t / 12);
      else if (t <= 24) c = d12 + (d24 - d12) * ((t - 12) / 12);
      else c = d24 + (bias * 0.06) * ((t - 24) / 12);
      var s = sig12 * Math.sqrt(t / 12);
      if (t > 24) s = s * (1 + 0.02 * (t / 12 - 2));
      return { c: c, s: s };
    }
    function bandAt(t) {
      var z = centerSigma(t), c = z.c, s = z.s;
      var upLo = Math.max(0.5, c + 0.5 * s), upHi = Math.max(upLo + 0.6, c + 1.6 * s);
      var dnHi = Math.min(-0.5, c - 0.5 * s), dnLo = Math.min(dnHi - 0.6, c - 1.6 * s);
      return { up: [r1(upLo), r1(upHi)], down: [r1(dnLo), r1(dnHi)], center: r1(c), sigma: s };
    }
    var auInfo = null;
    if (au.applied) {
      var ap = Number(au.appraisal) || 0, mb = Number(au.minBid) || 0;
      var discount = (ap > 0 && mb > 0) ? (ap - mb) / ap * 100 : null;
      var b12 = bandAt(12);
      var downAbs = Math.abs(b12.down[0]);
      var safety = discount != null ? discount - downAbs : null;
      var rets = null;
      if (ap > 0 && mb > 0) {
        rets = [12, 36, 60, 120].map(function (t) {
          var z = centerSigma(t), price = ap * (1 + z.c / 100), ret = (price - mb) / mb * 100;
          return { t: t, c: z.c, ret: ret };
        });
      }
      auInfo = { discount: discount, safety: safety, downAbs: downAbs, rets: rets, ap: ap, mb: mb };
    }
    var cx = api.getContext ? api.getContext() : { displayName: reg.name, detailLabel: '', regionName: reg.name, sidoName: reg.sidoName };
    return { api: api, st: st, reg: reg, id: id, displayName: cx.displayName, detailLabel: cx.detailLabel || '', regName: reg.name, sidoName: reg.sidoName, profileLabel: reg.profileLabel || '',
      P: P, ptypeKey: ptypeKey, ptype: ptype, R: R, sale: P.sale, jeonse: P.jeonse, supplyRatio: sratio,
      demand: dem, supply: sup, net: net, inflow: inflow, outflow: outflow, outsideShare: P.outsideShare,
      listSale: listSale, listJeonse: listJeonse, kbSale: kbSale, kbJeonse: kbJeonse, volume: vol, volBase: P.volBase,
      jeonseRatio: jr, gapMarket: gapMarket, gapJeonse: gapJeonse, loc: loc, locAvg: locAvg, locAvgAll: mean(loc),
      macro: macro, macroScore: mp.total, macroParts: mp, chanceSignal: chanceSignal, chanceYes: yes, chanceUnk: unk,
      bias: bias, d12: d12, d24: d24, sig12: sig12, centerSigma: centerSigma, bandAt: bandAt, probsFromBias: probsFromBias,
      aiScore: aiScore, grade: grade, marketScore: marketScore, supplyScore: supplyScore, jeonseScore: jeonseScore,
      signals: sig, weights: W, avgListing3: avgListing3, avgKb3: avgKb3, net12: net12, auInfo: auInfo, csv: csv };
  }

  /* ---------- 공통 스타일 조각 ---------- */
  function badge(text, cls) { return '<span class="badge ' + (cls || 'ind') + '">' + esc(text) + '</span>'; }
  function strengthLabel(v) {
    if (v >= 50) return '매우 강한 상승 우세';
    if (v >= 25) return '상승 우세';
    if (v >= 8) return '약한 상승 우세';
    if (v > -8) return '보합(중립)';
    if (v > -25) return '약한 하락 우세';
    if (v > -50) return '하락 우세';
    return '매우 강한 하락 우세';
  }
  function strengthTone(v) { return toneOf(v, 8, -8); }
  function supplyBadgeLabel(r) { return r > 115 ? '과잉' : (r < 85 ? '부족' : '적정'); }
  function supplyTone(r) { return r > 115 ? 'down' : (r < 85 ? 'up' : 'flat'); }
  function directionInfo(bias) {
    if (bias >= 10) return { label: '상승 우세', tone: 'up', arrow: '▲' };
    if (bias <= -10) return { label: '하락 우세', tone: 'down', arrow: '▼' };
    return { label: '보합', tone: 'flat', arrow: '▬' };
  }
  function listingVerdict(avg3) {
    if (avg3 <= -1.2) return { label: '매물 잠김', tone: 'up', desc: '매물이 줄어드는 구간 — 매수 우위 신호' };
    if (avg3 >= 1.2) return { label: '매물 출회', tone: 'down', desc: '매물이 늘어나는 구간 — 매수자 우위 신호' };
    return { label: '균형', tone: 'flat', desc: '매물 증감이 균형을 이루는 구간' };
  }
  function peakVerdict(pctChange) {
    if (pctChange >= 0) return { label: '신고가 경신', tone: 'up', cls: 'em' };
    if (pctChange > -10) return { label: '조정', tone: 'flat', cls: 'amber' };
    return { label: '급락', tone: 'down', cls: 'coral' };
  }

  /* ---------- 인라인 SVG 차트 ---------- */
  function gaugeSvg(val, caption) {
    var W = 340, H = 206, cx = 170, cy = 162, r = 116;
    function pt(deg, rr) { var a = deg * Math.PI / 180; return [(cx + rr * Math.cos(a)).toFixed(1), (cy - rr * Math.sin(a)).toFixed(1)]; }
    function arc(a0, a1, rr) { var p0 = pt(a0, rr), p1 = pt(a1, rr); var large = Math.abs(a1 - a0) > 180 ? 1 : 0; return 'M' + p0[0] + ' ' + p0[1] + ' A ' + rr + ' ' + rr + ' 0 ' + large + ' 1 ' + p1[0] + ' ' + p1[1]; }
    var ang = 180 - (clamp(val, -100, 100) + 100) * 0.9;
    var np = pt(ang, r - 24);
    var tone = strengthTone(val);
    var col = tone === 'up' ? '#047857' : (tone === 'down' ? '#be123c' : '#92400e');
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(caption) + ' 시장강도 게이지 ' + Math.round(val) + '">';
    s += '<path d="' + arc(180, 112.5, r) + '" fill="none" stroke="#fecdd3" stroke-width="18" stroke-linecap="round"/>';
    s += '<path d="' + arc(112.5, 67.5, r) + '" fill="none" stroke="#fde68a" stroke-width="18"/>';
    s += '<path d="' + arc(67.5, 0, r) + '" fill="none" stroke="#a7f3d0" stroke-width="18" stroke-linecap="round"/>';
    s += '<text x="22" y="190" font-size="11" font-weight="800" fill="#94a3b8">−100</text>';
    s += '<text x="' + (W - 22) + '" y="190" font-size="11" font-weight="800" fill="#94a3b8" text-anchor="end">+100</text>';
    s += '<text x="' + cx + '" y="30" font-size="11" font-weight="800" fill="#94a3b8" text-anchor="middle">0</text>';
    s += '<line x1="' + cx + '" y1="' + cy + '" x2="' + np[0] + '" y2="' + np[1] + '" stroke="#1e293b" stroke-width="5.5" stroke-linecap="round"/>';
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="9" fill="#1e293b"/><circle cx="' + cx + '" cy="' + cy + '" r="3.5" fill="#fff"/>';
    s += '<text x="' + cx + '" y="124" text-anchor="middle" font-size="40" font-weight="900" fill="' + col + '" font-family="system-ui,sans-serif">' + (val > 0 ? '+' : '') + Math.round(val) + '</text>';
    s += '<text x="' + cx + '" y="146" text-anchor="middle" font-size="12" font-weight="800" fill="#5a6b8c" font-family="system-ui,sans-serif">' + esc(strengthLabel(val)) + '</text>';
    s += '</svg>';
    return s;
  }

  function twoLineChart(labels, a, b, opts) {
    opts = opts || {};
    var W = opts.width || 580, H = opts.height || 240, L = 44, R = 14, T = 16, B = 30;
    var all = a.concat(b).filter(function (v) { return v != null && isFinite(v); });
    var mx = Math.max.apply(null, all.concat([0])), mn = Math.min.apply(null, all.concat([0]));
    if (mx - mn < 1.2) { var mid = (mx + mn) / 2; mx = mid + 0.8; mn = mid - 0.8; }
    var pad = (mx - mn) * 0.12; mx += pad; mn -= pad;
    function X(i) { return L + (W - L - R) * (labels.length <= 1 ? 0.5 : i / (labels.length - 1)); }
    function Y(v) { return T + (H - T - B) * (mx - v) / (mx - mn); }
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opts.aria || '추이 차트') + '">';
    var g, i;
    for (g = 0; g <= 4; g++) {
      var gv = mn + (mx - mn) * g / 4, gy = Y(gv);
      s += '<line x1="' + L + '" y1="' + gy.toFixed(1) + '" x2="' + (W - R) + '" y2="' + gy.toFixed(1) + '" stroke="rgba(99,102,241,.12)" stroke-width="1"/>';
      s += '<text x="' + (L - 6) + '" y="' + (gy + 3.5).toFixed(1) + '" font-size="10" font-weight="700" fill="#8494b5" text-anchor="end">' + gv.toFixed(1) + '</text>';
    }
    if (mn < 0 && mx > 0) s += '<line x1="' + L + '" y1="' + Y(0).toFixed(1) + '" x2="' + (W - R) + '" y2="' + Y(0).toFixed(1) + '" stroke="#94a3b8" stroke-dasharray="4 4" stroke-width="1.2"/>';
    for (i = 0; i < labels.length; i++) {
      s += '<text x="' + X(i).toFixed(1) + '" y="' + (H - 10) + '" font-size="10" font-weight="700" fill="#8494b5" text-anchor="middle">' + esc(shortMonth(labels[i])) + '</text>';
    }
    function path(arr) { var d = '', started = false; for (var k = 0; k < arr.length; k++) { if (arr[k] == null) continue; d += (started ? 'L' : 'M') + X(k).toFixed(1) + ' ' + Y(arr[k]).toFixed(1); started = true; } return d; }
    s += '<path d="' + path(a) + '" fill="none" stroke="' + (opts.colorA || '#059669') + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
    s += '<path d="' + path(b) + '" fill="none" stroke="' + (opts.colorB || '#0ea5e9') + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 0"/>';
    for (i = 0; i < labels.length; i++) {
      if (a[i] != null) s += '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(a[i]).toFixed(1) + '" r="3.2" fill="#fff" stroke="' + (opts.colorA || '#059669') + '" stroke-width="2.2"/>';
      if (b[i] != null) s += '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(b[i]).toFixed(1) + '" r="3.2" fill="#fff" stroke="' + (opts.colorB || '#0ea5e9') + '" stroke-width="2.2"/>';
    }
    var li = labels.length - 1;
    if (a[li] != null) s += '<text x="' + X(li).toFixed(1) + '" y="' + (Y(a[li]) - 9).toFixed(1) + '" font-size="11" font-weight="900" fill="' + (opts.colorA || '#059669') + '" text-anchor="end">' + (a[li] > 0 ? '+' : '') + a[li].toFixed(1) + (opts.unit || '%') + '</text>';
    if (b[li] != null) s += '<text x="' + X(li).toFixed(1) + '" y="' + (Y(b[li]) + 17).toFixed(1) + '" font-size="11" font-weight="900" fill="' + (opts.colorB || '#0ea5e9') + '" text-anchor="end">' + (b[li] > 0 ? '+' : '') + b[li].toFixed(1) + (opts.unit || '%') + '</text>';
    s += '</svg>';
    return s;
  }

  function supplyChartSvg(dem, sup) {
    var W = 580, H = 250, L = 48, R = 14, T = 20, B = 34, years = ['2026', '2027', '2028'];
    var mx = Math.max.apply(null, dem.concat(sup)) || 1; mx = Math.ceil(mx * 1.15 / 100) * 100;
    function Y(v) { return T + (H - T - B) * (1 - v / mx); }
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="연도별 적정 수요 대비 입주 예정 물량 막대 그래프">';
    var g, i;
    for (g = 0; g <= 4; g++) {
      var gv = mx * g / 4, gy = Y(gv);
      s += '<line x1="' + L + '" y1="' + gy.toFixed(1) + '" x2="' + (W - R) + '" y2="' + gy.toFixed(1) + '" stroke="rgba(99,102,241,.12)"/>';
      s += '<text x="' + (L - 6) + '" y="' + (gy + 3.5).toFixed(1) + '" font-size="10" font-weight="700" fill="#8494b5" text-anchor="end">' + Math.round(gv).toLocaleString('ko-KR') + '</text>';
    }
    var gw = (W - L - R) / 3;
    for (i = 0; i < 3; i++) {
      var cx = L + gw * i + gw / 2, bw = Math.min(46, gw * 0.26), gap = 6;
      var x1 = cx - bw - gap / 2, x2 = cx + gap / 2;
      var h1 = (H - T - B) - (Y(dem[i]) - T), h2 = (H - T - B) - (Y(sup[i]) - T);
      s += '<rect x="' + x1.toFixed(1) + '" y="' + Y(dem[i]).toFixed(1) + '" width="' + bw + '" height="' + Math.max(1, h1).toFixed(1) + '" rx="7" fill="url(#v2BarInd)"/>';
      s += '<rect x="' + x2.toFixed(1) + '" y="' + Y(sup[i]).toFixed(1) + '" width="' + bw + '" height="' + Math.max(1, h2).toFixed(1) + '" rx="7" fill="url(#v2BarEm)"/>';
      s += '<text x="' + (x1 + bw / 2).toFixed(1) + '" y="' + (Y(dem[i]) - 5).toFixed(1) + '" font-size="10.5" font-weight="900" fill="#4338ca" text-anchor="middle">' + fmtNum(dem[i]) + '</text>';
      s += '<text x="' + (x2 + bw / 2).toFixed(1) + '" y="' + (Y(sup[i]) - 5).toFixed(1) + '" font-size="10.5" font-weight="900" fill="#047857" text-anchor="middle">' + fmtNum(sup[i]) + '</text>';
      s += '<text x="' + cx.toFixed(1) + '" y="' + (H - 12) + '" font-size="12" font-weight="900" fill="#334155" text-anchor="middle">' + years[i] + '</text>';
    }
    s = '<defs><linearGradient id="v2BarInd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#818cf8"/><stop offset="1" stop-color="#4338ca"/></linearGradient><linearGradient id="v2BarEm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34d399"/><stop offset="1" stop-color="#047857"/></linearGradient></defs>' + s;
    s += '</svg>';
    return s;
  }

  function popChartSvg(labels, net) {
    var W = 580, H = 240, L = 48, R = 14, T = 18, B = 30;
    var mx = Math.max.apply(null, net.concat([1])), mn = Math.min.apply(null, net.concat([0]));
    var span = Math.max(40, Math.max(Math.abs(mx), Math.abs(mn)) * 1.25);
    mx = span; mn = -span;
    function X(i) { return L + (W - L - R) * (i / (labels.length - 1)); }
    function Y(v) { return T + (H - T - B) * (mx - v) / (mx - mn); }
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="12개월 순이동 추이 라인 차트">';
    var g, i;
    for (g = 0; g <= 4; g++) {
      var gv = mn + (mx - mn) * g / 4, gy = Y(gv);
      s += '<line x1="' + L + '" y1="' + gy.toFixed(1) + '" x2="' + (W - R) + '" y2="' + gy.toFixed(1) + '" stroke="rgba(99,102,241,.12)"/>';
      s += '<text x="' + (L - 6) + '" y="' + (gy + 3.5).toFixed(1) + '" font-size="10" font-weight="700" fill="#8494b5" text-anchor="end">' + (gv > 0 ? '+' : '') + Math.round(gv) + '</text>';
    }
    s += '<line x1="' + L + '" y1="' + Y(0).toFixed(1) + '" x2="' + (W - R) + '" y2="' + Y(0).toFixed(1) + '" stroke="#94a3b8" stroke-dasharray="4 4" stroke-width="1.3"/>';
    var d = '', area = '';
    for (i = 0; i < net.length; i++) { d += (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(net[i]).toFixed(1); }
    area = d + 'L' + X(net.length - 1).toFixed(1) + ' ' + Y(0).toFixed(1) + 'L' + X(0).toFixed(1) + ' ' + Y(0).toFixed(1) + 'Z';
    s += '<path d="' + area + '" fill="rgba(99,102,241,.12)"/>';
    s += '<path d="' + d + '" fill="none" stroke="#4f46e5" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>';
    for (i = 0; i < net.length; i++) {
      s += '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(net[i]).toFixed(1) + '" r="4" fill="#fff" stroke="' + (net[i] >= 0 ? '#059669' : '#e11d48') + '" stroke-width="2.6"/>';
      if (i % 2 === 0 || i === net.length - 1) s += '<text x="' + X(i).toFixed(1) + '" y="' + (H - 10) + '" font-size="10" font-weight="700" fill="#8494b5" text-anchor="middle">' + esc(shortMonth(labels[i])) + '</text>';
      if (i === net.length - 1) s += '<text x="' + (X(i) - 4).toFixed(1) + '" y="' + (Y(net[i]) - 10).toFixed(1) + '" font-size="11" font-weight="900" fill="' + (net[i] >= 0 ? '#047857' : '#be123c') + '" text-anchor="end">' + (net[i] > 0 ? '+' : '') + fmtNum(net[i]) + '명</text>';
    }
    s += '</svg>';
    return s;
  }

  function volumeChartSvg(labels, vol) {
    var W = 580, H = 220, L = 46, R = 12, T = 18, B = 32;
    var mx = Math.max.apply(null, vol) * 1.2 || 1;
    function X(i) { return L + (W - L - R) * (i + 0.5) / vol.length; }
    function Y(v) { return T + (H - T - B) * (1 - v / mx); }
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="최근 12개월 계약일 기준 월별 거래량 막대 그래프">';
    var g, i;
    for (g = 0; g <= 3; g++) {
      var gv = mx * g / 3, gy = Y(gv);
      s += '<line x1="' + L + '" y1="' + gy.toFixed(1) + '" x2="' + (W - R) + '" y2="' + gy.toFixed(1) + '" stroke="rgba(99,102,241,.12)"/>';
      s += '<text x="' + (L - 6) + '" y="' + (gy + 3.5).toFixed(1) + '" font-size="10" font-weight="700" fill="#8494b5" text-anchor="end">' + Math.round(gv).toLocaleString('ko-KR') + '</text>';
    }
    var bw = Math.min(30, (W - L - R) / vol.length * 0.62);
    for (i = 0; i < vol.length; i++) {
      var x = X(i) - bw / 2, y = Y(vol[i]), h = (H - T - B) - (y - T);
      var last = i === vol.length - 1;
      s += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(1, h).toFixed(1) + '" rx="5" fill="' + (last ? 'url(#v2VolEm)' : 'url(#v2VolInd)') + '"/>';
      if (i % 2 === 1 || last) s += '<text x="' + X(i).toFixed(1) + '" y="' + (H - 10) + '" font-size="9.5" font-weight="700" fill="#8494b5" text-anchor="middle">' + esc(shortMonth(labels[i])) + '</text>';
      if (last) s += '<text x="' + X(i).toFixed(1) + '" y="' + (y - 5).toFixed(1) + '" font-size="10.5" font-weight="900" fill="#047857" text-anchor="middle">' + fmtNum(vol[i]) + '</text>';
    }
    s = '<defs><linearGradient id="v2VolInd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a5b4fc"/><stop offset="1" stop-color="#6366f1"/></linearGradient><linearGradient id="v2VolEm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ee7b7"/><stop offset="1" stop-color="#059669"/></linearGradient></defs>' + s;
    s += '</svg>';
    return s;
  }

  function radarSvg(labels, values) {
    var W = 380, H = 300, cx = 190, cy = 158, R = 96, n = 5;
    function pt(i, rr) { var a = (-90 + i * 72) * Math.PI / 180; return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)]; }
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="5대 입지 점수 레이더 차트">';
    var ring, i;
    for (ring = 1; ring <= 4; ring++) {
      var rr = R * ring / 4, poly = [];
      for (i = 0; i < n; i++) { var p = pt(i, rr); poly.push(p[0].toFixed(1) + ',' + p[1].toFixed(1)); }
      s += '<polygon points="' + poly.join(' ') + '" fill="none" stroke="#dbe2f5" stroke-width="1.2"/>';
    }
    for (i = 0; i < n; i++) {
      var e = pt(i, R);
      s += '<line x1="' + cx + '" y1="' + cy + '" x2="' + e[0].toFixed(1) + '" y2="' + e[1].toFixed(1) + '" stroke="#dbe2f5" stroke-width="1.2"/>';
    }
    var dpts = [];
    for (i = 0; i < n; i++) { var dv = pt(i, R * clamp(values[i], 0, 100) / 100); dpts.push(dv[0].toFixed(1) + ',' + dv[1].toFixed(1)); }
    s += '<polygon points="' + dpts.join(' ') + '" fill="rgba(99,102,241,.26)" stroke="#4f46e5" stroke-width="2.6" stroke-linejoin="round"/>';
    for (i = 0; i < n; i++) {
      var dot = pt(i, R * clamp(values[i], 0, 100) / 100);
      s += '<circle cx="' + dot[0].toFixed(1) + '" cy="' + dot[1].toFixed(1) + '" r="4" fill="#4f46e5" stroke="#fff" stroke-width="2"/>';
      var lp = pt(i, R + 22);
      var anchor = Math.abs(lp[0] - cx) < 12 ? 'middle' : (lp[0] > cx ? 'start' : 'end');
      s += '<text x="' + lp[0].toFixed(1) + '" y="' + (lp[1] + 4).toFixed(1) + '" font-size="11.5" font-weight="900" fill="#334155" text-anchor="' + anchor + '">' + esc(labels[i]) + '</text>';
      s += '<text x="' + lp[0].toFixed(1) + '" y="' + (lp[1] + 18).toFixed(1) + '" font-size="10.5" font-weight="800" fill="#6366f1" text-anchor="' + anchor + '">' + Math.round(values[i]) + '점</text>';
    }
    s += '</svg>';
    return s;
  }

  function donutSvg(score, grade) {
    var R = 78, C = 2 * Math.PI * R, dash = C * clamp(score, 0, 100) / 100;
    var s = '<svg viewBox="0 0 240 240" role="img" aria-label="AI 종합 투자점수 ' + score + '점 ' + grade + '등급">';
    s += '<defs><linearGradient id="v2DonutGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#34d399"/><stop offset=".5" stop-color="#38bdf8"/><stop offset="1" stop-color="#6366f1"/></linearGradient></defs>';
    s += '<circle cx="120" cy="120" r="' + R + '" fill="none" stroke="rgba(99,102,241,.12)" stroke-width="20"/>';
    s += '<circle cx="120" cy="120" r="' + R + '" fill="none" stroke="url(#v2DonutGrad)" stroke-width="20" stroke-linecap="round" stroke-dasharray="' + dash.toFixed(1) + ' ' + (C - dash).toFixed(1) + '" transform="rotate(-90 120 120)"/>';
    s += '<text x="120" y="116" text-anchor="middle" font-size="52" font-weight="900" fill="#13203e" font-family="system-ui,sans-serif">' + score + '</text>';
    s += '<text x="120" y="140" text-anchor="middle" font-size="12" font-weight="800" fill="#5a6b8c" font-family="system-ui,sans-serif">100점 만점 · ' + esc(grade) + '등급</text>';
    s += '</svg>';
    return s;
  }

  function hzTicks(months) {
    if (months === 12) return [0, 3, 6, 9, 12];
    if (months === 24) return [0, 6, 12, 18, 24];
    if (months === 36) return [0, 12, 24, 36];
    if (months === 60) return [0, 12, 24, 36, 48, 60];
    return [0, 24, 48, 72, 96, 120];
  }
  function tickLabel(m, months) {
    if (m === 0) return '지금';
    if (months <= 24) return m + '개월';
    if (m % 12 === 0) return (m / 12) + '년';
    return m + '개월';
  }

  function integratedChartSvg(M, hzMonths) {
    var W = 780, H = 320, L = 54, R = 18, T = 22, B = 36;
    var pts = [], step = hzMonths <= 36 ? 1 : (hzMonths <= 60 ? 2 : 4), t;
    for (t = 0; t <= hzMonths; t += step) {
      var z = M.centerSigma(t), s = z.s;
      pts.push({ t: t, c: z.c, upLo: z.c + 0.5 * s, upHi: z.c + 1.6 * s, dnHi: z.c - 0.5 * s, dnLo: z.c - 1.6 * s, inHi: z.c + 0.674 * s, inLo: z.c - 0.674 * s });
    }
    if (pts[pts.length - 1].t !== hzMonths) {
      var ze = M.centerSigma(hzMonths), se = ze.s;
      pts.push({ t: hzMonths, c: ze.c, upLo: ze.c + 0.5 * se, upHi: ze.c + 1.6 * se, dnHi: ze.c - 0.5 * se, dnLo: ze.c - 1.6 * se, inHi: ze.c + 0.674 * se, inLo: ze.c - 0.674 * se });
    }
    var ysAll = [0], i;
    for (i = 0; i < pts.length; i++) { ysAll.push(pts[i].upHi, pts[i].dnLo); }
    var yMax = Math.max.apply(null, ysAll), yMin = Math.min.apply(null, ysAll);
    var pad = Math.max(1.2, (yMax - yMin) * 0.08);
    yMax += pad; yMin -= pad;
    if (yMax - yMin < 6) { var mid = (yMax + yMin) / 2; yMax = mid + 3; yMin = mid - 3; }
    function X(tt) { return L + (W - L - R) * (tt / hzMonths); }
    function Y(v) { return T + (H - T - B) * (yMax - v) / (yMax - yMin); }
    function poly(loKey, hiKey) { return pts.map(function (p) { return X(p.t).toFixed(1) + ',' + Y(p[loKey]).toFixed(1); }).join(' ') + ' ' + pts.slice().reverse().map(function (p) { return X(p.t).toFixed(1) + ',' + Y(p[hiKey]).toFixed(1); }).join(' '); }
    function pathOf(key) { return pts.map(function (p, k) { return (k ? 'L' : 'M') + X(p.t).toFixed(1) + ' ' + Y(p[key]).toFixed(1); }).join(' '); }
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="통합 집값 예측 그래프 ' + hzMonths + '개월">';
    var g;
    for (g = 0; g <= 4; g++) {
      var gv = yMin + (yMax - yMin) * g / 4, gy = Y(gv);
      s += '<line x1="' + L + '" y1="' + gy.toFixed(1) + '" x2="' + (W - R) + '" y2="' + gy.toFixed(1) + '" stroke="rgba(99,102,241,.12)" stroke-width="1"/>';
      s += '<text x="' + (L - 7) + '" y="' + (gy + 3.5).toFixed(1) + '" font-size="10.5" font-weight="700" fill="#8494b5" text-anchor="end">' + (gv > 0 ? '+' : '') + gv.toFixed(1) + '%</text>';
    }
    s += '<line x1="' + L + '" y1="' + Y(0).toFixed(1) + '" x2="' + (W - R) + '" y2="' + Y(0).toFixed(1) + '" stroke="#94a3b8" stroke-dasharray="5 4" stroke-width="1.4"/>';
    s += '<polygon points="' + poly('upLo', 'upHi') + '" fill="rgba(16,185,129,.24)"/>';
    s += '<polygon points="' + poly('dnLo', 'dnHi') + '" fill="rgba(251,113,133,.22)"/>';
    s += '<polygon points="' + poly('inLo', 'inHi') + '" fill="rgba(99,102,241,.14)"/>';
    s += '<path d="' + pathOf('c') + '" fill="none" stroke="#4f46e5" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>';
    var ticks = hzTicks(hzMonths);
    ticks.forEach(function (m) {
      var x = X(m);
      s += '<line x1="' + x.toFixed(1) + '" y1="' + (H - B) + '" x2="' + x.toFixed(1) + '" y2="' + (H - B + 4) + '" stroke="#94a3b8"/>';
      s += '<text x="' + x.toFixed(1) + '" y="' + (H - 12) + '" font-size="10.5" font-weight="800" fill="#5a6b8c" text-anchor="middle">' + esc(tickLabel(m, hzMonths)) + '</text>';
    });
    // 12·24개월 지점 표시(보이는 범위 안에서)
    [12, 24].forEach(function (mm) {
      if (mm <= hzMonths) {
        var zz = M.centerSigma(mm), x2 = X(mm), y2 = Y(zz.c);
        s += '<line x1="' + x2.toFixed(1) + '" y1="' + T + '" x2="' + x2.toFixed(1) + '" y2="' + (H - B) + '" stroke="rgba(79,70,229,.25)" stroke-dasharray="3 4" stroke-width="1.2"/>';
        s += '<circle cx="' + x2.toFixed(1) + '" cy="' + y2.toFixed(1) + '" r="4.2" fill="#fff" stroke="#4f46e5" stroke-width="2.6"/>';
        if (mm !== hzMonths) s += '<text x="' + (x2 + 6).toFixed(1) + '" y="' + (y2 - 8).toFixed(1) + '" font-size="10.5" font-weight="900" fill="#4338ca">' + mm + 'M ' + (zz.c > 0 ? '+' : '') + zz.c.toFixed(1) + '%</text>';
      }
    });
    var zEnd = M.centerSigma(hzMonths), xe = X(hzMonths), ye = Y(zEnd.c);
    s += '<circle cx="' + xe.toFixed(1) + '" cy="' + ye.toFixed(1) + '" r="5.2" fill="#4f46e5" stroke="#fff" stroke-width="2.5"/>';
    s += '<text x="' + (xe - 6).toFixed(1) + '" y="' + (ye - 10).toFixed(1) + '" font-size="12" font-weight="900" fill="#3730a3" text-anchor="end">' + esc(HZ[hzMonths].label) + ' 기대 ' + (zEnd.c > 0 ? '+' : '') + zEnd.c.toFixed(1) + '%</text>';
    s += '</svg>';
    return s;
  }

  /* ============================================================
     A. 상단 지역 통합 검색 + 경매 사건번호 입력바
     ============================================================ */
  var sugItems = [];
  var ready = false, activeDetailTab = null, builtRegionId = '';
  var csvParsed = null;   // {headers, rows, numericCols, fileName}

  function normQ(s) { return String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ''); }
  function findRegionMatches(q) {
    var n = normQ(q); if (!n) return [];
    var out = [];
    EO.REGIONS.forEach(function (r) {
      var cands = [normQ(r.sidoName + r.name), normQ(r.name), normQ(r.short), normQ(r.sidoShort + r.name)];
      var best = 0;
      cands.forEach(function (c) { if (c && n.indexOf(c) >= 0 && c.length > best) best = c.length; });
      if (best > 0) out.push({ reg: r, len: best });
    });
    out.sort(function (a, b) { return b.len - a.len; });
    return out;
  }
  function findDongMatches(q) {
    var n = normQ(q); if (!n || !window.EO_AREA) return [];
    var exact = [], part = [];
    for (var rid in window.EO_AREA) {
      if (!Object.prototype.hasOwnProperty.call(window.EO_AREA, rid)) continue;
      var arr = window.EO_AREA[rid];
      for (var i = 0; i < arr.length; i++) {
        var d = arr[i];
        if (d === n) exact.push({ regionId: rid, dong: d, exact: true });
        else if (n.length >= 2 && d.indexOf(n) >= 0) part.push({ regionId: rid, dong: d, exact: false });
      }
    }
    part.sort(function (a, b) { return a.dong.length - b.dong.length; });
    return exact.concat(part).slice(0, 16);
  }
  function parseRegionQuery(q) {
    var n = normQ(q); if (!n) return null;
    var rm = findRegionMatches(q);
    if (rm.length) {
      var reg = rm[0].reg, rest = n;
      [normQ(reg.sidoName + reg.name), normQ(reg.sidoName), normQ(reg.name), normQ(reg.sidoShort + reg.name), normQ(reg.short), normQ(reg.sidoShort)].forEach(function (c) { if (c) rest = rest.replace(c, ''); });
      rest = rest.replace(/^[-·,()\s]+|[-·,()\s]+$/g, '');
      var detail = (rest && rest.length >= 2 && /[읍면동]$/.test(rest)) ? rest : '';
      return { regionId: reg.id, detail: detail };
    }
    var dm = findDongMatches(q);
    if (dm.length) {
      var ex = dm.filter(function (x) { return x.exact; });
      var pick = ex.length ? ex : dm;
      if (pick.length === 1) return { regionId: pick[0].regionId, detail: pick[0].dong, viaDong: true };
      return { candidates: pick };
    }
    return null;
  }
  function parseCaseNo(str) {
    var s = String(str || '').trim(); if (!s) return null;
    var m = s.match(/(\d{4})\s*[-]?\s*(타경|경매)\s*[-]?\s*(\d{1,6})/);
    if (m) { var num = String(parseInt(m[3], 10)); return { year: m[1], kind: '타경', num: num, norm: m[1] + '타경' + num }; }
    var m2 = s.match(/(\d{4})\s*[- ]+\s*(\d{2,6})/);
    if (m2) { var n2 = String(parseInt(m2[2], 10)); return { year: m2[1], kind: '타경', num: n2, norm: m2[1] + '타경' + n2 }; }
    return null;
  }

  function buildTopSearch() {
    var root = $('v2TopSearchInner'); if (!root) return;
    var regOpts = '<option value="">지역을 선택하세요</option>';
    EO.SIDO.forEach(function (s) {
      regOpts += '<optgroup label="' + esc(s.name) + '">';
      EO.REGIONS.forEach(function (r) { if (r.sido === s.id) regOpts += '<option value="' + r.id + '">' + esc(r.name) + '</option>'; });
      regOpts += '</optgroup>';
    });
    var typeOpts = PTYPE_ORDER.map(function (k) { return '<option value="' + k + '">' + PTYPES[k].emoji + ' ' + PTYPES[k].name + '</option>'; }).join('');
    var quick = ['경상북도 포항시 북구 흥해읍', '서울특별시 강남구', '부산광역시 해운대구', '경상북도 경주시 보문동', '대구광역시 수성구'];
    root.innerHTML =
      '<div class="v2-ts-card">' +
        '<div class="v2-ts-top">' +
          '<div class="v2-ts-title"><span class="v2-em-ic">🗺️</span> 지역·경매 통합 검색 — 어디를 볼까요?</div>' +
          '<div class="v2-ts-modes" role="group" aria-label="검색 방식 선택">' +
            '<button type="button" class="v2-ts-mode" data-tsmode="region">🔍 지역 검색</button>' +
            '<button type="button" class="v2-ts-mode" data-tsmode="auction">⚖️ 경매 사건번호</button>' +
          '</div>' +
        '</div>' +
        '<div id="v2TsRegionPane">' +
          '<div class="v2-ts-row">' +
            '<div class="v2-search-wrap">' +
              '<span class="v2-search-ic">🔍</span>' +
              '<input id="v2RegionInput" class="v2-search-input" type="text" autocomplete="off" spellcheck="false" placeholder="예: 경상북도 포항시 북구 흥해읍 · 포항시 북구 · 흥해읍" aria-label="지역 통합 검색 (시·군·구·읍·면·동)" role="combobox" aria-expanded="false" aria-controls="v2RegionSug" aria-autocomplete="list">' +
              '<button type="button" id="v2RegionClear" class="v2-search-clear" aria-label="검색어 지우기" hidden>✕</button>' +
            '</div>' +
            '<button type="button" class="btn primary" id="v2RegionGo">검색 적용</button>' +
          '</div>' +
          '<div class="v2-search-wrap" style="margin-top:0">' +
            '<div id="v2RegionSug" class="v2-sug" role="listbox" aria-label="지역 검색 추천" hidden></div>' +
          '</div>' +
          '<div class="v2-now-row" id="v2NowRow"></div>' +
          '<div class="v2-quick-row" id="v2QuickRow"><span class="v2-quick-label">빠른 예시</span>' + quick.map(function (q) { return '<button type="button" class="v2-quick" data-quick="' + esc(q) + '">' + esc(q) + '</button>'; }).join('') + '</div>' +
        '</div>' +
        '<div id="v2TsAuctionPane" class="v2-hide">' +
          '<div class="v2-au-grid">' +
            '<label class="v2-field"><span>사건번호 <small>(예: 2025타경1234)</small></span><input id="v2AuCase" class="v2-inp" type="text" autocomplete="off" spellcheck="false" placeholder="예: 2025타경1234" aria-label="경매 사건번호"></label>' +
            '<label class="v2-field"><span>물건 유형 <small>(전용 가중치 적용)</small></span><select id="v2AuType" class="v2-sel" aria-label="경매 물건 유형">' + typeOpts + '</select></label>' +
          '</div>' +
          '<div id="v2AuParse" class="v2-au-parse"></div>' +
          '<div class="v2-au-row2">' +
            '<label class="v2-field"><span>연동 지역 <small>(선택 시 메인 권역도 함께 바뀝니다)</small></span><select id="v2AuRegion" class="v2-sel" aria-label="경매 연동 지역">' + regOpts + '</select></label>' +
            '<label class="v2-field"><span>감정가 (만원, 선택)</span><input id="v2AuAppraisal" class="v2-inp" type="number" min="0" step="100" inputmode="numeric" placeholder="예: 32000"></label>' +
          '</div>' +
          '<div class="v2-au-row2">' +
            '<label class="v2-field"><span>최저가 (만원, 선택)</span><input id="v2AuMin" class="v2-inp" type="number" min="0" step="100" inputmode="numeric" placeholder="예: 22400"></label>' +
            '<div class="v2-field"><span>할인율 미리보기</span><div id="v2AuDiscount" class="v2-parse-chip" style="padding:9px 11px">감정가·최저가를 입력해 주세요</div></div>' +
          '</div>' +
          '<div class="v2-au-actions">' +
            '<button type="button" class="btn primary small" id="v2AuApply">⚖️ 사건번호 적용 — 전용 가중치로 예측</button>' +
            '<button type="button" class="btn small ghost" id="v2AuClear">적용 해제</button>' +
            '<a class="v2-radar-link" href="https://www.courtauction.go.kr/" target="_blank" rel="noopener noreferrer">대법원 법원경매정보 원문 조회 ↗</a>' +
          '</div>' +
          '<div class="v2-au-note">※ <b>정직한 한계 고지</b> — 이 앱은 정적 GitHub Pages 웹앱이라 <b>대법원 사건번호를 실시간으로 자동 조회(크롤링)하지 않습니다.</b> 사건번호는 입력·파싱과 최근 조회 목록 저장 용도이며, 실제 사건 내용(감정가·최저가·권리관계·기일)은 반드시 <a href="https://www.courtauction.go.kr/" target="_blank" rel="noopener noreferrer">대법원 법원경매정보(courtauction.go.kr)</a>에서 원문을 확인한 뒤 감정가·최저가·물건 유형을 직접 입력해 시뮬레이션하세요.</div>' +
          '<div class="v2-recent" id="v2AuRecent"></div>' +
        '</div>' +
      '</div>';

    var inp = $('v2RegionInput');
    inp.addEventListener('input', function () {
      $('v2RegionClear').hidden = !inp.value;
      renderRegionSug(inp.value);
    });
    inp.addEventListener('focus', function () { if (inp.value) renderRegionSug(inp.value); });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); applyRegionQuery(inp.value); }
      else if (e.key === 'Escape') { hideSug(); }
    });
    $('v2RegionClear').addEventListener('click', function () { inp.value = ''; $('v2RegionClear').hidden = true; hideSug(); inp.focus(); });
    $('v2RegionGo').addEventListener('click', function () { applyRegionQuery(inp.value); });
    var sug = $('v2RegionSug');
    sug.addEventListener('mousedown', function (e) {
      e.preventDefault();
      var b = e.target.closest('[data-sg]'); if (!b) return;
      pickSug(Number(b.getAttribute('data-sg')));
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest || !e.target.closest('#v2TsRegionPane')) hideSug();
    });
    // 경매 입력바 이벤트
    $('v2AuCase').addEventListener('input', function (e) { V2.auction.caseNo = e.target.value.slice(0, 24); saveV2(); refreshTopSearchDynamic(); });
    $('v2AuCase').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); auctionApply(); } });
    $('v2AuType').addEventListener('change', function (e) {
      V2.auction.ptype = PTYPES[e.target.value] ? e.target.value : 'apt'; saveV2();
      refreshTopSearchDynamic(); updateIntegration(); if (activeDetailTab) updateDetailOutputs(activeDetailTab);
      if (V2.auction.applied) getApi().toast(PTYPES[V2.auction.ptype].name + ' 전용 가중치로 다시 계산했습니다');
    });
    $('v2AuRegion').addEventListener('change', function (e) {
      var val = e.target.value; if (!val) return;
      V2.auction.regionId = val; saveV2();
      var st = getState();
      if (st.regionId !== val) getApi().setRegion(val);
      else { refreshTopSearchDynamic(); updateIntegration(); }
    });
    function auNum(id, key) {
      $(id).addEventListener('input', function (e) {
        var v = Number(e.target.value); V2.auction[key] = (e.target.value === '' || !isFinite(v) || v <= 0) ? null : Math.round(v);
        saveV2(); refreshTopSearchDynamic(); updateIntegration(); if (activeDetailTab) updateDetailOutputs(activeDetailTab);
      });
    }
    auNum('v2AuAppraisal', 'appraisal'); auNum('v2AuMin', 'minBid');
    $('v2AuApply').addEventListener('click', auctionApply);
    $('v2AuClear').addEventListener('click', auctionClear);
  }

  function hideSug() { var s = $('v2RegionSug'); if (s) { s.hidden = true; s.innerHTML = ''; } var i = $('v2RegionInput'); if (i) i.setAttribute('aria-expanded', 'false'); }
  function renderRegionSug(q) {
    var sug = $('v2RegionSug'); if (!sug) return;
    sugItems = [];
    var html = '';
    var rm = findRegionMatches(q).slice(0, 5);
    rm.forEach(function (m) {
      var idx = sugItems.length; sugItems.push({ regionId: m.reg.id, detail: '' });
      html += '<button type="button" role="option" data-sg="' + idx + '"><span><b>' + esc(m.reg.sidoName + ' ' + m.reg.name) + '</b><small>시·군·구 참고 프로파일 · ' + esc(m.reg.profileLabel || '') + '</small></span><span class="v2-parse-chip">시군구</span></button>';
    });
    if (normQ(q).length >= 1) {
      var dm = findDongMatches(q).slice(0, 8);
      dm.forEach(function (d) {
        var reg = regionById(d.regionId);
        var idx = sugItems.length; sugItems.push({ regionId: d.regionId, detail: d.dong });
        html += '<button type="button" role="option" data-sg="' + idx + '"><span><b class="v2-sug-dong">' + esc(reg.sidoName + ' ' + reg.name + ' ' + d.dong) + '</b><small>읍·면·동 → 상위 ' + esc(reg.name) + ' 참고 프로파일로 자동 매칭</small></span><span class="v2-parse-chip">읍·면·동</span></button>';
      });
    }
    if (!html) html = '<div class="v2-sug-empty">일치하는 지역이 없습니다. 시·군·구 이름이나 읍·면·동 이름(예: 흥해읍)을 입력해 보세요.</div>';
    sug.innerHTML = html; sug.hidden = false;
    var i = $('v2RegionInput'); if (i) i.setAttribute('aria-expanded', 'true');
  }
  function pickSug(idx) {
    var it = sugItems[idx]; if (!it) return;
    var reg = regionById(it.regionId);
    hideSug();
    var inp = $('v2RegionInput');
    if (it.detail) { getApi().setRegionDetail(it.regionId, it.detail); if (inp) inp.value = reg.sidoName + ' ' + reg.name + ' ' + it.detail; }
    else { getApi().setRegion(it.regionId); if (inp) inp.value = reg.sidoName + ' ' + reg.name; }
  }
  function applyRegionQuery(q) {
    q = String(q || '').trim(); if (!q) { getApi().toast('지역 이름을 입력해 주세요'); return; }
    var p = parseRegionQuery(q);
    if (!p) { getApi().toast('일치하는 지역을 찾지 못했습니다. 예: 경상북도 포항시 북구 흥해읍'); return; }
    if (p.candidates) {
      sugItems = p.candidates.map(function (x) { return { regionId: x.regionId, detail: x.dong }; });
      var sug = $('v2RegionSug');
      sug.innerHTML = p.candidates.map(function (x, i) {
        var reg = regionById(x.regionId);
        return '<button type="button" role="option" data-sg="' + i + '"><span><b class="v2-sug-dong">' + esc(reg.sidoName + ' ' + reg.name + ' ' + x.dong) + '</b><small>동일한 읍·면·동 이름이 여러 곳에 있습니다 — 상위 시·군·구를 골라 주세요</small></span><span class="v2-parse-chip">후보</span></button>';
      }).join('');
      sug.hidden = false; $('v2RegionInput').setAttribute('aria-expanded', 'true');
      return;
    }
    var reg = regionById(p.regionId);
    hideSug();
    if (p.detail) { getApi().setRegionDetail(p.regionId, p.detail); $('v2RegionInput').value = reg.sidoName + ' ' + reg.name + ' ' + p.detail; }
    else { getApi().setRegion(p.regionId); $('v2RegionInput').value = reg.sidoName + ' ' + reg.name; }
  }

  function refreshTopSearchDynamic() {
    if (!V2) return;
    var ts = V2.ui.tsMode || 'region';
    document.querySelectorAll('[data-tsmode]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-tsmode') === ts); });
    var rp = $('v2TsRegionPane'), ap = $('v2TsAuctionPane');
    if (rp) rp.classList.toggle('v2-hide', ts !== 'region');
    if (ap) ap.classList.toggle('v2-hide', ts !== 'auction');
    var st = getState(); if (!st) return;
    var reg = regionById(st.regionId);
    var cx = getApi().getContext();
    var now = $('v2NowRow');
    if (now) {
      var h = '<span class="v2-now-label">현재 선택</span><span class="v2-now-val">' + esc(cx.displayName) + '</span>';
      if (cx.detailLabel) h += '<span class="v2-honest-badge">상위 시·군·구(' + esc(reg.name) + ') 참고 프로파일 기반 · 실측 아님 · CSV/슬라이더 보정 가능</span>';
      else h += '<span class="v2-honest-badge ok">구조화 참고 프로파일 기반 · 실측 아님</span>';
      if (V2.auction.applied) h += '<span class="v2-parse-chip">⚖️ ' + esc(V2.auction.caseNo) + ' · ' + esc(PTYPES[V2.auction.ptype].name) + ' 적용 중</span>';
      now.innerHTML = h;
    }
    var inp = $('v2RegionInput');
    if (inp && document.activeElement !== inp) inp.value = cx.displayName;
    // 경매 입력바 동기화
    var sel = $('v2AuRegion'); if (sel && sel.value !== st.regionId) sel.value = st.regionId;
    var tp = $('v2AuType'); if (tp && tp.value !== V2.auction.ptype) tp.value = V2.auction.ptype;
    var cs = $('v2AuCase'); if (cs && document.activeElement !== cs) cs.value = V2.auction.caseNo || '';
    var apv = $('v2AuAppraisal'); if (apv && document.activeElement !== apv) apv.value = V2.auction.appraisal != null ? V2.auction.appraisal : '';
    var amv = $('v2AuMin'); if (amv && document.activeElement !== amv) amv.value = V2.auction.minBid != null ? V2.auction.minBid : '';
    var parseBox = $('v2AuParse');
    if (parseBox) {
      var raw = V2.auction.caseNo || '';
      var p = parseCaseNo(raw);
      if (!raw) parseBox.innerHTML = '<span class="v2-parse-chip">사건번호를 입력하면 연도·사건구분·번호를 자동으로 나눠 표시합니다</span>';
      else if (p) parseBox.innerHTML = '<span class="v2-parse-chip">연도 ' + esc(p.year) + '</span><span class="v2-parse-chip">사건구분 ' + esc(p.kind) + '</span><span class="v2-parse-chip">번호 ' + esc(p.num) + '</span><span class="v2-parse-chip">정규화 ' + esc(p.norm) + '</span>';
      else parseBox.innerHTML = '<span class="v2-parse-chip warn">형식 확인 — 예: 2025타경1234</span>';
    }
    var disc = $('v2AuDiscount');
    if (disc) {
      var a = Number(V2.auction.appraisal) || 0, b = Number(V2.auction.minBid) || 0;
      if (a > 0 && b > 0) {
        var d = (a - b) / a * 100;
        disc.innerHTML = '할인율 <b>' + d.toFixed(1) + '%</b> (감정가 대비 최저가)';
        disc.className = 'v2-parse-chip' + (d >= 30 ? '' : ' warn');
        disc.style.padding = '9px 11px';
      } else { disc.textContent = '감정가·최저가를 입력해 주세요'; disc.className = 'v2-parse-chip warn'; disc.style.padding = '9px 11px'; }
    }
    var rb = $('v2AuRecent');
    if (rb) {
      var rec = V2.auction.recent || [];
      rb.innerHTML = rec.length ? '<span class="v2-quick-label">최근 조회</span>' + rec.map(function (x, i) {
        var r = regionById(x.regionId || st.regionId);
        return '<button type="button" class="v2-recent-chip" data-au-recent="' + i + '">' + esc(x.caseNo) + ' · ' + esc(PTYPES[x.ptype].name) + ' · ' + esc(r.name) + '</button>';
      }).join('') : '';
    }
  }

  function auctionApply() {
    var raw = String(V2.auction.caseNo || '').trim();
    var p = parseCaseNo(raw); if (!p) { getApi().toast('사건번호 형식이 아닙니다. 예: 2025타경1234'); return; }
    var st = getState();
    var targetRid = (V2.auction.regionId && EO.REGIONS.some(function (r) { return r.id === V2.auction.regionId; })) ? V2.auction.regionId : st.regionId;
    V2.auction.year = p.year; V2.auction.kind = p.kind; V2.auction.num = p.num; V2.auction.caseNo = p.norm; V2.auction.regionId = targetRid; V2.auction.applied = true;
    var rec = { caseNo: p.norm, ptype: V2.auction.ptype, regionId: targetRid, at: new Date().toISOString().slice(0, 16).replace('T', ' ') };
    V2.auction.recent = [rec].concat((V2.auction.recent || []).filter(function (x) { return !(x.caseNo === rec.caseNo && x.ptype === rec.ptype && x.regionId === rec.regionId); })).slice(0, 8);
    saveV2();
    if (st.regionId !== targetRid) getApi().setRegion(targetRid);   // 전체 재렌더 + v2 동기화
    refreshTopSearchDynamic(); updateIntegration();
    if (activeDetailTab) updateDetailOutputs(activeDetailTab);
    getApi().toast(p.norm + ' · ' + PTYPES[V2.auction.ptype].name + ' 전용 가중치를 적용했습니다');
    try { var el = $('v2IntegRoot'); if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
  }
  function auctionClear() {
    V2.auction.applied = false; saveV2();
    refreshTopSearchDynamic(); updateIntegration();
    if (activeDetailTab) updateDetailOutputs(activeDetailTab);
    getApi().toast('경매 사건번호 가중치 적용을 해제했습니다');
  }
  function loadRecentAuction(i) {
    var rec = (V2.auction.recent || [])[i]; if (!rec) return;
    V2.auction.caseNo = rec.caseNo; V2.auction.ptype = rec.ptype; V2.auction.regionId = rec.regionId;
    var p = parseCaseNo(rec.caseNo); if (p) { V2.auction.year = p.year; V2.auction.kind = p.kind; V2.auction.num = p.num; }
    V2.auction.applied = true; saveV2();
    var st = getState();
    if (rec.regionId && st.regionId !== rec.regionId) getApi().setRegion(rec.regionId);
    refreshTopSearchDynamic(); updateIntegration();
    if (activeDetailTab) updateDetailOutputs(activeDetailTab);
    getApi().toast(rec.caseNo + ' 최근 조회를 다시 적용했습니다');
  }

  /* ============================================================
     B. 첫 화면 통합 예측 그래프 + 예측 근거 종합 보드 + 특별 찬스 보드
     ============================================================ */
  function buildIntegration() {
    var root = $('v2IntegRoot'); if (!root) return;
    var hzBtns = [12, 24, 36, 60, 120].map(function (h) {
      return '<button type="button" class="v2-hz' + (V2.ui.horizon === h ? ' active' : '') + '" data-hz="' + h + '" aria-pressed="' + (V2.ui.horizon === h) + '">' + HZ[h].label + '</button>';
    }).join('');
    root.innerHTML =
      '<div class="v2-int-card">' +
        '<div class="v2-int-title-row"><div><h3><span class="v2-em-ic">📈</span> 통합 집값 예측 그래프 · <span id="v2IntTitleRegion" style="color:#4338ca">—</span> <span class="badge amber">예시·추정 참고 프로파일 · 실측 아님</span></h3><p class="v2-int-sub" id="v2IntSub"></p></div><div class="v2-badge-row" id="v2IntTopBadges"></div></div>' +
        '<div id="v2IntAuctionBanner"></div>' +
        '<div class="v2-int-top"><div class="v2-dir-box" id="v2DirBox"></div><div class="v2-int-kpis" id="v2IntKpis"></div></div>' +
        '<div class="v2-horizon-row"><div class="v2-horizon" role="group" aria-label="예측 기간 선택">' + hzBtns + '</div><span class="fine" id="v2HzNote"></span></div>' +
        '<div class="v2-chart-wrap" id="v2IntChart"></div>' +
        '<div class="v2-legend"><span><i style="background:rgba(16,185,129,.55)"></i>상승 시나리오 범위 (+0.5σ ~ +1.6σ)</span><span><i style="background:rgba(251,113,133,.55)"></i>하락 시나리오 범위</span><span><i style="background:rgba(99,102,241,.32)"></i>기대 변동 범위 (±0.674σ)</span><span><i style="background:#4f46e5"></i>기대 중심선</span></div>' +
        '<div id="v2IntAuctionSummary"></div>' +
        '<div class="v2-board" id="v2IntBoard"></div>' +
      '</div>';
  }

  function signalRows(M) {
    var s = M.signals, W = M.weights;
    return [
      { k: 'v1', label: '기본 전망 10대 변수', val: sgn(s.v1) + ' / ±100', sub: '10대 변수 가중 종합 지수', tab: 'dashboard', s: s.v1, w: W.v1 },
      { k: 'market', label: '시장강도', val: sgn(s.market) + ' / ±100', sub: strengthLabel(s.market), tab: 'market', s: s.market, w: W.market },
      { k: 'supply', label: '공급률 (수요 대비 입주)', val: M.supplyRatio + '% · ' + supplyBadgeLabel(M.supplyRatio), sub: '2026~2028 3개년 합계', tab: 'market', s: s.supply, w: W.supply },
      { k: 'pop', label: '전출입 (12개월 순이동)', val: sgn(M.net12) + '명', sub: '월평균 ' + sgn(M.net12 / 12, 1) + '명', tab: 'market', s: s.pop, w: W.pop },
      { k: 'listing', label: '매물 증감률 (최근 3개월)', val: pct(M.avgListing3) + ' · ' + listingVerdict(M.avgListing3).label, sub: '매물이 줄면 상승 압력', tab: 'listing', s: s.listing, w: W.listing },
      { k: 'kb', label: 'KB 지수 변동률 (최근 3개월)', val: pct(M.avgKb3) + ' / 월', sub: '매매지수 전월비 평균', tab: 'listing', s: s.kb, w: W.kb },
      { k: 'jeonse', label: '전세가율', val: M.jeonseRatio.toFixed(1) + '%', sub: '전세가율 높을수록 전세 리스크 ↑', tab: 'listing', s: s.jeonse, w: W.jeonse },
      { k: 'macro', label: '거시지표', val: '기준금리 ' + M.macro.rate + '% · CSI ' + M.macro.csi, sub: 'M2 ' + M.macro.m2 + '% · 매수우위 ' + M.macro.buy, tab: 'aiscore', s: s.macro, w: W.macro },
      { k: 'loc', label: '5대 입지 점수 (가중)', val: M.locAvg.toFixed(1) + '점', sub: '학군·직장·교통·환경·학령인구', tab: 'aiscore', s: s.loc, w: W.loc },
      { k: 'chance', label: '특별 찬스 (개발호재)', val: '가점 ' + M.chanceSignal + ' / 100', sub: '예 ' + M.chanceYes + ' · 모름 ' + M.chanceUnk + ' / 4항목', tab: 'dashboard', s: s.chance, w: W.chance }
    ];
  }

  function updateIntegration() {
    var root = $('v2IntegRoot'); if (!root || !$('v2IntSub')) return;
    var M = getModel(); if (!M) return;
    var hz = V2.ui.horizon || 24, hzObj = HZ[hz] || HZ[24];
    var dir = directionInfo(M.bias);
    // 헤더 부제
    if ($('v2IntTitleRegion')) $('v2IntTitleRegion').textContent = M.displayName;
    $('v2IntSub').innerHTML = '선택 권역: <b>' + esc(M.displayName) + '</b> · 상위 프로파일: ' + esc(M.sidoName + ' ' + M.regName) + ' (' + esc(M.profileLabel || '참고 프로파일') + ') · 적용 물건 유형: <b>' + M.ptype.emoji + ' ' + esc(M.ptype.name) + '</b> — ' + esc(M.ptype.desc);
    $('v2IntTopBadges').innerHTML = (V2.auction.applied ? '<span class="badge amber">⚖️ ' + esc(V2.auction.caseNo) + ' 적용 중</span>' : '') + '<span class="badge ind">10대 변수 + 5대 입지·거시지표·특별찬스 실시간 종합</span>';
    // 경매 배너
    $('v2IntAuctionBanner').innerHTML = V2.auction.applied
      ? '<div class="v2-au-active"><strong>⚖️ ' + esc(V2.auction.caseNo) + '</strong><span class="v2-au-tag">' + M.ptype.emoji + ' ' + esc(M.ptype.name) + '</span><span class="v2-au-tag">' + esc(M.displayName) + '</span><span>사건번호 적용 — ' + esc(M.ptype.desc) + '</span><button type="button" class="v2-pill-btn warn" data-au-clear="1">적용 해제</button></div>'
      : '';
    // 방향 박스
    var dirBox = $('v2DirBox');
    dirBox.className = 'v2-dir-box ' + dir.tone;
    dirBox.innerHTML = '<span class="v2-dir-badge">' + dir.arrow + ' ' + dir.label + '</span>' +
      '<div class="v2-dir-score">' + (M.bias > 0 ? '+' : '') + M.bias + ' <small>/ ±100 종합 점수</small></div>' +
      '<div class="v2-dir-sub">' + M.ptype.emoji + ' ' + esc(M.ptype.name) + ' 기준 · ' + esc(strengthLabel(M.bias)) + '</div>';
    // 기간별 확률·범위
    var b = M.bandAt(hz), pr = probsFromBias(M.bias, hz);
    var kpis = $('v2IntKpis');
    kpis.innerHTML =
      '<div class="v2-kpi ' + toneOf(M.d12) + '"><span>12개월 기대 중심</span><strong>' + pct(M.d12) + '</strong><em>24개월 ' + pct(M.d24) + '</em></div>' +
      '<div class="v2-kpi ' + toneOf(b.center) + '"><span>' + hzObj.label + ' 기대 중심</span><strong>' + pct(b.center) + '</strong><em>현재 시세 대비 기대 변동률</em></div>' +
      '<div class="v2-kpi flat"><span>' + hzObj.label + ' 3시나리오 확률</span><strong>상승 ' + pr[0] + '% · 보합 ' + pr[1] + '% · 하락 ' + pr[2] + '%</strong><em>종합 점수 ' + (M.bias > 0 ? '+' : '') + M.bias + ' 반영</em></div>' +
      '<div class="v2-kpi up"><span>상승 시나리오 범위</span><strong>' + pct(b.up[0]) + ' ~ ' + pct(b.up[1]) + '</strong><em>확률 ' + pr[0] + '%</em></div>' +
      '<div class="v2-kpi down"><span>하락 시나리오 범위</span><strong>' + pct(b.down[0]) + ' ~ ' + pct(b.down[1]) + '</strong><em>확률 ' + pr[2] + '%</em></div>' +
      '<div class="v2-kpi ind"><span>전세가율 · 공급률</span><strong>' + M.jeonseRatio.toFixed(1) + '% · ' + M.supplyRatio + '%</strong><em>공급 ' + supplyBadgeLabel(M.supplyRatio) + ' · AI ' + M.aiScore + '점(' + M.grade + ')</em></div>';
    // 기간 버튼 상태
    root.querySelectorAll('[data-hz]').forEach(function (btn) {
      var on = Number(btn.getAttribute('data-hz')) === hz;
      btn.classList.toggle('active', on); btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $('v2HzNote').textContent = '* 세로축은 현재 시세 대비 기대 변동률(%). 밴드는 예시·추정 모델의 범위이며 미래 가격을 보장하지 않습니다.';
    $('v2IntChart').innerHTML = integratedChartSvg(M, hz);

    // 경매 물건 요약(감정가·최저가 → 할인율·안전마진·장기 수익률)
    var auSum = '';
    if (V2.auction.applied) {
      var ai = M.auInfo;
      auSum += '<div class="v2-au-summary"><h4>⚖️ ' + esc(V2.auction.caseNo) + ' · ' + M.ptype.emoji + ' ' + esc(M.ptype.name) + ' 경매 물건 요약</h4>';
      if (ai && ai.discount != null) {
        var sc = ai.safety >= 0 ? 'up' : 'down';
        auSum += '<div class="v2-au-sum-grid">' +
          '<div class="v2-au-sum-item"><span>감정가</span><strong>' + fmtManWon(ai.ap) + '</strong></div>' +
          '<div class="v2-au-sum-item"><span>최저가</span><strong>' + fmtManWon(ai.mb) + '</strong></div>' +
          '<div class="v2-au-sum-item up"><span>할인율 (감정가 대비)</span><strong>' + ai.discount.toFixed(1) + '%</strong></div>' +
          '<div class="v2-au-sum-item ' + sc + '"><span>안전마진 (할인율 − 12M 하락충격 ' + ai.downAbs.toFixed(1) + '%p)</span><strong>' + pct(ai.safety) + '</strong></div>' +
          '</div>';
        if (ai.rets) {
          auSum += '<div class="v2-au-long">' + ai.rets.map(function (r) {
            var lb = r.t === 12 ? '1년' : r.t === 36 ? '3년' : r.t === 60 ? '5년' : '10년';
            return '<div class="v2-au-sum-item ' + (r.ret >= 0 ? 'up' : 'down') + '"><span>' + lb + ' 기대 수익률 (최저가 기준)</span><strong>' + pct(r.ret) + '</strong><em style="font-style:normal;font-size:.66rem;font-weight:700;color:#92400e">중심 변동 ' + pct(r.c) + ' · 감정가를 현재 시세 참고값으로 사용</em></div>';
          }).join('') + '</div>';
        }
      } else {
        auSum += '<p class="v2-type-weight-note">감정가·최저가를 입력하면 <b>할인율(%)·안전마진·1·3·5·10년 기대 수익률</b>이 이 영역에 표시됩니다.</p>';
      }
      var wl = [['기본 전망', M.weights.v1], ['시장강도', M.weights.market], ['공급률', M.weights.supply], ['전출입', M.weights.pop], ['매물', M.weights.listing], ['KB지수', M.weights.kb], ['전세가율', M.weights.jeonse], ['거시', M.weights.macro], ['입지', M.weights.loc], ['특별찬스', M.weights.chance]];
      auSum += '<div class="v2-type-weight-note"><b>' + esc(M.ptype.name) + ' 전용 가중치</b> — ' + esc(M.ptype.desc) + '<br>' + wl.map(function (x) { return x[0] + ' ' + Math.round(x[1] * 100) + '%'; }).join(' · ') + '</div></div>';
    }
    $('v2IntAuctionSummary').innerHTML = auSum;

    // 예측 근거 종합 보드
    var s = M.signals;
    var chips = [
      { label: '시장강도', value: sgn(M.sale) + ' / ±100', sub: strengthLabel(M.sale), tone: strengthTone(M.sale), tab: 'market' },
      { label: '공급률 (3개년)', value: M.supplyRatio + '%', sub: supplyBadgeLabel(M.supplyRatio) + ' · 수요 대비 입주물량', tone: supplyTone(M.supplyRatio), tab: 'market' },
      { label: '전출입 12개월', value: sgn(M.net12) + '명', sub: '월평균 ' + sgn(M.net12 / 12, 1) + '명 순이동', tone: toneOf(M.net12, 1, -1), tab: 'market' },
      { label: '매물 증감률', value: pct(M.avgListing3), sub: listingVerdict(M.avgListing3).label + ' · 최근 3개월', tone: toneOf(-M.avgListing3, 0.8, -0.8), tab: 'listing' },
      { label: 'AI 투자점수', value: M.aiScore + '점 · ' + M.grade, sub: M.ptype.name + ' 기준 종합', tone: M.aiScore >= 65 ? 'up' : (M.aiScore <= 45 ? 'down' : 'flat'), tab: 'aiscore' },
      { label: '거시지표', value: '금리 ' + M.macro.rate + '%', sub: 'CSI ' + M.macro.csi + ' · 매수우위 ' + M.macro.buy, tone: toneOf(s.macro, 8, -8), tab: 'aiscore' }
    ];
    var chipHtml = chips.map(function (c) {
      return '<button type="button" class="v2-chip ' + c.tone + '" data-chip-tab="' + c.tab + '" title="' + esc(c.label) + ' 상세 탭으로 이동"><span class="v2-chip-go">→</span><span>' + esc(c.label) + '</span><strong>' + esc(c.value) + '</strong><em>' + esc(c.sub) + '</em></button>';
    }).join('');
    var rows = signalRows(M);
    rows.forEach(function (r) { r.c = r.w * r.s; });
    var ups = rows.filter(function (r) { return r.c > 0; }).sort(function (a, b) { return b.c - a.c; }).slice(0, 3);
    var dns = rows.filter(function (r) { return r.c < 0; }).sort(function (a, b) { return a.c - b.c; }).slice(0, 3);
    function reasonHtml(r, up) {
      return '<div class="v2-reason-item"><div><b>' + esc(r.label) + '</b><small>' + esc(r.val) + ' · 가중치 ' + Math.round(r.w * 100) + '%</small></div><span class="v2-rc">' + (r.c > 0 ? '+' : '') + r.c.toFixed(1) + '점</span></div>';
    }
    var upHtml = ups.length ? ups.map(function (r) { return reasonHtml(r, true); }).join('') : '<div class="v2-reason-empty">현재 설정에서 뚜렷한 상승 압력 지표가 없습니다. 세부 탭에서 지표를 조정해 보세요.</div>';
    var dnHtml = dns.length ? dns.map(function (r) { return reasonHtml(r, false); }).join('') : '<div class="v2-reason-empty">현재 설정에서 뚜렷한 하락 압력 지표가 없습니다.</div>';
    var ch = V2.chances[M.id] || {};
    var chanceCards = CHANCES.map(function (c) {
      var cur = ch[c.key] || 'unknown';
      var cred = cur === 'yes' ? '+25점' : (cur === 'unknown' ? '+8점' : '0점');
      return '<div class="v2-chance-card"><h6>' + esc(c.title) + '</h6><p>' + esc(c.desc) + '</p>' +
        '<div class="v2-tri" role="group" aria-label="' + esc(c.title) + ' 해당 여부">' +
          '<button type="button" data-chance-key="' + c.key + '" data-chance-val="yes" class="' + (cur === 'yes' ? 'active' : '') + '">예</button>' +
          '<button type="button" data-chance-key="' + c.key + '" data-chance-val="unknown" class="' + (cur === 'unknown' ? 'active' : '') + '">모름</button>' +
          '<button type="button" data-chance-key="' + c.key + '" data-chance-val="no" class="' + (cur === 'no' ? 'active' : '') + '">아니오</button>' +
        '</div><span class="v2-chance-credit">' + cred + '</span></div>';
    }).join('');
    var boardHtml =
      '<h4><span class="v2-em-ic">🧭</span> 왜 이렇게 예측했나? — 예측 근거 종합 보드</h4>' +
      '<div class="v2-chip-grid">' + chipHtml + '</div>' +
      '<div class="v2-reason-grid">' +
        '<div class="v2-reason-col up"><h5>▲ 상승 압력 근거 (가중 기여 상위 3)</h5>' + upHtml + '</div>' +
        '<div class="v2-reason-col down"><h5>▼ 하락 압력 근거 (가중 기여 하위 3)</h5>' + dnHtml + '</div>' +
      '</div>' +
      '<div class="v2-chance-box">' +
        '<div class="v2-chance-head"><h5><span class="v2-em-ic">⭐</span> 특별 찬스 · 국가/지자체 개발호재 근거 보드</h5><span class="v2-chance-score">특별 찬스 가점 ' + M.chanceSignal + ' / 100 · 상방 모멘텀 ' + (M.weights.chance * M.chanceSignal).toFixed(1) + '점 반영</span></div>' +
        '<div class="v2-chance-grid">' + chanceCards + '</div>' +
        '<div class="v2-radar-links">' +
          '<a class="v2-radar-link" href="https://sangjun-park-psj.github.io/land-auction-radar/" target="_blank" rel="noopener noreferrer">🧭 국토선점 경매레이더</a>' +
          '<a class="v2-radar-link" href="https://sangjun-park-psj.github.io/redev-radar/" target="_blank" rel="noopener noreferrer">🏗️ 재개발·재건축 레이더</a>' +
          '<a class="v2-radar-link" href="https://sangjun-park-psj.github.io/bosang-reader/" target="_blank" rel="noopener noreferrer">💰 토지보상 판독기</a>' +
        '</div>' +
        '<p class="v2-board-note">※ 토글(예/모름/아니오)을 바꾸면 특별 찬스 가점이 위 통합 예측 그래프에 즉시 반영됩니다. 예 +25점 · 모름 +8점 · 아니오 0점(4항목 합계 100점 만점)이며, 항목을 고르지 않은 기본 상태는 모름(+8점)으로 계산합니다. 모든 수치는 예시·추정 참고 프로파일이며 실측이 아닙니다. 아래 v1.1 전망 종합 대시보드의 ‘종합 전망 지수’는 10대 변수만 반영한 값이라 이 통합 점수와 범위가 달라 다를 수 있습니다. 실제 투자·계약 판단 전에는 국토교통부 실거래가·한국부동산원 R-ONE·KOSIS·한국은행 ECOS·KB부동산·대법원 법원경매정보 등 공식 포털의 원문을 확인하세요.</p>' +
      '</div>';
    $('v2IntBoard').innerHTML = boardHtml;
    if (window.EstateGate && window.EstateGate.applyAuctionLock) window.EstateGate.applyAuctionLock();
  }

  /* ============================================================
     C. 세부 탭 1: 📊 시장강도·공급 (#v2MarketRoot)
     ============================================================ */
  function buildMarketModule() {
    var root = $('v2MarketRoot'); if (!root) return;
    var M = getModel(); if (!M) return;
    var ml = monthLabels(12);
    var popInputs = ml.map(function (lb, i) {
      return '<label class="v2-num-cell">' + esc(shortMonth(lb)) + '<input class="v2-inp sm" type="number" inputmode="numeric" data-pop-i="' + i + '" value="' + Math.round(M.net[i]) + '" aria-label="' + esc(lb) + ' 순이동 명"></label>';
    }).join('');
    var dIn = '', sIn = '';
    ['2026', '2027', '2028'].forEach(function (yr, y) {
      dIn += '<label class="v2-num-cell">' + yr + ' 수요<input class="v2-inp sm" type="number" min="0" inputmode="numeric" data-sup-d="' + y + '" value="' + Math.round(M.demand[y]) + '" aria-label="' + yr + ' 적정 수요 호"></label>';
      sIn += '<label class="v2-num-cell">' + yr + ' 입주<input class="v2-inp sm" type="number" min="0" inputmode="numeric" data-sup-s="' + y + '" value="' + Math.round(M.supply[y]) + '" aria-label="' + yr + ' 입주 예정 물량 호"></label>';
    });
    root.innerHTML =
      '<div class="v2-mod">' +
        '<div class="v2-card"><div class="v2-card-head"><h3><span class="v2-em-ic">🌡️</span> 시장강도 계기판 (매매 · 전세)</h3><div class="v2-badge-row">' + badge('예시·추정 참고 프로파일 · 실측 아님', 'amber') + '</div></div>' +
          '<p class="v2-note"><b>시장강도</b>는 −100~+100 점수로, 현재 권역의 10대 변수 기본 압력과 v2.0 지표를 종합해 <b>매매·전세 시장이 얼마나 뜨거운지</b> 보여 줍니다. 기본 전망 탭에서 변수를 조정하면 이 점수도 함께 바뀝니다.</p>' +
          '<div id="v2GaugeOut" class="v2-gauge-grid"></div>' +
        '</div>' +
        '<div class="v2-card"><div class="v2-card-head"><h3><span class="v2-em-ic">🏗️</span> 수요 대비 입주물량 (공급률)</h3><div class="v2-badge-row" id="v2SupplyBadges"></div></div>' +
          '<p class="v2-note">2026~2028년 3개년 <b>적정 수요(가구)</b>와 <b>입주 예정 물량(세대)</b>을 비교합니다. 공급률 115% 초과는 <b>과잉</b>, 85% 미만은 <b>부족</b>, 그 사이는 <b>적정</b>으로 판독합니다.</p>' +
          '<div id="v2SupplyOut"></div>' +
          '<div class="v2-edit-box"><h5>수치 직접 수정 — 적정 수요(호) / 입주 예정 물량(호) <span class="fine">수정값은 이 기기에만 저장(localStorage)</span></h5>' +
            '<div class="v2-num-grid" style="grid-template-columns:repeat(3,minmax(0,1fr))">' + dIn + '</div>' +
            '<div class="v2-num-grid" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-top:5px">' + sIn + '</div>' +
            '<div class="v2-edit-actions"><button type="button" class="v2-pill-btn" data-v2-action="reset-supply">권역 예시값으로 되돌리기</button></div>' +
          '</div>' +
        '</div>' +
        '<div class="v2-card"><div class="v2-card-head"><h3><span class="v2-em-ic">👥</span> 인구·세대 전출입 (12개월 순이동)</h3><div class="v2-badge-row">' + badge('예시·추정 참고 프로파일', 'amber') + '</div></div>' +
          '<p class="v2-note">최근 12개월 <b>전입·전출·순이동</b>과 <b>지역 내/외</b> 이동 비중을 보여 줍니다. 아래 월별 <b>순이동(명)</b>을 직접 수정하면 차트와 첫 화면 통합 예측에 즉시 반영됩니다.</p>' +
          '<div id="v2PopOut"></div>' +
          '<div class="v2-edit-box"><h5>월별 순이동(명) 직접 수정 <span class="fine">+면 순유입 · −면 순유출 · 이 기기에만 저장</span></h5>' +
            '<div class="v2-num-grid">' + popInputs + '</div>' +
            '<div class="v2-edit-actions"><button type="button" class="v2-pill-btn" data-v2-action="reset-pop">권역 예시값으로 되돌리기</button></div>' +
          '</div>' +
        '</div>' +
        '<div class="v2-card"><p class="v2-fine">※ 정직한 한계 고지 — 시장강도·공급률·전출입 내장 수치는 정적 웹앱의 <b>예시·추정 참고 프로파일</b>이며 실측 통계가 아닙니다. 실제 수치는 청약홈(입주 예정 물량)·KOSIS(인구·세대 이동)·한국부동산원 R-ONE(시장 동향)에서 확인하고, 데이터·도구 탭의 CSV/JSON 연결로 덮어쓸 수 있습니다.</p></div>' +
      '</div>';
    updateMarketOutputs();
  }

  function updateMarketOutputs() {
    var M = getModel(); if (!M) return;
    var gOut = $('v2GaugeOut');
    if (gOut) {
      function box(title, val, desc) {
        var tone = strengthTone(val);
        return '<div class="v2-gauge-box"><h4>' + title + badge(strengthLabel(val), tone === 'up' ? 'em' : tone === 'down' ? 'coral' : 'amber') + '</h4><div class="v2-gauge-svg">' + gaugeSvg(val, title) + '</div><p class="v2-gauge-desc">' + desc + '</p></div>';
      }
      var saleDesc = '매매 시장강도 <b>' + sgn(M.sale) + '</b> — ' + strengthLabel(M.sale) + '. ' + (M.sale >= 25 ? '수요가 공급을 웃도는 구간으로 매수 문의와 호가 상승이 이어질 수 있습니다.' : M.sale <= -25 ? '매물 부담이 수요를 눌러 가격 조정 압력이 큰 구간입니다.' : '상승·하락 어느 쪽으로도 치우치지 않은 보합 구간입니다.');
      var jeoDesc = '전세 시장강도 <b>' + sgn(M.jeonse) + '</b> — ' + strengthLabel(M.jeonse) + '. ' + (M.jeonse >= 25 ? '전세 수요가 강해 전세가 상승·전세가율 상승 압력이 있습니다.' : M.jeonse <= -25 ? '전세 매물 부담으로 전세가 약세·역전세 위험을 함께 봐야 합니다.' : '전세 수요와 공급이 비슷한 보합 구간입니다.');
      gOut.innerHTML = box('매매 시장강도', M.sale, saleDesc) + box('전세 시장강도', M.jeonse, jeoDesc);
    }
    var sOut = $('v2SupplyOut'), sBad = $('v2SupplyBadges');
    if (sOut) {
      var lbl = supplyBadgeLabel(M.supplyRatio), tone = supplyTone(M.supplyRatio);
      if (sBad) sBad.innerHTML = '<span class="badge ' + (tone === 'down' ? 'coral' : tone === 'up' ? 'em' : 'amber') + '">3개년 공급률 ' + M.supplyRatio + '% · ' + lbl + '</span>' + (V2.supplyEdits[M.id] ? badge('직접 수정 반영', 'ind') : '');
      sOut.innerHTML = '<div class="v2-kpi-grid c3">' +
        '<div class="v2-kpi ' + tone + '"><span>3개년 공급률 (입주 ÷ 수요)</span><strong>' + M.supplyRatio + '%</strong><em>' + lbl + ' (과잉 115%↑ · 부족 85%↓)</em></div>' +
        '<div class="v2-kpi ind"><span>3개년 적정 수요 합계</span><strong>' + fmtNum(sum(M.demand)) + '호</strong><em>연평균 ' + fmtNum(sum(M.demand) / 3) + '호</em></div>' +
        '<div class="v2-kpi vio"><span>3개년 입주 예정 물량 합계</span><strong>' + fmtNum(sum(M.supply)) + '호</strong><em>연평균 ' + fmtNum(sum(M.supply) / 3) + '호</em></div>' +
      '</div>' +
      '<div class="v2-bar-wrap">' + supplyChartSvg(M.demand, M.supply) + '</div>' +
      '<div class="v2-inline-legend"><span><i style="background:#4f46e5"></i>적정 수요(가구)</span><span><i style="background:#059669"></i>입주 예정 물량(세대)</span></div>' +
      '<p class="v2-gauge-desc">' + (M.supplyRatio > 115 ? '<b>공급 과잉 구간</b> — 입주 물량이 수요를 앞질러 매매·전세 가격에 하향 압력으로 작용할 수 있습니다.' : M.supplyRatio < 85 ? '<b>공급 부족 구간</b> — 입주 물량이 수요를 밑돌아 가격·전세에 상승 압력으로 작용할 수 있습니다.' : '<b>공급 적정 구간</b> — 수요와 공급이 대체로 균형을 이루고 있습니다.') + '</p>';
    }
    var pOut = $('v2PopOut');
    if (pOut) {
      var labels = monthLabels(12);
      var inT = sum(M.inflow), outT = sum(M.outflow), netT = M.net12, os = M.outsideShare;
      var inOut = Math.round(inT * os), inIn = inT - inOut, outOut = Math.round(outT * os), outIn = outT - outOut;
      var netOut = inOut - outOut, netIn = inIn - outIn;
      pOut.innerHTML = '<div class="v2-kpi-grid">' +
        '<div class="v2-kpi ' + toneOf(netT, 1, -1) + '"><span>12개월 누적 순이동</span><strong>' + sgn(netT) + '명</strong><em>월평균 ' + sgn(netT / 12, 1) + '명' + (V2.popEdits[M.id] ? ' · 직접 수정 반영' : (M.csv.pop ? ' · CSV 실측 반영' : '')) + '</em></div>' +
        '<div class="v2-kpi ind"><span>총 전입 (12개월)</span><strong>' + fmtNum(inT) + '명</strong><em>지역 외 ' + fmtNum(inOut) + ' · 지역 내 ' + fmtNum(inIn) + '</em></div>' +
        '<div class="v2-kpi vio"><span>총 전출 (12개월)</span><strong>' + fmtNum(outT) + '명</strong><em>지역 외 ' + fmtNum(outOut) + ' · 지역 내 ' + fmtNum(outIn) + '</em></div>' +
        '<div class="v2-kpi flat"><span>지역 외 순이동</span><strong>' + sgn(netOut) + '명</strong><em>지역 내 순이동 ' + sgn(netIn) + '명 · 지역 외 전입 비중 ' + Math.round(os * 100) + '%</em></div>' +
      '</div>' +
      '<div class="v2-bar-wrap">' + popChartSvg(labels, M.net) + '</div>' +
      '<p class="v2-gauge-desc">' + (netT >= 0 ? '<b>순유입(' + sgn(netT) + '명)</b> — 실수요 기반이 넓어지며 장기 가격에 우호적입니다.' : '<b>순유출(' + sgn(netT) + '명)</b> — 수요 기반이 줄어 장기 가격에 부담이 될 수 있습니다.') + ' (지역 내/외 전입·전출은 상위 시·군·구 참고 프로파일 기반 예시 분해입니다.)</p>';
    }
  }

  /* ============================================================
     D. 세부 탭 2: 📈 매물·지수·갭 (#v2ListingRoot)
     ============================================================ */
  function buildListingModule() {
    var root = $('v2ListingRoot'); if (!root) return;
    var M = getModel(); if (!M) return;
    var chk = V2.checklist[M.id] || {};
    var checkHtml = CHECK_ITEMS.map(function (it, i) {
      return '<label class="v2-check"><input type="checkbox" data-check-i="' + i + '" ' + (chk['i' + i] ? 'checked' : '') + '><span>' + esc(it.label) + '</span><span class="badge ' + (it.g === 'school' ? 'ind' : 'em') + '">' + (it.g === 'school' ? '학군' : '역세권') + '</span></label>';
    }).join('');
    root.innerHTML =
      '<div class="v2-mod">' +
        '<div class="v2-card"><div class="v2-card-head"><h3><span class="v2-em-ic">🏷️</span> 매물 증감률 추이 (매매 · 전세, 최근 6개월)</h3><div class="v2-badge-row" id="v2ListingBadges"></div></div>' +
          '<p class="v2-note">매물 증감률(%)은 전월 대비 매물 건수의 변화율입니다. 매물이 줄면(음수) <b>매물 잠김(매수 우위)</b>, 늘면(양수) <b>매물 출회(매수자 우위)</b>로 판독합니다.</p>' +
          '<div id="v2ListingOut"></div>' +
        '</div>' +
        '<div class="v2-card"><div class="v2-card-head"><h3><span class="v2-em-ic">📊</span> KB 매매 / 전세 지수 변동 비교</h3><div class="v2-badge-row" id="v2KbBadges"></div></div>' +
          '<p class="v2-note">KB부동산 주택가격동향의 매매·전세 지수 <b>전월비 변동률(%)</b> 비교 프로파일입니다. 매매와 전세의 상승 속도를 나란히 보고 <b>전세가율</b>과 연결해 해석합니다.</p>' +
          '<div id="v2KbOut"></div>' +
        '</div>' +
        '<div class="v2-card"><div class="v2-card-head"><h3><span class="v2-em-ic">⚖️</span> 갭투자 · 계약일 거래량 체크</h3><div class="v2-badge-row" id="v2GapBadges"></div></div>' +
          '<p class="v2-note">갭(매매가 − 전세가) 금액과 비율을 계산하고, 계약일 기준 최근 12개월 월별 거래량 추이를 함께 봅니다.</p>' +
          '<div class="v2-form-grid l2">' +
            '<label class="v2-field"><span>매매가 (만원)</span><input id="v2GapMarket" class="v2-inp" type="number" min="0" step="100" inputmode="numeric" value="' + Math.round(M.gapMarket) + '"></label>' +
            '<label class="v2-field"><span>전세가 (만원)</span><input id="v2GapJeonse" class="v2-inp" type="number" min="0" step="100" inputmode="numeric" value="' + Math.round(M.gapJeonse) + '"></label>' +
          '</div>' +
          '<div class="v2-edit-actions"><button type="button" class="v2-pill-btn" data-v2-action="reset-gap">권역 예시 시세로 되돌리기</button><span class="fine">매매가·전세가를 바꾸면 갭·전세가율과 첫 화면 예측에 즉시 반영됩니다.</span></div>' +
          '<div id="v2GapOut"></div>' +
          '<div id="v2VolOut"></div>' +
        '</div>' +
        '<div class="v2-card"><div class="v2-card-head"><h3><span class="v2-em-ic">🎒</span> 학군 · 역세권 체크리스트</h3><div class="v2-badge-row">' + badge('체크 내용은 이 기기에만 저장(localStorage)', 'ind') + '</div></div>' +
          '<p class="v2-note">실제 임장에서 확인한 학군·역세권 요소를 체크해 두면 현재 권역의 체크 점수가 저장됩니다.</p>' +
          '<div class="v2-check-grid">' + checkHtml + '</div>' +
          '<div id="v2CheckOut"></div>' +
        '</div>' +
        '<div class="v2-card"><p class="v2-fine">※ 정직한 한계 고지 — 매물 증감률·KB 지수 변동률·거래량 내장 수치는 <b>예시·추정 참고 프로파일</b>이며 실측이 아닙니다. 실제 수치는 국토교통부 실거래가 공개시스템(계약일 거래)·한국부동산원 R-ONE·KB부동산에서 확인하고, 데이터·도구 탭의 <b>v2.0 실측 데이터 연결(CSV/JSON)</b>로 덮어쓸 수 있습니다.</p></div>' +
      '</div>';
    updateListingOutputs();
  }

  function updateListingOutputs() {
    var M = getModel(); if (!M) return;
    var labels6 = monthLabels(6), labels12 = monthLabels(12);
    var v = listingVerdict(M.avgListing3);
    var lOut = $('v2ListingOut'), lBad = $('v2ListingBadges');
    if (lBad) lBad.innerHTML = '<span class="badge ' + (v.tone === 'up' ? 'em' : v.tone === 'down' ? 'coral' : 'amber') + '">' + v.label + '</span>' + (M.csv.listingSale ? badge('실측 CSV 반영 · 매매', 'em') : '') + (M.csv.listingJeonse ? badge('실측 CSV 반영 · 전세', 'em') : '');
    if (lOut) {
      lOut.innerHTML = '<div class="v2-kpi-grid c3">' +
        '<div class="v2-kpi ' + v.tone + '"><span>최근 3개월 평균 증감률 (매매)</span><strong>' + pct(M.avgListing3) + '</strong><em>' + v.label + ' — ' + v.desc + '</em></div>' +
        '<div class="v2-kpi ind"><span>매매 매물 증감률 (최근월)</span><strong>' + pct(M.listSale[5]) + '</strong><em>6개월 누적 ' + pct(sum(M.listSale)) + '</em></div>' +
        '<div class="v2-kpi vio"><span>전세 매물 증감률 (최근월)</span><strong>' + pct(M.listJeonse[5]) + '</strong><em>6개월 누적 ' + pct(sum(M.listJeonse)) + '</em></div>' +
      '</div>' +
      '<div class="v2-line-wrap">' + twoLineChart(labels6, M.listSale, M.listJeonse, { unit: '%', colorA: '#059669', colorB: '#0ea5e9', aria: '매물 증감률 6개월 추이' }) + '</div>' +
      '<div class="v2-inline-legend"><span><i style="background:#059669"></i>매매 매물 증감률(%)</span><span><i style="background:#0ea5e9"></i>전세 매물 증감률(%)</span></div>';
    }
    var kB = $('v2KbOut'), kBad = $('v2KbBadges');
    var avgSale = M.avgKb3, avgJeo = mean(M.kbJeonse.slice(-3)), ratio = M.jeonseRatio;
    var ratioCls = ratio >= 80 ? 'coral' : ratio >= 70 ? 'amber' : 'em';
    if (kBad) kBad.innerHTML = '<span class="badge ' + ratioCls + '">전세가율 ' + ratio.toFixed(1) + '%</span>' + (M.csv.kbSale ? badge('실측 CSV 반영 · 매매지수', 'em') : '') + (M.csv.kbJeonse ? badge('실측 CSV 반영 · 전세지수', 'em') : '');
    if (kB) {
      var interp;
      if (avgSale > avgJeo) interp = '매매지수 상승 폭(' + pct(avgSale) + '/월)이 전세지수(' + pct(avgJeo) + '/월)보다 커 <b>전세가율이 낮아지는</b> 국면 — 매매 주도의 상승세입니다.';
      else if (avgJeo > avgSale) interp = '전세지수 상승 폭(' + pct(avgJeo) + '/월)이 매매지수(' + pct(avgSale) + '/월)보다 커 <b>전세가율이 높아지는</b> 국면 — 전세 수요가 강하거나 매매 회복이 더딥니다.';
      else interp = '매매·전세 지수 변동이 비슷한 <b>균형</b> 구간입니다.';
      kB.innerHTML = '<div class="v2-kpi-grid c3">' +
        '<div class="v2-kpi ' + toneOf(avgSale) + '"><span>KB 매매지수 변동률 (최근 3개월 평균)</span><strong>' + pct(avgSale) + ' /월</strong><em>6개월 누적 ' + pct(sum(M.kbSale)) + '</em></div>' +
        '<div class="v2-kpi ' + toneOf(avgJeo) + '"><span>KB 전세지수 변동률 (최근 3개월 평균)</span><strong>' + pct(avgJeo) + ' /월</strong><em>6개월 누적 ' + pct(sum(M.kbJeonse)) + '</em></div>' +
        '<div class="v2-kpi ' + (ratio >= 80 ? 'down' : 'flat') + '"><span>전세가율 (전세 ÷ 매매)</span><strong>' + ratio.toFixed(1) + '%</strong><em>' + (ratio >= 80 ? '위험 구간 (80% 이상)' : ratio >= 70 ? '주의 구간 (70~80%)' : '양호 구간 (70% 미만)') + '</em></div>' +
      '</div>' +
      '<div class="v2-line-wrap">' + twoLineChart(labels6, M.kbSale, M.kbJeonse, { unit: '%', colorA: '#4f46e5', colorB: '#8b5cf6', aria: 'KB 매매 전세 지수 변동률 비교' }) + '</div>' +
      '<div class="v2-inline-legend"><span><i style="background:#4f46e5"></i>KB 매매지수 변동률(%)</span><span><i style="background:#8b5cf6"></i>KB 전세지수 변동률(%)</span></div>' +
      '<p class="v2-gauge-desc">' + interp + '</p>';
    }
    var gOut = $('v2GapOut'), gBad = $('v2GapBadges');
    if (gOut) {
      var gapAmt = M.gapMarket - M.gapJeonse, gapRatio = M.gapMarket > 0 ? gapAmt / M.gapMarket * 100 : 0, jr = ratio;
      var jrCls = jr >= 80 ? 'coral' : jr >= 70 ? 'amber' : 'em';
      var jrLbl = jr >= 80 ? '위험 — 전세가율 80% 이상(깡통전세·역전세 주의)' : jr >= 70 ? '주의 — 전세가율 70~80%' : '양호 — 전세가율 70% 미만';
      if (gBad) gBad.innerHTML = '<span class="badge ' + jrCls + '">' + jrLbl + '</span>';
      gOut.innerHTML = '<div class="v2-kpi-grid">' +
        '<div class="v2-kpi ind"><span>매매가</span><strong>' + fmtManWon(M.gapMarket) + '</strong><em>입력값 기준</em></div>' +
        '<div class="v2-kpi vio"><span>전세가</span><strong>' + fmtManWon(M.gapJeonse) + '</strong><em>입력값 기준</em></div>' +
        '<div class="v2-kpi ' + (gapAmt >= 0 ? 'flat' : 'down') + '"><span>갭 금액 (매매 − 전세)</span><strong>' + fmtManWon(gapAmt) + '</strong><em>내 자본으로 메워야 할 금액</em></div>' +
        '<div class="v2-kpi ' + (jr >= 80 ? 'down' : jr >= 70 ? 'flat' : 'up') + '"><span>갭 비율 · 전세가율</span><strong>' + gapRatio.toFixed(1) + '% · ' + jr.toFixed(1) + '%</strong><em>' + jrLbl + '</em></div>' +
      '</div>' +
      '<p class="v2-gauge-desc">' + (jr >= 80 ? '<b>전세가율 80% 이상</b> — 집값이 조금만 내려도 보증금이 매매가에 근접하는 깡통전세·역전세 위험이 커집니다. 전세보증보험 가입 가능 여부와 공시가격을 함께 확인하세요.' : jr >= 70 ? '<b>전세가율 70~80%</b> — 주의 구간입니다. 깡통전세·보증금 반환 리스크와 시세 하락 여부를 함께 점검하세요.' : '<b>전세가율 70% 미만</b> — 갭투자 시 자본 부담과 전세 리스크가 상대적으로 양호한 구간입니다.') + '</p>';
    }
    var vOut = $('v2VolOut');
    if (vOut) {
      var avg3 = mean(M.volume.slice(-3)), vr = M.volBase > 0 ? avg3 / M.volBase : 1;
      var vLbl = vr >= 1.12 ? '거래 활발' : vr <= 0.88 ? '거래 한산' : '거래 보통';
      var vTone = vr >= 1.12 ? 'up' : vr <= 0.88 ? 'down' : 'flat';
      var maxVol = Math.max.apply(null, M.volume);
      vOut.innerHTML = '<div class="v2-kpi-grid c3">' +
        '<div class="v2-kpi ' + vTone + '"><span>최근 3개월 평균 거래량</span><strong>' + fmtNum(Math.round(avg3)) + '건</strong><em>' + vLbl + ' · 참고 평균 ' + fmtNum(M.volBase) + '건</em></div>' +
        '<div class="v2-kpi ind"><span>최근월 거래량 (계약일 기준)</span><strong>' + fmtNum(M.volume[11]) + '건</strong><em>12개월 누적 ' + fmtNum(sum(M.volume)) + '건</em></div>' +
        '<div class="v2-kpi vio"><span>최근 12개월 최고 거래량</span><strong>' + fmtNum(maxVol) + '건</strong><em>' + labels12[M.volume.indexOf(maxVol)] + '</em></div>' +
      '</div>' +
      '<div class="v2-bar-wrap">' + volumeChartSvg(labels12, M.volume) + '</div>' +
      (M.csv.volume ? '<p class="v2-fine">※ 실측 CSV 거래량이 반영되었습니다.</p>' : '');
    }
    var cOut = $('v2CheckOut');
    if (cOut) {
      var chk = V2.checklist[M.id] || {}, n = 0, sN = 0, gN = 0;
      CHECK_ITEMS.forEach(function (it, i) { if (chk['i' + i]) { n++; if (it.g === 'school') sN++; else gN++; } });
      var pctv = n / CHECK_ITEMS.length * 100;
      var cLbl = n >= 8 ? '학군·역세권 모두 양호' : n >= 5 ? '보통 — 일부 항목 보완 필요' : '추가 확인 필요';
      cOut.innerHTML = '<div class="v2-kpi-grid c3">' +
        '<div class="v2-kpi ' + (n >= 8 ? 'up' : n >= 5 ? 'flat' : 'down') + '"><span>체크 점수</span><strong>' + n + ' / ' + CHECK_ITEMS.length + ' 항목</strong><em>' + cLbl + '</em></div>' +
        '<div class="v2-kpi ind"><span>학군 체크</span><strong>' + sN + ' / 5</strong><em>초등학교·학원가·학군·학령인구·특구</em></div>' +
        '<div class="v2-kpi vio"><span>역세권 체크</span><strong>' + gN + ' / 5</strong><em>역·버스·IC·교통호재·통근</em></div>' +
      '</div>' +
      '<div class="v2-bd-row" style="grid-template-columns:minmax(0,1fr) 50px"><div class="v2-bd-bar"><i style="width:' + pctv + '%"></i></div><span class="v2-bd-row-strong">' + Math.round(pctv) + '%</span></div>';
    }
  }

  /* ============================================================
     E. 세부 탭 3: 🗺️ 5분위·단지비교 (#v2HeatRoot)
     ============================================================ */
  var HEAT_PAL = {
    sale: ['#dbeafe', '#93c5fd', '#60a5fa', '#3b82f6', '#1d4ed8'],
    jeonse: ['#ccfbf1', '#5eead4', '#2dd4bf', '#14b8a6', '#0f766e'],
    ratio: ['#fef9c3', '#fde047', '#fbbf24', '#f97316', '#dc2626']
  };
  var HEAT_LABEL = { sale: '매매가', jeonse: '전세가', ratio: '전세가율' };

  function buildHeatModule() {
    var root = $('v2HeatRoot'); if (!root) return;
    var pk = V2.peak || {};
    var modes = [['sale', '매매가'], ['jeonse', '전세가'], ['ratio', '전세가율']].map(function (m) {
      return '<button type="button" class="v2-ts-mode' + (V2.ui.heatMode === m[0] ? ' active' : '') + '" data-heat-mode="' + m[0] + '">' + m[1] + '</button>';
    }).join('');
    root.innerHTML =
      '<div class="v2-mod">' +
        '<div class="v2-card"><div class="v2-card-head"><h3><span class="v2-em-ic">🗺️</span> 전국 17개 시·도 5분위 가격 히트맵</h3><div class="v2-heat-mode" role="group" aria-label="가격 지표 선택">' + modes + '</div></div>' +
          '<p class="v2-note">17개 시·도의 평균 <b>매매가 · 전세가 · 전세가율</b>을 5개 분위(1분위 낮음 ~ 5분위 높음)로 색칠한 히트맵입니다. <b>타일을 누르면</b> 해당 시·도의 상세 요약과 상위·하위 시·군·구가 표시됩니다.</p>' +
          '<div id="v2HeatOut"></div>' +
        '</div>' +
        '<div class="v2-card"><div class="v2-card-head"><h3><span class="v2-em-ic">📌</span> 실거래 신고가 / 급락 체크 카드</h3><div class="v2-badge-row" id="v2PeakBadges"></div></div>' +
          '<p class="v2-note">최고가(전고점 또는 직전 최고 실거래가)와 최근 실거래가를 입력하면 <b>변동률</b>을 즉시 계산해 <b>신고가 경신 / 조정 / 급락</b> 배지를 판정합니다.</p>' +
          '<div class="v2-form-grid l2">' +
            '<label class="v2-field"><span>최고가 (만원)</span><input id="v2PeakHigh" class="v2-inp" type="number" min="0" step="100" inputmode="numeric" value="' + (pk.high != null ? pk.high : '') + '" placeholder="예: 32000"></label>' +
            '<label class="v2-field"><span>최근 실거래가 (만원)</span><input id="v2PeakNow" class="v2-inp" type="number" min="0" step="100" inputmode="numeric" value="' + (pk.now != null ? pk.now : '') + '" placeholder="예: 28000"></label>' +
          '</div>' +
          '<div class="v2-edit-actions"><button type="button" class="v2-pill-btn" data-peak-example="32000|28000">예시 1: 3.2억 → 2.8억 (−12.5%)</button><button type="button" class="v2-pill-btn" data-peak-example="32000|33500">예시 2: 3.2억 → 3.35억 (신고가)</button></div>' +
          '<div id="v2PeakOut"></div>' +
        '</div>' +
        '<div class="v2-card"><div class="v2-card-head"><h3><span class="v2-em-ic">🏘️</span> 단지 나란히 비교표</h3><div class="v2-badge-row">' + badge('직접 추가·수정·삭제 가능 · localStorage 저장 · A4 인쇄 대응', 'ind') + '</div></div>' +
          '<p class="v2-note">관심 단지의 <b>세대수·연식·평당가·전세가율·학군·메모</b>를 나란히 비교합니다. 기본 예시 3개가 들어 있으며, 자유롭게 추가·수정·삭제할 수 있습니다.</p>' +
          '<div class="v2-form-grid">' +
            '<label class="v2-field w2"><span>단지명</span><input id="v2CxName" class="v2-inp" type="text" maxlength="40" placeholder="예: 예시단지 D · 초역세권"></label>' +
            '<label class="v2-field"><span>세대수</span><input id="v2CxHouseholds" class="v2-inp" type="number" min="0" step="10" inputmode="numeric" placeholder="1200"></label>' +
            '<label class="v2-field"><span>연식 (년)</span><input id="v2CxAge" class="v2-inp" type="number" min="0" step="1" inputmode="numeric" placeholder="12"></label>' +
            '<label class="v2-field"><span>평당가 (만원)</span><input id="v2CxPpp" class="v2-inp" type="number" min="0" step="10" inputmode="numeric" placeholder="1850"></label>' +
            '<label class="v2-field"><span>전세가율 (%)</span><input id="v2CxJr" class="v2-inp" type="number" min="0" max="100" step="1" inputmode="numeric" placeholder="68"></label>' +
            '<label class="v2-field"><span>학군</span><select id="v2CxSchool" class="v2-sel"><option value="상">상</option><option value="중상">중상</option><option value="중">중</option><option value="중하">중하</option><option value="하">하</option></select></label>' +
            '<label class="v2-field w2"><span>메모</span><input id="v2CxMemo" class="v2-inp" type="text" maxlength="80" placeholder="특징·임장 메모"></label>' +
          '</div>' +
          '<input type="hidden" id="v2CxEditId" value="">' +
          '<div class="v2-edit-actions"><button type="button" class="btn primary small" data-complex-save="1">＋ 단지 저장 / 수정</button><button type="button" class="v2-pill-btn" data-complex-cancel="1">입력 비우기</button><span class="fine">표에서 [수정]을 누르면 이 폼에 불러옵니다.</span></div>' +
          '<div id="v2CxOut"></div>' +
        '</div>' +
        '<div class="v2-card"><p class="v2-fine">※ 정직한 한계 고지 — 5분위 가격 히트맵의 시·도 평균 가격은 권역 참고 프로파일에서 계산한 <b>예시·추정값</b>이며 실측 시세가 아닙니다. 실제 시세는 국토교통부 실거래가 공개시스템·한국부동산원 R-ONE·KB부동산에서 확인하세요. 단지 비교표는 사용자가 직접 입력한 비교표로 세금·권리·재건축 여부 등은 공식 자료로 확인해야 합니다.</p></div>' +
      '</div>';
    updateHeatOutputs();
  }

  function sidoStats() {
    return EO.SIDO.map(function (s) {
      var regs = EO.REGIONS.filter(function (r) { return r.sido === s.id; });
      var salSum = 0, jeoSum = 0;
      regs.forEach(function (r) {
        var pf = PROF[r.profile] || PROF.regional_general;
        var jr = clamp(Math.round(pf.jr + r.vals.apt[4] * 0.08), 35, 88);
        salSum += r.market; jeoSum += r.market * jr / 100;
      });
      var sale = regs.length ? salSum / regs.length : 0;
      var jeonse = regs.length ? jeoSum / regs.length : 0;
      return { s: s, regs: regs, sale: sale, jeonse: jeonse, ratio: sale > 0 ? jeonse / sale * 100 : 0 };
    });
  }

  function updateHeatOutputs() {
    var hOut = $('v2HeatOut'); if (!hOut) return;
    var mode = V2.ui.heatMode || 'sale';
    var stats = sidoStats();
    function valOf(st) { return mode === 'sale' ? st.sale : mode === 'jeonse' ? st.jeonse : st.ratio; }
    var sorted = stats.slice().sort(function (a, b) { return valOf(a) - valOf(b); });
    sorted.forEach(function (st, i) { st.rank = i; st.q = Math.min(5, Math.floor(i * 5 / stats.length) + 1); });
    var pal = HEAT_PAL[mode];
    var selId = V2.ui.heatSido || 'seoul';
    if (!stats.some(function (st) { return st.s.id === selId; })) selId = stats[0].s.id;
    V2.ui.heatSido = selId;
    var tiles = stats.map(function (st) {
      var qi = st.q - 1, light = mode === 'ratio' ? qi >= 2 : qi >= 3;
      var txt = mode === 'ratio' ? st.ratio.toFixed(1) + '%' : fmtMan(valOf(st));
      var sub = mode === 'sale' ? '평균 매매가' : mode === 'jeonse' ? '평균 전세가' : '평균 전세가율';
      return '<button type="button" class="v2-tile' + (st.s.id === selId ? ' sel' : '') + '" data-heat-sido="' + st.s.id + '" style="background:' + pal[qi] + ';color:' + (light ? '#fff' : '#0f172a') + '" aria-pressed="' + (st.s.id === selId) + '"><span class="t-q">' + st.q + '분위</span><span class="t-name">' + esc(st.s.short) + '</span><span class="t-val">' + esc(txt) + '</span><span class="t-sub">' + sub + '</span></button>';
    }).join('');
    var legend = '<div class="v2-heat-legend"><span>1분위 낮음</span><span class="lg-bar">' + pal.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join('') + '</span><span>5분위 높음</span><span style="margin-left:6px">· 현재 보기: <b>' + HEAT_LABEL[mode] + '</b> · 시·도 타일을 눌러 상세 보기</span></div>';
    var sel = stats.filter(function (st) { return st.s.id === selId; })[0] || stats[0];
    var bySale = sel.regs.slice().sort(function (a, b) { return b.market - a.market; });
    function rchip(r) { return '<button type="button" class="v2-rchip" data-sido-pick="' + r.id + '"><b>' + esc(r.short) + '</b> ' + esc(fmtMan(r.market)) + '</button>'; }
    var top3 = bySale.slice(0, 3).map(rchip).join('');
    var bot3 = bySale.slice(-3).reverse().map(rchip).join('');
    var detail = '<div class="v2-heat-detail"><h4>' + esc(sel.s.name) + ' <span class="badge ' + (sel.q >= 4 ? 'coral' : sel.q === 3 ? 'amber' : 'em') + '">' + HEAT_LABEL[mode] + ' ' + sel.q + '분위</span></h4>' +
      '<p class="v2-gauge-desc">평균 매매가 <b>' + fmtManWon(sel.sale) + '</b> · 평균 전세가 <b>' + fmtManWon(sel.jeonse) + '</b> · 평균 전세가율 <b>' + sel.ratio.toFixed(1) + '%</b> · 시·군·구 <b>' + sel.regs.length + '곳</b></p>' +
      '<p class="v2-fine" style="margin-top:7px"><b>상위 3개 시·군·구</b> (누르면 메인 권역으로 불러오기)</p><div class="v2-chip-list">' + top3 + '</div>' +
      '<p class="v2-fine" style="margin-top:6px"><b>하위 3개 시·군·구</b></p><div class="v2-chip-list">' + bot3 + '</div></div>';
    hOut.innerHTML = '<div class="v2-heat-grid">' + tiles + '</div>' + legend + detail;
    updatePeakOutput();
    updateComplexOutputs();
  }

  function updatePeakOutput() {
    var out = $('v2PeakOut'); if (!out) return;
    var bd = $('v2PeakBadges');
    var hi = $('v2PeakHigh') ? Number($('v2PeakHigh').value) : NaN;
    var nw = $('v2PeakNow') ? Number($('v2PeakNow').value) : NaN;
    if (!(hi > 0 && nw > 0)) {
      out.innerHTML = '<p class="v2-gauge-desc">최고가와 최근 실거래가를 입력하면 변동률과 판정 배지가 즉시 표시됩니다.</p>';
      if (bd) bd.innerHTML = '';
      return;
    }
    var ch = (nw - hi) / hi * 100, v = peakVerdict(ch);
    var vb = v.tone === 'up' ? 'em' : v.tone === 'down' ? 'coral' : 'amber';
    if (bd) bd.innerHTML = '<span class="badge ' + vb + '">' + v.label + '</span>';
    var barW = clamp(Math.abs(ch) / 30 * 100, 2, 100);
    var barCol = v.tone === 'up' ? '#10b981' : v.tone === 'down' ? '#fb7185' : '#f59e0b';
    out.innerHTML = '<div class="v2-kpi-grid c3">' +
      '<div class="v2-kpi flat"><span>최고가 대비 변동률</span><strong>' + pct(ch) + '</strong><em>' + (ch < 0 ? '하락' : '상승') + ' 폭 ' + Math.abs(ch).toFixed(1) + '%</em></div>' +
      '<div class="v2-kpi ' + (v.tone === 'up' ? 'up' : v.tone === 'down' ? 'down' : 'flat') + '"><span>판정 배지</span><strong>' + v.label + '</strong><em>' + (v.tone === 'up' ? '최고가 이상 — 신고가 경신' : v.tone === 'down' ? '−10% 이하 — 급락 구간' : '−10% 초과 ~ 0% 미만 — 조정 구간') + '</em></div>' +
      '<div class="v2-kpi ind"><span>최고가 → 최근 실거래가</span><strong>' + fmtMan(hi) + ' → ' + fmtMan(nw) + '</strong><em>차액 ' + fmtMan(nw - hi) + '</em></div>' +
    '</div>' +
    '<div class="v2-bd-row" style="grid-template-columns:minmax(0,1fr) 64px"><div class="v2-bd-bar"><i style="width:' + barW + '%;background:' + barCol + '"></i></div><span class="v2-bd-row-strong">' + pct(ch) + '</span></div>' +
    '<p class="v2-fine">※ 판정 기준 — 최고가 이상: 신고가 경신 · 0% 미만 ~ −10% 초과: 조정 · −10% 이하: 급락. 같은 단지·면적·층의 실거래를 비교하고, 국토교통부 실거래가 공개시스템 원문에서 해제·취소 거래 여부를 확인하세요.</p>';
  }

  function updateComplexOutputs() {
    var out = $('v2CxOut'); if (!out) return;
    var list = V2.complexes || [];
    if (!list.length) { out.innerHTML = '<p class="v2-gauge-desc">등록된 단지가 없습니다. 위 입력 폼에서 첫 단지를 추가해 보세요.</p>'; return; }
    var ppps = list.map(function (c) { return c.ppp; }).filter(function (v) { return v > 0; });
    var minPpp = ppps.length ? Math.min.apply(null, ppps) : Infinity;
    var avgPpp = mean(list.map(function (c) { return c.ppp; }));
    var avgJr = mean(list.map(function (c) { return c.jr; }));
    var rows = list.map(function (c) {
      return '<tr class="' + (c.ppp > 0 && c.ppp === minPpp ? 'best' : '') + '">' +
        '<td><b>' + esc(c.name) + '</b></td>' +
        '<td class="num">' + fmtNum(c.households) + '</td>' +
        '<td class="num">' + c.age + '년</td>' +
        '<td class="num">' + fmtNum(c.ppp) + '만</td>' +
        '<td class="num">' + c.jr + '%</td>' +
        '<td>' + esc(c.school) + '</td>' +
        '<td>' + esc(c.memo) + '</td>' +
        '<td class="num"><button type="button" class="v2-mini-btn" data-complex-edit="' + esc(c.id) + '">수정</button> <button type="button" class="v2-mini-btn del" data-complex-del="' + esc(c.id) + '">삭제</button></td>' +
      '</tr>';
    }).join('');
    out.innerHTML = '<div class="v2-kpi-grid c3">' +
      '<div class="v2-kpi ind"><span>비교 단지</span><strong>' + list.length + '곳</strong><em>평당가 최저 단지 초록색 강조</em></div>' +
      '<div class="v2-kpi vio"><span>평균 평당가</span><strong>' + fmtNum(Math.round(avgPpp)) + '만원</strong><em>입력값 기준</em></div>' +
      '<div class="v2-kpi flat"><span>평균 전세가율</span><strong>' + avgJr.toFixed(1) + '%</strong><em>70% 미만 양호</em></div>' +
    '</div>' +
    '<div class="v2-table-wrap"><table class="v2-tbl"><thead><tr><th>단지명</th><th>세대수</th><th>연식</th><th>평당가(만원)</th><th>전세가율</th><th>학군</th><th>메모</th><th>관리</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '<p class="v2-fine">※ 위 표는 사용자 입력 비교표이며 A4 고객 브리핑 리포트에도 그대로 포함됩니다. 평당가 최저 단지(평당가 입력 기준)에 초록색 강조를 표시합니다.</p>';
  }

  function clearComplexForm() {
    ['v2CxName', 'v2CxHouseholds', 'v2CxAge', 'v2CxPpp', 'v2CxJr', 'v2CxMemo'].forEach(function (id) { if ($(id)) $(id).value = ''; });
    if ($('v2CxSchool')) $('v2CxSchool').value = '상';
    if ($('v2CxEditId')) $('v2CxEditId').value = '';
  }
  function editComplex(id) {
    var c = (V2.complexes || []).filter(function (x) { return x.id === id; })[0]; if (!c) return;
    $('v2CxName').value = c.name; $('v2CxHouseholds').value = c.households; $('v2CxAge').value = c.age; $('v2CxPpp').value = c.ppp; $('v2CxJr').value = c.jr; $('v2CxSchool').value = c.school || '중'; $('v2CxMemo').value = c.memo; $('v2CxEditId').value = c.id;
    try { $('v2CxName').scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
    getApi().toast('단지 정보를 폼에 불러왔습니다. 수정 후 [단지 저장 / 수정]을 누르세요');
  }
  function saveComplex() {
    var name = String($('v2CxName').value || '').trim().slice(0, 40);
    if (!name) { getApi().toast('단지명을 입력해 주세요'); return; }
    var obj = { id: $('v2CxEditId').value || ('c' + Date.now()), name: name,
      households: Math.max(0, Math.round(Number($('v2CxHouseholds').value) || 0)),
      age: Math.max(0, Math.round(Number($('v2CxAge').value) || 0)),
      ppp: Math.max(0, Math.round(Number($('v2CxPpp').value) || 0)),
      jr: clamp(Math.round(Number($('v2CxJr').value) || 0), 0, 100),
      school: $('v2CxSchool').value || '중',
      memo: String($('v2CxMemo').value || '').trim().slice(0, 80) };
    var idx = -1;
    (V2.complexes || []).forEach(function (c, i) { if (c.id === obj.id) idx = i; });
    if (idx >= 0) V2.complexes[idx] = obj; else V2.complexes.push(obj);
    saveV2(); updateComplexOutputs(); clearComplexForm();
    getApi().toast(idx >= 0 ? '단지 정보를 수정했습니다' : '단지를 추가했습니다 (총 ' + V2.complexes.length + '곳)');
  }
  function deleteComplex(id) {
    var c = (V2.complexes || []).filter(function (x) { return x.id === id; })[0]; if (!c) return;
    if (!window.confirm('「' + c.name + '」 단지를 삭제할까요?')) return;
    V2.complexes = (V2.complexes || []).filter(function (x) { return x.id !== id; });
    saveV2(); updateComplexOutputs(); getApi().toast('단지를 삭제했습니다');
  }

  /* ============================================================
     F. 세부 탭 4: 🤖 AI점수·거시 (#v2AiRoot)
     ============================================================ */
  function buildAiModule() {
    var root = $('v2AiRoot'); if (!root) return;
    var M = getModel(); if (!M) return;
    var macro = V2.macro;
    function macroRow(key, label, hint, min, max, step, unit) {
      var val = macro[key];
      return '<div class="v2-slider-row"><div class="v2-slider-top"><label>' + label + ' <small>' + hint + '</small></label><span class="v2-slider-val"><input class="v2-inp sm" type="number" data-macro-num="' + key + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '" aria-label="' + label + ' 직접 입력" style="width:84px;text-align:right"> ' + unit + '</span></div>' +
        '<input type="range" data-macro="' + key + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '" aria-label="' + label + ' 슬라이더">' +
        '<div class="v2-range-ends"><span>' + min + unit + '</span><span>' + max + unit + '</span></div></div>';
    }
    function locRow(key, i) {
      return '<div class="v2-slider-row"><div class="v2-slider-top"><label>' + LOC_LABELS[key] + '</label><span class="v2-slider-val"><b data-loc-out="' + i + '">' + Math.round(M.loc[i]) + '</b>점</span></div>' +
        '<input type="range" data-loc="' + i + '" min="0" max="100" step="1" value="' + Math.round(M.loc[i]) + '" aria-label="' + LOC_LABELS[key] + ' 점수 슬라이더"><div class="v2-range-ends"><span>0</span><span>100</span></div></div>';
    }
    root.innerHTML =
      '<div class="v2-mod">' +
        '<div class="v2-card"><div class="v2-card-head"><h3><span class="v2-em-ic">🤖</span> AI 종합 투자점수 (100점 만점)</h3><div class="v2-badge-row" id="v2AiBadges"></div></div>' +
          '<p class="v2-note">5대 입지 점수(가중 44%) + 시장강도(14%) + 공급률(14%) + 전세가율(10%) + 거시지표(12%) + 특별 찬스(6%)를 합산한 <b>규칙 기반 종합 점수</b>입니다. S(85점 이상) · A(75 이상) · B(60 이상) · C(45 이상) · D 등급입니다.</p>' +
          '<div id="v2AiScoreOut"></div>' +
        '</div>' +
        '<div class="v2-card"><div class="v2-card-head"><h3><span class="v2-em-ic">🏦</span> 거시지표 대시보드</h3><div class="v2-badge-row">' + badge('슬라이더·숫자 입력 가능 · localStorage 저장', 'ind') + '</div></div>' +
          '<p class="v2-note">기준금리·M2 증가율·소비자심리지수·매수우위지수를 조정하면 <b>AI 종합 투자점수·해석 문구·첫 화면 통합 예측 그래프</b>가 실시간으로 다시 계산됩니다. 초기값은 참고 예시입니다.</p>' +
          '<div class="v2-sliders">' +
            macroRow('rate', '기준금리', '한국은행 기준금리(참고 예시)', 0, 8, 0.05, '%') +
            macroRow('m2', 'M2 증가율', '광의통화 전년비 증가율(참고 예시)', -5, 15, 0.1, '%') +
            macroRow('csi', '소비자심리지수', '100 기준 · 100 초과 낙관', 50, 150, 0.5, '') +
            macroRow('buy', '매수우위지수', '한국부동산원 100 기준 · 100 초과 매수 우위', 50, 150, 1, '') +
          '</div>' +
        '</div>' +
        '<div class="v2-card"><div class="v2-card-head"><h3><span class="v2-em-ic">📍</span> 5대 입지 점수 카드</h3><div class="v2-badge-row"><button type="button" class="v2-pill-btn" data-v2-action="reset-loc">권역 예시값으로 되돌리기</button></div></div>' +
          '<p class="v2-note">학군 · 직장 · 교통 · 환경 · 학령인구를 0~100점으로 직접 평가해 저장하세요. 물건 유형(아파트·빌라·토지·상가·공장)에 따라 가중치가 달라집니다.</p>' +
          '<div class="v2-ai-top"><div class="v2-radar-wrap" id="v2LocRadar"></div><div class="v2-sliders">' + LOC_KEYS.map(locRow).join('') + '</div></div>' +
          '<div id="v2LocOut"></div>' +
        '</div>' +
        '<div class="v2-card"><p class="v2-fine">※ 정직한 한계 고지 — 이 AI 점수는 공개된 규칙으로 가중 합산한 <b>참고 지표</b>이며 실제 인공지능 예측이나 투자 자문이 아닙니다. 내장 수치는 예시·추정 참고 프로파일이며, 실제 투자·계약 판단 전 국토교통부 실거래가·한국부동산원 R-ONE·KOSIS·한국은행 ECOS·KB부동산 등 공식 포털 원문을 확인하세요.</p></div>' +
      '</div>';
    updateAiOutputs();
  }

  function updateAiOutputs() {
    var M = getModel(); if (!M) return;
    var out = $('v2AiScoreOut'); if (!out) return;
    var ptype = M.ptype;
    var bd = $('v2AiBadges');
    if (bd) bd.innerHTML = '<span class="badge ' + (M.aiScore >= 75 ? 'em' : M.aiScore >= 60 ? 'ind' : M.aiScore >= 45 ? 'amber' : 'coral') + '">' + M.grade + '등급 · ' + M.aiScore + '점</span>' + badge(ptype.name + ' 기준 가중', 'violet');
    var rows = [
      { label: '5대 입지(가중)', val: M.locAvg, note: '44% · ' + ptype.name + ' 가중' },
      { label: '시장강도', val: M.marketScore, note: '14% · 강도 ' + sgn(M.sale) },
      { label: '공급률', val: M.supplyScore, note: '14% · ' + M.supplyRatio + '% ' + supplyBadgeLabel(M.supplyRatio) },
      { label: '전세가율', val: M.jeonseScore, note: '10% · ' + M.jeonseRatio.toFixed(1) + '%' },
      { label: '거시지표', val: M.macroScore, note: '12% · 금리 ' + M.macro.rate + '%' },
      { label: '특별 찬스', val: M.chanceSignal, note: '6% · 가점 ' + M.chanceSignal + '/100' }
    ];
    var bdHtml = rows.map(function (r) {
      return '<div class="v2-bd-row"><span>' + r.label + '<br><small style="font-weight:700;color:#8494b5;font-size:.64rem">' + r.note + '</small></span><div class="v2-bd-bar"><i style="width:' + clamp(r.val, 0, 100) + '%"></i></div><span class="v2-bd-row-strong">' + Math.round(r.val) + '</span></div>';
    }).join('');
    var strong = [], weak = [];
    if (M.locAvg >= 70) strong.push('5대 입지 가중 평균 ' + M.locAvg.toFixed(1) + '점'); else if (M.locAvg < 55) weak.push('5대 입지 ' + M.locAvg.toFixed(1) + '점');
    if (M.sale >= 25) strong.push('시장강도 ' + sgn(M.sale) + ' 상승 우세'); else if (M.sale <= -25) weak.push('시장강도 ' + sgn(M.sale) + ' 하락 우세');
    if (M.supplyRatio < 85) strong.push('공급률 ' + M.supplyRatio + '% (부족)'); else if (M.supplyRatio > 115) weak.push('공급률 ' + M.supplyRatio + '% (과잉)');
    if (M.jeonseRatio >= 80) weak.push('전세가율 ' + M.jeonseRatio.toFixed(1) + '% (위험)'); else if (M.jeonseRatio < 65) strong.push('전세가율 ' + M.jeonseRatio.toFixed(1) + '% (양호)');
    if (M.macroScore >= 60) strong.push('거시지표 ' + M.macroScore + '점'); else if (M.macroScore < 45) weak.push('거시지표 ' + M.macroScore + '점');
    if (M.chanceSignal >= 40) strong.push('특별 찬스 가점 ' + M.chanceSignal + '/100');
    var aiText = ptype.name + ' 기준 <b>AI 종합 투자점수 ' + M.aiScore + '점 · ' + M.grade + '등급</b>입니다. ' +
      '5대 입지(학군 ' + Math.round(M.loc[0]) + ' · 직장 ' + Math.round(M.loc[1]) + ' · 교통 ' + Math.round(M.loc[2]) + ' · 환경 ' + Math.round(M.loc[3]) + ' · 학령인구 ' + Math.round(M.loc[4]) + ')의 ' + ptype.name + ' 가중 평균은 <b>' + M.locAvg.toFixed(1) + '점</b>입니다. ' +
      (strong.length ? '<b>강점:</b> ' + strong.join(', ') + '. ' : '') + (weak.length ? '<b>주의:</b> ' + weak.join(', ') + '. ' : '') +
      '현재 시장강도 ' + sgn(M.sale) + ', 공급률 ' + M.supplyRatio + '%(' + supplyBadgeLabel(M.supplyRatio) + '), 전세가율 ' + M.jeonseRatio.toFixed(1) + '%, 기준금리 ' + M.macro.rate + '% · CSI ' + M.macro.csi + ' · 매수우위 ' + M.macro.buy + '를 반영했습니다.';
    out.innerHTML = '<div class="v2-ai-top"><div class="v2-donut-box"><div class="v2-donut-wrap">' + donutSvg(M.aiScore, M.grade) + '</div><span class="v2-grade-badge v2-grade-' + M.grade + '">' + M.grade + '등급 · ' + M.aiScore + ' / 100점</span></div><div class="v2-breakdown">' + bdHtml + '</div></div><p class="v2-ai-text">' + aiText + '</p>';
    var radar = $('v2LocRadar');
    if (radar) radar.innerHTML = radarSvg(LOC_KEYS.map(function (k) { return LOC_LABELS[k]; }), M.loc);
    var locOut = $('v2LocOut');
    if (locOut) {
      locOut.innerHTML = '<div class="v2-breakdown" style="margin-top:10px">' + LOC_KEYS.map(function (k, i) {
        return '<div class="v2-bd-row"><span>' + LOC_LABELS[k] + '</span><div class="v2-bd-bar"><i style="width:' + M.loc[i] + '%"></i></div><span class="v2-bd-row-strong">' + Math.round(M.loc[i]) + '</span></div>';
      }).join('') + '</div>' +
      '<div class="v2-edit-actions" style="margin-top:8px"><button type="button" class="v2-pill-btn" data-v2-action="reset-loc">5대 입지 권역 예시값으로 되돌리기</button><span class="fine">현재 ' + ptype.name + ' 가중치: ' + LOC_KEYS.map(function (k, i) { return LOC_LABELS[k] + ' ' + Math.round(ptype.lw[i] * 100) + '%'; }).join(' · ') + '</span></div>';
    }
    var root = $('v2AiRoot');
    if (root) {
      LOC_KEYS.forEach(function (k, i) {
        var el = root.querySelector('[data-loc="' + i + '"]'); if (el && document.activeElement !== el) el.value = Math.round(M.loc[i]);
        var lb = root.querySelector('[data-loc-out="' + i + '"]'); if (lb) lb.textContent = Math.round(M.loc[i]);
      });
      ['rate', 'm2', 'csi', 'buy'].forEach(function (k) {
        var el = root.querySelector('[data-macro="' + k + '"]'); if (el && document.activeElement !== el) el.value = M.macro[k];
        var num = root.querySelector('[data-macro-num="' + k + '"]'); if (num && document.activeElement !== num) num.value = M.macro[k];
      });
    }
  }

  /* ============================================================
     G. 세부 탭 5: 🎬 사용법 10강 (#v2GuideRoot)
     ============================================================ */
  function buildGuideModule() {
    var root = $('v2GuideRoot'); if (!root) return;
    var withVideo = GUIDE_LECTURES.filter(function (L) { return !!L.video; }).length;
    var gate = window.EstateGate || null;
    var unlocked = !!(gate && gate.isUnlocked && gate.isUnlocked());
    var lockedN = GUIDE_LECTURES.length - 1;
    function isLecLocked(L) { return !unlocked && L.no > 1; }
    function plItem(L) {
      var lk = isLecLocked(L);
      return '<button type="button" class="v2-pl-item' + (lk ? ' is-locked' : '') + '" data-lec-jump="' + L.no + '"' + (lk ? ' data-lec-locked="1"' : '') + '><em>' + (L.no < 10 ? '0' : '') + L.no + '</em><span>' + esc(L.title) + '</span><small>' + (lk ? '🔒 ' : '') + esc(L.duration) + '</small></button>';
    }
    var cards = GUIDE_LECTURES.map(function (L) {
      var has = !!L.video;
      var lk = isLecLocked(L);
      var lockHtml = '<div class="v2-lec-lock" role="button" tabindex="0" data-open-gate="1" aria-label="' + esc(L.title) + ' — PRO 잠금 · 코드 입력 시 전체 시청">' +
        '<span class="v2-lec-lock-ico" aria-hidden="true">🔒</span>' +
        '<span class="v2-lec-lock-badge">🔒 PRO 잠금 · 코드 입력 시 전체 시청</span>' +
        '<b class="v2-lec-lock-t">' + (L.no < 10 ? '0' : '') + L.no + '강 · ' + esc(L.title) + '</b>' +
        '<small>이 강의 영상은 이용 코드를 입력하면 시청할 수 있습니다. 1강은 무료 맛보기로 바로 볼 수 있습니다.</small>' +
        '<span class="v2-lec-lock-btn">🔑 코드 입력하기</span></div>';
      var player = lk ? lockHtml : has
        ? '<video class="v2-video-el" controls playsinline preload="metadata" poster="' + esc(L.poster || '') + '" aria-label="' + esc(L.title) + ' 사용법 영상 (자체 호스팅 MP4)"><source src="' + esc(L.video) + '" type="video/mp4">브라우저가 동영상 재생을 지원하지 않습니다. <a href="' + esc(L.video) + '">영상 파일 열기</a></video>'
        : '<div class="v2-video-slot" role="img" aria-label="영상 제작 중 곧 공개됩니다"><span class="v2-play">▶</span><b>영상 제작 중 · 곧 공개됩니다</b><small>실제 라이브 화면을 캡처해 3분 내외로 제작</small></div>';
      var chap = (L.chapters || []).map(function (c) {
        var m = String(c).match(/^(\d+):(\d+)\s*(.*)$/);
        var sec = m ? (Number(m[1]) * 60 + Number(m[2])) : 0;
        var label = m ? m[3] : String(c);
        var tm = m ? (m[1] + ':' + (m[2].length < 2 ? '0' + m[2] : m[2])) : '';
        return '<button type="button" class="v2-chap-btn" data-lec-chapter="' + sec + '" title="이 장면으로 건너뛰기"><b>' + esc(tm) + '</b><span>' + esc(label) + '</span></button>';
      }).join('');
      var pts = (L.points || []).map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('');
      return '<article class="v2-lec-card' + (lk ? ' is-locked' : '') + '" id="v2Lec' + L.no + '">' +
        '<div class="v2-lec-head"><span class="v2-lec-no">' + (L.no < 10 ? '0' : '') + L.no + '</span><div><h4 class="v2-lec-title">' + esc(L.title) + '</h4>' +
          '<div class="v2-lec-meta"><span class="badge ind">' + esc(L.duration) + '</span>' + (lk ? '<span class="badge amber">🔒 PRO 잠금 · 코드 입력 시 전체 시청</span>' : (has ? '<span class="badge em">▶ 앱에서 바로 재생</span>' : '<span class="badge amber">영상 제작 중 · 곧 공개됩니다</span>')) + '<span class="badge violet">' + esc(L.tabLabel) + '</span>' + (L.yt ? '<a class="badge ind v2-yt-link" href="' + esc(L.yt) + '" target="_blank" rel="noopener">유튜브 1강 공개본 ↗</a>' : '') + '</div></div></div>' +
        '<p class="v2-lec-desc">' + esc(L.desc) + '</p>' +
        player +
        (lk ? '' : (pts ? '<div class="v2-lec-points"><b>핵심 포인트</b><ul>' + pts + '</ul></div>' : '')) +
        (lk ? '' : (chap ? '<div class="v2-lec-chap" aria-label="챕터 — 누르면 해당 장면으로 이동">' + chap + '</div>' : '')) +
        '<div class="v2-lec-foot"><button type="button" class="btn small primary" data-goto-tab="' + L.tab + '">' + esc(L.tabLabel) + ' 바로가기 →</button>' + (L.appTab ? '<button type="button" class="btn small ghost" data-goto-tab="' + L.appTab + '">' + esc(L.appTabLabel) + ' 바로가기 →</button>' : '') + (lk ? '<span class="fine">1강 무료 맛보기 · 2~' + lockedN + '강 코드 입력 시 전체 시청</span>' : (has ? '<span class="fine">' + esc(L.fileNote || ('자체 호스팅 MP4 · ' + L.duration)) + '</span>' : '<span class="fine">영상 준비 중</span>')) + '</div>' +
      '</article>';
    }).join('');
    root.innerHTML = '<div class="v2-mod">' +
      '<div class="v2-guide-hero"><h3>🎬 부동산 가격 레이더 사용법 10강 ' + (unlocked ? '<span class="badge em">영상 ' + withVideo + '편 공개 · 앱에서 바로 재생</span>' : '<span class="badge amber">1강 무료 맛보기 · 2~' + lockedN + '강 PRO 잠금(코드 입력 시 전체 시청)</span>') + '</h3>' +
      '<p>실제 라이브 화면을 캡처해 만든 <b>3분 내외 사용법 영상 10편</b>입니다. 영상은 앱에 직접 내장된 MP4로 이 탭에서 <b>바로 재생</b>되고, 재생목록 카드나 각 카드의 <b>챕터</b>를 누르면 해당 장면으로 건너뜁니다. 각 카드의 <b>바로가기</b> 버튼으로 실제 기능을 바로 써 볼 수 있습니다.</p>' + (unlocked ? '' : ' <b>1강은 무료 맛보기</b>로 바로 볼 수 있고, <b>2~' + lockedN + '강</b>은 <b>이용 코드</b>를 입력하면 전체 시청할 수 있습니다.') +
      '<div class="v2-playlist-card"><b>▶ 재생목록 「부동산 가격 레이더 사용법 10강」</b><div class="v2-playlist-list">' + GUIDE_LECTURES.map(plItem).join('') + '</div></div></div>' +
      '<div class="v2-lecture-grid">' + cards + '</div>' +
      '<div class="v2-card" style="margin-top:14px"><p class="v2-fine">※ 각 강의 영상은 1280×720 H.264 MP4(편당 약 5MB)로 앱에 직접 내장되어 있으며, 오프라인 캐시(서비스워커 프리캐시)에는 큰 영상 파일을 넣지 않습니다. 내레이션은 AI 합성 음성(박쌤 톤)이며, 모든 초기 수치는 예시·추정 참고 프로파일(실측 아님)입니다.</p></div>' +
    '</div>';

    var all = root.querySelectorAll('video.v2-video-el');
    Array.prototype.forEach.call(all, function (v) {
      v.addEventListener('play', function () {
        Array.prototype.forEach.call(all, function (o) { if (o !== v && !o.paused) o.pause(); });
      });
    });
    Array.prototype.forEach.call(root.querySelectorAll('.v2-lec-card'), function (card) {
      var v = card.querySelector('video.v2-video-el');
      Array.prototype.forEach.call(card.querySelectorAll('.v2-chap-btn'), function (b) {
        b.addEventListener('click', function () {
          var sec = Number(b.getAttribute('data-lec-chapter')) || 0;
          if (!v) return;
          try { v.currentTime = sec; } catch (e) {}
          var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
        });
      });
    });
    Array.prototype.forEach.call(root.querySelectorAll('.v2-pl-item'), function (b) {
      b.addEventListener('click', function () {
        var card = document.getElementById('v2Lec' + b.getAttribute('data-lec-jump'));
        if (card) card.scrollIntoView({ block: 'start', behavior: 'smooth' });
        if (b.getAttribute('data-lec-locked') === '1' && gate && gate.open) gate.open();
      });
    });
    Array.prototype.forEach.call(root.querySelectorAll('.v2-lec-lock'), function (b) {
      b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (gate && gate.open) gate.open(); } });
    });
  }

  /* ============================================================
     H. v2.0 CSV/JSON 실측 데이터 연결 (#v2CsvBody, 데이터·도구 탭)
     ============================================================ */
  function detectDelim(firstLine) {
    var c = (firstLine.match(/,/g) || []).length, t = (firstLine.match(/\t/g) || []).length, s = (firstLine.match(/;/g) || []).length;
    return (t >= c && t >= s) ? '\t' : (s > c ? ';' : ',');
  }
  function csvRows(text) {
    text = String(text || '').replace(/^\uFEFF/, '');
    var first = text.split(/\r?\n/)[0] || '', d = detectDelim(first);
    var rows = [], row = [], cur = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
      else if (ch === '"') q = true;
      else if (ch === d) { row.push(cur); cur = ''; }
      else if (ch === '\n') { row.push(cur); cur = ''; rows.push(row); row = []; }
      else if (ch !== '\r') cur += ch;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return String(c).trim() !== ''; }); });
  }
  function toNum(s) {
    if (typeof s === 'number') return s;
    var t = String(s == null ? '' : s).replace(/,/g, '').replace(/%/g, '').trim();
    if (t === '' || !isFinite(Number(t))) return NaN;
    return Number(t);
  }
  function analyzeFile(name, text) {
    text = String(text || '').replace(/^\uFEFF/, '').trim();
    var headers = [], rows = [];
    var isJson = /\.json$/i.test(name) || /^[\[{]/.test(text);
    if (isJson) {
      var j = JSON.parse(text), arr = j;
      if (!Array.isArray(j)) {
        if (j && Array.isArray(j.values)) arr = j.values;
        else if (j && Array.isArray(j.data)) arr = j.data;
        else {
          var key = Object.keys(j || {}).filter(function (k) { return Array.isArray(j[k]); })[0];
          arr = key ? j[key] : null;
        }
      }
      if (!arr) throw new Error('JSON 배열 데이터를 찾지 못했습니다');
      if (arr.length && typeof arr[0] === 'object' && arr[0] !== null) {
        headers = Object.keys(arr[0]);
        arr.forEach(function (o) { rows.push(headers.map(function (h) { return o[h]; })); });
      } else {
        headers = ['값'];
        arr.forEach(function (v) { if (v && typeof v === 'object') rows.push([v.value != null ? v.value : v.val]); else rows.push([v]); });
      }
    } else {
      var raw = csvRows(text);
      if (!raw.length) throw new Error('빈 파일입니다');
      var firstNum = raw[0].filter(function (c) { return !isNaN(toNum(c)); }).length;
      if (firstNum >= Math.ceil(raw[0].length / 2)) { headers = raw[0].map(function (_, i) { return '열' + (i + 1); }); rows = raw; }
      else { headers = raw[0].map(function (h, i) { return String(h).trim() || ('열' + (i + 1)); }); rows = raw.slice(1); }
    }
    var numericCols = [];
    headers.forEach(function (h, ci) {
      var tot = 0, numOk = 0;
      rows.slice(0, 200).forEach(function (r) { var v = String(r[ci] == null ? '' : r[ci]).trim(); if (v !== '') { tot++; if (!isNaN(toNum(v))) numOk++; } });
      if (numOk > 0 && numOk >= Math.max(1, Math.floor(tot * 0.6))) numericCols.push({ idx: ci, name: h });
    });
    return { fileName: name, headers: headers, rows: rows, numericCols: numericCols };
  }
  function renderCsvParsed() {
    var col = $('v2CsvCol'); if (!col) return;
    if (!csvParsed) { col.innerHTML = '<option value="">파일을 먼저 불러와 주세요</option>'; return; }
    if (!csvParsed.numericCols.length) {
      col.innerHTML = '<option value="">숫자 열을 찾지 못했습니다</option>';
      $('v2CsvStatus').textContent = csvParsed.fileName + ' · 숫자 열 0개 — 헤더·형식을 확인해 주세요';
      renderCsvPreviewOnly(); return;
    }
    col.innerHTML = csvParsed.numericCols.map(function (c) { return '<option value="' + c.idx + '">' + esc(c.name) + '</option>'; }).join('');
    $('v2CsvStatus').textContent = csvParsed.fileName + ' · ' + csvParsed.rows.length + '행 · 숫자 열 ' + csvParsed.numericCols.length + '개 감지 (브라우저 안에서만 처리)';
    renderCsvPreviewOnly();
  }
  function renderCsvPreviewOnly() {
    var pv = $('v2CsvPreview'); if (!pv) return;
    if (!csvParsed) { pv.innerHTML = '<div class="v2-sug-empty">CSV / JSON 파일을 불러오면 여기에 미리보기가 표시됩니다.</div>'; return; }
    var cols = csvParsed.headers.slice(0, 6);
    var h = '<table><thead><tr>' + cols.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>';
    csvParsed.rows.slice(0, 8).forEach(function (r) { h += '<tr>' + cols.map(function (_, i) { return '<td>' + esc(r[i] == null ? '' : r[i]) + '</td>'; }).join('') + '</tr>'; });
    h += '</tbody></table>';
    pv.innerHTML = h;
  }
  function applyCsvOverride() {
    if (!csvParsed) { getApi().toast('먼저 CSV·JSON 파일을 불러와 주세요'); return; }
    var key = $('v2CsvTarget').value;
    var T = CSV_TARGETS.filter(function (t) { return t.key === key; })[0]; if (!T) return;
    var colVal = $('v2CsvCol').value;
    if (colVal === '') { getApi().toast('값 열(숫자 열)을 선택해 주세요'); return; }
    var ci = Number(colVal);
    var vals = csvParsed.rows.map(function (r) { return toNum(r[ci]); }).filter(function (v) { return isFinite(v); });
    if (vals.length < 2) { getApi().toast('선택한 열에 숫자 값이 2개 미만입니다'); return; }
    var use = vals.slice(-T.n);
    while (use.length < T.n) use.unshift(use[0]);
    var M = getModel(), rid = M ? M.id : getState().regionId;
    if (!V2.csv[rid]) V2.csv[rid] = {};
    V2.csv[rid][key] = { values: use, src: csvParsed.fileName.slice(0, 60), at: new Date().toISOString().slice(0, 16).replace('T', ' ') };
    saveV2(); updateIntegration(); if (activeDetailTab) updateDetailOutputs(activeDetailTab); updateCsvOverrideList();
    var reg = regionById(rid);
    getApi().toast(reg.name + ' — ' + T.label + ' 차트를 실측 수치(' + use.length + '개)로 덮어썼습니다');
  }
  function resetCsvTarget(key) {
    var M = getModel(); if (!M || !V2.csv[M.id]) return;
    delete V2.csv[M.id][key];
    if (!Object.keys(V2.csv[M.id]).length) delete V2.csv[M.id];
    saveV2(); updateIntegration(); if (activeDetailTab) updateDetailOutputs(activeDetailTab); updateCsvOverrideList();
    getApi().toast('실측 CSV 반영을 되돌렸습니다');
  }
  function updateCsvOverrideList() {
    var ov = $('v2CsvOv'); if (!ov) return;
    var st = getState(); if (!st) return;
    var reg = regionById(st.regionId), cs = V2.csv[reg.id] || {}, keys = Object.keys(cs);
    var info = $('v2CsvInfo');
    if (info) info.innerHTML = '<b>현재 대상 권역: ' + esc(reg.sidoName + ' ' + reg.name) + '</b><br>· 적용 대상별 필요 개수 — 매물·KB 지수 6개월(6개) · 계약일 거래량 12개월(12개) · 12개월 순이동(12개). 필요한 개수보다 적으면 첫 값으로 채워집니다.<br>· 파일을 불러온 뒤 <b>적용 대상 → 값 열</b>을 고르고 [현재 권역에 실측값 덮어쓰기]를 누르세요. 덮어쓴 값은 이 브라우저(localStorage)에만 저장되며 언제든 되돌릴 수 있습니다.';
    if (!keys.length) { ov.innerHTML = '<p class="v2-fine">현재 권역에 CSV 실측값으로 덮어쓴 차트가 없습니다.</p>'; return; }
    ov.innerHTML = '<div class="v2-override-list">' + keys.map(function (k) {
      var T = CSV_TARGETS.filter(function (t) { return t.key === k; })[0]; if (!T) return '';
      var o = cs[k];
      return '<span class="v2-ov-chip">' + esc(T.label) + ' · ' + o.values.length + '개 · ' + esc(o.src || 'CSV') + ' <button type="button" data-csv-reset="' + k + '" aria-label="' + esc(T.label) + ' 되돌리기">✕</button></span>';
    }).join('') + '</div>';
  }
  function downloadCsvSample() {
    var key = $('v2CsvTarget').value;
    var T = CSV_TARGETS.filter(function (t) { return t.key === key; })[0]; if (!T) return;
    var labels = monthLabels(T.n), lines = ['기간,' + T.label.replace(/,/g, ' ')];
    for (var i = 0; i < T.n; i++) {
      var v;
      if (key === 'volume') v = Math.round(260 + 40 * Math.sin(i / 2) + (seeded('smp' + key + i)() - 0.5) * 60);
      else if (key === 'pop') v = Math.round((seeded('smp' + key + i)() - 0.45) * 220);
      else if (key === 'listingSale' || key === 'listingJeonse') v = r1((seeded('smp' + key + i)() - 0.5) * 2.6);
      else v = r1((seeded('smp' + key + i)() - 0.5) * 1.2);
      lines.push(labels[i] + ',' + v);
    }
    var csv = '\uFEFF' + lines.join('\r\n');
    try {
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      var url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = 'v2_sample_' + key + '.csv'; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(url); if (a.parentNode) a.parentNode.removeChild(a); }, 900);
      getApi().toast('샘플 CSV를 내려받았습니다');
    } catch (e) { getApi().toast('샘플 파일을 만들지 못했습니다'); }
  }
  function buildCsvBody() {
    var body = $('v2CsvBody'); if (!body) return;
    var tOpts = CSV_TARGETS.map(function (t) { return '<option value="' + t.key + '">' + esc(t.label) + '</option>'; }).join('');
    body.innerHTML = '<div class="v2-csv-grid">' +
      '<div><div class="v2-form-grid l2">' +
        '<label class="v2-field"><span>① 적용 대상</span><select id="v2CsvTarget" class="v2-sel">' + tOpts + '</select></label>' +
        '<label class="v2-field"><span>② CSV / JSON 파일</span><input id="v2CsvFile" class="v2-inp" type="file" accept=".csv,.json,.txt,text/csv,application/json"></label>' +
        '<label class="v2-field"><span>③ 값 열 (숫자 열)</span><select id="v2CsvCol" class="v2-sel"><option value="">파일을 먼저 불러와 주세요</option></select></label>' +
        '<div class="v2-field"><span>④ 적용</span><button type="button" class="btn primary small" id="v2CsvApply">현재 권역에 실측값 덮어쓰기</button></div>' +
      '</div>' +
      '<div class="v2-edit-actions"><button type="button" class="v2-pill-btn" id="v2CsvSample">샘플 CSV 내려받기</button><span class="fine" id="v2CsvStatus">파일은 브라우저 안에서만 읽습니다(외부 전송 0건).</span></div>' +
      '<div id="v2CsvPreview" class="v2-csv-preview" style="margin-top:8px"></div></div>' +
      '<div><div id="v2CsvInfo" class="v2-note" style="margin-top:0"></div><div id="v2CsvOv"></div></div>' +
    '</div>';
    $('v2CsvFile').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        try { csvParsed = analyzeFile(f.name, String(reader.result || '')); renderCsvParsed(); }
        catch (err) { csvParsed = null; $('v2CsvStatus').textContent = '분석 실패: ' + (err && err.message ? err.message : '형식을 확인해 주세요'); }
        e.target.value = '';
      };
      reader.onerror = function () { $('v2CsvStatus').textContent = '파일을 읽지 못했습니다.'; e.target.value = ''; };
      reader.readAsText(f);
    });
    $('v2CsvCol').addEventListener('change', renderCsvPreviewOnly);
    $('v2CsvApply').addEventListener('click', applyCsvOverride);
    $('v2CsvSample').addEventListener('click', downloadCsvSample);
    renderCsvPreviewOnly();
    updateCsvOverrideList();
  }

  /* ============================================================
     I. 탭 전환 · 이벤트 위임 · 상태 동기화
     ============================================================ */
  var DETAIL_TABS = ['market', 'listing', 'heat', 'aiscore', 'guide10'];
  function showDetailTab(tab) {
    activeDetailTab = DETAIL_TABS.indexOf(tab) >= 0 ? tab : null;
    if (!activeDetailTab) return;
    if (tab === 'market') buildMarketModule();
    else if (tab === 'listing') buildListingModule();
    else if (tab === 'heat') buildHeatModule();
    else if (tab === 'aiscore') buildAiModule();
    else if (tab === 'guide10') buildGuideModule();
  }
  function updateDetailOutputs(tab) {
    if (tab === 'market') updateMarketOutputs();
    else if (tab === 'listing') updateListingOutputs();
    else if (tab === 'heat') updateHeatOutputs();
    else if (tab === 'aiscore') updateAiOutputs();
  }
  function onStateChange(e) {
    if (!ready || !V2) return;
    var type = e && e.detail ? e.detail.type : 'full';
    if (type === 'tab') {
      var st0 = getState();
      showDetailTab(st0 ? st0.tab : '');
      refreshTopSearchDynamic();
      return;
    }
    var st = getState();
    if (type === 'full' && st && V2.auction.applied && V2.auction.regionId !== st.regionId) { V2.auction.regionId = st.regionId; saveV2(); }
    refreshTopSearchDynamic();
    updateIntegration();
    updateCsvOverrideList();
    var tab = st ? st.tab : '';
    activeDetailTab = DETAIL_TABS.indexOf(tab) >= 0 ? tab : null;
    if (!activeDetailTab) return;
    if (type === 'full') { showDetailTab(tab); return; }
    if (tab === 'market') updateMarketOutputs();
    else if (tab === 'listing') updateListingOutputs();
    else if (tab === 'heat') updateHeatOutputs();
    else if (tab === 'aiscore') updateAiOutputs();
  }

  function handleV2Action(a) {
    var M = getModel(); if (!M) return;
    var id = M.id;
    if (a === 'reset-pop') { delete V2.popEdits[id]; saveV2(); buildMarketModule(); updateIntegration(); getApi().toast('월별 순이동을 권역 예시값으로 되돌렸습니다'); }
    else if (a === 'reset-supply') { delete V2.supplyEdits[id]; saveV2(); buildMarketModule(); updateIntegration(); getApi().toast('수요·입주 물량을 권역 예시값으로 되돌렸습니다'); }
    else if (a === 'reset-gap') { delete V2.gapEdits[id]; saveV2(); buildListingModule(); updateIntegration(); getApi().toast('매매가·전세가를 권역 예시 시세로 되돌렸습니다'); }
    else if (a === 'reset-loc') { delete V2.locEdits[id]; saveV2(); buildAiModule(); updateIntegration(); getApi().toast('5대 입지 점수를 권역 예시값으로 되돌렸습니다'); }
  }

  function onClickDoc(e) {
    if (!V2 || !ready) return;
    var t = e.target; if (!t || !t.closest) return;
    var el;
    if ((el = t.closest('[data-tsmode]'))) { V2.ui.tsMode = el.getAttribute('data-tsmode'); saveV2(); refreshTopSearchDynamic(); return; }
    if ((el = t.closest('[data-quick]'))) { var q = el.getAttribute('data-quick'); var ri = $('v2RegionInput'); if (ri) ri.value = q; applyRegionQuery(q); return; }
    if ((el = t.closest('[data-hz]'))) { V2.ui.horizon = Number(el.getAttribute('data-hz')) || 24; saveV2(); updateIntegration(); return; }
    if ((el = t.closest('[data-chip-tab]'))) { getApi().setTab(el.getAttribute('data-chip-tab')); return; }
    if ((el = t.closest('[data-goto-tab]'))) { getApi().setTab(el.getAttribute('data-goto-tab')); return; }
    if ((el = t.closest('[data-chance-key]'))) {
      var key = el.getAttribute('data-chance-key'), val = el.getAttribute('data-chance-val');
      var M = getModel(); if (!M) return;
      if (!V2.chances[M.id]) V2.chances[M.id] = {};
      V2.chances[M.id][key] = val; saveV2(); updateIntegration();
      if (activeDetailTab === 'aiscore') updateAiOutputs();
      return;
    }
    if ((el = t.closest('[data-au-clear]'))) { auctionClear(); return; }
    if ((el = t.closest('[data-au-recent]'))) { loadRecentAuction(Number(el.getAttribute('data-au-recent'))); return; }
    if ((el = t.closest('[data-heat-mode]'))) { V2.ui.heatMode = el.getAttribute('data-heat-mode'); saveV2(); buildHeatModule(); return; }
    if ((el = t.closest('[data-heat-sido]'))) { V2.ui.heatSido = el.getAttribute('data-heat-sido'); saveV2(); updateHeatOutputs(); return; }
    if ((el = t.closest('[data-sido-pick]'))) { getApi().setRegion(el.getAttribute('data-sido-pick')); return; }
    if ((el = t.closest('[data-peak-example]'))) {
      var parts = el.getAttribute('data-peak-example').split('|');
      if ($('v2PeakHigh')) $('v2PeakHigh').value = parts[0];
      if ($('v2PeakNow')) $('v2PeakNow').value = parts[1];
      V2.peak = { high: Number(parts[0]), now: Number(parts[1]) }; saveV2(); updatePeakOutput(); return;
    }
    if ((el = t.closest('[data-complex-edit]'))) { editComplex(el.getAttribute('data-complex-edit')); return; }
    if ((el = t.closest('[data-complex-del]'))) { deleteComplex(el.getAttribute('data-complex-del')); return; }
    if ((el = t.closest('[data-complex-save]'))) { saveComplex(); return; }
    if ((el = t.closest('[data-complex-cancel]'))) { clearComplexForm(); return; }
    if ((el = t.closest('[data-v2-action]'))) { handleV2Action(el.getAttribute('data-v2-action')); return; }
    if ((el = t.closest('[data-csv-reset]'))) { resetCsvTarget(el.getAttribute('data-csv-reset')); return; }
  }

  function onInputDoc(e) {
    if (!V2 || !ready) return;
    var t = e.target; if (!t || !t.matches) return;
    var M;
    if (t.matches('[data-pop-i]')) {
      M = getModel(); if (!M) return;
      if (!V2.popEdits[M.id]) V2.popEdits[M.id] = M.net.slice();
      var i = Number(t.getAttribute('data-pop-i')), v = Number(t.value);
      V2.popEdits[M.id][i] = (t.value === '' || !isFinite(v)) ? 0 : Math.round(v);
      saveV2(); updateMarketOutputs(); updateIntegration();
      return;
    }
    if (t.matches('[data-sup-d]') || t.matches('[data-sup-s]')) {
      M = getModel(); if (!M) return;
      if (!V2.supplyEdits[M.id]) V2.supplyEdits[M.id] = { d: M.demand.slice(), s: M.supply.slice() };
      var isD = t.matches('[data-sup-d]');
      var y = Number(t.getAttribute(isD ? 'data-sup-d' : 'data-sup-s')), vv = Math.max(0, Math.round(Number(t.value) || 0));
      if (isD) V2.supplyEdits[M.id].d[y] = vv; else V2.supplyEdits[M.id].s[y] = vv;
      saveV2(); updateMarketOutputs(); updateIntegration();
      return;
    }
    if (t.id === 'v2GapMarket' || t.id === 'v2GapJeonse') {
      M = getModel(); if (!M) return;
      var mv = Number($('v2GapMarket').value), jv = Number($('v2GapJeonse').value);
      if (!isFinite(mv) || mv <= 0) mv = M.reg.market; if (!isFinite(jv) || jv < 0) jv = 0;
      V2.gapEdits[M.id] = { market: Math.round(mv), jeonse: Math.round(jv) };
      saveV2(); updateListingOutputs(); updateIntegration();
      return;
    }
    if (t.id === 'v2PeakHigh' || t.id === 'v2PeakNow') {
      var hi = Number($('v2PeakHigh').value), nw = Number($('v2PeakNow').value);
      V2.peak = { high: isFinite(hi) && hi > 0 ? hi : null, now: isFinite(nw) && nw > 0 ? nw : null };
      saveV2(); updatePeakOutput(); return;
    }
    if (t.matches('[data-macro]')) {
      var key = t.getAttribute('data-macro'), val = Number(t.value);
      if (isFinite(val)) {
        V2.macro[key] = clamp(val, Number(t.min), Number(t.max)); saveV2();
        var num = document.querySelector('[data-macro-num="' + key + '"]'); if (num && document.activeElement !== num) num.value = V2.macro[key];
        updateAiOutputs(); updateIntegration();
      }
      return;
    }
    if (t.matches('[data-macro-num]')) {
      var key2 = t.getAttribute('data-macro-num'), val2 = Number(t.value);
      if (t.value !== '' && isFinite(val2)) {
        V2.macro[key2] = clamp(val2, Number(t.min), Number(t.max)); saveV2();
        var rng = document.querySelector('[data-macro="' + key2 + '"]'); if (rng) rng.value = V2.macro[key2];
        updateAiOutputs(); updateIntegration();
      }
      return;
    }
    if (t.matches('[data-loc]')) {
      M = getModel(); if (!M) return;
      if (!V2.locEdits[M.id]) V2.locEdits[M.id] = M.loc.slice();
      var li = Number(t.getAttribute('data-loc'));
      V2.locEdits[M.id][li] = clamp(Math.round(Number(t.value) || 0), 0, 100);
      saveV2(); updateAiOutputs(); updateIntegration();
      return;
    }
  }

  function onChangeDoc(e) {
    if (!V2 || !ready) return;
    var t = e.target; if (!t || !t.matches || !t.matches('[data-check-i]')) return;
    var M = getModel(); if (!M) return;
    if (!V2.checklist[M.id]) V2.checklist[M.id] = {};
    var i = Number(t.getAttribute('data-check-i'));
    V2.checklist[M.id]['i' + i] = !!t.checked;
    saveV2(); updateListingOutputs();
  }

  var delegatesAttached = false;
  function attachDelegates() {
    if (delegatesAttached) return; delegatesAttached = true;
    document.addEventListener('click', onClickDoc);
    document.addEventListener('input', onInputDoc);
    document.addEventListener('change', onChangeDoc);
  }

  /* ============================================================
     J. A4 고객 브리핑 리포트 — v2.0 추가 섹션 (기존 buildReportBody가 호출)
     ============================================================ */
  function reportHtml(no) {
    if (!V2 || !getApi()) return '';
    var M = getModel(); if (!M) return '';
    var h = '', dir = directionInfo(M.bias);
    h += '<h2>' + no + '. 올인원 부동산 빅데이터 요약 — 시장강도 · 공급률 · 매물/갭 · AI 투자점수 · 특별 찬스</h2>';
    h += '<p class="rpt-sub">부동산 가격 레이더 v2.0 (구 부동산 시세 예보) · ' + esc(M.displayName) + ' · ' + esc(M.ptype.name) + ' 전용 가중치 · 예시·추정 참고 프로파일(실측 아님)</p>';
    h += '<div class="rpt-kpis">' +
      '<div class="rpt-kpi"><small>시장강도 (매매 / 전세)</small><strong>' + sgn(M.sale) + ' / ' + sgn(M.jeonse) + '</strong></div>' +
      '<div class="rpt-kpi"><small>3개년 공급률 (수요 대비 입주)</small><strong>' + M.supplyRatio + '% · ' + supplyBadgeLabel(M.supplyRatio) + '</strong></div>' +
      '<div class="rpt-kpi"><small>12개월 순이동</small><strong>' + sgn(M.net12) + '명</strong></div>' +
      '<div class="rpt-kpi"><small>AI 종합 투자점수</small><strong>' + M.aiScore + '점 · ' + M.grade + '등급</strong></div></div>';
    var pr12 = probsFromBias(M.bias, 12);
    h += '<p class="rpt-sub"><b>통합 예측:</b> ' + dir.arrow + ' ' + dir.label + ' (종합 점수 ' + (M.bias > 0 ? '+' : '') + M.bias + ' / ±100) · 12개월 기대 중심 ' + pct(M.d12) + ' · 24개월 ' + pct(M.d24) + ' · 12개월 확률 상승 ' + pr12[0] + '% · 보합 ' + pr12[1] + '% · 하락 ' + pr12[2] + '%' + (V2.auction.applied ? ' · ⚖️ ' + esc(V2.auction.caseNo) + ' ' + esc(M.ptype.name) + ' 적용' : '') + '</p>';
    h += '<table><thead><tr><th>핵심 지표</th><th>값</th><th>해석</th></tr></thead><tbody>' +
      '<tr><td>매물 증감률 (최근 3개월 평균)</td><td>' + pct(M.avgListing3) + '</td><td>' + listingVerdict(M.avgListing3).label + ' — ' + listingVerdict(M.avgListing3).desc + '</td></tr>' +
      '<tr><td>KB 매매 / 전세 지수 변동률 (3개월 평균)</td><td>' + pct(M.avgKb3) + ' / ' + pct(mean(M.kbJeonse.slice(-3))) + '</td><td>전세가율 ' + M.jeonseRatio.toFixed(1) + '% (' + (M.jeonseRatio >= 80 ? '위험' : M.jeonseRatio >= 70 ? '주의' : '양호') + ')</td></tr>' +
      '<tr><td>갭투자 (매매 − 전세)</td><td>' + fmtManWon(M.gapMarket - M.gapJeonse) + ' (' + (M.gapMarket > 0 ? ((M.gapMarket - M.gapJeonse) / M.gapMarket * 100).toFixed(1) : '0.0') + '%)</td><td>매매가 ' + fmtManWon(M.gapMarket) + ' · 전세가 ' + fmtManWon(M.gapJeonse) + '</td></tr>' +
      '<tr><td>거시지표</td><td>기준금리 ' + M.macro.rate + '% · M2 ' + M.macro.m2 + '% · CSI ' + M.macro.csi + ' · 매수우위 ' + M.macro.buy + '</td><td>거시 점수 ' + M.macroScore + ' / 100</td></tr>' +
      '<tr><td>5대 입지 점수</td><td>학군 ' + Math.round(M.loc[0]) + ' · 직장 ' + Math.round(M.loc[1]) + ' · 교통 ' + Math.round(M.loc[2]) + ' · 환경 ' + Math.round(M.loc[3]) + ' · 학령인구 ' + Math.round(M.loc[4]) + '</td><td>' + esc(M.ptype.name) + ' 가중 평균 ' + M.locAvg.toFixed(1) + '점</td></tr>' +
      '<tr><td>특별 찬스 (개발호재)</td><td>' + M.chanceSignal + ' / 100</td><td>' + CHANCES.map(function (c) { var v = (V2.chances[M.id] || {})[c.key] || 'unknown'; return esc(c.title.split('(')[0]) + ': ' + (v === 'yes' ? '예' : v === 'no' ? '아니오' : '모름'); }).join(' · ') + '</td></tr>' +
    '</tbody></table>';
    if (V2.auction.applied && M.auInfo && M.auInfo.discount != null) {
      h += '<p class="rpt-sub"><b>⚖️ 경매 물건 ' + esc(V2.auction.caseNo) + ' (' + esc(M.ptype.name) + '):</b> 감정가 ' + fmtManWon(M.auInfo.ap) + ' · 최저가 ' + fmtManWon(M.auInfo.mb) + ' · 할인율 ' + M.auInfo.discount.toFixed(1) + '% · 안전마진 ' + pct(M.auInfo.safety) + '</p>';
      if (M.auInfo.rets) h += '<table><thead><tr><th>기간</th><th>1년</th><th>3년</th><th>5년</th><th>10년</th></tr></thead><tbody><tr><td>기대 수익률 (최저가 기준, 중심)</td>' + M.auInfo.rets.map(function (r) { return '<td>' + pct(r.ret) + '</td>'; }).join('') + '</tr></tbody></table>';
    }
    var cx = V2.complexes || [];
    if (cx.length) {
      h += '<p class="rpt-sub"><b>단지 비교표</b> (' + cx.length + '곳 · 사용자 입력)</p><table><thead><tr><th>단지명</th><th>세대수</th><th>연식</th><th>평당가(만원)</th><th>전세가율</th><th>학군</th><th>메모</th></tr></thead><tbody>';
      cx.forEach(function (c) { h += '<tr><td>' + esc(c.name) + '</td><td>' + fmtNum(c.households) + '</td><td>' + c.age + '년</td><td>' + fmtNum(c.ppp) + '</td><td>' + c.jr + '%</td><td>' + esc(c.school) + '</td><td>' + esc(c.memo) + '</td></tr>'; });
      h += '</tbody></table>';
    }
    h += '<div class="rpt-box"><b>정직한 한계 고지</b><br>· 위 v2.0 요약의 내장 수치는 예시·추정 참고 프로파일이며 실측 통계가 아닙니다. · AI 종합 투자점수는 공개된 규칙 기반 가중 점수로 투자 자문이 아닙니다. · 경매 사건번호는 실시간 자동 조회하지 않으며 대법원 법원경매정보(courtauction.go.kr) 원문 확인 후 감정가·최저가를 직접 입력해야 합니다. · 실제 투자·계약 판단 전 국토교통부 실거래가·한국부동산원 R-ONE·KOSIS·한국은행 ECOS·KB부동산 원문을 확인하세요.</div>';
    return h;
  }

  /* ============================================================
     K. 초기화
     ============================================================ */
  function initV2() {
    if (ready) return;
    if (!window.__SISEFORECAST__) return;
    loadV2();
    buildTopSearch();
    buildIntegration();
    buildCsvBody();
    attachDelegates();
    document.addEventListener('eo:statechange', onStateChange);
    refreshTopSearchDynamic();
    updateIntegration();
    ready = true;
    var st = getState();
    if (st && DETAIL_TABS.indexOf(st.tab) >= 0) showDetailTab(st.tab);
  }

  window.EOV2 = {
    tabs: V2_TABS,
    refreshLock: function () {
      updateIntegration();
      var st = getState();
      if (st && DETAIL_TABS.indexOf(st.tab) >= 0) showDetailTab(st.tab);
      if (window.EstateGate && window.EstateGate.applyAuctionLock) window.EstateGate.applyAuctionLock();
    },
    guideLectures: GUIDE_LECTURES,
    reportHtml: function (no) { return (typeof reportHtml === 'function') ? reportHtml(no) : ''; },
    getModel: function () { return getModel(); },
    state: function () { return V2 ? JSON.parse(JSON.stringify(V2)) : null; },
    save: saveV2
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initV2);
  else initV2();
})();
