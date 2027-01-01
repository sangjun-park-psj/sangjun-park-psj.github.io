/* ==========================================================================
   원격진료세팅 v4.1 (2027-01-01) — 새 탭 모듈
   「12-29 규제 완화 · 5/27 외국인환자 사후관리」
   - ② 2027-05-27 의료해외진출법 제16조의2 시행 D-day · 외국인환자 유치등록 셀프 체크리스트(localStorage)
   - ③ 귀국 후 회복안내 4개 언어(한국어·English·日本語·中文) A4 인쇄·PDF 템플릿(window.print)
   기존 v4 스크립트(index.html 인라인 라우터 · pro-gate.js · guide.js · studio.js)와
   전역 이름을 겹치지 않게 IIFE로 분리했습니다. 기존 기능·데이터는 건드리지 않습니다.
   ========================================================================== */
(function () {
  "use strict";

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* 저장소 사용 불가 환경 무시 */ } }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }

  /* ------------------------------------------------------------------
     0) 섹션 내부 바로가기
     ------------------------------------------------------------------ */
  function scrollToId(id) {
    var el = document.getElementById(id);
    if (!el) return;
    var top = el.getBoundingClientRect().top + window.scrollY - 72;
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }

  /* ------------------------------------------------------------------
     1) 2027-05-27 D-day
        · 의료 해외진출 및 외국인환자 유치 지원에 관한 법률 [시행 2027. 5. 27.]
          [법률 제21693호, 2026. 5. 26. 일부개정] — 제16조의2(외국인환자 비대면 진료) 신설
     ------------------------------------------------------------------ */
  var DDAY = "2027-05-27";
  function parseYMD(s) {
    var p = String(s).split("-");
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }
  function todayMid() {
    var n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  }
  function diffDays(ymd) {
    return Math.round((parseYMD(ymd).getTime() - todayMid().getTime()) / 86400000);
  }
  var WD = ["일", "월", "화", "수", "목", "금", "토"];

  function renderDday() {
    var numEl = $("#rxDdayNum");
    var subEl = $("#rxDdaySub");
    var chipEl = $("#rxDdayChip");
    if (!numEl) return;
    var d = diffDays(DDAY);
    var wd = WD[parseYMD(DDAY).getDay()];
    var dateLabel = DDAY + "(" + wd + ")";
    var box = numEl.parentNode;
    if (d > 0) {
      numEl.textContent = "D-" + d;
      if (box) box.classList.remove("done");
      if (subEl) subEl.textContent = "시행일 " + dateLabel + " · 오늘 기준 자동 계산";
    } else if (d === 0) {
      numEl.textContent = "D-DAY";
      if (box) box.classList.add("done");
      if (subEl) subEl.textContent = "오늘(" + dateLabel + ")부터 시행됩니다";
    } else {
      numEl.textContent = "D+" + (-d);
      if (box) box.classList.add("done");
      if (subEl) subEl.textContent = "시행일 " + dateLabel + " · 시행 후 " + (-d) + "일 경과";
    }
    if (chipEl) chipEl.textContent = "시행일 " + dateLabel + " · 법률 제21693호(2026-05-26 공포)";
  }

  /* ------------------------------------------------------------------
     2) 외국인환자 유치등록 셀프 체크리스트 (localStorage 저장)
        근거: 「의료 해외진출 및 외국인환자 유치 지원에 관한 법률」
        (2027-05-27 시행 개정 포함) 조문 기준
     ------------------------------------------------------------------ */
  var CHECK_KEY = "telemed-v41-relax-checks";
  var CHECK_GROUPS = [
    {
      id: "g1", n: "①", title: "유치등록 요건 — 법 제6조",
      items: [
        { id: "specialist", t: "진료과목별 전문의 1명 이상 확인", d: "외국인환자를 유치하려는 진료과목마다 「의료법」 제77조에 따른 전문의 1명 이상(대통령령으로 정하는 전문과목이 아닌 경우 제외).", s: "법 제6조①1" },
        { id: "insurance", t: "의료사고배상책임보험 또는 의료배상공제 가입", d: "보건복지부령으로 정하는 의료사고배상책임보험 또는 「의료사고 피해구제 및 의료분쟁 조정 등에 관한 법률」에 따른 의료배상공제조합 가입.", s: "법 제6조①2" },
        { id: "register", t: "시·도지사에 외국인환자 유치의료기관 등록", d: "등록증을 발급받고, 유효기간은 등록일부터 3년. 계속 유치하려면 만료 전에 갱신해야 합니다.", s: "법 제6조①·⑤~⑦" }
      ]
    },
    {
      id: "g2", n: "②", title: "등록 후 운영 의무",
      items: [
        { id: "change", t: "등록사항 변경·휴업·폐업 신고 체계 마련", d: "등록한 사항을 변경하거나 휴업·폐업한 때에는 보건복지부령에 따라 시·도지사에게 신고.", s: "법 제6조의2" },
        { id: "board", t: "등록증 게시 · 대여·유사명칭 금지 점검", d: "등록증을 의료기관 안에 게시(제8조), 등록증 대여·다른 사람 명의 사용 금지(제7조), 유사명칭 사용 금지(제23조).", s: "법 제7조·제8조·제23조" },
        { id: "report", t: "매년 2월 말까지 전년도 사업실적 보고", d: "외국인환자 유치의료기관은 전년도 사업실적을 시·도지사에게 보고. 시·도지사는 3월 10일까지 복지부에 통보.", s: "법 제11조" },
        { id: "start", t: "등록 후 2년 내 유치 개시 여부 확인", d: "정당한 사유 없이 2년 이내에 유치를 시작하지 않거나 2년 이상 휴업하면 등록 취소 사유가 될 수 있음.", s: "법 제24조①4호의2" }
      ]
    },
    {
      id: "g3", n: "③", title: "2027-05-27 시행 제16조의2 대비",
      items: [
        { id: "scope", t: "외국인환자 비대면 진료 대상·실시 기관 확인", d: "유치의료기관 개설자·소속 의사·치과의사·한의사가 사전·사후 관리를 위한 지속적 관찰, 상담·교육, 진단·처방 가능. 의원급·병원급 의료기관에서 실시.", s: "법 제16조의2①·②" },
        { id: "system", t: "외국인환자비대면진료지원시스템 연계 준비", d: "복지부장관이 구축·운영(의약품 처방에 필요한 기능 포함 가능), 「의료법」 제34조의7 비대면진료지원시스템과 상호 연계 가능, 관계 전문기관 위탁 가능.", s: "법 제16조의2③·④" },
        { id: "rule", t: "준용 준수사항 · 환자 거주국 법령 확인", d: "「의료법」 제34조의7제4항~제6항·제8항 준용. 외국인환자 비대면 진료를 하는 자는 이 법과 환자 거주국의 법령을 준수.", s: "법 제16조의2⑤·⑥" },
        { id: "penalty", t: "위반 시 등록취소·벌칙 리스크 점검", d: "방법·절차 위반은 등록취소 사유(제24조①8호의2), 준용 규정 위반은 5년 이하 징역 또는 5천만원 이하 벌금.", s: "법 제24조·제27조의2" },
        { id: "overseas", t: "의료 해외진출 신고 대상 확대 확인", d: "신고 대상에 비영리법인과 「상법」 제170조 회사가 추가되고, 실태조사를 매년 실시할 수 있음(같은 시행일).", s: "법 제4조·제18조의3" }
      ]
    }
  ];
  var ALL_CHECK_IDS = [];
  CHECK_GROUPS.forEach(function (g) { g.items.forEach(function (it) { ALL_CHECK_IDS.push(g.id + "_" + it.id); }); });

  function loadChecks() {
    try {
      var o = JSON.parse(lsGet(CHECK_KEY) || "null");
      return (o && typeof o === "object") ? o : {};
    } catch (e) { return {}; }
  }
  var checkState = loadChecks();

  function renderChecklist() {
    var host = $("#rxCheckList");
    if (!host) return;
    host.innerHTML = CHECK_GROUPS.map(function (g) {
      var items = g.items.map(function (it) {
        var key = g.id + "_" + it.id;
        var on = checkState[key] === 1;
        return '<li><label><input type="checkbox" data-rx-check="' + esc(key) + '"' + (on ? " checked" : "") + '>' +
          '<span class="tx"><span class="tt">' + esc(it.t) + '</span>' +
          '<span class="dd">' + esc(it.d) + '</span>' +
          '<span class="src">근거 · ' + esc(it.s) + '</span></span></label></li>';
      }).join("");
      return '<div class="rx-grp"><span class="n">' + esc(g.n) + '</span>' + esc(g.title) + '</div>' +
        '<ul class="ck-list rx-check">' + items + '</ul>';
    }).join("");
    updateCheckProgress();
  }

  function updateCheckProgress() {
    var done = 0;
    ALL_CHECK_IDS.forEach(function (k) { if (checkState[k] === 1) done++; });
    var total = ALL_CHECK_IDS.length;
    var pct = total ? Math.round(done / total * 100) : 0;
    var bar = $("#rxCheckFill");
    var txt = $("#rxCheckProgress");
    var grp = $("#rxCheckGroupStat");
    if (bar) bar.style.width = pct + "%";
    if (txt) txt.textContent = done + " / " + total + " 완료 (" + pct + "%)";
    if (grp) {
      grp.textContent = CHECK_GROUPS.map(function (g) {
        var gd = 0;
        g.items.forEach(function (it) { if (checkState[g.id + "_" + it.id] === 1) gd++; });
        return g.n + " " + gd + "/" + g.items.length;
      }).join(" · ");
    }
    var resetBtn = $("#rxCheckReset");
    if (resetBtn) resetBtn.textContent = "체크리스트 초기화";
  }

  function saveChecks() { lsSet(CHECK_KEY, JSON.stringify(checkState)); }

  /* ------------------------------------------------------------------
     3) 귀국 후 회복안내 4개 언어 — A4 인쇄·PDF 템플릿
     ------------------------------------------------------------------ */
  var FORM_KEY = "telemed-v41-relax-form";
  var LANGS = [
    { id: "ko", label: "한국어", badge: "A4 · PDF" },
    { id: "en", label: "English", badge: "A4 · PDF" },
    { id: "ja", label: "日本語", badge: "A4 · PDF" },
    { id: "zh", label: "中文(简体)", badge: "A4 · PDF" }
  ];

  var T = {
    ko: {
      docTitle: "귀국 후 회복 안내",
      subtitle: "퇴원 후 귀국하신 뒤에도 아래 안내를 지켜 주세요. 궁금한 점은 병원으로 연락해 주세요.",
      labels: { patient: "환자", clinic: "병원", dept: "진료과", doctor: "담당의", date: "처치일", procedure: "처치·진료 내용", followup: "재진 예약일", contact: "비상 연락처", address: "병원 주소", extraTitle: "병원 추가 안내", badge: "귀국 후 회복안내" },
      care: [
        { h: "복약", b: "처방받은 약은 안내된 용법·용량대로 모두 복용하고, 임의로 중단하지 마세요." },
        { h: "상처·처치 부위", b: "처치 부위를 청결하게 유지하고, 안내된 기간 동안 물과 마찰을 피하세요." },
        { h: "활동·식사", b: "무리한 운동과 음주·흡연은 피하고, 안내된 식이 지침을 지켜 주세요." },
        { h: "이런 경우 바로 연락하세요", b: "38℃ 이상의 발열, 심한 통증·출혈, 부종·발적의 악화, 호흡곤란·흉통이 있으면 즉시 병원으로 연락하세요." },
        { h: "재진", b: "예약된 재진 일정에 맞춰 내원하거나, 거주지의 의료진과 상담하세요." },
        { h: "응급 상황", b: "응급 상황에서는 거주지의 응급번호(예: 119·911·120)에 먼저 연락하세요." }
      ],
      footer: "이 안내는 일반적인 회복 정보이며 진단·처방을 대신하지 않습니다. 담당 의사의 지시를 항상 우선하세요."
    },
    en: {
      docTitle: "Aftercare Guide After Returning Home",
      subtitle: "Please follow the instructions below after you return home. If you have any questions, contact the hospital.",
      labels: { patient: "Patient", clinic: "Hospital", dept: "Department", doctor: "Doctor in charge", date: "Procedure date", procedure: "Procedure / treatment", followup: "Follow-up appointment", contact: "Emergency contact", address: "Hospital address", extraTitle: "Additional instructions", badge: "Aftercare Guide" },
      care: [
        { h: "Medication", b: "Take all prescribed medicines exactly as directed, and do not stop them on your own." },
        { h: "Wound / treatment site", b: "Keep the treated area clean, and avoid water and friction for the period advised by your doctor." },
        { h: "Activity & diet", b: "Avoid strenuous exercise, alcohol and smoking, and follow the dietary instructions you were given." },
        { h: "Contact the hospital right away if", b: "you have a fever of 38°C or higher, severe pain or bleeding, worsening swelling or redness, or shortness of breath or chest pain." },
        { h: "Follow-up", b: "Attend your scheduled follow-up visit, or consult a local doctor in your home country." },
        { h: "Emergency", b: "In an emergency, call your local emergency number first (e.g. 119, 911, 120)." }
      ],
      footer: "This guide contains general recovery information and does not replace diagnosis or prescription. Always follow the instructions of your doctor."
    },
    ja: {
      docTitle: "帰国後の回復のご案内",
      subtitle: "帰国後も以下の内容を守ってください。ご不明な点は病院までご連絡ください。",
      labels: { patient: "患者", clinic: "病院", dept: "診療科", doctor: "担当医", date: "処置日", procedure: "処置・診療内容", followup: "再診予約日", contact: "緊急連絡先", address: "病院住所", extraTitle: "追加のご案内", badge: "帰国後の回復案内" },
      care: [
        { h: "服薬", b: "処方された薬は、指示された用法・用量どおりにすべて服用し、自己判断で中止しないでください。" },
        { h: "創部・処置部位", b: "処置した部位を清潔に保ち、指示された期間は水や摩擦を避けてください。" },
        { h: "活動・食事", b: "激しい運動・飲酒・喫煙は避け、指示された食事の注意を守ってください。" },
        { h: "次の場合はすぐにご連絡ください", b: "38℃以上の発熱、強い痛み・出血、腫れや赤みの悪化、息苦しさ・胸の痛みがある場合。" },
        { h: "再診", b: "予約された再診の日程に合わせて受診するか、現地の医療機関にご相談ください。" },
        { h: "緊急時", b: "緊急時は、まずお住まいの国の緊急番号（例：119・911・120）へご連絡ください。" }
      ],
      footer: "この案内は一般的な回復情報であり、診断・処方を代替するものではありません。担当医の指示を常に優先してください。"
    },
    zh: {
      docTitle: "回国后康复指南",
      subtitle: "回国后也请遵守以下注意事项。如有疑问，请联系医院。",
      labels: { patient: "患者", clinic: "医院", dept: "科室", doctor: "主诊医生", date: "治疗日期", procedure: "治疗/诊疗内容", followup: "复诊预约日期", contact: "紧急联系电话", address: "医院地址", extraTitle: "医院补充说明", badge: "回国后康复指南" },
      care: [
        { h: "用药", b: "请按规定的用法用量服完所有处方药，不要自行停药。" },
        { h: "伤口/治疗部位", b: "保持治疗部位清洁，在医生告知的期间内避免沾水和摩擦。" },
        { h: "活动与饮食", b: "避免剧烈运动、饮酒和吸烟，并遵守医生给出的饮食要求。" },
        { h: "出现以下情况请立即联系医院", b: "发热（38℃以上）、剧烈疼痛或出血、肿胀或红肿加重、呼吸困难或胸痛。" },
        { h: "复诊", b: "请按预约时间复诊，或在当地医院就诊。" },
        { h: "紧急情况", b: "紧急情况下，请先拨打当地急救电话（如 119、911、120）。" }
      ],
      footer: "本指南为一般康复信息，不能替代诊断和处方。请始终以主诊医生的指示为准。"
    }
  };

  /* 입력 필드 정의 — 공통 항목 + 언어별 추가 안내 */
  var FIELDS = [
    { id: "clinic", key: "clinic" },
    { id: "dept", key: "dept" },
    { id: "doctor", key: "doctor" },
    { id: "patient", key: "patient" },
    { id: "date", key: "date", type: "date" },
    { id: "followup", key: "followup", type: "date" },
    { id: "procedure", key: "procedure", wide: true },
    { id: "contact", key: "contact" },
    { id: "address", key: "address", wide: true }
  ];
  var rxLang = "ko";
  var formState = {};

  function loadForm() {
    try {
      var o = JSON.parse(lsGet(FORM_KEY) || "null");
      if (o && typeof o === "object") formState = o;
    } catch (e) { formState = {}; }
  }
  function saveForm() { lsSet(FORM_KEY, JSON.stringify(formState)); }

  function fieldValue(id) { return String(formState[id] == null ? "" : formState[id]).trim(); }

  function buildSheet(langId) {
    var t = T[langId] || T.ko;
    var L = t.labels;
    var vals = {
      clinic: fieldValue("clinic"), dept: fieldValue("dept"), doctor: fieldValue("doctor"),
      patient: fieldValue("patient"), date: fieldValue("date"), followup: fieldValue("followup"),
      procedure: fieldValue("procedure"), contact: fieldValue("contact"), address: fieldValue("address")
    };
    var rows = FIELDS.map(function (f) {
      var v = vals[f.key];
      if (!v) return "";
      return '<div' + (f.wide ? ' class="wide"' : '') + '><span class="k">' + esc(L[f.key]) + '</span><span class="v">' + esc(v) + '</span></div>';
    }).join("");

    var care = t.care.map(function (c) {
      return '<li class="rx-care-item"><b>' + esc(c.h) + '</b><span>' + esc(c.b) + '</span></li>';
    }).join("");
    var extra = String(formState["extra_" + langId] || "").trim();
    if (extra) {
      care += '<li class="rx-care-item extra"><b>' + esc(L.extraTitle) + '</b><span>' + esc(extra) + '</span></li>';
    }
    var title = vals.clinic ? vals.clinic : t.docTitle;
    var sub = vals.clinic ? (t.docTitle + " · " + t.subtitle) : t.subtitle;

    return '<article class="rx-sheet" lang="' + (langId === "zh" ? "zh-CN" : langId) + '">' +
      '<div class="rx-sheet-head">' +
        '<div><h3 class="rx-sheet-title">' + esc(title) + '</h3>' +
        '<p class="rx-sheet-sub">' + esc(sub) + '</p></div>' +
        '<span class="rx-sheet-badge">' + esc(L.badge) + '</span>' +
      '</div>' +
      (rows ? '<div class="rx-meta">' + rows + '</div>' : "") +
      '<ul class="rx-care-list">' + care + '</ul>' +
      '<div class="rx-sheet-foot"><b>' + esc(t.docTitle) + '</b> · ' + esc(t.footer) + '</div>' +
    '</article>';
  }

  function renderPreview() {
    var host = $("#rxPreview");
    if (!host) return;
    host.innerHTML = buildSheet(rxLang);
    var label = $("#rxPreviewLang");
    if (label) {
      var cur = LANGS.filter(function (l) { return l.id === rxLang; })[0] || LANGS[0];
      label.textContent = cur.label + " 미리보기";
    }
    $$("#rxLangTabs button").forEach(function (b) {
      b.setAttribute("aria-selected", b.getAttribute("data-rx-lang") === rxLang ? "true" : "false");
    });
    $$("[data-rx-extra-field]").forEach(function (box) {
      box.hidden = box.getAttribute("data-rx-extra-field") !== rxLang;
    });
  }

  function syncFormFromState() {
    FIELDS.forEach(function (f) {
      var el = document.getElementById("rx_" + f.id);
      if (el) el.value = formState[f.id] == null ? "" : formState[f.id];
    });
    LANGS.forEach(function (l) {
      var ta = document.querySelector('[data-rx-extra="' + l.id + '"]');
      if (ta) ta.value = formState["extra_" + l.id] || "";
    });
  }

  /* A4 인쇄·PDF 저장 */
  function printLangs(langIds) {
    var host = $("#rxPrintHost");
    if (!host) return;
    host.innerHTML = langIds.map(function (id) {
      return '<div class="rx-page" data-rx-print-page="' + esc(id) + '">' + buildSheet(id) + '</div>';
    }).join("");
    document.body.classList.add("rx-print-mode");
    var cleanup = function () {
      document.body.classList.remove("rx-print-mode");
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    try { window.print(); } catch (e) { cleanup(); }
  }

  var EXAMPLE = {
    clinic: "예시의원",
    dept: "내과",
    doctor: "예시 담당의",
    patient: "HONG GILDONG",
    date: "2027-01-05",
    followup: "2027-01-19",
    procedure: "상부위장관 내시경 검사 · 경과관찰",
    contact: "000-0000-0000",
    address: "대한민국 ○○시 ○○로 00 (예시 주소)",
    extra_ko: "검사 후 24시간 동안은 운전과 기계 조작을 피해 주세요.",
    extra_en: "Please avoid driving and operating machinery for 24 hours after the procedure.",
    extra_ja: "検査後24時間は運転や機械の操作をお控えください。",
    extra_zh: "检查后24小时内请避免驾驶和操作机器。"
  };

  /* ------------------------------------------------------------------
     4) 초기화 · 이벤트
     ------------------------------------------------------------------ */
  function init() {
    var view = document.getElementById("view-relax");
    if (!view) return;

    renderDday();
    loadForm();
    syncFormFromState();
    renderChecklist();
    renderPreview();

    view.addEventListener("click", function (e) {
      var t = e.target;
      if (!t || !t.closest) return;

      var jump = t.closest("[data-rx-jump]");
      if (jump) { e.preventDefault(); scrollToId(jump.getAttribute("data-rx-jump")); return; }

      var langBtn = t.closest("[data-rx-lang]");
      if (langBtn) { rxLang = langBtn.getAttribute("data-rx-lang"); renderPreview(); return; }

      if (t.closest("#rxCheckReset")) {
        checkState = {};
        saveChecks();
        renderChecklist();
        return;
      }
      if (t.closest("#rxPrintOne")) { printLangs([rxLang]); return; }
      if (t.closest("#rxPrintAll")) { printLangs(["ko", "en", "ja", "zh"]); return; }
      if (t.closest("#rxFillExample")) {
        Object.keys(EXAMPLE).forEach(function (k) { formState[k] = EXAMPLE[k]; });
        saveForm();
        syncFormFromState();
        renderPreview();
        return;
      }
      if (t.closest("#rxClearForm")) {
        formState = {};
        saveForm();
        syncFormFromState();
        renderPreview();
        return;
      }
    });

    view.addEventListener("change", function (e) {
      var t = e.target;
      if (t && t.matches && t.matches("[data-rx-check]")) {
        var key = t.getAttribute("data-rx-check");
        if (t.checked) checkState[key] = 1; else delete checkState[key];
        saveChecks();
        updateCheckProgress();
      }
    });

    view.addEventListener("input", function (e) {
      var t = e.target;
      if (!t) return;
      if (t.id && t.id.indexOf("rx_") === 0 && t.tagName !== "BUTTON") {
        formState[t.id.slice(3)] = t.value;
        saveForm();
        renderPreview();
        return;
      }
      if (t.matches && t.matches("[data-rx-extra]")) {
        formState["extra_" + t.getAttribute("data-rx-extra")] = t.value;
        saveForm();
        renderPreview();
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
