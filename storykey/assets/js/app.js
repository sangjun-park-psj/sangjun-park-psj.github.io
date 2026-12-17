/* ==========================================================================
   STORYKEY (스토리키) — 시제품 동작 스크립트
   ========================================================================== */
(function () {
  "use strict";

  var S = window.STORY;
  var WORK = S.work;

  /* ---- 저장 키 ---- */
  var K = {
    signups: "storykey.signups.v1",
    font: "storykey.fontSize.v1",
    lead: "storykey.leading.v1",
    pct: "storykey.progress.v1."
  };

  /* ---- 접수처: 구글 설문지(formResponse) ----
     아래 entry 번호는 구글 설문지의 문항 ID입니다. 설문지를 고치면 이 값도 함께 갱신해야 합니다. */
  var FORM = {
    action: "https://docs.google.com/forms/d/e/1FAIpQLSeYWB4CMDX54zDymt_6lKHeQOaeJtxpbXlcEu3qqbKStZaV5Q/formResponse",
    viewform: "https://docs.google.com/forms/d/e/1FAIpQLSeYWB4CMDX54zDymt_6lKHeQOaeJtxpbXlcEu3qqbKStZaV5Q/viewform",
    entry: {
      nick: "entry.1106776014",
      email: "entry.561745579",
      interest: "entry.802661343",
      agree: "entry.720953241"
    },
    agreeValue: "동의합니다 (4화 공개·유료 전환 안내 수신)"
  };

  function read(key, fallback) {
    try {
      var v = localStorage.getItem(key);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  }
  function write(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  var state = {
    signups: read(K.signups, []),
    ep: 1
  };

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ======================================================================
     라우터
     ====================================================================== */
  var ROUTES = ["home", "novel", "webtoon", "shorts", "join"];

  function parseHash() {
    var h = (location.hash || "").replace(/^#\/?/, "");
    if (!h) return { name: "home", arg: null };
    var parts = h.split("/");
    var name = parts[0] || "home";
    if (ROUTES.indexOf(name) === -1) name = "home";
    return { name: name, arg: parts[1] || null };
  }

  function route() {
    var r = parseHash();
    var viewName = r.name === "join" ? "home" : r.name;

    $$(".view").forEach(function (v) {
      v.classList.toggle("on", v.id === "view-" + viewName);
    });
    $$("[data-route]").forEach(function (a) {
      a.classList.toggle("on", a.getAttribute("data-route") === r.name);
    });

    document.body.classList.toggle("reading", r.name === "novel");

    if (r.name === "novel") {
      var n = parseInt(r.arg, 10);
      if (!n || n < 1 || n > 4) n = 1;
      state.ep = n;
      renderNovel(n);
    }
    if (r.name === "webtoon") renderWebtoon();
    if (r.name === "shorts") resetShortsView();

    if (r.name === "join") {
      window.setTimeout(function () {
        var el = document.getElementById("join");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
    updateScrollProgress();
  }

  /* ======================================================================
     홈: 회차 카드 · 등장인물 · 게이지
     ====================================================================== */
  function renderHomeStatic() {
    $("#heroLogline").textContent = WORK.logline;

    var grid = $("#epGrid");
    var html = "";
    S.episodes.forEach(function (e) {
      html += '<a class="ep-card" href="#novel/' + e.no + '">' +
        '<span class="badge">무료</span>' +
        '<span class="no">' + String(e.no).padStart(2, "0") + "</span>" +
        "<h4>" + e.title + "</h4>" +
        '<span class="meta">' + e.tag + " · " + e.min + "분 · " + e.chars.toLocaleString() + "자</span>" +
        "</a>";
    });
    html += '<a class="ep-card locked" href="#join">' +
      '<span class="badge">예고</span><span class="no">04</span>' +
      "<h4>" + S.ep4.title + "</h4>" +
      '<span class="meta">1,000명 돌파 시 공개 · 소장 300원</span></a>';
    grid.innerHTML = html;

    var cast = $("#castGrid");
    cast.innerHTML = WORK.cast.map(function (c, i) {
      var cls = i === 1 ? "c" : (i === 3 ? "p" : "");
      return '<div class="cast-card"><div class="avatar ' + cls + '">' + c.name.charAt(0) + "</div>" +
        "<h4>" + c.name + "</h4>" +
        '<div class="role">' + c.role + "</div>" +
        "<p>" + c.desc + "</p></div>";
    }).join("");
  }

  function updateOwnerStats() {
    var el = $("#ownSignups");
    if (el) el.textContent = state.signups.length + "명";
  }

  /* ======================================================================
     회원 신청 — 구글 설문지로 실제 접수
     ====================================================================== */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function leadBody(d) {
    var body = new URLSearchParams();
    body.append(FORM.entry.nick, d.nick);
    body.append(FORM.entry.email, d.email);
    body.append(FORM.entry.interest, d.interest);
    body.append(FORM.entry.agree, FORM.agreeValue);
    return body.toString();
  }

  /* 숨은 iframe으로 전송 (fetch를 쓸 수 없거나 막힌 환경용) */
  function postViaIframe(body, done) {
    var name = "sk_sink_" + Date.now();
    var iframe = document.createElement("iframe");
    iframe.name = name;
    iframe.style.display = "none";

    var form = document.createElement("form");
    form.action = FORM.action;
    form.method = "POST";
    form.target = name;
    form.style.display = "none";
    body.split("&").forEach(function (pair) {
      var i = pair.indexOf("=");
      var k = decodeURIComponent(pair.slice(0, i).replace(/\+/g, " "));
      var v = decodeURIComponent(pair.slice(i + 1).replace(/\+/g, " "));
      var input = document.createElement("input");
      input.type = "hidden";
      input.name = k;
      input.value = v;
      form.appendChild(input);
    });

    var settled = false;
    function finish(okFlag) {
      if (settled) return;
      settled = true;
      done(okFlag);
    }
    iframe.addEventListener("load", function () { finish(true); });

    document.body.appendChild(iframe);
    document.body.appendChild(form);
    form.submit();
    window.setTimeout(function () { finish(false); }, 8000);
  }

  /* 접수처로 전송. done(true)면 전송 완료, done(false)면 확인 실패 */
  function sendLead(d, done) {
    var body = leadBody(d);
    if (window.fetch && window.URLSearchParams) {
      fetch(FORM.action, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
        body: body
      }).then(function () { done(true); }).catch(function () { postViaIframe(body, done); });
    } else {
      postViaIframe(body, done);
    }
  }

  function initForm() {
    var form = $("#joinForm");
    var ok = $("#formOk");
    var note = $("#formNote");
    var btn = form.querySelector('button[type="submit"]');

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var nick = $("#nick").value.trim();
      var email = $("#email").value.trim();
      var interest = ($("#interest") && $("#interest").value) || "전체";
      var agree = $("#agree").checked;

      if (nick.length < 1) { fail("닉네임을 입력해 주세요."); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { fail("이메일 주소를 확인해 주세요."); return; }
      if (!agree) { fail("안내 수신 동의에 체크해 주세요."); return; }

      var dup = state.signups.some(function (s) { return s.email.toLowerCase() === email.toLowerCase(); });
      if (dup) { fail("이미 신청된 이메일입니다. 4화 소식을 기다려 주세요."); return; }

      note.style.display = "none";
      btn.disabled = true;
      btn.textContent = "신청 중…";

      sendLead({ nick: nick, email: email, interest: interest }, function (sent) {
        btn.disabled = false;
        btn.textContent = "무료 알림 신청하기";

        if (!sent) {
          note.style.display = "block";
          fail("전송을 확인하지 못했습니다. 잠시 후 다시 신청해 주세요.");
          return;
        }

        state.signups.push({ nick: nick, email: email, interest: interest, at: new Date().toISOString() });
        write(K.signups, state.signups);
        updateOwnerStats();

        form.style.display = "none";
        ok.classList.add("on");
        ok.innerHTML = "<strong>" + esc(nick) + "</strong>님, 1기 무료 알림 신청이 접수되었습니다.<br>" +
          "4화가 공개되면 <strong>" + esc(email) + "</strong>으로 가장 먼저 알려드립니다.<br>" +
          "<span style='font-size:11.5px;color:#B9C0D2'>관심 콘텐츠: " + esc(interest) + " · 신청은 무료이며 결제 정보는 받지 않습니다. 수신은 언제든 철회하실 수 있습니다.</span>";
      });
    });

    function fail(msg) {
      note.style.display = "block";
      note.style.color = "#FF9AAA";
      note.textContent = msg;
    }
  }

  /* ======================================================================
     웹소설 뷰어
     ====================================================================== */
  function episodeByNo(n) {
    for (var i = 0; i < S.episodes.length; i++) if (S.episodes[i].no === n) return S.episodes[i];
    return null;
  }

  function renderEpList() {
    var box = $("#epList");
    var html = "";
    S.episodes.forEach(function (e) {
      html += '<a href="#novel/' + e.no + '" class="' + (e.no === state.ep ? "on" : "") + '">' +
        '<span class="n">' + e.no + "</span>" +
        '<span class="t">' + e.title + "<small>" + e.tag + " · " + e.min + "분</small></span></a>";
    });
    html += '<a href="#novel/4" class="' + (state.ep === 4 ? "on" : "") + '">' +
      '<span class="n">4</span><span class="t">' + S.ep4.title +
      "<small>4화 · 유료 전환 예정</small></span><span class='lock'>🔒</span></a>";
    box.innerHTML = html;
  }

  function paraHTML(p) {
    if (p.t === "d") {
      return '<p class="dlg"><span class="who">' + p.s + "</span>" + p.x + "</p>";
    }
    if (p.t === "c") return '<p class="cap">' + p.x + "</p>";
    return "<p>" + p.x + "</p>";
  }

  function renderNovel(n) {
    renderEpList();
    var art = $("#article");
    var ep = episodeByNo(n);

    if (ep) {
      $("#epNow").innerHTML = "<b>" + ep.no + "화</b> · " + ep.title;
      art.innerHTML =
        '<p class="kicker">EP.' + String(ep.no).padStart(2, "0") + " · " + ep.tag + "</p>" +
        "<h1>" + ep.title + "</h1>" +
        '<div class="byline">스토리키 오리지널 · ' + WORK.genre + ' · 약 ' + ep.min + '분 · ' + ep.chars.toLocaleString() + '자</div>' +
        '<div class="novel-body">' + ep.paras.map(paraHTML).join("") + "</div>" +
        '<div class="ep-foot">' +
        (ep.no > 1 ? '<a class="btn" href="#novel/' + (ep.no - 1) + '">← ' + (ep.no - 1) + "화</a>" : '<a class="btn" href="#home">작품 홈</a>') +
        (ep.no < 3 ? '<a class="btn btn-gold" href="#novel/' + (ep.no + 1) + '">' + (ep.no + 1) + "화 →</a>" : '<a class="btn btn-gold" href="#novel/4">4화 예고 →</a>') +
        "</div>" +
        lockCardHTML(false);
    } else {
      /* 4화: 잠금 카드 (관리자 모드에서만 전문 노출) */
      var isOwner = document.body.classList.contains("owner");
      $("#epNow").innerHTML = "<b>4화</b> · " + S.ep4.title + " (예고)";
      art.innerHTML =
        '<p class="kicker">EP.04 · 4화 예고</p>' +
        "<h1>" + S.ep4.title + "</h1>" +
        '<div class="byline">1기 무료 회원 1,000명 돌파 시 공개 · 소장 300원 / 화</div>' +
        lockCardHTML(isOwner) +
        '<div class="ep-foot"><a class="btn" href="#novel/3">← 3화</a><a class="btn btn-gold" href="#join">무료 알림 신청</a></div>';
    }

    /* 읽기 진행률 복원 */
    var saved = read(K.pct + n, 0);
    updateReadPct(saved);
    window.setTimeout(function () { updateReadPct(); }, 80);
    applyReaderPrefs();
  }

  function lockCardHTML(revealed) {
    return '<div class="lock-card' + (revealed ? " revealed" : "") + '" id="lockCard">' +
      '<div class="lock-top"><span class="k">NEXT · 4화</span></div>' +
      "<h3>문서고의 열쇠 — 4화는 유료 전환 후 공개됩니다</h3>" +
      "<p>무료 회원 <strong>1,000명</strong>을 돌파하면 4화부터 유료로 전환됩니다. " +
      "전환 이후에는 소장 <strong>300원 / 화</strong>, 또는 월정액 <strong>4,900원</strong>으로 전 회차를 보실 수 있습니다. " +
      "지금 <strong>1기 무료 알림</strong>을 신청하면 1~3화는 계속 무료, 전환 시 소장권 3매를 드립니다.</p>" +
      '<div class="teaser">' + S.ep4.teaser.map(function (p) { return p.t === "d" ? "“" + p.x + "”" : p.x; }).join(" ") + "</div>" +
      '<div class="reveal-tag">관리자 미리보기 모드 — 4화 예고 전문 표시 중</div>' +
      '<div style="margin-top:16px"><a class="btn btn-primary" href="#join">1기 무료 알림 신청</a> ' +
      '<a class="btn btn-ghost" href="#novel/1">1화 다시 읽기</a></div>' +
      "</div>";
  }

  /* 글자 크기 · 줄 간격 */
  function applyReaderPrefs() {
    var size = read(K.font, 18);
    var lead = read(K.lead, 1.95);
    document.documentElement.style.setProperty("--reader-size", size + "px");
    document.documentElement.style.setProperty("--reader-leading", lead);
  }

  function initReaderTools() {
    $("#fontUp").addEventListener("click", function () {
      var s = Math.min(26, read(K.font, 18) + 1); write(K.font, s); applyReaderPrefs();
    });
    $("#fontDown").addEventListener("click", function () {
      var s = Math.max(15, read(K.font, 18) - 1); write(K.font, s); applyReaderPrefs();
    });
    $("#fabTop").addEventListener("click", function () {
      var bar = document.querySelector(".reader-bar");
      if (bar) window.scrollTo({ top: bar.getBoundingClientRect().top + window.scrollY - 80, behavior: "smooth" });
    });
    $("#leadBtn").addEventListener("click", function () {
      var cur = read(K.lead, 1.95);
      var next = cur > 2.2 ? 1.65 : (cur > 1.85 ? 2.25 : 1.95);
      write(K.lead, next); applyReaderPrefs();
      this.textContent = next > 2.1 ? "줄간격 넓게" : "줄간격";
    });
  }

  function updateReadPct(force) {
    var art = $("#article");
    if (!art || !art.offsetHeight) return;
    var pct = typeof force === "number" ? force : Math.round(readProgress());
    $("#readPct").textContent = pct + "%";
    var fab = $("#fabPct");
    if (fab) fab.textContent = pct + "%";
  }

  function readProgress() {
    var art = $("#article");
    if (!art) return 0;
    var rect = art.getBoundingClientRect();
    var vh = window.innerHeight;
    var start = vh * 0.45;
    var total = art.offsetHeight - vh * 0.55;
    if (total <= 0) return 100;
    var scrolled = start - rect.top;
    return Math.max(0, Math.min(100, (scrolled / total) * 100));
  }

  /* ======================================================================
     웹툰
     ====================================================================== */
  var webtoonBuilt = false;
  function renderWebtoon() {
    if (webtoonBuilt) return;
    var box = $("#webtoonBody");
    var panels = S.webtoon.panels;
    var html = "";
    panels.forEach(function (p, i) {
      html += '<figure class="panel" data-i="' + i + '">' +
        '<div class="frame"><img src="' + p.img + '" alt="웹툰 1화 ' + (i + 1) + '컷" width="756" height="1344" decoding="async">' +
        '<div class="cap-tag">' + p.cap + "</div>";
      p.bubbles.forEach(function (b, j) {
        var cls = "bubble ";
        if (b.k === "mono") cls += "mono ";
        else if (b.k === "think") cls += "think ";
        else cls += "say ";
        if (b.s === "문상혁") cls += "villain ";
        cls += "b" + (j + 1);
        html += '<div class="' + cls + '">' +
          (b.s && b.k !== "mono" ? '<span class="nm">' + b.s + "</span>" : "") + b.x + "</div>";
      });
      html += "</div></figure>";
    });
    box.innerHTML = html;
    webtoonBuilt = true;

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) en.target.classList.add("in");
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.12 });
    $$(".panel", box).forEach(function (p) { io.observe(p); });
  }

  /* ======================================================================
     숏폼 플레이어
     ====================================================================== */
  var video, overlay, vPlay, vMute, vBar, vTime;

  function fmt(t) {
    t = Math.max(0, Math.floor(t || 0));
    return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
  }

  function resetShortsView() {
    if (!video) return;
    /* 화면에 들어올 때마다 처음 상태로 */
    if (!video.dataset.touched) return;
    video.pause();
    video.currentTime = 0;
    overlay.classList.remove("hide");
    vPlay.textContent = "▶";
  }

  function initShorts() {
    video = $("#shortVideo");
    overlay = $("#playOverlay");
    vPlay = $("#vPlay");
    vMute = $("#vMute");
    vBar = $("#vBar");
    vTime = $("#vTime");

    function toggle() {
      video.dataset.touched = "1";
      if (video.paused) {
        video.play().then(function () {
          overlay.classList.add("hide");
          vPlay.textContent = "❚❚";
        }).catch(function () { overlay.classList.remove("hide"); });
      } else {
        video.pause();
        overlay.classList.remove("hide");
        vPlay.textContent = "▶";
      }
    }
    overlay.addEventListener("click", toggle);
    vPlay.addEventListener("click", toggle);
    vMute.addEventListener("click", function () {
      video.muted = !video.muted;
      vMute.textContent = video.muted ? "🔇" : "🔊";
    });
    video.addEventListener("timeupdate", function () {
      var d = video.duration || 47;
      vBar.style.width = Math.min(100, (video.currentTime / d) * 100) + "%";
      vTime.textContent = fmt(video.currentTime) + " / " + fmt(d);
    });
    video.addEventListener("loadedmetadata", function () {
      $("#vDurFact").textContent = Math.round(video.duration) + "초 · 1화 파일럿";
      vTime.textContent = "0:00 / " + fmt(video.duration);
    });
    video.addEventListener("ended", function () {
      overlay.classList.remove("hide");
      vPlay.textContent = "▶";
    });
    video.addEventListener("play", function () {
      overlay.classList.add("hide");
      vPlay.textContent = "❚❚";
    });
  }

  /* ======================================================================
     스크롤 진행 · 패널 · 관리자
     ====================================================================== */
  function updateScrollProgress() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var p = h > 0 ? (window.scrollY / h) * 100 : 0;
    $("#scrollProgress").style.width = Math.max(0, Math.min(100, p)) + "%";
  }

  var scrollTimer;
  window.addEventListener("scroll", function () {
    updateScrollProgress();
    if ($("#view-novel").classList.contains("on")) {
      updateReadPct();
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(function () {
        write(K.pct + state.ep, Math.round(readProgress()));
      }, 400);
    }
  }, { passive: true });

  function initOwner() {
    var params = new URLSearchParams(location.search);
    if (params.get("owner") === "0615") {
      document.body.classList.add("owner");
    }

    $("#ownCsv").addEventListener("click", exportCsv);
    var link = $("#ownForm");
    if (link) link.href = FORM.viewform;
    $("#ownEp4").addEventListener("click", function () {
      location.hash = "#novel/4";
      window.setTimeout(function () {
        var c = $("#lockCard");
        if (c) c.classList.add("revealed");
      }, 120);
    });
  }

  function exportCsv() {
    if (!state.signups.length) {
      alert("이 기기에서 저장된 신청자가 없습니다. 실제 접수분은 '신청서 열기'의 응답 탭에서 확인할 수 있습니다.");
      return;
    }
    var rows = [["nick", "email", "interest", "applied_at"]].concat(
      state.signups.map(function (s) { return [s.nick, s.email, s.interest || "", s.at]; })
    );
    var csv = rows.map(function (r) {
      return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(",");
    }).join("\n");
    var blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "storykey-signups.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  /* ======================================================================
     시작
     ====================================================================== */
  function setTopbarH() {
    var bar = document.querySelector(".topbar");
    if (bar) document.documentElement.style.setProperty("--topbar-h", bar.offsetHeight + "px");
  }

  function init() {
    setTopbarH();
    window.addEventListener("resize", setTopbarH);
    renderHomeStatic();
    initForm();
    initReaderTools();
    initShorts();
    initOwner();
    applyReaderPrefs();
    updateOwnerStats();

    window.addEventListener("hashchange", route);
    route();

    if ("serviceWorker" in navigator && location.protocol !== "file:") {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
