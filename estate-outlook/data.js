/* ============================================================
   부동산 가격 레이더 v2.0 (구 부동산 시세 예보) — 데이터 모듈
   · 모든 수치는 화면 체험용 "예시·참고 시나리오 데이터"입니다.
   · 공식 원천은 각 카드에 연결된 정부·공공기관 포털에서 확인하세요.
   · 외부 전송 0건: 이 파일은 브라우저 안에서만 읽힙니다.
   ============================================================ */
(function () {
  'use strict';

  var PORTALS = [
    { id: 'rOne', name: '한국부동산원 R-ONE 부동산통계정보', short: 'R-ONE', url: 'https://www.reb.or.kr/r-one/', icon: 'chart', desc: '주택가격지수·매매·전세·임대동향조사 등 공식 부동산 통계' },
    { id: 'molit', name: '국토교통부 실거래가 공개시스템', short: '실거래가', url: 'https://rt.molit.go.kr/', icon: 'home', desc: '아파트·토지·상업업무용 실거래 신고가격 열람과 파일 내려받기' },
    { id: 'ecos', name: '한국은행 경제통계시스템(ECOS)', short: 'ECOS', url: 'https://ecos.bok.or.kr/', icon: 'percent', desc: '기준금리·대출금리·가계신용 등 거시경제 통계' },
    { id: 'applyhome', name: '한국부동산원 청약홈', short: '청약홈', url: 'https://www.applyhome.co.kr/', icon: 'building', desc: '청약 일정·경쟁률·입주 예정 물량·미분양 주택 현황' },
    { id: 'kosis', name: 'KOSIS 국가통계포털', short: 'KOSIS', url: 'https://kosis.kr/', icon: 'people', desc: '인구·세대 이동·소득·소비심리 등 지역 통계' },
    { id: 'dataGo', name: '공공데이터포털', short: '공공데이터', url: 'https://www.data.go.kr/', icon: 'file', desc: '부동산·금리·인구 관련 공공데이터 API와 CSV 파일' }
  ];

  function portal(id) {
    for (var i = 0; i < PORTALS.length; i++) if (PORTALS[i].id === id) return PORTALS[i];
    return PORTALS[0];
  }

  /* 10대 핵심 변수 — 자산 유형별 전용 프리셋(라벨·작동경로·출처) */
  var VAR_SETS = {
    apt: [
      { name: '기준금리·실질 주담대금리 방향', icon: 'percent', source: 'ecos',
        desc: '금리가 내리면 월 상환 부담이 줄고 자산 할인율이 낮아져 매수 여력과 가격에 상승 압력으로 작동합니다.',
        up: '금리 인하·주담대금리 하락', down: '금리 인상·고금리 장기화' },
      { name: 'DSR·LTV·대출규제 강도', icon: 'bank', source: 'dataGo',
        desc: '대출 한도가 조이면 실수요자의 매수 자금이 줄어 수요가 둔화되고, 완화되면 거래가 늘어납니다.',
        up: '규제 완화·한도 확대', down: '규제 강화·한도 축소' },
      { name: '향후 2~3년 입주 예정 물량', icon: 'building', source: 'applyhome',
        desc: '앞으로 입주할 새 아파트가 많으면 공급이 수요를 앞질러 매매·전세 가격에 하향 압력이 생깁니다.',
        up: '입주 물량 감소(공급 부족)', down: '입주 물량 증가(공급 과잉)' },
      { name: '미분양·준공 후 미분양 증감', icon: 'file', source: 'applyhome',
        desc: '미분양이 쌓이면 할인 분양과 가격 기대 하락이 이어지고, 해소되면 가격 회복이 빨라집니다.',
        up: '미분양 감소·해소', down: '미분양 증가·누적' },
      { name: '전세가율 & 전세 만기 압력', icon: 'key', source: 'rOne',
        desc: '전세가율이 높고 만기가 몰리면 임차인의 매수 전환이나 보증금 부담으로 매매·전세 변동성이 커집니다.',
        up: '전세가율 상승·매수 전환 압력', down: '전세가율 하락·역전세 부담' },
      { name: '매매 거래량 활력 (Z-Score)', icon: 'bars', source: 'molit',
        desc: '거래량이 평균보다 크게 늘면 가격이 뒤따라 오르는 경향이, 급감하면 가격 발견이 멈추며 하락 압력이 커집니다.',
        up: '거래량 증가(평균 대비 활발)', down: '거래량 급감(거래 절벽)' },
      { name: '인구·세대 순이동 (유입/유출)', icon: 'people', source: 'kosis',
        desc: '순유입이 이어지면 실수요 기반이 넓어지고, 순유출이 지속되면 수요 기반이 줄어 장기 가격에 부담이 됩니다.',
        up: '인구·세대 순유입', down: '인구·세대 순유출' },
      { name: 'PIR (소득 대비 주택가격) 적정성', icon: 'wallet', source: 'kosis',
        desc: 'PIR이 낮아 소득 대비 가격 부담이 작으면 매수 여력이 남고, 높으면 상승 여력이 제한됩니다.',
        up: 'PIR 낮음(가격 부담 완화)', down: 'PIR 높음(가격 부담 과중)' },
      { name: '세제·재개발·정비사업·정부 정책', icon: 'policy', source: 'dataGo',
        desc: '취득세·양도세·재개발·정비사업·지구 지정 등 정책 변화는 공급과 수요의 기대를 직접 바꿉니다.',
        up: '규제 완화·개발 호재', down: '규제 강화·개발 지연' },
      { name: '매수·매도 심리 지수', icon: 'heart', source: 'kosis',
        desc: '매수 우위 심리가 강하면 호가와 거래가 함께 오르고, 관망이 길어지면 가격 조정이 이어집니다.',
        up: '매수 우위 심리', down: '관망·매도 우위 심리' }
    ],
    land: [
      { name: '기준금리·토지담보대출 금리 방향', icon: 'percent', source: 'ecos',
        desc: '토지는 이자 부담이 큰 자산이라 금리 하락 시 보유·매입 비용이 줄어 상승 압력이 커집니다.',
        up: '금리 인하·조달비용 하락', down: '금리 인상·조달비용 상승' },
      { name: '토지담보대출·PF 규제 강도', icon: 'bank', source: 'dataGo',
        desc: '토지담보대출·PF 규제가 강해지면 개발·매입 자금이 줄어 토지 거래가 위축됩니다.',
        up: '대출·PF 규제 완화', down: '대출·PF 규제 강화' },
      { name: '개발호재·지구 지정·도시계획', icon: 'sparkle', source: 'dataGo',
        desc: '지구 지정·개발계획·산업단지 발표는 토지 수요와 기대 지가를 크게 끌어올립니다.',
        up: '지구 지정·개발계획 발표', down: '지구 해제·개발 지연' },
      { name: '도로·접도·교통 인프라', icon: 'map', source: 'dataGo',
        desc: '도로 접도와 교통 인프라가 좋아지면 활용도와 접근성이 높아져 지가에 상승 압력이 됩니다.',
        up: '도로·철도·IC 등 교통 호재', down: '접근성 취약·교통 소외' },
      { name: '용도지역·건폐율·용적률 활용도', icon: 'land', source: 'dataGo',
        desc: '용도지역과 건폐율·용적률이 개발에 유리하면 활용 가치가 커지고, 규제가 강하면 제약이 됩니다.',
        up: '용도지역 상향·활용도 높음', down: '개발 제한·활용도 낮음' },
      { name: '토지 거래 유동성 (Z-Score)', icon: 'bars', source: 'molit',
        desc: '토지 거래가 평소보다 활발하면 유동성 프리미엄이 붙고, 거래 실종이 길어지면 호가만 남고 하락 압력이 커집니다.',
        up: '거래량 증가·유동성 풍부', down: '거래 실종·유동성 경직' },
      { name: '인구·기업체 순유입', icon: 'people', source: 'kosis',
        desc: '산업체·일자리·인구 유입은 토지에 대한 실수요(주거·상업·산업)를 키웁니다.',
        up: '인구·기업체 순유입', down: '인구·기업체 순유출' },
      { name: '지가 대비 수익성·PIR 적정성', icon: 'wallet', source: 'rOne',
        desc: '지가가 주변 소득·임대수익 대비 과도하게 높으면 상승 여력이 줄고, 저평가면 회복 여력이 생깁니다.',
        up: '지가 저평가·수익성 양호', down: '지가 고평가·수익성 악화' },
      { name: '세제·개발부담금·농지·임야 규제', icon: 'policy', source: 'dataGo',
        desc: '종합부동산세·양도세·개발부담금·농지전용 규제가 완화되면 거래와 개발이 활발해집니다.',
        up: '세제·규제 완화', down: '세제·규제 강화' },
      { name: '토지 투자 심리 지수', icon: 'heart', source: 'kosis',
        desc: '개발 기대감이 커지면 문의와 매입이 늘고, 경기 불확실성이 커지면 관망이 길어집니다.',
        up: '투자 심리 회복', down: '투자 심리 위축' }
    ],
    com: [
      { name: '기준금리·상가담보대출 금리 방향', icon: 'percent', source: 'ecos',
        desc: '금리 하락 시 수익형 부동산의 조달 비용이 줄고 수익률 매력이 커져 가격에 상승 압력이 됩니다.',
        up: '금리 인하·조달비용 하락', down: '금리 인상·조달비용 상승' },
      { name: '대출규제·LTV·임대사업자 규제', icon: 'bank', source: 'dataGo',
        desc: '상가·수익형 대출 한도와 임대사업자 규제가 강해지면 매수 수요가 위축됩니다.',
        up: '규제 완화·한도 확대', down: '규제 강화·한도 축소' },
      { name: '신규 공급·상가 준공 물량', icon: 'building', source: 'rOne',
        desc: '새 상가·오피스 준공이 많으면 임차인 확보 경쟁이 심해져 임대료·권리금에 하락 압력이 생깁니다.',
        up: '신규 공급 감소', down: '신규 공급 증가' },
      { name: '공실률·임대 수요', icon: 'store', source: 'rOne',
        desc: '공실률이 낮고 임차 수요가 꾸준하면 임대료와 권리금이 오르고, 공실이 쌓이면 가격이 내립니다.',
        up: '공실률 하락·임차 수요 증가', down: '공실률 상승·임차 수요 감소' },
      { name: '임대료·권리금 추세', icon: 'key', source: 'molit',
        desc: '임대료와 권리금이 오르면 수익률이 개선되어 상가 가격에 상승 압력으로 이어집니다.',
        up: '임대료·권리금 상승', down: '임대료·권리금 하락' },
      { name: '배후수요·유동인구', icon: 'people', source: 'kosis',
        desc: '아파트·학교·오피스 등 배후수요와 유동인구가 늘면 상권 매출 기반이 커져 수요가 늘어납니다.',
        up: '배후수요·유동인구 증가', down: '배후수요·유동인구 감소' },
      { name: '상권 인구·세대 이동', icon: 'map', source: 'kosis',
        desc: '상권 지역으로 인구·세대가 순유입되면 소비 기반이 넓어지고, 유출되면 상권이 약화됩니다.',
        up: '상권 인구 순유입', down: '상권 인구 순유출' },
      { name: '소득 대비 임대료 부담 (PIR 유사)', icon: 'wallet', source: 'kosis',
        desc: '임대료가 지역 소득 대비 과도하게 높으면 임차인 이탈과 공실 위험이 커집니다.',
        up: '임대 부담 완화·수익성 양호', down: '임대 부담 과중·이탈 위험' },
      { name: '소비심리·상권 활력 지수', icon: 'sparkle', source: 'kosis',
        desc: '소비심리가 회복되면 매출과 상권 활력이 살아나 임대 수요와 가격에 상승 압력이 됩니다.',
        up: '소비심리 회복·매출 증가', down: '소비심리 위축·매출 감소' },
      { name: '매수·매도·임차인 심리 지수', icon: 'heart', source: 'kosis',
        desc: '수익형 부동산에 대한 기대가 커지면 매수 문의가 늘고, 관망이 길어지면 거래가 멈춥니다.',
        up: '매수 우위 심리', down: '관망·매도 우위 심리' }
    ]
  };

  /* 자산 유형별 기본 중요도(가중치)와 밴드 변동성 계수 */
  var ASSETS = [
    { id: 'apt', name: '아파트', icon: 'home', unit: '매매가격', vol: 3.0,
      tagline: '입주 물량 · 전세가율 · PIR 등 주거 수요 변수 중심',
      weights: [9, 8, 8, 7, 8, 7, 7, 6, 8, 6] },
    { id: 'land', name: '토지', icon: 'land', unit: '공시·시세 지가', vol: 4.0,
      tagline: '개발호재 · 도로 · 용도지역 · 인구유입 · 금리 중심',
      weights: [9, 7, 8, 7, 8, 6, 8, 6, 9, 6] },
    { id: 'com', name: '상가·수익형', icon: 'store', unit: '임대·매매 시세', vol: 4.4,
      tagline: '공실률 · 임대료 · 배후수요 · 금리 · 소비심리 중심',
      weights: [9, 7, 7, 9, 9, 8, 8, 6, 8, 6] }
  ];

  /* ============================================================
     전국 17개 시·도 · 전체 시·군·구 (일반구·행정시 포함 252곳)
     · 내장 초기값은 권역 유형별 "구조화 참고 프로파일"이며 실측 공공데이터가 아닙니다.
     · 사용자가 슬라이더로 직접 수정하거나 CSV 업로드로 덮어쓸 수 있습니다.
     ============================================================ */
  var SIDO = [
    { id: "seoul", name: "서울특별시", short: "서울" },
    { id: "busan", name: "부산광역시", short: "부산" },
    { id: "daegu", name: "대구광역시", short: "대구" },
    { id: "incheon", name: "인천광역시", short: "인천" },
    { id: "gwangju", name: "광주광역시", short: "광주" },
    { id: "daejeon", name: "대전광역시", short: "대전" },
    { id: "ulsan", name: "울산광역시", short: "울산" },
    { id: "sejong", name: "세종특별자치시", short: "세종" },
    { id: "gyeonggi", name: "경기도", short: "경기" },
    { id: "gangwon", name: "강원특별자치도", short: "강원" },
    { id: "chungbuk", name: "충청북도", short: "충북" },
    { id: "chungnam", name: "충청남도", short: "충남" },
    { id: "jeonbuk", name: "전북특별자치도", short: "전북" },
    { id: "jeonnam", name: "전라남도", short: "전남" },
    { id: "gyeongbuk", name: "경상북도", short: "경북" },
    { id: "gyeongnam", name: "경상남도", short: "경남" },
    { id: "jeju", name: "제주특별자치도", short: "제주" },
  ];

  var PROFILE_INFO = {
    "metro_prime": { label: "수도권 핵심 프리미엄", icon: "building", desc: "핵심 입지·학군·정비사업 기대가 겹치며 높은 가격 부담(PIR)과 규제에도 매수 심리가 강한 유형입니다." },
    "metro_core": { label: "서울 핵심 생활권", icon: "building", desc: "업무·교통·정비사업 기대와 실수요 유입이 만나 거래 회복이 상대적으로 빠른 서울 핵심 생활권 유형입니다." },
    "metro_mid": { label: "서울 일반 주거권", icon: "building", desc: "실수요 기반이 탄탄하지만 입주 물량과 가격 부담이 변수로 작용하는 서울 일반 주거권 유형입니다." },
    "metro_outer": { label: "서울 외곽 주거권", icon: "home", desc: "가격 부담은 낮지만 인구·거래 활력과 정비사업 추진에 따라 차별화가 큰 서울 외곽 주거권 유형입니다." },
    "capital_newtown": { label: "수도권 신도시·정비 기대", icon: "building", desc: "1기·2기 신도시 정비 기대와 일자리 기반이 버티는 가운데 입주 물량과 가격 부담이 변수인 유형입니다." },
    "capital_general": { label: "수도권 일반 도시", icon: "home", desc: "수도권 접근성과 산업 기반이 장점이지만 공급 물량과 지역별 편차가 큰 수도권 일반 도시 유형입니다." },
    "capital_county": { label: "수도권 외곽 군 지역", icon: "map", desc: "자연환경과 수도권 접근성이 장점이나 정주 인구 기반이 작아 거래 변동성이 큰 군 지역 유형입니다." },
    "newtown_new": { label: "신도시·택지 공급 부담", icon: "building", desc: "대규모 택지·입주 물량과 미분양 부담이 이어져 회복 속도가 더디고 산업·정주 기능 확충이 관건인 유형입니다." },
    "industrial": { label: "산업도시·제조 기반", icon: "building", desc: "산업단지·제조업 일자리가 버티는 가운데 경기 사이클과 인구 유출입이 가격에 크게 작용하는 산업도시 유형입니다." },
    "growth_hub": { label: "산업·교통 개발 호재", icon: "sparkle", desc: "산업단지·교통·개발 호재 기대가 겹치고 상대적으로 낮은 가격 부담이 매수 심리를 받쳐 주는 성장 기대 유형입니다." },
    "regional_core": { label: "지방 광역 핵심 생활권", icon: "building", desc: "지방 대도시의 핵심 생활권·학군·업무 기능이 집중되어 거래 회복이 상대적으로 빠른 유형입니다." },
    "regional_general": { label: "지방 일반 도시", icon: "home", desc: "기존 도심 생활권이 형성된 가운데 인구 유출과 미분양 부담이 변수로 남아 있는 지방 일반 도시 유형입니다." },
    "regional_decline": { label: "지방 조정·공급 부담 도시", icon: "down", desc: "입주 물량과 미분양 부담이 겹쳐 조정 국면이 이어지고 인구 기반 회복이 관건인 지방 도시 유형입니다." },
    "rural_shrink": { label: "농어촌 인구 감소 지역", icon: "map", desc: "정주 인구 감소와 거래 실종이 이어지는 농어촌 유형으로, 저평가 매력과 수요 기반 약화가 공존합니다." },
    "coastal_tour": { label: "관광·해안 지역", icon: "map", desc: "관광·문화·해안 기능 중심의 권역으로 정주 인구 기반은 크지 않아 관광·개발 흐름에 민감한 유형입니다." },
    "jeju_city": { label: "제주 정주·이주 수요", icon: "map", desc: "이주·정주 수요와 관광 기능이 겹치는 제주 지역 유형으로, 인구 순유입과 공급 물량이 핵심 변수입니다." },
  };

  var PROFILES = {
    "metro_prime": { vals: [25, -15, 15, 35, 70, 78, 8, -5, 55, 70], market: 140000 },
    "metro_core": { vals: [15, -25, 5, 25, 50, 55, 15, -5, 40, 45], market: 90000 },
    "metro_mid": { vals: [5, -20, -15, 15, 30, 25, 0, -10, 25, 20], market: 62000 },
    "metro_outer": { vals: [0, -20, -25, 5, 20, 15, -10, -10, 20, 10], market: 48000 },
    "capital_newtown": { vals: [10, -20, -5, 15, 40, 40, 10, -10, 35, 30], market: 78000 },
    "capital_general": { vals: [5, -20, -25, 5, 25, 25, 5, -5, 30, 20], market: 48000 },
    "capital_county": { vals: [-15, -5, -45, -45, -10, -35, -20, 5, 10, -20], market: 18000 },
    "newtown_new": { vals: [-10, -10, -65, -60, -10, -40, -20, -5, 5, -35], market: 42000 },
    "industrial": { vals: [0, 0, -25, -15, 15, 15, -15, 5, 25, 10], market: 30000 },
    "growth_hub": { vals: [-10, 10, -15, -10, 20, 30, 35, 20, 65, 35], market: 28000 },
    "regional_core": { vals: [0, -10, -25, -20, 20, 20, -5, -10, 25, 15], market: 45000 },
    "regional_general": { vals: [-5, -5, -40, -40, 5, -20, -25, -10, 15, -20], market: 26000 },
    "regional_decline": { vals: [-10, -5, -55, -55, -5, -35, -35, -5, 5, -35], market: 18000 },
    "rural_shrink": { vals: [-15, -5, -60, -60, -15, -45, -55, 10, 5, -40], market: 12000 },
    "coastal_tour": { vals: [-10, 5, -35, -35, 5, 0, -10, 10, 35, 0], market: 20000 },
    "jeju_city": { vals: [0, -10, -30, -20, 25, 15, 20, -15, 20, 15], market: 32000 },
  };

  /* 대표 권역(앵커) 14곳 — 12개 대표 권역 프리셋의 기존 구조화 예시값을 그대로 승계 */
  var ANCHORS = {
    "gangnam": { vals: [30, -10, 25, 40, 80, 90, 10, 0, 65, 90], market: 185000, summary: "서울 핵심 입지·학군·재건축 기대가 겹치며 높은 가격 부담(PIR)과 규제에도 매수 심리가 강한 대표 프리미엄 권역입니다." },
    "mapo": { vals: [15, -20, 5, 25, 55, 65, 25, 0, 45, 55], market: 115000, summary: "한강변·신흥 업무지구·재개발 기대와 실수요 유입이 만나는 권역으로 거래 회복이 빠른 편입니다." },
    "seongdong": { vals: [15, -20, 5, 25, 55, 65, 25, 0, 45, 55], market: 125000, summary: "성수·왕십리 등 업무·문화·정비사업 기대와 실수요가 겹치는 서울 동부 핵심 권역입니다." },
    "bundang": { vals: [10, -15, 0, 20, 40, 40, 10, -10, 35, 35], market: 98000, summary: "1기 신도시 정비 기대와 판교·제2판교 일자리 기반이 버티는 가운데 입주 물량과 가격 부담이 변수입니다." },
    "songdo": { vals: [-15, -5, -80, -70, -15, -45, -35, -10, -10, -50], market: 52000, summary: "대규모 입주 물량과 미분양 부담이 이어져 회복 속도가 더디고, 산업·국제업무 기능의 회복이 관건입니다." },
    "haeundae": { vals: [0, -10, -40, -30, 25, 20, -20, -10, 30, 20], market: 68000, summary: "초고가·관광·업무 기능이 집중된 부산 대표 권역으로 가격 부담이 높아 거래 회복이 천천히 나타납니다." },
    "suyeong": { vals: [0, -5, -25, -20, 20, 20, -5, -10, 25, 15], market: 62000, summary: "광안리·센텀 등 핵심 생활권을 가진 중가격대 권역으로 수급 균형이 비교적 안정적입니다." },
    "busan-nam": { vals: [0, -10, -20, -15, 15, 10, -5, -10, 20, 10], market: 52000, summary: "문현·대연 등 업무·주거 기능이 섞인 부산 남부 생활권으로 수급 균형이 비교적 안정적입니다." },
    "suseong": { vals: [-10, 0, -70, -80, -20, -60, -60, -30, -10, -55], market: 52000, summary: "학군·프리미엄 입지로 버텨 왔으나 미분양과 입주 물량 부담이 겹쳐 조정 국면이 이어지고 있습니다." },
    "yuseong": { vals: [-15, 0, -80, -80, -10, -50, -45, -10, 5, -40], market: 38000, summary: "연구단지·대덕 산업 기반은 탄탄하지만 입주 물량과 미분양 부담으로 가격 회복이 지연되고 있습니다." },
    "sejong": { vals: [-15, 0, -90, -90, -25, -60, -15, 0, 5, -55], market: 36000, summary: "행정중심도시 특성상 공급·입주 물량 충격이 크게 반영되어 조정 국면이 장기화된 권역입니다." },
    "pohang-north": { vals: [-10, 15, -5, -10, 25, 40, 50, 35, 90, 50], market: 32000, summary: "흥해·장량 생활권과 산업·개발 호재 기대가 겹치고 상대적으로 낮은 가격 부담이 매수 심리를 받쳐 주는 권역입니다." },
    "pohang-south": { vals: [-10, 10, -25, -30, 15, 15, -5, 15, 45, 5], market: 27000, summary: "도심·포항운전기반 등 기존 생활권이 형성된 가운데 인구 유출과 미분양 부담이 변수로 남아 있습니다." },
    "gyeongju": { vals: [-10, 10, -35, -40, 10, 10, -10, 15, 40, -5], market: 23000, summary: "관광·문화유산·보문 관광단지 기능이 중심인 권역으로, 정주 인구 기반은 크지 않아 관광·개발 흐름에 민감합니다." },
  };

  var NATIONAL = [
    ["seoul-gangnam", "강남구", "강남구", "seoul", "자치구", "metro_prime", "gangnam"],
    ["seoul-gangdong", "강동구", "강동구", "seoul", "자치구", "metro_core", ""],
    ["seoul-gangbuk", "강북구", "강북구", "seoul", "자치구", "metro_outer", ""],
    ["seoul-gangseo", "강서구", "강서구", "seoul", "자치구", "metro_mid", ""],
    ["seoul-gwanak", "관악구", "관악구", "seoul", "자치구", "metro_mid", ""],
    ["seoul-gwangjin", "광진구", "광진구", "seoul", "자치구", "metro_core", ""],
    ["seoul-guro", "구로구", "구로구", "seoul", "자치구", "metro_mid", ""],
    ["seoul-geumcheon", "금천구", "금천구", "seoul", "자치구", "metro_outer", ""],
    ["seoul-nowon", "노원구", "노원구", "seoul", "자치구", "metro_mid", ""],
    ["seoul-dobong", "도봉구", "도봉구", "seoul", "자치구", "metro_outer", ""],
    ["seoul-dongdaemun", "동대문구", "동대문구", "seoul", "자치구", "metro_mid", ""],
    ["seoul-dongjak", "동작구", "동작구", "seoul", "자치구", "metro_core", ""],
    ["seoul-mapo", "마포구", "마포구", "seoul", "자치구", "metro_core", "mapo"],
    ["seoul-seodaemun", "서대문구", "서대문구", "seoul", "자치구", "metro_core", ""],
    ["seoul-seocho", "서초구", "서초구", "seoul", "자치구", "metro_prime", ""],
    ["seoul-seongdong", "성동구", "성동구", "seoul", "자치구", "metro_core", "seongdong"],
    ["seoul-seongbuk", "성북구", "성북구", "seoul", "자치구", "metro_mid", ""],
    ["seoul-songpa", "송파구", "송파구", "seoul", "자치구", "metro_prime", ""],
    ["seoul-yangcheon", "양천구", "양천구", "seoul", "자치구", "metro_core", ""],
    ["seoul-yeongdeungpo", "영등포구", "영등포구", "seoul", "자치구", "metro_core", ""],
    ["seoul-yongsan", "용산구", "용산구", "seoul", "자치구", "metro_core", ""],
    ["seoul-eunpyeong", "은평구", "은평구", "seoul", "자치구", "metro_mid", ""],
    ["seoul-jongno", "종로구", "종로구", "seoul", "자치구", "metro_core", ""],
    ["seoul-jung", "중구", "중구", "seoul", "자치구", "metro_core", ""],
    ["seoul-jungnang", "중랑구", "중랑구", "seoul", "자치구", "metro_outer", ""],
    ["busan-jung", "중구", "부산 중구", "busan", "자치구", "regional_general", ""],
    ["busan-seo", "서구", "부산 서구", "busan", "자치구", "regional_general", ""],
    ["busan-dong", "동구", "부산 동구", "busan", "자치구", "regional_general", ""],
    ["busan-yeongdo", "영도구", "영도구", "busan", "자치구", "regional_general", ""],
    ["busan-busanjin", "부산진구", "부산진구", "busan", "자치구", "regional_core", ""],
    ["busan-dongnae", "동래구", "동래구", "busan", "자치구", "regional_core", ""],
    ["busan-nam", "남구", "부산 남구", "busan", "자치구", "regional_core", "busan-nam"],
    ["busan-buk", "북구", "부산 북구", "busan", "자치구", "regional_general", ""],
    ["busan-haeundae", "해운대구", "해운대구", "busan", "자치구", "regional_core", "haeundae"],
    ["busan-saha", "사하구", "사하구", "busan", "자치구", "regional_general", ""],
    ["busan-geumjeong", "금정구", "금정구", "busan", "자치구", "regional_core", ""],
    ["busan-gangseo", "강서구", "부산 강서구", "busan", "자치구", "regional_general", ""],
    ["busan-yeonje", "연제구", "연제구", "busan", "자치구", "regional_core", ""],
    ["busan-suyeong", "수영구", "수영구", "busan", "자치구", "regional_core", "suyeong"],
    ["busan-sasang", "사상구", "사상구", "busan", "자치구", "regional_general", ""],
    ["busan-gijang", "기장군", "기장군", "busan", "군", "regional_general", ""],
    ["daegu-jung", "중구", "대구 중구", "daegu", "자치구", "regional_general", ""],
    ["daegu-dong", "동구", "대구 동구", "daegu", "자치구", "regional_general", ""],
    ["daegu-seo", "서구", "대구 서구", "daegu", "자치구", "regional_general", ""],
    ["daegu-nam", "남구", "대구 남구", "daegu", "자치구", "regional_general", ""],
    ["daegu-buk", "북구", "대구 북구", "daegu", "자치구", "regional_general", ""],
    ["daegu-suseong", "수성구", "수성구", "daegu", "자치구", "regional_core", "suseong"],
    ["daegu-dalseo", "달서구", "달서구", "daegu", "자치구", "regional_general", ""],
    ["daegu-dalseong", "달성군", "달성군", "daegu", "군", "newtown_new", ""],
    ["daegu-gunwi", "군위군", "군위군", "daegu", "군", "rural_shrink", ""],
    ["incheon-jung", "중구", "인천 중구", "incheon", "자치구", "newtown_new", ""],
    ["incheon-dong", "동구", "인천 동구", "incheon", "자치구", "regional_general", ""],
    ["incheon-michuhol", "미추홀구", "미추홀구", "incheon", "자치구", "capital_general", ""],
    ["incheon-yeonsu", "연수구", "연수구", "incheon", "자치구", "newtown_new", "songdo"],
    ["incheon-namdong", "남동구", "남동구", "incheon", "자치구", "capital_general", ""],
    ["incheon-bupyeong", "부평구", "부평구", "incheon", "자치구", "capital_general", ""],
    ["incheon-gyeyang", "계양구", "계양구", "incheon", "자치구", "capital_general", ""],
    ["incheon-seo", "서구", "인천 서구", "incheon", "자치구", "capital_newtown", ""],
    ["incheon-ganghwa", "강화군", "강화군", "incheon", "군", "rural_shrink", ""],
    ["incheon-ongjin", "옹진군", "옹진군", "incheon", "군", "rural_shrink", ""],
    ["gwangju-dong", "동구", "광주 동구", "gwangju", "자치구", "regional_general", ""],
    ["gwangju-seo", "서구", "광주 서구", "gwangju", "자치구", "regional_core", ""],
    ["gwangju-nam", "남구", "광주 남구", "gwangju", "자치구", "regional_general", ""],
    ["gwangju-buk", "북구", "광주 북구", "gwangju", "자치구", "regional_general", ""],
    ["gwangju-gwangsan", "광산구", "광산구", "gwangju", "자치구", "regional_core", ""],
    ["daejeon-dong", "동구", "대전 동구", "daejeon", "자치구", "regional_general", ""],
    ["daejeon-jung", "중구", "대전 중구", "daejeon", "자치구", "regional_general", ""],
    ["daejeon-seo", "서구", "대전 서구", "daejeon", "자치구", "regional_core", ""],
    ["daejeon-yuseong", "유성구", "유성구", "daejeon", "자치구", "regional_core", "yuseong"],
    ["daejeon-daedeok", "대덕구", "대덕구", "daejeon", "자치구", "regional_general", ""],
    ["ulsan-jung", "중구", "울산 중구", "ulsan", "자치구", "regional_general", ""],
    ["ulsan-nam", "남구", "울산 남구", "ulsan", "자치구", "industrial", ""],
    ["ulsan-dong", "동구", "울산 동구", "ulsan", "자치구", "industrial", ""],
    ["ulsan-buk", "북구", "울산 북구", "ulsan", "자치구", "regional_core", ""],
    ["ulsan-ulju", "울주군", "울주군", "ulsan", "군", "industrial", ""],
    ["sejong-sejong", "세종특별자치시", "세종", "sejong", "특별자치시", "newtown_new", "sejong"],
    ["gyeonggi-suwon-jangan", "수원시 장안구", "수원 장안", "gyeonggi", "일반구", "capital_general", ""],
    ["gyeonggi-suwon-gwonseon", "수원시 권선구", "수원 권선", "gyeonggi", "일반구", "capital_general", ""],
    ["gyeonggi-suwon-paldal", "수원시 팔달구", "수원 팔달", "gyeonggi", "일반구", "capital_general", ""],
    ["gyeonggi-suwon-yeongtong", "수원시 영통구", "수원 영통", "gyeonggi", "일반구", "capital_newtown", ""],
    ["gyeonggi-seongnam-sujeong", "성남시 수정구", "성남 수정", "gyeonggi", "일반구", "capital_general", ""],
    ["gyeonggi-seongnam-jungwon", "성남시 중원구", "성남 중원", "gyeonggi", "일반구", "capital_general", ""],
    ["gyeonggi-seongnam-bundang", "성남시 분당구", "성남 분당", "gyeonggi", "일반구", "capital_newtown", "bundang"],
    ["gyeonggi-goyang-deogyang", "고양시 덕양구", "고양 덕양", "gyeonggi", "일반구", "capital_general", ""],
    ["gyeonggi-goyang-ilsandong", "고양시 일산동구", "고양 일산동", "gyeonggi", "일반구", "capital_newtown", ""],
    ["gyeonggi-goyang-ilsanseo", "고양시 일산서구", "고양 일산서", "gyeonggi", "일반구", "capital_newtown", ""],
    ["gyeonggi-yongin-cheoin", "용인시 처인구", "용인 처인", "gyeonggi", "일반구", "growth_hub", ""],
    ["gyeonggi-yongin-giheung", "용인시 기흥구", "용인 기흥", "gyeonggi", "일반구", "capital_newtown", ""],
    ["gyeonggi-yongin-suji", "용인시 수지구", "용인 수지", "gyeonggi", "일반구", "capital_newtown", ""],
    ["gyeonggi-bucheon-wonmi", "부천시 원미구", "부천 원미", "gyeonggi", "일반구", "capital_general", ""],
    ["gyeonggi-bucheon-sosa", "부천시 소사구", "부천 소사", "gyeonggi", "일반구", "capital_general", ""],
    ["gyeonggi-bucheon-ojeong", "부천시 오정구", "부천 오정", "gyeonggi", "일반구", "capital_general", ""],
    ["gyeonggi-ansan-sangnok", "안산시 상록구", "안산 상록", "gyeonggi", "일반구", "capital_general", ""],
    ["gyeonggi-ansan-danwon", "안산시 단원구", "안산 단원", "gyeonggi", "일반구", "capital_general", ""],
    ["gyeonggi-anyang-manan", "안양시 만안구", "안양 만안", "gyeonggi", "일반구", "capital_general", ""],
    ["gyeonggi-anyang-dongan", "안양시 동안구", "안양 동안", "gyeonggi", "일반구", "capital_newtown", ""],
    ["gyeonggi-hwaseong", "화성시", "화성시", "gyeonggi", "시", "growth_hub", ""],
    ["gyeonggi-pyeongtaek", "평택시", "평택시", "gyeonggi", "시", "growth_hub", ""],
    ["gyeonggi-namyangju", "남양주시", "남양주시", "gyeonggi", "시", "capital_general", ""],
    ["gyeonggi-siheung", "시흥시", "시흥시", "gyeonggi", "시", "capital_general", ""],
    ["gyeonggi-paju", "파주시", "파주시", "gyeonggi", "시", "capital_general", ""],
    ["gyeonggi-gimpo", "김포시", "김포시", "gyeonggi", "시", "capital_general", ""],
    ["gyeonggi-gwangmyeong", "광명시", "광명시", "gyeonggi", "시", "capital_general", ""],
    ["gyeonggi-gunpo", "군포시", "군포시", "gyeonggi", "시", "capital_newtown", ""],
    ["gyeonggi-uiwang", "의왕시", "의왕시", "gyeonggi", "시", "capital_general", ""],
    ["gyeonggi-hanam", "하남시", "하남시", "gyeonggi", "시", "capital_newtown", ""],
    ["gyeonggi-osan", "오산시", "오산시", "gyeonggi", "시", "growth_hub", ""],
    ["gyeonggi-icheon", "이천시", "이천시", "gyeonggi", "시", "capital_general", ""],
    ["gyeonggi-guri", "구리시", "구리시", "gyeonggi", "시", "capital_general", ""],
    ["gyeonggi-yangju", "양주시", "양주시", "gyeonggi", "시", "capital_general", ""],
    ["gyeonggi-pocheon", "포천시", "포천시", "gyeonggi", "시", "capital_general", ""],
    ["gyeonggi-dongducheon", "동두천시", "동두천시", "gyeonggi", "시", "capital_general", ""],
    ["gyeonggi-gwacheon", "과천시", "과천시", "gyeonggi", "시", "capital_newtown", ""],
    ["gyeonggi-yeoju", "여주시", "여주시", "gyeonggi", "시", "capital_general", ""],
    ["gyeonggi-uijeongbu", "의정부시", "의정부시", "gyeonggi", "시", "capital_general", ""],
    ["gyeonggi-anseong", "안성시", "안성시", "gyeonggi", "시", "capital_general", ""],
    ["gyeonggi-gwangju", "광주시", "경기 광주", "gyeonggi", "시", "capital_general", ""],
    ["gyeonggi-gapyeong", "가평군", "가평군", "gyeonggi", "군", "capital_county", ""],
    ["gyeonggi-yangpyeong", "양평군", "양평군", "gyeonggi", "군", "capital_county", ""],
    ["gyeonggi-yeoncheon", "연천군", "연천군", "gyeonggi", "군", "capital_county", ""],
    ["gangwon-chuncheon", "춘천시", "춘천시", "gangwon", "시", "regional_core", ""],
    ["gangwon-wonju", "원주시", "원주시", "gangwon", "시", "regional_core", ""],
    ["gangwon-gangneung", "강릉시", "강릉시", "gangwon", "시", "coastal_tour", ""],
    ["gangwon-donghae", "동해시", "동해시", "gangwon", "시", "regional_decline", ""],
    ["gangwon-taebaek", "태백시", "태백시", "gangwon", "시", "regional_decline", ""],
    ["gangwon-sokcho", "속초시", "속초시", "gangwon", "시", "coastal_tour", ""],
    ["gangwon-samcheok", "삼척시", "삼척시", "gangwon", "시", "regional_decline", ""],
    ["gangwon-hongcheon", "홍천군", "홍천군", "gangwon", "군", "rural_shrink", ""],
    ["gangwon-hoengseong", "횡성군", "횡성군", "gangwon", "군", "rural_shrink", ""],
    ["gangwon-yeongwol", "영월군", "영월군", "gangwon", "군", "rural_shrink", ""],
    ["gangwon-pyeongchang", "평창군", "평창군", "gangwon", "군", "coastal_tour", ""],
    ["gangwon-jeongseon", "정선군", "정선군", "gangwon", "군", "rural_shrink", ""],
    ["gangwon-cheorwon", "철원군", "철원군", "gangwon", "군", "rural_shrink", ""],
    ["gangwon-hwacheon", "화천군", "화천군", "gangwon", "군", "rural_shrink", ""],
    ["gangwon-yanggu", "양구군", "양구군", "gangwon", "군", "rural_shrink", ""],
    ["gangwon-inje", "인제군", "인제군", "gangwon", "군", "rural_shrink", ""],
    ["gangwon-goseong", "고성군", "강원 고성", "gangwon", "군", "coastal_tour", ""],
    ["gangwon-yangyang", "양양군", "양양군", "gangwon", "군", "coastal_tour", ""],
    ["chungbuk-cheongju-sangdang", "청주시 상당구", "청주 상당", "chungbuk", "일반구", "regional_core", ""],
    ["chungbuk-cheongju-seowon", "청주시 서원구", "청주 서원", "chungbuk", "일반구", "regional_general", ""],
    ["chungbuk-cheongju-heungdeok", "청주시 흥덕구", "청주 흥덕", "chungbuk", "일반구", "regional_core", ""],
    ["chungbuk-cheongju-cheongwon", "청주시 청원구", "청주 청원", "chungbuk", "일반구", "growth_hub", ""],
    ["chungbuk-chungju", "충주시", "충주시", "chungbuk", "시", "regional_general", ""],
    ["chungbuk-jecheon", "제천시", "제천시", "chungbuk", "시", "regional_decline", ""],
    ["chungbuk-boeun", "보은군", "보은군", "chungbuk", "군", "rural_shrink", ""],
    ["chungbuk-okcheon", "옥천군", "옥천군", "chungbuk", "군", "rural_shrink", ""],
    ["chungbuk-yeongdong", "영동군", "영동군", "chungbuk", "군", "rural_shrink", ""],
    ["chungbuk-jeungpyeong", "증평군", "증평군", "chungbuk", "군", "rural_shrink", ""],
    ["chungbuk-jincheon", "진천군", "진천군", "chungbuk", "군", "growth_hub", ""],
    ["chungbuk-goesan", "괴산군", "괴산군", "chungbuk", "군", "rural_shrink", ""],
    ["chungbuk-eumseong", "음성군", "음성군", "chungbuk", "군", "growth_hub", ""],
    ["chungbuk-danyang", "단양군", "단양군", "chungbuk", "군", "rural_shrink", ""],
    ["chungnam-cheonan-dongnam", "천안시 동남구", "천안 동남", "chungnam", "일반구", "growth_hub", ""],
    ["chungnam-cheonan-seobuk", "천안시 서북구", "천안 서북", "chungnam", "일반구", "growth_hub", ""],
    ["chungnam-gongju", "공주시", "공주시", "chungnam", "시", "regional_general", ""],
    ["chungnam-boryeong", "보령시", "보령시", "chungnam", "시", "coastal_tour", ""],
    ["chungnam-asan", "아산시", "아산시", "chungnam", "시", "growth_hub", ""],
    ["chungnam-seosan", "서산시", "서산시", "chungnam", "시", "industrial", ""],
    ["chungnam-nonsan", "논산시", "논산시", "chungnam", "시", "regional_general", ""],
    ["chungnam-gyeryong", "계룡시", "계룡시", "chungnam", "시", "regional_general", ""],
    ["chungnam-dangjin", "당진시", "당진시", "chungnam", "시", "industrial", ""],
    ["chungnam-geumsan", "금산군", "금산군", "chungnam", "군", "rural_shrink", ""],
    ["chungnam-buyeo", "부여군", "부여군", "chungnam", "군", "rural_shrink", ""],
    ["chungnam-seocheon", "서천군", "서천군", "chungnam", "군", "rural_shrink", ""],
    ["chungnam-cheongyang", "청양군", "청양군", "chungnam", "군", "rural_shrink", ""],
    ["chungnam-hongseong", "홍성군", "홍성군", "chungnam", "군", "regional_general", ""],
    ["chungnam-yesan", "예산군", "예산군", "chungnam", "군", "rural_shrink", ""],
    ["chungnam-taean", "태안군", "태안군", "chungnam", "군", "coastal_tour", ""],
    ["jeonbuk-jeonju-wansan", "전주시 완산구", "전주 완산", "jeonbuk", "일반구", "regional_core", ""],
    ["jeonbuk-jeonju-deokjin", "전주시 덕진구", "전주 덕진", "jeonbuk", "일반구", "regional_general", ""],
    ["jeonbuk-gunsan", "군산시", "군산시", "jeonbuk", "시", "regional_general", ""],
    ["jeonbuk-iksan", "익산시", "익산시", "jeonbuk", "시", "regional_general", ""],
    ["jeonbuk-jeongeup", "정읍시", "정읍시", "jeonbuk", "시", "regional_decline", ""],
    ["jeonbuk-namwon", "남원시", "남원시", "jeonbuk", "시", "regional_decline", ""],
    ["jeonbuk-gimje", "김제시", "김제시", "jeonbuk", "시", "regional_decline", ""],
    ["jeonbuk-wanju", "완주군", "완주군", "jeonbuk", "군", "growth_hub", ""],
    ["jeonbuk-jinan", "진안군", "진안군", "jeonbuk", "군", "rural_shrink", ""],
    ["jeonbuk-muju", "무주군", "무주군", "jeonbuk", "군", "rural_shrink", ""],
    ["jeonbuk-jangsu", "장수군", "장수군", "jeonbuk", "군", "rural_shrink", ""],
    ["jeonbuk-imsil", "임실군", "임실군", "jeonbuk", "군", "rural_shrink", ""],
    ["jeonbuk-sunchang", "순창군", "순창군", "jeonbuk", "군", "rural_shrink", ""],
    ["jeonbuk-gochang", "고창군", "고창군", "jeonbuk", "군", "rural_shrink", ""],
    ["jeonbuk-buan", "부안군", "부안군", "jeonbuk", "군", "coastal_tour", ""],
    ["jeonnam-mokpo", "목포시", "목포시", "jeonnam", "시", "regional_core", ""],
    ["jeonnam-yeosu", "여수시", "여수시", "jeonnam", "시", "coastal_tour", ""],
    ["jeonnam-suncheon", "순천시", "순천시", "jeonnam", "시", "regional_core", ""],
    ["jeonnam-naju", "나주시", "나주시", "jeonnam", "시", "regional_general", ""],
    ["jeonnam-gwangyang", "광양시", "광양시", "jeonnam", "시", "industrial", ""],
    ["jeonnam-damyang", "담양군", "담양군", "jeonnam", "군", "rural_shrink", ""],
    ["jeonnam-gokseong", "곡성군", "곡성군", "jeonnam", "군", "rural_shrink", ""],
    ["jeonnam-gurye", "구례군", "구례군", "jeonnam", "군", "rural_shrink", ""],
    ["jeonnam-goheung", "고흥군", "고흥군", "jeonnam", "군", "rural_shrink", ""],
    ["jeonnam-boseong", "보성군", "보성군", "jeonnam", "군", "rural_shrink", ""],
    ["jeonnam-hwasun", "화순군", "화순군", "jeonnam", "군", "rural_shrink", ""],
    ["jeonnam-jangheung", "장흥군", "장흥군", "jeonnam", "군", "rural_shrink", ""],
    ["jeonnam-gangjin", "강진군", "강진군", "jeonnam", "군", "rural_shrink", ""],
    ["jeonnam-haenam", "해남군", "해남군", "jeonnam", "군", "rural_shrink", ""],
    ["jeonnam-yeongam", "영암군", "영암군", "jeonnam", "군", "rural_shrink", ""],
    ["jeonnam-muan", "무안군", "무안군", "jeonnam", "군", "regional_general", ""],
    ["jeonnam-hampyeong", "함평군", "함평군", "jeonnam", "군", "rural_shrink", ""],
    ["jeonnam-yeonggwang", "영광군", "영광군", "jeonnam", "군", "rural_shrink", ""],
    ["jeonnam-jangseong", "장성군", "장성군", "jeonnam", "군", "rural_shrink", ""],
    ["jeonnam-wando", "완도군", "완도군", "jeonnam", "군", "coastal_tour", ""],
    ["jeonnam-jindo", "진도군", "진도군", "jeonnam", "군", "rural_shrink", ""],
    ["jeonnam-sinan", "신안군", "신안군", "jeonnam", "군", "coastal_tour", ""],
    ["gyeongbuk-pohang-buk", "포항시 북구", "포항 북구", "gyeongbuk", "일반구", "growth_hub", "pohang-north"],
    ["gyeongbuk-pohang-nam", "포항시 남구", "포항 남구", "gyeongbuk", "일반구", "regional_general", "pohang-south"],
    ["gyeongbuk-gyeongju", "경주시", "경주시", "gyeongbuk", "시", "coastal_tour", "gyeongju"],
    ["gyeongbuk-gimcheon", "김천시", "김천시", "gyeongbuk", "시", "growth_hub", ""],
    ["gyeongbuk-andong", "안동시", "안동시", "gyeongbuk", "시", "regional_general", ""],
    ["gyeongbuk-gumi", "구미시", "구미시", "gyeongbuk", "시", "industrial", ""],
    ["gyeongbuk-yeongju", "영주시", "영주시", "gyeongbuk", "시", "regional_general", ""],
    ["gyeongbuk-yeongcheon", "영천시", "영천시", "gyeongbuk", "시", "regional_general", ""],
    ["gyeongbuk-sangju", "상주시", "상주시", "gyeongbuk", "시", "regional_general", ""],
    ["gyeongbuk-mungyeong", "문경시", "문경시", "gyeongbuk", "시", "regional_decline", ""],
    ["gyeongbuk-gyeongsan", "경산시", "경산시", "gyeongbuk", "시", "regional_core", ""],
    ["gyeongbuk-uiseong", "의성군", "의성군", "gyeongbuk", "군", "rural_shrink", ""],
    ["gyeongbuk-cheongsong", "청송군", "청송군", "gyeongbuk", "군", "rural_shrink", ""],
    ["gyeongbuk-yeongyang", "영양군", "영양군", "gyeongbuk", "군", "rural_shrink", ""],
    ["gyeongbuk-yeongdeok", "영덕군", "영덕군", "gyeongbuk", "군", "coastal_tour", ""],
    ["gyeongbuk-cheongdo", "청도군", "청도군", "gyeongbuk", "군", "rural_shrink", ""],
    ["gyeongbuk-goryeong", "고령군", "고령군", "gyeongbuk", "군", "rural_shrink", ""],
    ["gyeongbuk-seongju", "성주군", "성주군", "gyeongbuk", "군", "rural_shrink", ""],
    ["gyeongbuk-chilgok", "칠곡군", "칠곡군", "gyeongbuk", "군", "industrial", ""],
    ["gyeongbuk-yecheon", "예천군", "예천군", "gyeongbuk", "군", "rural_shrink", ""],
    ["gyeongbuk-bonghwa", "봉화군", "봉화군", "gyeongbuk", "군", "rural_shrink", ""],
    ["gyeongbuk-uljin", "울진군", "울진군", "gyeongbuk", "군", "coastal_tour", ""],
    ["gyeongbuk-ulleung", "울릉군", "울릉군", "gyeongbuk", "군", "coastal_tour", ""],
    ["gyeongnam-changwon-uichang", "창원시 의창구", "창원 의창", "gyeongnam", "일반구", "industrial", ""],
    ["gyeongnam-changwon-seongsan", "창원시 성산구", "창원 성산", "gyeongnam", "일반구", "industrial", ""],
    ["gyeongnam-changwon-masanhappo", "창원시 마산합포구", "창원 마산합포", "gyeongnam", "일반구", "regional_general", ""],
    ["gyeongnam-changwon-masanhoewon", "창원시 마산회원구", "창원 마산회원", "gyeongnam", "일반구", "regional_general", ""],
    ["gyeongnam-changwon-jinhae", "창원시 진해구", "창원 진해", "gyeongnam", "일반구", "industrial", ""],
    ["gyeongnam-jinju", "진주시", "진주시", "gyeongnam", "시", "regional_core", ""],
    ["gyeongnam-tongyeong", "통영시", "통영시", "gyeongnam", "시", "coastal_tour", ""],
    ["gyeongnam-sacheon", "사천시", "사천시", "gyeongnam", "시", "industrial", ""],
    ["gyeongnam-gimhae", "김해시", "김해시", "gyeongnam", "시", "regional_core", ""],
    ["gyeongnam-miryang", "밀양시", "밀양시", "gyeongnam", "시", "regional_general", ""],
    ["gyeongnam-geoje", "거제시", "거제시", "gyeongnam", "시", "industrial", ""],
    ["gyeongnam-yangsan", "양산시", "양산시", "gyeongnam", "시", "capital_general", ""],
    ["gyeongnam-uiryeong", "의령군", "의령군", "gyeongnam", "군", "rural_shrink", ""],
    ["gyeongnam-haman", "함안군", "함안군", "gyeongnam", "군", "industrial", ""],
    ["gyeongnam-changnyeong", "창녕군", "창녕군", "gyeongnam", "군", "rural_shrink", ""],
    ["gyeongnam-goseong", "고성군", "경남 고성", "gyeongnam", "군", "coastal_tour", ""],
    ["gyeongnam-namhae", "남해군", "남해군", "gyeongnam", "군", "coastal_tour", ""],
    ["gyeongnam-hadong", "하동군", "하동군", "gyeongnam", "군", "rural_shrink", ""],
    ["gyeongnam-sancheong", "산청군", "산청군", "gyeongnam", "군", "rural_shrink", ""],
    ["gyeongnam-hamyang", "함양군", "함양군", "gyeongnam", "군", "rural_shrink", ""],
    ["gyeongnam-geochang", "거창군", "거창군", "gyeongnam", "군", "rural_shrink", ""],
    ["gyeongnam-hapcheon", "합천군", "합천군", "gyeongnam", "군", "rural_shrink", ""],
    ["jeju-jeju", "제주시", "제주시", "jeju", "행정시", "jeju_city", ""],
    ["jeju-seogwipo", "서귀포시", "서귀포시", "jeju", "행정시", "jeju_city", ""],
  ];

  function clamp(v) { return Math.max(-100, Math.min(100, Math.round(v))); }
  function hashSeed(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function seededRand(seed) {
    return function () { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  }
  function sidoById(id) { for (var i = 0; i < SIDO.length; i++) if (SIDO[i].id === id) return SIDO[i]; return SIDO[0]; }

  /* 권역별 토지·상가 압력값 파생 */
  function deriveLand(a) {
    return [
      clamp(a[0]),
      clamp(a[1]),
      clamp(a[8] + 5),
      clamp(a[8] * 0.6 + a[6] * 0.4),
      clamp(a[8] * 0.5 + a[2] * 0.3 + 20),
      clamp(a[5] - 10),
      clamp(a[6]),
      clamp(a[7] + 10),
      clamp(a[8]),
      clamp(a[9] - 5)
    ];
  }
  function deriveCom(a) {
    return [
      clamp(a[0]),
      clamp(a[1]),
      clamp(a[2] * 0.8),
      clamp(a[3] - 10),
      clamp(a[5] * 0.7 + a[9] * 0.3),
      clamp(a[6] * 0.5 + a[5] * 0.5),
      clamp(a[6]),
      clamp(a[7] + 15),
      clamp(a[8] * 0.4 + a[9] * 0.6),
      clamp(a[9])
    ];
  }

  var REGIONS = NATIONAL.map(function (n) {
    var id = n[0], name = n[1], short = n[2], sid = n[3], typ = n[4], profile = n[5], anchor = n[6];
    var s = sidoById(sid);
    var pinfo = PROFILE_INFO[profile] || PROFILE_INFO.regional_general;
    var apt, market, summary;
    if (anchor && ANCHORS[anchor]) {
      apt = ANCHORS[anchor].vals.slice();
      market = ANCHORS[anchor].market;
      summary = ANCHORS[anchor].summary;
    } else {
      var base = (PROFILES[profile] || PROFILES.regional_general);
      var rnd = seededRand(hashSeed(id) || 12345);
      apt = base.vals.map(function (v) { return clamp(v + Math.round((rnd() - 0.5) * 22)); });
      market = Math.max(3000, Math.round(base.market * (0.88 + rnd() * 0.28) / 100) * 100);
      summary = s.name + ' ' + name + ' — ' + pinfo.label + ' 유형. ' + pinfo.desc;
    }
    var icon = typ === '군' || typ === '행정시' || sid === 'jeju' ? 'map' : (profile === 'rural_shrink' || profile === 'coastal_tour' ? 'map' : pinfo.icon);
    return {
      id: id, name: name, short: short, sido: sid, sidoName: s.name, sidoShort: s.short, area: s.short + ' ' + name,
      type: typ, icon: icon, profile: profile, profileLabel: pinfo.label, summary: summary,
      badge: '구조화 참고 프로파일', anchor: anchor || '',
      market: market,
      vals: { apt: apt, land: deriveLand(apt), com: deriveCom(apt) }
    };
  });

  /* 빠른 선택 대표 권역 (기존 12개 대표 프리셋 포함 14곳) */
  var QUICK_IDS = ['seoul-gangnam', 'seoul-mapo', 'seoul-seongdong', 'gyeonggi-seongnam-bundang', 'incheon-yeonsu',
    'busan-haeundae', 'busan-suyeong', 'busan-nam', 'daegu-suseong', 'daejeon-yuseong', 'sejong-sejong',
    'gyeongbuk-pohang-buk', 'gyeongbuk-pohang-nam', 'gyeongbuk-gyeongju'];

  /* 장기 시세 시뮬레이터 — 국가 정책 변동 시나리오 (연 기대 변동률 가감, %p) */
  var LT_POLICIES = [
    { id: 'strong', label: '강력 규제', icon: 'shield', delta: -1.0, tone: 'coral',
      desc: '대출·세제 규제가 강화되어 투자 수요와 거래가 위축되는 가정' },
    { id: 'neutral', label: '중립 (현 제도 유지)', icon: 'policy', delta: 0, tone: 'amb',
      desc: '현재 제도·정책 기조가 큰 변화 없이 유지되는 가정' },
    { id: 'relax', label: '공급·세제 완화', icon: 'sparkle', delta: 0.6, tone: 'em',
      desc: '공급 확대와 세제·규제 완화로 거래와 개발이 촉진되는 가정' },
    { id: 'boom', label: '대형 개발·교통 호재', icon: 'star', delta: 1.3, tone: 'vio',
      desc: '대형 개발·교통 호재로 인구 유입과 기대 지가가 높아지는 가정' }
  ];

  /* 변수 값 → 방향 라벨 */
  function levelInfo(v) {
    if (v >= 60) return { key: 'up2', label: '매우 강한 상승 압력', short: '강한 상승', icon: 'up', tone: 'em' };
    if (v >= 25) return { key: 'up1', label: '상승 압력', short: '상승 압력', icon: 'up', tone: 'em' };
    if (v >= 8) return { key: 'up0', label: '약한 상승 압력', short: '약한 상승', icon: 'up', tone: 'teal' };
    if (v > -8) return { key: 'flat', label: '중립 (보합 압력)', short: '중립', icon: 'flat', tone: 'amb' };
    if (v > -25) return { key: 'dn0', label: '약한 하락 압력', short: '약한 하락', icon: 'down', tone: 'coral' };
    if (v > -60) return { key: 'dn1', label: '하락 압력', short: '하락 압력', icon: 'down', tone: 'coral' };
    return { key: 'dn2', label: '매우 강한 하락 압력', short: '강한 하락', icon: 'down', tone: 'coral' };
  }

  /* 시장 국면 4단계 */
  var STAGES = [
    { key: 'recover', name: '회복기', icon: 'refresh', tone: 'amb',
      desc: '하락이 멈추고 거래량·문의가 서서히 살아나는 국면입니다. 호가 변동이 크고 지역별 차이가 벌어집니다.',
      checks: ['거래량이 최근 저점 대비 늘고 있는가', '급매가 줄고 호가가 유지되는가', '금리·대출 여건이 더 나빠지지 않는가', '입주 물량 부담이 소화되고 있는가'] },
    { key: 'rise', name: '상승기', icon: 'up', tone: 'em',
      desc: '거래와 가격이 완만하게 오르며 실수요 매수가 따라붙는 국면입니다. 대출 규제와 공급이 속도를 조절합니다.',
      checks: ['거래량 증가가 가격 상승으로 이어지는가', '전세가격도 함께 오르는가', '규제·금리 변화가 예정되어 있는가', '단기 급등 피로가 쌓이지 않았는가'] },
    { key: 'peak', name: '과열·정점', icon: 'star', tone: 'vio',
      desc: '가격과 심리가 빠르게 달아올라 가격 부담과 규제 리스크가 커지는 국면입니다. 신규 진입은 신중해야 합니다.',
      checks: ['소득·임대료 대비 가격 부담(PIR)이 과도한가', '호가 상승 속도가 거래량을 앞서는가', '대출·세제 규제 강화 신호가 있는가', '향후 입주 물량이 적지 않은가'] },
    { key: 'decline', name: '조정·하락기', icon: 'down', tone: 'coral',
      desc: '거래가 줄고 가격이 조정되는 국면입니다. 미분양·입주 물량·전세 부담이 가격을 누릅니다.',
      checks: ['미분양이 늘고 급매가 나오는가', '입주 물량·공실 부담이 큰가', '인구·수요 기반이 줄고 있는가', '거래량이 회복될 조짐이 있는가'] }
  ];

  /* 10년 주기설 vs 5년 주기설 (교육·참고용 모식도) */
  var CYCLE = {
    startYear: 2006, endYear: 2026,
    yearStage: {
      2006: 'peak', 2007: 'peak', 2008: 'decline', 2009: 'recover', 2010: 'recover',
      2011: 'rise', 2012: 'rise', 2013: 'recover', 2014: 'rise', 2015: 'rise',
      2016: 'peak', 2017: 'peak', 2018: 'decline', 2019: 'recover', 2020: 'rise',
      2021: 'peak', 2022: 'decline', 2023: 'decline', 2024: 'recover', 2025: 'recover', 2026: 'recover'
    },
    notes: {
      2006: '장기 상승 사이클의 정점 부근 (모식)', 2007: '정점 이후 조정 진입 (모식)',
      2008: '글로벌 금융위기 충격으로 급격한 조정 (모식)', 2009: '각국 부양책·금리 인하로 바닥 다지기 (모식)',
      2010: '회복 초입, 거래량 회복 (모식)', 2011: '완만한 상승 전환 (모식)', 2012: '상승 사이클 본격화 (모식)',
      2013: '숨 고르기 회복 국면 (모식)', 2014: '금리 인하·규제 완화로 상승 (모식)', 2015: '상승세 유지 (모식)',
      2016: '과열 신호, 정점 부근 (모식)', 2017: '급등 후 정점 (모식)', 2018: '규제·금리 인상으로 조정 (모식)',
      2019: '거래 절벽 뒤 회복 모색 (모식)', 2020: '저금리·유동성으로 재상승 (모식)', 2021: '이례적 급등 정점 (모식)',
      2022: '금리 급등으로 급격한 조정 (모식)', 2023: '거래 실종·하락 지속 (모식)', 2024: '바닥 통과·회복 모색 (모식)',
      2025: '회복 초입, 지역 차별화 (모식)', 2026: '회복기 후반·상승 전환 여부 주시 (모식)'
    }
  };

  /* 스트레스 테스트(What-If) 5종 — 자산 유형별 변수 조정 */
  var STRESS = [
    { id: 'rateDown', label: '금리 -1%p 인하', icon: 'percent', tone: 'em',
      apply: { apt: [[0, 35], [1, 8], [9, 8]], land: [[0, 35], [1, 8], [9, 8]], com: [[0, 35], [1, 8], [9, 8]] },
      note: '금리 부담 완화로 매수 여력과 자산 할인율이 개선되는 상황을 가정합니다.' },
    { id: 'rateUp', label: '금리 +1%p 급등', icon: 'up', tone: 'coral',
      apply: { apt: [[0, -40], [1, -8], [3, -10], [9, -10]], land: [[0, -40], [1, -8], [9, -10]], com: [[0, -40], [1, -8], [9, -10]] },
      note: '조달 비용과 대출 이자가 함께 오르며 거래와 심리가 위축되는 상황을 가정합니다.' },
    { id: 'supply', label: '공급 폭증 (+40%)', icon: 'building', tone: 'amb',
      apply: { apt: [[2, -45], [3, -25]], land: [[2, -30], [4, -15], [8, -15]], com: [[2, -45], [3, -30], [4, -15]] },
      note: '입주·신규 공급이 크게 늘어 공급자 간 경쟁이 심해지는 상황을 가정합니다.' },
    { id: 'boom', label: '대규모 교통·개발 호재', icon: 'sparkle', tone: 'vio',
      apply: { apt: [[8, 35], [6, 18], [9, 12]], land: [[2, 45], [3, 30], [6, 15], [9, 10]], com: [[5, 30], [3, 20], [6, 15], [9, 12]] },
      note: '철도·IC·지구 지정 등 대형 개발 호재가 발표되는 상황을 가정합니다.' },
    { id: 'tight', label: '대출규제 강화', icon: 'shield', tone: 'coral',
      apply: { apt: [[1, -40], [0, -8], [5, -10], [9, -8]], land: [[1, -40], [0, -8], [5, -10], [9, -8]], com: [[1, -40], [0, -8], [5, -10], [9, -8]] },
      note: 'DSR·LTV·담보대출 한도 축소로 매수 자금이 줄어드는 상황을 가정합니다.' }
  ];

  /* 일반 카테고리 비교표 (민간 서비스 실명 없음) */
  var COMPARE = [
    { cat: '공공 통계 포털 개별 조회', cost: '무료', live: '수동 조회·파일 내려받기', scenario: '없음 (통계 원자료)', evidence: '공식 통계 원천', privacy: '기관 정책에 따름' },
    { cat: '일반 실거래 조회 앱', cost: '무료~광고형', live: '실거래 목록 중심', scenario: '없음 (시세 조회 중심)', evidence: '실거래 신고가 목록', privacy: '앱 정책에 따름' },
    { cat: '일반 유료 예측 구독 서비스', cost: '월 구독료', live: '상품별로 다름', scenario: '단일 지표·등급 중심', evidence: '비공개 모델', privacy: '서비스 정책에 따름' },
    { cat: '부동산 가격 레이더 (이 앱)', cost: '무료 · 회원가입 없음', live: '10대 변수 직접 조정 → 실시간 재계산', scenario: '상승·보합·하락 3시나리오 밴드 + 확률', evidence: '변수별 근거 문장 + 공식 출처 링크 공개', privacy: '전부 브라우저 안에서 처리 · 외부 전송 0건', mine: true }
  ];

  /* 샘플 CSV (예시용 가상 지수 — 실제 통계 아님) */
  var SAMPLE_CSV = [
    '기간,전국 주택가격지수(예시),포항 북구 참고지수(예시),전세가격지수(예시)',
    '2025-01,100.0,100.0,100.0', '2025-02,100.3,100.2,100.1', '2025-03,100.9,101.1,100.4',
    '2025-04,101.2,101.6,100.6', '2025-05,101.8,102.4,100.9', '2025-06,102.1,103.0,101.2',
    '2025-07,102.4,103.6,101.6', '2025-08,102.3,104.1,101.9', '2025-09,102.7,104.9,102.2',
    '2025-10,103.1,105.6,102.5', '2025-11,103.4,106.2,102.9', '2025-12,103.8,106.9,103.2',
    '2026-01,104.0,107.5,103.4', '2026-02,104.3,108.4,103.6', '2026-03,104.9,109.3,103.9',
    '2026-04,105.4,110.1,104.2', '2026-05,105.9,111.2,104.6', '2026-06,106.3,112.0,105.0',
    '2026-07,106.6,112.9,105.3', '2026-08,106.8,113.7,105.5', '2026-09,107.1,114.5,105.9',
    '2026-10,107.4,115.3,106.2', '2026-11,107.6,115.8,106.4', '2026-12,107.9,116.4,106.7'
  ].join('\n');

  window.EO = {
    VERSION: '2.0.0',
    BRAND_KO: '부동산 가격 레이더',
    BRAND_EN: 'Jipgap Radar',
    levelInfo: levelInfo,
    PORTALS: PORTALS,
    portal: portal,
    VAR_SETS: VAR_SETS,
    ASSETS: ASSETS,
    SIDO: SIDO,
    PROFILE_INFO: PROFILE_INFO,
    QUICK_IDS: QUICK_IDS,
    REGIONS: REGIONS,
    STAGES: STAGES,
    CYCLE: CYCLE,
    LT_POLICIES: LT_POLICIES,
    STRESS: STRESS,
    COMPARE: COMPARE,
    SAMPLE_CSV: SAMPLE_CSV
  };
})();
