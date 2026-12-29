# 보문채 크루 — 크리에이터 제휴 모집 페이지 (공개 배포)

> **배포 완료 · 2026-12-30** · 라이브 주소: **https://sangjun-park-psj.github.io/bomunchae-crew/**
> 저장소: `sangjun-park-psj/sangjun-park-psj.github.io` · 경로: `bomunchae-crew/` (기존 보문채 페이지 `bomunchae/`와 폴더 분리)

## 배포 파일

| 파일 | 설명 |
|---|---|
| `index.html` | 단일 HTML(약 901 KB). 외부 CDN·외부 폰트·외부 이미지 0건. 실사진 6장은 base64 data URI로 내장. |
| `manifest.webmanifest` | PWA 매니페스트 — `보문채 크루`, `start_url: ./index.html`, `scope: ./`, `display: standalone`, `theme_color: #0E1B33`, 아이콘 192·512·maskable 512 |
| `sw.js` | 서비스워커 `bomunchae-crew-v1` — 문서는 network-first(오프라인 시 캐시 셸), 아이콘·매니페스트는 캐시 우선. `/bomunchae-crew/` 범위 밖·외부 도메인은 가로채지 않음 |
| `icons/icon-192.png` · `icon-512.png` · `icon-maskable-512.png` · `apple-touch-icon.png` | PWA·홈 화면 아이콘 (남색 바탕 + 금색 BC 메달리온) |

빌드 원본·검증 스크립트: `../work_bomunchae_crew/` (`template.html`, `build.py`, `make_icons.py`, `verify.py`, `verify_report.json`, `assets/`)

## 화면 구성 (기능 100% 보존)

1. **좌상단 `← 이전` 버튼** — 히스토리 back. 기록이 없으면 보문채 공식 정보 페이지(`/bomunchae/`)로 이동.
2. **히어로** — 「보문채 크루 · 크리에이터 제휴」, 카피 “링크 하나로 보문채를 소개하고, 예약이 들어오면 수수료.”, CTA `크루 신청하기` / `코드 발급 체험`, 3D CREW PASS 카드(기본 `CREW-MINA`)와 10%·8% 입체 코인, 수영장 실사 배경(하절기 운영 캡션).
3. **혜택** — 기본 8% / 창립 크루 10명 한정 10% 티켓(1박 99,000원 예시 7,920원·9,900원), 4혜택 카드(전용 코드·링크, 공식 소재 팩, 예약·정산 현황 표, 광고비 0원), 보문채 소개 패널(실사 사진 5장 + 실제 시설·요금).
4. **작동 방식 3단계** — ① 크루 신청 ② 전용 코드·링크 발급(`CREW-MINA` / `?crew=CREW-MINA`) ③ 예약 확정·투숙 완료 후 정산.
5. **코드 발급 체험** — 닉네임을 넣으면 `CREW-<영문닉>`(한글은 간이 로마자 변환: 미나→MINA, 김하늘→GIMHANEUL)과 `https://sangjun-park-psj.github.io/bomunchae/?crew=<코드>` 링크를 만들고 `복사` 버튼을 제공. `localStorage`(`bmcrew_issued_v1`)에만 저장. 히어로 카드 코드도 같이 바뀜.
6. **신청 폼** — 이름·활동 채널(인스타그램/블로그/유튜브/틱톡)·채널 주소·연락처·소개 한 줄 → `신청서 보내기`. 지금은 외부로 전송하지 않고 `localStorage`(`bmcrew_apps_v1`)에만 저장되며, 저장 내역·「모두 지우기」 표시. 개인정보 수집 항목·이용 목적 고지 1블록 포함.
7. **FAQ 5개** — 수수료 지급 시점 / 채널 조건 / 광고비(0원) / 창립 10% 마감 조건 / 예약 취소 시.
8. **푸터** — 보문채펜션 · 대표번호 054-262-2488 · 경북 경주시 천북면 천북남로 516-595 · 농어촌민박 신고 16-경주-2025-0196 · 개인정보 안내 · 관련 링크(보문채 공식 정보 페이지, 실시간 예약 bookingplay, 공식 홈페이지 storyingps.kr, 바로숙박 0%, 스테이쇼츠 YouTube `@stayshorts_kr`, 스테이쇼츠 웹앱).
9. **PWA** — `📲 앱 설치` 버튼(설치 가능한 브라우저에서만 노출 — `beforeinstallprompt` 수신 또는 iOS Safari·Chromium 계열). 누르면 설치 안내 모달, 설치 창을 바로 띄울 수 있으면 `지금 설치하기` 노출. 서비스워커 등록으로 오프라인에서도 열림.

## 아직 연결되지 않은 기능 (화면에 솔직하게 표기)

- **예약 추적 `?crew=` 수신** — 아직 어디에서도 읽지 않는다. 전용 링크의 기본 주소는 공개된 보문채 공식 정보 페이지(`https://sangjun-park-psj.github.io/bomunchae/?crew=CREW-MINA`)이며, 실시간 예약 페이지(`https://bookingplay.co.kr/booking/1/1911`)의 `?crew=` 추적 지원 여부는 미확인.
- **자동 정산** — 수수료 계산·정산 시스템과 연결되어 있지 않다. 예약·정산 현황 표는 “정식 오픈 시 제공”으로 표기만 했다.
- **신청서 실전송** — 신청서는 서버·메일로 전송되지 않고 이 브라우저(localStorage)에만 저장된다. 화면에 “정식 접수는 054-262-2488로 문의” 안내를 표기했다.
- **기준안** — 창립 크루 10명 한도·8%/10%·3.3% 원천징수·월 1회 정산은 2026-12-28 V2 기준안이며 세부 조건은 정식 운영 시 확정.
- 문의 창구는 푸터 대표번호 054-262-2488만 표기. 개인 휴대폰 번호 0건, 타 브랜드 실명 0건.
- 미니앱 등록은 하지 않았고, 앱부티크 카탈로그 편입은 `v13.36` 예정 항목으로만 메모해 두었다(`memory/topics/control-hub/TOPIC.md`).

## 사실 근거

- 시설·요금: `../memory/topics/bomunchae-pension/TOPIC.md`, 공개 정보 페이지 `https://sangjun-park-psj.github.io/bomunchae/` 및 `llms.txt`(2026-12-27 갱신) — 객실 11실, 원룸형 24평 최대 6인, 복층 24~35평 최대 8~10인, A동 4~8인, 201호 4~10인, 실내 숯불 바베큐 4인 30,000원(1인 추가 5,000원)·17:00~23:00, 무료 불멍 18:00~22:00, 공용 수영장 8m×30m 하절기(5/30~10/31) 한정, 입실 15:00·퇴실 11:00(입실 마감 18:00), 애견 동반 불가, 2026년 12월 예약창 평일 원룸형 99,000원~·토요일 169,000원~.
- 수수료·정산 기준: `../work_creator_partner/README.md`(V2 8%/10%), `report_8_10.html`(월 1회 정산, 체크아웃·입금 확인 건만, 사업소득 3.3% 원천징수), `../work_creator_outreach/body_01_sookso.txt`.
- 사진 출처: `../work_airbnb_bomunchae/photos/` 실사 — `07_pool_exterior.jpg`(히어로), `02_duplex_living_stairs.jpg`, `11_fire_pit.jpg`, `10_indoor_bbq_hall.jpg`, `01_duplex_living_tv.jpg`, `08_pool_deck.jpg`. 웹용으로 리사이즈·JPEG 재압축(합계 약 617 KB)해 `work_bomunchae_crew/assets/`에 저장 후 base64로 embed.
