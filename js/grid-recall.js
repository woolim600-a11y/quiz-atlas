/* 팔레트 : PLAYGROUND — NO.28 숫자 위치 기억 챌린지 (Grid Recall) engine (window.PG_GRID_RECALL)
 * 5×5(숫자 13개까지) → 6×6 · 레벨1 숫자 4개부터 매 레벨 +1 · 미리보기(1000+180N ms, 최대 4500ms)
 * 미리보기 중 탭 또는 시간 종료 시 즉시 빈 타일로 가림 · 1→N 순서 탭 · 클래식 ♥3 / 서든 데스 ♥1
 * 무한 레벨 · C~S+ 5등급 · TOP 10(grid_recall, cleared level desc) */
(function () {
  "use strict";
  var root = document.getElementById("gridRecallApp");
  if (!root) return;
  var D = window.PG_GRID_RECALL;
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
  function kstDateKey() {
    var d = new Date(Date.now() + 9 * 3600 * 1000);
    return d.toISOString().slice(0, 10);
  }
  function modeName(mode) { return mode === "sudden" ? t("modeNameSudden") : t("modeNameClassic"); }
  function modeCode(mode) { return D.modes[mode] ? D.modes[mode].code : "CLASSIC"; }

  var best = loadJSON(D.bestKey);
  if (!best || typeof best !== "object" || Array.isArray(best)) best = {};
  var RUN = null;

  function gradeFor(cleared) {
    for (var i = 0; i < D.grades.length; i++) {
      if (cleared >= D.grades[i].min) return D.grades[i];
    }
    return D.grades[D.grades.length - 1];
  }
  function gradeInfo(g) { return (g.i18n && (g.i18n[L] || g.i18n.ko)) || { label: g.key, summary: "", tip: "" }; }
  function bestLine(mode) {
    var b = best[mode];
    if (b && b.lvl != null) return t("unitLv") + b.lvl + " · " + (b.grade || "");
    return t("bestNone");
  }

  /* ---------- intro ---------- */
  function renderIntro() {
    RUN = null;
    var steps = [t("howto1"), t("howto2"), t("howto3")].map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
    var bestBadge = best.classic || best.sudden ? esc(t("bestLabel")) + " " + esc(bestLine("classic")) + " / " + esc(bestLine("sudden")) : esc(t("bestNone"));
    root.innerHTML = '<div class="q-stage cg-intro gr-intro">' +
      '<div class="result-kicker">GRID RECALL · ' + esc(D.no) + '</div>' +
      '<h2 class="cg-title">' + esc(t("title")) + '</h2>' +
      '<p class="lead cg-lead">' + esc(t("subtitle")) + '</p>' +
      '<div class="quiz-badges cg-center"><span class="badge">' + esc(t("category")) + '</span>' +
        '<span class="badge">5×5 → 6×6 · 4→N</span>' +
        '<span class="badge gold">' + bestBadge + '</span></div>' +
      '<div class="cg-modes" role="group" aria-label="' + esc(t("modeLabel")) + '">' +
        '<button type="button" class="cg-mode" id="grClassic"><b>' + esc(t("modeClassic")) + '</b><span>' + esc(t("modeClassicDesc")) + '</span><span class="gr-best">' + esc(t("bestLabel")) + ' · ' + esc(bestLine("classic")) + '</span></button>' +
        '<button type="button" class="cg-mode" id="grSudden"><b>' + esc(t("modeSudden")) + '</b><span>' + esc(t("modeSuddenDesc")) + '</span><span class="gr-best">' + esc(t("bestLabel")) + ' · ' + esc(bestLine("sudden")) + '</span></button>' +
      '</div>' +
      '<div class="seq-howto"><b class="sch-howto-t">' + esc(t("howtoTitle")) + '</b><ul>' + steps + '</ul></div>' +
      '<p class="cg-note">' + esc(t("disclaimerShort")) + '</p>' +
      '</div>';
    document.getElementById("grClassic").addEventListener("click", function () { startRun("classic"); });
    document.getElementById("grSudden").addEventListener("click", function () { startRun("sudden"); });
  }

  /* ---------- run ---------- */
  function startRun(mode) {
    RUN = { mode: mode, lives: D.modes[mode].lives, maxLives: D.modes[mode].lives, cleared: 0, level: 1, totalFound: 0, wrong: 0, lastN: D.startN, raf: 0, phase: "idle", map: {}, revealed: {}, found: 0, n: 0, dim: 5 };
    startLevel();
  }

  function startLevel() {
    if (!RUN) return;
    var n = D.startN + (RUN.level - 1);
    var dim = n <= D.smallGridMaxN ? 5 : 6;
    var total = dim * dim;
    var allIdx = [];
    for (var i = 0; i < total; i++) allIdx.push(i);
    var idxs = shuffle(allIdx).slice(0, n);
    var nums = [];
    for (var k = 1; k <= n; k++) nums.push(k);
    nums = shuffle(nums);
    RUN.n = n; RUN.dim = dim; RUN.lastN = n; RUN.found = 0; RUN.revealed = {}; RUN.map = {};
    for (var m = 0; m < n; m++) RUN.map[idxs[m]] = nums[m];
    RUN.phase = "preview";
    RUN.previewMs = Math.min(D.previewMaxMs, D.previewBaseMs + D.previewPerN * n);

    var cells = "";
    for (var c = 0; c < total; c++) {
      var v = RUN.map[c];
      cells += '<button type="button" class="gr-cell' + (v ? " is-up" : "") + '" data-idx="' + c + '" aria-label="' + esc(t("cellAria")) + '">' + (v ? v : "") + '</button>';
    }
    root.innerHTML = '<div class="q-stage gr-stage">' +
      '<div class="cg-hud">' +
        '<div class="ct-pill">' + esc(t("levelPill")) + ' <b>' + RUN.level + '</b></div>' +
        '<div class="ct-pill">' + esc(t("numbersPill", { n: n })) + ' · ' + dim + '×' + dim + '</div>' +
        '<div class="ct-pill gr-lives" aria-label="' + esc(t("livesLabel")) + '">' + livesHtml() + '</div>' +
      '</div>' +
      '<div class="gr-bar" aria-hidden="true"><i id="grBarFill"></i></div>' +
      '<p class="gr-hint" id="grHint" role="status">' + esc(t("previewHint", { sec: (RUN.previewMs / 1000).toFixed(1) })) + '</p>' +
      '<div class="gr-board" id="grBoard" style="grid-template-columns:repeat(' + dim + ',minmax(0,1fr))" role="group" aria-label="' + esc(t("boardAria")) + '">' + cells + '</div>' +
      '<div class="gr-foot"><button type="button" class="btn btn-ghost btn-sm" id="grStop">' + esc(t("stopBtn")) + '</button></div>' +
      '</div>';

    root.querySelectorAll(".gr-cell").forEach(function (b) {
      b.addEventListener("click", function () { cellTap(Number(b.getAttribute("data-idx")), b); });
    });
    document.getElementById("grStop").addEventListener("click", function () { if (RUN && RUN.phase !== "over") finishRun(); });

    var t0 = 0;
    if (RUN.raf) cancelAnimationFrame(RUN.raf);
    function previewLoop(ts) {
      if (!RUN || RUN.phase !== "preview") return;
      if (!t0) t0 = ts;
      var left = RUN.previewMs - (ts - t0);
      var fill = document.getElementById("grBarFill");
      if (fill) fill.style.width = Math.max(0, Math.min(100, (left / RUN.previewMs) * 100)).toFixed(1) + "%";
      var hint = document.getElementById("grHint");
      if (hint) hint.textContent = t("previewHint", { sec: Math.max(0, left / 1000).toFixed(1) });
      if (left <= 0) { maskBoard(); return; }
      RUN.raf = requestAnimationFrame(previewLoop);
    }
    RUN.raf = requestAnimationFrame(previewLoop);
  }

  function livesHtml() {
    var s = "";
    for (var i = 0; i < RUN.lives; i++) s += "♥";
    for (var j = RUN.lives; j < RUN.maxLives; j++) s += "♡";
    return "<b>" + s + "</b>";
  }
  function refreshLives() {
    var el = root.querySelector(".gr-lives");
    if (el) el.innerHTML = livesHtml();
  }

  function maskBoard() {
    if (!RUN || RUN.phase !== "preview") return;
    RUN.phase = "recall";
    if (RUN.raf) { cancelAnimationFrame(RUN.raf); RUN.raf = 0; }
    var fill = document.getElementById("grBarFill");
    if (fill) fill.style.width = "0%";
    root.querySelectorAll(".gr-cell").forEach(function (b) {
      if (!b.classList.contains("is-found")) { b.classList.remove("is-up"); b.classList.add("is-blank"); b.textContent = ""; }
    });
    var hint = document.getElementById("grHint");
    if (hint) hint.textContent = t("recallHint");
  }

  function cellTap(idx, btn) {
    if (!RUN || RUN.phase === "over" || RUN.phase === "clear") return;
    if (btn.classList.contains("is-found")) return;
    var v = RUN.map[idx];
    if (RUN.phase === "preview") {
      maskBoard();
      if (v === 1) markFound(idx, btn, v);
      else wrongTap(btn);
      return;
    }
    if (v === RUN.found + 1) markFound(idx, btn, v);
    else wrongTap(btn);
  }

  function markFound(idx, btn, v) {
    RUN.revealed[idx] = true;
    RUN.found += 1;
    RUN.totalFound += 1;
    btn.textContent = String(v);
    btn.classList.add("is-found");
    btn.classList.remove("is-up", "is-blank");
    btn.disabled = true;
    if (RUN.found >= RUN.n) levelClear();
  }

  function wrongTap(btn) {
    RUN.wrong += 1;
    RUN.lives -= 1;
    refreshLives();
    btn.classList.remove("is-bad");
    void btn.offsetWidth;
    btn.classList.add("is-bad");
    setTimeout(function () { btn.classList.remove("is-bad"); }, 420);
    var hint = document.getElementById("grHint");
    if (hint) hint.textContent = t("wrongMsg");
    if (RUN.lives <= 0) {
      RUN.phase = "over-wait";
      setTimeout(function () { if (RUN && (RUN.phase === "over-wait" || RUN.phase === "recall" || RUN.phase === "preview")) finishRun(); }, 460);
    }
  }

  function levelClear() {
    RUN.phase = "clear";
    RUN.cleared = RUN.level;
    var hint = document.getElementById("grHint");
    if (hint) hint.textContent = t("levelClearMsg", { lv: RUN.level });
    var clearedNow = RUN.level;
    setTimeout(function () {
      if (!RUN || RUN.phase !== "clear") return;
      RUN.level = clearedNow + 1;
      startLevel();
    }, 700);
  }

  /* ---------- result ---------- */
  function finishRun() {
    if (!RUN) return;
    RUN.phase = "over";
    if (RUN.raf) { cancelAnimationFrame(RUN.raf); RUN.raf = 0; }
    var cleared = RUN.cleared;
    var g = gradeFor(cleared);
    var gi = gradeInfo(g);
    var code = "GRID-" + cleared + "-" + modeCode(RUN.mode) + "-" + g.key;
    var prev = best[RUN.mode];
    var isBest = !prev || cleared > Number(prev.lvl || 0);
    if (isBest) {
      best[RUN.mode] = { lvl: cleared, grade: g.key, n: RUN.lastN, date: kstDateKey() };
      saveJSON(D.bestKey, best);
    }
    var clearedTxt = t("unitLv") + cleared;
    var copyText = t("shareTemplate", { mode: modeName(RUN.mode), lvl: cleared, n: RUN.lastN, grade: g.key }) + "\n" + location.origin + location.pathname;
    var shareText = t("shareText", { mode: modeName(RUN.mode), lvl: cleared, grade: g.key }) + " · " + code;

    root.innerHTML = '<div class="q-stage result-card gr-result">' +
      '<div class="result-kicker">' + esc(t("resultKicker")) + '</div>' +
      '<h2 class="result-type"><span>' + esc(gi.label) + '</span></h2>' +
      '<p class="result-tagline">' + esc(modeName(RUN.mode)) + ' · ' + esc(clearedTxt) + (isBest ? ' · ' + esc(t("newBest")) : '') + '</p>' +
      '<div class="score-ring"><div class="score-facts">' +
        '<div><span>' + esc(t("clearedLabel")) + '</span><b>' + esc(clearedTxt) + '</b></div>' +
        '<div><span>' + esc(t("reachedLabel")) + '</span><b>' + RUN.lastN + ' · ' + RUN.dim + '×' + RUN.dim + '</b></div>' +
        '<div><span>' + esc(t("foundLabel")) + '</span><b>' + RUN.totalFound + '</b></div>' +
        '<div><span>' + esc(t("wrongLabel")) + '</span><b>' + RUN.wrong + '</b></div>' +
        '<div><span>' + esc(t("livesLeftLabel")) + '</span><b>' + RUN.lives + ' / ' + RUN.maxLives + '</b></div>' +
        '<div><span>' + esc(t("modeLabel")) + '</span><b>' + esc(modeName(RUN.mode)) + '</b></div>' +
        '<div><span>' + esc(t("gradeLabel")) + '</span><b>' + esc(g.key) + '</b></div>' +
      '</div></div>' +
      '<div class="result-body"><p>' + esc(gi.summary) + '</p></div>' +
      '<div class="result-col" style="margin-top:6px"><h4>↻ ' + esc(gi.label) + '</h4><p style="margin:0;font-size:14.5px;line-height:1.8">' + esc(gi.tip) + '</p></div>' +
      '<div class="cg-result-extra"><p class="cg-code">' + esc(code) + '</p></div>' +
      '<div class="result-actions">' +
        '<button class="btn btn-primary btn-sm" id="grAgain">' + esc(t("againBtn")) + '</button>' +
        '<button class="btn btn-ghost btn-sm" id="grChange">' + esc(t("changeBtn")) + '</button>' +
        '<button class="btn btn-ghost btn-sm" id="grCopy">' + esc(t("copyResult")) + '</button>' +
        '<button class="btn btn-ghost btn-sm" id="grShare">' + esc(t("shareResult")) + '</button>' +
      '</div>' +
      '<p class="cg-note">' + esc(t("disclaimerShort")) + '</p>' +
      '</div>';

    var modeAtFinish = RUN.mode;
    document.getElementById("grAgain").addEventListener("click", function () { startRun(modeAtFinish); });
    document.getElementById("grChange").addEventListener("click", renderIntro);
    document.getElementById("grCopy").addEventListener("click", function () { window.QACopy(copyText, t("copied")); });
    document.getElementById("grShare").addEventListener("click", function () { window.QAShare(t("title"), shareText, location.origin + location.pathname); });

    if (window.PGLeaderboard) {
      window.PGLeaderboard.attach(root, D.testId, cleared, modeCode(RUN.mode) === "SUDDEN" ? "Sudden" : "Classic");
    }
  }

  renderIntro();
})();
