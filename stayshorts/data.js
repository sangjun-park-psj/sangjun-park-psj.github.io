/* ============================================================
   스테이쇼츠 (StayShorts) — 정적 데이터셋
   - 실제 직거래/업체 정보(보문채펜션·마초마린카페)와
     예시 데이터(제휴 슬롯 데모)를 명확히 구분합니다.
   - 개인 휴대폰 번호·경쟁 브랜드 비교 문구는 포함하지 않습니다.
   ============================================================ */
(function () {
  'use strict';

  window.SS_DATA = {
    brand: {
      nameKo: '스테이쇼츠',
      nameEn: 'StayShorts',
      tagline: '숙소·맛집을 숏폼으로 잇는 올인원 트래블 허브',
      version: 'v1.0 · 오픈 베타'
    },

    /* ---------- 지역 / 테마 ---------- */
    regions: [
      { id: 'all', label: '전체', en: 'All' },
      { id: 'gyeongju', label: '경주', en: 'Gyeongju', ja: '慶州', zh: '庆州' },
      { id: 'pohang', label: '포항', en: 'Pohang', ja: '浦項', zh: '浦项' },
      { id: 'jeju', label: '제주', en: 'Jeju', ja: '済州', zh: '济州' },
      { id: 'gangneung', label: '강릉', en: 'Gangneung', ja: '江陵', zh: '江陵' },
      { id: 'yeosu', label: '여수', en: 'Yeosu', ja: '麗水', zh: '丽水' },
      { id: 'busan', label: '부산', en: 'Busan', ja: '釜山', zh: '釜山' }
    ],

    themes: [
      { id: 'all', label: '전체', en: 'All', ja: 'すべて', zh: '全部' },
      { id: 'fire', label: '불멍', en: 'Fire pit', ja: '焚き火', zh: '篝火', hashtag: '불멍' },
      { id: 'ocean', label: '오션뷰', en: 'Ocean view', ja: 'オーシャンビュー', zh: '海景', hashtag: '오션뷰' },
      { id: 'pool', label: '풀빌라', en: 'Pool villa', ja: 'プールヴィラ', zh: '泳池别墅', hashtag: '풀빌라' },
      { id: 'family', label: '가족', en: 'Family', ja: 'ファミリー', zh: '亲子', hashtag: '가족여행' },
      { id: 'value', label: '가성비', en: 'Best value', ja: 'コスパ', zh: '性价比', hashtag: '가성비숙소' }
    ],

    seasons: [
      { id: 'winter', label: '겨울', en: 'Winter', ja: '冬', zh: '冬季', word: '겨울' },
      { id: 'spring', label: '봄', en: 'Spring', ja: '春', zh: '春季', word: '봄' },
      { id: 'summer', label: '여름', en: 'Summer', ja: '夏', zh: '夏季', word: '여름' },
      { id: 'autumn', label: '가을', en: 'Autumn', ja: '秋', zh: '秋季', word: '가을' },
      { id: 'all', label: '사계절', en: 'All seasons', ja: 'オールシーズン', zh: '四季', word: '사계절' }
    ],

    audiences: [
      { id: 'couple', label: '커플', en: 'Couple', ja: 'カップル', zh: '情侣', word: '커플' },
      { id: 'family', label: '가족', en: 'Family', ja: '家族', zh: '家庭', word: '가족' },
      { id: 'friends', label: '친구모임', en: 'Friends', ja: '友達同士', zh: '朋友出行', word: '친구모임' },
      { id: 'group', label: '단체', en: 'Group', ja: '団体', zh: '团体', word: '단체' },
      { id: 'kids', label: '아이동반', en: 'With kids', ja: '子ども連れ', zh: '亲子出行', word: '아이랑' },
      { id: 'solo', label: '1인', en: 'Solo', ja: '一人旅', zh: '独自旅行', word: '1인' }
    ],

    /* ---------- 제휴 프로그램 (2026-12 공식 안내 기준 확인) ---------- */
    affiliates: [
      {
        id: 'direct', name: '보문채 직거래 (자체 예약)', shortName: '직거래', badge: '직거래 · 수수료 0%',
        rate: 0, rateLabel: '0% (수수료 없음)', feeText: '수수료 0%',
        emoji: '🏡', accent: 'gold',
        disclosure: '※ 본 콘텐츠는 사업자가 직접 운영하는 숙소·매장의 예약·방문 안내입니다.',
        difficulty: '없음 · 자체 예약 링크', cookie: '해당 없음', minPayout: '없음',
        caution: '실제 운영 숙소 직접 예약 · 자사 서비스 홍보 표기 · 운영 원가·세금 별도',
        incentive: '없음', cookieShort: '—', minShort: '없음'
      },
      {
        id: 'herego', name: '여기어때', shortName: '여기어때', badge: '여기어때 6%',
        rate: 0.06, rateLabel: '국내숙소 6% (해외 5% · 레저·티켓 4%)', feeText: '6%',
        emoji: '🌊', accent: 'sky',
        disclosure: '※ 이 콘텐츠는 여기어때 제휴마케팅 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받을 수 있습니다.',
        difficulty: '보통 · SNS 채널·심사', cookie: '7일 (클릭 후)', minPayout: '없음 · 1원부터 매월 정산',
        caution: 'PC웹↔앱 실적 미연동 · 모텔·항공 제외 · 365일 미클릭 링크 휴면',
        incentive: '월 정산 50만 원↑ 인센티브 5% (100만↑ 7% · 300만↑ 10% · 500만↑ 15%)',
        cookieShort: '7일', minShort: '없음'
      },
      {
        id: 'myrealtrip', name: '마이리얼트립', shortName: '마이리얼트립', badge: '마이리얼트립 7%',
        rate: 0.07, rateLabel: '최대 7%', feeText: '최대 7%',
        emoji: '✈️', accent: 'sky',
        disclosure: '※ 이 콘텐츠는 마이리얼트립 마케팅 파트너 활동의 일환으로, 예약 발생 시 일정액의 수수료를 제공받습니다.',
        difficulty: '보통 · SNS 채널·심사', cookie: '7일', minPayout: '10만 원 초과',
        caution: '여행 완료 건만 집계 · 해외렌터카·여행자보험 제외 · 개인은 3.3% 공제',
        incentive: '없음', cookieShort: '7일', minShort: '10만 원'
      },
      {
        id: 'tripcom', name: '트립닷컴', shortName: '트립닷컴', badge: '트립닷컴 최대 7%',
        rate: 0.07, rateLabel: '최대 7% (호텔 예시 6% · 항공 0.8%)', feeText: '최대 7%',
        emoji: '🧳', accent: 'sky',
        disclosure: '※ 해당 게시물은 트립닷컴 제휴마케팅의 일환으로, 이에 따른 일정 수수료를 제공받고 있습니다.',
        difficulty: '쉬움 · 승인 심사 없음', cookie: '웹 30일 · 앱 7일', minPayout: 'US$200 (HKD 1,500)',
        caution: '상품·실적별 차등 요율 · 유료 검색(PPC) 금지 · 입금 영업일 40~60일',
        incentive: '없음', cookieShort: '30일', minShort: 'US$200'
      },
      {
        id: 'agoda', name: '아고다', shortName: '아고다', badge: '아고다 4~5%',
        rate: 0.045, rateLabel: '4~5% (1~50건 4% · 51~300건 4.5% · 301건↑ 5%)', feeText: '4~5%',
        emoji: '🏨', accent: 'sky',
        disclosure: '※ 이 콘텐츠는 아고다 제휴 파트너 프로그램의 일환으로, 예약 발생 시 일정액의 수수료를 제공받습니다.',
        difficulty: '보통 · 웹사이트 필수', cookie: '제휴 센터 약관 확인', minPayout: 'US$200',
        caution: '숙소만 대상 · 체크아웃 완료 후 지급 · USD 송금',
        incentive: '없음', cookieShort: '약관 확인', minShort: 'US$200'
      },
      {
        id: 'coupang', name: '쿠팡트래블 (쿠팡파트너스)', shortName: '쿠팡트래블', badge: '쿠팡트래블 3%+',
        rate: 0.03, rateLabel: '최저 3% (카테고리별 상이)', feeText: '3%+',
        emoji: '🛒', accent: 'sky',
        disclosure: '※ 이 콘텐츠는 쿠팡파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.',
        difficulty: '쉬움 · 쿠팡파트너스 가입', cookie: '24시간', minPayout: '1만 원',
        caution: '상품별 요율 상이 · 24시간 내 구매만 인정 · 미달 시 최대 6개월 이월',
        incentive: '없음', cookieShort: '24시간', minShort: '1만 원'
      },
      {
        id: 'klook', name: '클룩 (Klook)', shortName: '클룩', badge: '클룩 5%',
        rate: 0.05, rateLabel: '최대 5% (액티비티·투어·입장권 등)', feeText: '최대 5%',
        emoji: '🎟️', accent: 'sky',
        disclosure: '※ 이 콘텐츠는 클룩(Klook) 제휴 프로그램의 일환으로, 예약 발생 시 일정액의 수수료를 제공받습니다.',
        difficulty: '보통 · 웹사이트 필수', cookie: '30일 (호텔 7일)', minPayout: 'US$150',
        caution: '이용 완료 후 지급 · 유료 검색광고 금지 · 6개월 무실적 시 정지 가능',
        incentive: '목표 달성 시 추가 보너스 커미션', cookieShort: '30일', minShort: 'US$150'
      }
    ],

    /* ---------- 상단 고정: 실제 직거래/업체 (REAL) ---------- */
    pinned: [
      {
        id: 'bomunchae', kind: 'real', realLabel: '실제 직거래 · 수수료 0%',
        name: '경주 보문채펜션', nameEn: 'Bomunchae Pension', regionId: 'gyeongju', regionLabel: '경주',
        themeIds: ['fire', 'family'], provider: 'direct',
        address: '경북 경주시 천북면 천북남로 516-595 · 보문관광단지에서 차로 약 10분',
        facts: [
          '원룸형 99,000 / 119,000 / 169,000원',
          '복층형 119,000 / 149,000 / 179,000원',
          'A동 201·202호 149,000 / 179,000 / 229,000원',
          'B·C동 201호 209,000 / 239,000 / 289,000원 (성수기 별도 문의)'
        ],
        points: '사계절 실내 숯불 바베큐장(4인 30,000원·17~23시) · 무료 불멍 18~22시 · 복층형 최대 6인, A동 최대 8인, B·C동 201호 최대 10인',
        price: '평일 원룸형 99,000원~',
        hours: '입실 15:00 · 퇴실 11:00',
        link: 'https://www.bookingplay.co.kr/booking/1/1911',
        links: [
          { label: '실시간 예약', url: 'https://www.bookingplay.co.kr/booking/1/1911', primary: true },
          { label: '바로숙박 0%', url: 'https://sangjun-park-psj.github.io/barosukbak/' }
        ],
        hook: '경주 불멍 펜션 평일 99,000원~ 실화?'
      },
      {
        id: 'macho', kind: 'real', realLabel: '실제 업체 · 연계 코스',
        name: '포항 마초마린카페', nameEn: 'Macho Marine Cafe', regionId: 'pohang', regionLabel: '포항',
        themeIds: ['family'], provider: 'direct',
        address: '경북 포항시 북구 흥해읍 이인로20번길 6-7 · KTX 포항역에서 차로 약 3분(약 1.1km)',
        facts: ['영업 09:00~22:00 · 화요일 휴무 · 브런치 11:00~', '대표번호 054-262-2488 · 마당 무료 주차'],
        points: '9.77톤 실제 선박 MACHO MARINE 포토존(운항 없음) · 별관 단체석 20명 정도 · 뱅쇼 6,000원·아포가토 6,500원·빠네 양송이 스프 8,500원',
        price: '뱅쇼 6,000원 · 브런치 11:00~',
        hours: '09:00~22:00 (화요일 휴무)',
        link: 'https://sangjun-park-psj.github.io/macho-card/',
        links: [
          { label: '디지털 명함', url: 'https://sangjun-park-psj.github.io/macho-card/', primary: true },
          { label: '미식한바퀴', url: 'https://sangjun-park-psj.github.io/misik-hanbakwi/' }
        ],
        hook: '포항역 3분, 마당에 진짜 배가 있는 카페'
      }
    ],

    /* ---------- 큐레이션 카드: 제휴 슬롯 예시 데이터 (DEMO) ---------- */
    stays: [
      { id: 'demo-gy-1', demo: true, name: '경주 보문단지 패밀리 풀빌라', regionId: 'gyeongju', themeIds: ['family', 'pool', 'fire'], provider: 'herego', price: '평일 18만 원대~', hook: '아이랑 6인, 실내 바베큐·불멍 마당', tags: ['가족', '풀빌라', '불멍'] },
      { id: 'demo-gy-2', demo: true, name: '보문호 커플 불멍 스테이', regionId: 'gyeongju', themeIds: ['fire'], provider: 'myrealtrip', price: '평일 12만 원대~', hook: '보문호 산책 10분, 화로 불멍', tags: ['커플', '불멍'] },
      { id: 'demo-gy-3', demo: true, name: '천북 가성비 패밀리 펜션', regionId: 'gyeongju', themeIds: ['value', 'family'], provider: 'coupang', price: '1박 8만 원대~', hook: '평일 가격, 4인 기준', tags: ['가성비', '가족'] },
      { id: 'demo-ph-1', demo: true, name: '영일대 오션뷰 호캉스', regionId: 'pohang', themeIds: ['ocean'], provider: 'tripcom', price: '주중 14만 원대~', hook: '영일대 바다 전망, 조식 포함', tags: ['오션뷰', '호캉스'] },
      { id: 'demo-ph-2', demo: true, name: '포항 스페이스워크 가족 풀빌라', regionId: 'pohang', themeIds: ['family', 'pool'], provider: 'klook', price: '주말 22만 원대~', hook: '스페이스워크 차로 10분, 6인 풀빌라', tags: ['가족', '풀빌라'] },
      { id: 'demo-jj-1', demo: true, name: '서귀포 오션뷰 풀빌라', regionId: 'jeju', themeIds: ['ocean', 'pool'], provider: 'myrealtrip', price: '평일 21만 원대~', hook: '바다 바로 앞, 프라이빗 풀', tags: ['오션뷰', '풀빌라'] },
      { id: 'demo-jj-2', demo: true, name: '애월 불멍 스테이', regionId: 'jeju', themeIds: ['fire', 'ocean'], provider: 'herego', price: '평일 16만 원대~', hook: '노을 보며 화로 불멍', tags: ['불멍', '오션뷰'] },
      { id: 'demo-jj-3', demo: true, name: '성산 가성비 게스트하우스', regionId: 'jeju', themeIds: ['value'], provider: 'coupang', price: '1박 5만 원대~', hook: '성산일출봉 차로 10분', tags: ['가성비'] },
      { id: 'demo-gn-1', demo: true, name: '경포 오션뷰 호텔', regionId: 'gangneung', themeIds: ['ocean'], provider: 'tripcom', price: '주중 13만 원대~', hook: '경포해변 도보 5분, 오션뷰', tags: ['오션뷰', '호텔'] },
      { id: 'demo-gn-2', demo: true, name: '안목 불멍 펜션', regionId: 'gangneung', themeIds: ['fire', 'family'], provider: 'herego', price: '평일 15만 원대~', hook: '커피거리 5분, 마당 화로', tags: ['불멍', '가족'] },
      { id: 'demo-ys-1', demo: true, name: '돌산 오션뷰 풀빌라', regionId: 'yeosu', themeIds: ['ocean', 'pool'], provider: 'herego', price: '평일 19만 원대~', hook: '남해 바다 전망, 개별 풀', tags: ['오션뷰', '풀빌라'] },
      { id: 'demo-ys-2', demo: true, name: '여수 가성비 패밀리 펜션', regionId: 'yeosu', themeIds: ['value', 'family'], provider: 'coupang', price: '1박 9만 원대~', hook: '엑스포장 차로 10분, 4인', tags: ['가성비', '가족'] },
      { id: 'demo-bs-1', demo: true, name: '해운대 오션뷰 호캉스', regionId: 'busan', themeIds: ['ocean'], provider: 'agoda', price: '주중 17만 원대~', hook: '해운대 해변 도보 3분', tags: ['오션뷰', '호캉스'] },
      { id: 'demo-bs-2', demo: true, name: '기장 가족 풀빌라', regionId: 'busan', themeIds: ['family', 'pool'], provider: 'klook', price: '주말 24만 원대~', hook: '기장 바다, 8인 기준', tags: ['가족', '풀빌라'] }
    ],

    /* ---------- 지역별 A등급 키워드 (키워드세공 표준셋 기반) ---------- */
    regionKeywords: {
      gyeongju: ['경주 보문채펜션', '경주 보문단지 숙소', '경주 보문단지 숙소 추천', '보문관광단지 숙소', '경주 천북면 펜션', '경주 가족여행 숙소 6명', '경주 가족여행 숙소 10명', '경주 단체 숙소 추천', '경주 바베큐 펜션', '경주 불멍 펜션', '경주 불멍 숙소', '경주 실내 바베큐 펜션', '경주 가성비 펜션', '경주 커플 숙소', '경주 아이랑 숙소', '경주 겨울 여행 숙소', '보문호 산책로'],
      pohang: ['포항 마초마린카페', '포항역 카페 추천', '포항역 근처 카페', '포항 흥해 카페', '흥해읍 카페', '포항 브런치 카페 추천', '포항 대형 카페 추천', '포항 모임 장소', '포항 데이트코스', '포항 여행 코스', '포항 가볼만한곳', '포항 뱅쇼 맛집', '포항 수험표 이벤트', '영일대 오션뷰 숙소', '포항 경주 여행'],
      jeju: ['제주 오션뷰 숙소', '제주 풀빌라 추천', '제주 가성비 숙소', '제주 불멍 숙소', '제주 가족 여행 숙소', '서귀포 오션뷰 숙소', '제주 애월 숙소', '제주 1박2일 코스', '제주 성산 숙소'],
      gangneung: ['강릉 오션뷰 숙소', '강릉 경포 호텔', '강릉 불멍 펜션', '강릉 가족 여행 숙소', '강릉 안목 커피거리 숙소', '강릉 풀빌라 추천', '강릉 1박2일 숙소'],
      yeosu: ['여수 오션뷰 숙소', '여수 돌산 풀빌라', '여수 가성비 숙소', '여수 가족 여행 숙소', '여수 밤바다 숙소', '여수 엑스포 숙소', '여수 1박2일 코스'],
      busan: ['부산 오션뷰 호텔', '해운대 호캉스', '부산 기장 풀빌라', '부산 가족 여행 숙소', '광안리 오션뷰 숙소', '부산 불멍 펜션', '부산 1박2일 숙소']
    },

    /* ---------- 수요 레이더: 예시 기준선 (예시 기준) ----------
       실측 기록은 analytics.js가 브라우저 localStorage에 따로 쌓고,
       여기 기준선과 합산하되 배지로 구분해 표시합니다. */
    seedDemand: {
      queries: [
        { term: '경주 보문채펜션', region: 'gyeongju', theme: 'family', count: 420, clicks: 88 },
        { term: '경주 불멍 펜션', region: 'gyeongju', theme: 'fire', count: 385, clicks: 71 },
        { term: '포항 마초마린카페', region: 'pohang', theme: 'family', count: 340, clicks: 66 },
        { term: '경주 가족여행 숙소 6명', region: 'gyeongju', theme: 'family', count: 298, clicks: 52 },
        { term: '포항역 카페 추천', region: 'pohang', theme: 'family', count: 276, clicks: 49 },
        { term: '제주 오션뷰 풀빌라', region: 'jeju', theme: 'ocean', count: 254, clicks: 41 },
        { term: '강릉 경포 오션뷰 호텔', region: 'gangneung', theme: 'ocean', count: 231, clicks: 38 },
        { term: '여수 돌산 풀빌라', region: 'yeosu', theme: 'pool', count: 205, clicks: 33 },
        { term: '부산 해운대 오션뷰 호캉스', region: 'busan', theme: 'ocean', count: 188, clicks: 29 },
        { term: '경주 단체 숙소 추천', region: 'gyeongju', theme: 'family', count: 176, clicks: 27 },
        { term: '포항 오션뷰 스테이', region: 'pohang', theme: 'ocean', count: 150, clicks: 21 },
        { term: '제주 가성비 숙소', region: 'jeju', theme: 'value', count: 132, clicks: 18 }
      ],
      regions: { gyeongju: 520, pohang: 410, jeju: 300, gangneung: 240, yeosu: 190, busan: 170 },
      themes: { fire: 380, family: 340, ocean: 300, pool: 210, value: 160 },
      heatmap: {
        gyeongju: { fire: 160, family: 150, ocean: 40, pool: 70, value: 100 },
        pohang: { fire: 60, family: 80, ocean: 110, pool: 60, value: 100 },
        jeju: { fire: 70, family: 60, ocean: 110, pool: 90, value: 70 },
        gangneung: { fire: 80, family: 50, ocean: 90, pool: 30, value: 30 },
        yeosu: { fire: 30, family: 40, ocean: 70, pool: 60, value: 30 },
        busan: { fire: 30, family: 40, ocean: 70, pool: 50, value: 30 }
      },
      rising: [
        { label: '불멍 스테이', delta: '+38%', themeId: 'fire' },
        { label: '겨울 가족 여행', delta: '+24%', themeId: 'family' },
        { label: '오션뷰 호캉스', delta: '+19%', themeId: 'ocean' },
        { label: '가성비 풀빌라', delta: '+12%', themeId: 'pool' },
        { label: '평일 커플 숙소', delta: '+9%', themeId: 'value' }
      ]
    },

    /* ---------- 링크 허브 초기 예시 (localStorage 최초 1회 시드) ---------- */
    defaultLinks: [
      {
        id: 'lk-1', num: 1,
        title: '경주 불멍 펜션 평일 9.9만 원 실화? | 보문채펜션',
        url: 'https://www.bookingplay.co.kr/booking/1/1911',
        provider: 'direct', note: '숏폼 #01 · 직거래 예약'
      },
      {
        id: 'lk-2', num: 2,
        title: '포항역 3분, 마당에 진짜 배가 있는 카페 | 마초마린',
        url: 'https://sangjun-park-psj.github.io/macho-card/',
        provider: 'direct', note: '숏폼 #02 · 연계 코스'
      }
    ],

    /* ---------- 판독기 위험 표현 사전 ---------- */
    riskDict: [
      { re: /최저가\s*보장/g, label: '최저가 보장', severity: 'high', why: '가격 비교 근거 없이 최저가를 단정하면 과장광고에 해당할 수 있어요.', safe: '합리적인 요금' },
      { re: /무조건/g, label: '무조건', severity: 'high', why: '결과를 단정하는 표현은 기만적 표시광고로 보일 수 있어요.', safe: '대체로' },
      { re: /100\s*%/g, label: '100%', severity: 'high', why: '100% 단정은 예외를 지우는 과장 표현이에요.', safe: '높은 확률로' },
      { re: /완벽(한|하게|해)?/g, label: '완벽', severity: 'mid', why: '주관적 단정 표현은 줄이는 편이 안전해요.', safe: '깔끔한' },
      { re: /최고(의|로)?/g, label: '최고', severity: 'mid', why: '근거 없는 최상급 표현은 과장으로 읽힐 수 있어요.', safe: '만족도 높은' },
      { re: /최저(가|로)?/g, label: '최저', severity: 'mid', why: '비교 근거를 함께 적지 않으면 과장이 돼요.', safe: '가벼운' },
      { re: /1\s*위/g, label: '1위', severity: 'mid', why: '공식 근거 없는 순위 표현은 주의가 필요해요.', safe: '인기' },
      { re: /유일(한|하게)?/g, label: '유일', severity: 'mid', why: '독점·유일 표현은 사실 확인 없이는 쓰지 마세요.', safe: '드문' },
      { re: /절대/g, label: '절대', severity: 'mid', why: '단정 부사는 광고 심의에서 지적될 수 있어요.', safe: '꼭' },
      { re: /보장(한다|해|된)?/g, label: '보장', severity: 'mid', why: '보장 표현은 소비자 기대를 과도하게 높여요.', safe: '기대할 수 있는' },
      { re: /내돈내산/g, label: '내돈내산', severity: 'high', why: '직접 경험하지 않은 콘텐츠에 내돈내산을 쓰면 후기 위장에 해당해요.', safe: '공식 정보 기준' },
      { re: /직접\s*(가|다녀|먹|묵어|체험)(봤|봤다|본|합니다)?/g, label: '직접 방문 단정', severity: 'high', why: '실제 방문·투숙 없이 직접 가본 것처럼 쓰면 기만 표시광고 위험이 있어요.', safe: '공식 안내를 확인해 보니' },
      { re: new RegExp('한' + '옥', 'g'), label: '구조 오표기', severity: 'high', why: '보문채펜션은 해당 구조가 아닙니다. 사실과 다른 문구는 금지예요.', safe: '아늑한' },
      { re: new RegExp('단체\\s*' + '독' + '채', 'g'), label: '객실 형태 오표기', severity: 'high', why: '보문채펜션은 총 11실 운영으로 해당 표현은 사실과 다릅니다.', safe: '단체 숙소' },
      { re: new RegExp('새싹' + '인삼\\s*무료', 'g'), label: '재생동 무료 오표기', severity: 'high', why: '재생동은 무료 증정 대상이 아닙니다. 관람으로만 표기하세요.', safe: '마당 재생동 관람' },
      { re: new RegExp('01' + '0-\\d{4}-\\d{4}', 'g'), label: '개인 휴대폰 번호', severity: 'high', why: '개인 번호는 노출하지 않습니다.', safe: '054-262-2488' }
    ]
  };
})();
