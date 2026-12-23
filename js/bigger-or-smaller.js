/* 팔레트 : PLAYGROUND — NO.23 국가 크기·인구 비교 10연전 engine (window.PG_BIGGER_OR_SMALLER)
 * 60개국 · 비교 쌍 80(면적 40·인구 40) · 면적5+인구5 데일리 10문항(KST 날짜 시드) · 무제한 연습 · 스포일러 없는 이모지 공유 · TOP 10(bigger_or_smaller, 데일리) */
(function () {
  "use strict";
  var root = document.getElementById("biggerApp");
  if (!root) return;
  var D = window.PG_BIGGER_OR_SMALLER;
  if (!D) return;

  /* ---------- language ---------- */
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
  var MODE_LABEL = { daily: UI.modeDaily || "Daily", practice: UI.modePractice || "Practice" };
  function t(key, vars) {
    var s = UI[key] != null ? UI[key] : key;
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split("{" + k + "}").join(String(vars[k])); });
    return s;
  }
  function fmt(s, vars) {
    if (s == null) return "";
    Object.keys(vars || {}).forEach(function (k) { s = s.split("{" + k + "}").join(String(vars[k])); });
    return s;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function locale() { return { ko: "ko-KR", en: "en-US", ja: "ja-JP", zh: "zh-CN", es: "es-ES", fr: "fr-FR" }[L] || "ko-KR"; }
  function nfmt(n) { try { return Number(n).toLocaleString(locale()); } catch (e) { return String(n); } }

  /* ---------- deterministic helpers ---------- */
  function fnv1a32(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h >>> 0;
  }
  function mulberry32(a) {
    a = a >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rng) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)); var tmp = a[i]; a[i] = a[j]; a[j] = tmp; }
    return a;
  }
  function kstDateKey(offsetDays) {
    var d = new Date(Date.now() + 9 * 3600 * 1000 + (offsetDays || 0) * 86400000);
    return d.toISOString().slice(0, 10);
  }
  function dateKeyCompact(k) { return String(k).replace(/-/g, ""); }
  function dayNumber(dateKey) {
    var p = dateKey.split("-");
    return Math.floor((Date.UTC(+p[0], +p[1] - 1, +p[2]) - Date.UTC(2026, 0, 1)) / 86400000) + 1;
  }

  /* ---------- storage ---------- */
  function loadJSON(key) { try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function saveJSON(key, obj) { try { localStorage.setItem(key, JSON.stringify(obj)); } catch (e) {} }
  var best = loadJSON(D.bestKey);
  if (best && typeof best === "number") best = { score: best };
  var SK = D.streakRule.storageKey;
  var streak = loadJSON(SK) || { lastPlayedDate: "", currentStreak: 0, longestStreak: 0, totalDailyRuns: 0 };
  function updateDailyStreak(dateKey) {
    var last = streak.lastPlayedDate || "";
    if (last === dateKey) return streak;
    if (last && dayNumber(dateKey) - dayNumber(last) === 1) streak.currentStreak = (streak.currentStreak || 0) + 1;
    else streak.currentStreak = 1;
    streak.lastPlayedDate = dateKey;
    if ((streak.currentStreak || 0) > (streak.longestStreak || 0)) streak.longestStreak = streak.currentStreak;
    streak.totalDailyRuns = (streak.totalDailyRuns || 0) + 1;
    saveJSON(SK, streak);
    return streak;
  }

  /* ---------- data maps ---------- */
  var BY_ISO = {};
  D.countries.forEach(function (c) { BY_ISO[c.iso3] = c; });
  var BY_PAIR = {};
  D.pairs.forEach(function (p) { BY_PAIR[p.id] = p; });
  var AREA_IDS = D.pairs.filter(function (p) { return p.metric === "area"; }).map(function (p) { return p.id; });
  var POP_IDS = D.pairs.filter(function (p) { return p.metric === "population"; }).map(function (p) { return p.id; });

  function gradeFor(correct) {
    for (var i = 0; i < D.grades.length; i++) {
      var g = D.grades[i];
      if (correct >= g.minCorrect && (g.maxCorrect == null || correct <= g.maxCorrect)) return g;
    }
    return D.grades[0];
  }

  /* ---------- daily / practice question builders (daily verified against delivery samples) ---------- */
  function buildQuestion(pair, flip, index) {
    var metric = pair.metric;
    var left = flip ? pair.smaller : pair.bigger;
    var right = flip ? pair.bigger : pair.smaller;
    return {
      index: index, metric: metric, pairId: pair.id, pair: pair,
      optionIso3: [left, right], answerIso: pair.bigger, answerIndex: flip ? 1 : 0
    };
  }

  function dailyQuestions(dateKey) {
    var seedArea = fnv1a32("bigger-or-smaller|" + dateKey + "|area");
    var seedPop = fnv1a32("bigger-or-smaller|" + dateKey + "|pop");
    var seedOrder = fnv1a32("bigger-or-smaller|" + dateKey + "|order");
    var shA = shuffle(AREA_IDS, mulberry32(seedArea));
    var shP = shuffle(POP_IDS, mulberry32(seedPop));
    var counts = {};
    function pick(list) {
      var sel = [];
      for (var i = 0; i < list.length && sel.length < 5; i++) {
        var p = BY_PAIR[list[i]];
        if ((counts[p.bigger] || 0) >= 2 || (counts[p.smaller] || 0) >= 2) continue;
        sel.push(p);
        counts[p.bigger] = (counts[p.bigger] || 0) + 1;
        counts[p.smaller] = (counts[p.smaller] || 0) + 1;
      }
      return sel;
    }
    var a5 = pick(shA), p5 = pick(shP);
    var ro = mulberry32(seedOrder);
    var qs = [];
    for (var i = 0; i < 5; i++) {
      qs.push(buildQuestion(a5[i], ro() < 0.5 ? 1 : 0, qs.length + 1));
      qs.push(buildQuestion(p5[i], ro() < 0.5 ? 1 : 0, qs.length + 1));
    }
    return qs;
  }

  function practiceQuestions() {
    var ids = shuffle(D.pairs.map(function (p) { return p.id; }), Math.random);
    var qs = [];
    for (var i = 0; i < 10; i++) qs.push(buildQuestion(BY_PAIR[ids[i]], Math.random() < 0.5 ? 1 : 0, i + 1));
    return qs;
  }

  function optionLabel(iso) {
    var c = BY_ISO[iso];
    return c.flag + " " + c.names[L];
  }
  function explanationFor(q) {
    var pair = q.pair;
    var big = BY_ISO[pair.bigger], small = BY_ISO[pair.smaller];
    var tpl = D.questionTemplates.explanation[q.metric][L] || D.questionTemplates.explanation[q.metric].ko;
    var key = q.metric === "area" ? "areaKm2" : "population";
    var ratio = Math.round(pair.ratio * 10) / 10;
    return fmt(tpl, {
      bigName: big.names[L], bigValue: nfmt(big[key]),
      smallName: small.names[L], smallValue: nfmt(small[key]),
      ratio: String(ratio)
    });
  }

  /* ---------- state ---------- */
  var RUN = null;

  /* ---------- intro ---------- */
  function renderIntro() {
    RUN = null;
    var dateKey = kstDateKey(0);
    var steps = (D.howToPlay[L] || D.howToPlay.ko || []).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
    var badges = '<span class="badge">' + esc(D.category) + '</span>' +
      '<span class="badge">' + esc(D.badge) + '</span>' +
      '<span class="badge gold">BEST ' + (best && best.score != null ? esc(nfmt(best.score)) + " · " + esc(best.grade || "") : "—") + '</span>';
    var streakLine = streak.currentStreak > 0 ? '<p class="cg-streak">' + esc(t("dailyStreakLabel", { days: streak.currentStreak })) + "</p>" : "";
    root.innerHTML = '<div class="q-stage cg-intro bg-intro">' +
      '<div class="result-kicker">BIGGER OR SMALLER · ' + esc(D.no) + '</div>' +
      '<h2 class="cg-title">' + esc((D.i18nSummary[L] || D.i18nSummary.ko).title) + '</h2>' +
      '<p class="lead cg-lead">' + esc((D.i18nSummary[L] || D.i18nSummary.ko).subtitle) + '</p>' +
      '<div class="quiz-badges cg-center">' + badges + '</div>' +
      streakLine +
      '<div class="cg-modes" role="group" aria-label="' + esc(MODE_LABEL.daily) + ' / ' + esc(MODE_LABEL.practice) + '">' +
        '<button type="button" class="cg-mode" id="bgDaily"><b>' + esc(t("startDaily")) + '</b><span>' + esc(MODE_LABEL.daily) + ' · ' + esc(dateKey) + '</span></button>' +
        '<button type="button" class="cg-mode" id="bgPractice"><b>' + esc(t("startPractice")) + '</b><span>' + esc(t("practiceNote")) + '</span></button>' +
      '</div>' +
      '<div class="seq-howto"><ul>' + steps + '</ul>' +
        '<p class="st-acc-note">' + esc(t("emojiShareHint")) + ' · ' + esc(t("yearNote")) + '</p></div>' +
      '<p class="cg-note">' + esc(D.disclaimer[L] || D.disclaimer.ko) + '</p>' +
      '<p class="cg-note">' + esc(t("sourceNote")) + '</p>' +
      '</div>';

    document.getElementById("bgDaily").addEventListener("click", function () { startSession("daily", dateKey); });
    document.getElementById("bgPractice").addEventListener("click", function () { startSession("practice", dateKey); });
  }

  /* ---------- session ---------- */
  function startSession(mode, dateKey) {
    RUN = {
      mode: mode, dateKey: dateKey,
      questions: mode === "daily" ? dailyQuestions(dateKey) : practiceQuestions(),
      idx: 0, correct: 0, wrong: 0, totalResponseMs: 0, marks: [],
      t0: 0, answered: false, chosen: -1
    };
    showQuestion();
  }

  function showQuestion() {
    var q = RUN.questions[RUN.idx];
    RUN.answered = false;
    RUN.chosen = -1;
    var prompt = D.questionTemplates.prompt[q.metric][L] || D.questionTemplates.prompt[q.metric].ko;
    var metricBadge = q.metric === "area" ? t("areaBadge") : t("populationBadge");
    var opts = q.optionIso3.map(function (iso, i) {
      var c = BY_ISO[iso];
      return '<button type="button" class="bg-option" data-idx="' + i + '">' +
        '<span class="bg-flag" aria-hidden="true">' + c.flag + '</span>' +
        '<span class="bg-name">' + esc(c.names[L]) + '</span>' +
        '<span class="bg-cn">' + esc((c.continentI18n && (c.continentI18n[L] || c.continentI18n.ko)) || c.continent) + '</span>' +
        '</button>';
    }).join("");
    root.innerHTML = '<div class="q-stage bg-stage">' +
      '<div class="cg-hud">' +
        '<div class="ct-pill">' + esc(t("questionProgress", { current: RUN.idx + 1, total: RUN.questions.length })) + '</div>' +
        '<div class="ct-pill">' + esc(MODE_LABEL[RUN.mode] || RUN.mode) + '</div>' +
        '<div class="ct-pill bg-metric-pill">' + esc(metricBadge) + '</div>' +
      '</div>' +
      '<div class="bg-prompt">' + esc(prompt) + '</div>' +
      '<div class="bg-options" id="bgOptions">' + opts + '</div>' +
      '<div class="bg-feedback" id="bgFb" role="status"></div>' +
      '<div class="bg-explain" id="bgExplain" hidden></div>' +
      '<div class="bg-next-wrap"><button type="button" class="btn btn-primary btn-sm" id="bgNext" hidden></button></div>' +
      '<p class="cg-note">' + esc(t("yearNote")) + ' · ' + esc(t("sourceNote")) + '</p>' +
      '</div>';

    root.querySelectorAll(".bg-option").forEach(function (b) {
      b.addEventListener("pointerdown", function (ev) {
        var t1 = performance.now();
        if (ev.preventDefault) ev.preventDefault();
        answer(Number(b.getAttribute("data-idx")), t1);
      });
    });
    var nb = document.getElementById("bgNext");
    if (nb) nb.addEventListener("click", nextQuestion);
    requestAnimationFrame(function () {
      if (!RUN) return;
      RUN.t0 = performance.now();
    });
  }

  function answer(idx, t1) {
    if (!RUN || RUN.answered) return;
    RUN.answered = true;
    RUN.chosen = idx;
    var q = RUN.questions[RUN.idx];
    var responseMs = Math.max(0, t1 - RUN.t0);
    RUN.totalResponseMs += responseMs;
    var correct = idx === q.answerIndex;
    if (correct) { RUN.correct += 1; RUN.marks.push("🟩"); }
    else { RUN.wrong += 1; RUN.marks.push("🟥"); }

    var buttons = root.querySelectorAll(".bg-option");
    buttons.forEach(function (b) {
      var i = Number(b.getAttribute("data-idx"));
      b.disabled = true;
      if (i === q.answerIndex) b.classList.add("is-correct");
      else if (i === idx) b.classList.add("is-wrong");
      else b.classList.add("is-ghost");
    });
    var fb = document.getElementById("bgFb");
    var ansName = BY_ISO[q.answerIso].names[L];
    if (fb) {
      fb.textContent = correct ? t("correctFeedback") : t("wrongFeedback", { answer: ansName });
      fb.className = "bg-feedback " + (correct ? "is-ok" : "is-no");
    }
    var ex = document.getElementById("bgExplain");
    if (ex) {
      ex.hidden = false;
      ex.innerHTML = '<span class="bg-explain-k">' + esc(t("explanationLabel")) + ' · ' + esc(t("ratioLabel", { ratio: String(Math.round(q.pair.ratio * 10) / 10) })) + '</span>' +
        '<p>' + esc(explanationFor(q)) + '</p>';
    }
    var nb = document.getElementById("bgNext");
    if (nb) {
      nb.hidden = false;
      nb.textContent = (RUN.idx + 1 >= RUN.questions.length) ? t("seeResult") : t("nextQuestion") + " →";
      try { nb.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function nextQuestion() {
    if (!RUN) return;
    RUN.idx += 1;
    if (RUN.idx >= RUN.questions.length) { renderResult(); return; }
    showQuestion();
  }

  /* ---------- result ---------- */
  function renderResult() {
    var total = RUN.questions.length;
    var correct = RUN.correct;
    var score = correct * 100;
    var accuracyPct = correct * 10;
    var g = gradeFor(correct);
    var gi = (g.i18n && (g.i18n[L] || g.i18n.ko)) || { label: g.grade, summary: "", tip: "" };
    var emoji10 = RUN.marks.join("");
    var dateKey = RUN.dateKey;
    var code = "BIGSMALL-" + (RUN.mode === "daily" ? dateKeyCompact(dateKey) : "PRACTICE") + "-" + correct + "-" + g.grade;
    var tpl = (D.shareTemplates && (D.shareTemplates[L] || D.shareTemplates.ko)) || {};
    var copyText = fmt(tpl.copy, { dateKey: RUN.mode === "daily" ? dateKey : "PRACTICE", emoji10: emoji10, correct: correct, grade: g.grade, code: code }) + "\n" + (tpl.hashtags || []).join(" ");
    var shareText = fmt(tpl.share, { correct: correct, grade: g.grade });

    if (RUN.mode === "daily") {
      var isBest = !best || correct > (best.correctCount || 0) || (correct === (best.correctCount || 0) && (RUN.totalResponseMs < (best.totalResponseMs || Infinity)));
      if (isBest) { best = { score: score, correctCount: correct, grade: g.grade, totalResponseMs: Math.round(RUN.totalResponseMs), dateKey: dateKey }; saveJSON(D.bestKey, best); }
      updateDailyStreak(dateKey);
    }

    root.innerHTML = '<div class="q-stage result-card bg-result">' +
      '<div class="result-kicker">BIGGER OR SMALLER · ' + esc(D.no) + '</div>' +
      '<h2 class="result-type"><span>' + esc(gi.label) + '</span></h2>' +
      '<p class="result-tagline">' + esc(RUN.mode === "daily" ? t("dailyComplete") : t("practiceComplete")) + '</p>' +
      '<div class="bg-emoji-row" aria-label="' + esc(emoji10) + '"><span>' + esc(emoji10) + '</span><b>' + correct + ' / 10</b></div>' +
      '<div class="score-ring"><div class="score-facts">' +
        '<div><span>' + esc(t("scoreLabel")) + '</span><b>' + esc(nfmt(score)) + ' / 1,000</b></div>' +
        '<div><span>' + esc(t("gradeLabel")) + '</span><b>' + esc(g.grade) + '</b></div>' +
        '<div><span>' + esc(t("correctCount")) + ' · ' + esc(t("wrongCount")) + '</span><b>' + correct + ' · ' + RUN.wrong + '</b></div>' +
        '<div><span>' + esc(t("accuracyLabel")) + '</span><b>' + accuracyPct + '%</b></div>' +
        '<div><span>' + esc(t("totalTimeLabel")) + '</span><b>' + (RUN.totalResponseMs / 1000).toFixed(1) + 's</b></div>' +
        '<div><span>' + esc(MODE_LABEL[RUN.mode] || RUN.mode) + '</span><b>' + esc(RUN.mode === "daily" ? dateKey : "PRACTICE") + '</b></div>' +
      '</div></div>' +
      '<div class="result-body"><p>' + esc(gi.summary) + '</p></div>' +
      '<div class="result-col" style="margin-top:6px"><h4>↻ ' + esc(gi.label) + '</h4><p style="margin:0;font-size:14.5px;line-height:1.8">' + esc(gi.tip) + '</p></div>' +
      '<div class="cg-result-extra"><p class="cg-code">' + esc(code) + '</p>' +
        '<p class="cg-note">' + esc(t("emojiShareHint")) + '</p>' +
        (RUN.mode === "daily" ? '<p class="cg-streak">' + esc(t("dailyStreakLabel", { days: streak.currentStreak })) + '</p>' : '<p class="cg-note">' + esc(t("practiceNote")) + '</p>') +
      '</div>' +
      '<div class="result-actions">' +
        '<button class="btn btn-primary btn-sm" id="bgAgain">' + esc(t("playAgain")) + '</button>' +
        (RUN.mode === "practice" ? '<button class="btn btn-primary btn-sm" id="bgMore">' + esc(t("startPractice")) + ' →</button>' : '<button class="btn btn-ghost btn-sm" id="bgBackDaily">' + esc(t("backToDaily")) + '</button>') +
        '<button class="btn btn-ghost btn-sm" id="bgCopy">' + esc(t("copyResult")) + '</button>' +
        '<button class="btn btn-ghost btn-sm" id="bgShare">' + esc(t("shareResult")) + '</button>' +
      '</div>' +
      '<p class="cg-note">' + esc(t("disclaimerShort")) + ' · ' + esc(D.disclaimer[L] || D.disclaimer.ko) + '</p>' +
      '</div>';

    document.getElementById("bgAgain").addEventListener("click", renderIntro);
    var more = document.getElementById("bgMore");
    if (more) more.addEventListener("click", function () { startSession("practice", kstDateKey(0)); });
    var bd = document.getElementById("bgBackDaily");
    if (bd) bd.addEventListener("click", renderIntro);
    document.getElementById("bgCopy").addEventListener("click", function () { window.QACopy(copyText, t("copied")); });
    document.getElementById("bgShare").addEventListener("click", function () {
      window.QAShare((D.i18nSummary[L] || D.i18nSummary.ko).title, shareText + " " + code, location.origin + location.pathname);
    });

    if (RUN.mode === "daily" && window.PGLeaderboard) {
      window.PGLeaderboard.attach(root, "bigger_or_smaller", score, g.grade + " · " + correct + "/10");
    }
  }

  if (!D.pairs || !D.pairs.length) { root.innerHTML = '<p class="lb-empty">' + esc(D.title || "") + '</p>'; return; }
  renderIntro();
})();
