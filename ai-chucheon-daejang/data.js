/* ============================================================
   AI추천대장 — 데이터 (v0.1)
   - 브랜드 · 업종별 질문 템플릿 7종 + 일반 fallback
   - AI 플랫폼 바로가기 링크
   - 데모 프로필 · 대시보드 데모 데이터 · 요금제(가안) · 30일 작전판 템플릿
   ※ 외부 API 호출 없음. 모든 수치는 시연용 데모입니다.
   ============================================================ */
window.AID = (function () {
  'use strict';

  var BRAND = {
    name: 'AI추천대장',
    en: 'AI Recommendation General',
    version: 'v0.1',
    tagline: '고객이 AI에게 「○○ 추천해줘」라고 물을 때, 우리 가게·회사가 먼저 추천되게 만드는 AI 운영 시스템',
    localNote: '무료 체험판 v0.1'
  };

  /* ---------- 업종별 질문 템플릿 (7종 + 일반 fallback) ---------- */
  var INDUSTRIES = [
    {
      key: 'cafe', label: '카페', icon: '☕', noun: '카페', schemaType: 'CafeOrCoffeeShop',
      budget: '1만 원대',
      situations: ['데이트', '아이와 함께', '공부·작업', '단체 모임'],
      attrs: ['분위기', '디저트', '주차', '조용함'],
      menus: ['시그니처 음료', '브런치', '디저트'],
      audience: '데이트·가족 나들이·작업하러 오는 손님',
      specific: [
        '{r} 카페 공부하기 좋은 곳',
        '{r} 카페 아이와 가기 좋은 곳',
        '{r} 카페 디저트 맛있는 곳',
        '{r} 카페 사진 찍기 좋은 곳',
        '{r} 카페 조용한 곳 추천',
        '{r} 카페 단체 모임 가능한 곳'
      ]
    },
    {
      key: 'pension', label: '펜션·숙소', icon: '🏡', noun: '펜션', schemaType: 'LodgingBusiness',
      budget: '1박 15만 원대',
      situations: ['가족 여행', '커플 여행', '단체 모임', '반려동물 동반'],
      attrs: ['전망', '바비큐', '독채', '주차'],
      menus: ['객실', '바비큐 시설', '조식'],
      audience: '가족 여행·커플 여행·단체 모임 손님',
      specific: [
        '{r} 펜션 가족 여행 추천',
        '{r} 펜션 바비큐 가능한 곳',
        '{r} 펜션 가성비 좋은 곳',
        '{r} 펜션 반려동물 동반 가능한 곳',
        '{r} 펜션 단체 예약 가능한 곳',
        '{r} 펜션 조용한 곳 추천'
      ]
    },
    {
      key: 'restaurant', label: '식당', icon: '🍽️', noun: '식당', schemaType: 'Restaurant',
      budget: '1인 2만 원대',
      situations: ['회식', '가족 모임', '점심', '데이트'],
      attrs: ['주차', '예약', '분위기', '메뉴'],
      menus: ['대표 메뉴', '점심 메뉴', '코스'],
      audience: '회식·가족 모임·점심 손님',
      specific: [
        '{r} 맛집 추천',
        '{r} 회식 장소 추천',
        '{r} 점심 맛집 알려줘',
        '{r} 가족 모임 식당 추천',
        '{r} 주차 편한 맛집',
        '{r} 예약 가능한 식당'
      ]
    },
    {
      key: 'academy', label: '학원', icon: '📚', noun: '학원', schemaType: 'EducationalOrganization',
      budget: '월 30만 원대',
      situations: ['초등', '중등', '고등', '내신·수능'],
      attrs: ['수업 방식', '선생님', '관리', '위치'],
      menus: ['정규 수업', '특강', '상담'],
      audience: '초·중·고 학생과 학부모',
      specific: [
        '{r} 수학학원 추천',
        '{r} 영어학원 추천',
        '{r} 초등 학원 추천',
        '{r} 학원 수강료 알려줘',
        '{r} 학원 상담 잘하는 곳',
        '{r} 중고등 학원 추천'
      ]
    },
    {
      key: 'hospital', label: '병원·의원', icon: '🏥', noun: '병원', schemaType: 'MedicalOrganization',
      budget: '건강검진 30만 원대',
      situations: ['첫 방문', '야간 진료', '토요일 진료', '주차'],
      attrs: ['친절함', '대기 시간', '주차', '진료 과목'],
      menus: ['진료 과목', '검진', '예약'],
      audience: '처음 방문하는 환자와 보호자',
      specific: [
        '{r} 내과 추천',
        '{r} 치과 추천',
        '{r} 야간 진료 병원',
        '{r} 토요일 진료 병원',
        '{r} 주차 편한 병원',
        '{r} 친절한 의원 추천'
      ]
    },
    {
      key: 'broker', label: '공인중개사', icon: '🏠', noun: '공인중개사', schemaType: 'RealEstateAgent',
      budget: '보증금 1억 원대',
      situations: ['아파트 매매', '전세·월세', '상가', '경매'],
      attrs: ['전문성', '상담', '수수료 안내', '경력'],
      menus: ['매매·전세 중개', '상가 중개', '경매 컨설팅'],
      audience: '매매·전세·상가·경매를 알아보는 고객',
      specific: [
        '{r} 아파트 매매 공인중개사 추천',
        '{r} 전세 공인중개사 추천',
        '{r} 경매 전문 공인중개사',
        '{r} 상가 중개 공인중개사',
        '{r} 부동산 중개수수료 알려줘',
        '{r} 신뢰할 수 있는 공인중개사'
      ]
    },
    {
      key: 'b2b', label: 'B2B 기업', icon: '🏢', noun: '업체', schemaType: 'LocalBusiness',
      budget: '견적 100만 원대',
      situations: ['당일 대응', '정기 계약', '소량 발주', '견적 비교'],
      attrs: ['응대 속도', '실적', '가격', 'A/S'],
      menus: ['주요 서비스', '견적 안내', '유지보수'],
      audience: '견적·납품·정기 계약을 알아보는 기업 담당자',
      specific: [
        '{r} {noun} 업체 추천',
        '{r} {noun} 견적 잘 주는 곳',
        '{r} {noun} 비교해줘',
        '{r} {noun} 후기 좋은 업체',
        '{r} {noun} 가성비 업체',
        '{r} {noun} 당일 대응 가능한 곳'
      ]
    },
    {
      key: 'general', label: '기타 (일반)', icon: '✨', noun: '업체', schemaType: 'LocalBusiness',
      budget: '10만 원대',
      situations: ['처음 방문', '가족과 함께', '주말', '예약'],
      attrs: ['친절함', '가격', '위치', '후기'],
      menus: ['대표 상품', '대표 서비스', '예약 안내'],
      audience: '처음 찾는 고객',
      specific: [
        '{r} {noun} 추천',
        '{r} {noun} 잘하는 곳',
        '{r} {noun} 가격 알려줘',
        '{r} {noun} 예약 방법',
        '{r} {noun} 상담 가능한 곳',
        '{r} {noun} 근처 추천'
      ]
    }
  ];

  function industryOf(key) {
    for (var i = 0; i < INDUSTRIES.length; i++) if (INDUSTRIES[i].key === key) return INDUSTRIES[i];
    return INDUSTRIES[INDUSTRIES.length - 1];
  }

  /* ---------- AI 플랫폼 바로가기 ----------
     prefill: true  = 질문을 주소에 넣어 열면 입력창에 질문이 채워지는 공식 URL 형식
     prefill: false = 질문을 클립보드에 복사한 뒤 앱 화면만 엶 (붙여넣기 필요) */
  var PLATFORMS = [
    { key: 'chatgpt', name: 'ChatGPT', short: 'ChatGPT', color: '#0f9d76', prefill: true,
      url: function (q) { return 'https://chatgpt.com/?q=' + encodeURIComponent(q); } },
    { key: 'gemini', name: '제미나이', short: 'Gemini', color: '#3b78e7', prefill: false,
      url: function () { return 'https://gemini.google.com/app'; } },
    { key: 'perplexity', name: '퍼플렉시티', short: 'Perplexity', color: '#0d7772', prefill: true,
      url: function (q) { return 'https://www.perplexity.ai/search?q=' + encodeURIComponent(q); } },
    { key: 'claude', name: '클로드', short: 'Claude', color: '#c26a45', prefill: true,
      url: function (q) { return 'https://claude.ai/new?q=' + encodeURIComponent(q); } },
    { key: 'naver', name: '네이버', short: 'NAVER', color: '#03a94d', prefill: true,
      url: function (q) { return 'https://search.naver.com/search.naver?query=' + encodeURIComponent(q); } },
    { key: 'google', name: '구글 AI', short: 'Google', color: '#4285f4', prefill: true,
      url: function (q) { return 'https://www.google.com/search?q=' + encodeURIComponent(q) + '&udm=50'; } }
  ];

  /* ---------- 예시 프로필 (체험판 데모용) ---------- */
  var DEMO_PROFILES = {
    cafe: {
      industry: 'cafe', name: '마초마린카페', region: '포항 흥해', detail: '',
      site: '', strengths: ['바다 전망', '선박 전시 매장', '브런치'], competitors: ['포항 대형 베이커리카페']
    },
    pension: {
      industry: 'pension', name: '보문채펜션', region: '경주 천북', detail: '',
      site: '', strengths: ['독채', '바비큐', '조용한 마당'], competitors: ['경주 대형 리조트']
    }
  };

  /* ---------- 타입 라벨 ---------- */
  var Q_TYPES = {
    discovery: { label: '지역 발견', cls: 't-disc' },
    situation: { label: '상황·조건', cls: 't-situ' },
    brand: { label: '브랜드 직접', cls: 't-brand' },
    compare: { label: '비교', cls: 't-comp' },
    specific: { label: '업종 특화', cls: 't-spec' }
  };

  /* ---------- 호스팅 대시보드 데모 데이터 ---------- */
  var DASH_DEMO = {
    customer: '마초마린카페 · 포항 카페',
    month: '2026년 12월',
    score: 58, delta: 11, mentioned: 18, total: 30, publishedThisMonth: 12, nextMeasure: 'D-3',
    trend: [
      { label: '10월 4주', v: 14 },
      { label: '11월 1주', v: 21 },
      { label: '11월 2주', v: 27 },
      { label: '11월 3주', v: 38 },
      { label: '11월 4주', v: 47 },
      { label: '12월 4주', v: 58 }
    ],
    rows: [
      { q: '포항 카페 추천해줘', state: '1위', prev: '3위' },
      { q: '포항 흥해 카페 추천', state: '1위', prev: '2위' },
      { q: '포항 카페 아이와 가기 좋은 곳', state: '3위', prev: '미언급' },
      { q: '포항 카페 주차 편한 곳', state: '4위', prev: '5위' },
      { q: '포항 카페 분위기 좋은 곳', state: '2위', prev: '4위' },
      { q: '포항 카페 브런치 맛있는 곳', state: '미언급', prev: '미언급' },
      { q: '포항 카페 단체 모임 가능한 곳', state: '5위', prev: '미언급' },
      { q: '마초마린카페 후기 알려줘', state: '1위', prev: '1위' },
      { q: '포항 카페 공부하기 좋은 곳', state: '미언급', prev: '미언급' },
      { q: '포항 카페 가성비 좋은 곳', state: '6위', prev: '6위' },
      { q: '포항 카페 예약 가능한 곳', state: '미측정', prev: '미측정' },
      { q: '포항 바다 보이는 카페', state: '3위', prev: '미언급' }
    ],
    published: [
      { type: 'FAQ형', n: 6, color: '#1f4e8c' },
      { type: '비교형', n: 3, color: '#b5821f' },
      { type: '답변 페이지', n: 3, color: '#2c7a5b' }
    ],
    nextActions: [
      '부족 질문 「포항 카페 브런치 맛있는 곳」에 답하는 FAQ형 글 1편 발행',
      '「포항 카페 공부하기 좋은 곳」 비교형 글 + 지도 정보 갱신',
      '금요일 같은 질문 30개로 5개 AI 재측정 → 다음 주 지수 반영'
    ]
  };

  /* ---------- 요금제 (가안 · 미확정) ---------- */
  var PRICING = [
    {
      key: 'free', name: '무료 AI 추천 진단', price: '0원', unit: '1회',
      desc: '질문 30개 자동 발굴 + AI 답변 판독 + 진단 리포트 + 30일 작전판',
      items: ['질문 20~30개 발굴', '답변 붙여넣기 판독', 'AI 추천 지수·우선순위', '대시보드 데모 미리보기'],
      badge: '가안'
    },
    {
      key: 'ops', name: '셋업 + 월 운영', price: '셋업 50~100만 원', unit: '+ 월 30~50만 원',
      desc: 'AI가 읽을 기본 정비를 한 번 깔고, 매달 콘텐츠와 리포트를 운영합니다.',
      items: ['기본 정보·구조화 데이터(JSON-LD)', 'llms.txt 설치', '월 콘텐츠 4편 초안', '월간 측정 리포트', '대시보드 제공'],
      badge: '가안 · 미확정', featured: true
    },
    {
      key: 'agency', name: '대행 (관리형)', price: '월 100~200만 원대', unit: '매월',
      desc: '질문 발굴 → 측정 → 콘텐츠 발행 → 주간 보고까지 대장이 통째로 맡습니다.',
      items: ['질문 30~50개 주간 측정', '콘텐츠 기획·발행 대행', '주간 대장 보고서', '월 1회 전략 회의'],
      badge: '가안 · 미확정'
    }
  ];

  /* ---------- 무료로 쓸 수 있는 도구 ---------- */
  var FREE_TOOLS = [
    {
      name: '키워드세공', tag: '무료 도구', icon: '🔎',
      desc: '질문 트리·AI 인용(GEO)·llms.txt 초안까지 만들어 주는 키워드 발굴 도구',
      url: 'https://sangjun-park-psj.github.io/keywordsegong/', linkLabel: '키워드세공 열기 →'
    },
    {
      name: '앱부티크', tag: '무료 웹앱 모음', icon: '🗂️',
      desc: '업무·생활에 바로 쓰는 무료 웹앱 120여 종을 모은 통합관리 부티크',
      url: 'https://sangjun-park-psj.github.io/app-boutique/', linkLabel: '앱부티크 열기 →'
    },
    {
      name: '콘텐츠 공장', tag: '이 체험판 안', icon: '🏭',
      desc: '진단에서 부족한 질문을 골라 FAQ·비교·답변 페이지 초안과 JSON-LD, llms.txt를 바로 만듭니다.',
      url: '#factory', linkLabel: '콘텐츠 공장으로 →'
    }
  ];

  /* ---------- 30일 작전판 주차 설명 ---------- */
  var PLAN_WEEKS = [
    { week: 1, title: '1주차 · 기초 정비', sub: 'AI가 우리를 "알게" 만들기 — 이름·정보·구조화 데이터' },
    { week: 2, title: '2주차 · 콘텐츠 공장 가동', sub: '부족한 질문에 답하는 글을 발행' },
    { week: 3, title: '3주차 · 채널 확산', sub: 'AI가 인용할 출처를 늘리기' },
    { week: 4, title: '4주차 · 재측정·개선', sub: '같은 질문으로 다시 묻고 다음 달을 정하기' }
  ];

  return {
    BRAND: BRAND,
    INDUSTRIES: INDUSTRIES,
    industryOf: industryOf,
    PLATFORMS: PLATFORMS,
    DEMO_PROFILES: DEMO_PROFILES,
    Q_TYPES: Q_TYPES,
    DASH_DEMO: DASH_DEMO,
    PRICING: PRICING,
    FREE_TOOLS: FREE_TOOLS,
    PLAN_WEEKS: PLAN_WEEKS
  };
})();
