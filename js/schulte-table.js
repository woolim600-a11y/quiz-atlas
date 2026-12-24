/* 팔레트 : PLAYGROUND — NO.26 슐테 테이블 1~25 스캐닝 engine (window.PG_SCHULTE_TABLE)
 * 3×3(1~9) · 4×4(1~16) · 5×5(1~25) 격자 · 1~N 오름차순 탭 · 오답 +1.0초 페널티 · performance.now() 단조 타이머
 * 중앙 고정점(주변시) 옵션 · C~S+ 5등급 · 5×5 완주만 TOP 10(schulte_table, asc 시간) */
(function () {
  "use strict";
  var root = document.getElementById("schulteApp");
  if (!root) return;
  var D = window.PG_SCHULTE_TABLE;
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
  function t(key, vars) {
    var s = UI[key] != null ? UI[key] : key;
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split("{" + k + "}").join(String(vars[k])); });
    return s;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function loadJSON(key) { try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function saveJSON(key, obj) { try { localStorage.setItem(key, JSON.stringify(obj)); } catch (e) {} }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var tmp = a[i]; a[i] = a[j]; a[j] = tmp; }
    return a;
  }
  function fmtSec(ms) { return (Math.max(0, ms) / 1000).toFixed(2); }
  function kstDateKey() {
    var d = new Date(Date.now() + 9 * 3600 * 1000);
    return d.toISOString().slice(0, 10);
  }

  var best = loadJSON(D.bestKey);
  if (!best || typeof best !== "object" || Array.isArray(best)) best = {};

  var selSize = "5";
  var crossOn = false;
  var RUN = null;

  function gradeFor(sizeKey, totalMs) {
    var cut = D.sizes[sizeKey].cutoffs;
    for (var i = 0; i < D.grades.length; i++) {
      var g = D.grades[i];
      var lim = cut[g.key];
      if (lim == null) continue;
      if (totalMs <= lim) return g;
    }
    return D.grades[D.grades.length - 1];
  }
  function gradeInfo(g) { return (g.i18n && (g.i18n[L] || g.i18n.ko)) || { label: g.key, summary: "", tip: "" }; }

  /* ---------- intro ---------- */
  function renderIntro() {
    RUN = null;
    var chips = D.order.map(function (k) {
      var c = k === "3" ? "size3" : (k === "4" ? "size4" : "size5");
      return '<button type="button" class="chip' + (k === selSize ? " active" : "") + '" data-size="' + k + '" aria-pressed="' + (k === selSize ? "true" : "false") + '">' + esc(t(c)) + '</button>';
    }).join("");
    var b = best[selSize];
    var bestTxt = b && b.ms != null ? fmtSec(b.ms) + "s · " + esc(b.grade || "") : t("bestNone");
    var steps = [t("howto1"), t("howto2"), t("howto3")].map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
    root.innerHTML = '<div class="q-stage cg-intro sch-intro">' +
      '<div class="result-kicker">SCHULTE TABLE · ' + esc(D.no) + '</div>' +
      '<h2 class="cg-title">' + esc(t("title")) + '</h2>' +
      '<p class="lead cg-lead">' + esc(t("subtitle")) + '</p>' +
      '<div class="quiz-badges cg-center"><span class="badge">' + esc(t("category")) + '</span>' +
        '<span class="badge">' + esc(t("penaltyNote")) + '</span>' +
        '<span class="badge gold">' + esc(t("bestLabel")) + ' ' + bestTxt + '</span></div>' +
      '<div class="sch-setup">' +
        '<div class="sch-setup-label">' + esc(t("sizeLabel")) + '</div>' +
        '<div class="chip-row sch-chips" role="group" aria-label="' + esc(t("sizeLabel")) + '">' + chips + '</div>' +
        '<div class="bs-opt-row sch-cross-row">' +
          '<button type="button" class="bs-opt' + (crossOn ? " is-on" : "") + '" id="schCross" aria-pressed="' + (crossOn ? "true" : "false") + '">' + esc(t("crossLabel")) + '</button>' +
          '<span class="sch-cross-hint">' + esc(t("crossHint")) + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="sch-start-wrap"><button type="button" class="btn btn-primary" id="schStart">' + esc(t("startBtn", { size: selSize + "×" + selSize })) + '</button></div>' +
      '<div class="seq-howto"><b class="sch-howto-t">' + esc(t("howtoTitle")) + '</b><ul>' + steps + '</ul>' +
        '<p class="st-acc-note">' + esc(t("officialNote")) + '</p></div>' +
      '<p class="cg-note">' + esc(t("disclaimerShort")) + '</p>' +
      '</div>';

    root.querySelectorAll(".sch-chips .chip").forEach(function (c) {
      c.addEventListener("click", function () { selSize = c.getAttribute("data-size"); renderIntro(); });
    });
    document.getElementById("schCross").addEventListener("click", function () { crossOn = !crossOn; renderIntro(); });
    document.getElementById("schStart").addEventListener("click", function () { startRun(selSize); });
  }

  /* ---------- play ---------- */
  function startRun(sizeKey) {
    var cfg = D.sizes[sizeKey];
    var nums = [];
    for (var i = 1; i <= cfg.n; i++) nums.push(i);
    var order = shuffle(nums);
    RUN = { size: sizeKey, dim: cfg.dim, n: cfg.n, order: order, next: 1, wrong: 0, penaltyMs: 0, t0: 0, done: false, raf: 0 };
    var cells = order.map(function (n) {
      return '<button type="button" class="sch-cell" data-n="' + n + '" aria-label="' + n + '">' + n + '</button>';
    }).join("");
    var cross = crossOn ? '<span class="sch-cross" aria-hidden="true"></span>' : "";
    root.innerHTML = '<div class="q-stage sch-stage">' +
      '<div class="cg-hud">' +
        '<div class="ct-pill">' + esc(RUN.size + "×" + RUN.size) + ' · ' + RUN.n + '</div>' +
        '<div class="ct-pill">' + esc(t("nextTarget")) + ' <b id="schTarget">1</b></div>' +
        '<div class="ct-pill">' + esc(t("wrongPill")) + ' <b id="schWrong">0</b></div>' +
      '</div>' +
      '<div class="sch-timer" id="schTimer" role="timer" aria-label="' + esc(t("timerAria")) + '"><span id="schTimerVal">0.00</span><small>s</small></div>' +
      '<div class="sch-grid-wrap">' +
        '<div class="sch-grid" id="schGrid" style="grid-template-columns:repeat(' + RUN.dim + ',minmax(0,1fr))" role="group" aria-label="' + esc(t("title")) + '">' + cells + '</div>' +
        cross +
      '</div>' +
      '<p class="sch-msg" id="schMsg" role="status">' + esc(t("penaltyNote")) + '</p>' +
      '<div class="sch-foot"><button type="button" class="btn btn-ghost btn-sm" id="schQuit">' + esc(t("quitBtn")) + '</button></div>' +
      '</div>';

    root.querySelectorAll(".sch-cell").forEach(function (b) {
      b.addEventListener("click", function () { tap(Number(b.getAttribute("data-n")), b, performance.now()); });
    });
    document.getElementById("schQuit").addEventListener("click", function () { RUN = null; renderIntro(); });

    requestAnimationFrame(function () {
      if (!RUN) return;
      RUN.t0 = performance.now();
      tick();
    });
  }

  function tick() {
    if (!RUN || RUN.done) return;
    var v = document.getElementById("schTimerVal");
    if (v) v.textContent = fmtSec(performance.now() - RUN.t0 + RUN.penaltyMs);
    RUN.raf = requestAnimationFrame(tick);
  }

  function tap(n, btn, t1) {
    if (!RUN || RUN.done) return;
    if (btn.classList.contains("is-done")) return;
    if (n === RUN.next) {
      btn.classList.add("is-done");
      btn.disabled = true;
      RUN.next += 1;
      var tg = document.getElementById("schTarget");
      if (tg) tg.textContent = RUN.next > RUN.n ? "✓" : String(RUN.next);
      var msg = document.getElementById("schMsg");
      if (msg && RUN.wrong === 0) msg.textContent = t("readyMsg");
      if (RUN.next > RUN.n) finish(t1);
    } else {
      RUN.wrong += 1;
      RUN.penaltyMs += D.penaltyMs;
      btn.classList.remove("is-wrong");
      void btn.offsetWidth;
      btn.classList.add("is-wrong");
      setTimeout(function () { btn.classList.remove("is-wrong"); }, 380);
      var w = document.getElementById("schWrong");
      if (w) w.textContent = String(RUN.wrong);
      var m = document.getElementById("schMsg");
      if (m) { m.textContent = t("wrongMsg"); m.classList.add("is-bad"); setTimeout(function () { if (m) m.classList.remove("is-bad"); }, 420); }
    }
  }

  /* ---------- result ---------- */
  function finish(t1) {
    if (!RUN || RUN.done) return;
    RUN.done = true;
    if (RUN.raf) cancelAnimationFrame(RUN.raf);
    var rawMs = Math.max(0, Math.round(t1 - RUN.t0));
    var totalMs = rawMs + RUN.penaltyMs;
    var g = gradeFor(RUN.size, totalMs);
    var gi = gradeInfo(g);
    var cfg = D.sizes[RUN.size];
    var code = "SCHULTE-" + RUN.size + "-" + totalMs + "-" + g.key;
    var isBest = false;
    var prev = best[RUN.size];
    if (!prev || totalMs < Number(prev.ms || Infinity)) {
      isBest = true;
      best[RUN.size] = { ms: totalMs, rawMs: rawMs, grade: g.key, wrong: RUN.wrong, date: kstDateKey() };
      saveJSON(D.bestKey, best);
    }
    var timeStr = fmtSec(totalMs);
    var copyText = t("shareTemplate", { size: RUN.size, time: timeStr, wrong: RUN.wrong, grade: g.key }) + "\n" + location.origin + location.pathname;
    var shareText = t("shareText", { size: RUN.size, time: timeStr, grade: g.key }) + " · " + code;

    root.innerHTML = '<div class="q-stage result-card sch-result">' +
      '<div class="result-kicker">SCHULTE TABLE · ' + esc(D.no) + '</div>' +
      '<h2 class="result-type"><span>' + esc(gi.label) + '</span></h2>' +
      '<p class="result-tagline">' + esc(RUN.size + "×" + RUN.size) + ' · ' + esc(timeStr) + 's' + (isBest ? ' · ' + esc(t("newBest")) : '') + '</p>' +
      '<div class="score-ring"><div class="score-facts">' +
        '<div><span>' + esc(t("timeLabel")) + '</span><b>' + timeStr + 's</b></div>' +
        '<div><span>' + esc(t("rawLabel")) + '</span><b>' + fmtSec(rawMs) + 's</b></div>' +
        '<div><span>' + esc(t("penaltyLabel")) + '</span><b>+' + fmtSec(RUN.penaltyMs) + 's</b></div>' +
        '<div><span>' + esc(t("wrongLabel")) + '</span><b>' + RUN.wrong + '</b></div>' +
        '<div><span>' + esc(t("gradeLabel")) + '</span><b>' + esc(g.key) + '</b></div>' +
        '<div><span>' + esc(t("sizeWord")) + '</span><b>' + RUN.size + '×' + RUN.size + '</b></div>' +
      '</div></div>' +
      '<div class="result-body"><p>' + esc(gi.summary) + '</p></div>' +
      '<div class="result-col" style="margin-top:6px"><h4>↻ ' + esc(gi.label) + '</h4><p style="margin:0;font-size:14.5px;line-height:1.8">' + esc(gi.tip) + '</p></div>' +
      '<div class="cg-result-extra"><p class="cg-code">' + esc(code) + '</p>' +
        '<p class="cg-note">' + esc(cfg.official ? t("officialDone") : t("warmupDone")) + '</p></div>' +
      '<div class="result-actions">' +
        '<button class="btn btn-primary btn-sm" id="schAgain">' + esc(t("againBtn")) + '</button>' +
        '<button class="btn btn-ghost btn-sm" id="schChange">' + esc(t("changeBtn")) + '</button>' +
        '<button class="btn btn-ghost btn-sm" id="schCopy">' + esc(t("copyResult")) + '</button>' +
        '<button class="btn btn-ghost btn-sm" id="schShare">' + esc(t("shareResult")) + '</button>' +
      '</div>' +
      '<p class="cg-note">' + esc(t("disclaimerShort")) + '</p>' +
      '</div>';

    var sizeAtFinish = RUN.size;
    document.getElementById("schAgain").addEventListener("click", function () { startRun(sizeAtFinish); });
    document.getElementById("schChange").addEventListener("click", renderIntro);
    document.getElementById("schCopy").addEventListener("click", function () { window.QACopy(copyText, t("copied")); });
    document.getElementById("schShare").addEventListener("click", function () { window.QAShare(t("title"), shareText, location.origin + location.pathname); });

    if (cfg.official && window.PGLeaderboard) {
      window.PGLeaderboard.attach(root, D.testId, totalMs, g.key + " · ✗" + RUN.wrong);
    }
  }

  renderIntro();
})();
