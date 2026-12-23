/* 팔레트 : PLAYGROUND — NO.22 스트룹 컬러 클래시 engine (window.PG_STROOP_CLASH)
 * 45초 타임어택 · 불일치 100% · 색상명 배지 상시 · cvdSafe/patternAux/서든데스 옵션(기본 false) · TOP 10(stroop_clash, 데일리) */
(function () {
  "use strict";
  var root = document.getElementById("stroopApp");
  if (!root) return;
  var D = window.PG_STROOP_CLASH;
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

  /* ---------- palette & grades ---------- */
  var BY_KEY = {};
  D.palette.forEach(function (p) { BY_KEY[p.key] = p; });
  var CVD_KEYS = (D.paletteRules && D.paletteRules.cvdSafe && D.paletteRules.cvdSafe.keys) || ["red", "blue", "green", "purple"];
  function colorList(cvdSafe) {
    var keys = cvdSafe ? CVD_KEYS : D.palette.map(function (p) { return p.key; });
    return keys.map(function (k) {
      var p = BY_KEY[k];
      var hex = cvdSafe && p.cvdSafeHex ? p.cvdSafeHex : p.hex;
      return { key: p.key, hex: hex, textOnHex: p.textOnHex || "#FFFFFF", shape: p.shape, pattern: p.pattern, name: (p.i18n && (p.i18n[L] || p.i18n.ko)) || p.key };
    });
  }
  function gradeFor(score) {
    for (var i = 0; i < D.grades.length; i++) {
      var g = D.grades[i];
      if (score >= g.minScore && (g.maxScore == null || score <= g.maxScore)) return g;
    }
    return D.grades[0];
  }

  /* ---------- question generator (verified against delivery sample) ---------- */
  function makeGenerator(seed, n) {
    var prevWord = -1, inks = [], idx = 0;
    return function next() {
      idx += 1;
      var qSeed = (seed + Math.imul(idx, 0x9E3779B1)) >>> 0;
      var rng = mulberry32(qSeed);
      var wordIdx = 0, inkIdx = 0;
      for (var att = 0; att < 8; att++) {
        wordIdx = Math.floor(rng() * n);
        inkIdx = (wordIdx + 1 + Math.floor(rng() * (n - 1))) % n;
        if (wordIdx === prevWord) continue;
        if (inks.length >= 2 && inks[inks.length - 1] === inkIdx && inks[inks.length - 2] === inkIdx) continue;
        break;
      }
      prevWord = wordIdx;
      inks.push(inkIdx);
      return { wordIdx: wordIdx, inkIdx: inkIdx, qSeed: qSeed };
    };
  }

  /* ---------- state ---------- */
  var OPT = { suddenDeath: false, cvdSafe: false, patternAux: false };
  var RUN = null;
  var tickId = 0, fbTimer = 0, keyBound = false;
  var DURATION = D.runRules.durationMs;

  function clearRunTimers() {
    if (tickId) { clearInterval(tickId); tickId = 0; }
    if (fbTimer) { clearTimeout(fbTimer); fbTimer = 0; }
  }

  /* ---------- intro ---------- */
  function renderIntro() {
    clearRunTimers();
    RUN = null;
    var dateKey = kstDateKey(0);
    var steps = (D.howToPlay[L] || D.howToPlay.ko || []).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
    var badges = '<span class="badge">' + esc(D.category) + '</span>' +
      '<span class="badge">' + esc(D.badge) + '</span>' +
      '<span class="badge gold">BEST ' + (best && best.score != null ? esc(nfmt(best.score)) + " · " + esc(best.grade || "") : "—") + '</span>';
    var streakLine = streak.currentStreak > 0 ? '<p class="cg-streak">' + esc(t("dailyStreakLabel", { days: streak.currentStreak })) + "</p>" : "";
    function optRow(key, inputId) {
      var o = D.options[key] || {};
      return '<label class="mm-sd st-opt"><input type="checkbox" id="' + inputId + '"' + (OPT[key] ? " checked" : "") + '>' +
        '<span><b>' + esc(t(o.labelKey || key)) + '</b> · ' + esc(t(o.descriptionKey || "")) + '</span></label>';
    }
    root.innerHTML = '<div class="q-stage cg-intro st-intro">' +
      '<div class="result-kicker">STROOP CLASH · ' + esc(D.no) + '</div>' +
      '<h2 class="cg-title">' + esc((D.i18nSummary[L] || D.i18nSummary.ko).title) + '</h2>' +
      '<p class="lead cg-lead">' + esc((D.i18nSummary[L] || D.i18nSummary.ko).subtitle) + '</p>' +
      '<div class="quiz-badges cg-center">' + badges + '</div>' +
      streakLine +
      '<div class="cg-modes" role="group" aria-label="' + esc(MODE_LABEL.daily) + ' / ' + esc(MODE_LABEL.practice) + '">' +
        '<button type="button" class="cg-mode" id="stDaily"><b>' + esc(t("startDaily")) + '</b><span>' + esc(MODE_LABEL.daily) + ' · 45s · ' + esc(dateKey) + '</span></button>' +
        '<button type="button" class="cg-mode" id="stPractice"><b>' + esc(t("startPractice")) + '</b><span>' + esc(t("practiceNote")) + '</span></button>' +
      '</div>' +
      '<div class="st-opts">' +
        optRow("suddenDeath", "stSudden") +
        optRow("cvdSafe", "stCvd") +
        optRow("patternAux", "stPattern") +
      '</div>' +
      '<div class="seq-howto"><ul>' + steps + '</ul>' +
        '<p class="st-acc-note">' + esc(t("nameBadgeNote")) + ' · ' + esc(t("numberKeyHint")) + '</p></div>' +
      '<p class="cg-note">' + esc(t("pauseNote")) + '</p>' +
      '<p class="cg-note">' + esc(D.disclaimer[L] || D.disclaimer.ko) + '</p>' +
      '</div>';

    document.getElementById("stSudden").addEventListener("change", function (e) { OPT.suddenDeath = !!e.target.checked; });
    document.getElementById("stCvd").addEventListener("change", function (e) { OPT.cvdSafe = !!e.target.checked; });
    document.getElementById("stPattern").addEventListener("change", function (e) { OPT.patternAux = !!e.target.checked; });
    document.getElementById("stDaily").addEventListener("click", function () { startRun("daily"); });
    document.getElementById("stPractice").addEventListener("click", function () { startRun("practice"); });
  }

  /* ---------- run ---------- */
  function buildRunScreen(colors) {
    var btns = colors.map(function (c, i) {
      return '<button type="button" class="st-btn' + (OPT.patternAux ? " pat-" + c.pattern : "") + '" data-idx="' + i + '" data-key="' + c.key + '"' +
        ' style="background-color:' + c.hex + ';color:' + c.textOnHex + '">' +
        '<span class="st-btn-shape" aria-hidden="true">' + c.shape + '</span>' +
        '<span class="st-btn-name">' + esc(c.name) + '</span>' +
        '<span class="st-btn-key" aria-hidden="true">' + (i + 1) + '</span></button>';
    }).join("");
    root.innerHTML = '<div class="q-stage st-run">' +
      '<div class="cg-hud">' +
        '<div class="ct-pill">' + esc(t("timerLabel")) + ' <b id="stTime">45.0</b></div>' +
        '<div class="ct-pill">' + esc(t("scoreLabel")) + ' <b id="stScore">0</b></div>' +
        '<div class="ct-pill">' + esc(t("streakLabel")) + ' <b id="stStreak">0</b></div>' +
        '<div class="ct-pill">' + esc(t("accuracyLabel")) + ' <b id="stAcc">—</b></div>' +
      '</div>' +
      '<div class="st-card" id="stCard">' +
        '<div class="st-prompt-hint">' + esc(t("promptHint")) + '</div>' +
        '<div class="st-word" id="stWord" aria-live="off"></div>' +
        '<div class="st-feedback" id="stFb" role="status"></div>' +
        '<div class="st-pause" id="stPause" hidden></div>' +
      '</div>' +
      '<div class="st-btns" id="stBtns" role="group" aria-label="' + esc(t("promptHint")) + '">' + btns + '</div>' +
      '<p class="cg-note">' + esc(t("numberKeyHint")) + ' · ' + esc(t("pauseNote")) + '</p>' +
      '</div>';

    root.querySelectorAll(".st-btn").forEach(function (b) {
      b.addEventListener("pointerdown", function (ev) {
        var t1 = performance.now();
        if (ev.preventDefault) ev.preventDefault();
        answer(Number(b.getAttribute("data-idx")), t1);
      });
    });
    if (!keyBound) {
      keyBound = true;
      document.addEventListener("keydown", function (ev) {
        if (!RUN || RUN.phase !== "run") return;
        if (ev.repeat) return;
        var k = ev.key;
        if (k >= "1" && k <= "9") {
          var idx = Number(k) - 1;
          if (idx >= 0 && idx < RUN.colors.length) {
            var t1 = performance.now();
            if (ev.preventDefault) ev.preventDefault();
            answer(idx, t1);
          }
        }
      });
    }
  }

  function startRun(mode) {
    clearRunTimers();
    var dateKey = kstDateKey(0);
    var colors = colorList(OPT.cvdSafe);
    var seed;
    if (mode === "daily") seed = fnv1a32("stroop|" + dateKey);
    else seed = fnv1a32("stroop-practice|" + Date.now() + "-" + Math.floor(Math.random() * 1e9));
    RUN = {
      mode: mode, seed: seed, colors: colors, n: colors.length,
      next: makeGenerator(seed, colors.length), current: null,
      score: 0, correct: 0, wrong: 0, streak: 0, maxStreak: 0,
      startedAt: 0, pausedTotal: 0, paused: false, pauseStart: 0, pauseTimer: 0,
      phase: "ready", answered: false, t0: 0, suddenDeath: !!OPT.suddenDeath,
      cvdSafe: !!OPT.cvdSafe, patternAux: !!OPT.patternAux, dateKey: dateKey
    };
    buildRunScreen(colors);
    presentNext();
  }

  function elapsedMs() {
    if (!RUN) return 0;
    var now = performance.now();
    var p = RUN.paused ? (now - RUN.pauseStart) : 0;
    return now - RUN.startedAt - RUN.pausedTotal - p;
  }

  function updateHud() {
    if (!RUN) return;
    var el = document.getElementById("stTime");
    var rem = Math.max(0, DURATION - elapsedMs());
    if (el) el.textContent = (rem / 1000).toFixed(1);
    var s = document.getElementById("stScore"); if (s) s.textContent = nfmt(RUN.score);
    var st = document.getElementById("stStreak"); if (st) st.textContent = String(RUN.streak);
    var a = document.getElementById("stAcc");
    if (a) a.textContent = (RUN.correct + RUN.wrong) ? Math.round(100 * RUN.correct / Math.max(1, RUN.correct + RUN.wrong)) + "%" : "—";
  }

  function presentNext() {
    if (!RUN) return;
    RUN.current = RUN.next();
    RUN.answered = false;
    RUN.phase = "run";
    var q = RUN.current;
    var wordEl = document.getElementById("stWord");
    var fb = document.getElementById("stFb");
    var wordColor = RUN.colors[q.wordIdx];
    var inkColor = RUN.colors[q.inkIdx];
    if (wordEl) {
      wordEl.textContent = wordColor.name;
      wordEl.style.color = inkColor.hex;
      wordEl.setAttribute("data-ink", inkColor.key);
      wordEl.classList.remove("is-pop");
      void wordEl.offsetWidth;
      wordEl.classList.add("is-pop");
    }
    if (fb) { fb.textContent = ""; fb.className = "st-feedback"; }
    root.querySelectorAll(".st-btn").forEach(function (b) { b.classList.remove("is-correct", "is-wrong", "is-ghost"); });
    requestAnimationFrame(function () {
      if (!RUN || RUN.phase !== "run") return;
      RUN.t0 = performance.now();
      if (!RUN.startedAt) RUN.startedAt = RUN.t0;
      updateHud();
      if (!tickId) tickId = setInterval(function () {
        if (!RUN) return;
        if (!RUN.paused) updateHud();
        if (RUN.phase !== "result" && elapsedMs() >= DURATION) endRun("time");
      }, 100);
    });
  }

  function answer(idx, t1) {
    if (!RUN || RUN.phase !== "run" || RUN.answered) return;
    RUN.answered = true;
    RUN.phase = "feedback";
    var q = RUN.current;
    var responseMs = Math.max(0, t1 - RUN.t0);
    var correct = idx === q.inkIdx;
    var fb = document.getElementById("stFb");
    var buttons = root.querySelectorAll(".st-btn");
    if (correct) {
      RUN.correct += 1;
      RUN.streak += 1;
      if (RUN.streak > RUN.maxStreak) RUN.maxStreak = RUN.streak;
      var speedBonus = Math.max(0, Math.round(50 * (1 - responseMs / 1000)));
      var streakBonus = Math.min(RUN.streak - 1, 5) * 25;
      RUN.score += 100 + speedBonus + streakBonus;
      buttons.forEach(function (b) {
        var i = Number(b.getAttribute("data-idx"));
        if (i === idx) b.classList.add("is-correct"); else b.classList.add("is-ghost");
      });
      if (fb) {
        fb.textContent = t("correctFeedback") + (streakBonus > 0 ? " · " + t("streakUp", { n: RUN.streak }) : "");
        fb.className = "st-feedback is-ok";
      }
    } else {
      RUN.wrong += 1;
      RUN.streak = 0;
      buttons.forEach(function (b) {
        var i = Number(b.getAttribute("data-idx"));
        if (i === q.inkIdx) b.classList.add("is-correct");
        else if (i === idx) b.classList.add("is-wrong");
        else b.classList.add("is-ghost");
      });
      if (fb) {
        fb.textContent = t("wrongFeedback", { color: RUN.colors[q.inkIdx].name });
        fb.className = "st-feedback is-no";
      }
    }
    updateHud();
    var wait = correct ? D.runRules.feedbackCorrectMs : D.runRules.feedbackWrongMs;
      if (RUN.paused) return; /* feedback continues after resume */
    if (!correct && RUN.suddenDeath) {
      RUN.suddenEnd = true;
      fbTimer = setTimeout(function () { endRun("suddenDeath"); }, wait);
      return;
    }
    fbTimer = setTimeout(function () {
      if (!RUN || RUN.phase === "result") return;
      if (elapsedMs() >= DURATION) { endRun("time"); return; }
      presentNext();
    }, wait);
  }

  /* ---------- pause on hidden tab ---------- */
  document.addEventListener("visibilitychange", function () {
    if (!RUN || RUN.phase === "result") return;
    if (document.hidden) {
      if (RUN.paused) return;
      RUN.paused = true;
      RUN.pausedFrom = RUN.phase;
      RUN.phase = "paused";
      RUN.pauseStart = performance.now();
      if (fbTimer) { clearTimeout(fbTimer); fbTimer = 0; }
      var p = document.getElementById("stPause");
      if (p) { p.hidden = false; p.textContent = t("pauseNote"); }
      var w = document.getElementById("stWord"); if (w) w.style.visibility = "hidden";
    } else if (RUN.paused) {
      var p2 = document.getElementById("stPause");
      var sec = Math.round(D.runRules.pausePolicy.resumeCountdownMs / 1000);
      if (p2) { p2.hidden = false; p2.textContent = t("resumeCountdown") + " · " + sec; }
      var iv = setInterval(function () {
        sec -= 1;
        if (sec <= 0) {
          clearInterval(iv);
          if (!RUN) return;
          RUN.pausedTotal += (performance.now() - RUN.pauseStart);
          RUN.paused = false;
          if (p2) p2.hidden = true;
          var w2 = document.getElementById("stWord"); if (w2) w2.style.visibility = "";
          if (elapsedMs() >= DURATION) { endRun("time"); return; }
          if (RUN.answered) {
            if (RUN.suddenEnd) { endRun("suddenDeath"); return; }
            presentNext();             /* answer was already scored before hiding */
          } else {
            presentNext();             /* question in progress is re-presented fresh */
          }        } else if (p2) {
          p2.textContent = t("resumeCountdown") + " · " + sec;
        }
      }, 1000);
    }
  });

  /* ---------- result ---------- */
  function endRun(reason) {
    if (!RUN || RUN.phase === "result") return;
    clearRunTimers();
    RUN.phase = "result";
    var acc = Math.round(100 * RUN.correct / Math.max(1, RUN.correct + RUN.wrong));
    var score = RUN.score;
    var g = gradeFor(score);
    var gi = (g.i18n && (g.i18n[L] || g.i18n.ko)) || { label: g.grade, summary: "", tip: "" };
    var dateKey = RUN.dateKey;
    var prefix = RUN.suddenDeath ? "STROOP-SD-" : "STROOP-";
    var code = prefix + dateKeyCompact(dateKey) + "-" + score + "-" + acc + "-" + g.grade;
    var tpl = (D.shareTemplates && (D.shareTemplates[L] || D.shareTemplates.ko)) || {};
    var copyText = fmt(tpl.copy, { score: nfmt(score), accuracyPct: acc, maxStreak: RUN.maxStreak, grade: g.grade, code: code }) + "\n" + (tpl.hashtags || []).join(" ");
    var shareText = fmt(tpl.share, { score: nfmt(score), accuracyPct: acc, maxStreak: RUN.maxStreak, grade: g.grade });

    if (RUN.mode === "daily") {
      if (!best || score > (best.score || 0)) { best = { score: score, grade: g.grade, accuracyPct: acc, dateKey: dateKey }; saveJSON(D.bestKey, best); }
      updateDailyStreak(dateKey);
    }

    var endNote = "";
    if (reason === "suddenDeath") endNote = t("suddenDeathEnded");
    else if (reason === "time") endNote = t("timeUpNote");

    root.innerHTML = '<div class="q-stage result-card st-result">' +
      '<div class="result-kicker">STROOP CLASH · ' + esc(D.no) + '</div>' +
      '<h2 class="result-type"><span>' + esc(gi.label) + '</span></h2>' +
      '<p class="result-tagline">' + esc(endNote) + (RUN.suddenDeath && reason !== "suddenDeath" ? ' · ' + esc(t("suddenDeathToggle")) : '') + '</p>' +
      '<div class="score-ring"><div class="score-facts">' +
        '<div><span>' + esc(t("scoreLabel")) + '</span><b>' + esc(nfmt(score)) + '</b></div>' +
        '<div><span>' + esc(t("gradeLabel")) + '</span><b>' + esc(g.grade) + '</b></div>' +
        '<div><span>' + esc(t("accuracyLabel")) + '</span><b>' + acc + '%</b></div>' +
        '<div><span>' + esc(t("correctCount")) + ' · ' + esc(t("wrongCount")) + '</span><b>' + RUN.correct + ' · ' + RUN.wrong + '</b></div>' +
        '<div><span>' + esc(t("maxStreakLabel")) + '</span><b>' + RUN.maxStreak + '</b></div>' +
        '<div><span>' + esc(MODE_LABEL[RUN.mode] || RUN.mode) + '</span><b>' + esc(RUN.mode === "daily" ? dateKey : "45s") + '</b></div>' +
      '</div></div>' +
      '<div class="result-body"><p>' + esc(gi.summary) + '</p></div>' +
      '<div class="result-col" style="margin-top:6px"><h4>↻ ' + esc(gi.label) + '</h4><p style="margin:0;font-size:14.5px;line-height:1.8">' + esc(gi.tip) + '</p></div>' +
      '<div class="cg-result-extra"><p class="cg-code">' + esc(code) + '</p>' +
        (RUN.mode === "daily" ? '<p class="cg-streak">' + esc(t("dailyStreakLabel", { days: streak.currentStreak })) + '</p>' : '<p class="cg-note">' + esc(t("practiceNote")) + '</p>') +
      '</div>' +
      '<div class="result-actions">' +
        '<button class="btn btn-primary btn-sm" id="stAgain">' + esc(t("playAgain")) + '</button>' +
        '<button class="btn btn-ghost btn-sm" id="stCopy">' + esc(t("copyResult")) + '</button>' +
        '<button class="btn btn-ghost btn-sm" id="stShare">' + esc(t("shareResult")) + '</button>' +
      '</div>' +
      '<p class="cg-note">' + esc(t("disclaimerShort")) + ' · ' + esc(D.disclaimer[L] || D.disclaimer.ko) + '</p>' +
      '</div>';

    document.getElementById("stAgain").addEventListener("click", renderIntro);
    document.getElementById("stCopy").addEventListener("click", function () { window.QACopy(copyText, t("copied")); });
    document.getElementById("stShare").addEventListener("click", function () {
      window.QAShare((D.i18nSummary[L] || D.i18nSummary.ko).title, shareText + " " + code, location.origin + location.pathname);
    });

    if (RUN.mode === "daily" && window.PGLeaderboard) {
      window.PGLeaderboard.attach(root, "stroop_clash", score, g.grade + " · " + acc + "% · ×" + RUN.maxStreak);
    }
  }

  if (!D.palette || !D.palette.length) { root.innerHTML = '<p class="lb-empty">' + esc(D.title || "") + '</p>'; return; }
  renderIntro();
})();
