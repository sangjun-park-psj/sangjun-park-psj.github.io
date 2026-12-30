/* ============================================================
   임야 대박나기 — app.js
   - 탭 1: 저가 임야 알짜 레이더 (실매물 24건 · 필터·정렬·상세·선정근거·서류체크)
   - 탭 2: 임야 지목변경·개발 판독기 (+ 전·답·과수원 모듈, 대체산림자원조성비, 660㎡ 특례,
           핵심 함정, 2027 그린벨트, 산지연금형 사유림매수 적합도 판독기)
   - 탭 3: 12대 수익 아이템 비교표·상세카드(타임라인)·수익 간이 계산기·공식 플랫폼 허브
   - 탭 4: 지목변경 6단계 로드맵·5단계 수익 실현 절차·실패 TOP 6·법률 고지
   ============================================================ */
(function () {
  'use strict';

  var DATA = window.FOREST_DATA || { meta: {}, items: [] };
  var ITEMS = DATA.items || [];
  var META = DATA.meta || {};

  /* ---------------- 기본 유틸 ---------------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function num(n) { return Number(n || 0).toLocaleString('ko-KR'); }
  function man(n) { // 원 → 만원/억 요약
    n = Number(n || 0);
    if (n >= 100000000) return (n / 100000000).toFixed(n % 100000000 === 0 ? 0 : 2) + '억 원';
    if (n >= 10000) return Math.round(n / 10000).toLocaleString('ko-KR') + '만 원';
    return num(n) + '원';
  }
  var toastTimer = null;
  function toast(msg) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2400);
  }

  /* ---------------- 탭 전환 ---------------- */
  var TABS = [
    { tab: 'tabRadar', view: 'viewRadar', hash: '#radar' },
    { tab: 'tabAnalyzer', view: 'viewAnalyzer', hash: '#analyzer' },
    { tab: 'tabStrategies', view: 'viewStrategies', hash: '#strategies' },
    { tab: 'tabRoadmap', view: 'viewRoadmap', hash: '#roadmap' },
    { tab: 'tabLectures', view: 'viewLectures', hash: '#lectures' }
  ];
  function showTab(which) {
    TABS.forEach(function (t) {
      var is = (t.view === which);
      var tb = $('#' + t.tab), vw = $('#' + t.view);
      if (tb) { tb.classList.toggle('is-active', is); tb.setAttribute('aria-selected', is ? 'true' : 'false'); }
      if (vw) vw.classList.toggle('is-active', is);
    });
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
  }
  function applyHash() {
    var h = (location.hash || '').toLowerCase();
    if (h === '#analyzer' || h === '#pensionchecker') showTab('viewAnalyzer');
    else if (h === '#strategies' || h === '#profitcalc' || h === '#platformhub') showTab('viewStrategies');
    else if (h === '#roadmap') showTab('viewRoadmap');
    else if (h === '#lectures') showTab('viewLectures');
    else showTab('viewRadar');
    if (h === '#pensionchecker') { var el = $('#pensionChecker'); if (el) el.scrollIntoView({ behavior: 'smooth' }); }
    if (h === '#profitcalc') { var e2 = $('#profitCalc'); if (e2) e2.scrollIntoView({ behavior: 'smooth' }); }
    if (h === '#platformhub') { var e3 = $('#platformHub'); if (e3) e3.scrollIntoView({ behavior: 'smooth' }); }
  }

  /* ============================================================
     12대 수익 아이템 데이터 (제도 기준 참고·추정치)
     ============================================================ */
  var STRATEGIES = [
    {
      id: 'farmland', num: 1, emoji: '🌾', name: '전·답·과수원 지목변경(개간 → 농사·귀농·농지연금)',
      timing: '중기(2~5년)', timingDetail: '개간·산지전용 허가 후 조성·지목변경 1~2년, 첫 수확·농업직불금 수령 2~3년(과수원은 4~5년). 추정치.',
      sanji: '준보전산지 유리 · 임업용·공익용은 허가 제한 확인',
      cost: '대체산림자원조성비(준보전 8,340원/㎡+공시지가 1/1000) · 개간·성토·측량비 · 복구비 예치',
      revenue: '농작물 판매 · 농지 임대(연 단위) · 전환 후 농지연금·농업직불금 연계',
      difficulty: '중(산지전용허가 또는 신고 + 지목변경)',
      agency: '관할 시·군·구 산림부서(산지전용) · 지적부서(지목변경) · 한국농어촌공사(농지연금) · 읍면동(농업경영정보)',
      summary: '임야를 산지전용허가(또는 신고)로 개간해 전·답·과수원으로 지목을 바꾸는 가장 기본적인 임야 수익화 루트. 전환 후 농지로 인정되면 농지연금·농업직불금·농지 임대와 연결됩니다. 경사도(일반 25° 이하)·입목축적(시군 평균 150% 이하)이 핵심 기준이며, 660㎡(200평) 미만 소규모 특례는 경사도·입목축적 기준을 제외하지만 고의 분할은 금지됩니다.',
      law: '「산지관리법」 산지전용허가·신고, 「농지법」 농지전용·농지취득자격, 「공간정보의 구축 및 관리 등에 관한 법률」 지목변경. 실제 기준은 지자체 조례·용도지역에 따름.',
      steps: [
        { n: '1단계', name: '매입·사전검증', docs: '등기부등본·토지이용계획확인서(토지이음)·산지정보시스템 산지구분·지적도·현황사진', period: '2~4주(추정)', risk: '맹지·지분·분묘·보전산지 여부를 확인하지 않으면 이후 허가 단계에서 탈락.' },
        { n: '2단계', name: '권리·공법·인허가', docs: '산지전용허가 신청서(또는 신고서), 사업계획서·배치도·구적도, 토지소유자 동의·농지취득자격증명(해당 시) — 시·군·구 산림부서', period: '2~6개월(추정)', risk: '평균경사도·입목축적 초과, 보전산지 허용행위 제한, 도로 미접(맹지)·현황도로 불인정.' },
        { n: '3단계', name: '조성·경영·이행', docs: '복구설계서 승인·복구비 예치, 대체산림자원조성비 납부, 개간·성토·배수·진입로 조성', period: '3~12개월(추정)', risk: '조성비·복구비를 초기비용으로 놓치기 쉬움. 무허가 선(先)개간은 원상복구·과태료 대상.' },
        { n: '4단계', name: '첫 현금화·수익 개시', docs: '준공검사 신청 → 지목변경 신청·등기, 농업경영체 등록, (선택) 농지연금 가입 상담', period: '준공·지목변경 1~3개월 후 첫 수확·직불금(중기)', risk: '지목변경 전에는 농지로 인정받기 어려워 농지연금·직불금 연계 불가. 실제 경작·농업경영체 요건 확인.' },
        { n: '5단계', name: '장기 운용·매도·출구', docs: '농지 임대차·직불금 유지, 5년 내 용도변경 제한 확인, 매도·농지연금·증여 검토', period: '3~10년+', risk: '5년 내 다른 용도로 변경 시 승인 제한·부담금 재산정 소지. 농지연금은 연령·면적·가격 요건 별도.' }
      ]
    },
    {
      id: 'develop', num: 2, emoji: '🏡', name: '대지·근생·전원주택·카페 지목변경',
      timing: '중기(1~3년)', timingDetail: '허가·개발행위 6개월~1년, 공사·준공·지목변경·등기 1~2년. 추정치.',
      sanji: '준보전산지(계획관리지역 등) 유리 · 보전산지 제한적',
      cost: '대체산림자원조성비 · 개발행위허가·설계·토목·건축비 · 복구비·기반시설 분담금',
      revenue: '건축·임대·매각 차익 · 카페·숙박 등 사업 수익',
      difficulty: '상(산지전용허가 + 개발행위허가 + 건축 인허가)',
      agency: '시·군·구 산림부서·도시계획·건축부서 · 토지이음 · 산지정보시스템',
      summary: '준보전산지·계획관리지역·자연녹지 등 개발 여지가 있는 임야를 대지·근생·전원주택·카페 부지로 전환하는 전략. 조건이 가장 까다롭지만 자산 가치 상승 폭도 큽니다. 도로 접면(지목상 도로 우선), 경사도, 용도지역·지구, 상수원·문화재·군사시설 등 중첩 규제를 먼저 확인해야 합니다.',
      law: '「산지관리법」 산지전용허가, 「국토의 계획 및 이용에 관한 법률」 용도지역·개발행위허가, 「건축법」 건축허가. 지자체 조례가 기준을 좌우함.',
      steps: [
        { n: '1단계', name: '매입·사전검증', docs: '토지이음 용도지역·지구·도로·개발행위허가 기준, 등기부·지적도·현황사진', period: '2~4주(추정)', risk: '맹지·보전산지·그린벨트·문화재보호구역 등 개발 불가 요소를 놓침.' },
        { n: '2단계', name: '권리·공법·인허가', docs: '산지전용허가 → 개발행위허가 → 건축허가(용도별), 배치·경관·교통·재해 영향 검토 — 시·군·구', period: '6개월~1년(추정)', risk: '경사도·입목축적 기준, 도로 미접(맹지), 상수원·배출시설 제한, 주민·조례 조건.' },
        { n: '3단계', name: '조성·경영·이행', docs: '복구설계·복구비, 대체산림자원조성비, 토목·기반시설·건축 공사', period: '1~2년(추정)', risk: '공사비·자재비·복구비 초과, 공정 지연.' },
        { n: '4단계', name: '첫 현금화·수익 개시', docs: '준공검사·사용승인 → 지목변경 등기 → 사업 개시(카페·임대 등)', period: '준공 후 즉시~1년(중기)', risk: '임대·사업 수요는 입지에 달렸고, 허가받은 용도 외 사용 불가.' },
        { n: '5단계', name: '장기 운용·매도·출구', docs: '운영·임대차, 매각·증여, 5년 내 용도변경 제한 확인', period: '3~10년+', risk: '부동산 경기·금리·지자체 규제 변화.' }
      ]
    },
    {
      id: 'pension', num: 3, emoji: '🏦', name: '산지연금형 사유림매수 (산림청 공고 요건 — 매달 연금형 수령)',
      timing: '중기(계약 시 선지급 + 10년 월지급)', timingDetail: '매도승낙서 접수 → 심사·현지확인 → 감정평가 → 계약 시 1회차(매매대금 40% 이내) 지급, 잔여 대금은 10년(120개월) 월 1회 원리금 균등 지급. 공고 기준·추정.',
      sanji: '임업용·공익용 보전산지(산림경영임지·산림공익임지) 중심 · 준보전은 원칙 대상 아님',
      cost: '매도승낙서 제출·측량·서류비 정도(매도자 부담 크지 않음) · 감정평가 2인 평균',
      revenue: '매매대금(감정평가액) 40% 이내 선지급 + 10년 월 지급금(이자 2.0%·지가상승률 2.85% 반영)',
      difficulty: '중~상(요건·현지 심사, 기준단가·예산에 따라 매수 여부 결정)',
      agency: '산림 소재지 관할 지방산림청 국유림관리소(전국 27개소) · 산림청 누리집 공고',
      summary: '국가(산림청)가 개인 산림을 매입하고 매매대금을 10년(120개월)간 연금처럼 월 단위로 지급하는 제도(2026년 공고: 분할지급형). 매매대금의 40% 이내를 1회차에 우선 지급하고, 잔여 대금은 10년간 매월 원리금 균등 지급하며 이자(2.0%)·지가상승보상(2.85%)이 가산됩니다. 매수가격은 감정평가업자 2인(허가구역 3인) 평가액의 산술평균으로 결정됩니다. "매수 확정"이 아니라 공고 요건 확인·현지 심사 대상입니다.',
      law: '「국유림의 경영 및 관리에 관한 법률」 제18조·시행령 제12조, 「산림청 소관 국유재산관리규정」 제15조. 2026년도 공·사유림 매수계획 공고(산림청 공고 제2026-25호 등).',
      steps: [
        { n: '1단계', name: '매입·사전검증', docs: '산지정보시스템 산지구분·임상도, 토지이음, 등기부(저당·지상권·입목등기), 국유림 연접·거리 확인', period: '2~4주(추정)', risk: '저당권·지상권 등 사권, 입목등기, 5인 이상 공유·법인 소유, 최근 1년 소유권 변동은 매수 불가 사유.' },
        { n: '2단계', name: '권리·공법·인허가', docs: '매도승낙서 + 등기사항전부증명서·지적도·산림경영계획(해당 시) → 관할 국유림관리소 접수(연중)', period: '접수 후 서류검토·현지확인 1~3개월(추정)', risk: '국유림 거리별 최소면적(1km 내 1ha·1.5km 내 2ha·2km 내 3ha·2km 이상 5ha), 평균경사도 30° 이하, 암석·석력지 5% 이하.' },
        { n: '3단계', name: '조성·경영·이행', docs: '매수 결정 통보 → 매매 협의 → 감정평가 의뢰 → 매매 가격 결정 → 계약(약정)', period: '2~6개월(추정)', risk: '기준단가 초과·예산 소진·현지 요건 미달 시 매수 불가. 공원구역·국가지정문화유산구역은 매수 불가.' },
        { n: '4단계', name: '첫 현금화·수익 개시', docs: '소유권 이전 + 1회차 대금(매매대금 40% 이내) 계좌 입금 → 2~120회차 월 지급', period: '계약·이전 즉시 선지급, 이후 매월(120회)', risk: '실제 월지급액은 산림청 금액산정프로그램 결과. 매도자는 제도 안내·참여 동의 절차 필요.' },
        { n: '5단계', name: '장기 운용·매도·출구', docs: '10년간 연금 수령(지가상승보상 반영), 토지 소유권은 국가로 이전', period: '10년(120개월)', risk: '중도 해지·변경은 계약·약정서 기준. 정책·예산 변경 가능.' }
      ]
    },
    {
      id: 'carbon', num: 4, emoji: '🌍', name: '산림탄소상쇄제도 · 탄소배출권 수익',
      timing: '장기(3~10년+)', timingDetail: '등록 후 사업 실행·모니터링 2~5년 → 검증 → 산림청 인증 후 거래(거래형). 첫 현금화까지 수년 소요. 추정치.',
      sanji: '산림경영(임업용 포함)·신규조림·산지전용 억제 등 유형별 요건',
      cost: '사업계획서·모니터링·검증 비용(거래형) · 자발적 시장 거래비용',
      revenue: '산림탄소흡수량 인증(거래형: 자발적 탄소시장 거래 / 비거래형: 홍보 등) — 시장가·거래량 변동',
      difficulty: '상(타당성 검토·등록·모니터링·검증 절차)',
      agency: '한국임업진흥원 산림탄소센터(carbonoffset.forest.go.kr) · 산림청',
      summary: '기업·산주·지자체가 조림·재조림·산림경영·목제품 이용·산림바이오매스 에너지 이용·산지전용 억제 등으로 확보한 탄소흡수량을 정부가 인증하는 제도. 거래형은 등록부 등록 후 자발적 탄소시장에서 거래할 수 있고, 비거래형은 검증 절차를 생략하고 기업 홍보 등 거래 외 목적에 사용합니다. 임야에서 현실적으로 수익화하려면 규모·기간·검증비용을 감안해야 하며, "탄소로 큰 수익"이라는 기대는 경계해야 합니다.',
      law: '「탄소흡수원 유지 및 증진에 관한 법률」 제19조·제27조, 사회공헌형 산림탄소상쇄 운영표준(산림청 고시).',
      steps: [
        { n: '1단계', name: '매입·사전검증', docs: '산림경영계획·산림인증 여부, 산지구분·임상도, 토지 소유권·면적 확인', period: '1~2개월(추정)', risk: '거래형 산림경영은 산림경영계획·산림인증이 있어야 하고, 신규조림은 대상지 요건(과거 50년 비산림 등) 확인.' },
        { n: '2단계', name: '권리·공법·인허가', docs: '사업계획서 → 산림탄소센터 타당성 검토·등록 (사회공헌형 등록 민원, 처리기간 약 30일)', period: '1~3개월(추정)', risk: '타당성 부적합·보완 요구. 산지전용 억제는 비거래형만 인정.' },
        { n: '3단계', name: '조성·경영·이행', docs: '조림·숲가꾸기·벌기령 연장 등 사업 실행, 모니터링 보고서 작성(2~5년 주기)', period: '2~5년(추정)', risk: '모니터링·검증 비용 누적, 산불·병해충 리스크.' },
        { n: '4단계', name: '첫 현금화·수익 개시', docs: '검증기관 검증 → 산림탄소센터 인증보고서 → 산림청 인증 → (거래형) 등록부 등록·거래', period: '인증 후 1년 이내 거래(장기 3~10년+)', risk: '실제 거래 단가·수요는 시장 변동. 인증 물량이 소규모면 수익이 비용에 미달할 수 있음.' },
        { n: '5단계', name: '장기 운용·매도·출구', docs: '반복 인증·거래, 산림경영 지속, 토지 매각 시 사업 승계 여부 확인', period: '10년+', risk: '제도·시장 변동, 거래 상대방 부재.' }
      ]
    },
    {
      id: 'subsidy', num: 5, emoji: '🧾', name: '임업·산림 공익직불금 (임산물생산업·육림업)',
      timing: '중기(1~3년)', timingDetail: '농업·임업경영체 등록 후 매년 신청, 요건 충족 뒤 1~2년차부터 지급. 추정치.',
      sanji: '임업용산지·농림지역 임야, 산림경영이 가능한 산림',
      cost: '경영체 등록·실경영 증빙, 최소 면적 0.1ha(임산물생산업) 등 요건',
      revenue: '임업·산림 공익직불금(소농·면적·육림업 등 유형별 단가) — 단가·예산은 공고 기준',
      difficulty: '중(등록·준수사항 이행·연 1회 신청)',
      agency: '읍·면·동 산업팀 / 국립농산물품질관리원(농업경영체) · 임업-in(pay.fbo.or.kr) · 산림청',
      summary: '임산물생산업(두릅·표고·더덕 등)과 육림업(조림·숲가꾸기 등)을 일정 면적 이상 실제 경영하는 임업인에게 지급하는 공익직불금. 면적·경영요건(임산물생산업 0.1ha 이상 2ha 이하, 육림업 10ha 이하 등으로 안내되는 유형별 기준)을 충족해야 하고, 준수사항을 이행해야 합니다. 정확한 단가·요건은 연도별 공고문과 임업-in에서 확인하세요.',
      law: '「임업·산림 공익직불금 관리에 관한 법률」 및 연도별 시행지침(농림축산식품부·산림청).',
      steps: [
        { n: '1단계', name: '매입·사전검증', docs: '산지구분·지목·면적, 현장 경영 상태(임산물 식재·임목), 경영체 등록 가능 여부', period: '2~4주(추정)', risk: '실제 경영하지 않으면 지급 대상 아님. 공유·지분은 면적 산정 제한.' },
        { n: '2단계', name: '권리·공법·인허가', docs: '농업·임업경영체 등록(국립농산물품질관리원), 임업경영 현황 신고 — 읍면동·산림부서', period: '1~2개월(추정)', risk: '면적 요건(0.1ha 이상 등) 미달, 이행 점검에서 탈락.' },
        { n: '3단계', name: '조성·경영·이행', docs: '임산물 식재·숲가꾸기 등 실경영, 준수사항(교육 이수·기장 등) 이행', period: '1~2년(추정)', risk: '준수사항 미이행 시 감액·환수.' },
        { n: '4단계', name: '첫 현금화·수익 개시', docs: '매년 정기 신청(보통 상반기) → 심사 → 지급', period: '신청 후 수개월(중기 1~3년)', risk: '연 1회 신청기간을 놓치면 그해 지급 불가. 단가·예산은 매년 변동.' },
        { n: '5단계', name: '장기 운용·매도·출구', docs: '매년 신청·실경영 유지, 임산물 매출·산림경영과 병행', period: '3~10년+', risk: '제도 변경·면적 기준 변경 가능.' }
      ]
    },
    {
      id: 'crops', num: 6, emoji: '🍄', name: '고소득 임산물 재배 (산양삼·더덕·표고버섯·두릅·호두·밤)',
      timing: '단기~중기(1~5년)', timingDetail: '표고·더릅·더덕 등 단기 임산물 1~3년, 호두·밤·산양삼 등은 5~10년+. 추정치.',
      sanji: '농림지역·임업용산지 임야 (그늘·배수·표고 조건)',
      cost: '종묘·식재·관리·시설(관수·차광·저장) 비용 · 산림소득 보조사업 활용 가능',
      revenue: '임산물 판매 수익(수확량×시장가) — 기후·병충해·시장가격 변동',
      difficulty: '중(재배기술·판로·산림소득 사업 신청)',
      agency: '산림조합·산림청 산림소득 보조사업(지자체 산림부서) · 임업-in',
      summary: '임야의 그늘·배수·표고를 활용해 표고버섯·더덕·두릅·산양삼·호두·밤 등 고소득 임산물을 재배하는 전략. 초기 식재 후 1~3년 내 수확 가능한 품목부터 5~10년 이상 걸리는 품목까지 다양하며, 산림소득 보조사업(지자체 공모)으로 시설·종묘비를 일부 지원받을 수 있습니다. 수확량·가격은 기후·병해·시장에 따라 크게 달라집니다.',
      law: '「산림자원의 조성 및 관리에 관한 법률」, 「산지관리법」(임산물 재배 관련 산지전용·임업용산지 허용행위), 지자체 산림소득사업 지침.',
      steps: [
        { n: '1단계', name: '매입·사전검증', docs: '임상도·토양·배수·표고·일조, 산지구분, 인근 재배 농가·임산물 시세 조사', period: '2~4주(추정)', risk: '품목별 적지(고도·토심·배수)를 무시하면 수확 실패.' },
        { n: '2단계', name: '권리·공법·인허가', docs: '산지전용허가·신고(시설 필요 시), 산림소득 보조사업 신청(지자체 공모) — 산림부서', period: '1~3개월(추정)', risk: '보전산지 허용행위 제한, 시설 설치 시 별도 허가.' },
        { n: '3단계', name: '조성·경영·이행', docs: '종묘 식재·종균 접종·관수·차광·병해충 관리, 이력 관리', period: '1~3년(추정)', risk: '가뭄·병해·야생동물 피해, 관리 노동력.' },
        { n: '4단계', name: '첫 현금화·수익 개시', docs: '수확·출하(계약재배·직거래·온라인), 필요 시 임산물 원산지·이력 표시', period: '단기 1~3년 / 중기 3~5년(추정)', risk: '가격 폭락·수확량 변동. 판로 확보가 관건.' },
        { n: '5단계', name: '장기 운용·매도·출구', docs: '재배 규모 확장·가공·체험 연계, 임업직불금·산림경영과 병행', period: '5~10년+', risk: '품목 전환·기후 변화.' }
      ]
    },
    {
      id: 'stay', num: 7, emoji: '🏕️', name: '산촌체류형 쉼터 · 숲속야영장 · 치유의 숲 · 관광농원',
      timing: '단기~중기(1~3년)', timingDetail: '야영장·쉼터는 허가·조성 후 6개월~1년 내 운영 개시 가능, 관광농원·치유의 숲은 2~3년+. 추정치.',
      sanji: '농림지역·계획관리지역·준보전산지 (도로 접·접근성 중요)',
      cost: '산지전용허가·조성비·기반시설·숙박·위생시설 · 복구비',
      revenue: '이용료·숙박·체험 프로그램 수익(계절·입지 영향 큼)',
      difficulty: '중~상(산지전용허가 + 야영장업 등록/관광농원 등)',
      agency: '시·군·구 산림부서·관광부서 · 산지정보시스템 · 농촌진흥청(관광농원)',
      summary: '임야·산촌 경관을 활용한 체류·체험 수익화. 산촌체류형 쉼터(2024년 제도 도입 — 농림지역·농촌 등 일정 요건, 지자체별 조건 상이), 숲속야영장(자연휴양림·산림복지시설 유형), 치유의 숲, 관광농원 등이 있습니다. 도로 접면·접근성·수요(도시 거리)가 성패를 가르며, 산지전용허가와 시설별 인허가가 필요합니다. 구체 요건은 지자체·산림청 안내 확인이 필수입니다.',
      law: '「산지관리법」 산지전용허가, 「관광진흥법」(관광농원·야영장업), 「산림문화·휴양에 관한 법률」(자연휴양림·치유의 숲), 산촌체류형 쉼터 관련 지침.',
      steps: [
        { n: '1단계', name: '매입·사전검증', docs: '도로 접면·거리·경관·수요(도시 접근성), 용도지역·지구, 상수·배수, 지자체 산촌체류형 쉼터 시행 여부', period: '2~4주(추정)', risk: '맹지·보전산지·그린벨트는 사실상 불가. 수요 없는 입지는 운영 실패.' },
        { n: '2단계', name: '권리·공법·인허가', docs: '산지전용허가(목적별 기준), 야영장업 등록·관광농원 허가 등 — 시·군·구 산림·관광부서', period: '6개월~1년(추정)', risk: '경사도·입목축적·도로·하수 처리 기준, 지자체 조례·주민 민원.' },
        { n: '3단계', name: '조성·경영·이행', docs: '복구설계·조성비·복구비, 기반시설(진입로·전기·상수·화장실)·시설물 설치', period: '6개월~1년(추정)', risk: '공사비 초과, 재해(산사태·호우) 리스크.' },
        { n: '4단계', name: '첫 현금화·수익 개시', docs: '준공·등록 후 운영 개시(예약·플랫폼 등록), 요금·안전기준 준수', period: '조성 후 6개월~1년 내 운영(단기~중기)', risk: '계절성·객단가·점유율 변동. 운영 인력·안전관리 부담.' },
        { n: '5단계', name: '장기 운용·매도·출구', docs: '운영 실적 축적·확장, 사업·부지 매각, 운영 위탁', period: '3~10년+', risk: '지역 관광정책·경기 변동.' }
      ]
    },
    {
      id: 'warehouse', num: 8, emoji: '🏚️', name: '농림어업인 창고·임업용 창고 (대체산림자원조성비 면제 신고)',
      timing: '단기(6개월~1년)', timingDetail: '산지전용신고·허가 후 창고 시설 설치까지 6개월~1년. 추정치.',
      sanji: '준보전산지·농림지역 임야 (농림어업인 직접 사용 요건)',
      cost: '창고 건축비·부지 조성비 · 대체산림자원조성비(면제 대상 여부 확인) · 복구비',
      revenue: '농림산물 저장·건조·가공 비용 절감, 임대(요건 범위 내) 등 간접 수익',
      difficulty: '중(산지전용신고·허가 + 농림어업인 요건)',
      agency: '시·군·구 산림부서 · 읍면동(농업경영체) · 산지정보시스템',
      summary: '농림어업인이 직접 사용하는 농림수산물 건조·보관·가공 시설은 산지전용신고(또는 허가) 대상이 되며, 「산지관리법」 시행령상 대체산림자원조성비 면제·감면 대상에 해당할 수 있습니다. "농림어업인" 자격과 "직접 사용" 요건이 핵심이며, 임대·상업용 창고로 쓰면 감면이 취소·추징될 수 있습니다. 최소 660㎡ 미만 소규모 특례도 함께 검토됩니다.',
      law: '「산지관리법」 산지전용신고(허가)·대체산림자원조성비 감면(시행령), 「건축법」·「농지법」 관련 기준.',
      steps: [
        { n: '1단계', name: '매입·사전검증', docs: '농림어업인 자격(농업경영체·어업인 등), 도로 접면·경사도·상수, 산지구분 확인', period: '2~4주(추정)', risk: '자격·직접 사용 요건을 못 맞추면 감면 불가·허가 곤란.' },
        { n: '2단계', name: '권리·공법·인허가', docs: '산지전용신고서(또는 허가신청서)·사업계획서·배치도 — 시·군·구 산림부서, 건축허가(규모에 따라)', period: '1~3개월(추정)', risk: '맹지·경사도 기준·보전산지 허용행위 제한.' },
        { n: '3단계', name: '조성·경영·이행', docs: '복구설계·복구비, 대체산림자원조성비 면제 신청(해당 시), 부지 정지·창고 건축', period: '3~9개월(추정)', risk: '면제 대상이라도 복구비·설계비는 별도. 용도 외 사용 시 추징.' },
        { n: '4단계', name: '첫 현금화·수익 개시', docs: '준공·사용승인 → 저장·건조·가공 활용 개시', period: '6~12개월(단기)', risk: '직접 사용 요건 위반·사후 점검.' },
        { n: '5단계', name: '장기 운용·매도·출구', docs: '용도·소유 변경 시 사전 확인, 매각·임대(요건 확인)', period: '3~10년+', risk: '감면 취소·용도 변경 제한.' }
      ]
    },
    {
      id: 'solar', num: 9, emoji: '☀️', name: '신재생에너지 (태양광·풍력·임대수익)',
      timing: '중기(1~3년)', timingDetail: '인허가·계통연계·공사 1~2년, 발전수익 개시 후 20년 장기 운용. 추정치.',
      sanji: '준보전산지·임업용산지 일부 — 경사도 15° 이하·표고 등 별도 기준 엄격',
      cost: '산지전용허가·설계·계통연계·시공비(평당 수십만 원대~) · 복구비',
      revenue: '전력 판매(SMP+REC)·부지 임대료 — 계통연계·인허가·경사도에 따라 사업성 좌우',
      difficulty: '상(산지전용허가·전기사업허가·계통연계·주민 수용성)',
      agency: '시·군·구 산림부서·에너지부서 · 한국전력거래소·한국전력공사(계통연계) · 산업통상자원부',
      summary: '임야에 태양광·풍력 발전시설을 설치해 전력 판매 또는 부지 임대수익을 얻는 전략. 산지 태양광은 경사도·표고·진입로·계통연계 여건과 주민 수용성에 따라 허가 여부가 갈리며, 산지전용허가 후에도 복구 의무가 있습니다. 설치장소·규모·계통 상황에 따라 사업성이 크게 달라지므로 공사비·계통비를 먼저 확인해야 합니다.',
      law: '「산지관리법」 산지전용허가(태양광 발전시설 기준), 「전기사업법」, 「신에너지 및 재생에너지 개발·이용·보급 촉진법」, 지자체 이격거리·경관 조례.',
      steps: [
        { n: '1단계', name: '매입·사전검증', docs: '경사도·표고·향·일조, 계통연계 여유(변전소 거리), 이격거리 조례, 토지이용계획', period: '4~8주(추정)', risk: '경사도 15° 초과·표고·계통 포화·주민 반대로 사실상 불가.' },
        { n: '2단계', name: '권리·공법·인허가', docs: '산지전용허가, 전기사업허가(또는 자가용), 계통연계 신청, 발전사업 인허가 — 산림부서·산업부·한전', period: '6개월~1년+(추정)', risk: '입지 기준 미달, 주민 동의·이격거리, 계통연계 대기.' },
        { n: '3단계', name: '조성·경영·이행', docs: '복구설계·복구비, 토목·구조물·전기 공사, 계통 연결', period: '6개월~1년(추정)', risk: '공사비·계통공사비 초과, 산사태·배수 관리.' },
        { n: '4단계', name: '첫 현금화·수익 개시', docs: '상업운전 개시 → 전력 판매 정산(SMP·REC) 또는 임대료', period: '준공 후 즉시~1년(중기)', risk: '발전량·단가·REC 가격 변동.' },
        { n: '5단계', name: '장기 운용·매도·출구', docs: '20년 운용, 준공 후 복구 의무, 매각·양도', period: '10~20년', risk: '설비 노후·규제·전력시장 변화, 복구비.' }
      ]
    },
    {
      id: 'timber', num: 10, emoji: '🪵', name: '조경수·묘목 재배 & 벌채·목재·바이오매스 수익',
      timing: '단기~중기(1~5년)', timingDetail: '벌채·간벌·바이오매스는 6개월~1년 내, 조경수·묘목은 3~5년+. 추정치.',
      sanji: '임업용산지·농림지역 (입목 포함 매각 물건 유리)',
      cost: '식재·관리·벌채·운반비 · 임도·진입로 확보',
      revenue: '입목 매각(벌채)·조경수 판매·목재·바이오매스(칩·펠릿) 판매',
      difficulty: '중(벌채 신고·산림경영계획·운반 접근성)',
      agency: '시·군·구 산림부서(벌채 신고) · 산림조합 · 국립산림과학원·산림청',
      summary: '이미 입목이 있는 임야는 벌채·간벌로 단기 현금화가 가능하고, 조경수·묘목·특용수 재배는 중장기 수익원이 됩니다. 경사·운반 거리·임도 접근성이 벌채 수익성을 좌우하며, 벌채 시 허가·신고와 산지 형질변경 제한을 확인해야 합니다. 수종·입목 축적·시장가에 따라 수익 차이가 큽니다.',
      law: '「산림자원의 조성 및 관리에 관한 법률」 입목 벌채·산림경영계획, 「산지관리법」, 「목재의 지속가능한 이용에 관한 법률」.',
      steps: [
        { n: '1단계', name: '매입·사전검증', docs: '입목 축적·수종·수령·임상도, 임도·진입로, 벌채 허가 여부·입목등기 여부, 인근 목재 시세', period: '2~4주(추정)', risk: '입목등기·저당권이 걸리면 벌채·매각 제약. 운반 불가 입지.' },
        { n: '2단계', name: '권리·공법·인허가', docs: '벌채 허가·신고(시·군·구 산림부서), 산림경영계획 작성, 필요 시 산지전용', period: '1~3개월(추정)', risk: '보전산지 벌채 제한, 산지 형질변경 기준, 입목등기.' },
        { n: '3단계', name: '조성·경영·이행', docs: '벌채·조재·운반, 식재·숲가꾸기(재조림), 임도 활용', period: '6개월~3년(추정)', risk: '벌채·운반비·임도 부재, 굴삭기 접근성.' },
        { n: '4단계', name: '첫 현금화·수익 개시', docs: '입목 매각·원목·바이오매스 출하, 조경수 판매', period: '단기 6개월~1년 / 조경수 3~5년(추정)', risk: '목재 가격·수요 변동, 벌채 후 조림 의무.' },
        { n: '5단계', name: '장기 운용·매도·출구', docs: '재조림·숲가꾸기로 순환 경영, 산림탄소상쇄·임업직불금 연계', period: '5~30년', risk: '산불·병해충·가격 변동.' }
      ]
    },
    {
      id: 'burial', num: 11, emoji: '🕊️', name: '수목장·자연장지 (사설 장사시설)',
      timing: '장기(3~10년+)', timingDetail: '허가·주민동의·조성에 수년, 분양·이용 개시까지 장기. 추정치.',
      sanji: '산림·농림지역 임야 (도로·접근성·경관·주민 동의 필수)',
      cost: '허가·환경·교통·재해 영향 검토, 조성·기반시설, 주민 지원 비용',
      revenue: '수목장림·자연장지 분양·이용료 (수도권 접근성·수요 민감)',
      difficulty: '최상(허가·주민동의·이격거리·환경 검토)',
      agency: '시·도지사·시·군·구(장사시설 허가) · 산림청(수목장림) · 보건복지부 제도',
      summary: '임야를 수목장림·자연장지 등 사설 장사시설로 조성해 분양·이용 수익을 도모하는 전략. 「장사 등에 관한 법률」에 따라 시·도지사 등 허가와 주민 동의, 이격거리·도로·환경·재해 검토가 필요해 허가 난이도가 가장 높습니다. 주민 반대·지역 여론·경관 규제로 좌절되는 사례가 많으므로 사전 타당성 조사 없이 접근하면 안 됩니다.',
      law: '「장사 등에 관한 법률」 및 시행령·시행규칙(자연장지·수목장림 허가), 「산지관리법」, 지자체 조례.',
      steps: [
        { n: '1단계', name: '매입·사전검증', docs: '지자체 장사시설 수급계획·조례·이격거리, 주민 여론, 도로·접근성, 환경·재해 검토', period: '1~2개월(추정)', risk: '지자체 수급계획·주민 반대로 허가 자체가 어려운 지역 다수.' },
        { n: '2단계', name: '권리·공법·인허가', docs: '자연장지·수목장림 허가 신청(환경·교통·재해·경관·안전성 등 검토서), 주민 설명회·동의 절차 — 시·도·시군구', period: '1~3년(추정)', risk: '주민 반대·소송·부결. 보전산지·공원구역·상수원은 사실상 불가.' },
        { n: '3단계', name: '조성·경영·이행', docs: '부지 조성·식재·시설(주차·화장실·안내)·진입로, 관리계획 수립', period: '1~2년(추정)', risk: '공사비·민원·환경 훼손 우려.' },
        { n: '4단계', name: '첫 현금화·수익 개시', docs: '허가·준공 후 분양·이용 개시(가격·이용 규정 공시)', period: '허가 후 수년~장기(3~10년+)', risk: '수요·분양률 불확실, 사회적 논란.' },
        { n: '5단계', name: '장기 운용·매도·출구', docs: '장기 운영·관리, 사업 양도·매각', period: '10년+', risk: '규제 강화·지역 여론.' }
      ]
    },
    {
      id: 'greenbelt', num: 12, emoji: '🗺️', name: '그린벨트 해제·장기 개발 대기 / 토지보상',
      timing: '장기(3~10년+)', timingDetail: '그린벨트 해제·지구단위계획·공익사업 고시까지 수년~10년+. 추정치.',
      sanji: '개발제한구역(그린벨트) 내 임야, 공익사업 예정지 인근',
      cost: '초기 투자금(저가 임야)·보유세·관리비 · 측량·법률 검토비',
      revenue: '그린벨트 해제·용도 상향 시 지가 상승 · 토지보상(수용) — 불확실성 큼',
      difficulty: '최상(정책·계획 결정에 전적으로 의존)',
      agency: '국토교통부 · 시·도·시군구 도시계획부서 · 토지이음 · LH·한국도로공사 등 사업시행자',
      summary: '그린벨트(개발제한구역) 등 장기 규제 지역의 임야를 저가에 매입해, 향후 해제·용도 상향·공익사업 편입(토지보상)을 기다리는 전략. 2027년 개발제한구역 환경등급 재산정과 임업적성도 1·2등급 산림청 협의 신설 추진은 주목할 체크포인트입니다. 다만 정책은 확정된 것이 아니고 해제·보상 여부는 예측할 수 없으므로, 투자금 전액 손실 가능성도 함께 봐야 합니다.',
      law: '「개발제한구역의 지정 및 관리에 관한 특별조치법」, 「국토의 계획 및 이용에 관한 법률」, 「공익사업을 위한 토지 등의 취득 및 보상에 관한 법률」.',
      steps: [
        { n: '1단계', name: '매입·사전검증', docs: '토지이음(개발제한구역·환경등급·임업적성도), 지구단위계획·광역교통·개발계획, 공시지가·거래사례', period: '2~6주(추정)', risk: '해제 계획 없는 지역은 장기간 묶임, 규제로 활용 불가.' },
        { n: '2단계', name: '권리·공법·인허가', docs: '개발행위 허가 기준 확인(그린벨트 내 제한적 허용행위), 지자체 관리계획·환경등급 확인, 필요 시 주민·전문가 상담', period: '상시 확인(정책 결정 대기)', risk: '그린벨트 내 증축·용도변경·토지형질변경 제한, 취득세·보유세.' },
        { n: '3단계', name: '조성·경영·이행', docs: '현황 관리(임야 유지·산림경영), 2027 환경등급 재산정·임업적성도 협의 동향 모니터링', period: '수년~10년+(추정)', risk: '정책 변경·해제 대상 제외.' },
        { n: '4단계', name: '첫 현금화·수익 개시', docs: '해제 고시·용도 상향 후 매각, 또는 공익사업 편입에 따른 토지보상·손실보상', period: '장기(3~10년+)', risk: '보상금·시점 불확실, 해제 후에도 개발 제약.' },
        { n: '5단계', name: '장기 운용·매도·출구', docs: '매각·개발·증여, 보상 협의·수용재결(이의 시 행정소송)', period: '10년+', risk: '사업 지연·중단, 보상금 분쟁.' }
      ]
    }
  ];

  /* 공식 플랫폼 허브 */
  var PLATFORMS = [
    { name: '산지정보시스템', org: '산림청', url: 'https://igis.forestland.go.kr', checks: ['내 임야의 산지구분(준보전/임업용/공익용) 확인', '산지전용제한지역·산림보호구역 여부', '경사도·입목축적·표고 등 산지 특성', '산지 일시사용·전용 가능성 사전 조회'], emoji: '🗺️' },
    { name: '산e랑', org: '산림청', url: 'https://fcis.forest.go.kr', checks: ['산림경영계획·조림·숲가꾸기 정보', '임업경영체·임산물 통계', '임업인 지원사업·공모 안내', '산림빅데이터·임상도 확인'], emoji: '🌲' },
    { name: '토지이음', org: '국토교통부', url: 'https://www.eum.go.kr', checks: ['용도지역·지구·구역(계획관리·농림·자연녹지·개발제한구역)', '토지이용계획확인서 발급', '개발행위허가 기준·도로·공시지가', '문화재·상수원·군사시설 등 중첩 규제'], emoji: '🏗️' },
    { name: '산림청 — 달라지는 산림정책 · 사유림매수 안내', org: '산림청', url: 'https://www.forest.go.kr', checks: ['2026년도 공·사유림 매수계획 공고(관할 국유림관리소별 기준단가·예산)', '산지연금형(분할지급형) 사유림매수 요건', '달라지는 산림정책·2027 그린벨트 관련 동향', '임업·산림 공익직불금 안내'], emoji: '🏛️' },
    { name: '임업-in', org: '한국임업진흥원', url: 'https://pay.fbo.or.kr', checks: ['임업·산림 공익직불금 신청·지급 관리', '임업경영체·임업인 확인', '임산물 생산·유통 정보', '임업 지원사업 신청'], emoji: '🧾' },
    { name: '산림탄소센터', org: '한국임업진흥원', url: 'https://carbonoffset.forest.go.kr', checks: ['산림탄소상쇄사업 참여 유형(거래형·비거래형)', '사업계획·등록·모니터링·검증 절차', '산림탄소등록부·인증 현황', '사업 유형별 대상지 요건'], emoji: '🌍' },
    { name: '국가법령정보센터', org: '법제처', url: 'https://www.law.go.kr', checks: ['산지관리법·시행령·시행규칙(산지전용허가 기준)', '2026년 대체산림자원조성비 부과기준 고시', '개발제한구역 특별조치법·장사법 등', '지자체 조례는 자치법규에서 확인'], emoji: '⚖️' },
    { name: '정부24 · 한국농어촌공사(농지연금)', org: '정부24 · 농어촌공사', url: 'https://www.gov.kr', checks: ['농지연금 가입 자격·연금 산정 상담(한국농어촌공사)', '농업경영체 등록·농업직불금 신청', '토지대장·등기·지적 관련 민원', '개발행위·산지전용 민원 안내'], emoji: '🌾' }
  ];

  /* 임야 경매 실패 TOP 6 */
  var FAIL_TOP6 = [
    { t: '① 맹지 (도로 미접)', d: '공법상 도로에 접하지 않으면 산지전용·개발행위허가가 사실상 불가. "관습상 도로"·"인접지 출입"은 도로로 인정받지 못하는 경우가 많음. 매입 전 지적도·현장 확인, 도로 사용승낙·지목 도로 여부 확인 필수.' },
    { t: '② 분묘기지권', d: '타인 분묘가 있으면 분묘기지권(지상권 유사) 주장 가능. "분묘 소재 감안 평가"·"분묘기지권/맹지" 표기는 반드시 현장 확인. 이장 협의·소송 비용이 숨은 비용.' },
    { t: '③ 지분매각', d: '전체 토지의 일부 지분만 낙찰 — 단독 처분·개발이 어렵고 공유자 우선매수·공유물분할소송 변수. 지분 비율과 공유자 수, 경계 확인.' },
    { t: '④ 경사도 초과', d: '평균경사도 25°(공익용산지는 20°, 태양광 15°) 초과 시 산지전용허가 탈락. "급경사" 기재 물건은 경사도 측정·목적별 기준 확인.' },
    { t: '⑤ 입목축적 150% 초과', d: '시·도 평균 입목축적의 150%를 넘으면 산지전용허가 기준 미달. 입목이 많아 벌채·반출 비용도 증가. 660㎡ 미만 소규모 특례는 경사도·입목축적 제외(고의 분할 금지).' },
    { t: '⑥ 고의 분할·소규모 특례 악용', d: '660㎡ 미만 특례를 노린 고의 분할은 허가 거부·과태료 대상. 연접 필지·소유 이력·분할 시점을 확인하고, 지자체의 분할 제한 기준을 먼저 문의.' }
  ];

  /* 지목변경 6단계 로드맵 */
  var ROADMAP6 = [
    { n: 1, t: '임야 매입', p: '경매 낙찰·잔금·소유권 이전. 등기부·공부·현장 확인, 맹지·분묘·지분·보전산지 여부를 사전 점검.' },
    { n: 2, t: '산지전용허가 / 신고', p: '산지관리법 기준(평균경사도·입목축적·도로)에 따라 허가 또는 신고. 목적별 기준·지자체 조례 확인.' },
    { n: 3, t: '복구설계 · 대체산림자원조성비', p: '복구설계서 승인·복구비 예치, 대체산림자원조성비 납부(준보전 8,340원/㎡·보전 10,840원/㎡·제한지역 16,680원/㎡ + 공시지가 1/1000).' },
    { n: 4, t: '조성 · 공사', p: '개간·성토·배수·진입로·시설물 공사. 허가 조건·복구 기준 준수.' },
    { n: 5, t: '준공검사', p: '산지전용 준공검사 신청·완료. 목적 외 사용·원상복구 기준 확인.' },
    { n: 6, t: '지목변경 · 등기', p: '측량·지목변경 신청 → 토지대장·등기부 정리. 이후 농지연금·직불금·매각·개발 활용.' }
  ];

  /* 5단계 수익 실현 절차 (공통) */
  var FIVE_STAGE = [
    { s: '1단계', t: '매입·사전검증', docs: '등기부등본, 토지이용계획확인서(토지이음), 산지정보시스템 산지구분, 지적도·현황사진, 감정평가서·현황조사서', period: '2~4주(추정)', risk: '맹지·보전산지·지분·분묘·저당·입목등기 등 매입 후 되돌릴 수 없는 하자 확인 누락' },
    { s: '2단계', t: '권리·공법·인허가', docs: '산지전용허가/신고, 개발행위허가, 농지전용·농지취득자격, 산지연금 매도승낙서, 산림탄소사업 등록, 벌채 신고 — 시·군·구 산림부서·국유림관리소·산림탄소센터', period: '1~6개월(추정. 산지연금·탄소사업은 1~3년)', risk: '경사도·입목축적·도로 기준 미달, 사권·공유·최근 1년 소유권 변동, 공원구역 등 매수 불가 사유' },
    { s: '3단계', t: '조성·경영·이행', docs: '복구설계·복구비, 대체산림자원조성비, 토목·시설 공사, 종묘·식재·숲가꾸기, 모니터링', period: '3~12개월(추정. 임산물·산림경영은 수년)', risk: '초기비용(조성비·복구비·공사비) 과소계상, 무허가 선(先)개간, 재해·병해충' },
    { s: '4단계', t: '첫 현금화·수익 개시', docs: '준공검사·지목변경·등기, 농업·임업경영체 등록, 임업직불금 신청, 분양·임대·발전 판매, 수확·출하, 산지연금 1회차(40% 이내) 선지급·월 지급', period: '단기 6개월~1년(벌채·창고·산촌쉼터) ~ 중기 1~3년(전환·개발·직불금) ~ 장기 3~10년+(탄소·수목장·그린벨트)', risk: '지목변경 전 농지연금·직불금 연계 불가, 수요·시장가 변동, 거래 상대방 부재' },
    { s: '5단계', t: '장기 운용·매도·출구', docs: '임대차·운영, 5년 내 용도변경 제한 확인, 매각·증여·농지연금·보상 협의', period: '3~10년+', risk: '5년 내 용도변경 승인 제한·부담금 재산정, 정책·시장 변화, 감면 취소·추징' }
  ];

  /* ============================================================
     탭 1: 레이더
     ============================================================ */
  var state = { region: 'all', price: 'all', ppp: 'all', type: 'all', sort: 'ppp' };

  function ddayText(d) {
    if (d < 0) return '기일 경과';
    if (d === 0) return '오늘';
    return 'D-' + d;
  }
  function flagsHtml(it) {
    var out = [];
    it.flags.forEach(function (f, i) { if (i < 4) out.push('<span class="flag">' + esc(f) + '</span>'); });
    if (it.flags.length > 4) out.push('<span class="flag">+' + (it.flags.length - 4) + '</span>');
    return out.join('');
  }
  function timingBadge(it) {
    var s = STRATEGIES.filter(function (x) { return x.id === it.strategies[0]; })[0];
    return s ? s.emoji + ' ' + s.name.split('(')[0].trim() : '';
  }
  function strategyName(id) { var s = STRATEGIES.filter(function (x) { return x.id === id; })[0]; return s ? s.emoji + ' ' + s.name : id; }

  /* ===== 유료 맛보기 잠금 (무료: 평당 단가 상위 2건 · 나머지 22건은 이용 코드) ===== */
  var FREE_IDS = ITEMS.slice().sort(function (x, y) { return x.ppp - y.ppp; }).slice(0, 2).map(function (x) { return x.id; });
  function gateOpen() { return !!(window.AppGate && window.AppGate.isOpen()); }
  function isFreeItem(id) { return FREE_IDS.indexOf(id) >= 0; }
  function gateNeed(msg) {
    if (gateOpen()) return false;
    if (window.AppGate) window.AppGate.prompt({ title: '🔒 이용 코드로 상세 열람', msg: msg || '이 물건의 상세 판독과 선택 근거는 이용 코드로 열람합니다.' });
    return true;
  }

  function renderStats() {
    var el = $('#statsRow'); if (!el) return;
    var box = [
      { k: '실매물 건수', v: num(META.count) + '건', s: '전국 5대 권역 · ' + (META.base_date || '2026-12-31') + ' 확인' },
      { k: '평균 평당 단가', v: num(META.avg_ppp) + '원/평', s: '최저가 ÷ 면적(평) 기준' },
      { k: '평균 할인율', v: META.avg_ratio + '%', s: '감정가 대비 최저가 비율' },
      { k: '가장 임박한 기일', v: ddayText(META.nearest_dday), s: (META.nearest_date || '') + ' 매각' }
    ];
    el.innerHTML = box.map(function (b) {
      return '<div class="stat"><div class="k">' + b.k + '</div><div class="v">' + b.v + '</div><div class="s">' + b.s + '</div></div>';
    }).join('');
  }

  function renderRegionFilter() {
    var sel = $('#fRegion'); if (!sel) return;
    var regions = ['all'];
    ITEMS.forEach(function (i) { if (regions.indexOf(i.region_group) < 0) regions.push(i.region_group); });
    sel.innerHTML = '<option value="all">전체 권역</option>' + regions.slice(1).map(function (r) {
      var c = ITEMS.filter(function (i) { return i.region_group === r; }).length;
      return '<option value="' + esc(r) + '">' + esc(r) + ' (' + c + ')</option>';
    }).join('');
  }

  function filteredItems() {
    var out = ITEMS.filter(function (it) {
      if (state.region !== 'all' && it.region_group !== state.region) return false;
      if (state.price === 'low' && it.min_bid > 10000000) return false;
      if (state.price === 'mid' && (it.min_bid <= 10000000 || it.min_bid > 30000000)) return false;
      if (state.price === 'high' && it.min_bid <= 30000000) return false;
      if (state.ppp === 'l1000' && it.ppp > 1000) return false;
      if (state.ppp === 'l2000' && it.ppp > 2000) return false;
      if (state.ppp === 'l3000' && it.ppp > 3000) return false;
      if (state.type === '산지연금 검토') { if (!it.pension || !it.pension.candidate) return false; }
      else if (state.type !== 'all' && it.types.indexOf(state.type) < 0) return false;
      return true;
    });
    if (state.sort === 'ppp') out.sort(function (a, b) { return a.ppp - b.ppp; });
    else if (state.sort === 'ratio') out.sort(function (a, b) { return a.ratio_pct - b.ratio_pct; });
    else out.sort(function (a, b) { return a.dday - b.dday; });
    return out;
  }

  function selectionBoxHtml(it, compact) {
    var s = it.selection || {};
    return '' +
      '<div class="sel-box' + (compact ? ' compact' : '') + '">' +
      '<div class="sel-head">📌 이 물건을 선택한 근거</div>' +
      '<div class="sel-row"><span class="sel-tag">1) 가격·가성비</span><p>' + esc(s.price) + '</p></div>' +
      '<div class="sel-row"><span class="sel-tag">2) 지목변경·수익화 단서</span><p>' + esc(s.clue) + '</p></div>' +
      '<div class="sel-row"><span class="sel-tag">3) 추천 전략·첫 수익 시점</span><p>' + esc(s.strategy) + '</p></div>' +
      '<div class="sel-row"><span class="sel-tag">4) 주의·리스크 확인</span><p>' + esc(s.risk) + '</p></div>' +
      '</div>';
  }

  function renderCards() {
    var grid = $('#radarGrid'); if (!grid) return;
    var list = filteredItems();
    $('#filterCount').textContent = list.length + ' / ' + ITEMS.length + '건 표시';
    $('#radarEmpty').hidden = list.length > 0;
    var open = gateOpen();
    var banner = open ? '' : '<div class="gate-banner" style="grid-column:1/-1"><span>🔒 <b>무료 맛보기</b> — 평당 단가 상위 2건 외 ' + (ITEMS.length - FREE_IDS.length) + '건의 상세 판독·선택 근거는 <b>이용 코드</b>로 열람합니다.</span><button type="button" class="ag-btn ag-btn-gold" data-gate-open>🔑 코드 입력</button></div>';
    grid.innerHTML = banner + list.map(function (it) {
      var locked = !open && !isFreeItem(it.id);
      var pensionBadge = it.pension.candidate ? '<span class="badge badge-pen">🏦 산지연금 검토</span>' : '';
      var typeBadges = it.types.map(function (t) { return '<span class="badge badge-type">' + esc(t) + '</span>'; }).join(' ');
      var st = STRATEGIES.filter(function (x) { return x.id === it.strategies[0]; })[0];
      return '' +
        '<article class="card' + (locked ? ' is-locked' : '') + '" data-id="' + it.id + '">' +
        '<div class="card-top">' +
          '<span class="badge badge-region">' + esc(it.region_group) + '</span>' +
          '<span class="dday">' + ddayText(it.dday) + ' · ' + esc(it.bid_date.slice(5)) + ' ' + esc(it.bid_time) + '</span>' +
        '</div>' +
        '<h3>' + esc(it.title) + '</h3>' +
        '<div class="loc">' + esc(it.address) + ' · ' + esc(it.region) + '</div>' +
        '<p class="sum">' + esc(it.case_no) + ' · ' + esc(it.court) + ' · ' + it.fail_count + '회 유찰' + (it.current_round ? ' · ' + it.current_round + '차' : '') + (it.is_share ? ' · <b class="warn-t">지분매각</b>' : '') + '</p>' +
        '<div class="price-row">' +
          '<div><div class="k">감정가</div><div class="v">' + man(it.appraised) + '</div></div>' +
          '<div><div class="k">최저가 (' + it.ratio_pct + '%)</div><div class="v em">' + man(it.min_bid) + '</div></div>' +
          '<div><div class="k">평당 단가</div><div class="v">' + num(it.ppp) + '원</div></div>' +
        '</div>' +
        '<div class="meta-row"><span>📐 ' + esc(it.area_text) + '</span><span>⛰ ' + esc(it.sanji_type) + '</span><span>🚧 ' + esc(it.road) + '</span></div>' +
        '<div class="badge-row">' + pensionBadge + typeBadges + '</div>' +
        '<div class="timing-line">⏱ 첫 수익 시점(추정) <b>' + esc(it.income_timing) + '</b> · 추천 ' + esc(st ? st.emoji + ' ' + st.name.split('(')[0] : '') + '</div>' +
        '<div class="flag-row">' + flagsHtml(it) + '</div>' +
        (locked ? '<div class="sel-box lock-box"><b>🔒 선택 근거 · 수익 전략 잠금</b><p>이용 코드를 입력하면 이 물건의 상세 판독·선택 근거·수익 전략·산지연금 검토가 열립니다.</p></div>' : selectionBoxHtml(it, true)) +
        '<div class="card-actions">' +
          '<button type="button" class="btn btn-analyze" data-act="analyze" data-id="' + it.id + '">🧭 판독기에서 바로 분석</button>' +
          '<button type="button" class="btn btn-detail" data-act="detail" data-id="' + it.id + '">상세 보기</button>' +
          '<button type="button" class="btn btn-check" data-act="check" data-id="' + it.id + '">입찰 전 서류 체크</button>' +
        '</div>' +
        '</article>';
    }).join('');
  }

  function historyHtml(it) {
    if (!it.history || !it.history.length) return '<p class="muted">입찰 이력 정보 없음</p>';
    return '<div class="table-wrap" style="padding:0"><table class="tbl"><thead><tr><th>차수</th><th>매각기일</th><th>최저매각가격</th><th>결과</th></tr></thead><tbody>' +
      it.history.map(function (h) {
        return '<tr><td>' + h.round + '차</td><td>' + esc(h.date) + '</td><td>' + (h.min ? num(h.min) + '원' : '-') + '</td><td>' + esc(h.result || '') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  function openDetail(id) {
    if (!isFreeItem(id) && gateNeed('이 물건의 상세 판독·선택 근거·수익 전략은 이용 코드로 열람합니다.')) return;
    var it = ITEMS.filter(function (x) { return x.id === id; })[0]; if (!it) return;
    var body = $('#detailBody');
    var strat = it.strategies.map(function (sid) {
      var s = STRATEGIES.filter(function (x) { return x.id === sid; })[0];
      return s ? '<li><b>' + s.emoji + ' ' + esc(s.name) + '</b> <span class="badge badge-timing">' + esc(s.timing) + '</span><br><span class="muted">' + esc(s.summary) + '</span></li>' : '';
    }).join('');
    var pen = it.pension || { candidate: false, reasons: [] };
    body.innerHTML = '' +
      '<h3 id="detailTitle" class="d-title">' + esc(it.title) + '</h3>' +
      '<div class="d-sub">' + esc(it.address) + ' · ' + esc(it.case_no) + ' · ' + esc(it.court) + ' · 자료 기준일 ' + esc(META.base_date) + '</div>' +
      '<div class="badge-row">' + it.types.map(function (t) { return '<span class="badge badge-type">' + esc(t) + '</span>'; }).join(' ') +
        (pen.candidate ? ' <span class="badge badge-pen">🏦 산지연금 검토 대상</span>' : '') +
        ' <span class="badge badge-timing">⏱ 첫 수익 시점(추정) ' + esc(it.income_timing) + '</span></div>' +
      '<div class="d-grid">' +
        '<div class="d-cell"><div class="k">감정가</div><div class="v">' + num(it.appraised) + '원 <span class="muted">(평당 ' + num(it.appraised_ppp) + '원)</span></div></div>' +
        '<div class="d-cell"><div class="k">최저매각가격 (' + it.ratio_pct + '%)</div><div class="v">' + num(it.min_bid) + '원 <span class="muted">(평당 ' + num(it.ppp) + '원)</span></div></div>' +
        '<div class="d-cell"><div class="k">매각기일</div><div class="v">' + esc(it.bid_date) + ' (' + esc(it.weekday) + ') ' + esc(it.bid_time) + ' · ' + ddayText(it.dday) + '</div></div>' +
        '<div class="d-cell"><div class="k">보증금 (10%)</div><div class="v">' + num(it.deposit) + '원</div></div>' +
        '<div class="d-cell"><div class="k">면적</div><div class="v">' + esc(it.area_text) + '</div></div>' +
        '<div class="d-cell"><div class="k">유찰 / 차수</div><div class="v">' + it.fail_count + '회 유찰' + (it.current_round ? ' · ' + it.current_round + '차' : '') + '</div></div>' +
        '<div class="d-cell"><div class="k">산지구분</div><div class="v">' + esc(it.sanji_type) + '</div></div>' +
        '<div class="d-cell"><div class="k">도로 접면</div><div class="v">' + esc(it.road) + '</div></div>' +
        '<div class="d-cell"><div class="k">경사</div><div class="v">' + esc(it.slope) + '</div></div>' +
        '<div class="d-cell"><div class="k">용도지역지구(원문)</div><div class="v">' + esc(it.land_use || '-') + '</div></div>' +
      '</div>' +
      '<div class="d-sec"><h4>⚠️ 확인할 위험 플래그 (원문 기재 기준)</h4><div class="flag-row">' + (it.flags.length ? it.flags.map(function (f) { return '<span class="flag">' + esc(f) + '</span>'; }).join('') : '<span class="muted">표기된 위험 플래그 없음</span>') + '</div></div>' +
      selectionBoxHtml(it, false) +
      '<div class="d-sec"><h4>💰 추천 수익 전략 & 예상 수익 시점(추정)</h4><ul class="detail-list">' + strat + '</ul></div>' +
      '<div class="d-sec"><h4>🏦 산지연금형 사유림매수 — 공고 요건 검토</h4>' +
        '<p>' + (pen.candidate ? '<b class="ok-t">검토 대상</b> (매수 확정 아님 — 공고 요건·현지 확인 필요)' : '<b class="warn-t">부적합 소지 / 해당 없음</b>') + '</p>' +
        '<ul class="detail-list">' + pen.reasons.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="d-sec"><h4>🏞 현황·위치 주변환경 (감정평가서·현황조사서 원문)</h4><div class="d-raw">' + esc(it.env_text || '-') + '</div></div>' +
      (it.note_text ? '<div class="d-sec"><h4>📝 참고사항 (원문)</h4><div class="d-raw">' + esc(it.note_text) + '</div></div>' : '') +
      '<div class="d-sec"><h4>📜 입찰 이력(유찰 내역)</h4>' + historyHtml(it) + '</div>' +
      '<div class="d-sec"><h4>🧾 토지 목록(필지별 용도지역지구)</h4>' +
        (it.parcels && it.parcels.length ? '<ul class="detail-list">' + it.parcels.map(function (p) { return '<li><b>' + esc(p.label) + '</b> ' + esc(p.use || '용도지역지구 미표기') + ' — ' + esc(p.area) + '</li>'; }).join('') + '</ul>' : '<span class="muted">단일 필지</span>') +
      '</div>' +
      '<div class="disclaimer" style="margin-top:12px">본 상세는 법원 경매 상세·감정평가서·현황조사서 기재(' + (META.base_date || '2026-12-31') + ' 조회) 기준이며, 입찰 전 반드시 법원 공부·산지정보시스템·토지이음을 재확인하세요. 수익·매수·낙찰을 약속하지 않습니다.</div>' +
      '<div class="card-actions" style="margin-top:10px">' +
        '<button type="button" class="btn btn-analyze" data-act="analyze" data-id="' + it.id + '">🧭 판독기에서 바로 분석</button>' +
        '<button type="button" class="btn btn-check" data-act="check" data-id="' + it.id + '">입찰 전 서류 체크</button>' +
      '</div>';
    openModal('detailModal');
  }

  function openCheck(id) {
    if (!isFreeItem(id) && gateNeed('입찰 전 서류 체크는 이용 코드로 열람합니다.')) return;
    var it = ITEMS.filter(function (x) { return x.id === id; })[0]; if (!it) return;
    var common = ['법원 경매 공고·기일 변경·취하 여부 재확인 (기준일 이후 변동 가능)', '등기부등본·말소기준등기·권리분석 확인 (지분·가등기·법정지상권)', '토지이용계획확인서(토지이음) — 용도지역·지구·개발행위 기준', '산지정보시스템 — 산지구분(준보전/임업용/공익용)·산지전용제한지역', '지적도·현황사진 — 도로 접면(맹지 여부)·경계·분묘 위치', '현장 임장 — 경사·접근로·분묘·점유 현황', '입찰보증금(최저가의 10%) 준비 및 입찰표 작성'];
    var extra = [];
    it.flags.forEach(function (f) {
      if (f === '맹지') extra.push('맹지 → 공법상 도로 인정 여부, 도로 사용승낙·지목 도로 확인');
      else if (f.indexOf('분묘') >= 0) extra.push('분묘기지권 소지 → 분묘 이장 협의·현장 확인, 감정평가서 참고사항 확인');
      else if (f === '지분매각') extra.push('지분매각 → 지분 비율·공유자 수·공유자 우선매수 확인, 공유물분할 가능성');
      else if (f === '산림보호구역') extra.push('산림보호구역 → 행위 제한·허가 가능성 확인');
      else if (f === '국립공원') extra.push('국립공원 → 공원구역 행위 제한, 산지연금 매수 불가 사유');
      else extra.push(f + ' → 관련 제한·확인 사항 시·군·구 문의');
    });
    var list = common.concat(extra).map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('');
    $('#checkBody').innerHTML = '' +
      '<h3 id="checkTitle" class="d-title">📋 입찰 전 서류 체크</h3>' +
      '<div class="d-sub">' + esc(it.title) + ' · ' + esc(it.case_no) + ' · ' + esc(it.bid_date) + ' ' + esc(it.bid_time) + '</div>' +
      '<ul class="chk-list">' + list + '</ul>' +
      '<div class="disclaimer" style="margin-top:10px">서류를 직접 떼어 보거나 서류 대행·임장 실사를 의뢰할 수 있습니다. 이 체크리스트는 참고용이며 법률 자문이 아닙니다.</div>';
    openModal('checkModal');
  }

  /* ============================================================
     탭 2: 판독기
     ============================================================ */
  var SANJI_LABEL = { '준보전': '준보전산지', '임업용': '임업용 보전산지', '공익용': '공익용 보전산지', '제한지역': '산지전용제한지역' };
  var PURPOSE_LABEL = { '전': '전(밭)', '답': '답(논)', '과수원': '과수원', '전원주택': '전원주택', '카페': '카페(휴게음식점)', '근생': '근린생활시설', '농림어업인창고': '농림어업인 창고', '산촌체류형쉼터': '산촌체류형 쉼터', '태양광': '태양광 발전시설', '야영장': '야영장(숲속야영장)', '산림경영': '산림경영' };
  var ROAD_LABEL = { jimok: '지목상 도로 접함', existing: '기존도로(사실상 도로) 접함', current: '현황도로 접함', landlocked: '맹지', neighbor: '인접지 출입' };
  var ZONE_LABEL = { none: '해당 없음', gb: '개발제한구역(그린벨트)', forest: '산림보호구역', both: '개발제한구역 + 산림보호구역' };
  var RIGHTS_LABEL = { none: '없음', grave: '분묘기지권 소지', share: '지분매각(공유)', superficies: '법정지상권 소지', multi: '2개 이상 해당' };
  var FARM_PURPOSES = ['전', '답', '과수원'];
  var ASFEE = { '준보전': 8340, '임업용': 10840, '공익용': 10840, '제한지역': 16680 };

  function syncArea(src) {
    var sqmEl = $('#anSqm'), pyEl = $('#anPyeong');
    var v = parseFloat((src === 'sqm' ? sqmEl : pyEl).value);
    if (isNaN(v) || v < 0) v = 0;
    if (src === 'sqm') pyEl.value = +(v / 3.305785).toFixed(1);
    else sqmEl.value = Math.round(v * 3.305785);
  }

  function calcAsFee(sqm, sanji, gongsi, purpose) {
    var base = ASFEE[sanji] || 8340;
    var add = Math.min(Math.round((gongsi || 0) / 1000), 8340);
    var unit = base + add;
    var total = Math.round(unit * sqm);
    return { base: base, add: add, unit: unit, total: total, exemptNote: purpose === '농림어업인창고' };
  }

  function readAnInputs() {
    return {
      purpose: $('#anPurpose').value, sanji: $('#anSanji').value,
      sqm: parseFloat($('#anSqm').value) || 0,
      slope: parseFloat($('#anSlope').value) || 0,
      stock: parseFloat($('#anStock').value) || 0,
      alt: parseFloat($('#anAlt').value) || 0,
      road: $('#anRoad').value, zone: $('#anZone').value, rights: $('#anRights').value,
      gongsi: parseFloat($('#anGongsi').value) || 0, use: $('#anUse').value
    };
  }

  function runAnalyzer(save) {
    var I = readAnInputs();
    if (I.sqm <= 0) { toast('면적을 입력해 주세요.'); return; }
    var pyeong = I.sqm / 3.305785;
    var small = I.sqm < 660;
    var isFarm = FARM_PURPOSES.indexOf(I.purpose) >= 0;
    var items = []; // {label, state: pass|caution|fail, text}
    var score = 0;
    var detail = {};

    /* 1) 산지구분 (배점 30) */
    var s1 = 0, g1 = 'pass';
    if (I.purpose === '산림경영') {
      s1 = { '준보전': 30, '임업용': 28, '공익용': 22, '제한지역': 10 }[I.sanji]; g1 = I.sanji === '제한지역' ? 'caution' : 'pass';
      items.push({ label: '산지구분·허용행위', state: g1, text: SANJI_LABEL[I.sanji] + ' — 산림경영(벌채·조림·숲가꾸기)은 보전산지에서도 일부 가능하나 「산지관리법」 허용행위·산림경영계획을 확인해야 합니다.' });
    } else if (isFarm) {
      s1 = { '준보전': 30, '임업용': 16, '공익용': 8, '제한지역': 0 }[I.sanji];
      g1 = I.sanji === '준보전' ? 'pass' : (I.sanji === '임업용' ? 'caution' : 'fail');
      var farmTxt = {
        '준보전': '준보전산지 — 행위제한이 없고 산지전용허가 기준(경사도·입목축적)만 적용. 전·답·과수원 전환 검토에 가장 유리.',
        '임업용': '임업용 보전산지 — 허용행위 제한을 받습니다. 농지 전환 목적의 산지전용허가가 가능한지 관할 산림과에 사전 확인 필요.',
        '공익용': '공익용 보전산지 — 보전 목적이 강해 농지 전환(개간) 허가는 원칙적으로 매우 제한적입니다.',
        '제한지역': '산지전용제한지역 — 원칙적으로 산지전용 불가(예외적 허용). 농지 전환은 사실상 불가.'
      }[I.sanji];
      items.push({ label: '산지구분·허용행위', state: g1, text: farmTxt });
    } else {
      s1 = { '준보전': 30, '임업용': 18, '공익용': 10, '제한지역': 0 }[I.sanji];
      g1 = I.sanji === '준보전' ? 'pass' : (I.sanji === '임업용' ? 'caution' : 'fail');
      var devTxt = {
        '준보전': '준보전산지 — 행위제한 없음. 산지전용허가 기준만 충족하면 검토 가능.',
        '임업용': '임업용 보전산지 — 허용행위 제한. 「산지관리법」 허용행위 및 목적별 산지전용 가능 여부 확인 필요.',
        '공익용': '공익용 보전산지 — 허용행위가 매우 제한적. 개발 목적 산지전용은 사실상 불가 소지.',
        '제한지역': '산지전용제한지역 — 원칙적으로 산지전용 불가(예외적 허용).'
      }[I.sanji];
      items.push({ label: '산지구분·허용행위', state: g1, text: devTxt });
    }
    if (I.zone === 'forest' || I.zone === 'both') s1 = Math.max(0, s1 - 6);
    if (I.zone === 'gb' || I.zone === 'both') s1 = Math.max(0, s1 - 10);
    score += s1;

    /* 2) 경사도 (배점 25) */
    var slopeLimit = 25, limitNote = '일반 기준 25° 이하';
    if (I.sanji === '공익용') { slopeLimit = 20; limitNote = '공익용산지 20° 이하'; }
    if (I.purpose === '태양광') { slopeLimit = 15; limitNote = '태양광 15° 이하(입지 기준)'; }
    var s2, g2;
    if (small && !isFarm && I.purpose !== '태양광') { s2 = 25; g2 = 'pass'; items.push({ label: '평균경사도', state: 'pass', text: '660㎡ 미만 소규모 특례 적용 시 경사도 기준 제외 가능(고의 분할 금지). 단, 지자체 별도 기준·현장 여건 확인.' }); }
    else if (small && isFarm) { s2 = 25; g2 = 'pass'; items.push({ label: '평균경사도', state: 'pass', text: '660㎡ 미만 소규모 특례 적용 시 경사도 기준 제외 가능(고의 분할 금지).' }); }
    else if (I.slope <= slopeLimit) { s2 = 25; g2 = 'pass'; items.push({ label: '평균경사도', state: 'pass', text: '평균경사도 ' + I.slope + '° — 기준(' + limitNote + ') 충족. 현장 측량값·지자체 기준 확인.' }); }
    else if (I.slope <= slopeLimit + 5) { s2 = 12; g2 = 'caution'; items.push({ label: '평균경사도', state: 'caution', text: '평균경사도 ' + I.slope + '° — 기준(' + limitNote + ') 초과. 완화·예외 사유가 없으면 허가가 어렵습니다.' }); }
    else { s2 = 0; g2 = 'fail'; items.push({ label: '평균경사도', state: 'fail', text: '평균경사도 ' + I.slope + '° — 기준(' + limitNote + ') 크게 초과. 사실상 불가 소지.' }); }
    score += s2;

    /* 3) 입목축적 (배점 15) */
    var s3, g3;
    if (small) { s3 = 15; g3 = 'pass'; items.push({ label: '입목축적', state: 'pass', text: '660㎡ 미만 소규모 특례 적용 시 입목축적 기준 제외 가능(고의 분할 금지).' }); }
    else if (I.purpose === '산림경영') { s3 = 15; g3 = 'pass'; items.push({ label: '입목축적', state: 'pass', text: '산림경영 목적은 입목이 자산(벌채·임업) — 입목축적 ' + I.stock + '%.' }); }
    else if (I.stock <= 120) { s3 = 15; g3 = 'pass'; items.push({ label: '입목축적', state: 'pass', text: '입목축적 시군 평균 대비 ' + I.stock + '% — 기준(150% 이하) 충족.' }); }
    else if (I.stock <= 150) { s3 = 10; g3 = 'pass'; items.push({ label: '입목축적', state: 'pass', text: '입목축적 시군 평균 대비 ' + I.stock + '% — 기준(150% 이하) 충족. 벌채·반출 비용은 별도 확인.' }); }
    else { s3 = 3; g3 = 'fail'; items.push({ label: '입목축적', state: 'fail', text: '입목축적 ' + I.stock + '% — 기준(시·도 평균 150% 이하) 초과. 산지전용허가 불가 소지(벌채 후 재측정·특례 여부 확인).' }); }
    score += s3;

    /* 4) 도로 접면 (배점 20) */
    var s4 = 0, g4 = 'fail';
    if (I.road === 'jimok') { s4 = 20; g4 = 'pass'; items.push({ label: '도로 접면', state: 'pass', text: '지목상 도로 접함 — 가장 안전한 접면. 도로 폭·개설권자(국·공·사유) 확인.' }); }
    else if (I.road === 'existing') { s4 = 16; g4 = 'pass'; items.push({ label: '도로 접면', state: 'caution', text: '기존도로(사실상 도로) 접함 — 건축법상 도로 인정 여부는 지자체 확인. 진입로 사용권원 정리 필요.' }); }
    else if (I.road === 'current') {
      if (I.sanji === '임업용' || I.sanji === '공익용') { s4 = 0; g4 = 'fail'; items.push({ label: '도로 접면', state: 'fail', text: '보전산지의 현황도로 — 섣불리 도로로 인정받기 어렵습니다(핵심 함정). 지목상 도로·기존도로 확인 필요.' }); }
      else { s4 = 10; g4 = 'caution'; items.push({ label: '도로 접면', state: 'caution', text: '현황도로 접함 — 도로로 인정받을 수 있는지(폭·사용권·지목) 지자체 확인. 보전산지는 현황도로 불가 소지.' }); }
    }
    else if (I.road === 'neighbor') { s4 = 3; g4 = 'fail'; items.push({ label: '도로 접면', state: 'fail', text: '인접지 출입(도로 아님) — 도로로 인정되지 않으면 맹지와 같습니다. 인접지 사용승낙·지목 도로 변경 확인.' }); }
    else { s4 = 0; g4 = 'fail'; items.push({ label: '도로 접면', state: 'fail', text: '맹지 — 공법상 도로 미접. 산지전용·개발행위허가가 사실상 불가(진입로 확보 전에는 매입 주의).' }); }
    score += s4;

    /* 5) 표고·규제·권리 (배점 10) */
    var s5 = 10;
    if (I.alt >= 40) s5 -= 3; else if (I.alt >= 30) s5 -= 2;
    if (I.zone === 'gb') s5 -= 6; else if (I.zone === 'forest') s5 -= 4; else if (I.zone === 'both') s5 -= 8;
    if (I.rights === 'grave') s5 -= 3; else if (I.rights === 'share') s5 -= 5; else if (I.rights === 'superficies') s5 -= 4; else if (I.rights === 'multi') s5 -= 8;
    s5 = Math.max(0, Math.min(10, s5));
    score += s5;
    if (I.alt >= 30) items.push({ label: '표고(%)', state: I.alt >= 40 ? 'caution' : 'caution', text: '표고 ' + I.alt + '% — 경사·지형 조건이 까다로워질 수 있습니다. 재해(산사태·토사유출) 검토 강화.' });
    else items.push({ label: '표고(%)', state: 'pass', text: '표고 ' + I.alt + '% — 양호.' });
    if (I.zone === 'gb') items.push({ label: '개발제한구역(그린벨트)', state: 'fail', text: '개발제한구역 — 원칙적으로 개발행위 불가. 2027 환경등급 재산정·임업적성도 1·2등급 산림청 협의 신설 추진 동향 확인.' });
    else if (I.zone === 'forest') items.push({ label: '산림보호구역', state: 'caution', text: '산림보호구역 — 행위 제한이 강합니다. 허용행위·산지전용 가능 여부를 관할 산림과에 확인.' });
    else if (I.zone === 'both') items.push({ label: '개발제한구역 + 산림보호구역', state: 'fail', text: '그린벨트와 산림보호구역 중첩 — 개발·전용이 사실상 불가. 보전·산지연금·탄소 목적만 검토.' });
    else items.push({ label: '그린벨트·산림보호구역', state: 'pass', text: '해당 없음.' });
    if (I.rights === 'none') items.push({ label: '분묘·지분·법정지상권', state: 'pass', text: '해당 없음(공부·현장 확인 필요).' });
    else if (I.rights === 'share') items.push({ label: '분묘·지분·법정지상권', state: 'fail', text: '지분매각(공유) — 단독 처분·개발 제한. 공유자 우선매수·공유물분할소송 변수.' });
    else items.push({ label: '분묘·지분·법정지상권', state: 'caution', text: RIGHTS_LABEL[I.rights] + ' — 현장 확인·이장 협의·법률 검토 필요.' });

    /* 제한지역·그린벨트 상한 */
    if (I.sanji === '제한지역') score = Math.min(score, 18);
    if (g1 === 'fail') score = Math.min(score, 30);
    if (I.road === 'landlocked') score = Math.min(score, 35);
    else if (I.road === 'neighbor') score = Math.min(score, 42);
    if (g2 === 'fail') score = Math.min(score, 45);
    if (g3 === 'fail') score = Math.min(score, 50);
    if (I.zone === 'gb' || I.zone === 'both') score = Math.min(score, 35);
    score = Math.max(0, Math.min(100, Math.round(score)));

    /* 목적 특화 */
    var special = [];
    if (isFarm) {
      if (I.use === 'farmed') {
        special.push({ state: 'caution', title: '기존 농지(전·답·과수원)로 실제 사용 중인 임야 — 지목변경 현실화 기준', html:
          '<ul class="detail-list">' +
          '<li><b>현황이 곧 적법은 아닙니다</b>: 허가 없이 개간·경작 중이라면 「산지관리법」 위반(무허가 산지전용)으로 원상복구 명령·이행강제금·과태료 대상이 될 수 있습니다.</li>' +
          '<li><b>현실화 절차(상담 순서)</b>: ① 토지이용계획확인서·산림정보 확인 → ② 시·군·구 산림부서·지적부서 사전 상담 → ③ 적법화 방법 결정(산지전용허가/신고, 원상복구, 특례 적용 가능 여부) → ④ 측량·지목변경 신청(지목은 사실상 이용현황 기준) → ⑤ 등기·대장 정리.</li>' +
          '<li><b>지목변경만으로 적법화되지 않음</b>: 사후 지목변경이 무허가 산지전용을 소급 적법화해 주지는 않습니다. 반드시 관할 행정기관 확인 후 진행.</li>' +
          '<li><b>과수원 현실화</b>: 실제 과수 식재·경작 상태라면 현황 기준 지목변경이 검토될 수 있으나, 산지구분·경사도·입목축적·원상복구 이력 확인 필요.</li>' +
          '<li><b>주의</b>: 장기 방치 후 적발 시 이행강제금 누적, 매매·상속 시 하자로 이어질 수 있습니다.</li></ul>' });
      }
      if (I.sanji === '준보전') special.push({ state: 'pass', title: '전·답·과수원 전환 조건 — 산지구분', html: '<p>준보전산지로 행위제한이 없어 산지전용허가 기준(평균경사도 25° 이하·입목축적 150% 이하·도로 접면) 충족 시 개간·전환이 가능합니다. 개간 후 농지로 인정받으려면 지목변경·농지취득자격증명(해당 시)·농업경영체 등록이 필요합니다.</p>' });
      special.push({ state: 'caution', title: '대체산림자원조성비 감면 여부', html: '<p>단순 전·답·과수원 개간은 원칙적으로 <b>대체산림자원조성비 부과 대상</b>입니다. 농림어업인이 직접 사용하는 농림수산물 건조·보관·가공 시설 등은 면제·감면 대상이 될 수 있으므로, 감면 여부는 관할 시·군·구 산림과에 확인하세요. (오른쪽 계산 카드의 면제 적용 전 금액을 참고)</p>' });
      special.push({ state: 'caution', title: '전환 후 농지연금·농업직불금 연계 가능성 체크', html:
        '<ul class="detail-list">' +
        '<li><b>농지연금(한국농어촌공사)</b>: 지목이 전·답·과수원인 <b>농지</b>로 인정되고, 연령(만 60세 이상 등)·영농 경력·농지 가격·면적 요건을 충족해야 가입 검토가 가능합니다. 지목변경 전 임야는 농지연금 대상이 아닙니다.</li>' +
        '<li><b>농업직불금</b>: 농업경영체 등록(농업경영정보)·실제 경작·면적 요건(소농·면적직불 유형)을 충족해야 합니다. 지목변경 후 실제 영농이 전제.</li>' +
        '<li><b>주의</b>: 과수원은 조성·수확까지 수년이 걸리고, 농지법상 농지취득자격증명·농지 전용 제한(농업진흥지역 등)을 함께 확인해야 합니다. 농지연금·직불금 요건은 연도별로 달라질 수 있어 공사·읍면동 상담 필수.</li></ul>' });
    }
    if (I.purpose === '농림어업인창고') special.push({ state: 'caution', title: '농림어업인 창고 — 대체산림자원조성비 면제 확인', html: '<p>농림어업인이 직접 사용하는 농림수산물 건조·보관·가공 시설은 산지전용신고 대상이며 「산지관리법」 시행령상 대체산림자원조성비 <b>면제·감면</b> 대상에 해당할 수 있습니다. "농림어업인 자격"과 "직접 사용" 요건이 핵심이며, 임대·상업용으로 사용하면 감면 취소·추징 위험이 있습니다. 면제 여부·신고 대상 여부는 관할 산림과 확인.</p>' });
    if (I.purpose === '태양광') special.push({ state: I.slope > 15 ? 'caution' : 'pass', title: '태양광 — 입지·계통 체크', html: '<p>산지 태양광은 경사도 15° 이하·표고·진입로·계통연계 여건과 주민 수용성에 따라 허가 여부가 갈립니다. 경사도가 15°를 넘으면 별도 기준·예외 확인이 필요하고, 계통연계 가능 여부(변전소 거리·여유)를 한국전력공사·한국전력거래소에 먼저 문의하세요.</p>' });
    if (I.purpose === '산촌체류형쉼터') special.push({ state: 'caution', title: '산촌체류형 쉼터 — 제도 요건 확인', html: '<p>산촌체류형 쉼터는 2024년 도입된 제도로 농림지역·농촌 등 일정 요건과 지자체 시행 여부·조례에 따라 달라집니다. 지자체 산림부서에 허용 지역·규모·체류 기간 요건을 확인하세요.</p>' });
    if (I.purpose === '야영장') special.push({ state: 'caution', title: '야영장 — 산지전용 + 야영장업 등록', html: '<p>숲속야영장·야영장은 산지전용허가와 야영장업 등록·관광농원 등 별도 인허가가 필요합니다. 도로 접면·하수·안전 기준을 함께 확인하세요.</p>' });

    /* 핵심 함정 */
    var hazards = [];
    hazards.push({ state: 'caution', text: '<b>5년 내 용도변경 승인 제한</b> — 산지전용허가를 받아 개발한 토지를 5년 이내 다른 용도로 바꾸려면 승인 제한·부담금 재산정 등 조건을 다시 확인해야 합니다.' });
    hazards.push({ state: 'caution', text: '<b>임도 전용 진입로 불가</b> — 임도는 산림경영·산불방지용으로, 이를 전용 진입로로 사용하는 산지전용은 인정되지 않습니다. 임도 접면을 도로로 기대하지 마세요.' });
    if ((I.sanji === '임업용' || I.sanji === '공익용') && (I.road === 'current' || I.road === 'neighbor')) hazards.push({ state: 'fail', text: '<b>보전산지 현황도로 불가</b> — 보전산지에서 현황도로(사실상 도로)를 도로로 인정받아 전용하는 것은 어렵습니다.' });
    if (small) hazards.push({ state: 'caution', text: '<b>660㎡(200평) 미만 소규모 특례 적용 가능</b> — 경사도·입목축적 기준을 제외받을 수 있으나, <b>고의 분할은 금지</b>(연접 필지·분할 이력 확인).' });
    else hazards.push({ state: 'pass', text: '<b>660㎡ 특례 해당 없음</b> — 현재 면적 ' + num(Math.round(pyeong)) + '평(' + num(Math.round(I.sqm)) + '㎡). 660㎡ 미만 특례는 경사도·입목축적 기준 제외, 단 고의 분할 불가.' });
    if (I.zone === 'gb' || I.zone === 'both') hazards.push({ state: 'fail', text: '<b>2027 그린벨트 환경등급 재산정</b> — 임업적성도 1·2등급 산림에 산림청 협의 신설 추진. 지금의 등급·해제 가능성은 정책에 따라 달라집니다.' });
    hazards.push({ state: 'caution', text: '<b>대체산림자원조성비 공시지가분</b> — 개별공시지가의 1,000분의 1이 추가되며 ㎡당 최대 8,340원으로 한정됩니다.' });

    /* 등급 */
    var grade, gc, gdesc;
    if (score >= 80) { grade = '매우 양호'; gc = 'grade-low'; gdesc = '입지·공법 요건이 대체로 충족됩니다. 다만 허가 가능성을 약속하는 점수가 아니며 관할 행정기관 확인이 필요합니다.'; }
    else if (score >= 60) { grade = '양호(보완 조건부)'; gc = 'grade-low'; gdesc = '추진 검토가 가능하나 일부 기준 보완·확인 항목이 있습니다.'; }
    else if (score >= 40) { grade = '주의(대안·확인 필요)'; gc = 'grade-caution'; gdesc = '여러 항목이 기준 미달이거나 불확실합니다. 대안(다른 목적·산지구분)이나 추가 확인이 필요합니다.'; }
    else if (score >= 20) { grade = '불가 소지 큼'; gc = 'grade-high'; gdesc = '핵심 기준 미달 항목이 많습니다. 매입·계획 재검토를 권합니다.'; }
    else { grade = '사실상 불가'; gc = 'grade-lock'; gdesc = '공법상 제약이 커 현재 조건으로는 추진이 어렵습니다.'; }

    var fee = calcAsFee(I.sqm, I.sanji, I.gongsi, I.purpose);

    /* 결과 HTML */
    var html = '';
    html += '<div class="res-card">' +
      '<div class="res-top">' +
        '<div class="gauge" style="--p:' + score + ';--gc:' + (score >= 60 ? '#0E8F7E' : (score >= 40 ? '#D99A2B' : '#B3261E')) + '"><div class="gauge-txt"><span class="n">' + score + '</span><span class="l">/ 100점</span></div></div>' +
        '<div><span class="grade-badge ' + gc + '">' + grade + '</span>' +
          '<p class="res-desc"><b>' + esc(PURPOSE_LABEL[I.purpose]) + '</b> · ' + esc(SANJI_LABEL[I.sanji]) + ' · ' + num(Math.round(pyeong)) + '평(' + num(Math.round(I.sqm)) + '㎡) · 경사 ' + I.slope + '° · 입목 ' + I.stock + '% · 도로 ' + esc(ROAD_LABEL[I.road]) + '</p>' +
          '<p class="res-desc">' + gdesc + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="dom-bars">' +
        domBar('산지구분·허용행위', s1, 30) + domBar('평균경사도', s2, 25) + domBar('입목축적', s3, 15) + domBar('도로 접면', s4, 20) + domBar('표고·규제·권리', s5, 10) +
      '</div>' +
    '</div>';

    html += '<div class="res-card"><h4 class="res-h">📋 항목별 판정 (근거·주의점)</h4><div class="auto-checks">' +
      items.map(function (x) {
        var st = x.state === 'pass' ? '통과' : (x.state === 'caution' ? '주의' : '불가');
        return '<div class="auto-item ' + (x.state === 'fail' ? 'high' : (x.state === 'caution' ? 'caution' : 'neutral')) + '"><b><span class="st st-' + x.state + '">' + st + '</span> ' + esc(x.label) + '</b><span>' + esc(x.text) + '</span></div>';
      }).join('') + '</div></div>';

    html += '<div class="res-card"><h4 class="res-h">💵 2026년 대체산림자원조성비 자동 계산</h4>' +
      '<div class="d-grid">' +
        '<div class="d-cell"><div class="k">산지구분 기준단가</div><div class="v">' + num(fee.base) + '원/㎡ <span class="muted">(' + esc(SANJI_LABEL[I.sanji]) + ')</span></div></div>' +
        '<div class="d-cell"><div class="k">개별공시지가 반영(1/1000, 최대 8,340원/㎡)</div><div class="v">' + num(fee.add) + '원/㎡</div></div>' +
        '<div class="d-cell"><div class="k">㎡당 합계</div><div class="v">' + num(fee.unit) + '원/㎡</div></div>' +
        '<div class="d-cell"><div class="k">총 예상 조성비 (면적 ' + num(Math.round(I.sqm)) + '㎡)</div><div class="v" style="color:#B3261E">' + man(fee.total) + ' <span class="muted">(' + num(fee.total) + '원)</span></div></div>' +
      '</div>' +
      (fee.exemptNote ? '<div class="auto-item caution"><b>농림어업인 창고 — 면제 가능성</b><span>농림어업인이 직접 사용하는 농림수산물 건조·보관·가공 시설 등은 대체산림자원조성비 면제·감면 대상에 해당할 수 있습니다(관할 산림과 확인). 위 금액은 면제 적용 전 금액입니다.</span></div>' : '') +
      '<p class="muted">산림청 고시 제2026-16호: 준보전 8,340원/㎡ · 보전 10,840원/㎡ · 산지전용·일시사용제한지역 16,680원/㎡ + 개별공시지가의 1/1000(최대 8,340원/㎡). 실제 부과액은 관할 기관이 정합니다.</p>' +
    '</div>';

    html += '<div class="res-card"><h4 class="res-h">🧩 660㎡(200평) 미만 소규모 특례 체크</h4>' +
      (small
        ? '<div class="auto-item caution"><b>현재 면적 ' + num(Math.round(I.sqm)) + '㎡ — 특례 검토 대상</b><span>660㎡ 미만 소규모 산지전용은 경사도·입목축적 기준을 적용하지 않는 특례가 있습니다. 단 <b>고의 분할은 금지</b>되며, 연접 필지·분할 시점·소유 이력 확인이 필요합니다.</span></div>'
        : '<div class="auto-item neutral"><b>현재 면적 ' + num(Math.round(I.sqm)) + '㎡ — 특례 해당 없음</b><span>660㎡ 이상은 경사도·입목축적 기준이 적용됩니다. 소규모 분할은 고의 분할로 인정될 수 있어 주의.</span></div>') +
    '</div>';

    html += '<div class="res-card"><h4 class="res-h">⚠️ 핵심 함정 자동 경고</h4><div class="auto-checks">' +
      hazards.map(function (h) { return '<div class="auto-item ' + (h.state === 'fail' ? 'high' : (h.state === 'caution' ? 'caution' : 'neutral')) + '"><b>' + (h.state === 'fail' ? '불가 위험' : (h.state === 'caution' ? '주의' : '안내')) + '</b><span>' + h.text + '</span></div>'; }).join('') +
      '</div></div>';

    if (special.length) {
      html += '<div class="res-card"><h4 class="res-h">🌾 목표 지목·용도 특화 판독</h4>' +
        special.map(function (sp) {
          return '<div class="auto-item ' + (sp.state === 'fail' ? 'high' : (sp.state === 'caution' ? 'caution' : 'neutral')) + '"><b>' + esc(sp.title) + '</b>' + sp.html + '</div>';
        }).join('') + '</div>';
    }

    html += '<div class="res-card"><h4 class="res-h">🛡️ 2027 그린벨트 환경등급 재산정 체크포인트</h4>' +
      '<p class="res-desc">2027년 개발제한구역 환경등급 재산정 추진 — 임업적성도 1·2등급 산림에 산림청 협의를 신설하는 방향. ' + (I.zone === 'gb' || I.zone === 'both' ? '<b>현재 그린벨트로 입력됨</b> — 토지이음에서 환경등급·임업적성도를 확인하고, 해제·등급 조정은 확정이 아님을 전제로 장기 관점에서 판단하세요.' : '현재 그린벨트 아님 — 해당 시 토지이음에서 환경등급을 확인하세요.') + '</p></div>';

    html += '<div class="disclaimer">이 판독은 공개된 법령·고시 기준을 참고한 시뮬레이션이며 법적 효력이나 허가·매수·수익을 약속하지 않습니다. 실제 허가 여부는 관할 시·군·구 산림·지적부서와 현장 확인에 따릅니다.</div>';

    $('#anEmpty').hidden = true;
    var body = $('#anResultBody'); body.hidden = false; body.innerHTML = html;

    /* 이력 저장 */
    if (save) saveHistory({
      time: new Date().toISOString().slice(0, 16).replace('T', ' '),
      label: PURPOSE_LABEL[I.purpose] + ' · ' + SANJI_LABEL[I.sanji] + ' · ' + num(Math.round(pyeong)) + '평 · ' + I.slope + '°',
      score: score, grade: grade, inputs: I
    });
  }

  function domBar(label, val, max) {
    var pct = Math.round(Math.max(0, Math.min(1, val / max)) * 100);
    return '<div class="dom-bar' + (pct < 50 ? ' hot' : '') + '"><div class="t"><span>' + esc(label) + '</span><span>' + val + ' / ' + max + '</span></div><div class="track"><div class="fill" style="width:' + pct + '%"></div></div></div>';
  }

  /* 분석 이력 (localStorage) */
  var HIST_KEY = 'forestJackpotHistoryV1';
  function getHistory() { try { return JSON.parse(localStorage.getItem(HIST_KEY) || '[]'); } catch (e) { return []; } }
  function saveHistory(rec) {
    var h = getHistory(); h.unshift(rec); h = h.slice(0, 8);
    try { localStorage.setItem(HIST_KEY, JSON.stringify(h)); } catch (e) {}
    renderHistory();
  }
  function renderHistory() {
    var h = getHistory(); var box = $('#anSavedBox'), list = $('#anSavedList');
    if (!box || !list) return;
    if (!h.length) { box.hidden = true; return; }
    box.hidden = false;
    list.innerHTML = h.map(function (r, idx) {
      return '<div class="saved-row"><span class="sc">' + r.score + '점</span><span>' + esc(r.label) + '</span><span class="muted">' + esc(r.time) + '</span>' +
        '<button type="button" data-h="' + idx + '" data-ha="load">불러오기</button><button type="button" class="del" data-h="' + idx + '" data-ha="del">삭제</button></div>';
    }).join('');
  }
  function loadHistory(idx) {
    var h = getHistory(); var r = h[idx]; if (!r) return;
    var I = r.inputs;
    $('#anPurpose').value = I.purpose; $('#anSanji').value = I.sanji;
    $('#anSqm').value = I.sqm; syncArea('sqm');
    $('#anSlope').value = I.slope; $('#anStock').value = I.stock; $('#anAlt').value = I.alt;
    $('#anRoad').value = I.road; $('#anZone').value = I.zone; $('#anRights').value = I.rights;
    $('#anGongsi').value = I.gongsi; $('#anUse').value = I.use;
    runAnalyzer(false);
    toast('분석 이력을 불러왔습니다.');
  }
  function deleteHistory(idx) {
    var h = getHistory(); h.splice(idx, 1);
    try { localStorage.setItem(HIST_KEY, JSON.stringify(h)); } catch (e) {}
    renderHistory();
  }

  /* ============================================================
     산지연금형 사유림매수 적합도 판독기
     ============================================================ */
  function runPension() {
    var sanji = $('#pgSanji').value, sqm = parseFloat($('#pgSqm').value) || 0;
    var owner = $('#pgOwner').value, dist = $('#pgDist').value, slope = parseFloat($('#pgSlope').value) || 25;
    var right = $('#pgRight').value, move = $('#pgMove').value, park = $('#pgPark').value;
    var price = parseFloat($('#pgPrice').value) || 0, unit = parseFloat($('#pgUnit').value) || 0;
    var ha = sqm / 10000;
    var checks = []; // {state: pass|caution|fail, label, text}
    var fails = 0, cautions = 0;

    // 산지구분
    if (sanji === '임업용') checks.push({ state: 'pass', label: '산지구분', text: '임업용산지(보전산지) — 산림경영임지·산림공익임지 유형 검토 가능.' });
    else if (sanji === '공익용') checks.push({ state: 'pass', label: '산지구분', text: '공익용산지(보전산지) — 산림공익임지 유형 검토 가능.' });
    else if (sanji === '제한') checks.push({ state: 'caution', label: '산지구분', text: '산지전용제한지역 — 매수 대상 여부를 관할 국유림관리소에 문의.' });
    else { checks.push({ state: 'fail', label: '산지구분', text: '준보전산지 — 2026년 공고의 산지연금형 대상(산림경영임지·산림공익임지)에 원칙적으로 해당하지 않습니다.' }); fails++; }

    // 면적 요건 (산림경영임지)
    if (sanji === '공익용') {
      checks.push({ state: 'caution', label: '면적 요건', text: '산림공익임지(산림보호구역 등) 유형은 별도 최소면적 기준이 없으나, 현지 여부 확인 필요.' });
    } else {
      var need = dist === '1' ? 1 : dist === '1.5' ? 2 : dist === '2' ? 3 : dist === 'far' ? 5 : 0;
      if (dist === 'unknown') { checks.push({ state: 'caution', label: '면적 요건', text: '국유림과의 거리를 모릅니다 — 거리별 최소면적(1km 내 1ha·1.5km 내 2ha·2km 내 3ha·2km 이상 5ha) 확인 필요.' }); cautions++; }
      else if (ha >= need) checks.push({ state: 'pass', label: '면적 요건', text: '면적 ' + ha.toFixed(2) + 'ha — 국유림 ' + dist + 'km 기준 최소 ' + need + 'ha 이상 충족.' });
      else { checks.push({ state: 'fail', label: '면적 요건', text: '면적 ' + ha.toFixed(2) + 'ha — 국유림 ' + dist + 'km 기준 최소 ' + need + 'ha 미달 소지(국유림 더 가까운 곳으로 재검토 필요).' }); fails++; }
    }

    // 소유 형태
    if (owner === 'single') checks.push({ state: 'pass', label: '소유 형태', text: '단독 소유 — 공유 문제 없음.' });
    else if (owner === 'co2') { checks.push({ state: 'caution', label: '소유 형태', text: '공유(2~4인) — 공유자 모두의 매도승낙이 있어야 매수 대상.' }); cautions++; }
    else if (owner === 'co5') { checks.push({ state: 'fail', label: '소유 형태', text: '5인 이상 공유 — 산지연금형은 매수 불가(30ha 이상은 예산·타당성 고려 예외).' }); fails++; }
    else { checks.push({ state: 'fail', label: '소유 형태', text: '법인 소유 — 산지연금형은 법인소유 토지·산림 매수 불가.' }); fails++; }

    // 경사도
    if (slope <= 30) checks.push({ state: 'pass', label: '평균경사도', text: '30° 이하 — 지형 기준(평균경사도 30° 이하·암석·석력지 5% 이하) 부합 소지. 현지 측정 확인.' });
    else { checks.push({ state: 'caution', label: '평균경사도', text: '30° 초과 — 원칙 기준 초과. 산림사업·보전 필요 시 예외 가능(현지 확인).' }); cautions++; }

    // 사권
    if (right === 'yes') { checks.push({ state: 'fail', label: '사권 설정', text: '저당권·지상권 등 사권 설정 산림(또는 입목등기) — 매수 불가. 경매 낙찰로 저당권이 말소되면 재검토 가능.' }); fails++; }
    else checks.push({ state: 'pass', label: '사권 설정', text: '사권 없음 — 입목등기·지상권·저당권 없는지 등기부로 확인.' });

    // 소유권 변동
    if (move === 'no') checks.push({ state: 'pass', label: '최근 1년 내 소유권 변동', text: '변동 없음.' });
    else if (move === 'inherit') checks.push({ state: 'pass', label: '최근 1년 내 소유권 변동', text: '상속·증여 — 예외로 인정.' });
    else { checks.push({ state: 'fail', label: '최근 1년 내 소유권 변동', text: '최근 1년 이내 소유권 변동(매매 등) — 매수 불가. 경매 낙찰 후라면 1년 경과 후 신청 가능.' }); fails++; }

    // 공원구역
    if (park === 'yes') { checks.push({ state: 'fail', label: '공원구역 등', text: '국립공원 공원구역·국가지정문화유산구역 등 — 매수 불가(해당 부처 정책과 중복).' }); fails++; }
    else checks.push({ state: 'pass', label: '공원구역 등', text: '해당 없음 — 자연공원법 공원구역·문화유산법 국가지정문화유산구역 확인.' });

    // 기준단가
    if (unit > 0 && sqm > 0) {
      var perSqm = price / sqm;
      if (perSqm > unit) { checks.push({ state: 'fail', label: '기준단가', text: '㎡당 ' + Math.round(perSqm).toLocaleString() + '원 > 관리소 기준단가 ' + num(unit) + '원/㎡ — 원칙 매수 불가(국유림위원회 심의 예외 가능).' }); fails++; }
      else checks.push({ state: 'pass', label: '기준단가', text: '㎡당 ' + Math.round(perSqm).toLocaleString() + '원 ≤ 기준단가 ' + num(unit) + '원/㎡ — 범위 내.' });
    } else checks.push({ state: 'caution', label: '기준단가', text: '관할 국유림관리소 기준단가를 입력하면 범위 내 여부를 확인합니다(관리소별 단가 상이).' });

    var grade, gc;
    if (fails === 0 && cautions <= 1) { grade = '적합 검토 가능'; gc = 'grade-low'; }
    else if (fails === 0) { grade = '조건 확인 필요'; gc = 'grade-caution'; }
    else if (fails === 1) { grade = '탈락 사유 확인 필요'; gc = 'grade-caution'; }
    else { grade = '부적합 소지 큼'; gc = 'grade-high'; }

    // 10년 연금 추정 (공고문 구조 단순화)
    var P = price > 0 ? price : 0;
    var pre = Math.round(P * 0.4);
    var remain = P * 0.6;
    var prMonth = remain / 120;
    var intMonth = (remain * 0.02 * 10 / 2) / 120;
    var landMonth = (P * 0.0285 * 10 / 2) / 120;
    var month = Math.round(prMonth + intMonth + landMonth);
    var total10 = pre + month * 120;

    var rows = checks.map(function (c) {
      var st = c.state === 'pass' ? '통과' : (c.state === 'caution' ? '주의' : '불가');
      return '<div class="auto-item ' + (c.state === 'fail' ? 'high' : (c.state === 'caution' ? 'caution' : 'neutral')) + '"><b><span class="st st-' + c.state + '">' + st + '</span> ' + esc(c.label) + '</b><span>' + esc(c.text) + '</span></div>';
    }).join('');

    $('#pgEmpty').hidden = true;
    var body = $('#pgResultBody'); body.hidden = false;
    body.innerHTML = '' +
      '<div class="res-card"><div class="res-top">' +
        '<div><span class="grade-badge ' + gc + '">' + grade + '</span>' +
        '<p class="res-desc">' + esc(SANJI_LABEL_PG(sanji)) + ' · ' + ha.toFixed(2) + 'ha(' + num(Math.round(sqm / 3.305785)) + '평) · ' + (fails + '건 불가 사유 · ' + cautions + '건 확인 필요') + '</p>' +
        '<p class="res-desc">산지연금형 사유림매수는 <b>매수 확정이 아니라 공고 요건 확인·현지 심사 대상</b>입니다. 관할 국유림관리소(전국 27개소)의 서류 검토·현지 확인·감정평가를 거쳐 매수 여부가 결정됩니다.</p></div></div>' +
        '<div class="auto-checks">' + rows + '</div></div>' +
      '<div class="res-card"><h4 class="res-h">💰 10년 연금 추정 (공고문 구조 단순화 · 참고 추정치)</h4>' +
        '<div class="d-grid">' +
          '<div class="d-cell"><div class="k">예상 매매대금(감정평가액 추정)</div><div class="v">' + man(P) + '</div></div>' +
          '<div class="d-cell"><div class="k">1회차 우선 지급 (매매대금 40% 이내)</div><div class="v">' + man(pre) + '</div></div>' +
          '<div class="d-cell"><div class="k">월 지급금 추정 (평균 · 120개월)</div><div class="v" style="color:#0E7F6E">약 ' + man(month) + '</div></div>' +
          '<div class="d-cell"><div class="k">10년 총 수령 추정 (선지급 포함)</div><div class="v">' + man(total10) + '</div></div>' +
        '</div>' +
        '<p class="muted">구성: 잔여 대금 60% 원금 균등(120개월) + 이자(연 2.0% 가정) + 지가상승보상(연 2.85% 가정)을 단순 평균한 추정치입니다. 실제 금액은 산림청 "산지연금형 사유림매수 금액산정프로그램"과 계약·약정서에 따릅니다.</p></div>' +
      '<div class="disclaimer">공고문 요건(2026년도 공·사유림 매수계획 공고): 매수하지 않는 산림 — 저당권·지상권 등 사권 설정, 입목등록·입목등기, 지적공부·등기부 불일치, 공유자 전원 승낙 없는 공유(산지연금형은 법인소유·5인 이상 공유 불가, 30ha 이상 예외), 소송 중, 개발절차 진행 중, 최근 1년 내 소유권 변동(상속·증여 예외), 국유림 확대·집단화 불가, 자연공원 공원구역·국가지정문화유산구역, 기준단가 초과. 매수승낙서 접수 연중, 감정평가 2인(허가구역 3인) 산술평균, 지급기간 10년(120개월).</div>';
  }
  function SANJI_LABEL_PG(s) { return { '임업용': '임업용산지', '공익용': '공익용산지', '준보전': '준보전산지', '제한': '산지전용제한지역' }[s] || s; }

  /* ============================================================
     탭 3: 12대 수익 아이템 · 계산기 · 허브
     ============================================================ */
  function renderStrategyTable() {
    var tb = $('#strategyTableBody'); if (!tb) return;
    tb.innerHTML = STRATEGIES.map(function (s) {
      return '<tr>' +
        '<td data-label="번호" class="cmp-num"><b>' + s.num + '</b></td>' +
        '<td data-label="수익 아이템" class="cmp-title"><b>' + s.emoji + ' ' + esc(s.name) + '</b></td>' +
        '<td data-label="예상 첫 수익 시점"><span class="badge badge-timing">' + esc(s.timing) + '</span></td>' +
        '<td data-label="적합 산지구분">' + esc(s.sanji) + '</td>' +
        '<td data-label="초기 비용">' + esc(s.cost) + '</td>' +
        '<td data-label="수익 구조">' + esc(s.revenue) + '</td>' +
        '<td data-label="인허가 난이도">' + esc(s.difficulty) + '</td>' +
        '<td data-label="공식 신청처">' + esc(s.agency) + '</td>' +
      '</tr>';
    }).join('');
  }
  function renderStrategyCards() {
    var wrap = $('#strategyCardsWrap'); if (!wrap) return;
    wrap.innerHTML = STRATEGIES.map(function (s) {
      var steps = s.steps.map(function (st) {
        return '<div class="tl-step"><div class="tl-dot"></div><div class="tl-body">' +
          '<div class="tl-head"><span class="tl-n">' + esc(st.n) + '</span><b>' + esc(st.name) + '</b><span class="tl-period">⏳ ' + esc(st.period) + '</span></div>' +
          '<div class="tl-row"><span class="k">핵심 서류·기관</span><span>' + esc(st.docs) + '</span></div>' +
          '<div class="tl-row risk"><span class="k">병목·탈락 리스크</span><span>' + esc(st.risk) + '</span></div>' +
          '</div></div>';
      }).join('');
      return '<article class="strat-card" id="strat-' + s.id + '">' +
        '<div class="strat-head"><span class="strat-num">' + s.num + '</span><h3>' + s.emoji + ' ' + esc(s.name) + '</h3><span class="badge badge-timing">⏱ ' + esc(s.timing) + '</span></div>' +
        '<p class="strat-sum">' + esc(s.summary) + '</p>' +
        '<div class="strat-grid">' +
          '<div><div class="k">적합 산지구분</div><div>' + esc(s.sanji) + '</div></div>' +
          '<div><div class="k">초기 비용</div><div>' + esc(s.cost) + '</div></div>' +
          '<div><div class="k">수익 구조</div><div>' + esc(s.revenue) + '</div></div>' +
          '<div><div class="k">인허가 난이도</div><div>' + esc(s.difficulty) + '</div></div>' +
          '<div><div class="k">공식 신청처</div><div>' + esc(s.agency) + '</div></div>' +
          '<div><div class="k">예상 첫 수익 발생 시점 (추정)</div><div><b>' + esc(s.timing) + '</b> — ' + esc(s.timingDetail) + '</div></div>' +
        '</div>' +
        '<div class="strat-law">⚖️ ' + esc(s.law) + '</div>' +
        '<h4 class="tl-title">🧭 수익 실현 5단계 로드맵</h4>' +
        '<div class="timeline">' + steps + '</div>' +
        '</article>';
    }).join('');
  }

  function calcDefaultRev(strat) {
    // 가정 단가(원/평/년) — 제도 기준 참고용 보수적 기본값(직접 수정 가능)
    var D = { farmland: 300, develop: 2500, pension: 0, carbon: 150, subsidy: 200, crops: 700, stay: 2000, warehouse: 0, solar: 3500, timber: 500, burial: 0, greenbelt: 0 };
    return D[strat] || 0;
  }
  function calcDefaultDev(strat) {
    var D = { farmland: 12000, develop: 60000, pension: 500, carbon: 3000, subsidy: 200, crops: 8000, stay: 45000, warehouse: 30000, solar: 50000, timber: 3000, burial: 80000, greenbelt: 0 };
    return D[strat] || 0;
  }
  function renderCalcStrategyOptions() {
    var sel = $('#calcStrategy'); if (!sel) return;
    sel.innerHTML = STRATEGIES.map(function (s) { return '<option value="' + s.id + '">' + s.num + '. ' + s.emoji + ' ' + esc(s.name) + '</option>'; }).join('');
    syncCalcDefaults();
  }
  function syncCalcDefaults() {
    var sel = $('#calcStrategy'); if (!sel) return;
    var st = sel.value;
    $('#calcRev').value = calcDefaultRev(st);
    $('#calcDev').value = calcDefaultDev(st);
  }
  function runCalc() {
    var sid = $('#calcStrategy').value;
    var s = STRATEGIES.filter(function (x) { return x.id === sid; })[0];
    var pyeong = parseFloat($('#calcPyeong').value) || 0;
    var sqm = pyeong * 3.305785;
    var sanji = $('#calcSanji').value;
    var ppp = parseFloat($('#calcPpp').value) || 0;
    var buy = parseFloat($('#calcBuy').value) || 0;
    if (!buy && ppp) buy = Math.round(ppp * pyeong);
    var gongsi = parseFloat($('#calcGongsi').value) || 0;
    var revUnit = parseFloat($('#calcRev').value) || 0;
    var devUnit = parseFloat($('#calcDev').value) || 0;
    var appraisal = parseFloat($('#calcAppraisal').value) || 0;
    var fee = calcAsFee(sqm, sanji, gongsi, sid === 'warehouse' ? '농림어업인창고' : '');
    var devCost = Math.round(devUnit * pyeong);
    var annRev = Math.round(revUnit * pyeong);
    var invest = buy + devCost + fee.total;
    var payback = annRev > 0 ? (invest / annRev) : null;

    var out = '';
    out += '<div class="d-grid">' +
      '<div class="d-cell"><div class="k">수익 아이템 · 예상 첫 수익 시점(추정)</div><div class="v">' + s.emoji + ' ' + esc(s.name) + ' <span class="badge badge-timing">' + esc(s.timing) + '</span></div></div>' +
      '<div class="d-cell"><div class="k">면적</div><div class="v">' + num(Math.round(pyeong)) + '평 (' + num(Math.round(sqm)) + '㎡)</div></div>' +
      '<div class="d-cell"><div class="k">취득가</div><div class="v">' + man(buy) + '</div></div>' +
      '<div class="d-cell"><div class="k">대체산림자원조성비 (2026 고시 기준)</div><div class="v">' + man(fee.total) + (sid === 'warehouse' ? ' <span class="muted">(면제 시 0원 가능)</span>' : '') + '</div></div>' +
      '<div class="d-cell"><div class="k">조성·개발비 가정</div><div class="v">' + man(devCost) + '</div></div>' +
      '<div class="d-cell"><div class="k">초기 투자 합계(추정)</div><div class="v" style="color:#B3261E">' + man(invest) + '</div></div>' +
      '</div>';
    if (sid === 'pension') {
      var P = appraisal || buy;
      var pre = Math.round(P * 0.4), remain = P * 0.6;
      var month = Math.round(remain / 120 + (remain * 0.02 * 10 / 2) / 120 + (P * 0.0285 * 10 / 2) / 120);
      out += '<div class="d-grid">' +
        '<div class="d-cell"><div class="k">예상 매매대금(감정평가액 추정)</div><div class="v">' + man(P) + '</div></div>' +
        '<div class="d-cell"><div class="k">1회차 우선 지급(40% 이내)</div><div class="v">' + man(pre) + '</div></div>' +
        '<div class="d-cell"><div class="k">월 지급금 추정(평균)</div><div class="v" style="color:#0E7F6E">약 ' + man(month) + '</div></div>' +
        '<div class="d-cell"><div class="k">10년 총 수령 추정</div><div class="v">' + man(pre + month * 120) + '</div></div>' +
      '</div>' +
      '<p class="muted">산지연금형은 렌트가 아니라 국가에 토지를 <b>매도</b>하고 대금을 10년간 나눠 받는 구조입니다. 실제 금액은 산림청 금액산정프로그램 기준.</p>';
    } else {
      out += '<div class="d-grid">' +
        '<div class="d-cell"><div class="k">연 예상 수익 (가정 단가 기준)</div><div class="v">' + man(annRev) + ' <span class="muted">(' + num(revUnit) + '원/평/년)</span></div></div>' +
        '<div class="d-cell"><div class="k">단순 회수기간 (조성비 포함, 이자·세금 제외)</div><div class="v">' + (payback ? payback.toFixed(1) + '년' : '수익 단가를 입력하면 계산') + '</div></div>' +
      '</div>';
    }
    out += '<p class="muted" style="margin-top:8px">⚠️ 위 연 수익·회수기간은 입력한 <b>가정 단가</b>에 따른 단순 산술이며 실제 수익·시장가·허가 가능성과 다를 수 있습니다. 대체산림자원조성비만 2026년 산림청 고시 기준입니다.</p>';
    $('#calcResult').innerHTML = out;
  }

  function renderPlatforms() {
    var g = $('#platformGrid'); if (!g) return;
    g.innerHTML = PLATFORMS.map(function (p) {
      return '<div class="plat"><h3>' + p.emoji + ' ' + esc(p.name) + '</h3><div class="org">' + esc(p.org) + ' · 공식 무료</div>' +
        '<ul>' + p.checks.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>' +
        '<a class="go" href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer">' + esc(p.name) + ' 바로가기 ↗</a></div>';
    }).join('');
  }

  function renderRoadmap() {
    var steps = $('#roadmapSteps');
    if (steps) steps.innerHTML = ROADMAP6.map(function (s) {
      return '<div class="step"><div><span class="num">' + s.n + '</span><b>' + esc(s.t) + '</b></div><p>' + esc(s.p) + '</p></div>';
    }).join('');
    var tb = $('#fiveStageBody');
    if (tb) tb.innerHTML = FIVE_STAGE.map(function (s) {
      return '<tr>' +
        '<td data-label="단계" class="cmp-title"><b>' + esc(s.s) + ' · ' + esc(s.t) + '</b></td>' +
        '<td data-label="핵심 내용">' + esc(s.t) + '</td>' +
        '<td data-label="주요 서류·기관">' + esc(s.docs) + '</td>' +
        '<td data-label="소요 기간">' + esc(s.period) + '</td>' +
        '<td data-label="병목·주의점">' + esc(s.risk) + '</td>' +
      '</tr>';
    }).join('');
    var f6 = $('#failTop6');
    if (f6) f6.innerHTML = FAIL_TOP6.map(function (f) {
      return '<div class="case-item"><b>' + esc(f.t) + '</b><p>' + esc(f.d) + '</p></div>';
    }).join('');
  }

  /* ============================================================
     모달 · 이벤트
     ============================================================ */
  function openModal(id) { var m = $('#' + id); if (m) { m.hidden = false; document.body.style.overflow = 'hidden'; } }
  function closeModal(id) { var m = $('#' + id); if (m) { m.hidden = true; document.body.style.overflow = ''; } }

  function bindEvents() {
    TABS.forEach(function (t) {
      var tb = $('#' + t.tab);
      if (tb) tb.addEventListener('click', function () { showTab(t.view); if (history.replaceState) history.replaceState(null, '', t.hash); });
    });
    window.addEventListener('hashchange', applyHash);
    document.addEventListener('appgate:change', function () { renderCards(); });

    // 필터
    ['fRegion', 'fPrice', 'fPpp', 'fType', 'fSort'].forEach(function (id) {
      var el = $('#' + id); if (!el) return;
      el.addEventListener('change', function () {
        state.region = $('#fRegion').value; state.price = $('#fPrice').value; state.ppp = $('#fPpp').value;
        state.type = $('#fType').value; state.sort = $('#fSort').value;
        renderCards();
      });
    });

    // 카드/모달 클릭 위임
    document.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-act]') : null;
      if (btn) {
        var act = btn.getAttribute('data-act'), id = btn.getAttribute('data-id');
        if (act === 'analyze') { analyzeFromItem(id); }
        else if (act === 'detail') { openDetail(id); }
        else if (act === 'check') { openCheck(id); }
        return;
      }
      var cl = e.target.closest ? e.target.closest('[data-close]') : null;
      if (cl) { closeModal(cl.getAttribute('data-close')); return; }
      var ha = e.target.closest ? e.target.closest('[data-ha]') : null;
      if (ha) {
        var idx = parseInt(ha.getAttribute('data-h'), 10);
        if (ha.getAttribute('data-ha') === 'load') loadHistory(idx); else deleteHistory(idx);
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeModal('detailModal'); closeModal('checkModal'); }
    });

    // 히어로 버튼
    var b1 = $('#heroAnalyzerBtn'); if (b1) b1.addEventListener('click', function () { showTab('viewAnalyzer'); });
    var b2 = $('#heroStrategiesBtn'); if (b2) b2.addEventListener('click', function () { showTab('viewStrategies'); });
    var b3 = $('#heroCalcBtn'); if (b3) b3.addEventListener('click', function () { var el = $('#profitCalc'); if (el) el.scrollIntoView({ behavior: 'smooth' }); });
    var b4 = $('#heroHubBtn'); if (b4) b4.addEventListener('click', function () { var el = $('#platformHub'); if (el) el.scrollIntoView({ behavior: 'smooth' }); });

    // 앱 설치 버튼
    var inst = $('#topInstall');
    if (inst) inst.addEventListener('click', function () {
      if (window.PWAInstall && typeof window.PWAInstall.open === 'function') window.PWAInstall.open();
      else toast('브라우저 메뉴에서 "홈 화면에 추가"를 선택해 주세요.');
    });

    // 판독기
    var sqmEl = $('#anSqm'), pyEl = $('#anPyeong');
    if (sqmEl) sqmEl.addEventListener('input', function () { syncArea('sqm'); });
    if (pyEl) pyEl.addEventListener('input', function () { syncArea('pyeong'); });
    var runBtn = $('#anRunBtn'); if (runBtn) runBtn.addEventListener('click', function () { runAnalyzer(true); });
    var printBtn = $('#anPrintBtn'); if (printBtn) printBtn.addEventListener('click', function () { window.print(); });
    var resetBtn = $('#anResetBtn'); if (resetBtn) resetBtn.addEventListener('click', function () {
      $('#anPurpose').value = '전원주택'; $('#anSanji').value = '준보전'; $('#anSqm').value = 1650; syncArea('sqm');
      $('#anSlope').value = '15'; $('#anStock').value = '120'; $('#anAlt').value = '20'; $('#anRoad').value = 'landlocked';
      $('#anZone').value = 'none'; $('#anRights').value = 'none'; $('#anGongsi').value = 0; $('#anUse').value = 'forest';
      toast('초기화했습니다.');
    });
    // 산지연금
    var pgBtn = $('#pgRunBtn'); if (pgBtn) pgBtn.addEventListener('click', runPension);
    var pgFrom = $('#pgFromAfterBtn'); if (pgFrom) pgFrom.addEventListener('click', function () {
      var I = readAnInputs();
      $('#pgSanji').value = (I.sanji === '제한지역' ? '제한' : I.sanji);
      $('#pgSqm').value = Math.round(I.sqm);
      $('#pgSlope').value = I.slope > 30 ? '35' : '25';
      toast('위 판독 입력값(산지구분·면적·경사)을 가져왔습니다.');
    });
    // 계산기
    var cSel = $('#calcStrategy'); if (cSel) cSel.addEventListener('change', syncCalcDefaults);
    var cRun = $('#calcRunBtn'); if (cRun) cRun.addEventListener('click', runCalc);
  }

  /* 레이더 물건 → 판독기 자동 입력 */
  function analyzeFromItem(id) {
    if (!isFreeItem(id) && gateNeed('물건별 판독기 자동 분석은 이용 코드로 열람합니다.')) return;
    var it = ITEMS.filter(function (x) { return x.id === id; })[0]; if (!it) return;
    closeModal('detailModal');
    showTab('viewAnalyzer');
    var sanji = '준보전';
    if (it.sanji_type.indexOf('공익용') >= 0) sanji = '공익용';
    else if (it.sanji_type.indexOf('임업용') >= 0) sanji = '임업용';
    else if (it.sanji_type.indexOf('제한') >= 0) sanji = '제한지역';
    else if (it.sanji_type.indexOf('준보전') >= 0) sanji = '준보전';
    else sanji = '준보전';
    $('#anSanji').value = sanji;
    $('#anSqm').value = Math.round(it.area_sqm); syncArea('sqm');
    // 경사: 원문에 급경사면 30°, 완경사 10°, 그 외 20°
    var slope = 20;
    if (it.env_text.indexOf('완경사') >= 0) slope = 10;
    else if (it.env_text.indexOf('급경사') >= 0) slope = 30;
    $('#anSlope').value = String(slope);
    $('#anStock').value = '120';
    $('#anAlt').value = '20';
    // 도로
    var road = 'landlocked';
    if (it.road.indexOf('지목상') >= 0) road = 'jimok';
    else if (it.road.indexOf('포장도로') >= 0 || it.road.indexOf('관습상') >= 0) road = 'existing';
    else if (it.road.indexOf('임도') >= 0) road = 'current';
    else if (it.road.indexOf('인접지') >= 0) road = 'neighbor';
    else if (it.road.indexOf('맹지') >= 0 && it.road.indexOf('접') < 0) road = 'landlocked';
    $('#anRoad').value = road;
    // 그린벨트·산림보호구역
    var zone = 'none';
    if (it.land_use.indexOf('개발제한구역') >= 0) zone = 'gb';
    else if (it.land_use.indexOf('산림보호구역') >= 0) zone = 'forest';
    $('#anZone').value = zone;
    // 권리
    var rights = 'none';
    if (it.flags.indexOf('지분매각') >= 0) rights = 'share';
    else if (it.flags.indexOf('분묘기지권 소지') >= 0) rights = 'grave';
    else if (it.flags.indexOf('법정지상권') >= 0) rights = 'superficies';
    $('#anRights').value = rights;
    // 목적: 유형에 따라 첫 번째 추천 전략에 맞춤
    var st = it.strategies[0], purpose = '전원주택';
    if (st === 'farmland') purpose = '전';
    else if (st === 'develop') purpose = '전원주택';
    else if (st === 'stay') purpose = '야영장';
    else if (st === 'subsidy' || st === 'timber' || st === 'carbon') purpose = '산림경영';
    $('#anPurpose').value = purpose;
    $('#anGongsi').value = 0; $('#anUse').value = 'forest';
    runAnalyzer(true);
    toast('물건 정보를 판독기에 넣었습니다: ' + it.title);
  }

  /* ============================================================
     초기화
     ============================================================ */
  function init() {
    if ($('#heroBaseDate')) $('#heroBaseDate').textContent = META.base_date || '2026-12-31';
    if ($('#footBaseDate')) $('#footBaseDate').textContent = META.base_date || '2026-12-31';
    renderStats(); renderRegionFilter(); renderCards();
    renderHistory();
    renderStrategyTable(); renderStrategyCards(); renderCalcStrategyOptions(); renderPlatforms(); renderRoadmap();
    bindEvents();
    applyHash();
    // 첫 방문 시 기본 판독 예시 결과 표시(사용자가 버튼을 누르기 전에는 비워 둠)
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
