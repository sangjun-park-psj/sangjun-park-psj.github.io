# /ai-hub/ — AI HUB · 멀티 AI 통합 스튜디오 (무료 BYOK PWA)

ChatGPT(OpenAI) · Claude(Anthropic) · Gemini(Google) · Perplexity · DeepSeek에 **한 번에 질문**하고,
답변을 나란히 비교(Split View)한 뒤, **총지휘자 AI**가 최종 1개의 답으로 합쳐 주는 정적 웹앱(PWA)입니다.

- 라이브: https://sangjun-park-psj.github.io/ai-hub/
- 운영비 0원: 서버·백엔드 없음(GitHub Pages 정적 호스팅). 각 AI는 사용자 본인의 API 키(BYOK)로 브라우저에서 직접 호출합니다.
- API 키는 이 브라우저의 `localStorage`에만 저장되며, 질문·키는 선택한 AI 회사의 공식 API로만 전송됩니다.
- API 키가 없어도 **실전 프롬프트 템플릿 13종**과 **데모 시뮬레이션 모드**(실제 AI 답변이 아님을 카드에 명시)로 체험할 수 있습니다.

## 주요 기능

- **동시 비교(Split View)**: AI 1~4개를 고르면 한 번의 질문으로 동시에 스트리밍 답변을 받아 나란히 표시 (모바일은 탭 전환)
- **총지휘자 통합**: 비교 후 “최종 1개로 합치기” — 지정한 메인 AI가 여러 답변을 비교·종합해 최종안 작성
- **AI 활용 분야 비교 가이드**: ChatGPT·Claude·Gemini·Perplexity·DeepSeek의 대표 강점, 추천 활용 분야, 한계점, API 발급 난이도, 비용 특징 비교 표·카드
- **목적별 최적 AI 자동 추천 프리셋**: 사업기획·제안서 / 마케팅·블로그 / 최신 검색·팩트체크 / 코딩·엑셀 자동화 / 요약·번역·행정문서를 누르면 최적 AI 2~3개 자동 선택 + 추천 이유 표시
- **프롬프트 템플릿**: 마케팅·사업기획·글쓰기·요약 13종
- **대화 기록**: localStorage에 최대 30개 자동 저장, 불러오기·삭제
- **마크다운**: 답변 마크다운 렌더링(표·코드블록·목록), 개별/전체 복사, `.md` 다운로드
- **PWA 설치**: `manifest.json`, `sw.js`(오프라인 캐시), 상단 “앱 설치하기” 버튼(`beforeinstallprompt` 크롬 설치창 + iOS Safari ‘홈 화면에 추가’ 안내 모달)

## 지원 API (2026-12 기준 모델명)

| AI | 엔드포인트 | 기본 모델 |
| --- | --- | --- |
| ChatGPT (OpenAI) | `POST https://api.openai.com/v1/chat/completions` | `gpt-6.3-astra` |
| Claude (Anthropic) | `POST https://api.anthropic.com/v1/messages` (`anthropic-dangerous-direct-browser-access: true`) | `claude-sonnet-5-5` |
| Gemini (Google) | `POST https://generativelanguage.googleapis.com/v1beta/models/{model}:streamGenerateContent?alt=sse` | `gemini-4-neon` |
| Perplexity | `POST https://api.perplexity.ai/v1/agent` (Agent API) | `perplexity/sonar` + `web_search` |
| DeepSeek | `POST https://api.deepseek.com/chat/completions` | `deepseek-flash` |

모델은 설정(⚙)에서 목록 중 선택하거나 “직접 입력”으로 새 모델 ID를 넣을 수 있습니다.

## 구성 파일

- `index.html` — 앱 전체(HTML/CSS/JS 인라인, 외부 라이브러리 없음)
- `manifest.json`, `sw.js` — PWA 매니페스트·서비스 워커
- `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`, `favicon-32.png`, `favicon.ico`, `og-image.png`
- `robots.txt`, `sitemap.xml`
