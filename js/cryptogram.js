/* 팔레트 : PLAYGROUND — NO.18 명언 암호 해독 engine (window.PG_CRYPTOGRAM)
 * 데일리 1편(KST 날짜 시드 · 7일 순환) / 연습 12편 · 힌트 2회 · C~S+ · TOP 10(cryptogram, 데일리 완료분) */
(function () {
  "use strict";
  var root = document.getElementById("cryptoApp");
  if (!root) return;
  var D = window.PG_CRYPTOGRAM;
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
  var MODE_LABEL = {
    daily: (D.modes && D.modes.daily && D.modes.daily.labelI18n && (D.modes.daily.labelI18n[L] || D.modes.daily.labelI18n.ko)) || "Daily",
    practice: (D.modes && D.modes.practice && D.modes.practice.labelI18n && (D.modes.practice.labelI18n[L] || D.modes.practice.labelI18n.ko)) || "Practice"
  };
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
  function fmtTime(ms) {
    var s = Math.max(0, Math.floor(ms / 1000));
    var m = Math.floor(s / 60), r = s % 60;
    return m + ":" + (r < 10 ? "0" : "") + r;
  }

  /* ---------- deterministic helpers ---------- */
  function fnv1a32(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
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
  function shuffle(arr, rng) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  /* ---------- date (KST) ---------- */
  function kstDateKey(offsetDays) {
    var d = new Date(Date.now() + 9 * 3600 * 1000 + (offsetDays || 0) * 86400000);
    return d.toISOString().slice(0, 10);
  }
  function dateKeyCompact(k) { return String(k).replace(/-/g, ""); }
  function dayNumber(dateKey) {
    var p = dateKey.split("-");
    return Math.floor((Date.UTC(+p[0], +p[1] - 1, +p[2]) - Date.UTC(2026, 0, 1)) / 86400000);
  }
  function dailyPuzzleFor(lang, dateKey) {
    var idx = ((dayNumber(dateKey) % 7) + 7) % 7;
    for (var i = 0; i < D.puzzles.length; i++) {
      var p = D.puzzles[i];
      if (p.lang === lang && p.index === idx && p.isDaily) return p;
    }
    return null;
  }

  /* ---------- storage ---------- */
  function loadJSON(key) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : null; } catch (e) { return null; }
  }
  function saveJSON(key, obj) { try { localStorage.setItem(key, JSON.stringify(obj)); } catch (e) {} }
  var best = loadJSON(D.bestKey);
  if (best && typeof best === "number") best = { score: best };
  var streak = loadJSON(D.streakRule.storageKey) || { currentStreak: 0, longestStreak: 0, lastCompletedDate: "", completedDates: [], earnedBadges: [] };

  function updateDailyStreak(dateKey) {
    if (!streak.completedDates) streak.completedDates = [];
    if (streak.completedDates.indexOf(dateKey) === -1) streak.completedDates.push(dateKey);
    var last = streak.lastCompletedDate || "";
    if (last === dateKey) { /* same day: keep */ }
    else if (last === kstDateKey(-1) && dateKey === kstDateKey(0)) streak.currentStreak = (streak.currentStreak || 0) + 1;
    else if (last && dateKey > last && dayNumber(dateKey) - dayNumber(last) === 1) streak.currentStreak = (streak.currentStreak || 0) + 1;
    else streak.currentStreak = 1;
    streak.lastCompletedDate = dateKey;
    if ((streak.currentStreak || 0) > (streak.longestStreak || 0)) streak.longestStreak = streak.currentStreak;
    if (!streak.earnedBadges) streak.earnedBadges = [];
    (D.streakRule.milestones || []).forEach(function (m) {
      if (streak.currentStreak >= m.days && streak.earnedBadges.indexOf(m.badgeId) === -1) streak.earnedBadges.push(m.badgeId);
    });
    saveJSON(D.streakRule.storageKey, streak);
    return streak;
  }

  /* ---------- puzzle helpers ---------- */
  function tokenToSymbolMap(p) { return p.cipher || {}; }
  function symbolToTokenMap(p) {
    var m = {};
    Object.keys(p.cipher || {}).forEach(function (tok) { m[p.cipher[tok]] = tok; });
    return m;
  }
  function puzzleTokens(p) { return Object.keys(p.cipher || {}); }

  function parseWords(p) {
    var s2t = symbolToTokenMap(p);
    return p.cipherDisplay.split(" | ").map(function (word) {
      return word.split(" ").filter(function (x) { return x !== ""; }).map(function (sym) {
        return s2t[sym] != null ? { type: "sym", sym: sym } : { type: "punct", ch: sym };
      });
    });
  }

  function gradeFor(score) {
    for (var i = 0; i < D.grades.length; i++) {
      var g = D.grades[i];
      if (score >= g.minScore && (g.maxScore == null || score <= g.maxScore)) return g;
    }
    return D.grades[0];
  }

  /* ---------- state ---------- */
  var state = {
    phase: "intro", mode: "daily", puzzle: null, words: [], symbols: [], tokens: [],
    mapping: {}, locked: {}, selected: null,
    hintsUsed: 0, wrongAttempts: 0, startAt: 0, timerId: null,
    practiceQueue: [], practiceIdx: 0, practiceSeed: ""
  };

  function clearTimer() { if (state.timerId) { clearInterval(state.timerId); state.timerId = null; } }

  /* ---------- intro ---------- */
  function renderIntro() {
    clearTimer();
    state.phase = "intro";
    var dateKey = kstDateKey(0);
    var daily = dailyPuzzleFor(L, dateKey);
    var dailyDone = (streak.completedDates || []).indexOf(dateKey) !== -1;
    var steps = (D.howToPlay[L] || D.howToPlay.ko || []).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
    var badges = '<span class="badge">' + esc(D.category) + '</span>' +
      '<span class="badge">' + esc(D.badge) + '</span>' +
      '<span class="badge gold">BEST ' + (best && best.score != null ? esc(nfmt(best.score)) + " · " + esc(best.grade || "") : "—") + '</span>';
    var streakLine = "";
    if (streak.currentStreak > 0) streakLine = '<p class="cg-streak">' + esc(t("dailyStreakLabel", { n: streak.currentStreak })) + "</p>";
    root.innerHTML = '<div class="q-stage cg-intro">' +
      '<div class="result-kicker">CRYPTOGRAM · ' + esc(D.no) + '</div>' +
      '<h2 class="cg-title">' + esc((D.i18nSummary[L] || D.i18nSummary.ko).title) + '</h2>' +
      '<p class="lead cg-lead">' + esc((D.i18nSummary[L] || D.i18nSummary.ko).subtitle) + '</p>' +
      '<div class="quiz-badges cg-center">' + badges + '</div>' +
      streakLine +
      '<div class="cg-modes" role="group" aria-label="' + esc(MODE_LABEL.daily) + ' / ' + esc(MODE_LABEL.practice) + '">' +
        '<button type="button" class="cg-mode" id="cgDaily"><b>' + esc(t("startDaily")) + '</b><span>' + esc(MODE_LABEL.daily) + ' · ' + esc(dateKey) + (dailyDone ? " · " + esc(t("dailyDoneNote")) : "") + '</span></button>' +
        '<button type="button" class="cg-mode" id="cgPractice"><b>' + esc(t("startPractice")) + '</b><span>' + esc(MODE_LABEL.practice) + ' · 12</span></button>' +
      '</div>' +
      '<div class="seq-howto"><ul>' + steps + '</ul></div>' +
      '<p class="cg-note">' + esc(D.disclaimer[L] || D.disclaimer.ko) + '</p>' +
      '</div>';
    var dBtn = document.getElementById("cgDaily");
    if (dBtn) dBtn.addEventListener("click", function () { if (daily) startPuzzle(daily, "daily"); });
    document.getElementById("cgPractice").addEventListener("click", startPractice);
  }

  /* ---------- practice queue ---------- */
  function startPractice() {
    var list = D.puzzles.filter(function (p) { return p.lang === L; }).sort(function (a, b) { return a.index - b.index; });
    state.practiceSeed = "pr-" + Date.now() + "-" + Math.floor(Math.random() * 1e6);
    state.practiceQueue = shuffle(list, mulberry32(fnv1a32(state.practiceSeed)));
    state.practiceIdx = 0;
    startPuzzle(state.practiceQueue[state.practiceIdx++], "practice");
  }
  function nextPractice() {
    if (state.practiceIdx >= state.practiceQueue.length) {
      state.practiceSeed = "pr-" + Date.now() + "-" + Math.floor(Math.random() * 1e6);
      state.practiceQueue = shuffle(state.practiceQueue, mulberry32(fnv1a32(state.practiceSeed)));
      state.practiceIdx = 0;
    }
    startPuzzle(state.practiceQueue[state.practiceIdx++], "practice");
  }

  /* ---------- play ---------- */
  function startPuzzle(p, mode) {
    clearTimer();
    state.phase = "play";
    state.mode = mode;
    state.puzzle = p;
    state.words = parseWords(p);
    state.symbols = Object.keys(symbolToTokenMap(p));
    state.tokens = shuffle(puzzleTokens(p), mulberry32(fnv1a32("pal|" + p.id)));
    state.mapping = {};
    state.locked = {};
    state.selected = state.symbols[0] || null;
    state.hintsUsed = 0;
    state.wrongAttempts = 0;
    state.startAt = Date.now();
    renderPlay();
    state.timerId = setInterval(function () {
      var el = document.getElementById("cgTime");
      if (el) el.textContent = fmtTime(Date.now() - state.startAt);
    }, 500);
  }

  function renderPlay() {
    var p = state.puzzle;
    var wordsHtml = state.words.map(function (w) {
      return '<span class="cg-word">' + w.map(function (cell) {
        if (cell.type === "punct") return '<span class="cg-punct">' + esc(cell.ch) + '</span>';
        var sym = cell.sym;
        var val = state.mapping[sym] || "";
        var cls = "cg-cell" + (state.selected === sym ? " is-sel" : "") + (state.locked[sym] ? " is-locked" : "") + (val ? " is-filled" : "");
        return '<button type="button" class="' + cls + '" data-sym="' + esc(sym) + '" aria-label="' + esc(sym) + '">' +
          '<span class="cg-sym">' + esc(sym) + '</span><span class="cg-ch">' + esc(val || "·") + '</span></button>';
      }).join("") + '</span>';
    }).join(" ");

    var palette = state.tokens.map(function (tok) {
      var used = false, lockedUse = false;
      Object.keys(state.mapping).forEach(function (s) {
        if (state.mapping[s] === tok) { used = true; if (state.locked[s]) lockedUse = true; }
      });
      return '<button type="button" class="cg-key' + (used ? " is-used" : "") + (lockedUse ? " is-locked" : "") + '" data-tok="' + esc(tok) + '"' + (lockedUse ? " disabled" : "") + '>' + esc(tok) + '</button>';
    }).join("");

    var modeLine = state.mode === "daily"
      ? esc(t("todayQuote")) + " · " + esc(kstDateKey(0))
      : esc(t("practiceTitle")) + " · " + (p.index + 1) + " / 12";

    root.innerHTML = '<div class="q-stage">' +
      '<div class="cg-hud">' +
        '<div class="ct-pill">' + esc(t("timeLabel")) + ' <b id="cgTime">' + fmtTime(Date.now() - state.startAt) + '</b></div>' +
        '<div class="ct-pill">' + esc(modeLine) + '</div>' +
        '<div class="ct-pill">' + esc(t("mistakesLabel")) + ' <b id="cgWrong">' + state.wrongAttempts + '</b></div>' +
      '</div>' +
      '<div class="cg-board" id="cgBoard" dir="ltr">' + wordsHtml + '</div>' +
      '<div class="cg-pal" id="cgPal" role="group" aria-label="' + esc(t("chooseLanguage")) + '">' + palette + '</div>' +
      '<div class="cg-tools">' +
        '<button type="button" class="btn btn-ghost btn-sm" id="cgHint">' + esc(t("hint")) + ' · ' + esc(t("hintsLeft", { n: D.hintRules.maxHints - state.hintsUsed })) + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="cgDel">' + esc(t("backspace")) + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="cgClear">' + esc(t("clear")) + '</button>' +
        '<button type="button" class="btn btn-primary btn-sm" id="cgCheck">' + esc(t("check")) + '</button>' +
      '</div>' +
      '<p class="cg-status" id="cgStatus" role="status"></p>' +
      '<p class="cg-note">' + esc(D.disclaimer[L] || D.disclaimer.ko) + '</p>' +
      '</div>';

    root.querySelectorAll(".cg-cell").forEach(function (b) {
      b.addEventListener("click", function () {
        var sym = b.getAttribute("data-sym");
        if (state.locked[sym]) return;
        state.selected = sym;
        refreshSelection();
      });
    });
    root.querySelectorAll(".cg-key").forEach(function (b) {
      b.addEventListener("click", function () { assignToken(b.getAttribute("data-tok")); });
    });
    document.getElementById("cgHint").addEventListener("click", useHint);
    document.getElementById("cgDel").addEventListener("click", function () {
      if (state.selected && !state.locked[state.selected]) {
        delete state.mapping[state.selected];
        renderPlay();
      }
    });
    document.getElementById("cgClear").addEventListener("click", function () {
      Object.keys(state.mapping).forEach(function (s) { if (!state.locked[s]) delete state.mapping[s]; });
      renderPlay();
    });
    document.getElementById("cgCheck").addEventListener("click", checkAnswer);
    var hintBtn = document.getElementById("cgHint");
    if (state.hintsUsed >= D.hintRules.maxHints) hintBtn.setAttribute("disabled", "disabled");
  }

  function refreshSelection() {
    root.querySelectorAll(".cg-cell").forEach(function (b) {
      b.classList.toggle("is-sel", b.getAttribute("data-sym") === state.selected);
    });
  }

  function nextUnassignedSymbol(after) {
    var syms = state.symbols;
    var start = after ? syms.indexOf(after) + 1 : 0;
    for (var k = 0; k < syms.length; k++) {
      var s = syms[(start + k) % syms.length];
      if (!state.mapping[s] && !state.locked[s]) return s;
    }
    return state.selected;
  }

  function assignToken(tok) {
    if (state.phase !== "play") return;
    var sel = state.selected;
    if (!sel || state.locked[sel]) {
      sel = nextUnassignedSymbol(sel);
      if (!sel || state.locked[sel]) return;
      state.selected = sel;
    }
    var prev = state.mapping[sel];
    var other = null;
    Object.keys(state.mapping).forEach(function (s) { if (state.mapping[s] === tok && s !== sel) other = s; });
    if (other && state.locked[other]) return; /* revealed token cannot move */
    if (other) {
      if (prev) state.mapping[other] = prev; else delete state.mapping[other];
    }
    state.mapping[sel] = tok;
    var allFilled = state.symbols.every(function (s) { return state.mapping[s]; });
    state.selected = allFilled ? sel : nextUnassignedSymbol(sel);
    renderPlay();
  }

  function useHint() {
    if (state.phase !== "play") return;
    if (state.hintsUsed >= D.hintRules.maxHints) return;
    var hint = state.puzzle.hints[state.hintsUsed];
    if (!hint) return;
    state.hintsUsed++;
    if (hint.type === "reveal_most_frequent_token") {
      state.mapping[hint.symbol] = hint.token;
      state.locked[hint.symbol] = true;
    } else {
      Object.keys(hint.mapping || {}).forEach(function (tok) {
        var sym = hint.mapping[tok];
        state.mapping[sym] = tok;
        state.locked[sym] = true;
      });
    }
    if (state.selected && state.locked[state.selected]) state.selected = nextUnassignedSymbol(state.selected);
    renderPlay();
    var st = document.getElementById("cgStatus");
    if (st) st.textContent = hint.type === "reveal_most_frequent_token" ? t("hintRevealToken") : t("hintRevealWord");
  }

  function isSolved() {
    var t2s = tokenToSymbolMap(state.puzzle);
    return Object.keys(t2s).every(function (tok) { return state.mapping[t2s[tok]] === tok; });
  }

  function checkAnswer() {
    if (state.phase !== "play") return;
    if (isSolved()) { finishPuzzle(); return; }
    state.wrongAttempts++;
    var wEl = document.getElementById("cgWrong");
    if (wEl) wEl.textContent = String(state.wrongAttempts);
    root.querySelectorAll(".cg-cell").forEach(function (b) {
      var sym = b.getAttribute("data-sym");
      var val = state.mapping[sym];
      if (val && val !== symbolToTokenMap(state.puzzle)[sym]) {
        b.classList.add("is-wrong");
        setTimeout(function () { b.classList.remove("is-wrong"); }, 700);
      }
    });
    var st = document.getElementById("cgStatus");
    if (st) st.textContent = "✕";
    var checkBtn = document.getElementById("cgCheck");
    if (checkBtn) checkBtn.blur();
  }

  function finishPuzzle() {
    clearTimer();
    state.phase = "result";
    var p = state.puzzle;
    var elapsedMs = Date.now() - state.startAt;
    var timeBonus = Math.max(0, Math.min(200, Math.floor(200 * Math.max(0, 1 - elapsedMs / 300000))));
    var base = Math.max(0, 1000 - 150 * state.hintsUsed - 50 * state.wrongAttempts);
    var score = base + timeBonus;
    var g = gradeFor(score);
    var gi = (g.i18n && (g.i18n[L] || g.i18n.ko)) || { label: g.grade, summary: "", tip: "" };
    var hintIdx = Math.max(0, Math.min(D.hintRules.maxHints, state.hintsUsed));
    var hintNote = UI["hintNote" + hintIdx] || "";
    var summaryText = gi.summary + (hintNote ? " " + hintNote : "");
    var dateKey = state.mode === "daily" ? kstDateKey(0) : kstDateKey(0);
    var langCode = L === "zh" ? "ZH" : L.toUpperCase();
    var shareCode = "CRYPT-" + dateKeyCompact(dateKey) + "-" + langCode + "-" + score + "-" + g.grade;

    var isBest = !best || score > (best.score || 0);
    if (isBest) { best = { score: score, grade: g.grade, dateKey: dateKey, lang: L }; saveJSON(D.bestKey, best); }
    if (state.mode === "daily") updateDailyStreak(dateKey);

    var tpl = (D.shareTemplates && (D.shareTemplates[L] || D.shareTemplates.ko)) || {};
    var timeStr = fmtTime(elapsedMs);
    var copyText = fmt(tpl.copy, { dateKey: dateKey, grade: g.grade, score: score, hintsUsed: state.hintsUsed, timeLabel: timeStr, code: shareCode, quote: p.quote, author: p.author }) +
      "\n" + (tpl.hashtags || []).join(" ");
    var shareText = fmt(tpl.share, { score: score, grade: g.grade });

    root.innerHTML = '<div class="q-stage result-card">' +
      '<div class="result-kicker">CRYPTOGRAM · ' + esc(D.no) + '</div>' +
      '<h2 class="result-type"><span>' + esc(t("solvedTitle")) + '</span></h2>' +
      '<blockquote class="cg-quote">' + esc(p.quote) + '<cite>— ' + esc(p.author) + '</cite></blockquote>' +
      '<p class="result-tagline">' + esc(gi.label) + '</p>' +
      '<div class="score-ring"><div class="score-facts">' +
        '<div><span>' + esc(t("scoreLabel")) + '</span><b>' + esc(nfmt(score)) + ' / 1,200</b></div>' +
        '<div><span>' + esc(t("gradeLabel")) + '</span><b>' + esc(g.grade) + '</b></div>' +
        '<div><span>' + esc(t("timeLabel")) + '</span><b>' + esc(timeStr) + ' (+' + timeBonus + ')</b></div>' +
        '<div><span>' + esc(t("hintsUsedLabel")) + '</span><b>' + state.hintsUsed + ' / ' + D.hintRules.maxHints + '</b></div>' +
        '<div><span>' + esc(t("mistakesLabel")) + '</span><b>' + state.wrongAttempts + '</b></div>' +
        '<div><span>' + esc(MODE_LABEL[state.mode] || state.mode) + '</span><b>' + esc(dateKey) + '</b></div>' +
      '</div></div>' +
      '<div class="result-body"><p>' + esc(summaryText) + '</p></div>' +
      '<div class="result-col" style="margin-top:6px"><h4>↻ ' + esc(gi.label) + '</h4><p style="margin:0;font-size:14.5px;line-height:1.8">' + esc(gi.tip) + '</p></div>' +
      '<div class="cg-result-extra"><p class="cg-code">' + esc(shareCode) + '</p>' +
        (state.mode === "daily" ? '<p class="cg-streak">' + esc(t("dailyStreakLabel", { n: streak.currentStreak })) + '</p>' : '') + '</div>' +
      '<div class="result-actions">' +
        '<button class="btn btn-primary btn-sm" id="cgAgain">' + esc(t("playAgain")) + '</button>' +
        (state.mode === "practice" ? '<button class="btn btn-primary btn-sm" id="cgNext">' + esc(t("startPractice")) + ' →</button>' : '') +
        '<button class="btn btn-ghost btn-sm" id="cgCopy">' + esc(t("copyResult")) + '</button>' +
        '<button class="btn btn-ghost btn-sm" id="cgShare">' + esc(t("shareResult")) + '</button>' +
      '</div>' +
      '<p class="cg-note">' + esc(D.disclaimer[L] || D.disclaimer.ko) + '</p>' +
      '</div>';

    document.getElementById("cgAgain").addEventListener("click", renderIntro);
    var nextBtn = document.getElementById("cgNext");
    if (nextBtn) nextBtn.addEventListener("click", nextPractice);
    document.getElementById("cgCopy").addEventListener("click", function () { window.QACopy(copyText, t("copied")); });
    document.getElementById("cgShare").addEventListener("click", function () {
      window.QAShare(D.title, shareText + " " + shareCode, location.origin + location.pathname);
    });

    if (state.mode === "daily" && window.PGLeaderboard) {
      var detail = g.grade + " · " + langCode + " · " + timeStr;
      window.PGLeaderboard.attach(root, "cryptogram", score, detail);
    }
  }

  if (!D.puzzles || !D.puzzles.length) { root.innerHTML = '<p class="lb-empty">' + esc(t("loading")) + '</p>'; return; }
  renderIntro();
})();
