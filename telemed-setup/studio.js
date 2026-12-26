/* ============================================================
   원격진료세팅 v3 — 자동 구축 스튜디오 ②~⑤
   ② 준법 자동 방어 엔진 : 반기 30% 실시간 게이지 + 의료광고 금지표현 자동 스캐너
   ③ 원클릭 문서·페이지 자동 생성팩 : 안내·예약 페이지 HTML / 문진·동의서 / 비급여표 / 원내 QR 안내문(A4)
   ④ 글로벌급 AI 검색(GEO)·다국어·숏폼 키트 : JSON-LD(MedicalClinic+FAQPage) · llms.txt · 다국어(한/EN/日/中) · 숏폼 대본
   ⑤ 노쇼·재진 리텐션 & 운영 자동 체크 : 3단계 진행률 · 월간 자가점검 · 문자 4종 · 솔루션/EMR 연동 체크표
   ============================================================ */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- PRO 게이트 (v4 유료 이용 코드) ---------- */
  function proLocked() { return !!(window.TelemedPRO && window.TelemedPRO.isUnlocked && !window.TelemedPRO.isUnlocked()); }
  function proBlock() {
    if (!proLocked()) return false;
    if (window.TelemedPRO && window.TelemedPRO.openModal) window.TelemedPRO.openModal();
    return true;
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c];
    });
  }
  function storeGet(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
  function storeSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function fallbackCopy(txt) {
    var ta = document.createElement("textarea");
    ta.value = txt; ta.setAttribute("readonly", "");
    ta.style.position = "fixed"; ta.style.left = "-9999px";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
  }
  function copyText(txt, btn) {
    function done() {
      if (!btn) return;
      if (!btn.getAttribute("data-label")) btn.setAttribute("data-label", btn.textContent);
      btn.textContent = "복사됨 ✓";
      setTimeout(function () { btn.textContent = btn.getAttribute("data-label"); }, 1600);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done, function () { fallbackCopy(txt); done(); });
    } else { fallbackCopy(txt); done(); }
  }
  function printHtml(html) {
    var f = document.createElement("iframe");
    f.style.position = "fixed"; f.style.width = "0"; f.style.height = "0"; f.style.border = "0";
    f.setAttribute("aria-hidden", "true");
    document.body.appendChild(f);
    f.srcdoc = html;
    f.onload = function () {
      try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) {}
      setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, 2000);
    };
  }
  function wrapHtml(title, bodyText) {
    return "<!doctype html><html lang=\"ko\"><head><meta charset=\"utf-8\"><title>" + esc(title) + "</title><style>@page{size:A4;margin:14mm}body{font-family:'Pretendard','Malgun Gothic',sans-serif;padding:20px;font-size:13px;line-height:1.65;color:#111}pre{white-space:pre-wrap;font:inherit;margin:0}h1{font-size:16px;margin:0 0 10px}</style></head><body><h1>" + esc(title) + "</h1><pre>" + esc(bodyText) + "</pre></body></html>";
  }

  /* ============================================================
     공통: 의원 정보 (③ 문서·페이지 생성팩 입력값)
     ============================================================ */
  function fv(id, d) {
    var el = $(id);
    var v = el && el.value != null ? String(el.value).trim() : "";
    return v || d;
  }
  function clinicInfo() {
    return {
      name: fv("#dcName", "○○의원"),
      dept: fv("#dcDept", "내과 · 가정의학과"),
      hours: fv("#dcHours", "평일 09:00~18:00 · 토 09:00~13:00 · 일·공휴일 휴진"),
      addr: fv("#dcAddr", "○○시 ○○로 00"),
      tel: fv("#dcTel", "000-000-0000"),
      url: fv("#dcUrl", "https://example.com/telemed"),
      extra: fv("#dcExtra", "")
    };
  }
  function extraLines(c) {
    return c.extra.split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
  }

  /* ============================================================
     ②-A. 반기 30% 실시간 게이지 계산기
     ============================================================ */
  function initGauge() {
    var a = $("#lgAll"), b = $("#lgNon"), bar = $("#lgGauge"), out = $("#lgOut"), wrap = $("#lgGaugeWrap"), cp = $("#lgCopy");
    if (!a || !b) return;
    var last = "";
    function run() {
      if (proLocked()) return;
      var all = parseFloat(a.value), non = parseFloat(b.value);
      if (!(all > 0)) {
        if (bar) bar.style.width = "0%";
        if (wrap) wrap.classList.remove("over");
        if (out) out.textContent = "전체 진료 건수를 입력하면 한도가 바로 계산됩니다.";
        last = ""; return;
      }
      var lim = Math.floor(all * 0.3 + 1e-9);
      var cur = non > 0 ? Math.floor(non) : 0;
      var pct = cur / all * 100;
      var over = cur > lim;
      if (bar) bar.style.width = Math.min(100, pct / 30 * 100) + "%";
      if (wrap) wrap.classList.toggle("over", over);
      if (out) {
        if (!over) out.innerHTML = "한도 " + lim.toLocaleString() + "건 (전체의 30%) · 현재 " + cur.toLocaleString() + "건 (" + pct.toFixed(1) + "%) · <b>잔여 " + (lim - cur).toLocaleString() + "건</b><small>평일 20시~오전 7시, 토요일 18시 이후, 공휴일의 비대면진료는 산정에서 제외합니다.</small>";
        else out.innerHTML = "<b>한도 초과 " + (cur - lim).toLocaleString() + "건</b> — 현재 " + pct.toFixed(1) + "% (한도 30% · " + lim.toLocaleString() + "건)<small>한도를 넘지 않도록 대면진료로 전환하거나 다음 반기까지 조정하세요. (의료법 제34조의3①)</small>";
      }
      last = "[반기 30% 한도 계산 결과]\n전체 진료 건수: " + all.toLocaleString() + "건\n한도(30%): " + lim.toLocaleString() + "건\n현재 비대면: " + cur.toLocaleString() + "건 (" + pct.toFixed(1) + "%)\n" + (over ? "한도 초과: " + (cur - lim).toLocaleString() + "건" : "잔여: " + (lim - cur).toLocaleString() + "건") + "\n※ 평일 20시~오전 7시, 토요일 18시 이후, 공휴일 비대면진료는 산정 제외 (의료법 제34조의3①, 시행규칙 제31조의7)";
    }
    a.addEventListener("input", run);
    b.addEventListener("input", run);
    if (cp) cp.addEventListener("click", function () { if (proBlock()) return; if (last) copyText(last, cp); });
    run();
  }

  /* ============================================================
     ②-B. 의료광고 금지표현 자동 스캐너
     ============================================================ */
  var AD_RULES = [
    { re: /완치\s*율|완치\s*보장|완치/g, label: "완치·완치율", rep: "삭제 또는 '○○ 질환을 진료합니다'로 사실만" },
    { re: /부작용\s*(이\s*)?없|무통|통증\s*없|재발\s*없/g, label: "부작용·통증 없음", rep: "삭제 (효과 보장 표현)" },
    { re: /효과\s*보장|치료\s*효과|100\s*%\s*보장|보장(합니다|됩니다|드립니다)/g, label: "효과 보장", rep: "'제도 요건에 맞춘 비대면진료 준비를 돕습니다'로 대체" },
    { re: /1\s*위|최고|최상|유일|최강|넘버\s*원|넘버\s*1|No\.?\s*1/gi, label: "1위·최고·유일", rep: "'○○년 개원 · △△ 전문의 진료' (확인 가능한 사실)" },
    { re: /최고급|프리미엄|명품|최첨단/g, label: "과장 표현", rep: "구체적인 사실(장비명·자격·연혁)로 대체" },
    { re: /후기|경험담|치료\s*후기|리뷰|전후\s*사진|비포\s*애프터/g, label: "환자 후기·경험담·전후 사진", rep: "삭제 (치료경험담 금지)" },
    { re: /\d+\s*명\s*완치|완치\s*사례/g, label: "완치 사례", rep: "삭제" },
    { re: /다른\s*(병원|의원)보다|타\s*(병원|의원)\s*대비|비교\s*(우위|최고)/g, label: "비교·비방", rep: "삭제" },
    { re: /AI\s*(가|로|는|를)?\s*(진단|처방)|인공지능\s*(이\s*)?(진단|처방)/g, label: "AI 진단·처방", rep: "'진단·처방은 의사가 합니다'로 대체" },
    { re: /(정부|보건복지부|국가)\s*(인증|보증|지정)/g, label: "인증 표방", rep: "실제 인증 명칭·번호만 표기" },
    { re: /비대면[^.]{0,12}환자\s*(가|수)?\s*(늘|증가)|환자\s*증가|매출\s*증가/g, label: "환자·매출 증가 보장", rep: "삭제 (효과 보장 금지)" },
    { re: /특효|신의\s*손|기적/g, label: "특효·기적", rep: "삭제" }
  ];
  var AD_SAMPLE = "비대면진료로 3일 만에 완치! 부작용 없는 최고의 치료, 환자 후기 1위! 다른 병원보다 낫습니다. AI가 진단합니다. 정부 인증 보장!";
  function initScanner() {
    var ta = $("#adText"), out = $("#adOut"), btn = $("#adScan"), smp = $("#adSample"), clr = $("#adClear");
    if (!ta || !out) return;
    function scan() {
      var text = ta.value || "";
      if (!text.trim()) { out.innerHTML = '<p class="mini-note" style="margin-top:10px">점검할 문구를 입력한 뒤 [금지 표현 자동 점검]을 누르세요.</p>'; return; }
      var hits = [], seen = {};
      AD_RULES.forEach(function (r) {
        var m; r.re.lastIndex = 0;
        while ((m = r.re.exec(text)) !== null) {
          var k = r.label + "|" + m[0];
          if (!seen[k]) { seen[k] = 1; hits.push({ label: r.label, word: m[0], rep: r.rep }); }
          if (m.index === r.re.lastIndex) r.re.lastIndex++;
        }
      });
      if (!hits.length) {
        out.innerHTML = '<div class="scan-ok">금지 표현 0건 — 발견된 금지 표현이 없습니다. 사실 정보 중심인지, 사전심의 대상 여부를 확인했는지 한 번 더 점검하세요.</div>';
        return;
      }
      var html = '<div class="scan-hit"><b>금지·주의 표현 ' + hits.length + '건 발견</b> — 아래 대체 표현으로 바꿔 주세요.<ul style="margin:6px 0 0;padding-left:18px">';
      hits.forEach(function (h) {
        html += "<li><b>“" + esc(h.word) + "”</b> (" + esc(h.label) + ") → <span class=\"rep\">" + esc(h.rep) + "</span></li>";
      });
      html += "</ul></div>";
      out.innerHTML = html;
    }
    btn.addEventListener("click", function () { if (proBlock()) return; scan(); });
    smp.addEventListener("click", function () { if (proBlock()) return; ta.value = AD_SAMPLE; scan(); });
    clr.addEventListener("click", function () { if (proBlock()) return; ta.value = ""; out.innerHTML = ""; });
    ta.addEventListener("input", function () { if (proLocked()) return; if (ta.value.trim().length >= 4) scan(); });
  }

  /* ============================================================
     ③ 원클릭 문서·페이지 자동 생성팩
     ============================================================ */
  function qrDataUrl(text) {
    try {
      if (typeof qrcode !== "function") return "";
      var q = qrcode(0, "M");
      q.addData(text); q.make();
      return q.createDataURL(6, 2);
    } catch (e) { return ""; }
  }

  function pageHtml(c) {
    var e = esc;
    return "<!doctype html>\n<html lang=\"ko\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n" +
      "<title>" + e(c.name) + " 비대면진료 안내·예약</title>\n" +
      "<meta name=\"description\" content=\"" + e(c.name) + " 비대면진료 안내 — 재진·초진 기준, 이용 방법, 요금·본인부담 안내. 진단·처방은 의사가 합니다.\">\n" +
      "<style>\n:root{--navy:#0B2447;--teal:#0E9F8E;--bg:#F4F7FB;--ink:#0F1D30;--muted:#566579;--line:#DFE7F0}\n" +
      "*{box-sizing:border-box}body{margin:0;font-family:'Pretendard',-apple-system,'Malgun Gothic',sans-serif;background:var(--bg);color:var(--ink);line-height:1.65;word-break:keep-all}\n" +
      ".wrap{max-width:860px;margin:0 auto;padding:0 18px}\nheader{background:var(--navy);color:#fff;padding:28px 0}\nheader h1{margin:0 0 4px;font-size:24px;letter-spacing:-.02em}\nheader p{margin:0;color:#BFD2E8;font-size:14px}\n" +
      "main{padding:22px 0 40px}\n.card{background:#fff;border:1px solid var(--line);border-radius:16px;padding:18px 18px 14px;margin-bottom:14px}\n.card h2{margin:0 0 8px;font-size:18px;color:var(--navy)}\n.card ul{margin:0;padding-left:18px}.card li{margin-bottom:4px}\n" +
      ".steps{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}\n.steps div{background:#F1F6FC;border-radius:12px;padding:10px;font-size:13px;font-weight:700}\n.btn{display:block;text-align:center;background:var(--teal);color:#fff;font-weight:800;text-decoration:none;border-radius:12px;padding:14px;margin-top:8px}\n" +
      "footer{font-size:12px;color:var(--muted);padding:16px 0 30px}\n@media(max-width:640px){.steps{grid-template-columns:1fr 1fr}}\n</style>\n</head>\n<body>\n" +
      "<header><div class=\"wrap\"><h1>" + e(c.name) + "</h1><p>" + e(c.dept) + " · 비대면진료 안내</p></div></header>\n<main class=\"wrap\">\n" +
      "<section class=\"card\"><h2>비대면진료 이용 대상</h2><ul>" +
      "<li><b>재진</b> — 최근 6개월 이내 같은 증상으로 " + e(c.name) + "에서 대면진료를 받은 환자 (지역·처방일수 제한 없음)</li>" +
      "<li><b>초진</b> — 주민등록 주소지(실거주지)와 같은 시·도 거주 환자 (처방 7일 이내 원칙, 연 1회 30일 이내 예외)</li>" +
      "<li>13세 미만 환자, 피부·안·이비인후·외상·정신질환 등은 화상진료로 실시</li></ul></section>\n" +
      "<section class=\"card\"><h2>이용 방법</h2><div class=\"steps\"><div>1. 온라인 예약</div><div>2. 모바일 문진</div><div>3. 본인 확인·동의</div><div>4. 화상진료·처방</div></div>" +
      "<a class=\"btn\" href=\"" + e(c.url) + "\">온라인 예약·문진 시작 →</a></section>\n" +
      "<section class=\"card\"><h2>진료 시간·오시는 길</h2><ul><li>진료시간: " + e(c.hours) + "</li><li>주소: " + e(c.addr) + "</li><li>원내 번호: " + e(c.tel) + "</li></ul></section>\n" +
      "<section class=\"card\"><h2>요금·본인부담</h2><ul><li>같은 의료기관에서 한 달 2회까지 건강보험 적용, 2회 초과 시 전액 본인부담</li><li>외래 본인부담률 30% 기준: 초진 약 6,360원 · 재진 약 4,210원 (계산값)</li><li>비급여 항목은 원내 비급여 안내표를 확인해 주세요.</li></ul></section>\n" +
      "<section class=\"card\"><h2>자주 묻는 질문</h2>" +
      "<p><b>Q. 비대면진료는 누가 받을 수 있나요?</b><br>재진은 최근 6개월 내 같은 증상 대면진료 이력이 있으면 제한 없이, 초진은 같은 시·도 거주 환자만 가능합니다.</p>" +
      "<p><b>Q. 화상진료가 꼭 필요한가요?</b><br>13세 미만 환자와 피부·안·이비인후·외상·정신질환 등은 실시간 화상진료로 실시합니다.</p>" +
      "<p><b>Q. 비용은 얼마인가요?</b><br>같은 의료기관 월 2회까지 건강보험 적용, 초과 시 전액 본인부담입니다.</p></section>\n" +
      "<footer><p>진단·처방은 의사가 합니다. 응급 상황 시 119 또는 응급의료기관을 이용해 주세요.</p>" +
      "<p>이 페이지는 초안 템플릿입니다. 게시 전 의료광고 사전심의 대상 여부를 확인하고 의원 명의로 게시하세요.</p></footer>\n</main>\n</body>\n</html>";
  }

  function formText(c) {
    return "[모바일 문진·설명·동의서] (" + c.name + " · " + c.dept + ")\n\n" +
      "────────────────────────────────\n1. 환자 정보\n" +
      "  · 성명 / 생년월일 / 성별:\n  · 주민등록 주소지 시·도:            (초진 지역 확인)\n  · 실거주지 시·도:\n  · 휴대폰 번호 / 이메일:\n\n" +
      "2. 오늘의 문진 (의사 확인용 · 자동 진단 없음)\n" +
      "  · 진료받으려는 증상 / 발병 시기 / 현재 상태:\n" +
      "  · 최근 6개월 이내 같은 증상으로 " + c.name + "에서 대면진료를 받은 적이 있나요?  □ 예  □ 아니오  □ 모름\n" +
      "  · 복용 중인 약 / 알레르기 / 임신 여부 / 기저질환:\n" +
      "  · 최근 2주 내 다른 의료기관 진료·처방 여부:\n\n" +
      "────────────────────────────────\n3. 비대면진료 설명·동의\n" +
      "  · 비대면진료는 신체 진찰·검사에 한계가 있어, 의료진 판단으로 대면진료로 전환하거나 중단할 수 있습니다.\n" +
      "  · 응급 상황이 의심되면 119 또는 가까운 응급의료기관을 이용합니다.\n" +
      "  · 초진은 같은 시·도 의원만 가능하며 처방은 7일 이내가 원칙입니다(연 1회 30일 이내 예외).\n" +
      "  · 위 내용을 설명받았으며 비대면진료 실시에 동의합니다.  □ 동의  □ 동의 안 함\n" +
      "  · 미성년자·피성년후견인 등: 법정대리인 성명 (          )  동의 □\n" +
      "  · 일시: 20  .  .  .     환자(법정대리인) 서명:\n\n" +
      "────────────────────────────────\n4. 개인정보 수집·이용 동의 (필수)\n" +
      "  · 수집 항목: 성명, 생년월일, 주소(시·도), 휴대폰 번호, 증상·복용약 등 건강정보\n" +
      "  · 이용 목적: 본인 확인, 진료·처방, 진료기록부 작성\n" +
      "  · 보유 기간: 진료기록부 보존 기간 및 개인정보 처리방침에 따름\n" +
      "  □ 개인정보 수집·이용에 동의합니다.   □ 민감정보(건강정보) 처리에 동의합니다.\n\n" +
      "※ 진료·진단·처방은 " + c.name + " 소속 의사가 합니다. 문의: " + c.tel + " (" + c.addr + ")\n" +
      "근거: 의료법 제34조의3③, 시행규칙 제31조의5④⑦";
  }

  function feeText(c) {
    var lines = extraLines(c);
    var extraBlock = lines.length
      ? lines.map(function (l) { return "  - " + l; }).join("\n")
      : "  - (원내 비급여 항목을 입력하면 여기에 자동 반영됩니다)";
    return "[본인부담·비급여 안내표] (" + c.name + " · " + c.hours + ")\n\n" +
      "■ 건강보험 적용\n" +
      "  - 같은 의료기관에서 한 달 2회까지 건강보험이 적용됩니다.\n" +
      "  - 2회를 초과한 비대면진료는 전액 본인부담입니다.\n" +
      "  - 외래 본인부담률 30% 기준: 초진 약 6,360원 · 재진 약 4,210원\n" +
      "    (2027년 환산지수 96.5원 기준 계산값 — 실제 수납액은 가산·원 단위 처리에 따라 달라질 수 있음)\n" +
      "  - 2027년 1월 1일부터 비대면진료 30% 가산은 폐지됩니다. (보도 기준)\n\n" +
      "■ 비급여 항목 (전액 본인부담)\n" + extraBlock + "\n\n" +
      "■ 수납 방법\n  - 카드결제 / 계좌이체 / 모바일 간편결제 (원내 운영 기준)\n\n" +
      "■ 문의\n  - " + c.name + " 원내 번호: " + c.tel + "\n  - 주소: " + c.addr + "\n\n" +
      "※ 진단·처방은 의사가 합니다. 비급여 진료비용 고지: 의료법 제45조";
  }

  function qrNoticeHtml(c) {
    var e = esc;
    var url = c.url || "https://example.com/telemed";
    var qr = qrDataUrl(url);
    var qrBlock = qr ? "<img src=\"" + qr + "\" alt=\"예약·문진 QR\" width=\"190\" height=\"190\">" : "<div class=\"noqr\">QR</div>";
    return "<!doctype html>\n<html lang=\"ko\"><head><meta charset=\"utf-8\"><title>" + e(c.name) + " 비대면진료 안내문 (A4)</title>\n" +
      "<style>\n@page{size:A4;margin:12mm}\n*{box-sizing:border-box}body{margin:0;font-family:'Pretendard','Malgun Gothic',sans-serif;color:#0F1D30;background:#fff;line-height:1.6;word-break:keep-all}\n" +
      ".sheet{width:186mm;min-height:270mm;margin:0 auto;padding:8mm 8mm 6mm;display:flex;flex-direction:column}\n" +
      ".eyebrow{font-size:11px;font-weight:800;color:#0B7F72;letter-spacing:.03em}\nh1{font-size:30px;line-height:1.25;letter-spacing:-.03em;color:#0B2447;margin:6px 0 2px}\n.sub{font-size:13px;color:#566579;margin:0 0 12px}\n" +
      ".top{display:grid;grid-template-columns:1fr 200px;gap:16px;align-items:center;border-bottom:2px solid #0B2447;padding-bottom:12px}\n" +
      ".qrbox{border:1px solid #DFE7F0;border-radius:14px;padding:8px;text-align:center}\n.qrbox img{display:block;width:180px;height:180px;margin:0 auto}\n.qrbox small{display:block;font-size:11px;color:#566579;word-break:break-all}\n" +
      ".noqr{width:180px;height:180px;display:flex;align-items:center;justify-content:center;background:#EEF3F9;font-weight:800;color:#8496AB}\n" +
      "h2{font-size:15px;color:#0B2447;margin:14px 0 4px}\nul{margin:0;padding-left:18px;font-size:13px}\nli{margin-bottom:3px}\n" +
      ".steps{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;font-size:13px;font-weight:700}\n.steps div{background:#F1F6FC;border-radius:10px;padding:8px 10px}\n" +
      ".foot{margin-top:auto;border-top:1px solid #DFE7F0;padding-top:8px;font-size:11px;color:#566579}\n@media screen and (max-width:520px){.sheet{width:100%;min-height:0;padding:14px}.top{grid-template-columns:1fr}.qrbox img{width:150px;height:150px}}\n</style></head>\n<body><div class=\"sheet\">\n" +
      "<div class=\"top\"><div><div class=\"eyebrow\">2026.12.24 시행 개정 의료법 기준</div><h1>" + e(c.name) + "<br>비대면진료 안내</h1><p class=\"sub\">" + e(c.dept) + " · " + e(c.hours) + "</p></div>" +
      "<div class=\"qrbox\">" + qrBlock + "<small>휴대폰 카메라로 QR을 찍으면 예약·문진으로 이동합니다.<br>" + e(url) + "</small></div></div>\n" +
      "<h2>이용 대상</h2><ul><li><b>재진</b> — 최근 6개월 이내 같은 증상으로 " + e(c.name) + "에서 대면진료를 받은 환자 (지역·처방일수 제한 없음)</li>" +
      "<li><b>초진</b> — 주민등록 주소지(실거주지)와 같은 시·도 거주 환자 (처방 7일 이내 원칙, 연 1회 30일 이내 예외)</li>" +
      "<li>13세 미만 환자, 피부·안·이비인후·외상·정신질환 등은 화상진료로 실시</li></ul>\n" +
      "<h2>이용 방법</h2><div class=\"steps\"><div>1. QR로 온라인 예약</div><div>2. 모바일 문진 작성</div><div>3. 본인 확인·설명·동의</div><div>4. 화상진료·전자처방전</div></div>\n" +
      "<h2>요금·수납</h2><ul><li>같은 의료기관에서 한 달 2회까지 건강보험 적용, 2회 초과 시 전액 본인부담</li><li>외래 본인부담률 30% 기준: 초진 약 6,360원 · 재진 약 4,210원 (계산값)</li><li>비급여 항목은 원내 비급여 안내표 확인</li></ul>\n" +
      "<h2>진료 시간·위치</h2><ul><li>" + e(c.hours) + "</li><li>" + e(c.addr) + " · 원내 번호 " + e(c.tel) + "</li></ul>\n" +
      "<div class=\"foot\">진단·처방은 의사가 합니다. 응급 상황 시 119 또는 응급의료기관을 이용해 주세요. · " + e(c.name) + "</div>\n" +
      "</div></body></html>";
  }

  var docState = { title: "", text: "", html: "" };
  function initDocs() {
    var out = $("#docOut"), pre = $("#docPre"), frame = $("#docFrame"), titleEl = $("#docTitle");
    if (!out) return;
    function showDoc(kind) {
      var c = clinicInfo();
      var isHtml = false;
      if (kind === "page") { docState.title = c.name + " 비대면진료 안내·예약 페이지 (HTML)"; docState.html = pageHtml(c); docState.text = docState.html; isHtml = true; }
      else if (kind === "form") { docState.title = "모바일 문진·설명·동의서 (" + c.name + ")"; docState.text = formText(c); docState.html = wrapHtml(docState.title, docState.text); }
      else if (kind === "fee") { docState.title = "본인부담·비급여 안내표 (" + c.name + ")"; docState.text = feeText(c); docState.html = wrapHtml(docState.title, docState.text); }
      else if (kind === "qr") { docState.title = c.name + " 원내 QR 안내문 (A4 인쇄)"; docState.html = qrNoticeHtml(c); docState.text = docState.html; isHtml = true; }
      titleEl.textContent = docState.title;
      out.hidden = false;
      if (isHtml) {
        pre.hidden = true;
        frame.hidden = false;
        frame.srcdoc = docState.html;
      } else {
        frame.hidden = true;
        pre.hidden = false;
        pre.textContent = docState.text;
      }
      out.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    document.addEventListener("click", function (e) {
      var t = e.target;
      var db = t.closest ? t.closest("[data-doc]") : null;
      if (db) { if (proBlock()) return; showDoc(db.getAttribute("data-doc")); return; }
      var cb = t.closest ? t.closest("[data-doc-copy]") : null;
      if (cb) {
        if (proBlock()) return;
        var what = cb.getAttribute("data-doc-copy");
        copyText(what === "html" ? docState.html : docState.text, cb);
        return;
      }
      var pb = t.closest ? t.closest("[data-doc-print]") : null;
      if (pb && docState.html) { if (proBlock()) return; printHtml(docState.html); return; }
    });
  }

  /* ============================================================
     ④ GEO · 다국어 · 숏폼 키트
     ============================================================ */
  function jsonldText(c) {
    var faq = [
      { q: "비대면진료는 누가 받을 수 있나요?", a: "재진은 최근 6개월 이내 같은 증상으로 대면진료를 받은 이력이 있으면 지역·처방일수 제한 없이, 초진은 주민등록 주소지(실거주지)와 같은 시·도 거주 환자만 가능합니다." },
      { q: "비대면진료 비용은 얼마인가요?", a: "같은 의료기관에서 한 달 2회까지 건강보험이 적용되고, 2회를 초과하면 전액 본인부담입니다." },
      { q: "화상진료가 꼭 필요한가요?", a: "13세 미만 환자와 피부·안·이비인후·외상·정신질환 등 시각 정보가 필수인 질환은 실시간 양방향 화상진료로 실시합니다." }
    ];
    var obj = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "MedicalClinic",
          "@id": c.url + "#clinic",
          "name": c.name,
          "medicalSpecialty": c.dept,
          "description": c.name + " 비대면진료 안내 — 재진·초진 기준, 이용 방법, 요금·본인부담. 진단·처방은 의사가 합니다.",
          "url": c.url,
          "telephone": c.tel,
          "address": { "@type": "PostalAddress", "streetAddress": c.addr, "addressCountry": "KR" },
          "openingHoursSpecification": [
            { "@type": "OpeningHoursSpecification", "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], "opens": "09:00", "closes": "18:00" },
            { "@type": "OpeningHoursSpecification", "dayOfWeek": "Saturday", "opens": "09:00", "closes": "13:00" }
          ],
          "availableService": { "@type": "MedicalTherapy", "name": "비대면진료" }
        },
        {
          "@type": "FAQPage",
          "@id": c.url + "#faq",
          "mainEntity": faq.map(function (f) {
            return { "@type": "Question", "name": f.q, "acceptedAnswer": { "@type": "Answer", "text": f.a } };
          })
        }
      ]
    };
    return "<!-- 홈페이지 <head>에 붙여 넣으세요. 진료시간(openingHoursSpecification)은 실제 시간으로 수정하세요. -->\n" +
      "<script type=\"application/ld+json\">\n" + JSON.stringify(obj, null, 2) + "\n<\/script>";
  }

  function llmsText(c) {
    return "# " + c.name + " — 비대면진료 안내\n\n" +
      "> " + c.name + "은 2026년 12월 24일 시행 개정 의료법(제34조의2~9)에 따라 비대면진료를 안내하는 의원입니다. 진단·처방은 의사가 합니다.\n\n" +
      "- 기관명: " + c.name + "\n- 진료과: " + c.dept + "\n- 주소: " + c.addr + "\n- 진료시간: " + c.hours + "\n- 원내 번호: " + c.tel + "\n- 예약·안내 페이지: " + c.url + "\n\n" +
      "## 비대면진료 이용 대상\n" +
      "- 재진: 최근 6개월 이내 같은 증상으로 대면진료를 받은 환자 (지역·처방일수 제한 없음)\n" +
      "- 초진: 주민등록 주소지(실거주지)와 같은 시·도 거주 환자 (처방 7일 이내 원칙, 연 1회 30일 이내 예외)\n" +
      "- 13세 미만 환자, 피부·안·이비인후·외상·정신질환 등은 실시간 화상진료로 실시\n\n" +
      "## 이용 방법\n1. 온라인 예약  2. 모바일 문진  3. 본인 확인·설명·동의  4. 화상진료·전자처방전\n\n" +
      "## 요금·본인부담\n- 같은 의료기관에서 한 달 2회까지 건강보험 적용, 2회 초과 시 전액 본인부담\n- 외래 본인부담률 30% 기준: 초진 약 6,360원 · 재진 약 4,210원 (계산값)\n\n" +
      "## 자주 묻는 질문\n- Q. 비대면진료는 누가 받을 수 있나요? → 재진은 6개월 내 같은 증상 대면 이력, 초진은 같은 시·도 거주 환자\n- Q. 화상진료가 꼭 필요한가요? → 13세 미만, 피부·안·이비인후·외상·정신질환 등\n- Q. 응급 상황이면? → 119 또는 가까운 응급의료기관 이용\n\n" +
      "## 원칙\n- 진단·처방·진료 판단은 의사만 합니다.\n- 의료광고는 의료법 제56조·제57조에 따라 의원 명의와 사전심의 절차를 거칩니다.\n- 이 문서는 초안입니다. 게시 전 사실 확인과 사전심의 대상 여부를 확인하세요.\n";
  }

  function geoText(c) {
    return "[AI 검색(GEO)·지도 노출 기본 세팅 문안] (" + c.name + ")\n\n" +
      "■ 기본 정보 (모든 채널에 동일하게)\n  - 기관명: " + c.name + "  ·  진료과: " + c.dept + "\n  - 주소: " + c.addr + "  ·  진료시간: " + c.hours + "\n  - 원내 번호: " + c.tel + "  ·  예약·안내 페이지: " + c.url + "\n" +
      "  - 비대면진료: 재진(6개월 내 같은 증상 대면 이력) · 초진(같은 시·도, 처방 7일 이내)\n\n" +
      "■ 자주 묻는 질문(FAQ) 3개 — 그대로 게시\n" +
      "  Q1. 비대면진료는 누가 받을 수 있나요?\n      → 재진은 최근 6개월 내 같은 증상 대면진료 이력이 있으면 제한 없이, 초진은 같은 시·도 거주 환자만 가능합니다.\n" +
      "  Q2. 비대면진료 비용은 얼마인가요?\n      → 같은 의료기관에서 월 2회까지 건강보험 적용, 초과 시 전액 본인부담입니다.\n" +
      "  Q3. 화상진료가 꼭 필요한가요?\n      → 13세 미만 환자와 피부·안·이비인후·외상·정신질환 등은 실시간 화상진료로 실시합니다.\n\n" +
      "■ 등록·점검\n  □ 네이버 플레이스·지도·검색의 기관명·주소·진료시간 일치\n  □ 홈페이지에 구조화된 FAQ·진료시간표 게시 (JSON-LD 사용)\n  □ 금지 표현(효과 보장·후기·비교) 없는 사실 문안만 사용\n  □ 의료광고 사전심의 대상 여부 확인 후 의원 명의 게시";
  }

  function multiText(c) {
    return "[다국어 비대면진료 안내문] (" + c.name + ")\n\n" +
      "━━ 한국어 ━━\n" + c.name + " 비대면진료 안내\n· 재진: 최근 6개월 이내 같은 증상으로 대면진료를 받은 환자 (지역·처방일수 제한 없음)\n· 초진: 주민등록 주소지(실거주지)와 같은 시·도 거주 환자 (처방 7일 이내 원칙, 연 1회 30일 이내 예외)\n· 13세 미만 환자, 피부·안·이비인후·외상·정신질환 등은 화상진료로 실시\n· 같은 의료기관에서 한 달 2회까지 건강보험 적용, 초과 시 전액 본인부담\n· 진단·처방은 의사가 합니다.\n\n" +
      "━━ English ━━\n" + c.name + " — Telemedicine (non-face-to-face care) notice\n· Follow-up: patients with an in-person visit for the same symptom within the last 6 months (no regional or prescription-length limit)\n· First visit: patients living in the same si/do (province or city) as the clinic; prescription up to 7 days (exception: up to 30 days once a year)\n· Video visit is required for children under 13 and for skin, eye, ENT, trauma and mental health conditions\n· National health insurance applies up to twice a month at the same clinic; beyond that, full out-of-pocket\n· Diagnosis and prescriptions are made by the physician only.\n\n" +
      "━━ 日本語 ━━\n" + c.name + " — 非対面診療のご案内\n· 再診：過去6か月以内に同じ症状で対面診療を受けた患者（地域・処方日数の制限なし）\n· 初診：住民登録住所と同じ市・道の医療機関のみ／処方は7日以内が原則（年1回・30日以内の例外あり）\n· 13歳未満および皮膚・眼科・耳鼻咽喉・外傷・精神疾患などはビデオ診療が必須\n· 同一医療機関で月2回まで健康保険適用、超過分は全額自己負担\n· 診断・処方は医師が行います。\n\n" +
      "━━ 中文 ━━\n" + c.name + " — 远程诊疗（非面对面诊疗）须知\n· 复诊：最近6个月内因相同症状接受过面对面诊疗的患者（无地区、处方天数限制）\n· 初诊：仅限居住在同一市·道的患者／处方原则为7天以内（每年1次、30天以内的例外）\n· 未满13岁及皮肤、眼科、耳鼻喉、外伤、精神疾病等必须进行视频诊疗\n· 同一医疗机构每月最多2次医保适用，超出部分全额自付\n· 诊断与处方仅由医生进行。\n\n" +
      "※ 번역 문안은 참고용입니다. 게시 전 의료광고 사전심의 대상 여부를 확인하세요.";
  }

  function shortsText(c) {
    return "[30초 숏폼 대본] (" + c.name + " · 의료광고 심의 전 문안 기준)\n\n" +
      "0~3초 (훅)   │ \"12월 24일부터 비대면진료, 이렇게 달라졌습니다.\"\n" +
      "3~10초       │ \"재진은 최근 6개월 안에 같은 증상으로 대면진료를 받은 분이면 지역 제한 없이 가능합니다.\"\n" +
      "10~18초      │ \"초진은 주소지와 같은 시·도 의원에서, 처방은 7일 이내가 원칙입니다.\"\n" +
      "18~25초      │ \"" + c.name + "은 예약·문진·동의·화상 안내를 홈페이지에서 한 번에 할 수 있습니다.\"\n" +
      "25~30초      │ \"자세한 내용은 " + c.name + " 홈페이지에서 확인하세요. 진단·처방은 의사가 합니다.\"\n\n" +
      "※ 넣지 말 것: 치료 효과 보장, 완치, 1위·최고, 환자 후기, 전후 사진, 비교·비방\n※ 게시 전 의료광고 사전심의 대상 여부 확인 · 의원 명의로 게시";
  }

  var geoState = { title: "", text: "" };
  function initGeo() {
    var out = $("#geoOut"), pre = $("#geoPre"), titleEl = $("#geoTitle");
    if (!out) return;
    document.addEventListener("click", function (e) {
      var t = e.target;
      var gb = t.closest ? t.closest("[data-geo]") : null;
      if (gb) {
        if (proBlock()) return;
        var c = clinicInfo(), k = gb.getAttribute("data-geo");
        if (k === "jsonld") { geoState.title = "JSON-LD (MedicalClinic + FAQPage)"; geoState.text = jsonldText(c); }
        else if (k === "llms") { geoState.title = "llms.txt 초안"; geoState.text = llmsText(c); }
        else if (k === "geo") { geoState.title = "GEO 세팅 문안"; geoState.text = geoText(c); }
        else if (k === "multi") { geoState.title = "다국어 안내문 (한·EN·日·中)"; geoState.text = multiText(c); }
        else if (k === "shorts") { geoState.title = "숏폼 대본 30초"; geoState.text = shortsText(c); }
        titleEl.textContent = geoState.title;
        pre.textContent = geoState.text;
        out.hidden = false;
        out.scrollIntoView({ behavior: "smooth", block: "nearest" });
        return;
      }
      var gc = t.closest ? t.closest("[data-geo-copy]") : null;
      if (gc && geoState.text) { if (proBlock()) return; copyText(geoState.text, gc); }
    });
  }

  /* ============================================================
     ⑤ 운영·리텐션 (체크리스트 · 문자 · 연동 체크표)
     ============================================================ */
  function bindChecklist(cfg) {
    var list = $(cfg.listId), bar = $(cfg.barId), state = $(cfg.stateId), reset = $(cfg.resetId);
    if (!list) return;
    function load() {
      try { var a = JSON.parse(storeGet(cfg.key) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; }
    }
    function render() {
      var st = load();
      list.innerHTML = cfg.items.map(function (t, i) {
        return '<li><label><input type="checkbox" data-k="' + i + '"' + (st[i] ? " checked" : "") + '><span>' + esc(t) + '</span></label></li>';
      }).join("");
      update();
    }
    function update() {
      var boxes = $$("input[type=checkbox]", list);
      var n = boxes.filter(function (b) { return b.checked; }).length;
      if (bar) bar.style.width = (boxes.length ? n / boxes.length * 100 : 0) + "%";
      if (state) state.textContent = n + " / " + boxes.length + " 완료" + (boxes.length && n === boxes.length ? " · 완료 🎉" : "");
      storeSet(cfg.key, JSON.stringify(boxes.map(function (b) { return !!b.checked; })));
    }
    list.addEventListener("change", function (e) {
      if (e.target && e.target.matches && e.target.matches("input[type=checkbox]")) update();
    });
    if (reset) reset.addEventListener("click", function () { if (proBlock()) return; storeSet(cfg.key, "[]"); render(); });
    render();
    return update;
  }

  var OP_STEPS = [
    "① 앱 설치 & 3분 자동 진단 완료 (점수·부족 항목 확인)",
    "② 자동 해결 도우미로 질문·문안 생성 완료 (동의서·요금표·체크리스트)",
    "③ 자동 점검·운영 세팅 완료 (월간 체크리스트·리마인드 문자)"
  ];
  var MONTHLY = [
    "반기 비대면 비율 30% 이내인지 확인 (야간·휴일 제외 기준)",
    "동의서·진료기록 누락 항목 점검",
    "법령·고시 개정 사항 확인 (의료법 제34조의2~9, 시행규칙)",
    "홈페이지·예약 링크 정상 작동 확인",
    "요금·비급여 안내표 최신 금액 반영",
    "의료광고 게시 문안 금지 표현 점검 (준법 방어 엔진 스캐너)",
    "EMR 기능 반영·전자처방전 전송 정상 여부 확인",
    "개인정보 접속기록·권한 점검"
  ];
  var INTEG = [
    "요구 기능 확인 (전자처방전·화상·본인확인·기록 저장·건수 집계)",
    "의원 명의 계정 개설 (사업자등록번호·요양기관번호)",
    "진료과·진료시간·비대면 가능 시간·화상 링크 설정",
    "요금·본인부담 안내 문구 등록 (월 2회 급여 기준)",
    "EMR 연동 여부 확인 — 지원 범위·전자처방전 전송 방식",
    "EMR 처방 제한 차단·처방일수 경고 기능 확인",
    "EMR 건수·비율 집계 기능 확인 (반기 30% 한도)",
    "동의서·문진 양식 등록 (자동 생성 문안 사용)",
    "시운전 — 예약→문진→본인확인→화상→처방 흐름",
    "홈페이지·안내 문자·숏폼 템플릿 링크 연결"
  ];

  function initOps() {
    bindChecklist({ key: "telemed-setup-v3-op", listId: "#opSteps", barId: "#opBar", stateId: "#opState", resetId: "#opReset", items: OP_STEPS });
    bindChecklist({ key: "telemed-setup-v3-mon", listId: "#monList", barId: "#monBar", stateId: "#monState", resetId: "#monReset", items: MONTHLY });
    bindChecklist({ key: "telemed-setup-v3-int", listId: "#intList", barId: "#intBar", stateId: "#intState", resetId: "#intReset", items: INTEG });

    var monCopy = $("#monCopy");
    if (monCopy) monCopy.addEventListener("click", function () {
      if (proBlock()) return;
      var txt = "[월간 법령·링크 자가점검 체크리스트]\n" + MONTHLY.map(function (t) { return "□ " + t; }).join("\n") + "\n※ 매월 1회 점검 · 의료법 제34조의2~9, 시행규칙 제31조의2~22 기준";
      copyText(txt, monCopy);
    });

    var gen = $("#smsGen"), smsOut = $("#smsOut"), smsPre = $("#smsPre"), smsCopy = $("#smsCopy");
    if (gen) gen.addEventListener("click", function () {
      if (proBlock()) return;
      var name = fv("#smsName", "홍○○");
      var when = fv("#smsWhen", "○월 ○일 ○○:○○");
      var url = fv("#smsUrl", "https://example.com/telemed");
      var c = clinicInfo();
      var txt =
        "① 예약 확정 안내\n[" + c.name + "] " + name + "님, 비대면(화상)진료 예약이 확정되었습니다.\n· 일시: " + when + "\n· 입장 링크: " + url + "\n· 준비물: 신분증명서(건강보험증 등), 복용 중인 약 목록\n\n" +
        "② 전날 리마인드 (D-1)\n[" + c.name + "] " + name + "님, 내일 " + when + " 비대면진료 예약이 있습니다.\n· 진료 5분 전부터 링크로 입장해 주세요.\n· 조용하고 밝은 곳에서 카메라·마이크를 확인해 주세요.\n· 입장 링크: " + url + "\n\n" +
        "③ 노쇼 방지 (당일 1시간 전)\n[" + c.name + "] " + name + "님, " + when + " 비대면진료 예약까지 1시간 남았습니다.\n· 시간 변경이 필요하면 원내 번호(" + c.tel + ")로 알려 주세요.\n· 예약 시간에 입장이 어려우면 다른 시간으로 다시 잡아 드립니다.\n· 입장 링크: " + url + "\n\n" +
        "④ 재진 리콜 (6개월 내 같은 증상 재진)\n[" + c.name + "] " + name + "님, 최근 6개월 안에 같은 증상으로 " + c.name + "에서 대면진료를 받으신 분은 지역 제한 없이 비대면진료를 받으실 수 있습니다.\n· 진료 예약: " + url + "\n· 진단·처방은 의사가 합니다.";
      smsPre.textContent = txt;
      smsOut.hidden = false;
      smsOut.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
    if (smsCopy) smsCopy.addEventListener("click", function () { if (proBlock()) return; if (smsPre) copyText(smsPre.textContent, smsCopy); });
  }

  function init() {
    if (!$("#view-guide")) return;
    initGauge();
    initScanner();
    initDocs();
    initGeo();
    initOps();
    /* 코드 해제(로그아웃) 시 생성 결과·계산 결과 숨김 */
    document.addEventListener("telemedpro:change", function () {
      if (!proLocked()) return;
      ["#docOut", "#geoOut", "#smsOut"].forEach(function (s) { var el = $(s); if (el) el.hidden = true; });
      var lo = $("#lgOut"); if (lo) lo.textContent = "전체 진료 건수를 입력하면 한도가 바로 계산됩니다.";
      var lg = $("#lgGauge"); if (lg) lg.style.width = "0%";
      var gw = $("#lgGaugeWrap"); if (gw) gw.classList.remove("over");
      var ao = $("#adOut"); if (ao) ao.innerHTML = "";
      var ad = $("#adText"); if (ad) ad.value = "";
      var la = $("#lgAll"); if (la) la.value = "";
      var ln = $("#lgNon"); if (ln) ln.value = "";
      var sp = $("#smsPre"); if (sp) sp.textContent = "";
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.TelemedStudio = { clinicInfo: clinicInfo, pageHtml: pageHtml, jsonldText: jsonldText, llmsText: llmsText };
})();
