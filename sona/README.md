# Sona (소나) — 실시간 동시통역 · v2.0 정식

Sona · 실시간 동시통역 — Voice Persona Live Translator

- 라이브 주소: https://sangjun-park-psj.github.io/sona/
- 버전: v2.0.4 (v2.0 정식) · 서비스 워커 캐시 `sona-v2.0.4`
- PWA: `manifest.webmanifest`, `sw.js`, 아이콘(192/512/maskable), `📲 앱 설치하기` 버튼 + 설치 안내 모달
- 무료 모드: Web Speech API(STT) + 무료 번역 폴백(Google clients5 → Google gtx → MyMemory → Lingva, 짧은 타임아웃) + speechSynthesis 음성 튜닝
- AI 모드(BYOK): 내 OpenAI API 키(localStorage에만 저장) → gpt-4o-mini 의역 + gpt-4o-mini-tts 신경망 음성 + 키 연결 테스트
- v2.0: 초고속 응답 모드(중간 인식 0.48초 정지 시 선확정·즉시 번역·발화 + 실측 지연 표시), 연속 통역 백오프 자동 재시작, TTS 중 마이크 홀드(하울링 차단), 긴 문장 TTS 분할, Wake Lock, 원탭 목소리 프리셋 4종, 원탭 체험 칩, 오프라인 배너, 설정·기록 자동 복원
- v2.0.1 핫픽스(Android 스피커 무음): 발화 전 마이크 스트림 즉시 해제(releaseAnalyserNow)·Android analyser 스킵, 말 끊김/수동 중지 시 미확정 문장 플러시, cancel/abort 후 70ms 안전 간격·빈 언락 발화 제거, 음성 지정 실패 시 lang만으로 1회 자동 재시도, 기기 내장 음성 우선
- v2.0.2 목소리 성별 정확도 수정: Android Google TTS 코드명(en-us-x-sfg-local 등)·한글 키워드·Google/Microsoft/Apple 남·여 음성 판별 보강, 성별 일치 최우선 점수(+20/−20), 성별 미표시·반대 성별 피치 보정 강화(0.72/0.58/1.18/1.48), 실패 시 같은 성별 대체 음성 먼저 재시도, 페르소나 시트에 실제 사용 음성 표시+기기 음성 직접 선택(고정·localStorage 복원)
- 공통 트래커: `<script src="/shared/db-tracker.js" defer data-site="sona"></script>`
- 빌드: `python3 work_sona/build.py` (브랜드 값은 `work_sona/brand.config.json`)
