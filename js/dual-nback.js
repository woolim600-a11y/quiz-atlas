/* 팔레트 : PLAYGROUND — NO.19 듀얼 N-백 입문 챌린지 engine (window.PG_DUAL_NBACK)
 * 3×3 8활성칸 · 10초 튜토리얼 4스텝 · 3블록(20+n문항) · 1~3-Back 적응형 · C~S+ · TOP 10(dual_nback) */
(function () {
  "use strict";
  var root = document.getElementById("nbackApp");
  if (!root) return;
  var D = window.PG_DUAL_NBACK;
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
  /* sequenceGenerator: posSeed/letSeed = fnv1a32('{sessionSeed}|block{i}|n{n}|pos|let') */
  function genStream(seed, pool, trials, n) {
    var rng = mulberry32(seed);
    var target = Math.round(0.3 * trials);
    var matches = {}, picked = 0;
    for (var attempt = 0; attempt <= 50 && picked < target; attempt++) {
      var cand = [];
      for (var x = n; x < trials; x++) cand.push(x);
      for (var i = cand.length - 1; i > 0; i--) {
        var j = Math.floor(rng() * (i + 1));
        var tmp = cand[i]; cand[i] = cand[j]; cand[j] = tmp;
      }
      matches = {}; picked = 0;
      for (var c = 0; c < cand.length && picked < target; c++) {
        var tt = cand[c];
        if (matches[tt - 1] || matches[tt + 1]) continue;
        matches[tt] = true; picked++;
      }
    }
    var seq = [], flags = [];
    for (var t2 = 0; t2 < trials; t2++) {
      if (t2 < n) {
        seq.push(pool[Math.floor(rng() * pool.length)]);
      } else if (matches[t2]) {
        seq.push(seq[t2 - n]);
      } else {
        var ex = seq[t2 - n];
        var opts = pool.filter(function (v) { return v !== ex; });
        seq.push(opts[Math.floor(rng() * opts.length)]);
      }
      flags.push(t2 >= n && seq[t2] === seq[t2 - n]);
    }
    return { seq: seq, flags: flags };
  }

  /* ---------- storage ---------- */
  function loadJSON(key) { try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function saveJSON(key, obj) { try { localStorage.setItem(key, JSON.stringify(obj)); } catch (e) {} }
  var best = loadJSON(D.bestKey);
  var streak = loadJSON(D.streakRule.storageKey) || { currentStreak: 0, longestStreak: 0, lastPlayedDate: "", bestScore: 0, highestN: 0, earnedBadges: [] };
  function updateStreak(score, highestN) {
    var today = kstDateKey(0), last = streak.lastPlayedDate || "";
    if (last === today) { /* keep */ }
    else if (last && kstDateKey(-1) === last) streak.currentStreak = (streak.currentStreak || 0) + 1;
    else streak.currentStreak = 1;
    streak.lastPlayedDate = today;
    if ((streak.currentStreak || 0) > (streak.longestStreak || 0)) streak.longestStreak = streak.currentStreak;
    streak.bestScore = Math.max(streak.bestScore || 0, score);
    streak.highestN = Math.max(streak.highestN || 0, highestN);
    if (!streak.earnedBadges) streak.earnedBadges = [];
    (D.streakRule.milestones || []).forEach(function (m) {
      if (streak.currentStreak >= m.days && streak.earnedBadges.indexOf(m.badgeId) === -1) streak.earnedBadges.push(m.badgeId);
    });
    saveJSON(D.streakRule.storageKey, streak);
  }

  /* ---------- state ---------- */
  var state = {
    phase: "intro", audioOn: false, tutorialIdx: 0,
    sessionSeed: "", blockIndex: 0, n: 1, blocks: [],
    trial: 0, trials: 0, pos: null, letStream: null,
    pressesPos: {}, pressesLet: {},
    currentPosPressed: false, currentLetPressed: false, trialActive: false,
    trialStartAt: 0
  };
  var timers = [];
  function later(fn, ms) {
    var id = window.setTimeout(function () {
      timers = timers.filter(function (x) { return x !== id; });
      fn();
    }, Math.max(1, ms));
    timers.push(id);
    return id;
  }
  function clearTimers() { timers.forEach(function (x) { clearTimeout(x); }); timers = []; }

  function boardCellsHtml() {
    var html = "";
    var active = D.board.activeCells;
    for (var i = 0; i < 9; i++) {
      var isActive = active.indexOf(i) !== -1;
      html += '<div class="nb-cell' + (isActive ? " is-active" : " is-center") + '" data-cell="' + i + '"></div>';
    }
    return html;
  }

  function speakLetter(ch) {
    if (!state.audioOn) return;
    try {
      if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === "undefined") return;
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(ch);
      u.lang = { ko: "ko-KR", en: "en-US", ja: "ja-JP", zh: "zh-CN", es: "es-ES", fr: "fr-FR" }[L] || "en-US";
      u.rate = 0.9;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  /* ---------- intro ---------- */
  function renderIntro() {
    clearTimers();
    state.phase = "intro";
    var steps = (D.howToPlay[L] || D.howToPlay.ko || []).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
    var hasTts = !!(window.speechSynthesis && typeof SpeechSynthesisUtterance !== "undefined");
    root.innerHTML = '<div class="q-stage nb-intro">' +
      '<div class="result-kicker">DUAL N-BACK · ' + esc(D.no) + '</div>' +
      '<h2 class="cg-title">' + esc((D.i18nSummary[L] || D.i18nSummary.ko).title) + '</h2>' +
      '<p class="lead cg-lead">' + esc((D.i18nSummary[L] || D.i18nSummary.ko).subtitle) + '</p>' +
      '<div class="quiz-badges cg-center">' +
        '<span class="badge">' + esc(D.category) + '</span>' +
        '<span class="badge">' + esc(D.badge) + '</span>' +
        '<span class="badge gold">' + esc(t("bestLabel")) + ' ' + (best && best.score != null ? esc(nfmt(best.score)) + " · " + esc(best.grade || "") + " · " + esc(best.highestN || 1) + "-Back" : "—") + '</span>' +
      '</div>' +
      '<div class="nb-audio-row">' +
        '<button type="button" class="btn btn-ghost btn-sm" id="nbAudio">' + esc(state.audioOn ? t("audioOn") : t("audioOff")) + '</button>' +
      '</div>' +
      '<p class="cg-note">' + esc(t("audioNote")) + '</p>' +
      '<div class="seq-howto"><ul>' + steps + '</ul></div>' +
      '<p class="cg-note">' + esc(t("bothStreamsNote")) + ' ' + esc(D.disclaimer[L] || D.disclaimer.ko) + '</p>' +
      '<button class="btn btn-primary" id="nbStart" style="margin-top:16px">' + esc(t("startSession")) + ' →</button>' +
      (hasTts ? '' : '<p class="cg-note">' + esc(t("audioOff")) + '</p>') +
      '</div>';
    document.getElementById("nbAudio").addEventListener("click", function () {
      state.audioOn = !state.audioOn;
      renderIntro();
    });
    document.getElementById("nbStart").addEventListener("click", startTutorial);
  }

  /* ---------- tutorial ---------- */
  function tutStep() {
    var steps = D.tutorial.steps;
    return steps[Math.min(state.tutorialIdx, steps.length - 1)];
  }
  function tutCopy(step) {
    var c = step.i18n[L] || step.i18n.ko || {};
    return { title: c.title || "", instruction: c.instruction || "", feedback: c.feedback || "" };
  }

  function startTutorial() {
    clearTimers();
    state.phase = "tutorial";
    state.tutorialIdx = 0;
    renderTutorialStep();
  }

  function renderTutorialStep() {
    clearTimers();
    var step = tutStep();
    var c = tutCopy(step);
    var isLast = state.tutorialIdx === D.tutorial.steps.length - 1;
    var showGrid = step.id !== "letter_match_demo";
    var showBadge = step.id === "letter_match_demo" || step.id === "tap_begin";
    var btnPos = step.id === "position_match_demo" || step.id === "tap_begin";
    var btnLet = step.id === "letter_match_demo" || step.id === "tap_begin";

    root.innerHTML = '<div class="q-stage nb-tutorial">' +
      '<div class="nb-tut-head">' +
        '<span class="nb-tut-step">' + (state.tutorialIdx + 1) + ' / ' + D.tutorial.steps.length + '</span>' +
      '</div>' +
      '<h3 class="nb-tut-title">' + esc(c.title) + '</h3>' +
      '<p class="nb-tut-inst">' + esc(c.instruction) + '</p>' +
      '<div class="nb-board-wrap">' +
        (showGrid ? '<div class="nb-grid" id="nbGrid">' + boardCellsHtml() + '</div>' : '<div class="nb-grid nb-grid-ghost" id="nbGrid" style="visibility:hidden">' + boardCellsHtml() + '</div>') +
        '<div class="nb-letter' + (showBadge ? "" : " is-hidden") + '" id="nbLetter">K</div>' +
      '</div>' +
      '<div class="nb-btns">' +
        (btnPos ? '<button type="button" class="nb-btn nb-btn-pos" id="nbPosBtn">' + esc(t("positionMatch")) + '</button>' : '') +
        (btnLet ? '<button type="button" class="nb-btn nb-btn-let" id="nbLetBtn">' + esc(t("letterMatch")) + '</button>' : '') +
      '</div>' +
      '<p class="nb-feedback" id="nbFeedback" role="status"></p>' +
      '<div class="nb-tut-actions">' +
        (isLast ? '<button type="button" class="btn btn-primary" id="nbBegin">' + esc(t("tutorialBegin")) + '</button>' : '') +
        '<button type="button" class="btn btn-ghost btn-sm" id="nbSkip">' + esc(t("tutorialSkip")) + '</button>' +
      '</div>' +
      '</div>';

    document.getElementById("nbSkip").addEventListener("click", startSession);

    var grid = document.getElementById("nbGrid");
    var letter = document.getElementById("nbLetter");
    var fb = document.getElementById("nbFeedback");
    function light(cell, ms) {
      var el = grid ? grid.querySelector('[data-cell="' + cell + '"]') : null;
      if (el) el.classList.add("lit");
      later(function () { if (el) el.classList.remove("lit"); }, ms);
    }
    function showLetter(ch, ms) {
      if (!letter) return;
      letter.textContent = ch;
      letter.classList.remove("is-hidden");
      letter.classList.add("lit");
      later(function () { letter.classList.remove("lit"); letter.classList.add("is-hidden"); }, ms);
    }

    if (step.id === "watch_position") {
      later(function () { light(step.demo.litCell, step.demo.litDurationMs); }, 250);
      later(function () { if (fb) fb.textContent = c.feedback; }, 1400);
      later(function () { state.tutorialIdx++; renderTutorialStep(); }, 3000);
    } else if (step.id === "position_match_demo") {
      var posBtn = document.getElementById("nbPosBtn");
      var done = false;
      function finishPos() {
        if (done) return; done = true;
        if (fb) fb.textContent = c.feedback;
        if (posBtn) posBtn.classList.add("is-hit");
        later(function () { state.tutorialIdx++; renderTutorialStep(); }, 900);
      }
      if (posBtn) posBtn.addEventListener("click", finishPos);
      later(function () { light(step.demo.trials[0].cell, D.timing.stimulusMs); }, 200);
      later(function () { light(step.demo.trials[1].cell, D.timing.stimulusMs); }, 1500);
      later(function () { finishPos(); }, 3000);
    } else if (step.id === "letter_match_demo") {
      var letBtn = document.getElementById("nbLetBtn");
      var done2 = false;
      function finishLet() {
        if (done2) return; done2 = true;
        if (fb) fb.textContent = c.feedback;
        if (letBtn) letBtn.classList.add("is-hit");
        later(function () { state.tutorialIdx++; renderTutorialStep(); }, 800);
      }
      if (letBtn) letBtn.addEventListener("click", finishLet);
      later(function () { showLetter(step.demo.trials[0].letter, D.timing.stimulusMs); }, 200);
      later(function () { showLetter(step.demo.trials[1].letter, D.timing.stimulusMs); }, 1100);
      later(function () { finishLet(); }, 2600);
    } else {
      var beginBtn = document.getElementById("nbBegin");
      if (beginBtn) beginBtn.addEventListener("click", startSession);
    }
  }

  /* ---------- session ---------- */
  function startSession() {
    clearTimers();
    state.phase = "session";
    state.sessionSeed = "nb-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
    state.blockIndex = 0;
    state.n = D.sessionRule.startLevel || 1;
    state.blocks = [];
    startBlock();
  }

  function startBlock() {
    clearTimers();
    var n = state.n;
    var trials = 20 + n;
    var posSeed = fnv1a32(state.sessionSeed + "|block" + state.blockIndex + "|n" + n + "|pos");
    var letSeed = fnv1a32(state.sessionSeed + "|block" + state.blockIndex + "|n" + n + "|let");
    state.pos = genStream(posSeed, D.board.activeCells, trials, n);
    state.letStream = genStream(letSeed, D.board.letterPool, trials, n);
    state.trials = trials;
    state.pressesPos = {};
    state.pressesLet = {};
    state.trial = 0;

    root.innerHTML = '<div class="q-stage nb-stage">' +
      '<div class="nb-hud">' +
        '<div class="ct-pill">' + esc(t("blockProgress", { current: state.blockIndex + 1, total: D.sessionRule.blocksPerSession })) + '</div>' +
        '<div class="ct-pill">' + esc(t("nBackBadge", { n: n })) + '</div>' +
        '<div class="ct-pill">' + esc(t("trialProgress", { current: 0, total: trials })) + '</div>' +
      '</div>' +
      '<div class="nb-stage-intro" id="nbStageIntro">' +
        '<div class="nb-big">' + esc(t("blockLabel", { n: state.blockIndex + 1 })) + '</div>' +
        '<p>' + esc(t("nBackBadge", { n: n })) + ' · ' + esc(t("bothStreamsNote")) + '</p>' +
      '</div>' +
      '<div class="nb-play is-hidden" id="nbPlay">' +
        '<div class="nb-board-wrap">' +
          '<div class="nb-grid" id="nbGrid">' + boardCellsHtml() + '</div>' +
          '<div class="nb-letter is-hidden" id="nbLetter">C</div>' +
        '</div>' +
        '<div class="nb-btns">' +
          '<button type="button" class="nb-btn nb-btn-pos" id="nbPosBtn">' + esc(t("positionMatch")) + '</button>' +
          '<button type="button" class="nb-btn nb-btn-let" id="nbLetBtn">' + esc(t("letterMatch")) + '</button>' +
        '</div>' +
        '<p class="nb-feedback" id="nbFeedback" role="status"></p>' +
      '</div>' +
      '</div>';

    var posBtn = document.getElementById("nbPosBtn");
    var letBtn = document.getElementById("nbLetBtn");
    posBtn.addEventListener("click", function () { onPress("pos"); });
    letBtn.addEventListener("click", function () { onPress("let"); });

    later(function () {
      var intro = document.getElementById("nbStageIntro");
      var play = document.getElementById("nbPlay");
      if (intro) intro.classList.add("is-hidden");
      if (play) play.classList.remove("is-hidden");
      runTrial(0);
    }, D.sessionRule.blockIntroMs || D.timing.interBlockMs || 1500);
  }

  function renderTrialHud() {
    var pills = root.querySelectorAll(".nb-hud .ct-pill");
    if (pills[2]) pills[2].textContent = t("trialProgress", { current: Math.min(state.trial + 1, state.trials), total: state.trials });
    if (pills[1]) pills[1].textContent = t("nBackBadge", { n: state.n });
  }

  function onPress(stream) {
    if (state.phase !== "session" || !state.trialActive) return;
    var tidx = state.trial;
    if (stream === "pos") {
      if (state.currentPosPressed) return;
      state.currentPosPressed = true;
      state.pressesPos[tidx] = true;
      var b = document.getElementById("nbPosBtn");
      if (b) { b.classList.add("is-pressed"); b.setAttribute("disabled", "disabled"); }
    } else {
      if (state.currentLetPressed) return;
      state.currentLetPressed = true;
      state.pressesLet[tidx] = true;
      var b2 = document.getElementById("nbLetBtn");
      if (b2) { b2.classList.add("is-pressed"); b2.setAttribute("disabled", "disabled"); }
    }
  }

  function runTrial(tIdx) {
    if (state.phase !== "session") return;
    if (tIdx >= state.trials) { endBlock(); return; }
    state.trial = tIdx;
    state.currentPosPressed = false;
    state.currentLetPressed = false;
    state.trialActive = true;
    state.trialStartAt = Date.now();
    renderTrialHud();

    var grid = document.getElementById("nbGrid");
    var letter = document.getElementById("nbLetter");
    var posBtn = document.getElementById("nbPosBtn");
    var letBtn = document.getElementById("nbLetBtn");
    if (posBtn) { posBtn.classList.remove("is-pressed"); posBtn.removeAttribute("disabled"); }
    if (letBtn) { letBtn.classList.remove("is-pressed"); letBtn.removeAttribute("disabled"); }
    if (letter) { letter.classList.add("is-hidden"); letter.classList.remove("lit"); }

    var cell = state.pos.seq[tIdx];
    var ch = state.letStream.seq[tIdx];
    var litEl = grid ? grid.querySelector('[data-cell="' + cell + '"]') : null;
    if (litEl) litEl.classList.add("lit");
    if (letter) { letter.textContent = ch; letter.classList.remove("is-hidden"); letter.classList.add("lit"); }
    speakLetter(ch);

    later(function () {
      if (litEl) litEl.classList.remove("lit");
      if (letter) { letter.classList.remove("lit"); letter.classList.add("is-hidden"); }
    }, D.timing.stimulusMs || 500);

    later(function () {
      state.trialActive = false;
      var pb = document.getElementById("nbPosBtn"), lb = document.getElementById("nbLetBtn");
      if (pb) pb.setAttribute("disabled", "disabled");
      if (lb) lb.setAttribute("disabled", "disabled");
      runTrial(tIdx + 1);
    }, D.timing.trialIntervalMs || 3000);
  }

  function blockStats(b) {
    var hits = 0, misses = 0, falseAlarms = 0, correctRejections = 0;
    for (var t = 0; t < b.trials; t++) {
      var mp = !!b.posFlags[t], pp = !!state.pressesPos[t];
      if (mp && pp) hits++; else if (mp && !pp) misses++; else if (!mp && pp) falseAlarms++; else correctRejections++;
      var ml = !!b.letFlags[t], pl = !!state.pressesLet[t];
      if (ml && pl) hits++; else if (ml && !pl) misses++; else if (!ml && pl) falseAlarms++; else correctRejections++;
    }
    var decisions = 2 * b.trials;
    var accuracy = Math.round(100 * (hits + correctRejections) / decisions);
    var rawScore = Math.max(0, hits * (D.scoring.hitPoints || 100) + correctRejections * (D.scoring.correctRejectionPoints || 20) - falseAlarms * (D.scoring.falseAlarmPenalty || 80) - misses * (D.scoring.missPenalty || 40));
    return { n: b.n, trials: b.trials, hits: hits, misses: misses, falseAlarms: falseAlarms, correctRejections: correctRejections, decisions: decisions, accuracy: accuracy, score: rawScore };
  }

  function endBlock() {
    clearTimers();
    state.trialActive = false;
    var b = {
      n: state.n, trials: state.trials,
      posFlags: state.pos.flags, letFlags: state.letStream.flags
    };
    var st = blockStats(b);
    state.blocks.push(st);

    if (state.blockIndex < (D.sessionRule.blocksPerSession || 3) - 1) {
      var nextN = state.n;
      if (st.accuracy >= (D.adaptiveRule.advanceThreshold || 80)) nextN = Math.min(D.adaptiveRule.maxLevel || 3, state.n + 1);
      else if (st.accuracy < (D.adaptiveRule.dropThreshold || 60)) nextN = Math.max(D.adaptiveRule.minLevel || 1, state.n - 1);
      var msgKey = nextN > state.n ? "levelUp" : (nextN < state.n ? "levelDown" : "levelHold");
      var msg = t(msgKey, { accuracy: st.accuracy, nextN: nextN });
      root.innerHTML = '<div class="q-stage nb-transition">' +
        '<div class="result-kicker">DUAL N-BACK · ' + esc(D.no) + '</div>' +
        '<h3 class="nb-tut-title">' + esc(t("blockClear", { accuracy: st.accuracy })) + '</h3>' +
        '<p class="nb-tut-inst">' + esc(msg) + '</p>' +
        '<div class="score-ring"><div class="score-facts">' +
          '<div><span>' + esc(t("hitsLabel")) + '</span><b>' + st.hits + '</b></div>' +
          '<div><span>' + esc(t("missesLabel")) + '</span><b>' + st.misses + '</b></div>' +
          '<div><span>' + esc(t("falseAlarmsLabel")) + '</span><b>' + st.falseAlarms + '</b></div>' +
          '<div><span>' + esc(t("correctRejectionsLabel")) + '</span><b>' + st.correctRejections + '</b></div>' +
          '<div><span>' + esc(t("scoreLabel")) + '</span><b>' + nfmt(st.score) + '</b></div>' +
        '</div></div>' +
        '</div>';
      state.n = nextN;
      state.blockIndex++;
      later(startBlock, (D.sessionRule.blockIntroMs || 1500) + 900);
    } else {
      finishSession();
    }
  }

  function gradeFor(blocks) {
    var rules = (D.gradeRule && D.gradeRule.rules) || [];
    for (var i = 0; i < rules.length; i++) {
      var r = rules[i];
      for (var b = 0; b < blocks.length; b++) {
        if (blocks[b].n >= r.minN && blocks[b].accuracy >= r.minAccuracy) return r.grade;
      }
    }
    return "C";
  }
  function gradeInfo(code) {
    for (var i = 0; i < D.grades.length; i++) if (D.grades[i].grade === code) return D.grades[i];
    return D.grades[0];
  }

  function fmtTpl(s, vars) {
    if (s == null) return "";
    Object.keys(vars || {}).forEach(function (k) { s = s.split("{" + k + "}").join(String(vars[k])); });
    return s;
  }

  function finishSession() {
    clearTimers();
    state.phase = "result";
    var blocks = state.blocks;
    var total = blocks.reduce(function (a, b) { return a + b.score; }, 0);
    var highestN = 0, accAtHighest = 0;
    blocks.forEach(function (b) {
      if (b.n > highestN) { highestN = b.n; accAtHighest = b.accuracy; }
      else if (b.n === highestN && b.accuracy > accAtHighest) accAtHighest = b.accuracy;
    });
    var gCode = gradeFor(blocks);
    var g = gradeInfo(gCode);
    var gi = (g.i18n && (g.i18n[L] || g.i18n.ko)) || { label: gCode, summary: "", tip: "" };
    var dateKey = kstDateKey(0);
    var shareCode = "NBACK-" + highestN + "-" + accAtHighest + "-" + total + "-" + gCode;
    var isBest = !best || total > (best.score || 0);
    if (isBest) { best = { score: total, grade: gCode, highestN: highestN, accuracy: accAtHighest, dateKey: dateKey }; saveJSON(D.bestKey, best); }
    updateStreak(total, highestN);

    var sums = blocks.reduce(function (a, b) {
      a.hits += b.hits; a.misses += b.misses; a.falseAlarms += b.falseAlarms; a.correctRejections += b.correctRejections;
      return a;
    }, { hits: 0, misses: 0, falseAlarms: 0, correctRejections: 0 });

    var tpl = (D.shareTemplates && (D.shareTemplates[L] || D.shareTemplates.ko)) || {};
    var vars = { grade: gCode, highestN: highestN, accuracy: accAtHighest, score: total, code: shareCode };
    var copyText = fmtTpl(tpl.copy, vars) + "\n" + (tpl.hashtags || []).join(" ");
    var shareText = fmtTpl(tpl.share, vars);
    var accLabel = t("accuracyLabel");
    var blockRows = blocks.map(function (b, i) {
      return '<li><span>' + esc(t("blockLabel", { n: i + 1 })) + ' · ' + esc(t("nBackBadge", { n: b.n })) + '</span><b>' + b.accuracy + '%</b><b>' + nfmt(b.score) + '</b></li>';
    }).join("");

    root.innerHTML = '<div class="q-stage result-card">' +
      '<div class="result-kicker">DUAL N-BACK · ' + esc(D.no) + '</div>' +
      '<h2 class="result-type"><span>' + esc(t("sessionComplete")) + '</span></h2>' +
      '<p class="result-tagline">' + esc(gi.label) + '</p>' +
      '<div class="score-ring"><div class="score-facts">' +
        '<div><span>' + esc(t("scoreLabel")) + '</span><b>' + esc(nfmt(total)) + ' / 5,840</b></div>' +
        '<div><span>' + esc(t("gradeLabel")) + '</span><b>' + esc(gCode) + '</b></div>' +
        '<div><span>MAX</span><b>' + esc(t("nBackBadge", { n: highestN })) + '</b></div>' +
        '<div><span>' + esc(accLabel) + '</span><b>' + accAtHighest + '%</b></div>' +
        '<div><span>' + esc(t("hitsLabel")) + '</span><b>' + sums.hits + '</b></div>' +
        '<div><span>' + esc(t("missesLabel")) + '</span><b>' + sums.misses + '</b></div>' +
        '<div><span>' + esc(t("falseAlarmsLabel")) + '</span><b>' + sums.falseAlarms + '</b></div>' +
        '<div><span>' + esc(t("correctRejectionsLabel")) + '</span><b>' + sums.correctRejections + '</b></div>' +
        '<div><span>' + esc(t("bestLabel")) + '</span><b>' + (best ? esc(nfmt(best.score)) : '—') + '</b></div>' +
      '</div></div>' +
      '<div class="result-body"><p>' + esc(gi.summary) + '</p></div>' +
      '<div class="result-col" style="margin-top:6px"><h4>↻ ' + esc(gi.label) + '</h4><p style="margin:0;font-size:14.5px;line-height:1.8">' + esc(gi.tip) + '</p></div>' +
      '<div class="nb-block-list"><h4>' + esc(t("sessionSummary")) + '</h4><ul>' + blockRows + '</ul></div>' +
      '<p class="cg-code">' + esc(shareCode) + '</p>' +
      '<p class="cg-note">' + esc(state.audioOn ? t("audioOn") : t("audioOff")) + ' · ' + esc(t("bothStreamsNote")) + '</p>' +
      '<div class="result-actions">' +
        '<button class="btn btn-primary btn-sm" id="nbAgain">' + esc(t("playAgain")) + '</button>' +
        '<button class="btn btn-ghost btn-sm" id="nbCopy">' + esc(t("copyResult")) + '</button>' +
        '<button class="btn btn-ghost btn-sm" id="nbShare">' + esc(t("shareResult")) + '</button>' +
      '</div>' +
      '<p class="cg-note">' + esc(D.disclaimer[L] || D.disclaimer.ko) + '</p>' +
      '</div>';

    document.getElementById("nbAgain").addEventListener("click", renderIntro);
    document.getElementById("nbCopy").addEventListener("click", function () { window.QACopy(copyText, t("copied")); });
    document.getElementById("nbShare").addEventListener("click", function () {
      window.QAShare(D.title, shareText + " " + shareCode, location.origin + location.pathname);
    });

    if (window.PGLeaderboard) {
      var detail = gCode + " · " + highestN + "-Back " + accAtHighest + "%";
      window.PGLeaderboard.attach(root, "dual_nback", total, detail);
    }
  }

  renderIntro();
})();
