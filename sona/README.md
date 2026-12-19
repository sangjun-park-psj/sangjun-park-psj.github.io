# Sona (소나) — 실시간 동시통역

Sona · 실시간 동시통역 — Voice Persona Live Translator

- 라이브 주소: https://sangjun-park-psj.github.io/sona/
- PWA: `manifest.webmanifest`, `sw.js`, 아이콘(192/512/maskable), `📲 앱 설치하기` 버튼 + 설치 안내 모달
- 무료 모드: Web Speech API(STT) + 무료 번역 폴백(Google clients5 → Google gtx → MyMemory → Lingva) + speechSynthesis 음성 튜닝
- AI 모드(BYOK): 내 OpenAI API 키(localStorage에만 저장) → gpt-4o-mini 의역 + gpt-4o-mini-tts 신경망 음성
- 공통 트래커: `<script src="/shared/db-tracker.js" defer data-site="sona"></script>`
- 빌드: `python3 work_sona/build.py` (브랜드 값은 `work_sona/brand.config.json`)
