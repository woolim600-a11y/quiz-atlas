/* 팔레트 : PLAYGROUND — NO.27 5단 힌트 수수께끼 (What Am I?) engine (window.PG_FIVE_CLUES)
 * 1인칭 5단계 단서 카드 · 정답 1,000점 만점(단서 +1개 −200 · 오답 −100) · C~S+ 5등급
 * 데일리: KST 날짜 순환(문제 은행 30개) · 스트릭(pg_five_clues_streak) · TOP 10(five_clues)
 * 연습 아카이브: 원하는 문제 선택 · 스트릭·기록 보드 무영향 · 스포일러 없는 5칸 이모지 공유 */
(function () {
  "use strict";
  var root = document.getElementById("fiveCluesApp");
  if (!root) return;
  var D = window.PG_FIVE_CLUES;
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

  function kstDateKey(offsetDays) {
    var d = new Date(Date.now() + 9 * 3600 * 1000 + (offsetDays || 0) * 86400000);
    return d.toISOString().slice(0, 10);
  }
  function dayNumber(dateKey) {
    var p = dateKey.split("-");
    return Math.floor((Date.UTC(+p[0], +p[1] - 1, +p[2]) - Date.UTC(2026, 0, 1)) / 86400000) + 1;
  }
  function dateCompact(k) { return String(k).replace(/-/g, ""); }
  function streakT(key, days) {
    var s = t(key, { days: days });
    if (L === "fr" && Number(days) === 1) s = s.replace(/(\d+) jours/g, "$1 jour");
    return s;
  }
  function normalize(s) {
    try { s = String(s == null ? "" : s).normalize("NFKC"); } catch (e) { s = String(s == null ? "" : s); }
    return s.toLowerCase().replace(/[\s·.,'’‘"“”«»()\-_!?~:;]/g, "");
  }

  var RID = {};
  D.riddles.forEach(function (r) { RID[r.id] = r; });
  var ALIAS = {};
  D.riddles.forEach(function (r) {
    var set = {};
    ["ko", "en", "ja", "zh", "es", "fr"].forEach(function (lg) { if (r.answer[lg]) set[normalize(r.answer[lg])] = 1; });
    (r.alt || []).forEach(function (a) { if (a) set[normalize(a)] = 1; });
    ALIAS[r.id] = set;
  });

  var streak = loadJSON(D.streakKey) || { lastPlayedDate: "", currentStreak: 0, longestStreak: 0, totalDailyRuns: 0, solvedCount: 0 };
  var archive = loadJSON(D.archiveKey) || {};
  var dailyRec = loadJSON(D.dailyKey) || null;
  var best = loadJSON(D.bestKey) || {};

  function gradeFor(score) {
    for (var i = 0; i < D.grades.length; i++) if (score >= D.grades[i].min) return D.grades[i];
    return D.grades[D.grades.length - 1];
  }
  function gradeInfo(g) { return (g.i18n && (g.i18n[L] || g.i18n.ko)) || { label: g.key, summary: "", tip: "" }; }
  function catLabel(cat) {
    return cat === "nature" ? t("catNature") : cat === "object" ? t("catObject") : cat === "science" ? t("catScience") : t("catWorld");
  }
  function dailyIndex(dateKey) {
    var n = D.riddles.length;
    return (((dayNumber(dateKey) - 1) % n) + n) % n;
  }
  function slotsFor(clueIdx, wrong, solved) {
    if (!solved) return "⬛⬛⬛⬛🟥";
    var out = "";
    for (var i = 1; i <= 5; i++) {
      if (i < clueIdx) out += "⬛";
      else if (i === clueIdx) out += wrong === 0 ? "🟩" : "🟨";
      else out += "⬜";
    }
    return out;
  }

  var GAME = null;

  /* ---------- intro ---------- */
  function renderIntro() {
    GAME = null;
    var today = kstDateKey(0);
    var doneToday = dailyRec && dailyRec.dateKey === today;
    var steps = [t("howto1"), t("howto2"), t("howto3")].map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
    var streakHtml = streak.currentStreak > 0
      ? '<p class="cg-streak">' + esc(streakT("streakLabel", streak.currentStreak)) + ' · ' + esc(streakT("streakLongest", streak.longestStreak || streak.currentStreak)) + '</p>' : "";
    var dailySub = doneToday ? t("dailyDoneLine", { grade: dailyRec.grade || "", score: dailyRec.score }) : t("dailyNote", { n: D.riddles.length });
    root.innerHTML = '<div class="q-stage cg-intro fc-intro">' +
      '<div class="result-kicker">FIVE CLUES · ' + esc(D.no) + '</div>' +
      '<h2 class="cg-title">' + esc(t("title")) + '</h2>' +
      '<p class="lead cg-lead">' + esc(t("subtitle")) + '</p>' +
      '<div class="quiz-badges cg-center"><span class="badge">' + esc(t("category")) + '</span><span class="badge">5 → 1,000</span>' +
        (best && best.score != null ? '<span class="badge gold">' + esc(t("gradeLabel")) + ' ' + esc(best.grade || "") + ' · ' + esc(best.score) + '</span>' : '') + '</div>' +
      streakHtml +
      '<div class="cg-modes" role="group" aria-label="' + esc(t("modeDaily")) + ' / ' + esc(t("modeArchive")) + '">' +
        '<button type="button" class="cg-mode" id="fcDaily"><b>' + esc(doneToday ? t("dailyDoneBtn") : t("dailyBtn")) + '</b><span>' + esc(t("modeDaily")) + ' · ' + esc(today) + '</span><span class="fc-mode-sub">' + esc(dailySub) + '</span></button>' +
        '<button type="button" class="cg-mode" id="fcArchive"><b>' + esc(t("archiveBtn", { n: D.riddles.length })) + '</b><span>' + esc(t("archiveNote")) + '</span></button>' +
      '</div>' +
      '<div class="seq-howto"><b class="sch-howto-t">' + esc(t("howtoTitle")) + '</b><ul>' + steps + '</ul>' +
        '<p class="st-acc-note">' + esc(t("slotLegend")) + '</p></div>' +
      '<p class="cg-note">' + esc(t("disclaimerShort")) + '</p>' +
      '</div>';

    document.getElementById("fcDaily").addEventListener("click", function () {
      if (doneToday) { renderResult({ riddleId: dailyRec.riddleId, mode: "daily", dateKey: today, clueIdx: dailyRec.clueIdx, wrong: dailyRec.wrong, score: dailyRec.score, solved: dailyRec.solved }, true); }
      else startRiddle(D.riddles[dailyIndex(today)], "daily", today);
    });
    document.getElementById("fcArchive").addEventListener("click", renderArchive);
  }

  /* ---------- archive list ---------- */
  function renderArchive() {
    GAME = null;
    var items = D.riddles.map(function (r, i) {
      var a = archive[r.id];
      var stars = "";
      for (var d = 1; d <= 3; d++) stars += d <= r.diff ? "★" : "☆";
      return '<button type="button" class="fc-arc-item' + (a ? " is-done" : "") + '" data-id="' + esc(r.id) + '">' +
        '<span class="fc-arc-no">#' + (i + 1 < 10 ? "0" : "") + (i + 1) + '</span>' +
        '<span class="fc-arc-main"><b>' + esc(catLabel(r.cat)) + '</b><small>' + esc(t("archiveDiff", { d: r.diff })) + ' · ' + stars + '</small></span>' +
        '<span class="fc-arc-tag">' + esc(a ? (a.solved === false ? t("resultFailed") : t("archiveSolvedTag", { grade: a.grade || "" })) : t("archiveNewTag")) + '</span>' +
        '</button>';
    }).join("");
    root.innerHTML = '<div class="q-stage fc-stage">' +
      '<div class="result-kicker">FIVE CLUES · ' + esc(D.no) + '</div>' +
      '<h2 class="fc-h2">' + esc(t("archiveTitle")) + '</h2>' +
      '<p class="cg-lead" style="text-align:left">' + esc(t("archiveLead")) + '</p>' +
      '<div class="fc-arc-grid">' + items + '</div>' +
      '<div class="result-actions"><button type="button" class="btn btn-ghost btn-sm" id="fcArcBack">' + esc(t("archiveBack")) + '</button></div>' +
      '<p class="cg-note">' + esc(t("archiveRatedNote")) + '</p>' +
      '</div>';
    document.getElementById("fcArcBack").addEventListener("click", renderIntro);
    root.querySelectorAll(".fc-arc-item").forEach(function (b) {
      b.addEventListener("click", function () { startRiddle(RID[b.getAttribute("data-id")], "archive", kstDateKey(0)); });
    });
  }

  /* ---------- play ---------- */
  function startRiddle(riddle, mode, dateKey) {
    GAME = { riddle: riddle, mode: mode, dateKey: dateKey, clueIdx: 1, wrong: 0, score: D.maxScore, done: false, solved: false };
    renderPlay();
  }

  function renderPlay() {
    var g = GAME, r = g.riddle;
    var cluesHtml = "";
    for (var i = 1; i <= 5; i++) {
      var open = i <= g.clueIdx;
      var txt = open ? (r.clues[L] && r.clues[L][i - 1]) || r.clues.ko[i - 1] : "•••";
      cluesHtml += '<li class="fc-clue' + (open ? " is-open" : " is-locked") + '" data-i="' + i + '">' +
        '<span class="fc-clue-no">' + i + '</span>' +
        '<p>' + esc(txt) + '</p></li>';
    }
    var nextLabel = t("nextClueBtn");
    var cluePill = esc(t("clueLabel", { i: "@@I@@" })).replace("@@I@@", '<b id="fcClueCount">' + g.clueIdx + '</b>');
    root.innerHTML = '<div class="q-stage fc-stage">' +
      '<div class="cg-hud">' +
        '<div class="ct-pill">' + esc(g.mode === "daily" ? t("modeDaily") : t("modeArchive")) + (g.mode === "daily" ? ' · ' + esc(g.dateKey) : '') + '</div>' +
        '<div class="ct-pill">' + cluePill + '</div>' +
        '<div class="ct-pill">' + esc(t("scoreLabel")) + ' <b id="fcScore">' + g.score + '</b></div>' +
      '</div>' +
      '<div class="fc-quote" aria-hidden="true">“?”</div>' +
      '<ol class="fc-clues" id="fcClues">' + cluesHtml + '</ol>' +
      '<div class="fc-answer-row">' +
        '<input type="text" id="fcInput" class="fc-input" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="40" placeholder="' + esc(t("inputPlaceholder")) + '" aria-label="' + esc(t("inputPlaceholder")) + '">' +
        '<button type="button" class="btn btn-primary btn-sm" id="fcCheck">' + esc(t("checkBtn")) + '</button>' +
      '</div>' +
      '<p class="fc-fb" id="fcFb" role="status"></p>' +
      '<div class="fc-actions">' +
        (g.clueIdx < 5 ? '<button type="button" class="btn btn-ghost btn-sm" id="fcNext">' + esc(nextLabel) + '</button>' : '<span class="fc-lastnote">' + esc(t("lastClueNote")) + '</span>') +
        '<button type="button" class="btn btn-ghost btn-sm" id="fcGive">' + esc(t("giveUpBtn")) + '</button>' +
      '</div>' +
      '<p class="cg-note">' + esc(t("answerNote")) + '</p>' +
      '</div>';

    var input = document.getElementById("fcInput");
    document.getElementById("fcCheck").addEventListener("click", checkAnswer);
    input.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { ev.preventDefault(); checkAnswer(); } });
    var nb = document.getElementById("fcNext");
    if (nb) nb.addEventListener("click", nextClue);
    document.getElementById("fcGive").addEventListener("click", giveUp);
    try { input.focus({ preventScroll: true }); } catch (e) {}
  }

  function refreshPlayCounters() {
    var cc = document.getElementById("fcClueCount"); if (cc) cc.textContent = String(GAME.clueIdx);
    var sc = document.getElementById("fcScore"); if (sc) sc.textContent = String(GAME.score);
  }

  function nextClue() {
    if (!GAME || GAME.done || GAME.clueIdx >= 5) return;
    GAME.clueIdx += 1;
    GAME.score = Math.max(0, GAME.score - D.clueCost);
    var li = root.querySelector('.fc-clue[data-i="' + GAME.clueIdx + '"]');
    if (li) {
      var txt = (GAME.riddle.clues[L] && GAME.riddle.clues[L][GAME.clueIdx - 1]) || GAME.riddle.clues.ko[GAME.clueIdx - 1];
      li.classList.remove("is-locked"); li.classList.add("is-open");
      var p = li.querySelector("p"); if (p) p.textContent = txt;
    }
    refreshPlayCounters();
    var fb = document.getElementById("fcFb"); if (fb) { fb.textContent = t("clueOpenMsg"); fb.className = "fc-fb"; }
    var nb = document.getElementById("fcNext");
    if (GAME.clueIdx >= 5 && nb) {
      nb.outerHTML = '<span class="fc-lastnote">' + esc(t("lastClueNote")) + '</span>';
    }
    var input = document.getElementById("fcInput"); if (input) { try { input.focus({ preventScroll: true }); } catch (e) {} }
  }

  function checkAnswer() {
    if (!GAME || GAME.done) return;
    var input = document.getElementById("fcInput");
    var raw = input ? input.value : "";
    var fb = document.getElementById("fcFb");
    if (!normalize(raw)) { if (fb) { fb.textContent = t("emptyGuess"); fb.className = "fc-fb is-bad"; } return; }
    if (ALIAS[GAME.riddle.id][normalize(raw)]) {
      GAME.solved = true;
      if (fb) { fb.textContent = t("correctGuess"); fb.className = "fc-fb is-ok"; }
      finalize();
    } else {
      GAME.wrong += 1;
      GAME.score = Math.max(0, GAME.score - D.wrongCost);
      refreshPlayCounters();
      if (fb) { fb.textContent = t("wrongGuess"); fb.className = "fc-fb is-bad"; }
      if (input) { input.classList.remove("is-shake"); void input.offsetWidth; input.classList.add("is-shake"); input.select(); }
    }
  }

  function giveUp() {
    if (!GAME || GAME.done) return;
    GAME.solved = false;
    GAME.score = 0;
    finalize();
  }

  function finalize() {
    if (!GAME || GAME.done) return;
    GAME.done = true;
    var g = GAME, r = g.riddle;
    var gr = gradeFor(g.score);
    var rec = { riddleId: r.id, mode: g.mode, dateKey: g.dateKey, clueIdx: g.clueIdx, wrong: g.wrong, score: g.score, solved: g.solved, grade: gr.key };
    if (g.mode === "archive") {
      var prev = archive[r.id];
      if (!prev || g.score > (prev.score || 0)) archive[r.id] = rec;
      saveJSON(D.archiveKey, archive);
    } else {
      dailyRec = rec;
      saveJSON(D.dailyKey, dailyRec);
      var today = kstDateKey(0);
      if (streak.lastPlayedDate !== today) {
        if (streak.lastPlayedDate && dayNumber(today) - dayNumber(streak.lastPlayedDate) === 1) streak.currentStreak = (streak.currentStreak || 0) + 1;
        else streak.currentStreak = 1;
        streak.lastPlayedDate = today;
        if ((streak.currentStreak || 0) > (streak.longestStreak || 0)) streak.longestStreak = streak.currentStreak;
        streak.totalDailyRuns = (streak.totalDailyRuns || 0) + 1;
      }
      if (g.solved) streak.solvedCount = (streak.solvedCount || 0) + 1;
      saveJSON(D.streakKey, streak);
      if (!best || g.score > (best.score || -1)) { best = { score: g.score, grade: gr.key, date: today }; saveJSON(D.bestKey, best); }
    }
    renderResult(rec, false);
  }

  /* ---------- result ---------- */
  function renderResult(rec, replay) {
    GAME = null;
    var r = RID[rec.riddleId];
    var gr = gradeFor(rec.score);
    var gi = gradeInfo(gr);
    var slots = slotsFor(rec.clueIdx, rec.wrong, rec.solved);
    var code = "CLUES-" + (rec.mode === "daily" ? dateCompact(rec.dateKey) : "ARCHIVE") + "-" + rec.score + "-" + gr.key;
    var dateTxt = rec.mode === "daily" ? rec.dateKey : "ARCHIVE";
    var copyText = t("shareTemplate", { date: dateTxt, score: rec.score, grade: gr.key, slots: slots }) + "\n" + location.origin + location.pathname;
    var shareText = t("shareText", { score: rec.score, grade: gr.key }) + " " + slots + " " + code;

    root.innerHTML = '<div class="q-stage result-card fc-result">' +
      '<div class="result-kicker">FIVE CLUES · ' + esc(D.no) + '</div>' +
      '<h2 class="result-type"><span>' + esc(gi.label) + '</span></h2>' +
      '<p class="result-tagline">' + esc(rec.solved ? t("resultSolved") : t("resultFailed")) + ' · ' + esc(t("scoreOf", { score: rec.score })) + '</p>' +
      '<div class="fc-slots" aria-label="' + esc(slots) + '"><span>' + esc(slots) + '</span></div>' +
      '<div class="fc-reveal"><span class="fc-reveal-k">' + esc(t("answerLabel")) + '</span><b class="fc-reveal-a">' + esc(r.answer[L] || r.answer.ko) + '</b></div>' +
      '<div class="fc-fact"><span class="fc-reveal-k">' + esc(t("factLabel")) + '</span><p>' + esc(r.fact[L] || r.fact.ko) + '</p></div>' +
      '<div class="score-ring"><div class="score-facts">' +
        '<div><span>' + esc(t("scoreLabel")) + '</span><b>' + rec.score + ' / 1,000</b></div>' +
        '<div><span>' + esc(t("gradeLabel")) + '</span><b>' + esc(gr.key) + '</b></div>' +
        '<div><span>' + esc(t("clueUsedLabel")) + '</span><b>' + rec.clueIdx + ' / 5</b></div>' +
        '<div><span>' + esc(t("wrongLabel")) + '</span><b>' + rec.wrong + '</b></div>' +
      '</div></div>' +
      '<div class="result-body"><p>' + esc(gi.summary) + '</p></div>' +
      '<div class="result-col" style="margin-top:6px"><h4>↻ ' + esc(gi.label) + '</h4><p style="margin:0;font-size:14.5px;line-height:1.8">' + esc(gi.tip) + '</p></div>' +
      '<div class="cg-result-extra"><p class="cg-code">' + esc(code) + '</p>' +
        '<p class="cg-note">' + esc(t("slotLegend")) + '</p>' +
        (rec.mode === "daily" ? '<p class="cg-streak">' + esc(streakT("streakLabel", streak.currentStreak)) + '</p><p class="cg-note">' + esc(t("dailyNextNote")) + '</p>' : '<p class="cg-note">' + esc(t("archiveRatedNote")) + '</p>') +
      '</div>' +
      '<div class="result-actions">' +
        '<button class="btn btn-primary btn-sm" id="fcCopy">' + esc(t("copyResult")) + '</button>' +
        '<button class="btn btn-ghost btn-sm" id="fcShare">' + esc(t("shareResult")) + '</button>' +
        '<button class="btn btn-ghost btn-sm" id="fcToArc">' + esc(t("toArchiveBtn")) + '</button>' +
        '<button class="btn btn-ghost btn-sm" id="fcHome">' + esc(t("archiveBack")) + '</button>' +
      '</div>' +
      '<p class="cg-note">' + esc(t("disclaimerShort")) + '</p>' +
      '</div>';

    document.getElementById("fcCopy").addEventListener("click", function () { window.QACopy(copyText, t("copied")); });
    document.getElementById("fcShare").addEventListener("click", function () { window.QAShare(t("title"), shareText, location.origin + location.pathname); });
    document.getElementById("fcToArc").addEventListener("click", renderArchive);
    document.getElementById("fcHome").addEventListener("click", renderIntro);

    if (!replay && rec.mode === "daily" && window.PGLeaderboard) {
      window.PGLeaderboard.attach(root, D.testId, rec.score, gr.key + " · " + rec.clueIdx + "/5");
    }
  }

  renderIntro();
})();
