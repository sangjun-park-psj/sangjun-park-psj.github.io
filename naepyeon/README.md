# 내편중개 (BuySide Korea) — 매수인 편 정액 중개 플랫폼

라이브 URL: https://sangjun-park-psj.github.io/naepyeon/

운영 주체: 스마트팜공인중개사사무소 (대표 박상준) · 개설등록 제47113-2025-00056호
부속 자격: 대구지방법원 매수신청대리인 등록 제12-24-9호 (더현장 경매임장센터 연계)

## 파일 구성

| 파일 | 역할 |
|---|---|
| `index.html` | 랜딩 — 히어로, 수수료 계산기, 3단 상품, 12단계 트래커 데모, 인스펙션·네고 리포트, 진행 순서, 상담 신청 폼, 요율표·고지, FAQ |
| `tracker.html` | 고객용 거래 트래커(예시) — `?t=접수번호&s=진행단계` 로 링크 발급 |
| `assets/style.css` | 공용 스타일 (반응형: 1440 · 390 검증) |
| `assets/app.js` | 계산기 · 트래커 데모 · 상담 신청(Google Forms) 로직 |
| `og-cover.png` | 공유 썸네일 1200×630 |

## 수정할 때 자주 건드리는 곳

1. **상품 가격** — `assets/app.js` 상단 `PRICE_A`(① 49만), `PRICE_B`(② 149만), 그리고 `index.html`의 가격 표기(`.price b`).
2. **법정 상한 요율** — `assets/app.js`의 `SALE_BRACKETS`(시행규칙 별표 1)와 `index.html` `#legal` 요율표. 요율이 개정되면 두 곳을 함께 고칩니다.
3. **상담 폼** — `assets/app.js`의 `NP_FORM.endpoint` / `NP_FORM.entry`.
   Google Form: `내편중개_상담신청_설문지`
   - formId `1exq1mBjbDzPWmgxOiCStu0UABB7Ygupkmgy-44wwDro`
   - 응답 주소 `https://docs.google.com/forms/d/e/1FAIpQLSf9yX3IR5XYXoTNHavz44T7Yq5dNVT8U35IjVQ6JuAJVCp52w/formResponse`
   - 문항(entry) — 이름 `1850303181` / 연락처 `1008589142` / 희망 상품 `952789802` / 주소·지역 `2111028416` / 매매가대 `1322974784` / 메모 `1445780345` / 동의 `1949768073`
   - 문항을 추가·삭제하면 entry 값이 바뀌므로, 폼의 viewform HTML에서 `entry.<문항ID>`를 다시 확인해 갱신합니다.
4. **연락처·주소·등록번호** — `index.html`의 상단 고지 띠, `.contact-box`, `#legal .publish-card`, `footer.site`.

## 법적 가드레일 (문구 수정 시 유지)

- 금지: “수수료 반값”, “국내 유일”, “업계 1위”, “최저가”, “임장비 별도”, “낙찰 보장”, “전세사기 100% 예방”
- 필수: “약정 보수가 법정 중개보수 상한을 초과할 경우 법정 상한액을 보수로 적용합니다”, “부가세 적용 여부는 계약 체결 전 별도 고지”, “수수료는 법으로 정해진 것이 아니며 협상 가능”
- 3억 이하 구간: “같은 값, 두 배 서비스(인스펙션·네고·트래커)” / 5억 이상: “최대 66.9% 절감(9억 기준)”
- 1억 원 미만 구간은 ①·② 상품을 판매하지 않고 법정 상한액만 받는다는 고지를 유지

## 배포

`main` 브랜치에 커밋하면 GitHub Pages가 자동 반영합니다(1~3분).

```bash
git add naepyeon && git commit -m "naepyeon: ..." && git push origin main
```
