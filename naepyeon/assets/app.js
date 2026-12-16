/* ==========================================================================
   내편중개 (BuySide Korea) — 화면 동작
   1) 수수료·법정 상한 계산기   2) 12단계 거래 트래커 데모   3) 상담 신청(Google Forms)
   ========================================================================== */
(function () {
  "use strict";

  /* ─────────────────────────────────────────────────────────
     0. 공통 유틸
     ───────────────────────────────────────────────────────── */
  var MAN = 10000;
  var EOK = 100000000;

  function won(n) { return Math.round(n); }

  /* 금액을 "3억 2,500만" 형태로 */
  function korMoney(v) {
    v = Math.max(0, Math.round(v));
    var eok = Math.floor(v / EOK);
    var man = Math.round((v % EOK) / MAN);
    if (man === 10000) { eok += 1; man = 0; }
    if (eok > 0 && man > 0) return eok.toLocaleString("ko-KR") + "억 " + man.toLocaleString("ko-KR") + "만";
    if (eok > 0) return eok.toLocaleString("ko-KR") + "억";
    return man.toLocaleString("ko-KR") + "만";
  }
  function comma(n) { return Math.round(n).toLocaleString("ko-KR"); }

  /* 공인중개사법 시행규칙 별표 1 — 주택 매매·교환, 중개의뢰인 일방 기준 */
  var SALE_BRACKETS = [
    { upTo: 50000000,   rate: 0.006, capAmount: 250000,    label: "5천만 원 미만" },
    { upTo: 200000000,  rate: 0.005, capAmount: 800000,    label: "5천만~2억 원 미만" },
    { upTo: 900000000,  rate: 0.004, capAmount: Infinity,  label: "2억~9억 원 미만" },
    { upTo: 1200000000, rate: 0.005, capAmount: Infinity,  label: "9억~12억 원 미만" },
    { upTo: 1500000000, rate: 0.006, capAmount: Infinity,  label: "12억~15억 원 미만" },
    { upTo: Infinity,   rate: 0.007, capAmount: Infinity,  label: "15억 원 이상" }
  ];

  function bracketFor(price) {
    for (var i = 0; i < SALE_BRACKETS.length; i++) {
      if (price < SALE_BRACKETS[i].upTo) return SALE_BRACKETS[i];
    }
    return SALE_BRACKETS[SALE_BRACKETS.length - 1];
  }
  /* 법정 상한(한쪽 기준) = 거래가액 × 상한요율, 단 한도액 초과 불가 */
  function ceilingFor(price) {
    var b = bracketFor(price);
    return { amount: won(Math.min(price * b.rate, b.capAmount)), bracket: b, capped: price * b.rate > b.capAmount };
  }

  var PRICE_A = 490000;    /* ① 권리·계약 안전패스 */
  var PRICE_B = 1490000;   /* ② 전속 매수 대리 */

  /* ─────────────────────────────────────────────────────────
     1. 수수료 계산기
     ───────────────────────────────────────────────────────── */
  var calc = document.getElementById("calc");
  if (calc) {
    var slider = document.getElementById("priceRange");
    var input  = document.getElementById("priceInput");
    var out = {
      big: document.getElementById("bigValue"),
      ceiling: document.getElementById("ceilingValue"),
      chip: document.getElementById("rateChip"),
      aAmt: document.getElementById("aAmt"),
      aNote: document.getElementById("aNote"),
      bAmt: document.getElementById("bAmt"),
      bNote: document.getElementById("bNote"),
      cAmt: document.getElementById("cAmt"),
      savingBox: document.getElementById("savingBox"),
      savingVal: document.getElementById("savingVal"),
      savingPct: document.getElementById("savingPct"),
      savingDesc: document.getElementById("savingDesc"),
      msgSmall: document.getElementById("msgSmall"),
      msgSame: document.getElementById("msgSame"),
      msgSave: document.getElementById("msgSave"),
      msgSaveTitle: document.getElementById("msgSaveTitle"),
      msgSaveDesc: document.getElementById("msgSaveDesc"),
      table: document.getElementById("compareTable")
    };
    var MIN_PRICE = 5000 * MAN;      /* 5,000만 원 */
    var MAX_PRICE = 300000 * MAN;    /* 30억 원 */
    var currentPrice = 32000 * MAN;  /* 기본 3억 2,000만 원 */

    function paintSlider() {
      var pct = ((currentPrice - MIN_PRICE) / (MAX_PRICE - MIN_PRICE)) * 100;
      slider.style.setProperty("--fill", pct.toFixed(2) + "%");
      slider.value = String(currentPrice);
    }

    function renderTable(price) {
      if (!out.table) return;
      var rows = [10000, 20000, 30000, 37250, 50000, 70000, 90000, 150000]; /* 만원 단위 */
      var html = "";
      var nearest = 0, best = Infinity;
      rows.forEach(function (m, i) {
        var p = m * MAN;
        var c = ceilingFor(p).amount;
        var a = Math.min(PRICE_A, c);
        var b = Math.min(PRICE_B, c);
        var save = c - b;
        var pct = c > 0 ? (save / c) * 100 : 0;
        var d = Math.abs(p - price);
        if (d < best) { best = d; nearest = i; }
        html += "<tr><td>" + korMoney(p) + " 원</td><td>" + comma(c) + " 원</td>" +
                "<td>" + comma(a) + " 원</td><td>" + comma(b) + " 원</td>" +
                "<td>" + (save > 0 ? comma(save) + " 원 (" + pct.toFixed(1) + "%)" : "—") + "</td></tr>";
      });
      var tmp = document.createElement("tbody");
      tmp.innerHTML = html;
      var trs = tmp.querySelectorAll("tr");
      if (trs[nearest]) trs[nearest].className = "mark";
      out.table.innerHTML = "";
      out.table.appendChild(tmp);
    }

    function update(price, syncInput) {
      price = Math.max(MIN_PRICE, Math.min(MAX_PRICE, Math.round(price)));
      currentPrice = price;
      paintSlider();
      if (syncInput !== false) input.value = (price / EOK).toFixed(2).replace(/0$/, "").replace(/\.$/, "");

      var c = ceilingFor(price);
      var a = Math.min(PRICE_A, c.amount);
      var b = Math.min(PRICE_B, c.amount);

      out.big.innerHTML = korMoney(price) + "<span>원</span>";
      out.ceiling.innerHTML = korMoney(c.amount) + "<span>원</span>";
      out.chip.innerHTML = "상한요율 " + (c.bracket.rate * 100).toFixed(1) + "%" +
        "<small>" + (c.capped ? "한도액 " + korMoney(c.bracket.capAmount) + " 원 적용" : c.bracket.label) + "</small>";

      /* ① 안전패스 */
      out.aAmt.textContent = korMoney(a) + " 원";
      out.aAmt.classList.toggle("capped", a < PRICE_A);
      out.aNote.textContent = a < PRICE_A
        ? "정액 49만 원 → 법정 상한 " + korMoney(a) + " 원 적용"
        : "정액 49만 원 (상한 이내)";

      /* ② 전속 매수 대리 */
      out.bAmt.textContent = korMoney(b) + " 원";
      out.bAmt.classList.toggle("capped", b < PRICE_B);
      out.bNote.textContent = b < PRICE_B
        ? "정액 149만 원 → 법정 상한 " + korMoney(b) + " 원 적용"
        : "정액 149만 원 (상한 이내)";

      /* ③ 경매·밸류업 풀케어 — 별도 약정(법원 예규) */
      out.cAmt.textContent = "별도 약정";

      /* 절감 */
      var save = c.amount - b;
      var pct = c.amount > 0 ? (save / c.amount) * 100 : 0;
      out.savingBox.style.display = save > 0 ? "" : "none";
      if (save > 0) {
        out.savingVal.textContent = korMoney(save) + " 원";
        out.savingPct.textContent = pct.toFixed(1) + "% 절감";
        out.savingDesc.textContent = "같은 거래를 법정 상한 그대로 진행할 때보다 ② 전속 매수 대리 기준 " +
          comma(save) + "원 적습니다.";
      }

      /* 메시지 — 3억 이하 / 3~5억 / 5억 이상 */
      out.msgSmall.classList.remove("show");
      out.msgSame.classList.remove("show");
      out.msgSave.classList.remove("show");

      if (price < 10000 * MAN) {
        out.msgSmall.classList.add("show");
        out.msgSmall.innerHTML = "<b>1억 원 미만 거래는 ①·② 정액 상품을 판매하지 않습니다.</b><br>" +
          "이 구간에서는 법정 상한액(" + korMoney(c.amount) + " 원)만 받습니다. 상한액이 정액보다 낮기 때문입니다.";
      } else if (save === 0) {
        out.msgSame.classList.add("show");
        out.msgSame.innerHTML = "<span class='tagline'>같은 값, 두 배 서비스</span>" +
          "이 금액에서는 법정 상한(" + korMoney(c.amount) + " 원)이 정액보다 낮아, <b>상한액 그대로</b> " +
          "<b>홈 인스펙션 12항목 · 네고 리포트 · 실시간 트래커</b>를 함께 제공합니다. 인스펙션·자문비를 따로 청구하지 않습니다.";
      } else if (price < 50000 * MAN) {
        out.msgSave.classList.add("show");
        out.msgSaveTitle.textContent = "법정 상한 대비 " + korMoney(save) + " 원 절감";
        out.msgSaveDesc.textContent = "거래가액이 올라갈수록 절감 폭이 커집니다. 5억 원 이상에서는 상한 대비 25% 이상, 9억 원에서는 66.9%까지 차이가 납니다.";
      } else {
        out.msgSave.classList.add("show");
        out.msgSaveTitle.textContent = "법정 상한 대비 " + pct.toFixed(1) + "% 절감";
        out.msgSaveDesc.textContent = "5억 원 이상 구간입니다. 최대 66.9% 절감(9억 원 기준) — 거래가액이 높을수록 절감액이 커지고, 정액은 그대로입니다.";
      }

      renderTable(price);
    }

    slider.addEventListener("input", function () { update(Number(slider.value)); });
    input.addEventListener("input", function () {
      var v = parseFloat(input.value.replace(/[^0-9.]/g, ""));
      if (!isFinite(v)) return;
      update(v * EOK, false);
    });
    input.addEventListener("blur", function () {
      input.value = (currentPrice / EOK).toFixed(2).replace(/0$/, "").replace(/\.$/, "");
    });

    document.querySelectorAll("[data-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-preset]").forEach(function (b) { b.classList.remove("on"); });
        btn.classList.add("on");
        update(Number(btn.getAttribute("data-preset")) * EOK);
      });
    });

    update(currentPrice);
  }

  /* ─────────────────────────────────────────────────────────
     2. 상담 신청 — Google Forms 접수
     ───────────────────────────────────────────────────────── */
  var NP_FORM = {
    endpoint: "https://docs.google.com/forms/d/e/1FAIpQLSf9yX3IR5XYXoTNHavz44T7Yq5dNVT8U35IjVQ6JuAJVCp52w/formResponse",
    entry: {
      name: "entry.1850303181",
      phone: "entry.1008589142",
      product: "entry.952789802",
      area: "entry.2111028416",
      price: "entry.1322974784",
      memo: "entry.1445780345",
      agree: "entry.1949768073"
    }
  };

  var form = document.getElementById("applyForm");
  if (form) {
    var fBtn = form.querySelector('button[type="submit"]');
    var receipt = document.getElementById("receipt");
    var sending = false;

    var sink = document.getElementById("npSink");
    if (!sink) {
      sink = document.createElement("iframe");
      sink.id = "npSink";
      sink.name = "npSink";
      sink.title = "신청 전송";
      sink.style.display = "none";
      document.body.appendChild(sink);
    }

    function showReceipt(kind, html) {
      if (!receipt) return;
      receipt.className = "receipt show " + kind;
      receipt.innerHTML = html;
      receipt.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    function setSending(on) {
      sending = on;
      if (fBtn) { fBtn.disabled = on; fBtn.textContent = on ? "보내는 중…" : "무료 권리점검 신청하기"; }
    }
    function makeRef() {
      var d = new Date();
      var ymd = String(d.getFullYear()).slice(2) + ("0" + (d.getMonth() + 1)).slice(-2) + ("0" + d.getDate()).slice(-2);
      return "NP-" + ymd + "-" + String(Math.floor(1000 + Math.random() * 9000));
    }
    function priceBand(p) {
      if (p < 10000) return "1억 원 미만";
      if (p < 20000) return "1억~2억 원";
      if (p < 30000) return "2억~3억 원";
      if (p < 50000) return "3억~5억 원";
      if (p < 90000) return "5억~9억 원";
      return "9억 원 이상";
    }
    window.npPriceBand = priceBand;

    function finishOk(payload) {
      setSending(false);
      showReceipt("ok", "<b>신청이 접수되었습니다.</b><br>접수코드 <b>" + payload.ref + "</b> · 담당 대표가 <b>3분 안에</b>(업무시간 기준) 연락드립니다.<br>" +
        "1시간 무료 권리점검 결과는 접수 후 <b>48시간 안에</b> 문서로 보내 드립니다.");
      form.reset();
    }
    function finishSoft(payload) {
      setSending(false);
      showReceipt("pending", "<b>전송은 보냈지만 접수 확인이 지연되고 있습니다.</b><br>" +
        "접수코드 <b>" + payload.ref + "</b>. 잠시 후 다시 한 번 눌러 주시거나, " +
        "<b>010-3203-1347</b>·카카오톡 오픈채팅으로 이름과 연락처만 보내 주시면 직접 접수해 드립니다.");
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (sending) return;

      var name = form.querySelector("#fname").value.trim();
      var phone = form.querySelector("#fphone").value.trim();
      var agree = form.querySelector("#fagree").checked;
      var hp = form.querySelector('input[name="website"]');
      if (hp && hp.value) return; /* 봇 */

      if (!name || !phone) { showReceipt("err", "이름과 연락처를 확인해 주세요."); return; }
      if (!/^[0-9+\-\s()]{8,20}$/.test(phone)) { showReceipt("err", "연락처를 숫자와 - 로 정확히 적어 주세요. (예: 010-1234-5678)"); return; }
      if (!agree) { showReceipt("err", "개인정보 수집·이용 동의에 체크해 주세요."); return; }

      var product = form.querySelector("#fproduct").value;
      var area = form.querySelector("#farea").value.trim() || "미기재";
      var price = form.querySelector("#fprice").value;
      var memo = form.querySelector("#fmemo").value.trim();
      var ref = makeRef();

      var body = new URLSearchParams();
      body.set(NP_FORM.entry.name, name);
      body.set(NP_FORM.entry.phone, phone);
      body.set(NP_FORM.entry.product, product);
      body.set(NP_FORM.entry.area, area);
      body.set(NP_FORM.entry.price, price);
      body.set(NP_FORM.entry.memo, (memo ? memo + "\n\n" : "") + "접수코드 " + ref + " · 유입 " + location.pathname);
      body.set(NP_FORM.entry.agree, "동의합니다");
      body.set("fvv", "1");
      body.set("pageHistory", "0");

      setSending(true);
      showReceipt("pending", "<b>보내는 중입니다…</b>");

      var settled = false;
      function ok() { if (settled) return; settled = true; finishOk({ ref: ref }); }
      function soft() { if (settled) return; settled = true; finishSoft({ ref: ref }); }

      var timer = setTimeout(soft, 14000);

      function iframeFallback() {
        var f = document.createElement("form");
        f.method = "POST"; f.action = NP_FORM.endpoint; f.target = "npSink"; f.style.display = "none";
        body.forEach(function (v, k) {
          var i = document.createElement("input");
          i.type = "hidden"; i.name = k; i.value = v;
          f.appendChild(i);
        });
        document.body.appendChild(f);
        var done = false;
        sink.addEventListener("load", function () { if (done) return; done = true; clearTimeout(timer); ok(); });
        HTMLFormElement.prototype.submit.call(f);
        setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, 0);
      }

      try {
        fetch(NP_FORM.endpoint, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
          body: body.toString(),
          keepalive: true
        }).then(function () { clearTimeout(timer); ok(); })
          .catch(function () { iframeFallback(); });
      } catch (err) {
        iframeFallback();
      }
    });

    /* 계산기·상품 카드에서 "이 상품으로 신청" → 폼 상품 자동 선택 */
    document.querySelectorAll("[data-apply-product]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var v = btn.getAttribute("data-apply-product");
        var sel = form.querySelector("#fproduct");
        if (sel) {
          Array.prototype.forEach.call(sel.options, function (o) {
            if (o.value.indexOf(v) === 0) sel.value = o.value;
          });
        }
        var priceSel = form.querySelector("#fprice");
        if (priceSel && priceSel.value === "아직 미정" && typeof window.npCurrentPrice !== "undefined") {
          priceSel.value = priceBand(window.npCurrentPrice / MAN);
        }
        var el = document.getElementById("apply");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        setTimeout(function () { var n = form.querySelector("#fname"); if (n) n.focus({ preventScroll: true }); }, 500);
      });
    });
  }

  /* 계산기의 현재 금액을 전역에 노출 (폼 매매가대 자동 선택용) */
  (function () {
    var slider = document.getElementById("priceRange");
    if (!slider) return;
    function sync() { window.npCurrentPrice = Number(slider.value); }
    slider.addEventListener("input", sync);
    sync();
  })();

  /* ─────────────────────────────────────────────────────────
     3. 12단계 거래 트래커 데모
     ───────────────────────────────────────────────────────── */
  var STEPS = [
    { n: 1, phase: "준비", title: "매수 조건 확정", unlock: "전속중개계약 체결", alert: "즉시", owner: "대표 공인중개사", out: "매수 설계서 1장 · 권리분석 8종 리포트",
      desc: "예산·대출한도·생활권부터 정리하고, 계약 전에 확인해야 하는 권리 8종을 문서로 먼저 받습니다.",
      items: ["예산·대출한도·생활권 워크시트 작성", "필수조건 / 포기조건 구분", "권리분석 8종 — 등기·건축물대장·체납·선순위 임차인 확인", "전속중개계약 체결 (법 제23조 · 90일, 1회 연장)"] },
    { n: 2, phase: "탐색", title: "후보 압축", unlock: "1단계 완료", alert: "1일 전", owner: "코디네이터", out: "후보 비교표 (20건 → 5건)",
      desc: "후보 20건을 모아 실거래·호가·급매·경매 낙찰가를 나란히 놓고 5건으로 좁힙니다.",
      items: ["후보 20건 큐레이션", "동일 단지 실거래 · 현재 호가 · 급매 이력 대조", "인근 경매 낙찰가 대조", "정밀 검토 5건 선정 및 비교표 전달"] },
    { n: 3, phase: "확인", title: "임장·홈 인스펙션", unlock: "2단계 완료", alert: "당일", owner: "대표 + 코디네이터", out: "임장 리포트 (사진 20장 이상)",
      desc: "현장 동행 5회. 12개 영역을 A/B/C로 판정하고, 보수 예상비용까지 숫자로 적습니다.",
      items: ["현장 동행 임장 5회", "홈 인스펙션 12개 영역 체크", "A(문제 없음) / B(보수 후 사용) / C(협상 카드) 판정", "사진 20장 이상 리포트 — 당일 또는 익일 전달"] },
    { n: 4, phase: "확인", title: "네고 리포트", unlock: "3단계 완료", alert: "즉시", owner: "대표 공인중개사", out: "매수인 전속 네고 리포트 8블록",
      desc: "시세 3중 비교와 인스펙션 결과를 합쳐 '이 가격을 제시하라'는 근거 문서를 만듭니다.",
      items: ["시세 3중 비교 (동일 단지 · 인근 단지 · 현재 호가)", "하방 신호 / 상방 신호 정리 (확정된 것만)", "인스펙션 C항목 보수 예상비 합산", "목표가 · 수용가 · 한계가 3안 산정"] },
    { n: 5, phase: "협상", title: "가격 협의", unlock: "4단계 승인", alert: "1일 전", owner: "대표 공인중개사", out: "협상 경과 기록",
      desc: "리포트를 매도인·매도 중개사에 공식 제시하고, 반응별 3가지 시나리오로 대응합니다.",
      items: ["네고 리포트 매도인 측에 공식 제시", "수용 · 부분수용 · 거부 시나리오 운영", "모든 제안을 문서로 기록", "매도인에게도 확인·설명 의무 이행 (법 제25조)"] },
    { n: 6, phase: "계약", title: "가계약", unlock: "5단계 완료", alert: "즉시", owner: "대표 공인중개사", out: "가계약서 · 영수증",
      desc: "가격·잔금일·특약 초안을 확정합니다. 특약은 5~8개를 기본으로 설계합니다.",
      items: ["가격 · 잔금일 · 특약 초안 확정", "특약 5~8개 (대출 불발 · 위반건축물 · 원상복구 등)", "가계약금 지급 및 영수증 보관", "계약서에 매수인 전속 조건 명시"] },
    { n: 7, phase: "계약", title: "본계약·확인설명서", unlock: "6단계 완료 + 서류 업로드", alert: "당일", owner: "대표 공인중개사", out: "거래계약서 · 확인설명서 · 공제증서",
      desc: "법정 서류 3종을 그 자리에서 발급합니다. 이 3종이 없는 거래는 내편중개 거래로 부르지 않습니다.",
      items: ["거래계약서 작성 · 서명 · 날인 (법 제26조)", "중개대상물 확인·설명서 교부 (법 제25조)", "공제증서 발급 (법 제30조)", "보수 산출내역서 · 약정 전 고지문 확인 서명"] },
    { n: 8, phase: "잔금", title: "계약금 납부·영수증", unlock: "7단계 완료", alert: "당일", owner: "코디네이터", out: "영수증 · 세금계산서",
      desc: "보수는 계약 성립 시 50%, 잔금 시 50%. 부가세는 구분 표기합니다.",
      items: ["계약금 납부 확인", "영수증 · 세금계산서 발급 (부가세 구분 표기)", "계약서 사본 5년 보존 등록", "잔금일 · 필요 서류 목록 확정"] },
    { n: 9, phase: "잔금", title: "대출 실행", unlock: "서류 완비", alert: "3일 전", owner: "코디네이터", out: "대출 서류 체크리스트",
      desc: "대출 중개는 하지 않습니다. 고객이 직접 진행하는 절차의 일정과 서류만 챙겨 드립니다.",
      items: ["은행 제출 서류 목록 점검", "담보 · 신용 조회 일정 조율", "대출 실행일과 잔금일 정렬", "금리 · 조건 최종 확인 (대출 중개 아님)"] },
    { n: 10, phase: "잔금", title: "잔금·소유권이전", unlock: "9단계 완료", alert: "3일 전 · 1일 전", owner: "대표 공인중개사", out: "잔금 체크리스트",
      desc: "잔금 동행, 등기이전 서류 전달, 거래신고까지. 등기신청은 법무사가 수행합니다.",
      items: ["잔금 동행", "등기이전 서류 법무사 전달 (등기신청은 법무사)", "부동산 거래신고 30일 내 처리", "관리비 · 공과금 정산 확인"] },
    { n: 11, phase: "이후", title: "전입·확정일자·정산", unlock: "10단계 완료", alert: "당일", owner: "코디네이터", out: "정산 확인서",
      desc: "입주 직후 놓치기 쉬운 4가지를 한 번에 정리해 48시간 안에 문서로 보냅니다.",
      items: ["전입신고 · 확정일자 안내", "열쇠 · 시설 인수인계", "공과금 명의변경", "48시간 내 문서 일괄 전달"] },
    { n: 12, phase: "이후", title: "입주 30일 점검", unlock: "11단계 완료", alert: "30일 후", owner: "대표 공인중개사", out: "점검 기록 · CRM",
      desc: "입주 후 하자를 조기에 발견하고, 6·12·24개월 접점을 미리 예약합니다.",
      items: ["하자 · 수리 점검 전화", "관리비 · 주변 변화 안내", "6 · 12 · 24개월 접점 예약", "매도 · 갈아타기 상담 안내"] }
  ];

  var tracker = document.getElementById("trackerDemo");
  if (tracker) {
    var STORE_KEY = "np_tracker_demo_v1";
    var state = { done: 0, checks: {}, sel: 0 };
    try {
      var saved = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
      if (saved && typeof saved.done === "number") state = saved;
    } catch (e) {}

    var rail = document.getElementById("trRail");
    var bar = document.getElementById("trBar");
    var pctText = document.getElementById("trPct");
    var detail = document.getElementById("trDetail");
    var resetBtn = document.getElementById("trReset");
    var copyBtn = document.getElementById("trCopy");

    function persist() {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
    }
    function stepState(i) {
      if (i < state.done) return "done";
      if (i === state.done) return "active";
      return "locked";
    }
    function renderRail() {
      rail.innerHTML = "";
      STEPS.forEach(function (s, i) {
        var st = stepState(i);
        var b = document.createElement("button");
        b.type = "button";
        b.className = "tr-step";
        b.setAttribute("data-state", st);
        b.setAttribute("aria-label", s.n + "단계 " + s.title + " — " + (st === "done" ? "완료" : st === "active" ? "진행 중" : "잠김"));
        b.innerHTML = "<div class='n'>" + (s.n < 10 ? "0" + s.n : s.n) + "</div>" +
          (st === "locked" ? "<span class='lock'><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2'><rect x='4' y='11' width='16' height='10' rx='2'/><path d='M8 11V7a4 4 0 0 1 8 0v4'/></svg></span>" : "") +
          "<div class='t'>" + s.title + "</div>";
        if (st === "locked") {
          b.addEventListener("click", function () { flashLocked(i); });
        } else {
          b.addEventListener("click", function () { state.sel = i; persist(); renderDetail(); });
        }
        rail.appendChild(b);
      });
      var pct = (state.done / STEPS.length) * 100;
      bar.style.width = pct.toFixed(1) + "%";
      pctText.textContent = state.done + " / " + STEPS.length + " 완료";
    }
    function flashLocked(i) {
      var s = STEPS[i];
      detail.innerHTML = "<div class='dt-head'><div><span class='badge'>잠김</span><h4>아직 열리지 않은 단계입니다</h4>" +
        "<p class='desc'>" + s.n + "단계 <b>" + s.title + "</b>은(는) <b>" + s.unlock + "</b> 후에 열립니다. " +
        "앞 단계가 끝나야 다음 단계가 열리는 것이 이 트래커의 원칙입니다.</p></div></div>";
    }
    function renderDetail() {
      var i = Math.min(state.sel, state.done);
      var s = STEPS[i];
      var st = stepState(i);
      var checks = state.checks[i] || [];
      var allChecked = s.items.every(function (_, k) { return checks[k]; });

      var html = "<div class='dt-head'><div>" +
        "<span class='badge" + (st === "done" ? " done" : "") + "'>" + (st === "done" ? "완료" : "진행 중") + " · " + s.phase + "</span>" +
        "<h4>" + (s.n < 10 ? "0" : "") + s.n + ". " + s.title + "</h4>" +
        "<p class='desc'>" + s.desc + "</p></div>" +
        "<div class='dt-meta'>알림 <b style='color:#DCE4E4'>" + s.alert + "</b><br>잠금 해제 <b style='color:#DCE4E4'>" + s.unlock + "</b></div></div>" +
        "<div class='tr-meta'><div><div class='k'>담당</div><div class='v'>" + s.owner + "</div></div>" +
        "<div><div class='k'>산출물</div><div class='v'>" + s.out + "</div></div>" +
        "<div><div class='k'>진행률</div><div class='v'>" + checks.filter(Boolean).length + " / " + s.items.length + " 항목</div></div></div>" +
        "<div class='chk'>";
      s.items.forEach(function (it, k) {
        html += "<label class='" + (checks[k] ? "checked" : "") + "'><input type='checkbox' data-k='" + k + "'" + (checks[k] ? " checked" : "") + "><span>" + it + "</span></label>";
      });
      html += "</div><div class='tr-actions'>";
      if (st === "done") {
        html += "<button class='btn ghost-light sm' type='button' id='trUndo'>이 단계 되돌리기</button>" +
          "<span class='hint'>완료된 단계는 다시 열어 확인할 수 있습니다.</span>";
      } else {
        html += "<button class='btn brass sm' type='button' id='trDone'" + (allChecked ? "" : " disabled") + ">이 단계 완료 → 다음 단계 열기</button>" +
          "<span class='hint'>" + (allChecked ? "모든 항목을 확인했습니다. 완료 처리하면 다음 단계가 열립니다." : "체크리스트를 모두 확인해야 완료할 수 있습니다.") + "</span>";
      }
      html += "</div>";
      detail.innerHTML = html;

      detail.querySelectorAll(".chk input").forEach(function (cb) {
        cb.addEventListener("change", function () {
          var k = Number(cb.getAttribute("data-k"));
          state.checks[i] = state.checks[i] || [];
          state.checks[i][k] = cb.checked;
          persist();
          renderDetail();
        });
      });
      var doneBtn = document.getElementById("trDone");
      if (doneBtn) doneBtn.addEventListener("click", function () {
        state.done = Math.min(STEPS.length, state.done + 1);
        state.sel = Math.min(state.done, STEPS.length - 1);
        persist(); renderRail(); renderDetail();
      });
      var undoBtn = document.getElementById("trUndo");
      if (undoBtn) undoBtn.addEventListener("click", function () {
        state.done = Math.max(0, i);
        state.checks[i] = [];
        state.sel = Math.max(0, i);
        persist(); renderRail(); renderDetail();
      });
    }

    if (resetBtn) resetBtn.addEventListener("click", function () {
      state = { done: 0, checks: {}, sel: 0 };
      persist(); renderRail(); renderDetail();
    });
    if (copyBtn) copyBtn.addEventListener("click", function () {
      var url = location.origin + location.pathname.replace(/[^/]*$/, "") + "tracker.html?t=NP-2026-1216-01&s=" + (state.done + 1);
      var done = function () { copyBtn.textContent = "링크 복사됨"; setTimeout(function () { copyBtn.textContent = "고객 링크 예시 복사"; }, 1800); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done, done);
      } else { done(); }
    });

    renderRail();
    renderDetail();
  }

  /* 트래커 고객용 페이지 */
  var custList = document.getElementById("custSteps");
  if (custList && typeof STEPS !== "undefined") {
    var q = new URLSearchParams(location.search);
    var cur = Math.max(0, Math.min(12, Number(q.get("s")) || 4)); /* 현재 진행 단계(1~12), 기본 4 */
    var doneCount = cur - 1;
    document.getElementById("custBar").style.width = ((doneCount / 12) * 100).toFixed(1) + "%";
    document.getElementById("custCount").textContent = doneCount + " / 12 단계 완료";
    document.getElementById("custNow").textContent = "현재 단계 · " + (cur <= 12 ? cur + ". " + STEPS[cur - 1].title : "완료");
    STEPS.forEach(function (s, i) {
      var st = i < doneCount ? "done" : (i === doneCount ? "active" : "locked");
      var li = document.createElement("div");
      li.className = "step-item " + st;
      li.innerHTML = "<div class='no'>" + (s.n < 10 ? "0" + s.n : s.n) + "</div>" +
        "<div><div class='t'>" + s.title + "</div><div class='d'>" + (st === "locked" ? "앞 단계 완료 후 열립니다 · " + s.unlock : s.out) + "</div></div>" +
        "<div class='s'>" + (st === "done" ? "완료" : st === "active" ? "진행 중" : "잠김") + "</div>";
      custList.appendChild(li);
    });
    document.querySelectorAll("[data-cust-step]").forEach(function (b) {
      b.classList.toggle("on", Number(b.getAttribute("data-cust-step")) === cur);
      b.addEventListener("click", function () {
        var u = new URL(location.href);
        u.searchParams.set("s", b.getAttribute("data-cust-step"));
        location.href = u.toString();
      });
    });
  }
})();
