/* ============================================================
   AI추천대장 — 데이터 (v0.4 · 지역 프로필 점검 + 진단 상품 모드 + 결과 건당 크레딧팩)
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
    version: 'v0.4',
    tagline: '고객이 AI에게 「○○ 추천해줘」라고 물을 때, 우리 가게·회사가 먼저 추천되게 만드는 AI 운영 시스템',
    localNote: '무료 체험판 v0.4'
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

  /* ---------- 지역 프로필 점검 (구글 비즈니스 프로필 · 네이버 플레이스) ----------
     2026-12-27 「미래를 여는 방」 22회차 ① 적용 — 지도 프로필 무료 유입 체크리스트
     초기값(init)은 2026-12-25 AI추천대장 진단에서 확인된 사실만 true로 둔다. */
  var LOCAL_PROFILE = {
    evidence: {
      title: '노출은 +22% 늘었는데, 평균 게시는 3개월에 1번뿐',
      lead: '2026년 구글 비즈니스 프로필 성과와 게시 빈도입니다. 돈은 0원 — 사진·영업시간·소식·리뷰 답글만 손봐도 검색과 AI 추천에 쓰이는 공식 신호가 쌓입니다.',
      stats: [
        { v: '+22%', label: '2026년 구글 비즈니스 프로필 노출' },
        { v: '+23%', label: '길찾기 요청' },
        { v: '212회', label: '위치당 월 평균 웹사이트 클릭' },
        { v: '3개월 1회', label: '평균 게시 빈도 → 주 1회로' }
      ],
      note: 'Metricool 「2027 social media trends」 정리 수치(2026년 기준).',
      sourceLabel: '출처: Metricool 2027 social media trends ↗',
      sourceUrl: 'https://metricool.com/social-media-trends/'
    },
    businesses: [
      {
        id: 'machomarine',
        name: '마초마린카페',
        icon: '☕',
        region: '포항 흥해 · KTX 포항역 차로 3분',
        score: '21 / 100',
        scoreNote: '2026-12-25 진단 추정 · 추천 밖',
        diagnosis: [
          '구글 비즈니스 프로필이 「인증 필요」 상태 — 폰에서 인증을 마쳐야 지도·AI 답변에 공식 정보로 올라갑니다.',
          '자체 도메인이 없어 AI가 인용할 공식 출처가 없었습니다 → 2026-12-27 랜딩 페이지(JSON-LD · llms.txt) 배포.',
          '네이버 플레이스 리뷰 161건 · 사장님 답글 100% (2026-11-30 기준) — 이미 잘하고 있는 항목입니다.',
          '카카오맵 전화번호(054-262-2488) 수정 제안은 2026-12-03 접수 — 검수 결과 확인이 남았습니다.'
        ],
        links: [
          { label: '구글 비즈니스 프로필 관리', url: 'https://business.google.com/locations' },
          { label: '네이버 스마트플레이스', url: 'https://smartplace.naver.com/' },
          { label: '마초마린 랜딩 페이지', url: 'https://sangjun-park-psj.github.io/machomarine/' }
        ],
        groups: [
          {
            id: 'gbp', title: '구글 비즈니스 프로필', icon: '🗺️',
            items: [
              { id: 'gbp_reg', title: '구글 비즈니스 프로필 등록', init: true, note: '진단: 등록됨(인증 필요 상태)',
                help: '구글 지도·검색의 「장소」 카드입니다. business.google.com에서 내 업체로 등록되어 있어야 모든 항목을 손볼 수 있습니다.' },
              { id: 'gbp_ver', title: '인증 완료 (인증 필요 → 완료)', init: false, note: '진단: 인증 필요',
                help: '인증을 마쳐야 영업시간·사진·소식을 직접 수정하고 AI가 공식 정보로 읽습니다. 폰에서 우편엽서·전화 인증을 끝내세요.' },
              { id: 'gbp_photo', title: '사진 5장 이상 (배 · 산토리니 화장실 · 20명 별관 · 대표 메뉴)', init: false,
                help: '9.77톤 배 MACHO MARINE, 산토리니 화장실, 20명 별관, 대표 메뉴 사진을 5장 이상 — 달마다 새 사진을 보태세요.' },
              { id: 'gbp_hours', title: '영업시간 · 휴무 정확히 (09:00~22:00 · 화요일 휴무)', init: false,
                help: '영업시간과 화요일 휴무를 등록하면 「지금 영업 중」 표시가 붙어 지도 검색에서 먼저 보입니다.' },
              { id: 'gbp_menu', title: '메뉴 · 속성 입력 (브런치 11:00~ · 무료 주차 · 단체석)', init: false,
                help: '메뉴(새싹인삼차 · 뱅쇼 · 브런치)와 속성(무료 주차 · 단체 가능)을 채우면 질문형 검색에 걸립니다.' },
              { id: 'gbp_post', title: '주 1회 소식(게시) — 4주 연속', init: false,
                help: '평균 게시가 3개월에 1회뿐입니다. 이번 주 날씨 · 신메뉴 · 수험표 이벤트를 주 1회 짧게 올리세요.' },
              { id: 'gbp_review', title: '리뷰 답글 100% 유지', init: false,
                help: '새 리뷰에는 24시간 안에 답글을 답니다. 감사 인사 + 구체적인 한 줄이면 충분합니다.' },
              { id: 'gbp_dir', title: '길찾기 링크 · 지도 연결 (길찾기 버튼)', init: false,
                help: '「길찾기」 버튼이 눌릴수록 지도 노출이 늘어납니다(길찾기 요청 +23%). 랜딩 페이지와 글마다 지도 링크를 걸어 두세요.' }
            ]
          },
          {
            id: 'naver', title: '네이버 플레이스', icon: '🟢',
            items: [
              { id: 'nv_photo', title: '사진 충분히 (배 · 화장실 · 별관 · 메뉴)', init: false,
                help: '네이버는 사진이 많은 곳을 위에 보여 줍니다. 배 · 화장실 · 별관 사진을 꾸준히 추가하세요.' },
              { id: 'nv_post', title: '소식 게시 (월 1회 이상)', init: false,
                help: '스마트플레이스 [소식]에 이번 주 이벤트 · 신메뉴를 올리면 지도 안에서 손님에게 바로 보입니다.' },
              { id: 'nv_review', title: '리뷰 답글 100% 유지', init: true, note: '진단: 리뷰 161건 · 사장님 답글 100% (2026-11-30)',
                help: '지금처럼 모든 방문자 리뷰에 답글을 달아 두세요. 답글률은 플레이스 노출에 좋은 신호입니다.' },
              { id: 'nv_info', title: '영업시간 · 휴무 · 주차 · 단체 정보 최신화', init: false,
                help: '영업시간 · 화요일 휴무 · 마당 무료 주차 · 20명 별관 단체석을 플레이스 정보와 똑같이 맞추세요.' },
              { id: 'nv_reserve', title: '예약 · 문의 링크 연결 (전화 054-262-2488)', init: false,
                help: '단체 예약은 전화 054-262-2488로 받습니다. 플레이스 예약·톡톡 버튼을 연결해 두면 문의가 바로 옵니다.' }
            ]
          },
          {
            id: 'other', title: '기타 채널', icon: '🔗',
            items: [
              { id: 'ot_ota', title: '숙박 예약 플랫폼 등록 (에어비앤비 · 야놀자 — 숙박업만)', init: true, note: '카페는 해당 없음',
                help: '에어비앤비 · 야놀자 · 여기어때 · NOL 같은 예약 채널의 소개 · 사진 · 요금을 최신으로 맞춥니다. 카페인 마초마린은 해당 없으니 체크된 채로 두세요.' },
              { id: 'ot_dir', title: '소개 · 검증 사이트 등재 (보임 · 프리오 · 셀팡 · 더홍보)', init: true, note: '진단: 등재 확인',
                help: '보임 · 프리오 · 셀팡 · 더홍보 같은 소개 사이트의 사진 · 영업시간 · 전화번호를 최신으로 유지하세요.' },
              { id: 'ot_kakao', title: '카카오맵 전화번호 · 영업시간 반영 확인', init: false,
                help: '2026-12-03 접수한 전화번호(054-262-2488) 수정 제안이 반영됐는지 카카오맵에서 확인하세요.' },
              { id: 'ot_domain', title: '자체 도메인 · 구조화 데이터(JSON-LD · llms.txt) 배포', init: true, note: '2026-12-27 랜딩 배포 완료',
                help: 'AI가 인용할 공식 출처입니다. 랜딩 페이지에 LocalBusiness · FAQPage JSON-LD와 llms.txt가 들어 있습니다.' }
            ]
          }
        ]
      },
      {
        id: 'bomunchae',
        name: '보문채펜션',
        icon: '🏡',
        region: '경주 천북면 · 보문관광단지 인근',
        score: '11 / 100',
        scoreNote: '2026-12-25 진단 추정 · 추천 밖',
        diagnosis: [
          '3자 페이지에 「한옥」 · 「새싹인삼 무료」 같은 오정보가 남아 있습니다 — AI가 잘못 읽기 전에 우리가 관리하는 글부터 정정합니다.',
          '네이버 방문자 리뷰 219건이지만 2026-05-02(2.5점) 이후 7개월째 새 글이 없습니다.',
          '에어비앤비 미등록 — NOL · 여기어때 · 아고다 · 클룩 · 11번가 · 바로숙박 0% · 미식한바퀴에는 등재.',
          '기존 홈페이지(storyingps.kr)는 예약 위주라 FAQ · 구조화 데이터가 없었습니다 → 2026-12-27 랜딩 페이지(JSON-LD · llms.txt) 배포.'
        ],
        links: [
          { label: '구글 비즈니스 프로필 관리', url: 'https://business.google.com/locations' },
          { label: '네이버 스마트플레이스', url: 'https://smartplace.naver.com/' },
          { label: '에어비앤비 호스트 시작', url: 'https://www.airbnb.co.kr/' },
          { label: '보문채 랜딩 페이지', url: 'https://sangjun-park-psj.github.io/bomunchae/' }
        ],
        groups: [
          {
            id: 'gbp', title: '구글 비즈니스 프로필', icon: '🗺️',
            items: [
              { id: 'gbp_reg', title: '구글 비즈니스 프로필 등록', init: false, note: '진단: 지도 · 프로필 답변에서 빠짐',
                help: '구글 지도 · 검색의 「장소」 카드입니다. business.google.com에서 「보문채 펜션」으로 등록되어 있는지 먼저 확인하세요.' },
              { id: 'gbp_ver', title: '인증 완료 (인증 필요 → 완료)', init: false,
                help: '인증을 마쳐야 영업시간 · 사진 · 소식을 직접 수정하고 AI가 공식 정보로 읽습니다. 폰에서 인증을 끝내세요.' },
              { id: 'gbp_photo', title: '사진 5장 이상 (실내 숯불 바베큐 · 불멍 · 복층 객실 · 수영장)', init: false,
                help: '겨울 실내 대형 난로 바베큐 · 무료 불멍 · 복층 객실 · 하절기 수영장 사진을 5장 이상 — 수영장은 「하절기 한정」으로 적으세요.' },
              { id: 'gbp_hours', title: '입실 15:00 · 퇴실 11:00 · 입실 마감 18:00 등록', init: false,
                help: '입실 15:00, 퇴실 11:00, 입실 마감 18:00을 정확히 적어 헛걸음과 문의를 줄입니다.' },
              { id: 'gbp_menu', title: '객실 · 속성 입력 (객실 11실 · 실내 바베큐 4인 30,000원 · 무료 불멍 · 애견 불가)', init: false,
                help: '객실 11실(원룸형 최대 6인 · 복층 최대 8~10인), 실내 숯불 바베큐, 무료 불멍, 하절기 수영장, 애견 동반 불가를 속성에 적으세요.' },
              { id: 'gbp_post', title: '주 1회 소식(게시) — 4주 연속', init: false,
                help: '평균 게시가 3개월에 1회뿐입니다. 실내 바베큐 · 불멍 · 빈 객실 소식을 주 1회 짧게 올리세요.' },
              { id: 'gbp_review', title: '리뷰 답글 100% · 2026-05-02 2.5점 리뷰 공개 답글', init: false, note: '진단: 2026-05-02 이후 신규 리뷰 0건',
                help: '2.5점 리뷰에는 사실관계를 차분히 밝히는 공개 답글을 남기고, 새 리뷰에는 24시간 안에 답합니다.' },
              { id: 'gbp_dir', title: '길찾기 링크 · 지도 연결 (길찾기 버튼)', init: false,
                help: '「길찾기」 버튼이 눌릴수록 지도 노출이 늘어납니다(길찾기 요청 +23%). 랜딩 페이지와 글마다 지도 링크를 걸어 두세요.' }
            ]
          },
          {
            id: 'naver', title: '네이버 플레이스', icon: '🟢',
            items: [
              { id: 'nv_photo', title: '사진 충분히 (실내 바베큐 · 불멍 · 복층 객실)', init: false,
                help: '네이버는 사진이 많은 곳을 위에 보여 줍니다. 겨울 실내 바베큐 · 불멍 · 객실 사진을 꾸준히 추가하세요.' },
              { id: 'nv_post', title: '소식 게시 (전달된 소식 3종 먼저 올리기)', init: false, note: '진단: 2026-12-18 소식 3종 전달 · 게시 대기',
                help: '2026-12-18에 준비한 소식 3종(5만 원 영수증 30% 할인 · 겨울 실내 바베큐 & 무료 불멍 · 복층 평일 9.9만 원대)을 올리세요.' },
              { id: 'nv_review', title: '리뷰 답글 100% · 최신 리뷰 1건 이상', init: false, note: '진단: 리뷰 219건 · 7개월 공백',
                help: '체크아웃 때 후기 요청 문구 · QR을 건네 최신 리뷰 1건을 만들고, 모든 리뷰에 답글을 다세요.' },
              { id: 'nv_info', title: '옛 공지 정리 (2026-01-16 「새싹인삼 무료 증정」 삭제)', init: false, note: '진단: 오정보 잔존',
                help: '사실과 다른 「새싹인삼 무료 증정」 공지를 삭제하고, 마당 재배동은 「관람만 가능」으로 적으세요.' },
              { id: 'nv_reserve', title: '예약 · 문의 링크 연결 (실시간 예약 bookingplay)', init: false,
                help: '실시간 예약(bookingplay.co.kr/booking/1/1911)과 홈페이지(storyingps.kr)를 플레이스 예약 · 톡톡에 연결하세요.' }
            ]
          },
          {
            id: 'other', title: '기타 채널', icon: '🔗',
            items: [
              { id: 'ot_airbnb', title: '에어비앤비 등록', init: false, note: '진단: 미등록',
                help: '에어비앤비에 객실 11실 · 실내 바베큐 · 무료 불멍 · 하절기 수영장을 적어 등록하세요. 경쟁 숙소가 이미 에어비앤비 평점으로 상위에 있습니다.' },
              { id: 'ot_listed', title: 'OTA · 플랫폼 등재 (NOL · 여기어때 · 아고다 · 클룩 · 11번가 · 바로숙박 · 미식한바퀴)', init: true, note: '진단: 등재 확인',
                help: '이미 등재된 채널의 소개 문구와 사진이 사실과 같은지 주기적으로 확인하세요.' },
              { id: 'ot_copy', title: 'OTA · 플랫폼 문구 정리 (한옥 · 무료증정 삭제, 겨울 실내 바베큐 · 불멍 전면)', init: false,
                help: 'NOL · 여기어때 · 아고다 · 클룩 · 11번가 문구에서 「한옥」 · 「무료 증정」을 빼고 겨울 실내 바베큐 · 불멍 사진을 앞에 놓으세요.' },
              { id: 'ot_fact', title: '우리가 관리하는 글의 오정보 정정 (한옥 · 새싹인삼 무료)', init: false, note: '진단: 3자 페이지에 오정보 잔존',
                help: '우리가 쓴 글(오늘공짜 · 셀팡 · 티스토리 · 블로그 등)에서 「한옥」 · 「새싹인삼 무료」를 찾아 고칩니다. 남의 사이트에는 요청하지 않습니다.' },
              { id: 'ot_domain', title: '자체 도메인 · 구조화 데이터(JSON-LD · llms.txt) 배포', init: true, note: '2026-12-27 랜딩 배포 완료',
                help: 'AI가 인용할 공식 출처입니다. 랜딩 페이지에 LodgingBusiness · FAQPage JSON-LD와 llms.txt가 들어 있습니다.' }
            ]
          }
        ]
      }
    ]
  };

  /* ---------- 진단 상품 모드 (상담용 리포트 · 견적표 · 무료 시범 10곳) ----------
     2026-12-27 「미래를 여는 방」 23회차 ③ — AI 검색으로 지역 업체를 찾는 사람 45%
     금액은 모두 가안·협의(확정 아님). 개인 전화번호는 쓰지 않는다. */
  var PRODUCT_MODE = {
    headline: 'AI 추천 진단을 상담용 리포트 · 견적표로',
    lead: '무료 AI 추천 진단을 유료 상품(첫 진단 → 월 유지관리 → 셋업)으로 바꿔 상담에 바로 쓰는 모드입니다. 금액은 모두 가안·협의이며 확정된 가격이 아닙니다.',
    market: {
      title: '국내외 시세 참고',
      stats: [
        { v: '45%', t: '지역 업체를 찾을 때 AI를 쓰는 소비자 (2026 · 전년 6%)' },
        { v: '$500~750', t: '해외 첫 진단(가시성 진단) 1회 시세' },
        { v: '$1,500~4,000', t: '해외 AI 준비 진단 시세' },
        { v: '월 리테이너', t: '해외 월 리테이너 시세' }
      ],
      sourceLabel: '출처: BrightLocal — Local Consumer Review Survey 2026 ↗',
      sourceUrl: 'https://www.brightlocal.com/research/local-consumer-review-survey/'
    },
    quotes: [
      {
        key: 'first', name: '첫 진단', price: '50만 원', sub: '무료 시범 10곳은 0원', badge: '가안 · 협의', featured: true,
        desc: '질문 30개 발굴 → 6개 AI에 묻는 질문 세트 → AI 추천 지수(0~100) → 부족 질문 TOP 5 → 상담용 리포트 한 장',
        items: ['업종·지역·강점 질문 30개', 'AI 추천 지수 0~100', '부족 질문 TOP 5', '상담용 리포트(인쇄·PDF)']
      },
      {
        key: 'month', name: '월 유지관리', price: '월 20만 원', sub: '프로필 · 콘텐츠 · 리뷰 답글 월 1회', badge: '가안 · 협의',
        desc: '지역 프로필 점검, 콘텐츠 1편, 리뷰 답글, 월간 리포트',
        items: ['구글 비즈니스 프로필·네이버 플레이스 점검', '콘텐츠 1편(FAQ·비교·답변형)', '리뷰 답글 월 1회', '월간 리포트']
      },
      {
        key: 'setup', name: '셋업', price: '100만 원~', sub: '1회 · 범위에 따라 협의', badge: '가안 · 협의',
        desc: '자체 랜딩 페이지(JSON-LD · llms.txt), 지역 프로필 세팅, 부족 질문 콘텐츠 발행',
        items: ['랜딩 페이지 + JSON-LD + llms.txt', '지역 프로필 세팅', '부족 질문 TOP 5 콘텐츠', '30일 작전판']
      }
    ],
    /* 결과 건당 크레딧팩 (가안 · 협의) — 2026-12-27 「미래를 여는 방」 24회차 ③
       무제한 정액 대신 「기본 무료 + 결과 건당」 선택 옵션. 근거: Freemius 「State of Micro-SaaS 2026」(2026-12-24) */
    creditPack: {
      title: '기본 무료 + 결과 건당 크레딧팩',
      badge: '가안 · 협의',
      lead: '무제한 정액(첫 진단 50만 원 · 월 20만 원)과 나란히 두고 고르는 「쓴 만큼 · 결과 건당」 선택 옵션입니다.',
      free: { name: '무료 맛보기', price: '0원', sub: '기본 점수 1회' },
      packs: [
        { key: 'p1', name: '정밀 PDF 리포트 1건', price: '49,000원', sub: '1건 · 건당 49,000원', badge: '가안 · 협의' },
        { key: 'p5', name: '정밀 PDF 리포트 5건 팩', price: '190,000원', sub: '건당 38,000원', badge: '가안 · 협의' },
        { key: 'p10', name: '정밀 PDF 리포트 10건 팩', price: '350,000원', sub: '건당 35,000원', badge: '가안 · 협의' }
      ],
      compare: '비교: 기본 무료(0원 · 기본 점수 1회) → 결과 건당 크레딧팩 vs 기존 정액(첫 진단 50만 원 · 월 유지관리 20만 원)',
      reason: '무제한 정액 대신 쓴 만큼·결과 건당 선택 가능(Freemius 2026-12-24 리포트)',
      detail: 'Freemius 「State of Micro-SaaS 2026」(2026-12-24): AI 비중이 큰 B2B SaaS의 46%가 적자 · 정액제에서는 상위 8% 고객이 추론 비용 61% 소모 → 하이브리드 과금 비율 25%→37%, AI 크레딧 도입 29%(+33% 예정), 구매자 23%가 결과 기반 과금 선호',
      sourceLabel: 'Freemius — State of Micro-SaaS 2026 ↗',
      sourceUrl: 'https://freemius.com/blog/state-of-micro-saas-2026/'
    },
    quoteNote: '모든 금액은 가안·협의(확정 아님)입니다. 진단까지만 무료, 후속 작업은 유료이며 강요하지 않습니다.',
    trial: {
      total: 10,
      note: '진단까지만 무료 · 후속 작업은 유료 · 강요 없음',
      consent: '진단까지만 무료이고 후속 작업은 유료이며 강요하지 않는다는 안내를 확인했습니다.'
    },
    sample: {
      badge: '예시 데이터',
      name: '예시: 포항 공인중개사 A',
      industryLabel: '공인중개사',
      region: '포항 북구',
      detail: '아파트 매매 · 전세 · 상가 · 경매',
      date: '2026-12-27',
      score: 38,
      grade: '추천 밖',
      gradeCls: 'g-low',
      summary: '10개 질문 중 3개에서만 이름이 나왔고, 「포항 아파트 매매 공인중개사 추천」 같은 발견 질문에서는 경쟁사만 추천됐습니다.',
      stats: [
        { k: '측정 질문', v: '10 / 30' },
        { k: '언급률', v: '30%' },
        { k: 'AI 개요·리스트 언급', v: '0 / 9' },
        { k: '평균 순위', v: '—' }
      ],
      questions: [
        '포항 북구 공인중개사 추천해줘',
        '포항 북구 공인중개사 어디가 좋아?',
        '포항 아파트 매매 공인중개사 추천',
        '포항 전세 공인중개사 추천',
        '포항 경매 전문 공인중개사',
        '포항 상가 중개 공인중개사',
        '포항 북구 공인중개사 수수료 알려줘',
        '예시: 포항 공인중개사 A 어때?'
      ],
      weak: [
        { q: '포항 아파트 매매 공인중개사 추천', why: '경쟁사만 언급 · 우리 이름 없음 (0점)' },
        { q: '포항 북구 공인중개사 추천해줘', why: 'AI 개요에 경쟁사 3곳만 소개 (0점)' },
        { q: '포항 전세 공인중개사 추천', why: '우리 이름이 언급되지 않음 (0점)' },
        { q: '포항 경매 전문 공인중개사', why: '언급은 됐지만 순위 불명 (53점)' },
        { q: '포항 북구 공인중개사 수수료 알려줘', why: '미측정 — 이번 주에 AI에게 물어보세요' }
      ],
      contents: [
        { type: 'FAQ형', title: '포항 아파트 매매 공인중개사, 무엇을 보고 골라야 하나 — 등기·권리분석·수수료 5문' },
        { type: '비교형', title: '포항 공인중개사 고르기 — 수수료·경력·전문 분야 비교표' },
        { type: '답변 페이지형', title: '예시: 포항 공인중개사 A는 어떤 곳인가요 — 상담 분야와 찾아오는 길' }
      ],
      priorities: [
        '기본 정보(상호·주소·전화·상담 분야)를 네이버 플레이스·구글 프로필·홈페이지에 똑같이 통일',
        '구글 비즈니스 프로필 인증 + 사진 5장 · 영업시간 · 주 1회 소식',
        '부족 질문 TOP 3에 답하는 글 3편 발행(FAQ · 비교 · 답변형)',
        'LocalBusiness + FAQPage JSON-LD와 llms.txt를 자체 랜딩 페이지에 설치',
        '4주 뒤 같은 30개 질문으로 재측정해 AI 추천 지수 변화 확인'
      ]
    }
  };

  /* ---------- 4단계 누수 진단 & 후기 QR 세팅팩 (v0.6 · 39회차 2번) ----------
     네이버 플레이스 「클릭 → 저장 → 길찾기 → 리뷰」 4단계 누수 체크표 ·
     지도 4곳 정보 통일 체크리스트 · 후기 QR 안내문 1장 생성기.
     개인 휴대폰 번호는 넣지 않는다(사업장 대표번호만 기존 데이터 그대로). */
  var LEAK_KIT = {
    updated: '2026-12-28',
    funnel: ['클릭', '저장', '길찾기', '리뷰'],
    biz: [
      {
        id: 'machomarine', name: '마초마린카페', icon: '☕',
        region: '포항 흥해 · KTX 포항역 차로 3분',
        base: {
          hours: '09:00~22:00 · 화요일 휴무 · 브런치 11:00~',
          menu: '마리나 슈페너 · 새싹인삼차 6,000원 · 뱅쇼 6,000원 · 직접 구운 빵·브런치',
          park: '마당 무료 주차 · 20명 별관 단체석',
          intro: '포항역 차로 3분 · 9.77톤 배 MACHO MARINE이 전시된 카페'
        }
      },
      {
        id: 'bomunchae', name: '보문채펜션', icon: '🏡',
        region: '경주 천북면 · 보문관광단지 인근',
        base: {
          hours: '입실 15:00 · 퇴실 11:00 · 입실 마감 18:00',
          menu: '사계절 숯불 바베큐 4인 30,000원(17~23시) · 무료 불멍(18~22시)',
          park: '무료 주차 · 주차장 넉넉',
          intro: '경주 천북면 · 보문관광단지 인근 · 최대 6인 가족·단체형 펜션'
        }
      }
    ],
    /* 단계 가중치 — 앞 단계 누수가 더 치명적(클릭 1.3 · 저장 1.2 · 길찾기 1.15 · 리뷰 1.1) */
    stageWeights: { click: 1.3, save: 1.2, go: 1.15, review: 1.1 },
    stages: [
      {
        id: 'click', no: 1, title: '1단계 · 클릭', icon: '👆',
        sub: '검색·지도 카드에서 손가락이 멈추는가',
        items: [
          { id: 'k_photo', title: '대표 사진 1장이 「대표」로 지정돼 있다',
            help: '프로필 첫 화면의 큰 사진이 손가락을 멈춥니다. 배·외관·대표 메뉴처럼 가게를 한 장으로 설명하는 사진을 대표로 지정하고, 나머지 사진도 달마다 새로 올리세요.' },
          { id: 'k_keyword', title: '지역+업종 키워드가 상호·소개글에 들어 있다',
            help: '「포항 카페」「경주 펜션」처럼 손님이 검색하는 지역+업종 단어를 상호·카테고리·한 줄 소개에 넣습니다. 예: 포항 흥해 카페, 경주 천북 펜션.' },
          { id: 'k_rating', title: '별점 4.5 이상 · 최근 30일 리뷰가 있다',
            help: '검색 결과 카드에는 별점과 최근 리뷰가 함께 보입니다. 최근 한 달 안에 새 리뷰가 1건 이상 쌓이도록 4단계 리뷰 접점(후기 QR 안내문)부터 만드세요.' }
        ]
      },
      {
        id: 'save', no: 2, title: '2단계 · 저장', icon: '🔖',
        sub: '다시 오고 싶다고 「저장」을 누르는가',
        items: [
          { id: 's_hours', title: '영업시간·휴무·라스트오더가 정확하다',
            help: '「지금 영업 중」 표시와 휴무 안내가 헛걸음을 막고 저장·길찾기 버튼을 누르게 합니다. 임시휴무·명절 일정도 그때그때 바꿔 주세요.' },
          { id: 's_menu', title: '메뉴·가격이 사진이 아니라 텍스트로 적혀 있다',
            help: '메뉴판 사진만 올리면 검색도 AI도 읽지 못합니다. 대표메뉴 3~5개의 이름과 가격을 플레이스 메뉴판에 직접 입력하세요.' },
          { id: 's_park', title: '주차·교통 안내가 적혀 있다',
            help: '「주차 편한 곳」「대중교통으로 오는 길」을 찾는 손님이 많습니다. 주차 위치·요금·버스 정류장을 소개글에 한 줄로 적습니다.' },
          { id: 's_amenity', title: '편의정보(단체·반려동물·유아·와이파이 등)가 채워져 있다',
            help: '플레이스의 편의시설 항목을 하나도 빼지 말고 켜 둡니다. 「단체 가능」「무료 주차」 같은 조건 검색에 걸립니다.' },
          { id: 's_news', title: '최근 소식이 30일 안에 1건 이상 있다',
            help: '소식(게시)은 다시 찾는 이유를 만듭니다. 신메뉴·이벤트·임시 휴무를 월 2~4회 짧게 올리세요.' },
          { id: 's_book', title: '예약·문의 경로가 하나로 정리돼 있다',
            help: '전화·예약·톡톡·인스타가 제각각이면 손님이 이탈합니다. 가장 많이 받는 한 가지 경로를 예약 버튼에 연결하세요.' }
        ]
      },
      {
        id: 'go', no: 3, title: '3단계 · 길찾기/전화', icon: '🧭',
        sub: '저장한 손님이 헤매지 않고 도착하는가',
        items: [
          { id: 'g_pin', title: '지도 핀 위치가 실제 출입구와 맞다',
            help: '핀이 골목·이웃 건물에 찍히면 손님이 헤맵니다. 도로명 주소와 핀을 나란히 놓고 확인하고, 어긋나면 위치 수정을 요청하세요.' },
          { id: 'g_entrance', title: '입구·외관 사진이 등록돼 있다',
            help: '건물 안에 있는 가게는 입구 사진 한 장이 도착률을 바꿉니다. 간판·문·계단을 낮에 찍어 올리세요.' },
          { id: 'g_parkinfo', title: '주차 안내(위치·요금·대수)가 상세하다',
            help: '주차장 입구가 어디인지, 몇 대인지, 무료인지를 사진과 함께 적습니다. 차로 오는 손님의 마지막 이탈을 막습니다.' },
          { id: 'g_call', title: '전화번호가 맞고 3초 안에 받는다',
            help: '전화 버튼을 누른 손님이 3초 안에 응대를 받아야 예약·문의로 이어집니다. 못 받은 전화는 영업시간 안에 반드시 다시 겁니다.' }
        ]
      },
      {
        id: 'review', no: 4, title: '4단계 · 리뷰', icon: '⭐',
        sub: '다녀간 손님이 후기를 남기고 다시 오는가',
        items: [
          { id: 'r_ask', title: '영수증·예약자 리뷰 요청 접점이 있다',
            help: '결제·체크아웃 때 「후기 QR 안내문」(이 탭의 QR 팩)을 보여 주거나 영수증·예약 문자에 리뷰 링크를 넣습니다. 별점·내용은 조건으로 걸지 말고 솔직하게 부탁하세요.' },
          { id: 'r_reply', title: '모든 리뷰에 24시간 안에 답글을 단다',
            help: '답글은 다음 손님에게 보이는 신호입니다. 감사 인사 + 구체적인 한 문장으로 24시간 안에 답하고, 낮은 별점도 사실관계만 차분히 밝힙니다.' }
        ]
      }
    ],
    /* 남는 우선순위 자리를 채우는 「유지 점검」 3가지 */
    maintain: [
      { id: 'm_reply', title: '리뷰 답글 24시간 내 유지', help: '새 리뷰가 들어오면 그날 안에 답글을 답니다.' },
      { id: 'm_photo', title: '월 1회 새 사진 1장 이상 추가', help: '배·메뉴·계절 풍경 사진을 꾸준히 보태 첫 화면을 새로 유지합니다.' },
      { id: 'm_news', title: '주 1회 소식 게시', help: '신메뉴·이벤트·임시 휴무를 짧게라도 주 1회 올립니다.' }
    ],
    mapRows: [
      { id: 'hours', icon: '🕒', name: '영업시간·휴무', help: '영업시간·휴무·입실/퇴실·라스트오더까지 같은 값' },
      { id: 'menu', icon: '🍽️', name: '대표메뉴·가격', help: '대표메뉴 이름과 가격을 사진이 아니라 텍스트로' },
      { id: 'park', icon: '🅿️', name: '주차·교통', help: '주차 위치·요금·대중교통·단체석' },
      { id: 'intro', icon: '📝', name: '소개글', help: '지역+업종 키워드가 들어간 한 줄 소개' }
    ],
    platforms: [
      { id: 'naver', name: '네이버 플레이스', short: '네이버', url: 'https://smartplace.naver.com/' },
      { id: 'kakao', name: '카카오맵', short: '카카오맵', url: 'https://map.kakao.com/' },
      { id: 'google', name: '구글맵', short: '구글맵', url: 'https://business.google.com/locations' },
      { id: 'danggeun', name: '당근 비즈프로필', short: '당근', url: 'https://bizprofile.daangn.com/' }
    ],
    /* 후기 QR 안내문 원클릭 예시 — 사업장 대표번호·개인번호 없음 */
    qrPresets: {
      machomarine: {
        label: '☕ 마초마린카페 예시',
        name: '마초마린카페',
        intro: '포항역 차로 3분 · 9.77톤 배 MACHO MARINE이 전시된 카페 · 09:00~22:00 (화요일 휴무)',
        benefit: '사진 3장·200자 리뷰 시 마리나 슈페너/디저트',
        link: 'https://m.place.naver.com/restaurant/1079792898/review/visitor'
      },
      bomunchae: {
        label: '🏡 보문채펜션 예시',
        name: '보문채펜션',
        intro: '경주 천북면 · 보문관광단지 인근 · 사계절 숯불 바베큐 & 무료 불멍',
        benefit: '체크아웃 후 사진 2장과 솔직한 후기를 남겨 주시면 큰 힘이 됩니다',
        link: 'https://m.place.naver.com/accommodation/37430029/review/visitor'
      }
    },
    qrCaution: '네이버 플레이스 리뷰 정책은 별점·긍정 내용을 조건으로 요구하거나 대가관계를 밝히지 않은 리뷰를 금지합니다. 혜택 문구를 넣었다면 손님이 혜택 받은 사실을 후기에 함께 밝히도록 안내하고, 별점과 내용은 조건으로 걸지 마세요.'
  };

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
    PLAN_WEEKS: PLAN_WEEKS,
    LOCAL_PROFILE: LOCAL_PROFILE,
    PRODUCT_MODE: PRODUCT_MODE,
    LEAK_KIT: LEAK_KIT
  };
})();
