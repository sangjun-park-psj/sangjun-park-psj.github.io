/* 10분 경매스쿨 — 앱 로직 (프레임워크 없음 · localStorage 전용 · 서버 전송 0건) */
(function () {
  "use strict";

  var A = window.ACADEMY || { brand: "10분 경매스쿨", instructor: "박쌤", lessonSeconds: 600 };
  var LEVELS = window.LEVELS;
  var LESSONS = window.LESSONS;
  var TOOLS = window.TOOLS;
  var SCENARIOS = window.SCENARIOS;
  var GLOSSARY = window.GLOSSARY;

  var LS_KEY = "auction_academy_v1";
  var TABS = ["home", "classroom", "tools", "quiz", "my"];
  var TOTAL_SEC = A.lessonSeconds || 600;
  var POSES = { main: "./assets/instructor_main.jpg", explain: "./assets/instructor_explaining.jpg", cheer: "./assets/instructor_cheering.jpg" };
  var LEVEL_ORDER = ["basic", "inter", "adv"];
  var LEVEL_KO = { basic: "기초", inter: "중급", adv: "심화" };

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function pads(n) { return (n < 10 ? "0" : "") + n; }
  function fmt(sec) { sec = Math.max(0, Math.floor(sec)); return pads(Math.floor(sec / 60)) + ":" + pads(sec % 60); }

  // 강의별 총 길이: 녹음 파일(audioUrl/videoUrl)이 있으면 실제 파일 길이(초), 없으면 기본 600초
  function lessonTotal(l) {
    if (l) {
      var m = l.videoUrl ? $("lpVideo") : (l.audioUrl ? $("lpAudio") : null);
      if (m && isFinite(m.duration) && m.duration > 0.5) return m.duration;
      if (l.audioDuration) return +l.audioDuration;
      if (l.videoDuration) return +l.videoDuration;
    }
    return TOTAL_SEC;
  }

  var TOOL_BY_ID = {};
  TOOLS.forEach(function (t) { TOOL_BY_ID[t.id] = t; });
  var LESSON_BY_ID = {};
  LESSONS.forEach(function (l) { LESSON_BY_ID[l.id] = l; });

  /* ---------------- state ---------------- */
  function defaultState() {
    return { done: {}, simDone: {}, name: "", streak: { count: 0, last: "" } };
  }
  var state = defaultState();
  try {
    var raw = localStorage.getItem(LS_KEY);
    if (raw) {
      var p = JSON.parse(raw);
      if (p && typeof p === "object") {
        state.done = p.done && typeof p.done === "object" ? p.done : {};
        state.simDone = p.simDone && typeof p.simDone === "object" ? p.simDone : {};
        state.name = typeof p.name === "string" ? p.name : "";
        state.streak = p.streak && typeof p.streak === "object" ? { count: +p.streak.count || 0, last: p.streak.last || "" } : { count: 0, last: "" };
      }
    }
  } catch (e) { state = defaultState(); }

  function save() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function todayStr(d) { d = d || new Date(); return d.getFullYear() + "-" + pads(d.getMonth() + 1) + "-" + pads(d.getDate()); }
  function yesterdayStr() { var d = new Date(); d.setDate(d.getDate() - 1); return todayStr(d); }
  function effectiveStreak() {
    var s = state.streak || {};
    if (!s.last) return 0;
    if (s.last === todayStr() || s.last === yesterdayStr()) return s.count || 0;
    return 0;
  }
  function touchStreak() {
    var t = todayStr();
    if (!state.streak) state.streak = { count: 0, last: "" };
    if (state.streak.last === t) return;
    if (state.streak.last === yesterdayStr()) state.streak.count = (state.streak.count || 0) + 1;
    else state.streak.count = 1;
    state.streak.last = t;
    save();
  }

  function doneCount() { return LESSONS.filter(function (l) { return !!state.done[l.id]; }).length; }
  function levelDone(lv) { return LESSONS.filter(function (l) { return l.level === lv && state.done[l.id]; }).length; }
  function perfectCount() { return LESSONS.filter(function (l) { return state.done[l.id] && state.done[l.id].score >= 3; }).length; }
  function nextLesson() { for (var i = 0; i < LESSONS.length; i++) { if (!state.done[LESSONS[i].id]) return LESSONS[i]; } return null; }
  function nextAfter(id) { var i = LESSONS.findIndex(function (l) { return l.id === id; }); return i >= 0 && i + 1 < LESSONS.length ? LESSONS[i + 1] : null; }

  function computeBadges() {
    var d = doneCount(), b = levelDone("basic"), it = levelDone("inter"), sim = Object.keys(state.simDone).length;
    return [
      { em: "🌱", name: "첫걸음", desc: "1강 완료", ok: d >= 1 },
      { em: "🎓", name: "기초반 수료", desc: "기초반 10강 완료", ok: b >= 10 },
      { em: "📈", name: "중급반 수료", desc: "중급반 10강 완료", ok: it >= 10 },
      { em: "👑", name: "마스터 수료", desc: "30강 완주", ok: d >= 30 },
      { em: "🧠", name: "퀴즈 달인", desc: "미니 퀴즈 만점 5강", ok: perfectCount() >= 5 },
      { em: "⚖️", name: "권리분석 정복", desc: "모의 권리분석 3개 완료", ok: sim >= 3 }
    ];
  }

  /* ---------------- toast ---------------- */
  var toastTimer = 0;
  function toast(msg) {
    var t = $("toast"); if (!t) return;
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2200);
  }

  /* ---------------- tabs ---------------- */
  var currentTab = "home";
  function tabFromHash() {
    var h = (location.hash || "").replace(/^#/, "").split("?")[0];
    return TABS.indexOf(h) >= 0 ? h : "home";
  }
  function showTab() {
    var tab = tabFromHash();
    currentTab = tab;
    var lm = $("lessonModal");
    if (lm && lm.classList.contains("open")) closeLesson(); // 해시 이동 시 강의 모달·음성 정리
    TABS.forEach(function (t) {
      var v = $("view-" + t); if (v) v.classList.toggle("active", t === tab);
    });
    document.querySelectorAll("[data-nav]").forEach(function (a) {
      a.classList.toggle("active", a.getAttribute("data-nav") === tab);
    });
    if (tab === "home") renderHome();
    if (tab === "classroom") renderClassroom();
    if (tab === "tools") renderTools();
    if (tab === "quiz") renderQuizTab();
    if (tab === "my") renderMy();
    /* #minicourse 해시는 홈 안의 「📩 5일 무료 미니코스」 섹션으로 바로 스크롤 */
    var rawHash = (location.hash || "").replace(/^#/, "").split("?")[0];
    if (rawHash === "minicourse" && tab === "home") {
      var mcEl = $("minicourse");
      if (mcEl) { try { mcEl.scrollIntoView({ behavior: "auto", block: "start" }); } catch (e) {} }
      else { try { window.scrollTo(0, 0); } catch (e) {} }
    } else { try { window.scrollTo(0, 0); } catch (e) {} }
  }
  window.addEventListener("hashchange", showTab);

  /* =========================================================
     HOME
     ========================================================= */
  function renderHome() {
    var done = doneCount();
    var pct = Math.round(done / LESSONS.length * 100);
    var C = 2 * Math.PI * 42;
    var fill = $("homeRingFill");
    if (fill) { fill.setAttribute("stroke-dasharray", C.toFixed(2)); fill.setAttribute("stroke-dashoffset", (C * (1 - done / LESSONS.length)).toFixed(2)); }
    $("homeRingPct").textContent = pct + "%";
    $("homeRingCnt").textContent = done + " / " + LESSONS.length + "강";
    $("homeDone").textContent = done + "강";
    $("homeStreak").textContent = effectiveStreak() + "일";
    var badges = computeBadges().filter(function (b) { return b.ok; }).length;
    $("homeBadges").textContent = badges + " / 6";

    var nx = nextLesson();
    if (done === 0) {
      $("homeProgTitle").textContent = "아직 첫 강의 전이에요!";
      $("homeProgDesc").textContent = "기초 1강부터 10분만 들어 보세요. 도장이 쾅 찍힙니다.";
    } else if (!nx) {
      $("homeProgTitle").textContent = "🎓 30강 완주! 경매 졸업을 축하합니다!";
      $("homeProgDesc").textContent = "수료증 탭에서 수료증을 저장·인쇄하고, 도구함 14종으로 실전을 시작하세요.";
    } else {
      $("homeProgTitle").textContent = "지금 " + done + "강 완료! 잘 가고 있어요 💪";
      $("homeProgDesc").textContent = "다음 강의: " + LEVEL_KO[nx.level] + " " + nx.no + "강 · " + nx.title;
    }

    // level cards
    $("homeLevels").innerHTML = LEVEL_ORDER.map(function (lv) {
      var L = LEVELS[lv], d = levelDone(lv), p = Math.round(d / 10 * 100);
      return '<button class="level-card" type="button" data-golevel="' + lv + '" style="--lv:' + L.color + ';--lv-soft:' + L.soft + '">' +
        '<span class="lv-badge">' + L.emoji + " " + L.name + " · 10강</span>" +
        '<h3>' + esc(L.title) + '</h3>' +
        '<p>' + esc(L.desc) + '</p>' +
        '<span class="level-foot"><span class="mini-bar"><i style="width:' + p + '%"></i></span><span class="cnt">' + d + ' / 10강</span></span>' +
        '</button>';
    }).join("");

    // tools strip
    $("homeTools").innerHTML = TOOLS.map(function (t) {
      return '<a class="tool-mini" href="' + esc(t.url) + '" target="_blank" rel="noopener">' +
        '<span class="tm-badge' + (t.paid ? " paid" : "") + '">' + (t.paid ? "유료 서비스" : "무료") + '</span>' +
        '<span class="tm-em" aria-hidden="true">' + t.emoji + '</span>' +
        '<b>' + esc(t.name) + '</b>' +
        '<span class="tm-short">' + esc(t.short) + '</span>' +
        '</a>';
    }).join("");

    renderToday();
  }

  // 오늘의 1문제
  var flatQuiz = [];
  LESSONS.forEach(function (l) { l.quiz.forEach(function (q, i) { flatQuiz.push({ lesson: l, q: q, i: i }); }); });
  var todayItem = null;
  function renderToday() {
    var now = new Date();
    var start = new Date(now.getFullYear(), 0, 0);
    var dayOfYear = Math.floor((now - start) / 86400000);
    todayItem = flatQuiz[dayOfYear % flatQuiz.length];
    $("todayQ").textContent = "Q. " + todayItem.q.q;
    $("todayFb").className = "tq-fb";
    $("todayFb").textContent = "";
    $("todayOpts").innerHTML = todayItem.q.o.map(function (o, j) {
      return '<button class="tq-opt" type="button" data-tq="' + j + '">' + String.fromCharCode(65 + j) + ". " + esc(o) + '</button>';
    }).join("");
  }
  $("todayOpts").addEventListener("click", function (ev) {
    var btn = ev.target.closest("[data-tq]"); if (!btn || !todayItem) return;
    var j = +btn.getAttribute("data-tq");
    if (btn.disabled) return;
    var q = todayItem.q;
    $("todayOpts").querySelectorAll(".tq-opt").forEach(function (b, k) {
      b.disabled = true;
      if (k === q.a) b.classList.add("correct");
    });
    if (j !== q.a) btn.classList.add("wrong");
    var fb = $("todayFb");
    fb.className = "tq-fb show " + (j === q.a ? "ok" : "no");
    fb.textContent = (j === q.a ? "✅ " + q.cheer + " " : "❌ 정답은 " + String.fromCharCode(65 + q.a) + ". ") + q.why + " — " + LEVEL_KO[todayItem.lesson.level] + " " + todayItem.lesson.no + "강";
  });

  $("homeLevels").addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-golevel]"); if (!b) return;
    setClsFilter(b.getAttribute("data-golevel"));
    location.hash = "#classroom";
  });
  $("heroStart").addEventListener("click", function () { openLesson("b1"); });
  $("homeContinue").addEventListener("click", function () { var nx = nextLesson(); if (nx) openLesson(nx.id); else { location.hash = "#my"; } });

  /* =========================================================
     CLASSROOM
     ========================================================= */
  var clsFilter = "all";
  function setClsFilter(v) {
    clsFilter = v;
    document.querySelectorAll("#clsFilter .chip").forEach(function (c) { c.classList.toggle("active", c.getAttribute("data-level") === v); });
    renderClassroom();
  }
  document.querySelectorAll("#clsFilter .chip").forEach(function (c) {
    c.addEventListener("click", function () { setClsFilter(c.getAttribute("data-level")); });
  });

  function renderClassroom() {
    var levels = clsFilter === "all" ? LEVEL_ORDER : [clsFilter];
    var html = "";
    levels.forEach(function (lv) {
      var L = LEVELS[lv];
      var list = LESSONS.filter(function (l) { return l.level === lv; });
      var d = levelDone(lv);
      html += '<section class="level-section" data-lv="' + lv + '">' +
        '<div class="level-head">' +
          '<span class="lv-badge" style="--lv:' + L.color + ';--lv-soft:' + L.soft + '">' + L.emoji + " " + L.name + '</span>' +
          '<h2>' + esc(L.title.split(" · ")[1] || L.name) + '</h2>' +
          '<span class="lv-tag">10강 · 100분 · 진행 ' + d + '/10</span>' +
          '<p>' + esc(L.desc) + '</p>' +
        '</div>' +
        '<div class="lesson-grid">' + list.map(function (l) { return lessonCardHtml(l); }).join("") + '</div>' +
      '</section>';
    });
    $("classroomSections").innerHTML = html;
  }

  function lessonCardHtml(l) {
    var L = LEVELS[l.level];
    var isDone = !!state.done[l.id];
    var t = l.tool ? TOOL_BY_ID[l.tool] : null;
    return '<button class="lesson-card' + (isDone ? " done" : "") + '" type="button" data-lesson="' + l.id + '" style="--lv:' + L.color + '">' +
      '<span class="lc-no">' + pads(l.no) + '</span>' +
      '<span class="lc-body">' +
        '<span class="lc-title">' + esc(l.title) + '</span>' +
        '<span class="lc-sub">' + esc(l.sub) + '</span>' +
        '<span class="lc-meta">' +
          '<span class="meta-tag">' + (l.audioUrl && l.audioDuration ? '🎧 ' + fmt(l.audioDuration) + ' 음성' : '⏱ 10분') + '</span>' +
          '<span class="meta-tag quiz">📝 퀴즈 ' + l.quiz.length + '</span>' +
          (t ? '<span class="meta-tag tool">' + t.emoji + " " + esc(t.name) + '</span>' : "") +
          (isDone ? '<span class="meta-tag done">✓ 완료</span>' : "") +
        '</span>' +
      '</span>' +
      '<span class="lc-check" aria-hidden="true">✓</span>' +
      '</button>';
  }

  $("classroomSections").addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-lesson]"); if (!b) return;
    openLesson(b.getAttribute("data-lesson"));
  });

  /* =========================================================
     LESSON PLAYER
     ========================================================= */
  var lp = { lesson: null, elapsed: 0, playing: false, timer: 0, speed: 1, answered: {}, score: 0, lineKey: "", doneShown: false, finishedToastShown: false };

  // 대사별 시작 시각(line.at)이 있으면 그 값을, 없으면 챕터 길이를 균등 분배합니다.
  function lineTimes(chap) {
    var ls = chap && chap.lines; if (!ls || !ls.length) return null;
    for (var i = 0; i < ls.length; i++) { if (typeof ls[i].at !== "number") return null; }
    return ls.map(function (x) { return x.at; });
  }
  function chapterAt(lesson, t) {
    var chs = lesson.chapters, ci = 0;
    for (var i = 0; i < chs.length; i++) { if (t >= chs[i].t) ci = i; }
    var total = lessonTotal(lesson);
    var start = chs[ci].t > 0 ? chs[ci].t : 0;
    var end = ci + 1 < chs.length ? chs[ci + 1].t : total;
    var lines = chs[ci].lines, n = lines.length;
    var li = 0, ls = start, le = end, times = lineTimes(chs[ci]);
    if (times) {
      for (var j = 0; j < n; j++) { if (t >= times[j]) li = j; }
      ls = times[li]; le = li + 1 < n ? times[li + 1] : end;
    } else {
      var span0 = end - start, per0 = span0 / n;
      li = Math.min(n - 1, Math.max(0, Math.floor((t - start) / per0)));
      ls = start + li * per0; le = start + (li + 1) * per0;
    }
    return { ci: ci, li: li, start: start, end: end, span: end - start, lineStart: ls, lineEnd: le, chap: chs[ci], line: lines[li] };
  }
  function lineWindow(info) {
    var per = info.span / info.chap.lines.length;
    return { per: per, start: info.lineStart, end: info.lineEnd };
  }
  function nextLineTime(info) {
    if (info.li >= info.chap.lines.length - 1) return info.end;
    return lineWindow(info).end;
  }
  function currentInfo() { return chapterAt(lp.lesson, Math.min(lessonTotal(lp.lesson) - 0.01, lp.elapsed)); }

  /* =========================================================
     VOICE · 박쌤 음성 낭독 (Web Speech API · 무료 · 서버 전송 0)
     · 기기의 한국어 TTS로 현재 대사를 읽어 줍니다(남성 목소리 우선, 없으면 기본 한국어 음성).
     · 강의에 lesson.audioUrl / lesson.videoUrl 이 생기면 TTS 대신 그 녹음 파일을 재생합니다.
     ========================================================= */
  var VOICE_KEY = "auction_academy_voice_v1";
  var synth = ("speechSynthesis" in window) ? window.speechSynthesis : null;
  var voice = {
    supported: !!(synth && typeof window.SpeechSynthesisUtterance === "function"),
    on: true, ko: null, voicesReady: false, failed: false,
    speaking: false, token: 0, guard: 0
  };
  try { if (localStorage.getItem(VOICE_KEY) === "0") voice.on = false; } catch (e) {}
  var VOICE_MALE = /(injoon|injun|hyunsu|hyun\s*su|gook|minho|jihun|jaewoo|\bmale\b|남성|남자)/i;
  var VOICE_FEMALE = /(female|여성|여자|yuna|sora|suji|seoyeon|jiyoung|nara|heami|sunhi|kyuri)/i;

  function pickKoreanVoice() {
    if (!synth) return null;
    var list = [];
    try { list = synth.getVoices() || []; } catch (e) { list = []; }
    var ko = list.filter(function (v) { return /^ko([-_]|$)/i.test(v.lang || ""); });
    if (!ko.length) return null;
    var i, nm;
    for (i = 0; i < ko.length; i++) { nm = ko[i].name || ""; if (VOICE_MALE.test(nm) && !VOICE_FEMALE.test(nm)) return ko[i]; }
    for (i = 0; i < ko.length; i++) { nm = ko[i].name || ""; if (/^ko[-_]KR$/i.test(ko[i].lang || "") && !VOICE_FEMALE.test(nm)) return ko[i]; }
    for (i = 0; i < ko.length; i++) { if (!VOICE_FEMALE.test(ko[i].name || "")) return ko[i]; }
    return ko[0];
  }
  function refreshVoices() {
    voice.ko = pickKoreanVoice();
    var list = [];
    try { list = synth ? (synth.getVoices() || []) : []; } catch (e) {}
    if (voice.ko || list.length) voice.voicesReady = true;
    updateVoiceBtns();
    updateVoiceNotice();
  }
  if (synth) {
    try { if (typeof synth.addEventListener === "function") synth.addEventListener("voiceschanged", refreshVoices); else synth.onvoiceschanged = refreshVoices; } catch (e) {}
    refreshVoices();
    setTimeout(refreshVoices, 400);
    setTimeout(function () { refreshVoices(); voice.voicesReady = true; updateVoiceNotice(); }, 1500);
  }

  function voiceRate() { return lp.speed === 1 ? 1.02 : lp.speed === 2 ? 1.25 : 1.6; }
  function mediaRate() { return lp.speed === 1 ? 1 : lp.speed === 2 ? 1.5 : 2; }
  function isInAppBrowser() { return /KAKAOTALK|Instagram|FBAN|FBAV|NAVER\(|Line\/|DaumApps|TikTok|; wv\)|WebView/i.test(navigator.userAgent || ""); }

  function cleanForSpeech(s) {
    return String(s == null ? "" : s)
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu, " ")
      .replace(/\s+/g, " ").trim();
  }
  function splitSpeech(text) {
    var s = cleanForSpeech(text);
    if (!s) return [];
    if (s.length <= 70) return [s];
    var parts = s.match(/[^.!?。？！]+[.!?。？！]*\s*/g) || [s];
    var out = [], cur = "";
    parts.forEach(function (p) {
      if (cur && (cur + p).length > 70) { out.push(cur.trim()); cur = p; }
      else cur += p;
    });
    if (cur.trim()) out.push(cur.trim());
    var final = [];
    out.forEach(function (p) {
      while (p.length > 90) { final.push(p.slice(0, 70).trim()); p = p.slice(70); }
      if (p.trim()) final.push(p.trim());
    });
    return final;
  }

  function cancelSpeech() {
    voice.token++;
    voice.speaking = false;
    if (voice.guard) { clearTimeout(voice.guard); voice.guard = 0; }
    if (synth) { try { synth.cancel(); } catch (e) {} }
  }

  function speakText(text, onEnd, onFail) {
    if (!voice.supported || !voice.on) return false;
    cancelSpeech();
    var token = voice.token;
    var chunks = splitSpeech(text);
    if (!chunks.length) return false;
    var finished = false, chars = 0;
    function finish(ok) {
      if (finished || token !== voice.token) return;
      finished = true;
      if (voice.guard) { clearTimeout(voice.guard); voice.guard = 0; }
      voice.speaking = false;
      if (ok) { if (onEnd) onEnd(); }
      else { voice.failed = true; updateVoiceNotice(); if (onFail) onFail(); }
    }
    chunks.forEach(function (c, i) {
      var u = new window.SpeechSynthesisUtterance(c);
      u.lang = "ko-KR";
      if (voice.ko) { try { u.voice = voice.ko; } catch (e) {} }
      u.rate = voiceRate(); u.pitch = 1; u.volume = 1;
      chars += c.length;
      if (i === chunks.length - 1) u.onend = function () { finish(true); };
      u.onerror = function (ev) {
        var err = (ev && ev.error) ? ev.error : "";
        if (err === "canceled" || err === "interrupted") return;
        finish(false);
      };
      try { synth.speak(u); } catch (e) { finish(false); }
    });
    voice.speaking = true;
    try { if (synth.paused) synth.resume(); } catch (e) {}
    // 일부 모바일 브라우저에서 onend가 누락될 때를 대비한 안전장치(문장 길이 기준)
    var est = Math.max(3000, (chars / (4.2 * voiceRate())) * 1000);
    voice.guard = setTimeout(function () { if (token === voice.token && voice.speaking) finish(true); }, est * 2.2 + 6000);
    return true;
  }

  function speakCurrentLine(advance) {
    var l = lp.lesson; if (!l) return false;
    if (!voice.supported || !voice.on) { updateVoiceNotice(); return false; }
    var info = currentInfo();
    var text = info.line && info.line.t ? info.line.t : "";
    return speakText(text,
      function () { if (advance !== false && lp.playing && voiceActive()) advanceAfterSpeech(); },
      function () { if (lp.playing) updatePlayer(false); }
    );
  }

  // 발화가 끝나면 다음 문장으로 넘어가 이어서 읽기 (박쌤 음성 낭독을 따라 타임라인 진행)
  function advanceAfterSpeech() {
    var l = lp.lesson; if (!l || !voiceActive()) return;
    var info = currentInfo();
    var nxt = nextLineTime(info);
    var total = lessonTotal(l);
    if (nxt >= total - 0.001) { lp.elapsed = total; endPlayback(); updatePlayer(false); return; }
    lp.elapsed = nxt + 0.001;
    updatePlayer(false);
    if (voiceActive()) speakCurrentLine(true);
  }

  function updateVoiceBtns() {
    var b = $("lpVoice"); if (!b) return;
    if (lp.lesson && hasMedia(lp.lesson)) {
      var m = activeMedia(), muted = !!(m && m.muted);
      b.textContent = muted ? "🔇 음소거" : "🔊 소리 ON";
      b.classList.toggle("off", muted);
      b.setAttribute("aria-pressed", muted ? "false" : "true");
      b.setAttribute("aria-label", "녹음 강의 소리 켜기·끄기");
      return;
    }
    b.textContent = voice.on ? "🔊 음성 ON" : "🔇 음소거";
    b.classList.toggle("off", !voice.on);
    b.setAttribute("aria-pressed", voice.on ? "true" : "false");
    b.setAttribute("aria-label", "음성 읽기 켜기·끄기");
  }
  function updateVoiceNotice() {
    var el = $("lpVoiceNotice"); if (!el) return;
    // 녹음 파일(audioUrl/videoUrl) 강의는 기기 TTS를 쓰지 않으므로 안내 문구를 숨깁니다.
    if (lp.lesson && hasMedia(lp.lesson)) { el.classList.remove("show"); return; }
    var show = !voice.supported || voice.failed || (voice.voicesReady && !voice.ko) || (isInAppBrowser() && !voice.ko);
    el.classList.toggle("show", !!show);
  }

  function hasMedia(l) { return !!(l && (l.audioUrl || l.videoUrl)); }
  function activeMedia() {
    var l = lp.lesson; if (!l) return null;
    if (l.videoUrl) return $("lpVideo");
    if (l.audioUrl) return $("lpAudio");
    return null;
  }
  function voiceActive() {
    return !!(lp.playing && lp.lesson && !hasMedia(lp.lesson) && voice.on && voice.supported && !voice.failed);
  }
  function setupMedia(l) {
    var v = $("lpVideo"), a = $("lpAudio"), pose = $("lpPose");
    if (v) { try { v.pause(); } catch (e) {} v.onended = null; v.ontimeupdate = null; v.hidden = true; v.removeAttribute("src"); try { v.load(); } catch (e) {} }
    if (a) { try { a.pause(); } catch (e) {} a.onended = null; a.ontimeupdate = null; a.muted = false; a.removeAttribute("src"); try { a.load(); } catch (e) {} }
    var useVideo = !!(l && l.videoUrl);
    if (useVideo && v) { v.hidden = false; v.muted = false; v.src = l.videoUrl; }
    else if (l && l.audioUrl && a) { a.src = l.audioUrl; }
    if (pose) pose.style.display = useVideo ? "none" : "";
    // 메타데이터가 도착하면 실제 파일 길이로 타임라인을 다시 맞춥니다.
    var mm = useVideo ? v : (l && l.audioUrl ? a : null);
    if (mm) {
      mm.addEventListener("loadedmetadata", function () {
        if (lp.lesson !== l) return;
        $("lpRange").max = Math.round(lessonTotal(l));
        updatePlayer(false);
      }, { once: true });
    }
  }
  function startMedia() {
    var m = activeMedia(); if (!m || !m.src) return;
    var total = lessonTotal(lp.lesson);
    try { m.currentTime = Math.min(lp.elapsed, total); } catch (e) {}
    try { m.playbackRate = mediaRate(); } catch (e) {}
    m.onended = function () { lp.elapsed = lessonTotal(lp.lesson); endPlayback(); updatePlayer(false); };
    m.ontimeupdate = function () { if (lp.playing) lp.elapsed = Math.min(lessonTotal(lp.lesson), m.currentTime || 0); };
    var pr = null; try { pr = m.play(); } catch (e) {}
    if (pr && pr.catch) pr.catch(function () { toast("녹음 파일을 재생하지 못했어요. ▶ 를 한 번 더 눌러 주세요."); });
  }
  function pauseMedia() { var m = activeMedia(); if (m) { try { m.pause(); } catch (e) {} } }
  function seekMedia(t) { var m = activeMedia(); if (m && m.src) { try { m.currentTime = Math.max(0, Math.min(lessonTotal(lp.lesson), t)); } catch (e) {} } }
  function stopMedia() { var m = activeMedia(); if (m) { try { m.pause(); m.currentTime = 0; } catch (e) {} } }

  function endPlayback() {
    var l = lp.lesson;
    stopTimer();
    cancelSpeech();
    if (l && hasMedia(l)) pauseMedia();
    updatePlayBtn();
    if (l && lp.elapsed >= lessonTotal(l) - 0.001 && !lp.finishedToastShown) {
      lp.finishedToastShown = true;
      toast("🎬 " + l.no + "강 강의 듣기 완료! 아래 3문항 퀴즈를 풀어 보세요");
    }
  }

  function openLesson(id) {
    var l = LESSON_BY_ID[id]; if (!l) return;
    stopTimer(); cancelSpeech();
    lp.lesson = l; lp.elapsed = 0; lp.playing = false; lp.speed = 1; lp.answered = {}; lp.score = 0; lp.lineKey = ""; lp.doneShown = false; lp.finishedToastShown = false;
    voice.failed = false;
    setupMedia(l);
    $("lpSpeed").textContent = "1×";

    var L = LEVELS[l.level];
    var badge = $("lpLevel");
    badge.textContent = L.emoji + " " + L.name + " " + l.no + "강 · " + (l.audioUrl ? fmt(lessonTotal(l)) + " 음성" : "10분");
    badge.style.setProperty("--lv", L.color);
    badge.style.setProperty("--lv-soft", L.soft);
    $("lpTitle").textContent = l.title;
    $("lpSub").textContent = l.sub + " — " + l.summary;

    // chapter pills
    $("lpChapStrip").innerHTML = l.chapters.map(function (c, i) {
      return '<button class="lp-chap-pill" type="button" data-chap="' + i + '">' + fmt(c.t) + " " + esc(c.title) + '</button>';
    }).join("");

    // tool panel
    var t = l.tool ? TOOL_BY_ID[l.tool] : null;
    if (t) {
      $("lpToolPanel").innerHTML = '<h4>🧰 이 강의와 함께 쓰는 도구</h4>' +
        '<a class="lp-tool-link" href="' + esc(t.url) + '" target="_blank" rel="noopener">' +
        '<span class="em">' + t.emoji + '</span><span><b>' + esc(t.name) + '</b><span>' + esc(t.short) + '</span></span><span class="go">열기 →</span></a>';
    } else {
      $("lpToolPanel").innerHTML = '<h4>🧰 이 강의와 함께 쓰는 도구</h4>' +
        '<a class="lp-tool-link" href="#tools" data-goto-tools="1"><span class="em">🧰</span><span><b>무료 도구함 14종</b><span>경매노다지·월천메이커·토지보상 판독기…</span></span><span class="go">열기 →</span></a>';
    }

    // quiz
    var qz = $("lpQuiz");
    qz.innerHTML = l.quiz.map(function (q, qi) {
      return '<div class="lp-quiz-q" data-qi="' + qi + '">' +
        '<p class="qq">Q' + (qi + 1) + ". " + esc(q.q) + '</p>' +
        q.o.map(function (o, oi) { return '<button class="lp-opt" type="button" data-qi="' + qi + '" data-oi="' + oi + '">' + String.fromCharCode(65 + oi) + ". " + esc(o) + '</button>'; }).join("") +
        '<div class="lp-fb" id="lpFb' + qi + '"></div>' +
        '</div>';
    }).join("");

    // done banner
    var banner = $("lpDoneBanner");
    if (state.done[l.id]) {
      banner.classList.add("show");
      $("lpDoneText").textContent = "이미 완료한 강의예요! (도장 ✓)";
      $("lpDoneSub").textContent = "지난 점수 " + (state.done[l.id].score || 0) + " / " + l.quiz.length + " · 복습해도 좋아요!";
    } else {
      banner.classList.remove("show");
    }
    var nl = nextAfter(l.id);
    $("lpNextLesson").textContent = nl ? "다음 강의: " + nl.title + " →" : "🎓 수료증 보러 가기";

    $("lpRange").max = Math.round(lessonTotal(l));
    $("lpRange").value = 0;
    updatePlayer(true);
    updateVoiceBtns(); updateVoiceNotice();

    var m = $("lessonModal");
    m.classList.add("open"); m.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    try { $("lpClose").focus({ preventScroll: true }); } catch (e) {}
  }

  function closeLesson() {
    stopTimer();
    cancelSpeech();
    stopMedia();
    updateVoiceBtns();
    var m = $("lessonModal");
    m.classList.remove("open"); m.setAttribute("aria-hidden", "true");
    if (!$("scModal").classList.contains("open")) document.body.style.overflow = "";
    renderAll();
  }

  function stopTimer() { if (lp.timer) { clearInterval(lp.timer); lp.timer = 0; } lp.playing = false; }

  function tick() {
    if (!lp.playing || !lp.lesson) return;
    if (hasMedia(lp.lesson)) {
      var m = activeMedia();
      var mt = lessonTotal(lp.lesson);
      if (m && m.src) lp.elapsed = Math.min(mt, m.currentTime || 0);
      if (lp.elapsed >= mt) { lp.elapsed = mt; endPlayback(); updatePlayer(false); return; }
      updatePlayer(false);
      return;
    }
    var total = lessonTotal(lp.lesson);
    if (voiceActive()) {
      // 음성 낭독 모드: 발화가 끝날 때까지 다음 문장으로 넘어가지 않고 대기
      var info0 = currentInfo();
      var edge = nextLineTime(info0);
      lp.elapsed = Math.min(lp.elapsed + 0.25 * lp.speed, edge - 0.002);
    } else {
      lp.elapsed += 0.25 * lp.speed;
    }
    if (lp.elapsed >= total) { lp.elapsed = total; endPlayback(); updatePlayer(false); return; }
    updatePlayer(false);
  }

  function togglePlay() {
    if (!lp.lesson) return;
    if (lp.playing) { pausePlayback(); return; }
    startPlayback();
  }
  function startPlayback() {
    var l = lp.lesson; if (!l) return;
    var total = lessonTotal(l);
    if (lp.elapsed >= total) { lp.elapsed = 0; lp.finishedToastShown = false; updatePlayer(false); }
    voice.failed = false; updateVoiceNotice();
    lp.playing = true; updatePlayBtn();
    if (hasMedia(l)) startMedia();
    else if (voice.on && voice.supported) speakCurrentLine(true);
    if (!lp.timer) lp.timer = setInterval(tick, 250);
  }
  function pausePlayback() {
    stopTimer();
    cancelSpeech();
    if (lp.lesson && hasMedia(lp.lesson)) pauseMedia();
    updatePlayBtn();
  }
  function updatePlayBtn() { $("lpPlay").textContent = lp.playing ? "⏸" : "▶"; $("lpPlay").setAttribute("aria-label", lp.playing ? "일시정지" : "재생"); }

  function toggleVoice() {
    // 녹음 파일(audioUrl/videoUrl) 강의: 기기 TTS 대신 오디오 소리만 켜고 끕니다.
    if (lp.lesson && hasMedia(lp.lesson)) {
      var m = activeMedia(); if (!m) return;
      m.muted = !m.muted;
      updateVoiceBtns();
      toast(m.muted ? "🔇 소리를 꼈어요" : "🔊 소리를 켰어요");
      return;
    }
    if (!voice.supported) { updateVoiceNotice(); toast("이 브라우저는 음성 읽기를 지원하지 않아요. Chrome/삼성 인터넷에서 열어 주세요."); return; }
    voice.on = !voice.on; voice.failed = false;
    try { localStorage.setItem(VOICE_KEY, voice.on ? "1" : "0"); } catch (e) {}
    updateVoiceBtns(); updateVoiceNotice();
    if (!voice.on) { cancelSpeech(); return; }
    refreshVoices();
    if (lp.lesson && !hasMedia(lp.lesson)) {
      if (lp.playing) speakCurrentLine(true);
      else toast("🔊 음성 켜짐 — ▶ 를 누르면 박쌤이 읽어 줍니다");
    }
  }

  function updatePlayer(force) {
    var l = lp.lesson; if (!l) return;
    var info = chapterAt(l, lp.elapsed);
    var key = info.ci + "-" + info.li;

    if (force || key !== lp.lineKey) {
      lp.lineKey = key;
      var line = info.line;
      $("lpLine").textContent = line.t;
      var poseSrc = POSES[line.p] || POSES.main;
      var poseImg = $("lpPose");
      if (poseImg.getAttribute("src") !== poseSrc) {
        poseImg.setAttribute("src", poseSrc);
        poseImg.classList.remove("pose-pop");
        void poseImg.offsetWidth;
        poseImg.classList.add("pose-pop");
      }
      $("lpChapTitle").textContent = fmt(info.chap.t) + " · " + info.chap.title;
      $("lpBullets").innerHTML = info.chap.bullets.map(function (b) { return "<li>" + esc(b) + "</li>"; }).join("");
    }

    $("lpRange").max = Math.round(lessonTotal(lp.lesson));
    $("lpRange").value = Math.round(lp.elapsed);
    $("lpTime").textContent = fmt(lp.elapsed) + " / " + fmt(lessonTotal(l));
    updatePlayBtn();
    var pills = $("lpChapStrip").querySelectorAll(".lp-chap-pill");
    pills.forEach(function (p, i) { p.classList.toggle("active", i === info.ci); });
    if (!lp.playing && Math.round(lp.elapsed) % 1 === 0) { /* noop */ }
  }

  $("lpPlay").addEventListener("click", togglePlay);
  $("lpRange").addEventListener("input", function () {
    lp.elapsed = +this.value;
    lp.finishedToastShown = false;
    if (hasMedia(lp.lesson)) seekMedia(lp.elapsed);
    updatePlayer(false);
  });
  $("lpRange").addEventListener("change", function () {
    var l = lp.lesson; if (!l) return;
    if (hasMedia(l)) { seekMedia(lp.elapsed); return; }
    if (lp.playing && voice.on && voice.supported && !voice.failed) speakCurrentLine(true);
  });
  $("lpNext").addEventListener("click", function () {
    var l = lp.lesson; if (!l) return;
    var info = currentInfo();
    var nxt = nextLineTime(info);
    var total = lessonTotal(l);
    if (nxt >= total - 0.001) { lp.elapsed = total; endPlayback(); updatePlayer(false); return; }
    lp.elapsed = nxt + 0.001;
    updatePlayer(false);
    if (hasMedia(l)) { seekMedia(lp.elapsed); }
    else if (voice.on && voice.supported) { speakCurrentLine(lp.playing); }
  });
  $("lpSpeed").addEventListener("click", function () {
    lp.speed = lp.speed === 1 ? 2 : lp.speed === 2 ? 5 : 1;
    this.textContent = lp.speed + "×";
    var m = activeMedia();
    if (m && m.src) { try { m.playbackRate = mediaRate(); } catch (e) {} }
    if (voiceActive()) speakCurrentLine(true); // 새 속도로 현재 문장부터 다시 읽기
  });
  $("lpChapStrip").addEventListener("click", function (ev) {
    var p = ev.target.closest("[data-chap]"); if (!p || !lp.lesson) return;
    var i = +p.getAttribute("data-chap");
    lp.elapsed = lp.lesson.chapters[i].t;
    lp.finishedToastShown = false;
    updatePlayer(false);
    if (hasMedia(lp.lesson)) { seekMedia(lp.elapsed); }
    else if (voice.on && voice.supported) { speakCurrentLine(lp.playing); }
  });
  if ($("lpVoice")) $("lpVoice").addEventListener("click", toggleVoice);

  // quiz answers (event delegation)
  $("lpQuiz").addEventListener("click", function (ev) {
    var btn = ev.target.closest(".lp-opt"); if (!btn || !lp.lesson) return;
    var qi = +btn.getAttribute("data-qi"), oi = +btn.getAttribute("data-oi");
    if (lp.answered[qi]) return;
    var q = lp.lesson.quiz[qi];
    lp.answered[qi] = true;
    var correct = oi === q.a;
    if (correct) lp.score++;

    var wrap = $("lpQuiz").querySelector('.lp-quiz-q[data-qi="' + qi + '"]');
    wrap.querySelectorAll(".lp-opt").forEach(function (b) {
      b.disabled = true;
      var k = +b.getAttribute("data-oi");
      if (k === q.a) b.classList.add("correct");
      if (k === oi && !correct) b.classList.add("wrong");
    });
    var fb = $("lpFb" + qi);
    fb.className = "lp-fb show " + (correct ? "ok" : "no");
    fb.textContent = correct ? ("✅ " + q.cheer + " " + q.why) : ("❌ 아쉬워요! 정답은 " + String.fromCharCode(65 + q.a) + " — " + q.why + " " + q.cheer);

    // cheering pose on correct
    if (correct) { var pi = $("lpPose"); pi.setAttribute("src", POSES.cheer); pi.classList.remove("pose-pop"); void pi.offsetWidth; pi.classList.add("pose-pop"); lp.lineKey = ""; }

    var answered = Object.keys(lp.answered).length;
    if (answered >= lp.lesson.quiz.length) finishLessonQuiz();
  });

  function finishLessonQuiz() {
    var l = lp.lesson; if (!l) return;
    var prev = state.done[l.id];
    var best = Math.max(lp.score, prev && prev.score ? prev.score : 0);
    state.done[l.id] = { score: best, at: Date.now() };
    touchStreak(); save();

    var banner = $("lpDoneBanner");
    banner.classList.add("show");
    $("lpDoneText").textContent = "오늘의 도장이 쾅! " + LEVEL_KO[l.level] + " " + l.no + "강 완료 (" + lp.score + "/" + l.quiz.length + ")";
    $("lpDoneSub").textContent = "진행률 " + doneCount() + "/30강 · 배지 " + computeBadges().filter(function (b) { return b.ok; }).length + "/6 · 오늘도 10분 해냈어요!";
    var pi = $("lpPose"); pi.setAttribute("src", POSES.cheer);
    toast("✅ " + l.no + "강 완료! 진행률이 저장되었습니다");
  }

  $("lpNextLesson").addEventListener("click", function () {
    if (!lp.lesson) return;
    var nl = nextAfter(lp.lesson.id);
    if (nl) openLesson(nl.id);
    else { closeLesson(); location.hash = "#my"; }
  });

  /* =========================================================
     TOOLS TAB
     ========================================================= */
  var toolFilter = "all";
  document.querySelectorAll("#toolFilter .chip").forEach(function (c) {
    c.addEventListener("click", function () {
      toolFilter = c.getAttribute("data-tlv");
      document.querySelectorAll("#toolFilter .chip").forEach(function (x) { x.classList.toggle("active", x === c); });
      renderTools();
    });
  });
  function renderTools() {
    var list = TOOLS.filter(function (t) { return toolFilter === "all" || t.levels.indexOf(toolFilter) >= 0; });
    $("toolsGrid").innerHTML = list.map(function (t) {
      var lvBadges = t.levels.map(function (lv) { return '<span class="meta-tag">' + (lv === "기초" ? "🌱 " : lv === "중급" ? "📈 " : "👑 ") + lv + ' 추천</span>'; }).join("");
      return '<article class="tool-card" data-tool="' + t.id + '">' +
        '<div class="tc-head"><div class="tc-em" aria-hidden="true">' + t.emoji + '</div>' +
        '<div style="min-width:0;"><h3 class="tc-name">' + esc(t.name) + '</h3><p class="tc-tag">' + esc(t.short) + '</p></div></div>' +
        '<div class="tc-badges"><span class="meta-tag ' + (t.paid ? "" : "tool") + '">' + (t.paid ? "💳 " : "✅ ") + esc(t.price) + '</span>' + lvBadges + '</div>' +
        '<div class="tc-tip">💡 ' + esc(t.tip) + '</div>' +
        '<div class="tc-foot"><span class="tc-open-note">' + (t.paid ? "유료 서비스(선택)" : "100% 무료") + '</span>' +
        '<a class="tc-link" href="' + esc(t.url) + '" target="_blank" rel="noopener">열기 →</a></div>' +
        '</article>';
    }).join("");
  }

  /* =========================================================
     QUIZ TAB (시나리오 + 용어사전)
     ========================================================= */
  var quizSub = "sim";
  document.querySelectorAll("#quizTabs .subtab").forEach(function (b) {
    b.addEventListener("click", function () {
      quizSub = b.getAttribute("data-sub");
      document.querySelectorAll("#quizTabs .subtab").forEach(function (x) { x.classList.toggle("active", x === b); });
      $("subSim").style.display = quizSub === "sim" ? "" : "none";
      $("subGloss").style.display = quizSub === "gloss" ? "" : "none";
      renderQuizTab();
    });
  });

  function renderQuizTab() {
    if (quizSub === "sim") renderSimGrid(); else renderGlossary();
  }

  function renderSimGrid() {
    $("simGrid").innerHTML = SCENARIOS.map(function (s) {
      var done = state.simDone[s.id];
      return '<button class="scenario-card" type="button" data-scenario="' + s.id + '">' +
        (done ? '<span class="sc-done">✓ 정복 ' + done + '/3</span>' : "") +
        '<span class="sc-case">' + esc(s.caseNo) + '</span>' +
        '<h3 class="sc-title">' + esc(s.title) + '</h3>' +
        '<p class="sc-desc">' + esc(s.desc) + '</p>' +
        '<span class="sc-foot"><span class="meta-tag quiz">📝 3단계 미션</span><span class="meta-tag">⚖️ 권리분석</span></span>' +
        '</button>';
    }).join("");
  }
  $("simGrid").addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-scenario]"); if (!b) return;
    openScenario(b.getAttribute("data-scenario"));
  });

  var glossBound = false;
  function renderGlossary() {
    var q = ($("glossSearch").value || "").trim().toLowerCase();
    var list = GLOSSARY.filter(function (g) { return !q || g.t.toLowerCase().indexOf(q) >= 0 || g.d.toLowerCase().indexOf(q) >= 0 || g.c.indexOf(q) >= 0; });
    $("glossGrid").innerHTML = list.length ? list.map(function (g) {
      return '<div class="gloss-card"><div class="gloss-term">' + esc(g.t) + '<span class="gloss-cat">' + esc(g.c) + '</span></div><p class="gloss-def">' + esc(g.d) + '</p></div>';
    }).join("") : '<div class="gloss-empty">🔍 “' + esc(q) + '” 검색 결과가 없어요. 다른 단어로 검색해 보세요.</div>';
    if (!glossBound) {
      glossBound = true;
      $("glossSearch").addEventListener("input", renderGlossary);
    }
  }

  /* ---------------- scenario modal ---------------- */
  var sc = { id: null, step: 0, score: 0, locked: false };
  function openScenario(id) {
    var s = SCENARIOS.find(function (x) { return x.id === id; }); if (!s) return;
    sc = { id: id, step: 0, score: 0, locked: false };
    $("scCase").textContent = s.caseNo;
    $("scTitle").textContent = s.title;
    renderScenarioStep();
    var m = $("scModal"); m.classList.add("open"); m.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    try { $("scClose").focus({ preventScroll: true }); } catch (e) {}
  }
  function closeScenario() {
    $("scModal").classList.remove("open"); $("scModal").setAttribute("aria-hidden", "true");
    if (!$("lessonModal").classList.contains("open")) document.body.style.overflow = "";
    renderAll();
  }

  function scenarioInfoHtml(s) {
    return '<div class="sc-casebox">' + s.info.map(function (r) { return '<div class="row"><b>' + esc(r[0]) + '</b><span>' + esc(r[1]) + '</span></div>'; }).join("") + '</div>';
  }

  function renderScenarioStep() {
    var s = SCENARIOS.find(function (x) { return x.id === sc.id; });
    var bar = $("scStepbar");
    bar.innerHTML = s.steps.map(function (_, i) { return '<div class="sc-dot' + (i <= sc.step ? " on" : "") + '"></div>'; }).join("");
    var st = s.steps[sc.step];
    $("scBody").innerHTML = (sc.step === 0 ? scenarioInfoHtml(s) : "") +
      '<div class="sc-q"><h3>STEP ' + (sc.step + 1) + ' / ' + s.steps.length + ' · ' + esc(st.q) + '</h3>' +
      st.o.map(function (o, oi) { return '<button class="lp-opt" type="button" data-sc-opt="' + oi + '">' + String.fromCharCode(65 + oi) + ". " + esc(o) + '</button>'; }).join("") +
      '<div class="sc-fb" id="scFb"></div>' +
      '<div class="sc-actions" id="scActions"></div></div>';
    sc.locked = false;
  }

  $("scBody").addEventListener("click", function (ev) {
    var s = SCENARIOS.find(function (x) { return x.id === sc.id; });
    var btn = ev.target.closest("[data-sc-opt]");
    if (btn && !sc.locked) {
      sc.locked = true;
      var oi = +btn.getAttribute("data-sc-opt");
      var st = s.steps[sc.step];
      var ok = oi === st.a;
      if (ok) sc.score++;
      $("scBody").querySelectorAll(".lp-opt").forEach(function (b) {
        b.disabled = true;
        var k = +b.getAttribute("data-sc-opt");
        if (k === st.a) b.classList.add("correct");
        if (k === oi && !ok) b.classList.add("wrong");
      });
      var fb = $("scFb");
      fb.className = "sc-fb show " + (ok ? "ok" : "no");
      fb.textContent = (ok ? "✅ " + st.cheer + " " : "❌ 정답은 " + String.fromCharCode(65 + st.a) + ". ") + st.why;
      var last = sc.step >= s.steps.length - 1;
      $("scActions").innerHTML = '<button class="btn btn-navy btn-sm" type="button" data-sc-next="1">' + (last ? "결과 보기 →" : "다음 단계 →") + '</button>';
      return;
    }
    var nx = ev.target.closest("[data-sc-next]");
    if (nx) {
      if (sc.step < s.steps.length - 1) { sc.step++; renderScenarioStep(); }
      else renderScenarioResult(s);
      return;
    }
    var retry = ev.target.closest("[data-sc-retry]");
    if (retry) { sc.step = 0; sc.score = 0; renderScenarioStep(); return; }
    var goLesson = ev.target.closest("[data-sc-lesson]");
    if (goLesson) { closeScenario(); openLesson(goLesson.getAttribute("data-sc-lesson")); return; }
  });

  function renderScenarioResult(s) {
    var prev = state.simDone[s.id] || 0;
    state.simDone[s.id] = Math.max(prev, sc.score);
    touchStreak(); save();
    $("scStepbar").innerHTML = s.steps.map(function () { return '<div class="sc-dot on"></div>'; }).join("");
    var t = s.tool ? TOOL_BY_ID[s.tool] : null;
    var react = sc.score === 3 ? "완벽해요! 박쌤이 안경을 번쩍 들어 올립니다 🤓✨" : sc.score === 2 ? "거의 다 왔어요! 한 끗 차이가 보증금 차이입니다 😄" : "괜찮아요! 틀려야 기억에 남죠. 해설을 읽고 한 번 더 도전! 💪";
    $("scBody").innerHTML = '<div class="sc-casebox">' + s.info.map(function (r) { return '<div class="row"><b>' + esc(r[0]) + '</b><span>' + esc(r[1]) + '</span></div>'; }).join("") + '</div>' +
      '<div class="sc-result">' +
      '<h3>⚖️ 결과: ' + sc.score + ' / ' + s.steps.length + ' 정답 — ' + esc(react) + '</h3>' +
      '<p>' + esc(s.result) + '</p>' +
      '<div class="sc-actions">' +
      '<button class="btn btn-gold btn-sm" type="button" data-sc-retry="1">↺ 다시 풀기</button>' +
      '<button class="btn btn-line btn-sm" type="button" data-sc-lesson="' + s.lesson + '">▶ 관련 강의 듣기</button>' +
      (t ? '<a class="btn btn-line btn-sm" href="' + esc(t.url) + '" target="_blank" rel="noopener">' + t.emoji + " " + esc(t.name) + ' 열기 →</a>' : "") +
      '</div></div>';
    toast("⚖️ 모의 권리분석 저장: " + sc.score + "/" + s.steps.length);
    renderAll();
  }

  /* =========================================================
     MY / CERTIFICATE
     ========================================================= */
  function renderMy() {
    var done = doneCount(), pct = Math.round(done / LESSONS.length * 100);
    var cards = '<div class="lvl-prog-card" style="--lv:#D4A84B"><div class="lvt">🏆 전체 진행률</div><div class="big">' + pct + '% <small>' + done + ' / 30강</small></div><div class="bar"><i style="width:' + pct + '%"></i></div></div>';
    LEVEL_ORDER.forEach(function (lv) {
      var L = LEVELS[lv], d = levelDone(lv), p = Math.round(d / 10 * 100);
      cards += '<div class="lvl-prog-card" style="--lv:' + L.color + '"><div class="lvt">' + L.emoji + " " + L.name + '</div><div class="big">' + d + ' <small>/ 10강</small></div><div class="bar"><i style="width:' + p + '%"></i></div></div>';
    });
    $("myLevels").innerHTML = cards;

    $("myBadges").innerHTML = computeBadges().map(function (b) {
      return '<div class="badge-card' + (b.ok ? "" : " locked") + '"><span class="badge-em">' + (b.ok ? b.em : "🔒") + '</span><span><b>' + esc(b.name) + (b.ok ? " ✓" : "") + '</b><span>' + esc(b.desc) + '</span></span></div>';
    }).join("");

    if ($("certName").value !== state.name) $("certName").value = state.name || "";
    drawCertificate();
    var hint = $("certHint");
    if (done >= 30) hint.textContent = "🎓 30강 완주! ‘수료증 PNG 저장’으로 소장하거나 인쇄하세요.";
    else if (done >= 10) hint.textContent = "🎓 수료증 발급 가능! 기초반을 넘어 중급·심화반까지 완주하면 더 높은 과정명의 수료증이 됩니다. (현재 " + done + "/30강)";
    else hint.textContent = "기초반 10강을 완료하면 정식 수료증이 발급됩니다. 지금은 미리보기예요. (현재 " + done + "/30강)";
  }

  $("certName").addEventListener("input", function () {
    state.name = this.value.slice(0, 16); save(); drawCertificate();
  });

  function certCourse() {
    var d = doneCount(), b = levelDone("basic"), it = levelDone("inter");
    if (d >= 30) return { title: "부동산 경매 마스터 과정", sub: "기초반 · 중급반 · 심화반 30강 완주", eligible: true };
    if (b >= 10 && it >= 10) return { title: "부동산 경매 실전 과정", sub: "기초반 · 중급반 20강 완주", eligible: true };
    if (b >= 10) return { title: "기초반 과정", sub: "기초반 10강 완주", eligible: true };
    return { title: "미리보기", sub: "기초반 10강 완료 시 정식 발급", eligible: false };
  }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  var certImg = null;
  function loadCertImage() {
    if (certImg) return;
    certImg = new Image();
    certImg.onload = function () { drawCertificate(); };
    certImg.src = "./assets/instructor_main.jpg";
  }

  function drawCertificate() {
    var cv = $("certCanvas"); if (!cv || !cv.getContext) return;
    var ctx = cv.getContext("2d");
    var W = cv.width, H = cv.height;
    var course = certCourse();

    // bg gradient
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#16294a"); g.addColorStop(.55, "#0f1b35"); g.addColorStop(1, "#0a1428");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // subtle glow
    var rg = ctx.createRadialGradient(W * .82, H * .12, 10, W * .82, H * .12, 420);
    rg.addColorStop(0, "rgba(235,203,122,.22)"); rg.addColorStop(1, "rgba(235,203,122,0)");
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);

    // borders
    ctx.strokeStyle = "rgba(235,203,122,.9)"; ctx.lineWidth = 4;
    rr(ctx, 26, 26, W - 52, H - 52, 26); ctx.stroke();
    ctx.strokeStyle = "rgba(235,203,122,.35)"; ctx.lineWidth = 1.5;
    rr(ctx, 40, 40, W - 80, H - 80, 18); ctx.stroke();

    // top brand
    ctx.textAlign = "center";
    ctx.fillStyle = "#EBCB7A";
    ctx.font = "800 22px 'Noto Sans KR','NanumGothic','Apple SD Gothic Neo',sans-serif";
    ctx.fillText("10분 경매스쿨  ·  10MIN AUCTION SCHOOL", W / 2, 100);

    // title
    ctx.fillStyle = "#FBF9F5";
    ctx.font = "900 68px 'Noto Sans KR','NanumGothic','Apple SD Gothic Neo',sans-serif";
    ctx.fillText("수 료 증", W / 2, 176);
    ctx.fillStyle = "#D4A84B";
    ctx.fillRect(W / 2 - 70, 198, 140, 3);

    // circular instructor avatar (bottom-left, signature-portrait style)
    var ax = 126, ay = 588, ar = 56;
    ctx.save();
    ctx.beginPath(); ctx.arc(ax, ay, ar, 0, Math.PI * 2); ctx.closePath(); ctx.clip();
    if (certImg && certImg.complete && certImg.naturalWidth) {
      // cover-crop: source 864x1152 → square around upper body
      var srcW = certImg.naturalWidth, srcH = certImg.naturalHeight;
      var sz = srcW; // square
      var sx = 0, sy = srcH * 0.08;
      ctx.drawImage(certImg, sx, sy, sz, sz, ax - ar, ay - ar, ar * 2, ar * 2);
    } else {
      ctx.fillStyle = "#f3ecdf"; ctx.fillRect(ax - ar, ay - ar, ar * 2, ar * 2);
    }
    ctx.restore();
    ctx.beginPath(); ctx.arc(ax, ay, ar, 0, Math.PI * 2); ctx.strokeStyle = "#D4A84B"; ctx.lineWidth = 4; ctx.stroke();

    // recipient
    var name = (state.name || "").trim() || "수강생";
    ctx.textAlign = "center";
    ctx.fillStyle = "#FBF9F5";
    ctx.font = "900 46px 'Noto Sans KR','NanumGothic','Apple SD Gothic Neo',sans-serif";
    ctx.fillText(name, W / 2, 312);
    ctx.fillStyle = "rgba(235,203,122,.85)";
    ctx.font = "700 17px 'Noto Sans KR','NanumGothic',sans-serif";
    ctx.fillText("성명", W / 2, 268);

    // body text
    ctx.fillStyle = "#dbe3f0";
    ctx.font = "500 21px 'Noto Sans KR','NanumGothic',sans-serif";
    var line1 = course.eligible ? "위 사람은 10분 경매스쿨의 아래 과정을 성실히 수료하였기에 이 증서를 드립니다." : "위 사람은 10분 경매스쿨에서 열심히 공부하고 있어요. 기초반 10강을 완료하면 정식 수료증이 발급됩니다.";
    ctx.fillText(line1, W / 2, 402);

    // course box
    ctx.fillStyle = "rgba(255,255,255,.06)";
    rr(ctx, 280, 432, W - 560, 86, 16); ctx.fill();
    ctx.strokeStyle = "rgba(235,203,122,.5)"; ctx.lineWidth = 1.5; rr(ctx, 280, 432, W - 560, 86, 16); ctx.stroke();
    ctx.fillStyle = "#EBCB7A";
    ctx.font = "900 32px 'Noto Sans KR','NanumGothic',sans-serif";
    ctx.fillText("「" + course.title + "」", W / 2, 474);
    ctx.fillStyle = "#b9c4d8";
    ctx.font = "600 17px 'Noto Sans KR','NanumGothic',sans-serif";
    ctx.fillText(course.sub + "  ·  현재 " + doneCount() + "/30강", W / 2, 502);

    // date
    var now = new Date();
    ctx.fillStyle = "#dbe3f0";
    ctx.font = "600 20px 'Noto Sans KR','NanumGothic',sans-serif";
    ctx.fillText(now.getFullYear() + "년 " + (now.getMonth() + 1) + "월 " + now.getDate() + "일", W / 2, 568);

    // signature
    ctx.fillStyle = "#FBF9F5";
    ctx.font = "900 22px 'Noto Sans KR','NanumGothic',sans-serif";
    ctx.fillText("10분 경매스쿨  ·  박쌤", W / 2, 610);
    ctx.fillStyle = "rgba(235,203,122,.75)";
    ctx.font = "600 14px 'Noto Sans KR','NanumGothic',sans-serif";
    ctx.fillText("@10min_auction  ·  하루 10분, 한 달이면 경매 졸업!", W / 2, 636);

    // gold seal (stamp)
    var sx2 = W - 130, sy2 = 592, sr = 48;
    ctx.save();
    ctx.translate(sx2, sy2); ctx.rotate(-0.12);
    ctx.beginPath(); ctx.arc(0, 0, sr, 0, Math.PI * 2); ctx.fillStyle = "rgba(212,168,75,.16)"; ctx.fill();
    ctx.strokeStyle = "#D4A84B"; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, sr - 7, 0, Math.PI * 2); ctx.strokeStyle = "rgba(212,168,75,.5)"; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = "#EBCB7A"; ctx.textAlign = "center";
    ctx.font = "900 22px 'Noto Sans KR','NanumGothic',sans-serif";
    ctx.fillText("10분", 0, 2);
    ctx.font = "900 14px 'Noto Sans KR','NanumGothic',sans-serif";
    ctx.fillText("경매스쿨", 0, 22);
    ctx.restore();

    // preview ribbon
    if (!course.eligible) {
      ctx.save();
      ctx.translate(W / 2, H / 2); ctx.rotate(-0.18);
      ctx.fillStyle = "rgba(235,203,122,.13)";
      ctx.fillRect(-230, -46, 460, 92);
      ctx.strokeStyle = "rgba(235,203,122,.7)"; ctx.lineWidth = 2; ctx.strokeRect(-230, -46, 460, 92);
      ctx.fillStyle = "rgba(235,203,122,.92)"; ctx.textAlign = "center";
      ctx.font = "900 44px 'Noto Sans KR','NanumGothic',sans-serif";
      ctx.fillText("미 리 보 기", 0, 15);
      ctx.restore();
    }
    ctx.textAlign = "left";
  }

  $("certDownload").addEventListener("click", function () {
    var cv = $("certCanvas");
    try {
      var url = cv.toDataURL("image/png");
      var a = document.createElement("a");
      var nm = (state.name || "수강생").replace(/[\\/:*?"<>|]/g, "");
      a.href = url; a.download = "10분경매스쿨_수료증_" + nm + ".png";
      document.body.appendChild(a); a.click(); a.remove();
      toast("🎓 수료증 PNG 파일로 저장을 시작했습니다");
    } catch (e) { toast("이 브라우저에서는 저장이 제한됩니다. 길게 눌러 이미지 저장을 시도해 주세요."); }
  });
  $("certPrint").addEventListener("click", function () { try { window.print(); } catch (e) {} });
  $("resetProgress").addEventListener("click", function () {
    if (!window.confirm("학습 기록을 모두 지울까요? (완료 도장·모의 권리분석 기록이 삭제됩니다)")) return;
    state = defaultState(); save(); renderAll(); toast("학습 기록을 초기화했습니다");
  });

  /* =========================================================
     📩 5일 무료 미니코스 — 명시적 사전동의 이메일 퍼널 (28회차 3번)
     · 저장: 이 브라우저 localStorage 전용 (외부 서버 자동 발송 미연동)
     · 동의 체크박스 기본값 해제 · 동의 없으면 신청 차단
     ========================================================= */
  var MC_KEY = "auction_academy_minicourse_v1";
  var MC_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function mcList() {
    try { var v = JSON.parse(localStorage.getItem(MC_KEY) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  function mcSave(list) { try { localStorage.setItem(MC_KEY, JSON.stringify(list)); } catch (e) {} }
  function mcPromptText(item, seq) {
    return "[10분 경매스쿨 · 5일 무료 미니코스 신청]\n· 이메일: " + item.email + "\n· 이름/닉네임: " + (item.name || "(미입력)") + "\n· 수신 동의: 네 (철회 언제든 가능 · 제3자 제공 없음)\n· 신청일: " + item.date + "\n· 신청 순번: " + seq + "명\n\n5일 경매 핵심 요약 무료 미니코스를 보내 주세요.";
  }
  function mcCountUpdate() {
    var c = $("mcCount"); if (c) c.textContent = "현재 신청 " + mcList().length + "명";
  }
  function mcResultHtml(item, seq) {
    var text = mcPromptText(item, seq);
    return '<div class="mc-ok"><p class="mc-ok-msg">✅ 신청 내용이 이 브라우저에 저장됐습니다. 아래 [대표님께 신청 보내기]를 누르면 전달됩니다.</p>' +
      '<div class="mc-actions"><a class="btn btn-gold btn-sm" id="mcPromptLink" href="prompt:' + encodeURIComponent(text) + '">📨 대표님께 신청 보내기</a>' +
      '<button class="btn btn-line btn-sm" type="button" data-mc-copy="' + esc(text) + '">📋 신청 내용 복사</button></div>' +
      '<pre class="mc-pre" aria-label="신청 내용">' + esc(text) + '</pre></div>';
  }
  function mcRenderSaved() {
    mcCountUpdate();
    var res = $("mcResult"); if (!res) return;
    var list = mcList();
    if (!list.length) { res.innerHTML = ""; return; }
    var last = list[list.length - 1];
    res.innerHTML = mcResultHtml(last, list.length);
  }
  function mcCopy(text) {
    return new Promise(function (resolve) {
      function legacy() {
        try {
          var ta = document.createElement("textarea");
          ta.value = text; ta.setAttribute("readonly", "");
          ta.style.position = "fixed"; ta.style.left = "-9999px"; ta.style.top = "0";
          document.body.appendChild(ta); ta.focus(); ta.select(); ta.setSelectionRange(0, text.length);
          var ok = document.execCommand("copy");
          document.body.removeChild(ta);
          resolve(ok);
        } catch (e) { resolve(false); }
      }
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { resolve(true); }, legacy);
        else legacy();
      } catch (e) { legacy(); }
    });
  }
  function onMcSubmit(ev) {
    if (!ev.target || ev.target.id !== "mcForm") return;
    ev.preventDefault();
    var email = ($("mcEmail").value || "").trim();
    var name = ($("mcName").value || "").replace(/\s+/g, " ").trim();
    var consent = $("mcConsent").checked;
    var err = $("mcErr");
    function fail(msg) { if (err) { err.textContent = msg; err.hidden = false; } toast(msg); return; }
    if (!email || !MC_EMAIL_RE.test(email)) return fail("이메일을 올바른 형식(name@example.com)으로 입력해 주세요.");
    if (!consent) return fail("이메일 수신 동의(필수)에 체크해 주세요. 동의 없이는 신청할 수 없습니다.");
    if (err) { err.hidden = true; err.textContent = ""; }
    var list = mcList();
    var item = { email: email, name: name, date: todayStr(), consent: true };
    list.push(item);
    mcSave(list);
    var res = $("mcResult");
    if (res) res.innerHTML = mcResultHtml(item, list.length);
    mcCountUpdate();
    try { ev.target.reset(); } catch (e) {}
    toast("5일 무료 미니코스 신청을 저장했어요 (" + list.length + "명).");
  }
  function mcGoto() {
    var lm = $("lessonModal");
    if (lm && lm.classList.contains("open")) closeLesson();
    if (location.hash !== "#minicourse") location.hash = "#minicourse";
    else { var el = $("minicourse"); if (el) { try { el.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) {} } }
  }
  var mcFormEl = $("mcForm");
  if (mcFormEl) mcFormEl.addEventListener("submit", onMcSubmit);

  /* =========================================================
     GLOBAL EVENTS · MODALS · INIT
     ========================================================= */
  document.addEventListener("click", function (ev) {
    if (ev.target.closest && ev.target.closest("[data-goto-minicourse]")) {
      ev.preventDefault();
      mcGoto();
      return;
    }
    var mcCopyBtn = ev.target.closest ? ev.target.closest("[data-mc-copy]") : null;
    if (mcCopyBtn) {
      mcCopy(String(mcCopyBtn.getAttribute("data-mc-copy") || "")).then(function (ok) { toast(ok ? "신청 내용을 복사했어요." : "복사 권한이 없어요. 길게 눌러 복사해 주세요."); });
      return;
    }
    var t = ev.target.closest("[data-close]");
    if (t) {
      var k = t.getAttribute("data-close");
      if (k === "lesson") closeLesson();
      if (k === "scenario") closeScenario();
      return;
    }
    if (ev.target.closest("[data-goto-tools]")) {
      ev.preventDefault();
      closeLesson();
      location.hash = "#tools";
    }
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Escape") return;
    if ($("scModal").classList.contains("open")) closeScenario();
    else if ($("lessonModal").classList.contains("open")) closeLesson();
  });

  $("topInstall").addEventListener("click", function () {
    if (window.PWAInstall && typeof window.PWAInstall.open === "function") window.PWAInstall.open();
    else toast("브라우저 메뉴에서 ‘홈 화면에 추가’를 눌러 앱처럼 설치할 수 있어요");
  });

  window.addEventListener("pagehide", function () { cancelSpeech(); stopMedia(); });

  function renderAll() {
    renderHome();
    if (currentTab === "classroom") renderClassroom();
    if (currentTab === "tools") renderTools();
    if (currentTab === "quiz") renderQuizTab();
    if (currentTab === "my") renderMy();
  }

  function init() {
    loadCertImage();
    if (document.fonts && document.fonts.ready) { try { document.fonts.ready.then(function () { drawCertificate(); }); } catch (e) {} }
    var h = (location.hash || "").replace(/^#/, "");
    if (TABS.indexOf(h) < 0 && h !== "minicourse") { try { history.replaceState(null, "", "#home"); } catch (e) {} }
    mcRenderSaved();
    showTab();
    if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).catch(function () {});
      });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  // 테스트/검증용 핸들 (읽기 전용 성격의 유틸)
  window.AuctionAcademy = {
    openLesson: openLesson, closeLesson: closeLesson,
    openScenario: openScenario, closeScenario: closeScenario,
    getState: function () { return JSON.parse(JSON.stringify(state)); },
    stats: function () { return { done: doneCount(), basic: levelDone("basic"), inter: levelDone("inter"), adv: levelDone("adv"), badges: computeBadges().filter(function (b) { return b.ok; }).length }; },
    voice: function () { return { supported: voice.supported, on: voice.on, ko: voice.ko ? voice.ko.name : null, speaking: voice.speaking, failed: voice.failed, rate: voiceRate() }; },
    player: function () { return { lesson: lp.lesson ? lp.lesson.id : null, elapsed: lp.elapsed, playing: lp.playing, speed: lp.speed, lineKey: lp.lineKey }; },
    lessons: LESSONS, tools: TOOLS, glossary: GLOSSARY, scenarios: SCENARIOS,
    minicourse: function () { return mcList(); }
  };
})();
