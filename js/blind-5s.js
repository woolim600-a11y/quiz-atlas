/* 팔레트 : PLAYGROUND — NO.21 블라인드 5.000초 스톱 engine (window.PG_BLIND_5S)
 * 3라운드 · 5,000ms 목표 · 2초 뒤 카운터 숨김 · performance.now() 단조 시계 · 평균 절대오차 5등급 · 데일리/연습 · TOP 10(blind_5s, 데일리) */
(function () {
  "use strict";
  var root = document.getElementById("blindApp");
  if (!root) return;
  var D = window.PG_BLIND_5S;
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
  function ms1(ms) { return (Math.round(ms * 10) / 10).toFixed(1); }

  /* ---------- deterministic helpers ---------- */
  function fnv1a32(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h >>> 0;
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
  function loadJSON(key) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : null; } catch (e) { return null; }
  }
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

  /* ---------- grades ---------- */
  function gradeFor(meanAbsErrorMs) {
    for (var i = 0; i < D.grades.length; i++) {
      var g = D.grades[i];
      if (meanAbsErrorMs >= g.minMeanAbsErrorMs && (g.maxMeanAbsErrorMs == null || meanAbsErrorMs <= g.maxMeanAbsErrorMs)) return g;
    }
    return D.grades[0];
  }
  function bandEmoji(absErr) {
    if (absErr <= 20) return "🟩";
    if (absErr <= 100) return "🟨";
    if (absErr <= 200) return "🟧";
    return "🟥";
  }

  /* ---------- timing support ---------- */
  var HAS_PERF = (typeof performance !== "undefined" && typeof performance.now === "function");

  /* ---------- audio (optional cue) ---------- */
  var audioCtx = null;
  function chime() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = "sine"; o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.08, audioCtx.currentTime + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.14);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime + 0.16);
    } catch (e) {}
  }

  /* ---------- state ---------- */
  var RR = D.roundRule;
  var S = {
    phase: "intro", mode: "daily",
    rounds: RR.rounds, targetMs: RR.targetMs,
    results: [],          // { errorMs, absErrorMs, elapsedMs, roundPoints }
    practice: { rounds: D.practiceRule.defaultRounds, targetMs: D.practiceRule.defaultTargetMs },
    sound: false
  };
  var R = { phase: "idle", t0: 0, locked: false, hideAfterMs: 2000, targetMs: 5000 };
  var timers = [], rafId = 0, keyBound = false;

  function setT(fn, ms) { var id = setTimeout(fn, ms); timers.push(id); return id; }
  function clearTimers() {
    timers.forEach(function (id) { clearTimeout(id); });
    timers = [];
    if (rafId) { try { cancelAnimationFrame(rafId); } catch (e) {} rafId = 0; }
  }
  function hideAfterFor(targetMs) {
    return Math.min(RR.hideAfterMs, Math.round(targetMs * 0.5));
  }

  /* ---------- intro ---------- */
  function renderIntro() {
    clearTimers();
    S.phase = "intro";
    R.phase = "idle";
    var dateKey = kstDateKey(0);
    var steps = (D.howToPlay[L] || D.howToPlay.ko || []).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
    var badges = '<span class="badge">' + esc(D.category) + '</span>' +
      '<span class="badge">' + esc(D.badge) + '</span>' +
      '<span class="badge gold">BEST ' + (best && best.score != null ? esc(nfmt(best.score)) + " · " + esc(best.grade || "") : "—") + '</span>';
    var streakLine = streak.currentStreak > 0 ? '<p class="cg-streak">' + esc(t("dailyStreakLabel", { days: streak.currentStreak })) + "</p>" : "";
    var roundOpts = (D.practiceRule.roundOptions || [1, 3, 5]).map(function (n) {
      return '<button type="button" class="bs-opt' + (S.practice.rounds === n ? " is-on" : "") + '" data-rounds="' + n + '">' + n + "</button>";
    }).join("");
    var targetOpts = (D.practiceRule.targetOptionsMs || [3000, 5000, 7000]).map(function (ms) {
      return '<button type="button" class="bs-opt' + (S.practice.targetMs === ms ? " is-on" : "") + '" data-target="' + ms + '">' + (ms / 1000).toFixed(3) + "s</button>";
    }).join("");
    root.innerHTML = '<div class="q-stage cg-intro bs-intro">' +
      '<div class="result-kicker">BLIND 5.000S · ' + esc(D.no) + '</div>' +
      '<h2 class="cg-title">' + esc((D.i18nSummary[L] || D.i18nSummary.ko).title) + '</h2>' +
      '<p class="lead cg-lead">' + esc((D.i18nSummary[L] || D.i18nSummary.ko).subtitle) + '</p>' +
      '<div class="quiz-badges cg-center">' + badges + '</div>' +
      streakLine +
      '<div class="cg-modes" role="group" aria-label="' + esc(MODE_LABEL.daily) + ' / ' + esc(MODE_LABEL.practice) + '">' +
        '<button type="button" class="cg-mode" id="bsDaily"><b>' + esc(t("startDaily")) + '</b><span>' + esc(MODE_LABEL.daily) + ' · ' + esc(dateKey) + '</span></button>' +
        '<button type="button" class="cg-mode" id="bsPractice"><b>' + esc(t("startPractice")) + '</b><span>' + esc(MODE_LABEL.practice) + ' · ' + esc(t("practiceNote")) + '</span></button>' +
      '</div>' +
      '<div class="bs-practice-opts">' +
        '<div class="bs-opt-row"><span class="bs-opt-label">' + esc(t("practiceRoundsLabel")) + '</span><div class="bs-opts" data-group="rounds" role="group">' + roundOpts + '</div></div>' +
        '<div class="bs-opt-row"><span class="bs-opt-label">' + esc(t("practiceTargetLabel")) + '</span><div class="bs-opts" data-group="target" role="group">' + targetOpts + '</div></div>' +
        '<label class="bs-sound"><input type="checkbox" id="bsSound"' + (S.sound ? " checked" : "") + '><span>' + esc(t("soundOn")) + ' · ' + esc(t("soundNote")) + '</span></label>' +
      '</div>' +
      '<div class="seq-howto"><ul>' + steps + '</ul></div>' +
      '<p class="cg-note">' + esc(D.disclaimer[L] || D.disclaimer.ko) + '</p>' +
      '</div>';

    document.getElementById("bsDaily").addEventListener("click", function () { startSession("daily", RR.rounds, RR.targetMs); });
    document.getElementById("bsPractice").addEventListener("click", function () { startSession("practice", S.practice.rounds, S.practice.targetMs); });
    root.querySelectorAll(".bs-opts[data-group='rounds'] .bs-opt").forEach(function (b) {
      b.addEventListener("click", function () {
        S.practice.rounds = Number(b.getAttribute("data-rounds"));
        root.querySelectorAll(".bs-opts[data-group='rounds'] .bs-opt").forEach(function (x) { x.classList.toggle("is-on", x === b); });
      });
    });
    root.querySelectorAll(".bs-opts[data-group='target'] .bs-opt").forEach(function (b) {
      b.addEventListener("click", function () {
        S.practice.targetMs = Number(b.getAttribute("data-target"));
        root.querySelectorAll(".bs-opts[data-group='target'] .bs-opt").forEach(function (x) { x.classList.toggle("is-on", x === b); });
      });
    });
    var snd = document.getElementById("bsSound");
    if (snd) snd.addEventListener("change", function () { S.sound = !!snd.checked; });
  }

  /* ---------- session ---------- */
  function startSession(mode, rounds, targetMs) {
    if (!HAS_PERF) { root.innerHTML = '<div class="q-stage"><p class="lb-empty">' + esc(t("invalidRound")) + '</p></div>'; return; }
    clearTimers();
    S.mode = mode;
    S.rounds = rounds;
    S.targetMs = targetMs;
    S.results = [];
    nextRound();
  }

  function roundShell() {
    var rn = S.results.length + 1;
    root.innerHTML = '<div class="q-stage bs-stage" id="bsStage" tabindex="0" role="application" aria-label="' + esc(t("stopButton")) + '">' +
      '<div class="cg-hud">' +
        '<div class="ct-pill">' + esc(t("roundProgress", { current: rn, total: S.rounds })) + '</div>' +
        '<div class="ct-pill">' + esc(MODE_LABEL[S.mode] || S.mode) + '</div>' +
        '<div class="ct-pill">' + esc(t("practiceTargetLabel")) + ' <b>' + (S.targetMs / 1000).toFixed(3) + 's</b></div>' +
      '</div>' +
      '<div class="bs-zone" id="bsZone">' +
        '<div class="bs-cue" id="bsCue"></div>' +
        '<div class="bs-counter" id="bsCounter" aria-live="off">0.00 s</div>' +
        '<div class="bs-hidden" id="bsHidden" hidden><span aria-hidden="true">• • •</span></div>' +
        '<div class="bs-hint" id="bsHint">' + esc(t("tapOrSpace")) + '</div>' +
      '</div>' +
      '<div class="bs-warn" id="bsWarn" aria-hidden="true"></div>' +
      '<p class="cg-note">' + esc(D.disclaimer[L] || D.disclaimer.ko) + '</p>' +
      '</div>';
    return document.getElementById("bsStage");
  }

  function nextRound() {
    clearTimers();
    if (S.results.length >= S.rounds) { renderResult(); return; }
    R.phase = "ready";
    R.locked = false;
    R.targetMs = S.targetMs;
    R.hideAfterMs = hideAfterFor(S.targetMs);
    var stage = roundShell();
    var cue = document.getElementById("bsCue");
    var counter = document.getElementById("bsCounter");
    var hint = document.getElementById("bsHint");
    if (counter) counter.hidden = true;
    if (cue) cue.textContent = t("readyCue");

    /* stop input: pointerdown on the stage + Space/Enter keydown (press moment only) */
    stage.addEventListener("pointerdown", function (ev) {
      var t1 = performance.now();
      onStopInput(t1, ev);
    });
    /* click after pointerdown is intentionally never handled (double-count guard) */
    if (!keyBound) {
      keyBound = true;
      document.addEventListener("keydown", function (ev) {
        if (R.phase !== "running") return;
        if (ev.repeat === true) return;                 /* key auto-repeat guard */
        if (ev.code === "Space" || ev.key === " " || ev.key === "Enter" || ev.code === "Enter") {
          var t1 = performance.now();
          if (ev.preventDefault) ev.preventDefault();
          onStopInput(t1, ev);
        }
      });
    }
    if (S.sound) { hint && (hint.textContent = t("tapOrSpace")); }

    setT(function () { showGo(stage); }, RR.readyMs);
  }

  function showGo(stage) {
    if (R.phase !== "ready") return;
    var cue = document.getElementById("bsCue");
    if (cue) { cue.textContent = t("goCue"); cue.classList.add("is-go"); }
    try { stage.focus({ preventScroll: true }); } catch (e) {}
    /* t0 is captured once inside the first rAF callback right after the GO cue is drawn */
    rafId = requestAnimationFrame(function () {
      rafId = 0;
      R.t0 = performance.now();
      R.phase = "running";
      R.locked = false;
      var counter = document.getElementById("bsCounter");
      var hidden = document.getElementById("bsHidden");
      var hint = document.getElementById("bsHint");
      if (hint) hint.textContent = t("tapOrSpace");
      setT(function () {
        if (cue) cue.classList.remove("is-go");
        if (cue) cue.textContent = "";
      }, RR.goFlashMs);
      if (counter) counter.hidden = false;
      if (hidden) hidden.hidden = true;
      var beeped = false;
      function tick() {
        if (R.phase !== "running") return;
        var elapsed = performance.now() - R.t0;
        if (elapsed >= RR.timeoutMs) { invalidateRound("timeout"); return; }
        if (elapsed <= R.hideAfterMs) {
          if (counter) counter.textContent = (elapsed / 1000).toFixed(2) + " s";
        } else {
          if (counter) counter.hidden = true;
          if (hidden) hidden.hidden = false;
          if (hint) hint.textContent = t("counterHiddenNote");
          if (!beeped) { beeped = true; if (S.sound) chime(); }
        }
        rafId = requestAnimationFrame(tick);
      }
      rafId = requestAnimationFrame(tick);
    });
  }

  function onStopInput(t1, ev) {
    if (R.phase !== "running" || R.locked) return;      /* isLocked guard after the first stop */
    R.locked = true;
    R.phase = "reveal";
    clearTimers();
    var elapsedMs = t1 - R.t0;
    var errorMs = elapsedMs - R.targetMs;
    var absErr = Math.abs(errorMs);
    var absInt = Math.round(absErr);
    var roundPoints = Math.max(0, 3000 - 3 * absInt);
    var res = { errorMs: Math.round(errorMs), absErrorMs: absInt, elapsedMs: elapsedMs, roundPoints: roundPoints, band: bandEmoji(absInt) };
    S.results.push(res);
    renderRoundReveal(res, ev);
  }

  function renderRoundReveal(res, ev) {
    var n = S.results.length;
    var zone = document.getElementById("bsZone");
    var errText = res.absErrorMs === 0 ? t("roundErrorZero")
      : (res.errorMs < 0 ? t("roundErrorFast", { ms: ms1(Math.abs(res.errorMs)) }) : t("roundErrorSlow", { ms: ms1(res.errorMs) }));
    var errCls = res.errorMs < 0 ? "is-fast" : (res.errorMs > 0 ? "is-slow" : "is-zero");
    if (zone) {
      zone.innerHTML = '<div class="bs-reveal">' +
        '<div class="bs-reveal-kicker">' + esc(t("roundResult", { n: n })) + '</div>' +
        '<div class="bs-reveal-err ' + errCls + '">' + esc(errText) + '</div>' +
        '<div class="bs-reveal-meta">' + esc(t("elapsedLabel")) + ' ' + (res.elapsedMs / 1000).toFixed(3) + ' s · ' + esc(t("scoreLabel")) + ' ' + nfmt(res.roundPoints) + '</div>' +
        '</div>';
    }
    var stage = document.getElementById("bsStage");
    if (stage) stage.classList.add("is-reveal");
    var last = n >= S.rounds;
    if (last) {
      setT(function () { renderResult(); }, RR.revealMs);
    } else {
      setT(function () {
        setT(function () { nextRound(); }, RR.interRoundMs);
      }, RR.revealMs);
    }
  }

  function invalidateRound(reason) {
    if (R.phase === "void") return;
    clearTimers();
    R.phase = "void";
    var zone = document.getElementById("bsZone");
    var msg = reason === "visibility" ? t("invalidVisibility") : t("invalidTimeout");
    if (zone) {
      zone.innerHTML = '<div class="bs-reveal">' +
        '<div class="bs-reveal-kicker">' + esc(t("invalidRound")) + '</div>' +
        '<p class="bs-invalid-msg">' + esc(msg) + '</p>' +
        '<button type="button" class="btn btn-primary btn-sm" id="bsRetry">' + esc(t("retryRound")) + '</button>' +
        '</div>';
    }
    var b = document.getElementById("bsRetry");
    if (b) b.addEventListener("click", function () { nextRound(); });
  }

  /* ---------- result ---------- */
  function renderResult() {
    clearTimers();
    S.phase = "result";
    var rs = S.results;
    var n = rs.length;
    var sumAbs = 0, sumErr = 0, bestErr = Infinity, sumPts = 0;
    rs.forEach(function (r) { sumAbs += r.absErrorMs; sumErr += r.errorMs; sumPts += r.roundPoints; if (r.absErrorMs < bestErr) bestErr = r.absErrorMs; });
    var meanAbsErrorMs = Math.round(sumAbs / n);
    var biasMs = Math.round(sumErr / n);
    var score = Math.round(sumPts / n);
    var g = gradeFor(meanAbsErrorMs);
    var gi = (g.i18n && (g.i18n[L] || g.i18n.ko)) || { label: g.grade, summary: "", tip: "" };
    var dateKey = kstDateKey(0);
    var bands = rs.map(function (r) { return r.band; }).join("");
    var code = "BLIND-" + dateKeyCompact(dateKey) + "-" + meanAbsErrorMs + "-" + g.grade;
    var tpl = (D.shareTemplates && (D.shareTemplates[L] || D.shareTemplates.ko)) || {};
    var emojiBand = bands + "\n" + fmt(tpl.short || "{code}", { meanAbsErrorMs: meanAbsErrorMs, grade: g.grade });
    var copyText = fmt(tpl.copy, { emojiBand: emojiBand, grade: g.grade, score: score, code: code }) + "\n" + (tpl.hashtags || []).join(" ");
    var shareText = fmt(tpl.share, { meanAbsErrorMs: meanAbsErrorMs, grade: g.grade });

    if (S.mode === "daily") {
      if (!best || score > (best.score || 0)) { best = { score: score, grade: g.grade, meanAbsErrorMs: meanAbsErrorMs, dateKey: dateKey }; saveJSON(D.bestKey, best); }
      updateDailyStreak(dateKey);
    }

    var rows = rs.map(function (r, i) {
      var et = r.absErrorMs === 0 ? t("roundErrorZero") : (r.errorMs < 0 ? t("roundErrorFast", { ms: ms1(Math.abs(r.errorMs)) }) : t("roundErrorSlow", { ms: ms1(r.errorMs) }));
      return '<li><span>R' + (i + 1) + ' · ' + esc(et) + '</span><b>' + r.band + ' ' + nfmt(r.roundPoints) + '</b></li>';
    }).join("");

    root.innerHTML = '<div class="q-stage result-card bs-result">' +
      '<div class="result-kicker">BLIND 5.000S · ' + esc(D.no) + '</div>' +
      '<h2 class="result-type"><span>' + esc(gi.label) + '</span></h2>' +
      '<p class="result-tagline">' + esc(t("sessionComplete")) + ' · ' + esc(t("sessionSummary")) + '</p>' +
      '<div class="score-ring"><div class="score-facts">' +
        '<div><span>' + esc(t("scoreLabel")) + '</span><b>' + esc(nfmt(score)) + ' / 3,000</b></div>' +
        '<div><span>' + esc(t("gradeLabel")) + '</span><b>' + esc(g.grade) + '</b></div>' +
        '<div><span>' + esc(t("meanAbsError")) + '</span><b>±' + esc(nfmt(meanAbsErrorMs)) + 'ms</b></div>' +
        '<div><span>' + esc(t("biasLabel")) + '</span><b>' + (biasMs > 0 ? "+" : "") + esc(nfmt(biasMs)) + 'ms</b></div>' +
        '<div><span>' + esc(t("bestError")) + '</span><b>±' + esc(nfmt(bestErr)) + 'ms</b></div>' +
        '<div><span>' + esc(MODE_LABEL[S.mode] || S.mode) + '</span><b>' + esc(S.mode === "daily" ? dateKey : (S.targetMs / 1000).toFixed(3) + "s × " + S.rounds) + '</b></div>' +
      '</div></div>' +
      '<div class="nb-block-list"><h4>' + esc(t("sessionSummary")) + '</h4><ul>' + rows + '</ul></div>' +
      '<div class="result-body"><p>' + esc(gi.summary) + '</p></div>' +
      '<div class="result-col" style="margin-top:6px"><h4>↻ ' + esc(gi.label) + '</h4><p style="margin:0;font-size:14.5px;line-height:1.8">' + esc(gi.tip) + '</p></div>' +
      '<div class="cg-result-extra"><p class="cg-code">' + esc(code) + '</p>' +
        '<p class="cg-note">' + esc(t("shareHint")) + '</p>' +
        (S.mode === "daily" ? '<p class="cg-streak">' + esc(t("dailyStreakLabel", { days: streak.currentStreak })) + '</p>' : '<p class="cg-note">' + esc(t("practiceNote")) + '</p>') +
      '</div>' +
      '<div class="result-actions">' +
        '<button class="btn btn-primary btn-sm" id="bsAgain">' + esc(t("playAgain")) + '</button>' +
        '<button class="btn btn-ghost btn-sm" id="bsCopy">' + esc(t("copyResult")) + '</button>' +
        '<button class="btn btn-ghost btn-sm" id="bsShare">' + esc(t("shareResult")) + '</button>' +
      '</div>' +
      '<p class="cg-note">' + esc(t("disclaimerShort")) + ' · ' + esc(D.disclaimer[L] || D.disclaimer.ko) + '</p>' +
      '</div>';

    document.getElementById("bsAgain").addEventListener("click", renderIntro);
    document.getElementById("bsCopy").addEventListener("click", function () { window.QACopy(copyText, t("copied")); });
    document.getElementById("bsShare").addEventListener("click", function () {
      window.QAShare((D.i18nSummary[L] || D.i18nSummary.ko).title, shareText + " " + code, location.origin + location.pathname);
    });

    if (S.mode === "daily" && window.PGLeaderboard) {
      window.PGLeaderboard.attach(root, "blind_5s", score, g.grade + " · ±" + meanAbsErrorMs + "ms");
    }
  }

  /* ---------- visibility guard: hidden tab voids the round ---------- */
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && (R.phase === "running" || R.phase === "ready" || R.phase === "go")) invalidateRound("visibility");
  });
  window.addEventListener("blur", function () {
    if (R.phase !== "running") return;
    var w = document.getElementById("bsWarn");       /* blur only shows a warning badge, never voids */
    if (w) w.textContent = "!";
  });
  window.addEventListener("focus", function () {
    var w = document.getElementById("bsWarn");
    if (w) w.textContent = "";
  });

  if (!D.roundRule || !D.grades || !D.grades.length) { root.innerHTML = '<p class="lb-empty">' + esc(D.title || "") + '</p>'; return; }
  renderIntro();
})();
