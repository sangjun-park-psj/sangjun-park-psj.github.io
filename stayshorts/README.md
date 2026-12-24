# 🎬 스테이쇼츠 (StayShorts) — 올인원 트래블 & 숏폼 제휴 허브 (v1.0 · 오픈 베타)

> **v1.0 · 오픈 베타** — 모바일 퍼스트 PWA로, 공개 주소 `https://sangjun-park-psj.github.io/stayshorts/` 에서 동작합니다.
> 실제 직거래 숙소(**경주 보문채펜션**)와 실제 업체(**포항 마초마린카페**)를 상단에 고정하고, 제휴 슬롯 카드는 `예시 데이터 · 제휴 슬롯` 배지로 구분합니다.

---

## 1. 한눈에 보기

| 탭 | 핵심 기능 |
|---|---|
| 🏠 **홈 · 숙소·맛집 허브** | 실제 직거래 고정 카드 2종 + 지역(경주/포항/제주/강릉/여수/부산)·테마(불멍/오션뷰/풀빌라/가족/가성비) 필터 + 제휴 슬롯 배지(여기어때 6% · 마이리얼트립 7% · 트립닷컴 최대 7% · 쿠팡트래블 3%+ · 클룩 5% · 아고다 4~5%) + 검색·퀵칩(수요 캡처 연동) |
| 🔍 **수요 캡칭 레이더 (Demand Radar)** | 모든 검색·필터·키워드 생성·링크 클릭·캠페인 실행을 `analytics.js`가 실측 기록으로 수집. **인기 검색어 TOP 10**(실측+예시 기준 배지 분리, 클릭 수), **급상승 테마 칩**, **지역별 수요 바 차트**, **지역×테마 히트맵**, 최근 캡처 이벤트 로그. 검색어 클릭 → 원클릭 캠페인 빌더 |
| 🔑 **키워드 엔진** | 지역·테마·계절·타깃 선택 → 숏폼 후킹 제목 5선 / 검색 키워드 14 + 해시태그 15(최대) + 블로그 태그 10 / 블로그 SEO 제목 3선. 원클릭 복사·토스트. 키워드세공 PRO 표준셋 A등급 키워드 결합 |
| 🎬 **AI 숏폼 스튜디오** | 1회 입력 → **5채널 동시 생성팩**: ① 15~30초 세로형 대본 + 4컷 AI 영상·편집 지시서 ② 고정댓글 + 자동 DM ③ 블로그 SEO 초안(제목·메타·H2·FAQ·체크리스트) ④ 인스타 캐러셀 5장 ⑤ 글로벌 다국어(EN·JA·ZH). 공정위 제휴 표기 자동 매칭, 유튜브 AI 표시=예, 사진·영상 저작권 체크리스트, 채널별/전체 복사, .md/.txt 다운로드 |
| 🧠 **100점 판독기** (스튜디오 내장) | 제목·대본 실시간 채점: **첫 3초 후킹 점수 /100** + 구체 개선 팁, **검색(SEO) 노출 적합도 /100**, **리스크 자동 진단**(과장·단정 표현, 후기 위장, 제휴 표기 누락, AI 표시 꺼짐, 비사실 표현) + **🛡 안전 문구로 자동 수정**(원클릭) |
| ⚡ **원클릭 캠페인 빌더** | 숙소 카드·인기 검색어·급상승 칩·히트맵 칸 어디서든 한 번에 스튜디오 입력 + 키워드 세공 + 5채널 팩 생성 → **`🔗 링크 허브에 #번호 자동 등록`** 버튼 제공 (재입력 0) |
| 🔗 **무료 링크 허브** | 프로필 1곳 링크인바이오 미리보기(폰 프레임). 상단 고정(보문채펜션 직거래 예약 · 마초마린카페 디지털 명함 + 바로숙박 0% · 미식한바퀴), 영상별 링크 #01·#02… 추가/편집/삭제(localStorage 영속), **방문자 화면 보기** 토글 |
| 💰 **수익 시뮬레이터 · 제휴 비교** | 월 조회수·링크 클릭률·예약 전환율·평균 단가 슬라이더 → 실시간 비교 카드·바(보문채 직거래 수수료 0% vs 여기어때 6%+인센티브 5~15% / 마이리얼트립 최대 7% / 트립닷컴 최대 7% / 아고다 4~5% / 쿠팡트래블 3%+ / 클룩 최대 5%) + 공식 제휴 프로그램 비교표(수수료·가입 난이도·쿠키 기간·최소 지급액·주의사항) |

**플랫폼 기본기**
- `📲 앱 설치` PWA 버튼 **상시 노출**(`hidden` 속성 없음, standalone/appinstalled일 때만 JS로 숨김). `beforeinstallprompt`가 있으면 네이티브 설치 창, 없으면 환경별 안내 모달(인앱 브라우저 → `⋮ → Chrome으로 열기` 강조 / Android Chrome / iOS Safari / PC).
- `manifest.json` · `sw.js`(캐시 `stayshorts-v1.0.0`, `stayshorts-` 접두사 캐시만 정리하는 격리형) · `icons/`(192/512/maskable/apple-touch/favicon) · `offline.html`.
- 모바일 **`← 이전`** 버튼: 공용 `/shared/mobile-back.js` 를 그대로 사용(열린 모달 먼저 닫기 → 이전 탭/뒤로가기 → 앱부티크).
- 모바일 하단 6탭 내비게이션 + 데스크톱 상단 탭. 1440 / 390px 모두 가로 스크롤 0px.

---

## 2. 파일 구성

| 파일 | 역할 |
|---|---|
| `index.html` | 6개 탭 SPA 마크업 + 법적 안내 푸터 |
| `styles.css` | 밝은 리조트/에디토리얼 테마(`#ffffff`·`#f8fafc`·`#0284c7`·`#b45309`), 반응형 |
| `data.js` | 실제 직거래/업체 데이터, 예시 제휴 카드 14종, 제휴 프로그램 7종(공식 안내 확인), 지역별 키워드, 수요 레이더 예시 기준선, 기본 링크, 위험 표현 사전 |
| `analytics.js` | **Demand Radar 어댑터**: `trackQuery / trackClick / getTopQueries / getRegionDemand / getHeatmap / getRising / getStats / subscribe` + 배포용 `FIRESTORE_PLAN`(stub) |
| `app.js` | 홈·레이더·키워드·스튜디오(5채널 엔진·판독기·캠페인 빌더)·링크 허브·시뮬레이터 로직 |
| `pwa-install.js` | v2 패턴 PWA 설치 버튼 헬퍼(환경별 안내 모달) |
| 공용 `/shared/mobile-back.js` | 모바일 `← 이전` 버튼 + `popstate` 모달 가드 (사이트 공용) |
| `manifest.json` / `sw.js` / `offline.html` | PWA 설치·오프라인 |
| `icons/` | `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`, `favicon-32.png`, `favicon.ico` (`make_icons.py`로 생성) |
| `verify.py` | Playwright 검증 + 스크린샷 (데스크톱 1440 / 모바일 390 / 인앱 카카오톡 UA) |
| `verify_report.json` | 검증 결과 전체(체크 160개, 오류 0, 금지 문구 0) |
| `preview_*.png` | 리뷰용 고해상도 스크린샷 |

---

## 3. 로컬 실행

```bash
# 저장소 루트에서
python3 -m http.server 8080 --directory work_stayshorts
# → http://localhost:8080/index.html  (서비스워커·클립보드·PWA 설치 동작)
```

```bash
# 검증 + 스크린샷 재생성
cd work_stayshorts && python3 verify.py     # 160 / 160 checks · 0 console/page errors
```

## 4. 스크린샷

| 파일 | 내용 |
|---|---|
| `preview_desktop_home.png` | 1440px 홈 전체 (히어로 · 고정 실제 카드 · 제휴 슬롯 그리드 · 푸터) |
| `preview_mobile_home.png` | 390px 홈 (하단 6탭 · 앱 설치 버튼 · `← 이전`) |
| `preview_studio.png` | 숏폼 스튜디오 (입력 폼 · 100점 판독기 · 대본/4컷 지시서/컴플라이언스) |
| `preview_score.png` | 판독기 위험 진단 상태(과장 제목 → 위험 6건 · 안전 문구 자동 수정 버튼) |
| `preview_simulator.png` | 수익 시뮬레이터 + 공식 제휴 비교표 |
| `preview_linkhub.png` | 링크 허브 (폰 미리보기 · #01~#04 · 편집 목록) |
| `preview_radar_score.png` | 수요 레이더 (실측 캡처 후 TOP 10 · 급상승 · 지역 바 · 히트맵 · 이벤트 로그) |
| `preview_keywords.png` | 키워드 엔진 결과 3종 |
| `preview_inapp_pwa.png` | 인앱 브라우저(카카오톡 UA)에서 `📲 앱 설치` → 인앱 안내 모달 |
| `preview_mobile_pwa.png` | Android Chrome UA 설치 안내 모달 |
| `preview_mobile_revenue.png` | 모바일 수익 시뮬레이터 |

---

## 5. 수요 레이더 ↔ Firebase Firestore 연결 계약 (배포 시)

v1.0 오픈 베타에서는 **localStorage** 키 `stayshorts_analytics_v1` 에만 기록합니다.

```
localStorage['stayshorts_analytics_v1'] = {
  v: 1, sessionId: 'ss-…',
  queries: { "경주 불멍 펜션": { term, region, theme, count, clicks, sources: {radar-search: 1, …}, firstAt, lastAt } },
  events: [ { id, type: 'query'|'click', term, region, theme, source, at } ]
}
```

`analytics.js`의 `FIRESTORE_PLAN`을 배포 시 `enabled: true`로 바꾸고 `write()`만 아래처럼 교체하면 같은 호출이 그대로 동작합니다.

- 컬렉션: **`stayshorts_queries`**(문서 ID `queries_<검색어 slug>`), **`stayshorts_clicks`**(문서 ID `clicks_<검색어 slug>`)
- 문서 필드: `term, region, theme, source, count, clicks, betaSession, updatedAt`
- 기록 지점: 홈 검색(`home-search`), 퀵칩(`quick-chip`), 필터(`filter`), 키워드 생성(`keyword-engine`), 스튜디오 생성(`studio`), 레이더 검색(`radar-search`), 캠페인 빌더(`campaign-builder`), 링크 클릭(`linkhub-click`), 고정 링크 클릭(`pinned-link`), 데모 링크(`demo-link`)
- 예시 기준선(`SS_DATA.seedDemand`)과 실측 기록은 **합산하되 배지(`예시 기준` / `실측 기록`)로 분리**해 표시합니다. `예시 기준 포함` 토글을 끄면 실측만 표시됩니다.

```js
// 배포 시 예시
import { getFirestore, doc, setDoc, increment, serverTimestamp } from 'firebase/firestore';
const db = getFirestore(app);
await setDoc(doc(db, 'stayshorts_queries', 'queries_' + slug), {
  term, region, theme, source,
  count: increment(1), updatedAt: serverTimestamp()
}, { merge: true });
```

---

## 6. 데이터 신뢰 규칙

- **실제 직거래/업체** (상단 고정, `실제 직거래 · 수수료 0%` / `실제 업체 · 연계 코스` 배지)
  - **경주 보문채펜션**: 경북 경주시 천북면 천북남로 516-595 · 보문관광단지에서 차로 약 10분 · 원룸형 99,000/119,000/169,000원, 복층형 119,000/149,000/179,000원, A동 201·202호 149,000/179,000/229,000원, B·C동 201호 209,000/239,000/289,000원(성수기 별도 문의) · 사계절 실내 숯불 바베큐(4인 30,000원·17~23시) · 무료 불멍 18~22시 · 입실 15:00/퇴실 11:00 · 예약 `https://www.bookingplay.co.kr/booking/1/1911` · `https://sangjun-park-psj.github.io/barosukbak/`
  - **포항 마초마린카페**: 경북 포항시 북구 흥해읍 이인로20번길 6-7 · KTX 포항역 차로 약 3분(약 1.1km) · 09:00~22:00(화요일 휴무) · 대표번호 054-262-2488 · `https://sangjun-park-psj.github.io/macho-card/` · `https://sangjun-park-psj.github.io/misik-hanbakwi/`
- **예시 데이터(제휴 슬롯) 14종**은 시연용 가상 카드이며 카드마다 `예시 데이터 · 제휴 슬롯` 배지를 붙입니다. 실제 제휴 링크는 각 제휴사 콘솔에서 발급받아 교체합니다.
- **금지 문구 0건**: 개인 휴대폰 번호, 비사실 표현(구조·객실 형태·재생동 무료 등)은 소스·화면·생성 문안 어디에도 없습니다. 판독기 위험 사전은 해당 표현을 문자열 결합으로 감지하며, 생성 템플릿은 이를 자동 배제합니다.
- **경쟁 브랜드 비교·비하 문구 없음.**
- **제휴 요율 기준일 2026-12**: 여기어때 국내숙소 6%(쿠키 7일·최소 정산 없음·인센티브 50만↑ 5% / 100만↑ 7% / 300만↑ 10% / 500만↑ 15%, 월 최대 300만), 마이리얼트립 최대 7%(쿠키 7일·10만 원 초과), 트립닷컴 최대 7%(웹 30일·앱 7일·US$200), 아고다 4~5%(US$200·쿠키 기간은 제휴 센터 약관 확인), 쿠팡트래블/쿠팡파트너스 최저 3%(24시간·1만 원), 클룩 최대 5%(30일·호텔 7일·US$150). 요율·조건은 각 사 공식 약관에 따라 변경될 수 있어 화면에 그대로 고지합니다.
- **법적 안내 푸터**: 정보·콘텐츠 도구이며 여행사·결제 당사자가 아님, 제휴 표기(공정위 표시·광고 심사지침), 시뮬레이터는 예상치이며 수익을 보장하지 않음, 예시 데이터 고지.

---

## 7. 검증 결과 (`verify_report.json`)

- **160 / 160 checks PASS**, 콘솔 오류 0 · 페이지 오류 0 · 가로 오버플로 0px(1440 / 390 / 인앱 UA)
- 데스크톱(1440): 6탭, 고정 2카드·제휴 카드 14종, 필터·검색 수요 캡처, 키워드 5/14/15/3, 스튜디오 한국어·English 대본 + 제공자별 공정위 표기 자동 매칭, 판독기(후킹/SEO/리스크 6종·안전 문구 수정), 5채널 탭·복사·다운로드(.md/.txt/5채널 .md), 캠페인 빌더 → 링크 허브 #03 자동 등록, 링크 추가/편집/삭제/방문자 모드/새로고침 영속, 시뮬레이터 실시간 계산·인센티브·비교표, 레이더 실측 캡처·TOP10 배지 분리·`예시 기준 포함` 토글·검색어 클릭 캠페인·히트맵 클릭, PWA 안내 모달
- 모바일(390, Android UA): 하단 6탭, 0px 오버플로, `← 이전`으로 PWA 모달 → 앱 모달 → 이전 탭 순서 동작, 설치 안내 모달, 캠페인 빌더
- 인앱(카카오톡 UA): 인앱 감지·`⋮ → Chrome으로 열기` 강조 안내 모달
- 정적: 금지 문구 0, 개인 번호 패턴 0, manifest/sw/icon 요건, 외부 CDN 0(완전 자체 포함)

## 8. 알려진 한계 (오픈 베타 범위)

- 실결제·실제 제휴 링크 연결·Firebase 쓰기는 아직 하지 않았습니다(오픈 베타). `analytics.js`의 `FIRESTORE_PLAN.enabled=false`.
- 5채널 생성은 외부 LLM 없이 **클라이언트 템플릿 엔진**으로 동작합니다(즉시·오프라인·무료). 배포 시 생성 문안을 LLM으로 교체해도 판독기·컴플라이언스 로직은 그대로 재사용합니다.
- 실측 수요 데이터는 이 브라우저의 localStorage에만 저장되며, `예시 기준` 수치는 시연용 기준선입니다.
- 아고다 쿠키 기간은 공식 FAQ에 표기돼 있지 않아 표에 "제휴 센터 약관 확인"으로 남겼습니다.
- PWA 설치 버튼은 `beforeinstallprompt` 지원 브라우저에서만 네이티브 설치 창을 띄우고, 그 외에는 환경별 안내 모달을 띄웁니다.
- 실기기(iOS Safari·Android Chrome) 수동 확인은 아직 하지 않았고, Chromium 기반 UA 시뮬레이션으로 검증했습니다.
