/* 팔레트 : PLAYGROUND — NO.20 멘탈 매스 60초 스피드런 engine (window.PG_MENTAL_MATH)
 * 60초 · 6주제×3난이도 생성기 18종 · 클래식/실생활 · 서든데스 옵션 · C~S+ · TOP 10(mental_math) */
(function () {
  "use strict";
  var root = document.getElementById("mathApp");
  if (!root) return;
  var D = window.PG_MENTAL_MATH;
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
  function locale() { return { ko: "ko-KR", en: "en-US", ja: "ja-JP", zh: "zh-CN", es: "es-ES", fr: "fr-FR" }[L] || "ko-KR"; }
  function nfmt(n) { try { return Number(n).toLocaleString(locale()); } catch (e) { return String(n); } }
  function num(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function kstDateKey(offsetDays) {
    var d = new Date(Date.now() + 9 * 3600 * 1000 + (offsetDays || 0) * 86400000);
    return d.toISOString().slice(0, 10);
  }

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
      t = (t ^ (t + Math.imul(t ^ (t >>> 7), t | 61))) >>> 0;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- question generator (matched to sampleQuestionSet 18/18) ---------- */
  var CONV = {
    length: [["km", "m", 1000], ["m", "cm", 100], ["cm", "mm", 10]],
    mass: [["kg", "g", 1000], ["g", "mg", 1000]],
    volume: [["L", "mL", 1000]],
    time: [["h", "min", 60], ["min", "s", 60], ["day", "h", 24]]
  };
  function genQuestion(topic, diff, rng) {
    function ri(lo, hi) { return lo + Math.floor(rng() * (hi - lo + 1)); }
    function pick(arr) { return arr[Math.floor(rng() * arr.length)]; }
    if (topic === "add_sub") {
      var op = rng() < 0.5 ? "add" : "sub";
      var range = diff === "easy" ? [1, 20] : (diff === "medium" ? [10, 99] : [100, 999]);
      var a = ri(range[0], range[1]), b = ri(range[0], range[1]);
      if (op === "sub" && b > a) { var tmp = a; a = b; b = tmp; }
      return { topic: topic, difficulty: diff, variant: op, params: { a: a, b: b }, answer: op === "add" ? a + b : a - b };
    }
    if (topic === "mul_div") {
      var mop = (diff === "easy" ? (rng() < 0.6 ? "mul" : "div") : (rng() < 0.5 ? "mul" : "div"));
      if (mop === "mul") {
        var ma, mb;
        if (diff === "easy") { ma = ri(2, 9); mb = ri(2, 9); }
        else if (diff === "medium") { ma = ri(11, 29); mb = ri(2, 9); }
        else { ma = ri(12, 49); mb = ri(3, 9); }
        return { topic: topic, difficulty: diff, variant: "mul", params: { a: ma, b: mb }, answer: ma * mb };
      }
      var db, q;
      if (diff === "easy") { db = ri(2, 9); q = ri(2, 9); }
      else if (diff === "medium") { db = ri(2, 9); q = ri(11, 20); }
      else { db = ri(3, 9); q = ri(11, 99); }
      return { topic: topic, difficulty: diff, variant: "div", params: { a: db * q, b: db }, answer: q };
    }
    if (topic === "percent") {
      var pl = diff === "easy" ? [10, 20, 25, 50] : (diff === "medium" ? [5, 10, 15, 20, 25, 30, 40, 60, 75] : [5, 15, 25, 35, 45, 55, 65, 75, 85, 95]);
      var br = diff === "easy" ? [1, 9] : (diff === "medium" ? [1, 24] : [1, 45]);
      var pct = pick(pl), base = 20 * ri(br[0], br[1]);
      return { topic: topic, difficulty: diff, variant: "percent_of", params: { base: base, pct: pct }, answer: base * pct / 100 };
    }
    if (topic === "discount") {
      var variant, rate, price;
      if (diff === "easy") { rate = pick([10, 20, 25, 50]); price = 1000 * ri(2, 18); variant = "apply"; }
      else if (diff === "medium") { variant = pick(["apply", "rate"]); rate = pick([5, 10, 15, 20, 25, 30, 40, 50]); price = 1000 * ri(5, 46); }
      else { variant = pick(["apply", "rate", "original"]); rate = pick([5, 15, 20, 25, 30, 35, 40, 45, 50, 60, 70]); price = 1000 * ri(10, 91); }
      var sale = price * (100 - rate) / 100;
      var ans = variant === "apply" ? sale : (variant === "rate" ? rate : price);
      return { topic: topic, difficulty: diff, variant: variant, params: { price: price, rate: rate, salePrice: sale }, answer: ans };
    }
    if (topic === "ratio") {
      if (diff === "easy") {
        var unit = 500 * ri(1, 8), ra = ri(2, 5), rb = ri(2, 9);
        if (rb === ra) rb = ra + 1;
        return { topic: topic, difficulty: diff, variant: "unit_price", params: { a: ra, b: rb, total: unit * ra }, answer: unit * rb };
      }
      if (diff === "medium") {
        var rv = pick(["unit_price", "count_for_total"]), unit2 = 200 * ri(1, 15), ma2 = ri(2, 5), mb2 = ri(3, 9);
        if (mb2 === ma2) mb2 = ma2 + 1;
        if (rv === "unit_price") return { topic: topic, difficulty: diff, variant: rv, params: { a: ma2, b: mb2, total: unit2 * ma2 }, answer: unit2 * mb2 };
        return { topic: topic, difficulty: diff, variant: rv, params: { a: ma2, b: mb2, total: unit2 * ma2, total2: unit2 * mb2 }, answer: mb2 };
      }
      var pair = pick([[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [5, 8], [3, 7]]);
      var k = ri(2, 9);
      return { topic: topic, difficulty: diff, variant: "proportion", params: { a: pair[0], b: pair[1], c: pair[0] * k }, answer: pair[1] * k };
    }
    /* unit */
    if (diff === "easy") {
      var fam = pick(["length", "mass", "volume", "time"]);
      var cp = pick(CONV[fam]);
      var ua = ri(2, 9);
      return { topic: topic, difficulty: diff, variant: "simple", params: { a: ua, from: cp[0], to: cp[1] }, answer: ua * cp[2] };
    }
    if (diff === "medium") {
      var fam2 = pick(["length", "mass", "volume", "time"]);
      var cp2 = pick(CONV[fam2]);
      var dir = pick(["forward", "reverse"]);
      if (dir === "forward") {
        var fa = ri(2, 9);
        return { topic: topic, difficulty: diff, variant: "simple", params: { a: fa, from: cp2[0], to: cp2[1] }, answer: fa * cp2[2] };
      }
      var rk = ri(2, 9);
      return { topic: topic, difficulty: diff, variant: "simple", params: { a: rk * cp2[2], from: cp2[1], to: cp2[0] }, answer: rk };
    }
    var hfam = pick(["time", "mass", "volume"]);
    if (hfam === "time") {
      var hh = ri(1, 5), mm = ri(1, 11) * 5;
      return { topic: topic, difficulty: diff, variant: "mixed_time", params: { h: hh, m: mm }, answer: hh * 60 + mm };
    }
    if (hfam === "mass") {
      var kg = ri(1, 5), g = ri(1, 9) * 100;
      return { topic: topic, difficulty: diff, variant: "mixed_mass", params: { kg: kg, g: g }, answer: kg * 1000 + g };
    }
    var lv = ri(1, 5), ml = ri(1, 9) * 100;
    return { topic: topic, difficulty: diff, variant: "mixed_volume", params: { L: lv, mL: ml }, answer: lv * 1000 + ml };
  }

  function promptFor(q) {
    var tpl = (D.promptTemplates[q.topic] && D.promptTemplates[q.topic][q.variant] && (D.promptTemplates[q.topic][q.variant][L] || D.promptTemplates[q.topic][q.variant].ko)) || "";
    var out = tpl;
    Object.keys(q.params).forEach(function (k) {
      var v = q.params[k];
      var str = typeof v === "number" ? (Math.abs(v) >= 1000 ? num(v) : String(v)) : String(v);
      out = out.split("{" + k + "}").join(str);
    });
    return out;
  }
  function difficultyFor(correctCount) {
    var tiers = D.difficultyRamp.tiers;
    for (var i = 0; i < tiers.length; i++) {
      var t2 = tiers[i];
      if (correctCount >= t2.minSolved && (t2.maxSolved == null || correctCount <= t2.maxSolved)) return t2.difficulty;
    }
    return "hard";
  }

  /* ---------- storage ---------- */
  function loadJSON(key) { try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function saveJSON(key, obj) { try { localStorage.setItem(key, JSON.stringify(obj)); } catch (e) {} }
  var best = loadJSON(D.bestKey);
  var dailyStreak = loadJSON(D.dailyStreakRule.storageKey) || { currentStreak: 0, longestStreak: 0, lastPlayedDate: "", bestScore: 0, earnedBadges: [] };
  function updateDailyStreak(score) {
    var today = kstDateKey(0), last = dailyStreak.lastPlayedDate || "";
    if (last === today) { /* keep */ }
    else if (last && last === kstDateKey(-1)) dailyStreak.currentStreak = (dailyStreak.currentStreak || 0) + 1;
    else dailyStreak.currentStreak = 1;
    dailyStreak.lastPlayedDate = today;
    if ((dailyStreak.currentStreak || 0) > (dailyStreak.longestStreak || 0)) dailyStreak.longestStreak = dailyStreak.currentStreak;
    dailyStreak.bestScore = Math.max(dailyStreak.bestScore || 0, score);
    if (!dailyStreak.earnedBadges) dailyStreak.earnedBadges = [];
    (D.dailyStreakRule.milestones || []).forEach(function (m) {
      if (dailyStreak.currentStreak >= m.days && dailyStreak.earnedBadges.indexOf(m.badgeId) === -1) dailyStreak.earnedBadges.push(m.badgeId);
    });
    saveJSON(D.dailyStreakRule.storageKey, dailyStreak);
  }

  /* ---------- state ---------- */
  var state = { phase: "intro", mode: D.modes.defaultMode || "classic", suddenDeath: false };
  var run = { seed: "", qIndex: -1, current: null, prompt: "", input: "", score: 0, correct: 0, wrong: 0, streak: 0, maxStreak: 0, questionShownAt: 0, deadline: 0, tickId: null, keyHandler: null, topicOffset: 0 };
  function clearTick() { if (run.tickId) { clearInterval(run.tickId); run.tickId = null; } }
  function removeKeys() { if (run.keyHandler) { document.removeEventListener("keydown", run.keyHandler); run.keyHandler = null; } }

  function gradeFor(score) {
    for (var i = 0; i < D.grades.length; i++) {
      var g = D.grades[i];
      if (score >= g.minScore && (g.maxScore == null || score <= g.maxScore)) return g;
    }
    return D.grades[0];
  }
  function modeLabel(m) { return m === "life" ? t("modeLife") : t("modeClassic"); }

  /* ---------- intro ---------- */
  function renderIntro() {
    clearTick(); removeKeys();
    state.phase = "intro";
    var steps = (D.howToPlay[L] || D.howToPlay.ko || []).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
    root.innerHTML = '<div class="q-stage mm-intro">' +
      '<div class="result-kicker">MENTAL MATH · ' + esc(D.no) + '</div>' +
      '<h2 class="cg-title">' + esc((D.i18nSummary[L] || D.i18nSummary.ko).title) + '</h2>' +
      '<p class="lead cg-lead">' + esc((D.i18nSummary[L] || D.i18nSummary.ko).subtitle) + '</p>' +
      '<div class="quiz-badges cg-center">' +
        '<span class="badge">' + esc(D.category) + '</span>' +
        '<span class="badge">' + esc(D.badge) + '</span>' +
        '<span class="badge gold">' + esc(t("bestLabel")) + ' ' + (best && best.score != null ? esc(nfmt(best.score)) + " · " + esc(best.grade || "") : "—") + '</span>' +
      '</div>' +
      '<div class="mm-modes" role="group" aria-label="' + esc(t("startRun")) + '">' +
        '<button type="button" class="mm-mode" data-mode="classic"><b>' + esc(t("modeClassic")) + '</b><span>' + esc(t("modeClassicDesc")) + '</span></button>' +
        '<button type="button" class="mm-mode" data-mode="life"><b>' + esc(t("modeLife")) + '</b><span>' + esc(t("modeLifeDesc")) + '</span></button>' +
      '</div>' +
      '<label class="mm-sd"><input type="checkbox" id="mmSD"> <span><b>' + esc(t("suddenDeathToggle")) + '</b> — ' + esc(t("suddenDeathDesc")) + '</span></label>' +
      '<div class="seq-howto"><ul>' + steps + '</ul></div>' +
      '<p class="cg-note">' + esc(t("skipNote")) + ' ' + esc(t("integerNote")) + '</p>' +
      '<button class="btn btn-primary" id="mmStart" style="margin-top:16px">' + esc(t("startRun")) + ' →</button>' +
      '<p class="cg-note">' + esc(D.disclaimer[L] || D.disclaimer.ko) + '</p>' +
      '</div>';

    function syncModes() {
      root.querySelectorAll(".mm-mode").forEach(function (b) { b.classList.toggle("active", b.getAttribute("data-mode") === state.mode); });
    }
    syncModes();
    root.querySelectorAll(".mm-mode").forEach(function (b) {
      b.addEventListener("click", function () { state.mode = b.getAttribute("data-mode"); syncModes(); });
    });
    var sd = document.getElementById("mmSD");
    sd.checked = !!state.suddenDeath;
    sd.addEventListener("change", function () { state.suddenDeath = !!sd.checked; });
    document.getElementById("mmStart").addEventListener("click", startRun);
  }

  /* ---------- run ---------- */
  function startRun() {
    clearTick(); removeKeys();
    state.phase = "run";
    run.seed = "mm-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
    run.qIndex = -1; run.current = null; run.input = ""; run.score = 0; run.correct = 0; run.wrong = 0; run.streak = 0; run.maxStreak = 0;
    run.deadline = Date.now() + (D.runRules.durationMs || 60000);
    var cycle = D.topicCycle[state.mode] || D.topicCycle.classic;
    run.topicOffset = fnv1a32(run.seed) % cycle.length;

    root.innerHTML = '<div class="q-stage mm-run">' +
      '<div class="ct-hud mm-hud">' +
        '<div class="ct-pill">' + esc(t("scoreLabel")) + ' <b id="mmScore">0</b></div>' +
        '<div class="ct-pill">' + esc(t("timeLeft")) + ' <b id="mmTime">60</b></div>' +
        '<div class="ct-pill">' + esc(t("correctCountLabel")) + ' <b id="mmCorrect">0</b></div>' +
        '<div class="ct-pill">' + esc(t("streakLabel")) + ' <b id="mmStreak">0</b></div>' +
      '</div>' +
      '<div class="mm-meta"><span id="mmTopic"></span><span id="mmDiff"></span><span>' + esc(modeLabel(state.mode)) + (state.suddenDeath ? ' · ' + esc(t("suddenDeathToggle")) : '') + '</span></div>' +
      '<div class="mm-prompt" id="mmPrompt">—</div>' +
      '<div class="mm-answer" id="mmAnswer" aria-live="polite"></div>' +
      '<p class="mm-feedback" id="mmFeedback" role="status"></p>' +
      '<div class="mm-pad" id="mmPad">' +
        '<button type="button" class="mm-key" data-k="1">1</button><button type="button" class="mm-key" data-k="2">2</button><button type="button" class="mm-key" data-k="3">3</button>' +
        '<button type="button" class="mm-key" data-k="4">4</button><button type="button" class="mm-key" data-k="5">5</button><button type="button" class="mm-key" data-k="6">6</button>' +
        '<button type="button" class="mm-key" data-k="7">7</button><button type="button" class="mm-key" data-k="8">8</button><button type="button" class="mm-key" data-k="9">9</button>' +
        '<button type="button" class="mm-key mm-key-fn" data-k="C" aria-label="Clear">C</button><button type="button" class="mm-key" data-k="0">0</button><button type="button" class="mm-key mm-key-fn" data-k="BS" aria-label="Backspace">⌫</button>' +
        '<button type="button" class="mm-key mm-key-ok" data-k="OK" id="mmSubmit">' + esc(t("submit")) + '</button>' +
      '</div>' +
      '</div>';

    root.querySelectorAll(".mm-key").forEach(function (b) {
      b.addEventListener("click", function () { onKey(b.getAttribute("data-k")); });
    });
    run.keyHandler = function (e) {
      if (state.phase !== "run") return;
      if (/^[0-9]$/.test(e.key)) { onKey(e.key); e.preventDefault(); }
      else if (e.key === "Backspace") { onKey("BS"); e.preventDefault(); }
      else if (e.key === "Enter") { onKey("OK"); e.preventDefault(); }
      else if (e.key === "Escape") { onKey("C"); }
    };
    document.addEventListener("keydown", run.keyHandler);

    run.tickId = setInterval(tick, 100);
    nextQuestion();
  }

  function tick() {
    if (state.phase !== "run") { clearTick(); return; }
    var left = Math.max(0, run.deadline - Date.now());
    var el = document.getElementById("mmTime");
    if (el) el.textContent = String(Math.ceil(left / 1000));
    if (left <= 0) endRun("timeUp");
  }

  function updateHud() {
    var s = document.getElementById("mmScore"), c = document.getElementById("mmCorrect"), st = document.getElementById("mmStreak");
    if (s) s.textContent = nfmt(run.score);
    if (c) c.textContent = String(run.correct);
    if (st) st.textContent = String(run.streak);
    var tm = document.getElementById("mmTime");
    if (tm) tm.textContent = String(Math.max(0, Math.ceil((run.deadline - Date.now()) / 1000)));
  }

  function setPromptView() {
    var pr = document.getElementById("mmPrompt");
    if (pr) pr.textContent = run.prompt;
    var an = document.getElementById("mmAnswer");
    if (an) an.textContent = run.input === "" ? "—" : run.input;
    var topicEl = document.getElementById("mmTopic");
    if (topicEl && run.current) {
      var top = (D.topics || []).filter(function (x) { return x.id === run.current.topic; })[0];
      topicEl.textContent = top ? (top.labelI18n[L] || top.labelI18n.ko) : "";
    }
    var diffEl = document.getElementById("mmDiff");
    if (diffEl && run.current) diffEl.textContent = t("difficultyLabel") + " · " + t(run.current.difficulty);
  }

  function nextQuestion() {
    if (state.phase !== "run") return;
    if (Date.now() >= run.deadline) { endRun("timeUp"); return; }
    run.qIndex++;
    var cycle = D.topicCycle[state.mode] || D.topicCycle.classic;
    var topic = cycle[(run.qIndex + run.topicOffset) % cycle.length];
    var diff = difficultyFor(run.correct);
    var qSeed = (fnv1a32(run.seed) + Math.imul(run.qIndex + 1, 0x9E3779B1)) >>> 0;
    var rng = mulberry32(qSeed);
    run.current = genQuestion(topic, diff, rng);
    run.prompt = promptFor(run.current);
    run.input = "";
    run.questionShownAt = Date.now();
    var fb = document.getElementById("mmFeedback");
    if (fb) { fb.textContent = ""; fb.className = "mm-feedback"; }
    setPromptView();
    updateHud();
  }

  function onKey(k) {
    if (state.phase !== "run" || !run.current) return;
    if (k === "C") { run.input = ""; setPromptView(); return; }
    if (k === "BS") { run.input = run.input.slice(0, -1); setPromptView(); return; }
    if (k === "OK") { submitAnswer(); return; }
    if (/^[0-9]$/.test(k)) {
      if (run.input.length >= 7) return;
      if (run.input === "0") run.input = "";
      run.input += k;
      setPromptView();
    }
  }

  function submitAnswer() {
    if (state.phase !== "run" || !run.current || run.input === "") return;
    var value = parseInt(run.input, 10);
    var responseMs = Date.now() - run.questionShownAt;
    var fb = document.getElementById("mmFeedback");
    if (value === run.current.answer) {
      run.streak++;
      if (run.streak > run.maxStreak) run.maxStreak = run.streak;
      var diffBonus = (D.scoring.difficultyBonus && D.scoring.difficultyBonus[run.current.difficulty]) || 0;
      var speedBonus = Math.max(0, Math.min(D.scoring.speedBonusMax || 30, Math.floor((D.scoring.speedBonusMax || 30) * Math.max(0, 1 - responseMs / (D.scoring.speedBonusWindowMs || 6000)))));
      var streakBonus = Math.min(run.streak - 1, 10) * (D.scoring.streakBonusPerStep || 10);
      var pts = (D.scoring.basePoints || 100) + diffBonus + speedBonus + streakBonus;
      run.score += pts;
      run.correct++;
      var ms = (D.streakRule.milestones || []).filter(function (m) { return m.count === run.streak; })[0];
      if (fb) {
        fb.className = "mm-feedback is-ok";
        fb.textContent = "✓ " + t("correct") + " +" + pts + (ms ? " · " + (ms.labelI18n[L] || ms.labelI18n.ko) : "");
      }
      updateHud();
      setTimeout(function () { if (state.phase === "run") nextQuestion(); }, 320);
    } else {
      run.wrong++;
      run.streak = 0;
      if (fb) { fb.className = "mm-feedback is-no"; fb.textContent = "✕ " + t("wrong"); }
      updateHud();
      if (state.suddenDeath) {
        setTimeout(function () { if (state.phase === "run") endRun("suddenDeathEnd"); }, 420);
      } else {
        setTimeout(function () { if (state.phase === "run") nextQuestion(); }, 420);
      }
    }
  }

  /* ---------- result ---------- */
  function fmtTpl(s, vars) {
    if (s == null) return "";
    Object.keys(vars || {}).forEach(function (k) { s = s.split("{" + k + "}").join(String(vars[k])); });
    return s;
  }

  function endRun(reason) {
    if (state.phase !== "run") return;
    state.phase = "result";
    clearTick(); removeKeys();
    var g = gradeFor(run.score);
    var gi = (g.i18n && (g.i18n[L] || g.i18n.ko)) || { label: g.grade, summary: "", tip: "" };
    var dateKey = kstDateKey(0);
    var modeTag = (state.mode === "life" ? "LIFE" : "CLASSIC") + (state.suddenDeath ? "-SD" : "");
    var shareCode = "MATH-" + modeTag + "-" + run.score + "-" + run.correct + "-" + run.maxStreak + "-" + g.grade;
    var isBest = !best || run.score > (best.score || 0);
    if (isBest) { best = { score: run.score, grade: g.grade, mode: state.mode, suddenDeath: state.suddenDeath, dateKey: dateKey }; saveJSON(D.bestKey, best); }
    updateDailyStreak(run.score);

    var tpl = (D.shareTemplates && (D.shareTemplates[L] || D.shareTemplates.ko)) || {};
    var vars = {
      dateKey: dateKey, grade: g.grade, score: run.score, correctCount: run.correct, maxStreak: run.maxStreak,
      SD: state.suddenDeath ? " · " + t("suddenDeathToggle") : "", code: shareCode
    };
    var copyText = fmtTpl(tpl.copy, vars) + "\n" + (tpl.hashtags || []).join(" ");
    var shareText = fmtTpl(tpl.share, vars);
    var reasonText = reason === "suddenDeathEnd" ? t("suddenDeathEnd") : (reason === "timeUp" ? t("timeUp") : t("runEnded"));

    root.innerHTML = '<div class="q-stage result-card">' +
      '<div class="result-kicker">MENTAL MATH · ' + esc(D.no) + '</div>' +
      '<h2 class="result-type"><span>' + esc(t("runEnded")) + '</span></h2>' +
      '<p class="result-tagline">' + esc(gi.label) + '</p>' +
      '<p class="mm-reason">' + esc(reasonText) + ' · ' + esc(modeLabel(state.mode)) + (state.suddenDeath ? ' · ' + esc(t("suddenDeathToggle")) : '') + '</p>' +
      '<div class="score-ring"><div class="score-facts">' +
        '<div><span>' + esc(t("scoreLabel")) + '</span><b>' + esc(nfmt(run.score)) + '</b></div>' +
        '<div><span>' + esc(t("gradeLabel")) + '</span><b>' + esc(g.grade) + '</b></div>' +
        '<div><span>' + esc(t("correctCountLabel")) + '</span><b>' + run.correct + '</b></div>' +
        '<div><span>' + esc(t("maxStreakLabel")) + '</span><b>' + run.maxStreak + '</b></div>' +
        '<div><span>' + esc(t("wrong")) + '</span><b>' + run.wrong + '</b></div>' +
        '<div><span>' + esc(t("bestLabel")) + '</span><b>' + (best ? esc(nfmt(best.score)) : '—') + '</b></div>' +
      '</div></div>' +
      '<div class="result-body"><p>' + esc(gi.summary) + '</p></div>' +
      '<div class="result-col" style="margin-top:6px"><h4>↻ ' + esc(gi.label) + '</h4><p style="margin:0;font-size:14.5px;line-height:1.8">' + esc(gi.tip) + '</p></div>' +
      '<p class="cg-code">' + esc(shareCode) + '</p>' +
      '<p class="cg-note">' + esc(t("dailyNote")) + '</p>' +
      '<div class="result-actions">' +
        '<button class="btn btn-primary btn-sm" id="mmAgain">' + esc(t("playAgain")) + '</button>' +
        '<button class="btn btn-ghost btn-sm" id="mmCopy">' + esc(t("copyResult")) + '</button>' +
        '<button class="btn btn-ghost btn-sm" id="mmShare">' + esc(t("shareResult")) + '</button>' +
      '</div>' +
      '<p class="cg-note">' + esc(D.disclaimer[L] || D.disclaimer.ko) + '</p>' +
      '</div>';

    document.getElementById("mmAgain").addEventListener("click", renderIntro);
    document.getElementById("mmCopy").addEventListener("click", function () { window.QACopy(copyText, t("copied")); });
    document.getElementById("mmShare").addEventListener("click", function () {
      window.QAShare(D.title, shareText + " " + shareCode, location.origin + location.pathname);
    });

    if (window.PGLeaderboard) {
      var detail = g.grade + " · " + run.correct + " · " + modeTag;
      window.PGLeaderboard.attach(root, "mental_math", run.score, detail);
    }
  }

  renderIntro();
})();
