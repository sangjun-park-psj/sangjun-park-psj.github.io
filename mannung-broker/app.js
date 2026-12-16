/* =========================================================
   만능중개사 · 1기 무료 베타
   모든 계산·생성은 브라우저 안에서만 처리됩니다 (서버 없음)
   ========================================================= */
(function () {
  'use strict';

  /* ---------------- utils ---------------- */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var won = function (n) { return Number(n || 0).toLocaleString('ko-KR'); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var num = function (el) { var v = parseFloat(String(el && el.value || '').replace(/[^0-9.\-]/g, '')); return isFinite(v) ? v : 0; };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  };
  var todayStr = function () {
    var d = new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '. ' + p(d.getMonth() + 1) + '. ' + p(d.getDate()) + '.';
  };

  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2000);
  }

  function copyText(text, okMsg) {
    var done = function () { toast(okMsg || '복사했습니다. 붙여넣기 해보세요.'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { legacyCopy(text, done); });
    } else {
      legacyCopy(text, done);
    }
  }
  function legacyCopy(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); }
    catch (e) { toast('복사가 막혔습니다. 문구를 길게 눌러 직접 복사해 주세요.'); }
    document.body.removeChild(ta);
  }

  /* ---------------- tabs ---------------- */
  var VIEWS = ['contract', 'report', 'promo', 'beta'];
  function setView(name) {
    if (VIEWS.indexOf(name) < 0) name = 'contract';
    VIEWS.forEach(function (v) {
      var panel = document.getElementById('view-' + v);
      var tab = document.getElementById('tab-' + v);
      var on = v === name;
      if (panel) panel.hidden = !on;
      if (tab) tab.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if (location.hash !== '#' + name) {
      try { history.replaceState(null, '', '#' + name); } catch (e) { }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  $$('.tab').forEach(function (tab) {
    tab.addEventListener('click', function () { setView(tab.getAttribute('data-view')); });
    tab.addEventListener('keydown', function (e) {
      var i = VIEWS.indexOf(tab.getAttribute('data-view'));
      var next = null;
      if (e.key === 'ArrowRight') next = VIEWS[(i + 1) % VIEWS.length];
      if (e.key === 'ArrowLeft') next = VIEWS[(i - 1 + VIEWS.length) % VIEWS.length];
      if (next) { e.preventDefault(); document.getElementById('tab-' + next).focus(); setView(next); }
    });
  });
  function syncViewFromHash() {
    var h = (location.hash || '').replace('#', '');
    setView(VIEWS.indexOf(h) >= 0 ? h : 'contract');
  }
  window.addEventListener('hashchange', syncViewFromHash);

  /* =========================================================
     1. 안전 특약 · 사고방지 진단기
     ========================================================= */
  var TRADES = [
    { id: 'apt-jeonse', label: '아파트 전세', kind: 'jeonse', owner: '임대인', other: '임차인', base: '임대인은 임차인에게 목적물의 현황과 권리관계를 설명하고, 계약 체결 시 중개대상물 확인·설명서를 교부한다. 임대차계약서상 잔금일은 임차인의 전입신고 및 확정일자 부여가 가능한 날로 정한다.' },
    { id: 'apt-wolse', label: '아파트 월세', kind: 'wolse', owner: '임대인', other: '임차인', base: '임대인은 임차인에게 목적물의 현황과 권리관계를 설명하고, 계약 체결 시 중개대상물 확인·설명서를 교부한다. 차임과 관리비의 지급일·지급방법은 계약서에 기재된 대로 하며, 관리비 항목과 금액은 관리사무소 고지서를 기준으로 한다.' },
    { id: 'sale', label: '아파트·주택 매매', kind: 'sale', owner: '매도인', other: '매수인', base: '매도인은 잔금일 현재 목적물에 설정된 권리 제한(근저당권·가압류·가처분·신탁등기 등)을 정리하고 소유권이전등기 절차에 협조한다. 매수인은 등기접수증과 말소 확인 후 잔금을 지급하며, 잔금은 매도인 명의의 계좌로 지급한다.' },
    { id: 'commercial', label: '상가 임대', kind: 'commercial', owner: '임대인', other: '임차인', base: '임대인은 임차인에게 상가건물의 용도·구조·위반건축물 여부와 보증금·차임·관리비·권리금에 관한 사항을 설명하고, 상가건물 임대차보호법의 적용 여부를 확인한다.' },
    { id: 'villa', label: '빌라·다세대', kind: 'villa', owner: '임대인', other: '임차인', base: '임대인은 목적물의 건축물대장 및 등기사항전부증명서를 임차인에게 제시하고, 임차인은 잔금일 이전에 선순위 임차인 현황을 전입세대 열람으로 확인한다.' },
    { id: 'land', label: '토지', kind: 'land', owner: '매도인', other: '매수인', base: '매도인은 목적물의 지목·용도지역·토지이용계획과 경계·진입로 현황을 고지하고, 매수인은 계약 전에 토지이용계획확인서를 직접 열람한다.' }
  ];

  var RISKS = [
    {
      id: 'loan', label: '전세대출 반려 시 해지', kinds: ['jeonse', 'villa'],
      clause: function (c) {
        return [c.owner + '은 ' + c.other + '의 전세자금대출 신청에 필요한 임대차계약서, 임대인 서류, 계좌 정보를 지체 없이 제공한다. ' + c.other + '은 대출 심사 결과 승인금액이 보증금의 80%에 미달하거나 승인이 거절된 경우, 계약일로부터 14일 이내에 서면(문자 포함)으로 통지하여 본 계약을 해지할 수 있으며, 이 경우 ' + c.owner + '은 지급받은 금원 전액을 즉시 반환한다.'];
      },
      checks: ['전세자금대출 예상 한도 확인 (보증금의 80% 미달 여부)', '대출 심사에 필요한 임대인 서류(등기부·신분증·계좌) 사전 확보']
    },
    {
      id: 'mortgage', label: '선순위 근저당 말소', kinds: ['jeonse', 'wolse', 'villa', 'sale', 'commercial', 'land'],
      clause: function (c) {
        return [c.owner + '은 잔금일(보증금 전액 지급일) 이전까지 목적물에 설정된 근저당권(채권최고액 금 ______원, 근저당권자 ______)을 전액 상환하고, 말소된 등기사항전부증명서를 상대방에게 제시한다. 위 말소가 이행되지 않은 경우 ' + c.other + '은 본 계약을 해지할 수 있으며, ' + c.owner + '은 지급받은 금원 전액을 반환하고 이로 인한 손해를 배상한다.'];
      },
      checks: ['등기부 을구 근저당 채권최고액·근저당권자 확인', '말소 시점(잔금일 이전)을 계약서에 명시하고 말소 확인 후 잔금 지급']
    },
    {
      id: 'illegal', label: '위반건축물·불법증축', kinds: ['jeonse', 'wolse', 'villa', 'sale', 'commercial'],
      clause: function (c) {
        return ['목적물이 건축물대장상 위반건축물로 표시되어 있거나 무단 증축·용도변경이 확인되는 경우, ' + c.owner + '은 계약 체결 전에 그 내용과 행정처분(이행강제금·시정명령) 현황을 서면으로 고지한다. 고지된 내용이 사실과 다르거나 고지되지 않은 위반 사항으로 ' + c.other + '이 손해를 입은 경우 ' + c.owner + '이 이를 배상하며, ' + c.other + '은 계약을 해지할 수 있다.'];
      },
      checks: ['건축물대장 ‘위반건축물’ 표시 및 위반 내용 확인', '불법 증축·용도변경 부분의 이행강제금 부과 이력 확인']
    },
    {
      id: 'leak', label: '누수·하자 담보', kinds: ['jeonse', 'wolse', 'villa', 'sale', 'commercial'],
      clause: function (c) {
        return [c.owner + '은 계약 체결일 현재 목적물의 누수·곰팡이·배관·방수 상태를 확인하여 ' + c.other + '에게 고지한다. 잔금일(입주일)로부터 6개월 이내에 누수 또는 하자가 발생한 경우 ' + c.owner + '이 직접 보수를 완료하고 그 비용을 부담한다. 보수 완료 전까지 ' + c.other + '은 누수 보수 견적액을 초과하지 않는 범위에서 잔금 지급을 유보할 수 있다.'];
      },
      checks: ['천장·화장실·창틀·베란다 누수 및 곰팡이 흔적 확인', '윗집·옆집 누수 이력과 관리사무소 보수 기록 확인']
    },
    {
      id: 'restore', label: '상가 원상복구·권리금', kinds: ['commercial'],
      clause: function (c) {
        return [c.other + '은 계약 종료 시 원상복구 의무를 부담한다. 다만 ' + c.owner + '이 서면으로 동의한 시설물(별첨 목록: 간판·인테리어·집기 등)은 원상복구 대상에서 제외하고, 그 시설의 소유권은 ' + c.other + '이 제3자에게 양도(권리금 회수)할 수 있다. ' + c.owner + '은 정당한 사유 없이 상가건물 임대차보호법 제10조의4에 따른 ' + c.other + '의 권리금 회수 기회를 방해하지 않으며, 이를 위반하여 ' + c.other + '에게 손해가 발생한 경우 그 손해를 배상한다.'];
      },
      checks: ['원상복구 면제 시설 목록을 사진과 함께 별첨', '권리금·시설 양도 조건과 임대인 동의 여부 서면 확인']
    },
    {
      id: 'closing', label: '잔금일 변동 금지', kinds: ['jeonse', 'wolse', 'villa', 'sale', 'commercial', 'land'],
      clause: function (c) {
        return ['잔금일과 입주일은 ____년 __월 __일로 확정하며, 당사자는 이를 변경하지 않는다. 다만 불가피한 사정으로 변경이 필요한 경우 상대방에게 7일 전까지 서면(문자 포함)으로 통지하고 상호 합의로 조정한다. 일방이 통지 없이 잔금일을 변경하여 상대방에게 손해가 발생한 경우 변경한 당사자가 이를 배상한다.'];
      },
      checks: ['잔금일을 요일·시간까지 특정해 기재', '잔금일 변경 시 통지 방법(문자·내용증명)과 배상 기준 합의']
    },
    {
      id: 'movein', label: '전입신고·확정일자 협조', kinds: ['jeonse', 'wolse', 'villa', 'commercial'],
      clause: function (c) {
        return [c.owner + '은 ' + c.other + '의 전입신고 및 확정일자 부여에 필요한 임대인 동의·신분 확인·서류 제공을 잔금일 즉시 협조하고, 주민등록 열람 요청에 응한다. ' + c.owner + '의 협조 지연·거부로 ' + c.other + '이 대항력 또는 우선변제권을 확보하지 못한 경우 ' + c.owner + '은 그로 인한 손해를 배상한다.'];
      },
      checks: ['잔금 당일 전입신고·확정일자 동시 진행 가능 여부 확인', '임대인 신분증·도장 지참 및 주민등록상 주소 일치 확인']
    },
    {
      id: 'guarantee', label: '보증금 반환보증(HUG)', kinds: ['jeonse', 'villa'],
      clause: function (c) {
        return [c.owner + '은 ' + c.other + '의 전세보증금반환보증 가입에 필요한 임대인 동의·서류 제공·현장조사 수임에 협조한다. 보증기관의 심사 결과 ' + c.owner + '의 권리관계·세금 체납 등 임대인 측 사유로 가입이 거절된 경우 ' + c.other + '은 본 계약을 해지할 수 있으며, ' + c.owner + '은 지급받은 금원 전액을 반환한다.'];
      },
      checks: ['HUG 126% 룰 사전 계산 (이 앱의 ‘임장진단’ 탭 활용)', '임대인 세금 완납증명서·보증기관 심사 동의 확보']
    },
    {
      id: 'arrears', label: '세금 체납·신탁등기', kinds: ['jeonse', 'wolse', 'villa', 'sale', 'commercial', 'land'],
      clause: function (c) {
        return [c.owner + '은 계약 체결 전 국세·지방세 완납증명서와 등기사항전부증명서(신탁등기 여부 포함)를 ' + c.other + '에게 제시한다. 목적물에 신탁등기가 설정된 경우 수탁자의 임대차(처분) 동의를 받은 후 계약을 체결하며, ' + c.owner + '이 고지하지 않은 체납·신탁·가압류 등으로 ' + c.other + '이 손해를 입은 경우 ' + c.owner + '이 배상한다.'];
      },
      checks: ['국세·지방세 완납증명서 발급 (계약일 기준 최근)', '등기부 갑구 신탁등기·가압류 확인, 신탁 시 수탁자 동의서 확보']
    },
    {
      id: 'utility', label: '관리비·공과금 정산', kinds: ['jeonse', 'wolse', 'villa', 'sale', 'commercial'],
      clause: function (c) {
        return ['관리비·수도·전기·가스 등 공과금은 잔금일(입주일)을 기준으로 일할 계산하여 정산한다. 잔금일 이전에 발생한 체납액은 ' + c.owner + '이 정산 완료하며, 관리비 예치금과 장기수선충당금의 정산 내역은 계약서에 기재하고 영수증을 교부한다.'];
      },
      checks: ['최근 3개월 관리비 고지서로 평균 관리비 확인', '수도·전기·가스 체납 여부와 계량기 지침 확인']
    },
    {
      id: 'renewal', label: '계약갱신요구권·5% 증액', kinds: ['jeonse', 'wolse', 'villa', 'commercial'],
      clause: function (c) {
        return [c.owner + '과 ' + c.other + '은 주택임대차보호법 제6조의3에 따른 ' + c.other + '의 계약갱신요구권이 존재함을 확인한다. 갱신 시 차임·보증금의 증액은 같은 법 제7조에 따라 100분의 5를 초과하지 않는다. (상가건물 임대차의 경우 상가건물 임대차보호법 제10조의2·제11조를 적용한다.)'];
      },
      checks: ['갱신요구권 행사 기간(만료 6개월~2개월 전) 안내', '묵시적 갱신 시 통지 기간 확인']
    },
    {
      id: 'pet', label: '반려동물·훼손 책임', kinds: ['jeonse', 'wolse', 'villa'],
      clause: function (c) {
        return [c.other + '은 반려동물(종·마리 수: ______)을 사육하는 경우 퇴거 시까지 이로 인한 파손·악취·소음에 대한 복구·배상 책임을 부담한다. ' + c.owner + '의 사전 서면 동의 없는 추가 사육은 금지하며, 반려동물로 인한 공용부분 피해는 ' + c.other + '이 부담한다.'];
      },
      checks: ['반려동물 사육 가능 여부를 관리규약에서 확인', '퇴거 시 원상복구·청소 비용 기준 합의']
    },
    {
      id: 'facility', label: '시설·옵션 상태', kinds: ['jeonse', 'wolse', 'villa', 'sale', 'commercial'],
      clause: function (c) {
        return ['목적물에 부속된 시설·옵션(에어컨·냉장고·세탁기·보일러·정수기 등: ______)의 현황을 별첨 목록과 사진으로 확인한다. 계약 기간 중 자연 마모를 제외한 고장·파손의 수리 비용은 ' + c.other + '이 부담하되, 잔금일 현재 작동하지 않는 시설은 ' + c.owner + '이 수리한 후 인도한다.'];
      },
      checks: ['옵션 목록·상태를 사진으로 남기고 계약서에 첨부', '보일러·에어컨 작동 테스트']
    },
    {
      id: 'parking', label: '주차 배정', kinds: ['jeonse', 'wolse', 'villa', 'sale', 'commercial'],
      clause: function (c) {
        return ['주차 가능 대수(______대, 배정 방식: 고정·선착순)를 확인하고, ' + c.owner + '은 계약 기간 중 이를 보장한다. 공용 주차장의 관리 규정이 변경되거나 주차 구획이 축소되는 경우 ' + c.other + '에게 즉시 고지한다.'];
      },
      checks: ['실제 주차 가능 대수와 진입로 폭 확인', '주차비·방문 차량 규정 확인']
    },
    {
      id: 'returnDate', label: '보증금 반환일·지연이자', kinds: ['jeonse', 'wolse', 'villa', 'commercial'],
      clause: function (c) {
        return ['보증금 반환일은 ____년 __월 __일로 정한다. ' + c.owner + '의 귀책사유로 반환일을 경과한 경우, 경과일수에 대하여 보증금의 연 5%에 해당하는 지연이자를 가산하여 ' + c.other + '에게 지급한다. 반환은 ' + c.other + '의 퇴거 및 전출 신고와 동시에 이루어지는 것을 원칙으로 한다.'];
      },
      checks: ['반환일·반환 계좌를 계약서에 명시', '퇴거일과 전출·열쇠 인도 시점 합의']
    },
    {
      id: 'landUse', label: '용도지역·개발행위', kinds: ['land'],
      clause: function (c) {
        return [c.owner + '은 목적물의 지목·용도지역·지구단위계획 및 개발행위허가 가능 여부를 고지하고, 토지이용계획확인서를 계약 체결 전에 ' + c.other + '에게 제공한다. ' + c.other + '은 인허가 가능 여부를 관계 기관에 직접 확인하였으며, ' + c.owner + '의 고지 내용이 사실과 다른 경우 본 계약을 해지할 수 있다.'];
      },
      checks: ['토지이용계획확인서로 용도지역·행위제한 확인', '개발행위허가·농지전용 가능 여부를 관할청에 질의']
    },
    {
      id: 'landAccess', label: '진입로·경계', kinds: ['land'],
      clause: function (c) {
        return ['목적물에 공로로 통하는 진입로가 확보되어 있음을 확인한다(도로 종류: ______, 폭 ______m). 진입로 사용에 관한 권원(지역권·사용승낙)을 서면으로 확보하고, 경계는 지적도와 현장 측량 결과로 확인한다. 진입로·경계에 관한 분쟁이 확인될 경우 ' + c.other + '은 계약을 해지할 수 있다.'];
      },
      checks: ['지적도·임야도와 현장 경계 대조', '맹지 여부, 진입로 권원(지역권·사용승낙) 확인']
    }
  ];

  var COMMON_CHECKS = [
    '등기사항전부증명서(갑구·을구) 발급 — 소유자, 근저당·가압류·신탁등기 확인',
    '건축물대장 확인 — 위반건축물 표시, 불법 증축·용도변경 여부',
    '상대방 신분증·도장·계좌 명의 대조 (등기부상 소유자와 계약 당사자 일치)',
    '중개대상물 확인·설명서 작성·교부 (공인중개사법 제25조)',
    '계약서 특약란 기재 후 양 당사자 서명·날인, 계약금 영수증 발급',
    '잔금 계좌는 등기부상 소유자 명의 확인 — 타인 명의 요구는 거절'
  ];

  var tradeState = 'apt-jeonse';
  var selected = {};   // riskId -> true
  var customRisks = []; // [{id, label, clause?}]

  function currentTrade() {
    for (var i = 0; i < TRADES.length; i++) if (TRADES[i].id === tradeState) return TRADES[i];
    return TRADES[0];
  }
  function risksFor(kind) {
    return RISKS.filter(function (r) { return r.kinds.indexOf(kind) >= 0; });
  }

  function renderTrades() {
    var box = $('#tradeGroup');
    box.innerHTML = TRADES.map(function (t) {
      return '<button type="button" class="chip" role="radio" aria-checked="' + (t.id === tradeState) + '" data-trade="' + t.id + '">' +
        '<span class="chip-dot"></span>' + esc(t.label) + '</button>';
    }).join('');
    $$('.chip[data-trade]', box).forEach(function (b) {
      b.addEventListener('click', function () {
        tradeState = b.getAttribute('data-trade');
        renderTrades();
        renderRisks();
        renderContract();
      });
    });
  }

  function renderRisks() {
    var kind = currentTrade().kind;
    var list = risksFor(kind);
    var box = $('#riskGroup');
    box.innerHTML = list.map(function (r) {
      return '<button type="button" class="chip" aria-pressed="' + (!!selected[r.id]) + '" data-risk="' + r.id + '">' +
        '<span class="chip-dot"></span>' + esc(r.label) + '</button>';
    }).join('');
    $$('.chip[data-risk]', box).forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-risk');
        if (selected[id]) delete selected[id]; else selected[id] = true;
        renderRisks();
        renderContract();
      });
    });
    // 선택 유지 정리: 현재 거래 유형에 없는 항목 해제
    Object.keys(selected).forEach(function (id) {
      var still = list.some(function (r) { return r.id === id; });
      if (!still) delete selected[id];
    });
    renderCustom();
  }

  function renderCustom() {
    var box = $('#customChips');
    if (!box) return;
    box.innerHTML = customRisks.map(function (c) {
      return '<button type="button" class="chip custom" aria-pressed="true" data-custom="' + esc(c.id) + '">' +
        esc(c.label) + '<span class="chip-x" aria-hidden="true">×</span></button>';
    }).join('');
    $$('.chip[data-custom]', box).forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-custom');
        customRisks = customRisks.filter(function (c) { return c.id !== id; });
        renderCustom();
        renderContract();
      });
    });
  }

  function addCustomRisk() {
    var input = $('#riskKeyword');
    var label = (input.value || '').trim();
    if (!label) { toast('키워드를 입력해 주세요.'); return; }
    if (label.length > 40) label = label.slice(0, 40);
    if (customRisks.some(function (c) { return c.label === label; })) { toast('같은 항목이 이미 있습니다.'); return; }
    customRisks.push({ id: 'c' + Date.now(), label: label });
    input.value = '';
    renderCustom();
    renderContract();
  }

  function buildContract() {
    var trade = currentTrade();
    var c = { owner: trade.owner, other: trade.other, kind: trade.kind };
    var picked = risksFor(trade.kind).filter(function (r) { return selected[r.id]; });
    var clauses = [];
    var checks = COMMON_CHECKS.slice();

    clauses.push({ title: '기본 확인', body: trade.base });

    picked.forEach(function (r) {
      var body = r.clause(c)[0];
      clauses.push({ title: r.label, body: body });
      r.checks.forEach(function (t) { if (checks.indexOf(t) < 0) checks.push(t); });
    });

    customRisks.forEach(function (cu, i) {
      clauses.push({
        title: '기타: ' + cu.label,
        body: '“' + cu.label + '”에 관하여, ' + trade.owner + '은 계약 체결 전에 해당 사항을 ' + trade.other + '에게 구체적으로 고지하고, 그 내용을 본 계약서에 기재한다. 고지된 내용이 사실과 다르거나 ' + trade.owner + '의 귀책사유로 문제가 발생한 경우 ' + trade.owner + '이 그 책임을 부담하며, 중대한 하자가 확인된 경우 ' + trade.other + '은 계약을 해지할 수 있다.'
      });
      checks.push('직접 입력 항목 확인: ' + cu.label + ' (현장·서류로 사실관계 확인 후 기재)');
    });

    return { trade: trade, picked: picked, clauses: clauses, checks: checks, custom: customRisks.slice() };
  }

  function renderContract() {
    var data = buildContract();
    var hasAny = data.picked.length > 0 || data.custom.length > 0;

    var empty = $('#contractEmpty');
    var result = $('#contractResult');
    if (!hasAny) {
      empty.hidden = false;
      result.hidden = true;
      return;
    }
    empty.hidden = true;
    result.hidden = false;

    var head = '[특약사항 초안 · 만능중개사]\n' +
      '· 거래 유형: ' + data.trade.label + '\n' +
      '· 목적물: ______________________________\n' +
      '· 계약일: 20__년 __월 __일\n' +
      '· 작성: 스마트팜공인중개사사무소 (참고용 초안)\n\n' +
      '■ 특약사항\n\n';
    var body = data.clauses.map(function (cl, i) {
      return (i + 1) + ') [' + cl.title + ']\n' + cl.body;
    }).join('\n\n');
    var tail = '\n\n※ 위 특약은 참고용 초안입니다. 빈칸(______)을 실제 금액·기일·명칭으로 채우고, 계약 당사자 쌍방이 확인·날인한 뒤 효력이 발생합니다.';
    $('#clauseText').textContent = head + body + tail;

    var checkHead = '[계약 전 5분 필수 체크리스트 · ' + data.trade.label + ']\n\n';
    var checkBody = data.checks.map(function (t, i) { return (i + 1) + '. ' + t; }).join('\n');
    $('#checkText').textContent = checkHead + checkBody + '\n\n※ 계약 당일 다시 한 번 등기부·건축물대장을 재발급해 확인하세요.';

    $('#checkList').innerHTML = data.checks.map(function (t, i) {
      return '<li><span class="n">' + (i + 1) + '</span><span>' + esc(t) + '</span></li>';
    }).join('');

    $('#resultMeta').textContent = data.trade.label + ' · 위험 상황 ' + data.picked.length + '개' +
      (data.custom.length ? ' + 직접 입력 ' + data.custom.length + '개' : '') + ' 선택';
    $('#checkMeta').textContent = '총 ' + data.checks.length + '개 항목';
    $('#resultTitle').textContent = '특약 ' + data.clauses.length + '개 조항이 생성되었습니다';
  }

  /* =========================================================
     2. 임장 · 보증보험 진단
     ========================================================= */
  var SITE_ITEMS = [
    { id: 'sun', label: '일조·채광' },
    { id: 'leak', label: '누수·곰팡이' },
    { id: 'water', label: '수압·배수' },
    { id: 'park', label: '주차·진입로' },
    { id: 'noise', label: '소음(층간·도로)' },
    { id: 'cond', label: '결로·단열' },
    { id: 'fee', label: '관리비·충당금' },
    { id: 'heat', label: '난방·전기' },
    { id: 'market', label: '주변 시세 비교' },
    { id: 'common', label: '공용부 상태' }
  ];

  function renderSite() {
    $('#siteGrid').innerHTML = SITE_ITEMS.map(function (s) {
      return '<label class="site-item"><input type="checkbox" value="' + s.id + '" />' +
        '<span class="box"><svg><use href="#i-check"/></svg></span>' + esc(s.label) + '</label>';
    }).join('');
  }

  function tradeLabel(v) {
    return ({ jeonse: '전세', wolse: '월세', sale: '매매', commercial: '상가·상업용 임대' })[v] || v;
  }
  function kindLabel(v) {
    return ({ apt: '아파트', multi: '연립·다세대·빌라', house: '단독·다가구', officetel: '오피스텔(주거용)', nonres: '상가·토지·비주거' })[v] || v;
  }
  function isResidential(kind) { return kind !== 'nonres'; }

  function scoreFromRatio(ratio) {
    if (ratio == null) return 0;
    if (ratio <= 60) return 97;
    if (ratio <= 70) return 93;
    if (ratio <= 80) return 86;
    if (ratio <= 90) return 76;
    if (ratio <= 100) return 64;
    if (ratio <= 110) return 51;
    if (ratio <= 126) return 36;
    if (ratio <= 140) return 20;
    return 10;
  }
  function toneFromScore(s) { return s >= 75 ? 'ok' : (s >= 50 ? 'warn' : 'bad'); }

  function diagnose() {
    var name = ($('#rName').value || '').trim();
    var trade = $('#rTrade').value;
    var kind = $('#rKind').value;
    var dep = num($('#rDeposit'));
    var off = num($('#rOfficial'));
    var sen = num($('#rSenior'));
    var rent = num($('#rRent'));

    // validation
    var bad = false;
    [['#rDeposit', dep > 0], ['#rOfficial', off > 0]].forEach(function (pair) {
      var el = $(pair[0]);
      if (!pair[1]) { el.classList.add('invalid'); bad = true; } else el.classList.remove('invalid');
    });
    if (bad) { toast('보증금(또는 매매가)과 공시가격을 입력해 주세요.'); return; }

    var total = dep + sen;
    var ratio = (total / off) * 100;           // (보증금+선순위)/공시가
    var depRatio = (dep / off) * 100;          // 보증금/공시가
    var cap = off * 1.26;
    var headroom = cap - total;
    var score = scoreFromRatio(ratio);

    var hugEligible = (trade === 'jeonse') && isResidential(kind);
    var verdict, headline;
    var tone = toneFromScore(score);

    if (hugEligible) {
      if (ratio <= 80) { verdict = 'HUG 가입 요건 충족 (추정)'; headline = '공시가격 대비 담보 여력이 충분한 편입니다.'; }
      else if (ratio <= 100) { verdict = 'HUG 가입 요건 충족 (추정)'; headline = '가입 요건은 충족하지만, 경매 시 회수 여유가 크지 않은 구간입니다.'; }
      else if (ratio <= 126) { verdict = 'HUG 가입 가능 범위 (경계)'; headline = '가입은 가능하나 담보 여력이 빠듯합니다. 선순위 정리 조건이 필요합니다.'; }
      else { verdict = 'HUG 가입 곤란 가능성 높음'; headline = '공시가격 × 126%를 초과했습니다. 보증금 조정 없이는 가입이 어렵습니다.'; }
    } else {
      if (ratio <= 80) { verdict = '담보 여력 양호 (참고 진단)'; headline = '공시가격 대비 보증금 비중이 안정적인 편입니다.'; }
      else if (ratio <= 110) { verdict = '주의 필요 (참고 진단)'; headline = '공시가격 대비 보증금·채권 비중이 높습니다. 권리관계 확인이 필요합니다.'; }
      else { verdict = '위험 (참고 진단)'; headline = '공시가격을 크게 웃도는 수준입니다. 조건 조정이나 다른 물건 검토를 권합니다.'; }
    }

    var points = [];
    if (!name) points.push('물건 주소를 함께 적어 두면 고객에게 보낼 때 이해가 빠릅니다.');
    if (hugEligible) {
      if (ratio > 126) {
        points.push('(보증금 ' + won(dep) + '만 원 + 선순위 ' + won(sen) + '만 원) = ' + won(total) + '만 원으로, 허용선 ' + won(Math.round(cap)) + '만 원을 ' + won(Math.round(total - cap)) + '만 원 초과했습니다. 보증금을 ' + won(Math.max(0, Math.round(cap - sen))) + '만 원 이하로 낮추거나 선순위 채권을 먼저 말소해야 합니다.');
      } else {
        points.push('허용선(공시가격 126%)까지 ' + won(Math.round(headroom)) + '만 원의 여유가 있습니다. 다만 126%에 가까울수록 경매 시 회수 위험이 커집니다.');
      }
    }
    if (sen > 0) points.push('선순위 채권 ' + won(sen) + '만 원이 있습니다. 말소 시점과 말소 확인 후 잔금 지급 조건을 반드시 계약서에 넣으세요.');
    else points.push('선순위 채권이 0원으로 입력되었습니다. 등기부 을구에 근저당이 없는지 계약 당일 다시 확인하세요.');
    if (trade === 'wolse') points.push('월세는 HUG 전세보증금반환보증 대상이 아닙니다. 위 수치는 보증금 반환 위험을 보는 참고 지표로만 사용하세요.');
    if (trade === 'sale') points.push('매매는 보증보험 대신 담보 여력 지표로 봅니다. 매매가와 공시가격의 괴리, 잔금 시 말소 조건을 함께 확인하세요.');
    if (trade === 'commercial' || kind === 'nonres') points.push('상가·토지 등 비주거 물건은 HUG 전세보증금반환보증 대상이 아닙니다. 권리금·원상복구·용도 조건을 별도로 확인하세요.');
    if (kind === 'house') points.push('단독·다가구는 다른 임차인의 보증금이 선순위 채권에 포함되지 않습니다. 잔금 전 전입세대 열람으로 선순위 임차인을 직접 확인하세요.');
    if (kind === 'officetel') points.push('오피스텔은 주거용으로 사용해야 보증 대상이 되는 경우가 많습니다. 건축물대장상 용도와 실제 사용 형태를 확인하세요.');
    if (kind === 'multi') points.push('연립·다세대는 선순위 임차인 보증금과 근저당이 겹치는 경우가 많습니다. 등기부와 전입세대 열람을 함께 보세요.');
    if (ratio <= 80 && isResidential(kind)) points.push('시세 대비 보증금 비중이 낮아 상대적으로 안전한 구간입니다. 그래도 계약 당일 등기부 재확인은 필수입니다.');
    points.push('최종 가입 가능 여부는 HUG 심사 결과입니다. 보증금 한도·주택 유형·임대인 동의·세금 체납 여부를 함께 확인하세요.');

    var site = {};
    $$('#siteGrid input:checked').forEach(function (i) { site[i.value] = true; });

    return {
      name: name, trade: trade, kind: kind, dep: dep, off: off, sen: sen, rent: rent,
      total: total, ratio: ratio, depRatio: depRatio, cap: cap, headroom: headroom,
      score: score, hugEligible: hugEligible, verdict: verdict, tone: tone, headline: headline,
      points: points, site: site, date: todayStr()
    };
  }

  function barHTML(pct, max, tone, limitPct) {
    var w = clamp((pct / max) * 100, 0, 100);
    var lim = limitPct == null ? '' : '<span class="limit" style="left:' + clamp((limitPct / max) * 100, 0, 100) + '%"></span>';
    return '<div class="bar"><span class="fill" data-tone="' + tone + '" style="width:' + w + '%"></span>' + lim + '</div>';
  }

  function renderReport(d) {
    var max = Math.max(140, Math.ceil(Math.max(d.ratio, d.depRatio) / 20) * 20 + 20);
    var tone2 = d.ratio <= 100 ? 'ok' : (d.ratio <= 126 ? 'warn' : 'bad');

    // header
    var circ = 2 * Math.PI * 26;
    var fillLen = circ * (d.score / 100);
    var dialColor = d.tone === 'ok' ? '#34D399' : (d.tone === 'warn' ? '#F7C948' : '#F4785F');
    $('#diagHead').innerHTML =
      '<div class="k">1분 임장 · 보증보험 진단</div>' +
      '<h3>' + esc(d.name || '이름 없는 물건') + '</h3>' +
      '<div class="addr">' + esc(tradeLabel(d.trade)) + ' · ' + esc(kindLabel(d.kind)) + ' · 기준일 ' + d.date + '</div>' +
      '<div class="diag-verdict" data-tone="' + d.tone + '">' +
      '<div class="verdict-dial"><svg width="62" height="62" viewBox="0 0 62 62"><circle cx="31" cy="31" r="26" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="6"/>' +
      '<circle cx="31" cy="31" r="26" fill="none" stroke="' + dialColor + '" stroke-width="6" stroke-linecap="round" stroke-dasharray="' + fillLen.toFixed(1) + ' ' + circ.toFixed(1) + '"/></svg>' +
      '<span class="val">' + d.score + '</span></div>' +
      '<div><div class="vt">' + esc(d.verdict) + '</div><div class="vs">' + esc(d.headline) + '</div></div>' +
      '</div>';

    // metrics
    $('#metricList').innerHTML =
      '<div class="metric"><div class="metric-top"><span class="lbl">보증금 / 공시가격</span><span class="val">' + d.depRatio.toFixed(1) + '%</span></div>' +
      barHTML(d.depRatio, max, d.depRatio <= 100 ? 'ok' : (d.depRatio <= 126 ? 'warn' : 'bad'), 126) + '<span class="cap">회색 세로선이 HUG 기준선(126%)입니다.</span></div>' +
      '<div class="metric"><div class="metric-top"><span class="lbl">(보증금+선순위) / 공시가격</span><span class="val">' + d.ratio.toFixed(1) + '% <small>/ 126%</small></span></div>' +
      barHTML(d.ratio, max, tone2, 126) +
      '<span class="cap">' + won(d.dep) + '만 원 + ' + won(d.sen) + '만 원 = ' + won(d.total) + '만 원</span></div>' +
      '<div class="metric"><div class="metric-top"><span class="lbl">126% 기준 여유 / 초과</span><span class="val">' +
      (d.headroom >= 0 ? '여유 ' + won(Math.round(d.headroom)) + '만 원' : '초과 ' + won(Math.round(-d.headroom)) + '만 원') + '</span></div>' +
      '<span class="cap">공시가격 ' + won(d.off) + '만 원 × 126% = ' + won(Math.round(d.cap)) + '만 원</span></div>';

    // body
    $('#diagBody').innerHTML =
      '<h4>중개사가 확인할 점</h4><ul class="diag-points">' +
      d.points.slice(0, 6).map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>';

    // printable sheet
    var checked = SITE_ITEMS.filter(function (s) { return d.site[s.id]; });
    var unchecked = SITE_ITEMS.filter(function (s) { return !d.site[s.id]; });

    $('#reportSheet').innerHTML =
      '<div class="sheet-head"><div><div class="brandline">만능중개사 · 안전진단 리포트</div><h3>' + esc(d.name || '부동산 안전진단 리포트') + '</h3></div>' +
      '<div class="stamp">기준일 ' + d.date + '<br>만능중개사 1기 베타</div></div>' +
      '<h4>물건 개요</h4>' +
      '<table><tbody>' +
      '<tr><th>물건 / 주소</th><td>' + esc(d.name || '—') + '</td></tr>' +
      '<tr><th>거래 형태</th><td>' + esc(tradeLabel(d.trade)) + ' / ' + esc(kindLabel(d.kind)) + '</td></tr>' +
      '<tr><th>' + (d.trade === 'sale' ? '매매가' : '보증금') + '</th><td>' + won(d.dep) + '만 원' + (d.rent > 0 ? ' / 월세 ' + won(d.rent) + '만 원' : '') + '</td></tr>' +
      '<tr><th>공시가격</th><td>' + won(d.off) + '만 원</td></tr>' +
      '<tr><th>선순위 채권액</th><td>' + won(d.sen) + '만 원</td></tr>' +
      '</tbody></table>' +
      '<h4>보증보험 진단 (126% 룰)</h4>' +
      '<div class="s-verdict" data-tone="' + d.tone + '">' + esc(d.verdict) + ' · 안전도 ' + d.score + '점</div>' +
      '<table style="margin-top:8px"><tbody>' +
      '<tr><th>보증금 / 공시가격</th><td>' + d.depRatio.toFixed(1) + '%</td></tr>' +
      '<tr><th>(보증금+선순위) / 공시가격</th><td>' + d.ratio.toFixed(1) + '% (기준 126%)</td></tr>' +
      '<tr><th>공시가격 × 126%</th><td>' + won(Math.round(d.cap)) + '만 원</td></tr>' +
      '<tr><th>여유 / 초과</th><td>' + (d.headroom >= 0 ? '여유 ' + won(Math.round(d.headroom)) + '만 원' : '초과 ' + won(Math.round(-d.headroom)) + '만 원') + '</td></tr>' +
      '</tbody></table>' +
      '<h4>종합 의견</h4>' +
      '<ul class="s-list">' + d.points.slice(0, 5).map(function (p) { return '<li><span class="mk">·</span><span>' + esc(p) + '</span></li>'; }).join('') + '</ul>' +
      '<h4>현장 확인 항목</h4>' +
      '<ul class="s-list">' + checked.map(function (s) { return '<li><span class="mk">✓</span><span>' + esc(s.label) + ' 확인 완료</span></li>'; }).join('') +
      (checked.length ? '' : '<li><span class="mk off">–</span><span>현장 확인 항목이 아직 체크되지 않았습니다.</span></li>') +
      (unchecked.length ? '<li><span class="mk off">–</span><span>미확인: ' + unchecked.map(function (s) { return esc(s.label); }).join(', ') + '</span></li>' : '') +
      '</ul>' +
      '<div class="s-sign"><div>작성 · 확인<br><span class="nm">스마트팜공인중개사사무소 대표 박상준</span><br>공인중개사 · 대구지방법원 매수신청대리인 제12-24-9호</div><div style="text-align:right">경북 포항시 북구 칠성로 7-1, 201호<br>T. 010-3203-1347</div></div>' +
      '<div class="s-foot">본 리포트는 공개된 공시가격과 입력된 정보를 기준으로 한 참고 자료이며, 보증기관의 실제 심사 결과나 법률 판단을 대체하지 않습니다. 126% 룰은 HUG 전세보증금반환보증의 대표 심사 기준을 참고해 계산한 추정치입니다. 계약 전 등기사항전부증명서·건축물대장·전입세대 열람으로 권리관계를 다시 확인하시기 바랍니다.</div>';

    // plain text
    var txt = '[부동산 안전진단 리포트]\n' +
      '· 물건: ' + (d.name || '—') + '\n' +
      '· 거래: ' + tradeLabel(d.trade) + ' / ' + kindLabel(d.kind) + '\n' +
      '· ' + (d.trade === 'sale' ? '매매가' : '보증금') + ': ' + won(d.dep) + '만 원' + (d.rent > 0 ? ' (월세 ' + won(d.rent) + '만 원)' : '') + '\n' +
      '· 공시가격: ' + won(d.off) + '만 원\n' +
      '· 선순위 채권: ' + won(d.sen) + '만 원\n' +
      '· 판정: ' + d.verdict + ' (안전도 ' + d.score + '점)\n' +
      '· 보증금/공시가: ' + d.depRatio.toFixed(1) + '% · (보증금+선순위)/공시가: ' + d.ratio.toFixed(1) + '%\n' +
      '· 126% 기준: ' + (d.headroom >= 0 ? '여유 ' + won(Math.round(d.headroom)) + '만 원' : '초과 ' + won(Math.round(-d.headroom)) + '만 원') + '\n\n' +
      '[확인 포인트]\n' + d.points.slice(0, 5).map(function (p) { return '· ' + p; }).join('\n') + '\n\n' +
      '[현장 확인]\n' + (checked.length ? checked.map(function (s) { return '✓ ' + s.label; }).join('\n') : '· 아직 체크된 항목이 없습니다.') + '\n\n' +
      '작성: 스마트팜공인중개사사무소 대표 박상준 (공인중개사)\n' +
      '· 대구지방법원 매수신청대리인 제12-24-9호 · 경북 포항시 북구 칠성로 7-1, 201호 · 010-3203-1347\n' +
      '※ 참고 자료이며 보증기관 심사·법률 판단을 대체하지 않습니다.';
    $('#reportText').textContent = txt;

    $('#reportResult').hidden = false;
    $('#reportResult').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* =========================================================
     3. 매물 홍보 3종 생성
     ========================================================= */
  var promoVariant = 0;

  function pick(arr, i) { return arr[i % arr.length]; }

  function promoData() {
    var g = function (sel, fallback) {
      var v = ($(sel).value || '').trim();
      return v || fallback;
    };
    var name = g('#pName', '○○동 신축급 빌라 3층');
    var loc = g('#pLoc', '○○역 도보 5분, 초등학교 도보 6분');
    var area = g('#pArea', '전용 59㎡(17평) / 3층, 남향');
    var price = g('#pPrice', '전세 1억 5,000만 원');
    var p1 = g('#pPoint1', '올수리 마친 깔끔한 상태');
    var p2 = g('#pPoint2', '주차 1대 고정 배정');
    var p3 = g('#pPoint3', '즉시 입주 가능');
    var contact = g('#pContact', '○○공인중개사 (010-0000-0000)');
    var geo = guessGeo(loc);
    var isRent = /전세|월세|임대/.test(price);
    var label = name.indexOf(geo) === 0 ? name : geo + ' ' + name;
    return { name: name, label: label, loc: loc, area: area, price: price, p1: p1, p2: p2, p3: p3, contact: contact, geo: geo, isRent: isRent };
  }

  // 받침 유무에 맞춰 조사를 고릅니다: josa('상태','이라는','라는') -> '라는'
  function josa(word, withBatchim, withoutBatchim) {
    var w = String(word || '').trim();
    if (!w) return withoutBatchim;
    var c = w.charCodeAt(w.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return withoutBatchim;
    return (c - 0xAC00) % 28 === 0 ? withoutBatchim : withBatchim;
  }

  function guessGeo(loc) {
    var parts = String(loc || '').split(/[,\s]+/).filter(Boolean);
    var i, p;
    var isHangul = function (t) { return /^[가-힣]+$/.test(t); };
    for (i = 0; i < parts.length; i++) {
      p = parts[i].replace(/[()\[\]]/g, '');
      if (isHangul(p) && p.length >= 2 && p.length <= 7 && /(동|읍|면)$/.test(p)) return p;
    }
    for (i = 0; i < parts.length; i++) {
      p = parts[i].replace(/[()\[\]]/g, '');
      if (isHangul(p) && p.length >= 2 && p.length <= 7 && /역$/.test(p)) return p.replace(/역$/, '');
    }
    for (i = 0; i < parts.length; i++) {
      p = parts[i].replace(/[()\[\]]/g, '');
      if (isHangul(p) && p.length >= 2 && p.length <= 7 && /구$/.test(p)) return p;
    }
    for (i = 0; i < parts.length; i++) {
      p = parts[i].replace(/[()\[\]]/g, '');
      if (isHangul(p) && p.length >= 2 && p.length <= 7 && /시$/.test(p)) return p.replace(/시$/, '');
    }
    return '우리 동네';
  }

  function buildPromo(v) {
    var d = promoData();
    var hooks = ['"이 조건이면 바로 봐야 합니다"', '"주변에서 이 가격 찾기 어렵습니다"', '"사진만 봐도 이유가 보입니다"', '"여기 하나로 알아보신 분들 많습니다"'];
    var hook = pick(hooks, v);
    var targets = d.isRent
      ? ['신혼부부·사회초년생', '출퇴근이 중요한 직장인', '아이 학교 때문에 이사 오는 가족']
      : ['실거주로 갈아타려는 가정', '전세 대신 내 집을 준비하는 분', '오래 보유할 집을 찾는 분'];

    /* ---- ① blog ---- */
    var titles = [
      d.label + ', ' + d.price + ' — ' + d.p1,
      hook.replace(/\"/g, '') + ' : ' + d.label + ' ' + d.price,
      '[' + d.geo + '] ' + d.name + ' ' + d.price + ' · ' + d.p2 + '까지'
    ];
    var blog =
      '제목 후보\n' +
      '1) ' + titles[0] + '\n' +
      '2) ' + titles[1] + '\n' +
      '3) ' + titles[2] + '\n\n' +
      '──────────────────────────\n\n' +
      hook + '\n\n' +
      '안녕하세요. ' + d.geo + '에서 직접 발로 뛰며 중개하는 공인중개사입니다.\n' +
      '오늘은 ' + d.loc + '에 위치한 ' + d.name + josa(d.name, '을', '를') + ' 소개해 드립니다.\n' +
      '조건은 ' + d.price + '. ' + d.p1 + josa(d.p1, '이라는', '라는') + ' 점이 가장 먼저 눈에 들어오는 물건입니다.\n\n' +
      '■ 1. 위치 — ' + d.loc + '\n' +
      '생활 동선을 먼저 봤습니다. ' + d.loc + '이라 출퇴근과 장보기, 학교 이동이 한 번에 해결됩니다. ' +
      '지도를 켜고 직선거리만 보는 것보다, 실제로 걸어 보면 동선이 훨씬 짧게 느껴지는 위치입니다. ' +
      '주변에 편의점·마트·병원이 붙어 있어 저녁 시간에도 불편함이 적습니다.\n\n' +
      '■ 2. 구조 — ' + d.area + '\n' +
      '면적과 층수를 그대로 적어 두었습니다. ' + d.area + ' 구성은 수납과 채광에서 만족도가 갈리는 편인데, ' +
      '이 물건은 낮 시간에 직접 들어가 확인했습니다. 창을 열면 바람이 통하고, 여름철에도 환기가 되는 구조입니다.\n\n' +
      '■ 3. 이 집의 장점 3가지\n' +
      '① ' + d.p1 + '\n' +
      '② ' + d.p2 + '\n' +
      '③ ' + d.p3 + '\n\n' +
      '■ 4. 이런 분께 맞습니다\n' +
      targets.map(function (t) { return '· ' + t; }).join('\n') + '\n\n' +
      '■ 5. 계약 전에 확인하실 것\n' +
      '· 등기사항전부증명서로 근저당·가압류 여부 확인 (계약 전 열람 가능)\n' +
      '· 관리비와 장기수선충당금 금액\n' +
      '· 입주 가능일과 잔금 일정\n' +
      '· 옵션(에어컨·냉장고·세탁기 등) 포함 범위\n\n' +
      '■ 문의\n' +
      '궁금하신 점은 댓글이나 문자로 남겨 주세요. 가능한 시간에 바로 답변드리고, 원하시면 현장 안내도 도와드립니다.\n' +
      d.contact + '\n\n' +
      '※ 올린 사진과 정보는 실제 확인한 내용만 담았습니다. 계약 조건은 협의에 따라 달라질 수 있습니다.\n\n' +
      '#' + d.geo + '부동산 #' + d.geo + '매물 #' + d.geo + (d.isRent ? '전세' : '매매') + ' #' +
      (d.isRent ? '전세구하기' : '내집마련') + ' #부동산중개 #공인중개사 #매물추천 #이사준비 #신혼집 #' + d.geo + '이사';

    /* ---- ② shorts ---- */
    var rows = [
      { t: '0–3초', shot: '훅 (정면 클로즈업)', line: hook + ' ' + d.geo + ' ' + d.name + '! ' + d.price + '입니다.' },
      { t: '3–8초', shot: '입구 → 건물 외관', line: '위치는 ' + d.loc + '. 걸어서 확인해 봤습니다.' },
      { t: '8–15초', shot: '거실 팬 (창밖까지)', line: '첫 번째 장점, ' + d.p1 + '.' },
      { t: '15–22초', shot: '주방·욕실·수납', line: '두 번째, ' + d.p2 + '. 세 번째, ' + d.p3 + '.' },
      { t: '22–27초', shot: '면적·층 자막 + 주변 풍경', line: d.area + ', 조건은 ' + d.price + '.' },
      { t: '27–30초', shot: '인물 + 자막 CTA', line: '자세한 조건은 댓글 또는 문자로. ' + d.contact }
    ];
    var shorts = '[30초 쇼츠·릴스 대본] ' + d.name + '\n' +
      '형식: 세로 9:16 · 첫 3초에 자막 크게 · 위치 핀 고정 · 자막 필수\n\n' +
      rows.map(function (r) {
        return '[' + r.t + '] (' + r.shot + ')\n"' + r.line + '"';
      }).join('\n\n') +
      '\n\n[촬영 팁]\n· 첫 프레임은 밝은 창가에서, 얼굴 클로즈업으로 시작\n' +
      '· 자막은 화면 위 1/3에 2줄 이내, 숫자(가격·면적)는 크게\n' +
      '· 배경음악은 목소리보다 확실히 작게\n' +
      '· 마지막 1초는 연락처와 매물명을 화면에 고정';

    /* ---- ③ local ---- */
    var localIntro = [
      d.label + ' 나왔어요 🏠',
      '안녕하세요! ' + d.geo + '에서 ' + d.name + josa(d.name, '을', '를') + ' 소개합니다 🙌',
      d.geo + '에서 요즘 보기 힘든 조건, ' + d.name + ' 함께 볼까요? 🏡'
    ];
    var local =
      pick(localIntro, v) + '\n\n' +
      '📍 ' + d.loc + '\n' +
      '📐 ' + d.area + '\n' +
      '💰 ' + d.price + '\n\n' +
      '이런 점이 좋아요\n' +
      '· ' + d.p1 + '\n' +
      '· ' + d.p2 + '\n' +
      '· ' + d.p3 + '\n\n' +
      '관심 있으신 분은 편하게 문자 주세요. 시간 맞춰 바로 안내드립니다 🙂\n' +
      d.contact + '\n\n' +
      '#' + d.geo + '부동산 #' + d.geo + (d.isRent ? '전세' : '매매') + ' #' + d.geo + '이사 #' +
      (d.isRent ? '전세방' : '매매물건') + ' #' + d.geo + '원룸 #부동산';

    return { d: d, blog: blog, shorts: shorts, shortsRows: rows, local: local, titles: titles };
  }

  function renderPromo(v) {
    var out = buildPromo(v);
    $('#blogText').textContent = out.blog;
    $('#shortsText').textContent = out.shorts;
    $('#localText').textContent = out.local;
    $('#shortsTable').innerHTML = out.shortsRows.map(function (r) {
      return '<div class="script-row"><div class="tc">' + esc(r.t) + '</div>' +
        '<div class="sc"><div class="shot">' + esc(r.shot) + '</div><p>' + esc(r.line) + '</p></div></div>';
    }).join('');
    $('#blogMeta').textContent = out.d.geo + ' · ' + out.d.name + ' · ' + out.blog.length + '자';
    $('#shortsMeta').textContent = '총 30초 · 6컷';
    $('#localMeta').textContent = '당근·인스타 공용';
    $('#promoResult').hidden = false;
    $('#promoResult').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* =========================================================
     4. 1기 베타 신청
     ========================================================= */
  var INTERESTS = ['안전 특약 생성', '임장·보증보험 진단', '매물 홍보 3종', '전국 임장대행 매칭', '공동중개 리드 배정', '교육·강의'];
  var interests = {};
  var BETA_KEY = 'mannung.beta.v1';

  function renderInterests() {
    var box = $('#interestGroup');
    box.innerHTML = INTERESTS.map(function (t) {
      return '<button type="button" class="chip" aria-pressed="' + (!!interests[t]) + '" data-int="' + esc(t) + '">' +
        '<span class="chip-dot"></span>' + esc(t) + '</button>';
    }).join('');
    $$('.chip[data-int]', box).forEach(function (b) {
      b.addEventListener('click', function () {
        var t = b.getAttribute('data-int');
        if (interests[t]) delete interests[t]; else interests[t] = true;
        renderInterests();
      });
    });
  }

  function betaText(o) {
    return '[만능중개사 1기 베타 신청]\n' +
      '· 성함: ' + o.name + '\n' +
      '· 사무소/소속: ' + (o.office || '-') + '\n' +
      '· 연락처: ' + o.phone + '\n' +
      '· 활동 지역: ' + (o.region || '-') + '\n' +
      '· 관심 기능: ' + (o.interests.length ? o.interests.join(', ') : '미선택') + '\n' +
      '· 신청일: ' + todayStr() + '\n' +
      '(만능중개사 1기 무료 베타 · Pro 출시 시 평생 50% 우대 대상)';
  }

  function submitBeta(e) {
    if (e) e.preventDefault();
    var name = ($('#bName').value || '').trim();
    var office = ($('#bOffice').value || '').trim();
    var phone = ($('#bPhone').value || '').trim();
    var region = ($('#bRegion').value || '').trim();
    var ints = Object.keys(interests);

    var ok = true;
    if (!name) { $('#bName').classList.add('invalid'); ok = false; } else $('#bName').classList.remove('invalid');
    var digits = phone.replace(/[^0-9]/g, '');
    if (digits.length < 9) { $('#bPhone').classList.add('invalid'); ok = false; } else $('#bPhone').classList.remove('invalid');
    if (!ok) { toast('성함과 연락처를 확인해 주세요.'); return; }

    var o = { name: name, office: office, phone: phone, region: region, interests: ints };
    var text = betaText(o);
    $('#betaText').textContent = text;
    $('#betaSms').setAttribute('href', 'sms:01032031347?body=' + encodeURIComponent(text));
    $('#betaDone').hidden = false;
    try { localStorage.setItem(BETA_KEY, JSON.stringify({ o: o, at: new Date().toISOString() })); } catch (err) { }
    toast('신청 내용을 준비했습니다. 문자로 보내 주세요.');
    $('#betaDone').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function restoreBeta() {
    try {
      var raw = localStorage.getItem(BETA_KEY);
      if (!raw) return;
      var saved = JSON.parse(raw);
      if (!saved || !saved.o) return;
      var o = saved.o;
      $('#bName').value = o.name || '';
      $('#bOffice').value = o.office || '';
      $('#bPhone').value = o.phone || '';
      $('#bRegion').value = o.region || '';
      (o.interests || []).forEach(function (t) { interests[t] = true; });
      renderInterests();
      var text = betaText({ name: o.name, office: o.office, phone: o.phone, region: o.region, interests: o.interests || [] });
      $('#betaText').textContent = text;
      $('#betaSms').setAttribute('href', 'sms:01032031347?body=' + encodeURIComponent(text));
      $('#betaDone').hidden = false;
    } catch (e) { }
  }

  /* =========================================================
     init
     ========================================================= */
  function init() {
    // stats
    var st = $('#statRisks');
    if (st) st.textContent = String(RISKS.length);

    // 1. contract
    renderTrades();
    renderRisks();
    renderContract();
    $('#riskAdd').addEventListener('click', addCustomRisk);
    $('#riskKeyword').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); addCustomRisk(); }
    });

    // 2. report
    renderSite();
    $('#reportForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var d = diagnose();
      if (d) renderReport(d);
    });
    $('#rTrade').addEventListener('change', function () {
      var v = this.value;
      $('#rDepositLabel').textContent = v === 'sale' ? '매매가' : '보증금';
      if (v === 'commercial' || v === 'sale') $('#rKind').value = v === 'commercial' ? 'nonres' : $('#rKind').value;
      $('#rRent').closest('.field').style.opacity = v === 'wolse' ? '1' : '.55';
    });
    $('#printReport').addEventListener('click', function () { window.print(); });

    // 3. promo
    $('#promoForm').addEventListener('submit', function (e) {
      e.preventDefault();
      promoVariant = 0;
      renderPromo(promoVariant);
    });
    $('#promoRegen').addEventListener('click', function () {
      promoVariant += 1;
      renderPromo(promoVariant);
      toast('다른 표현으로 다시 만들었습니다.');
    });
    $('#promoCopyAll').addEventListener('click', function () {
      copyText(
        '[① 블로그]\n' + $('#blogText').textContent + '\n\n[② 쇼츠 대본]\n' + $('#shortsText').textContent + '\n\n[③ 당근·인스타]\n' + $('#localText').textContent,
        '3종 콘텐츠를 한 번에 복사했습니다.'
      );
    });

    // 4. beta
    renderInterests();
    $('#betaForm').addEventListener('submit', submitBeta);
    restoreBeta();

    // copy buttons
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-copy]');
      if (!b) return;
      var el = document.getElementById(b.getAttribute('data-copy'));
      if (!el) return;
      copyText(el.textContent, '복사했습니다. 붙여넣기 해보세요.');
    });

    // hash route
    syncViewFromHash();

    // pwa install
    var deferred = null;
    var installBtn = $('#installBtn');
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferred = e;
      if (installBtn) installBtn.hidden = false;
    });
    if (installBtn) {
      installBtn.addEventListener('click', function () {
        if (!deferred) { toast('브라우저 메뉴에서 “홈 화면에 추가”를 선택해 주세요.'); return; }
        deferred.prompt();
        deferred.userChoice.then(function () { installBtn.hidden = true; deferred = null; });
      });
    }

    // service worker (+ 새 버전이 제어권을 잡으면 한 번만 새로고침)
    if ('serviceWorker' in navigator) {
      var hadController = !!navigator.serviceWorker.controller;
      var reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (!hadController || reloading) return;
        reloading = true;
        location.reload();
      });
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').catch(function () { });
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
