# 이미온(IMION) — 1기 사전신청 랜딩 (PWA)

`sangjun0038611@gmail.com`의 `work_timemachine_platform/index.html`을 그대로 배포한 정적 페이지입니다.
원본: `work_timemachine_platform/template.html` + `python3 build.py --deploy <이 폴더>`

- 대상 주소: https://sangjun-park-psj.github.io/imion/
- 사전신청 폼은 `work_timemachine_platform/connect/` 키트(Apps Script 웹훅)로 연결합니다.

## PWA(모바일 웹앱) 구성

| 파일 | 역할 |
|---|---|
| `manifest.webmanifest` | 앱 이름·아이콘·테마색·start_url(`/imion/`)·standalone |
| `sw.js` | 서비스 워커 — HTML network-first, 정적 자산 stale-while-revalidate, 폼 전송(POST)·외부 도메인은 통과 |
| `icon-192.png` · `icon-512.png` · `icon-maskable-512.png` | 앱 아이콘(브랜드 모래시계 마크) |
| `apple-touch-icon.png` · `favicon-32.png` · `favicon.ico` | iOS·브라우저 탭 아이콘 |

`index.html` 상단에는 `<link rel="manifest">`·`theme-color`·iOS 메타가, 본문 끝에는 설치 배너(`beforeinstallprompt` + iOS/PC 수동 안내 모달)와 서비스 워커 등록 스크립트가 들어 있습니다.
아이콘을 다시 만들려면 `work_timemachine_platform/make_icons.py`를 실행하세요.
