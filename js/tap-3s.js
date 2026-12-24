/* 팔레트 : PLAYGROUND — NO.30 3초 연타 챌린지 engine (window.PG_TAP_3S)
 * 3라운드 × 3.000초 · 누적 탭 수 · performance.now() 단조 시계 · 키보드 Space/Enter(반복 키 무시)
 * 3라운드 합계로 C~S+ 등급 · TOP 10(tap_3s, 총 탭 수 desc) */
(function () {
  "use strict";
  var root = document.getElementById("tap3sApp");
  if (!root) return;
  var D = window.PG_TAP_3S;
  if (!D) return;

  var LANGS = { ko: 1, en: 1, ja: 1, "zh-CN": 1, es: 1, fr: 1 };
  function detectSiteLang() {
    var q = null, saved = null;
    try { q = new URLSearchParams(location.search).get("lang"); } catch (e) {}
    try { saved = localStorage.getItem("pg_lang"); } catch (e) {}
    if (q && LANGS[q]) return q;
    if (saved && LANGS[saved]) return saved;
    return "ko";
  }
  var SITE_LANG = detectSiteLang();
  var L = SITE_LANG === "zh-CN" ? "zh" : SITE_LANG;
  var UI = (D.uiCopy && (D.uiCopy[L] || D.uiCopy.ko)) || {};
  function t(s, vars) {
    s = s == null ? "" : String(s);
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split("{" + k + "}").join(String(vars[k])); });
    return s;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '\"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function loadJSON(key) { try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function saveJSON(key, obj) { try { localStorage.setItem(key, JSON.stringify(obj)); } catch (e) {} }
  function fmtMs(ms) { return (Math.max(0, ms) / 1000).toFixed(3); }
  function kstDateKey() {
    var d = new Date(Date.now() + 9 * 3600 * 1000);
    return d.toISOString().slice(0, 10);
  }

  var best = loadJSON(D.bestKey);
  if (!best || typeof best !== "object" || Array.isArray(best)) best = null;
  var RUN = null;
  var timers = [];
  function later(fn, ms) { var id = setTimeout(fn, ms); timers.push(id); return id; }
  function clearTimers() { timers.forEach(function (id) { clearTimeout(id); }); timers = []; }

  function gradeFor(total) {
    for (var i = 0; i < D.grades.length; i++) if (total >= D.grades[i].min) return D.grades[i];
    return D.grades[D.grades.length - 1];
  }
  function gradeInfo(g) { return (g.i18n && (g.i18n[L] || g.i18n.ko)) || { label: g.key, summary: "", tip: "" }; }

  /* ---------- intro ---------- */
  function renderIntro() {
    clearTimers();
    RUN = null;
    var bestTxt = (best && best.total != null) ? t(UI.bestLine, { total: best.total, grade: best.grade || "" }) : UI.bestNone;
    var steps = [UI.howto1, UI.howto2, UI.howto3].map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
    root.innerHTML = '<div class="q-stage cg-intro tp-intro">' +
      '<div class="result-kicker">' + esc(UI.resultKicker) + '</div>' +
      '<h2 class="cg-title">' + esc(UI.title) + '</h2>' +
      '<p class="lead cg-lead">' + esc(UI.subtitle) + '</p>' +
      '<div class="quiz-badges cg-center"><span class="badge">' + esc(UI.category) + '</span>' +
        '<span class="badge gold">' + esc(UI.bestLabel) + ' ' + esc(bestTxt) + '</span></div>' +
      '<div class="tp-start-wrap"><button type="button" class="btn btn-primary" id="tpStart">' + esc(UI.startBtn) + '</button></div>' +
      '<div class="seq-howto"><b class="sch-howto-t">' + esc(UI.howtoTitle) + '</b><ul>' + steps + '</ul>' +
        '<p class="tp-intro-note">' + esc(UI.introNote) + '</p></div>' +
      '<p class="cg-note">' + esc(UI.disclaimerShort) + '</p>' +
      '</div>';
    document.getElementById("tpStart").addEventListener("click", function () { startRun(); });
  }

  /* ---------- run ---------- */
  function startRun() {
    clearTimers();
    RUN = { round: 1, totals: [], cur: 0, active: false, phase: "countdown", raf: 0, endAt: 0, t0: 0 };
    renderStage();
    startRound();
  }

  function renderStage() {
    root.innerHTML = '<div class="q-stage tp-stage">' +
      '<div class="cg-hud">' +
        '<div class="ct-pill" id="tpRound">' + esc(t(UI.roundPill, { i: RUN.round, n: D.rounds })) + '</div>' +
        '<div class="ct-pill" id="tpTaps">' + esc(t(UI.tapsPill, { n: RUN.cur })) + '</div>' +
      '</div>' +
      '<div class="tp-timer" id="tpTimer" role="timer" aria-label="' + esc(UI.timerAria) + '">' + fmtMs(D.roundMs) + '</div>' +
      '<button type="button" class="tp-pad" id="tpPad" aria-label="' + esc(UI.tapPadMain) + '">' +
        '<span class="tp-pad-main" id="tpPadMain">' + esc(UI.readyText) + '</span>' +
        '<span class="tp-pad-sub" id="tpPadSub">' + esc(UI.tapPadSub) + '</span>' +
      '</button>' +
      '<p class="tp-status" id="tpStatus" role="status"></p>' +
      '</div>';
    var pad = document.getElementById("tpPad");
    pad.addEventListener("pointerdown", function (e) {
      if (e && e.preventDefault) e.preventDefault();
      countTap();
    });
    document.getElementById("tpTimer").textContent = fmtMs(D.roundMs);
  }

  function startRound() {
    RUN.cur = 0;
    RUN.active = false;
    RUN.phase = "countdown";
    var pad = document.getElementById("tpPad");
    var main = document.getElementById("tpPadMain");
    var sub = document.getElementById("tpPadSub");
    var status = document.getElementById("tpStatus");
    var tapsEl = document.getElementById("tpTaps");
    if (tapsEl) tapsEl.textContent = t(UI.tapsPill, { n: 0 });
    if (pad) pad.classList.remove("is-live");
    if (status) status.textContent = UI.readyText;
    if (sub) sub.textContent = t(UI.roundPill, { i: RUN.round, n: D.rounds });
    var seq = ["3", "2", "1"];
    var step = D.countdownStepMs || 600;
    seq.forEach(function (label, i) {
      later(function () {
        if (!RUN || RUN.phase !== "countdown") return;
        if (main) main.textContent = label;
      }, i * step);
    });
    later(function () { beginPlay(); }, seq.length * step);
  }

  function beginPlay() {
    if (!RUN) return;
    RUN.phase = "play";
    RUN.active = true;
    RUN.t0 = performance.now();
    RUN.endAt = RUN.t0 + D.roundMs;
    var pad = document.getElementById("tpPad");
    var main = document.getElementById("tpPadMain");
    var sub = document.getElementById("tpPadSub");
    var status = document.getElementById("tpStatus");
    if (pad) pad.classList.add("is-live");
    if (main) main.textContent = UI.tapPadMain;
    if (sub) sub.textContent = UI.tapPadSub;
    if (status) status.textContent = UI.goText;
    tick();
  }

  function tick() {
    if (!RUN || !RUN.active) return;
    var now = performance.now();
    var left = RUN.endAt - now;
    var timerEl = document.getElementById("tpTimer");
    if (timerEl) timerEl.textContent = fmtMs(left);
    if (left <= 0) { endRound(); return; }
    RUN.raf = requestAnimationFrame(tick);
  }

  function countTap() {
    if (!RUN || !RUN.active) return;
    RUN.cur += 1;
    var tapsEl = document.getElementById("tpTaps");
    if (tapsEl) tapsEl.textContent = t(UI.tapsPill, { n: RUN.cur });
    var pad = document.getElementById("tpPad");
    if (pad) {
      pad.classList.remove("is-hit");
      void pad.offsetWidth;
      pad.classList.add("is-hit");
    }
  }

  function endRound() {
    if (!RUN || !RUN.active) return;
    RUN.active = false;
    RUN.phase = "roundover";
    if (RUN.raf) cancelAnimationFrame(RUN.raf);
    RUN.totals.push(RUN.cur);
    var timerEl = document.getElementById("tpTimer");
    if (timerEl) timerEl.textContent = fmtMs(0);
    var pad = document.getElementById("tpPad");
    var main = document.getElementById("tpPadMain");
    var sub = document.getElementById("tpPadSub");
    var status = document.getElementById("tpStatus");
    if (pad) pad.classList.remove("is-live", "is-hit");
    if (main) main.textContent = String(RUN.cur);
    if (sub) sub.textContent = "";
    if (status) status.textContent = t(UI.roundOverText, { i: RUN.round, n: RUN.cur });
    if (RUN.round < D.rounds) {
      later(function () {
        if (!RUN) return;
        RUN.round += 1;
        renderStage();
        startRound();
      }, 1000);
    } else {
      later(function () { finishRun(); }, 1000);
    }
  }

  /* ---------- result ---------- */
  function finishRun() {
    if (!RUN) return;
    var totals = RUN.totals.slice();
    var total = totals.reduce(function (a, b) { return a + b; }, 0);
    var bestRound = Math.max.apply(null, totals);
    var secs = (D.rounds * D.roundMs) / 1000;
    var rate = (total / secs).toFixed(1);
    var g = gradeFor(total);
    var gi = gradeInfo(g);
    var code = "TAP3-" + total + "-" + g.key;
    var isBest = false;
    if (!best || total > Number(best.total || 0)) {
      isBest = true;
      best = { total: total, grade: g.key, bestRound: bestRound, date: kstDateKey() };
      saveJSON(D.bestKey, best);
    }
    var shareLine = t(UI.shareTemplate, { total: total, rate: rate, grade: g.key });
    var copyText = shareLine + "\n" + code + "\n" + location.origin + location.pathname;
    var shareText = t(UI.shareText, { total: total, grade: g.key }) + " · " + code;
    var detail = "최고 " + bestRound + " · " + rate + "/s";

    root.innerHTML = '<div class="q-stage result-card tp-result">' +
      '<div class="result-kicker">' + esc(UI.resultKicker) + '</div>' +
      '<h2 class="result-type"><span>' + esc(gi.label) + '</span></h2>' +
      '<p class="result-tagline">' + esc(t(UI.bestLine, { total: total, grade: g.key })) + (isBest ? ' · ' + esc(UI.newBest) : '') + '</p>' +
      '<div class="tp-big"><b>' + total + '</b><span>' + esc(UI.unitTaps) + '</span></div>' +
      '<div class="score-ring"><div class="score-facts">' +
        '<div><span>' + esc(UI.totalLabel) + '</span><b>' + total + esc(UI.unitTaps) + '</b></div>' +
        '<div><span>' + esc(UI.bestRoundLabel) + '</span><b>' + bestRound + esc(UI.unitTaps) + '</b></div>' +
        '<div><span>' + esc(UI.rateLabel) + '</span><b>' + esc(t(UI.perSec, { rate: rate })) + '</b></div>' +
        '<div><span>' + esc(UI.gradeLabel) + '</span><b>' + esc(g.key) + '</b></div>' +
      '</div></div>' +
      '<div class="result-body"><p>' + esc(gi.summary) + '</p></div>' +
      '<div class="result-col" style="margin-top:6px"><h4>↻ ' + esc(gi.label) + '</h4><p style="margin:0;font-size:14.5px;line-height:1.8">' + esc(gi.tip) + '</p></div>' +
      '<div class="cg-result-extra"><p class="cg-code">' + esc(code) + '</p>' +
        '<p class="cg-note">' + esc(totals.map(function (n) { return n + esc(UI.unitTaps); }).join(" · ")) + '</p></div>' +
      '<div class="result-actions">' +
        '<button type="button" class="btn btn-primary btn-sm" id="tpAgain">' + esc(UI.againBtn) + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="tpCopy">' + esc(UI.copyResult) + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="tpShare">' + esc(UI.shareResult) + '</button>' +
      '</div>' +
      '<p class="cg-note">' + esc(UI.disclaimerShort) + '</p>' +
      '</div>';

    document.getElementById("tpAgain").addEventListener("click", startRun);
    document.getElementById("tpCopy").addEventListener("click", function () { window.QACopy(copyText, UI.copied); });
    document.getElementById("tpShare").addEventListener("click", function () { window.QAShare(UI.title, shareText, location.origin + location.pathname); });

    if (window.PGLeaderboard) window.PGLeaderboard.attach(root, D.testId, total, detail);
  }

  /* keyboard: Space / Enter (key repeat ignored so holding a key does not autofire) */
  document.addEventListener("keydown", function (e) {
    if (!RUN || !RUN.active) return;
    var k = e.key;
    if (k === " " || k === "Spacebar" || k === "Enter" || e.code === "Space" || e.code === "Enter") {
      if (e.repeat) return;
      e.preventDefault();
      countTap();
    }
  });

  renderIntro();
})();
