/* 팔레트 : PLAYGROUND — NO.32 두 연상 사이, 한 단어 engine (window.PG_WORD_BRIDGE)
 * 두 힌트 단어와 각각 짝을 이루는 공통 단어 1개 추론 · 6개국어 문항 은행
 * 데일리 5문항(KST 날짜 시드) + 연습 모드 · 1,000점 만점(오답 −60 · 힌트 −50)
 * C~S+ 5등급 · TOP 10(word_bridge, 점수 desc) · 공유 코드 BRIDGE-{YYYYMMDD|PRAC}-{SCORE}-{GRADE} */
(function () {
  "use strict";
  var root = document.getElementById("wordbridgeApp");
  if (!root) return;
  var D = window.PG_WORD_BRIDGE;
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
  var BANK = (D.bank && (D.bank[SITE_LANG] || D.bank[L] || D.bank.ko)) || [];
  function t(s, vars) {
    s = s == null ? "" : String(s);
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
  function kstDateKey(offsetMs) {
    var d = new Date(Date.now() + 9 * 3600 * 1000 + (offsetMs || 0));
    return d.toISOString().slice(0, 10);
  }
  function fnv1a32(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var x = Math.imul(a ^ (a >>> 15), 1 | a);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rng) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    return arr;
  }
  function norm(s) {
    s = String(s == null ? "" : s).toLowerCase().trim();
    try { s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC"); } catch (e) {}
    return s.replace(/[\s\-'’`.,!?~·:;"]/g, "");
  }
  function accepts(item) {
    var list = [norm(item.ans)];
    (item.alt || []).forEach(function (a) { var n = norm(a); if (n && list.indexOf(n) === -1) list.push(n); });
    return list;
  }
  var CHO = ["ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];
  function hintFor(ans) {
    ans = String(ans == null ? "" : ans);
    var chars = Array.from(ans.replace(/\s+/g, ""));
    if (SITE_LANG === "ko") {
      var out = "";
      for (var i = 0; i < chars.length; i++) {
        var c = chars[i].charCodeAt(0);
        if (c >= 0xAC00 && c <= 0xD7A3) out += CHO[Math.floor((c - 0xAC00) / 588)];
        else out += chars[i];
      }
      return t(UI.hintFmt, { c: out, n: chars.length });
    }
    return t(UI.hintFmt, { c: chars[0] || "", n: chars.length });
  }

  function gradeFor(score) {
    for (var i = 0; i < D.grades.length; i++) if (score >= D.grades[i].min) return D.grades[i];
    return D.grades[D.grades.length - 1];
  }
  function gradeInfo(g) { return (g.i18n && (g.i18n[L] || g.i18n.ko)) || { label: g.key, summary: "", tip: "" }; }

  function pickQuestions(seedStr) {
    var rng = mulberry32(fnv1a32(seedStr));
    var idxs = [];
    for (var i = 0; i < BANK.length; i++) idxs.push(i);
    shuffle(idxs, rng);
    var picked = [], used = {};
    for (var j = 0; j < idxs.length && picked.length < D.dailyCount; j++) {
      var it = BANK[idxs[j]], k = norm(it.ans);
      if (used[k]) continue;
      used[k] = 1; picked.push(it);
    }
    for (var m = 0; m < idxs.length && picked.length < D.dailyCount; m++) {
      if (picked.indexOf(BANK[idxs[m]]) === -1) picked.push(BANK[idxs[m]]);
    }
    return picked;
  }
  function dailySeed(date) { return D.dailySalt + date; }

  var S = { phase: "intro", mode: "daily", items: [], idx: 0, cur: null, score: 0, correct: 0, hints: 0, wrongs: 0, results: [], attach: true };

  function bestLine() {
    var b = loadJSON(D.bestKey);
    return (b && b.score != null) ? t(UI.bestLine, { score: b.score, grade: b.grade || "" }) : UI.bestNone;
  }
  function streakLine() {
    var st = loadJSON(D.streakKey);
    if (!st || !st.count) return "";
    return '<span class="badge">' + esc(UI.streakLabel) + ' ' + esc(t(UI.streakDays, { n: st.count })) + '</span>';
  }
  function todayRecord() {
    var rec = loadJSON(D.dailyKey);
    if (rec && rec.date === kstDateKey() && rec.lang === SITE_LANG && rec.score != null) return rec;
    return null;
  }
  function bumpStreak() {
    var today = kstDateKey();
    var st = loadJSON(D.streakKey) || { last: "", count: 0 };
    if (st.last === today) return st;
    st = { last: today, count: st.last === kstDateKey(-86400000) ? (Number(st.count) || 0) + 1 : 1 };
    saveJSON(D.streakKey, st);
    return st;
  }

  /* ---------- intro ---------- */
  function renderIntro() {
    S.phase = "intro";
    S.cur = null;
    var today = kstDateKey();
    var rec = todayRecord();
    var steps = [UI.howto1, UI.howto2, UI.howto3].map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
    var actions = "";
    if (rec) {
      actions = '<p class="wb-done-line">' + esc(UI.dailyDone) + ' · <b>' + rec.score + '</b> / 1,000 · ' + esc(rec.grade || "") + '</p>' +
        '<div class="wb-start-wrap"><button type="button" class="btn btn-primary" id="wbView">' + esc(UI.viewResultBtn) + '</button>' +
        '<button type="button" class="btn btn-ghost" id="wbPrac">' + esc(UI.startPracticeBtn) + '</button></div>';
    } else {
      actions = '<div class="wb-start-wrap"><button type="button" class="btn btn-primary" id="wbDaily">' + esc(UI.startDailyBtn) + '</button>' +
        '<button type="button" class="btn btn-ghost" id="wbPrac">' + esc(UI.startPracticeBtn) + '</button></div>';
    }
    root.innerHTML = '<div class="q-stage cg-intro wb-intro">' +
      '<div class="result-kicker">' + esc(UI.resultKicker) + '</div>' +
      '<h2 class="cg-title">' + esc(UI.title) + '</h2>' +
      '<p class="lead cg-lead">' + esc(UI.subtitle) + '</p>' +
      '<div class="quiz-badges cg-center"><span class="badge">' + esc(UI.category) + '</span>' +
        '<span class="badge gold">' + esc(UI.bestLabel) + ' ' + esc(bestLine()) + '</span>' + streakLine() + '</div>' +
      '<p class="wb-date">' + esc(t(UI.dailyDate, { date: today })) + '</p>' +
      actions +
      '<div class="seq-howto"><b class="sch-howto-t">' + esc(UI.howtoTitle) + '</b><ul>' + steps + '</ul>' +
        '<p class="wb-intro-note">' + esc(UI.introNote) + '</p></div>' +
      '<p class="cg-note">' + esc(UI.disclaimerShort) + '</p>' +
      '</div>';
    if (!rec && document.getElementById("wbDaily")) document.getElementById("wbDaily").addEventListener("click", function () { startMode("daily"); });
    if (rec && document.getElementById("wbView")) document.getElementById("wbView").addEventListener("click", function () { viewDaily(rec); });
    document.getElementById("wbPrac").addEventListener("click", function () { startMode("practice"); });
  }

  /* ---------- run ---------- */
  function startMode(mode) {
    S.mode = mode;
    S.idx = 0; S.score = 0; S.correct = 0; S.hints = 0; S.wrongs = 0; S.results = [];
    S.attach = (mode === "daily");
    if (mode === "daily") S.items = pickQuestions(dailySeed(kstDateKey()));
    else S.items = pickQuestions(D.dailySalt + "prac|" + Date.now() + "|" + Math.random());
    renderQ();
  }

  function renderQ() {
    S.phase = "q";
    var q = S.items[S.idx];
    S.cur = { item: q, hint: false, wrong: 0, done: false, pts: 0, ok: false };
    var pct = Math.round((S.idx / S.items.length) * 100);
    var bar = '<div class="quiz-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i></div>';
    root.innerHTML = '<div class="q-stage wb-stage">' + bar +
      '<div class="wb-topline"><span>' + esc(t(UI.progress, { i: S.idx + 1, n: S.items.length, score: S.score })) + '</span><span>' + esc(S.mode === "daily" ? UI.modeDaily : UI.modePractice) + '</span></div>' +
      '<p class="wb-prompt">' + esc(UI.prompt) + '</p>' +
      '<div class="wb-clues">' +
        '<div class="wb-clue"><small>' + esc(UI.clueLabelA) + '</small><b>' + esc(q.a) + '</b></div>' +
        '<span class="wb-plus" aria-hidden="true">+</span>' +
        '<div class="wb-clue"><small>' + esc(UI.clueLabelB) + '</small><b>' + esc(q.b) + '</b></div>' +
      '</div>' +
      '<div class="wb-form"><input type="text" class="wb-input" id="wbInput" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="30" placeholder="' + esc(UI.answerPlaceholder) + '" aria-label="' + esc(UI.answerAria) + '">' +
        '<button type="button" class="btn btn-primary" id="wbSubmit">' + esc(UI.submitBtn) + '</button></div>' +
      '<div class="wb-hintrow"><button type="button" class="btn btn-ghost btn-sm" id="wbHint">' + esc(UI.hintBtn) + '</button>' +
        '<span class="wb-hintline" id="wbHintLine" hidden></span></div>' +
      '<p class="wb-status" id="wbStatus" role="status"></p>' +
      '</div>';
    var input = document.getElementById("wbInput");
    document.getElementById("wbSubmit").addEventListener("click", submitAnswer);
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); submitAnswer(); } });
    document.getElementById("wbHint").addEventListener("click", useHint);
    try { input.focus(); } catch (e) {}
  }

  function submitAnswer() {
    if (S.phase !== "q" || !S.cur || S.cur.done) return;
    var input = document.getElementById("wbInput");
    var status = document.getElementById("wbStatus");
    var raw = input ? input.value : "";
    var v = norm(raw);
    if (!v) { if (input) input.focus(); return; }
    if (accepts(S.cur.item).indexOf(v) !== -1) { solve(); return; }
    S.cur.wrong += 1;
    S.wrongs += 1;
    if (S.cur.wrong >= D.maxWrong) { failQuestion(); return; }
    if (status) status.textContent = t(UI.wrongMsg, { left: D.maxWrong - S.cur.wrong });
    if (input) { input.value = ""; input.focus(); }
  }

  function useHint() {
    if (S.phase !== "q" || !S.cur || S.cur.done || S.cur.hint) return;
    S.cur.hint = true;
    S.hints += 1;
    var line = document.getElementById("wbHintLine");
    if (line) { line.hidden = false; line.textContent = t(UI.hintLine, { hint: hintFor(S.cur.item.ans) }); }
    var btn = document.getElementById("wbHint");
    if (btn) { btn.disabled = true; btn.textContent = t(UI.hintLine, { hint: hintFor(S.cur.item.ans) }); }
    var input = document.getElementById("wbInput");
    if (input) input.focus();
  }

  function solve() {
    var pts = Math.max(0, D.pointsPerQuestion - (S.cur.hint ? D.hintPenalty : 0) - D.wrongPenalty * S.cur.wrong);
    S.score += pts;
    S.correct += 1;
    S.cur.pts = pts;
    S.cur.ok = true;
    S.cur.done = true;
    S.results.push({ item: S.cur.item, ok: true, pts: pts });
    renderFeedback(true, pts);
  }

  function failQuestion() {
    S.cur.pts = 0;
    S.cur.ok = false;
    S.cur.done = true;
    S.results.push({ item: S.cur.item, ok: false, pts: 0 });
    renderFeedback(false, 0);
  }

  function renderFeedback(ok, pts) {
    S.phase = "fb";
    var q = S.cur.item;
    var last = S.idx >= S.items.length - 1;
    var title = ok ? t(UI.solvedMsg, { ans: q.ans }) : t(UI.failedMsg, { ans: q.ans });
    var ptsTxt = ok ? t(UI.solvedPts, { pts: pts }) : "0";
    var extra = [];
    if (S.cur.hint) extra.push(UI.hintsLabel + " 1");
    if (S.cur.wrong) extra.push(UI.wrongsLabel + " " + S.cur.wrong);
    root.innerHTML = '<div class="q-stage wb-stage">' +
      '<div class="qb-wrap">' +
      '<div class="wb-fb ' + (ok ? "wb-fb-ok" : "wb-fb-fail") + '">' +
        '<div class="wb-fb-head"><b class="wb-fb-title">' + esc(title) + '</b><span class="wb-fb-pts">' + esc(ptsTxt) + '</span></div>' +
        '<p class="wb-ex">' + esc(q.ex1) + ' · ' + esc(q.ex2) + '</p>' +
        (extra.length ? '<p class="wb-fb-meta">' + esc(extra.join(" · ")) + '</p>' : '') +
      '</div>' +
      '<div class="wb-clues wb-clues-dim">' +
        '<div class="wb-clue"><small>' + esc(UI.clueLabelA) + '</small><b>' + esc(q.a) + '</b></div>' +
        '<span class="wb-plus" aria-hidden="true">+</span>' +
        '<div class="wb-clue"><small>' + esc(UI.clueLabelB) + '</small><b>' + esc(q.b) + '</b></div>' +
      '</div>' +
      '<div class="wb-nextwrap"><button type="button" class="btn btn-primary" id="wbNext">' + esc(last ? UI.finishBtn : UI.nextBtn) + '</button></div>' +
      '</div></div>';
    document.getElementById("wbNext").addEventListener("click", function () {
      S.idx += 1;
      if (S.idx >= S.items.length) finishRun(false);
      else renderQ();
    });
  }

  /* ---------- result ---------- */
  function finishRun(fromView) {
    S.phase = "result";
    var total = S.score;
    var g = gradeFor(total);
    var gi = gradeInfo(g);
    var today = kstDateKey();
    var compact = today.replace(/-/g, "");
    var isDaily = S.mode === "daily";
    var code = "BRIDGE-" + (isDaily ? compact : "PRAC") + "-" + total + "-" + g.key;
    var isBest = false;
    var b = loadJSON(D.bestKey);
    if (!b || total > Number(b.score || 0)) {
      isBest = true;
      saveJSON(D.bestKey, { score: total, grade: g.key, date: today });
    }
    if (isDaily && !fromView) {
      saveJSON(D.dailyKey, {
        date: today, lang: SITE_LANG, score: total, grade: g.key, code: code,
        correct: S.correct, hints: S.hints, wrongs: S.wrongs,
        oks: S.results.map(function (r) { return r.ok ? 1 : 0; }),
        pts: S.results.map(function (r) { return r.pts; })
      });
      bumpStreak();
    }
    renderResult({ total: total, g: g, gi: gi, code: code, isDaily: isDaily, isBest: isBest, attach: isDaily && !fromView && S.attach });
  }

  function renderResult(o) {
    var gi = o.gi;
    var shareLine = t(UI.shareTemplate, { score: o.total, grade: o.g.key });
    var copyText = shareLine + "\n" + o.code + "\n" + location.origin + location.pathname;
    var shareText = t(UI.shareText, { score: o.total, grade: o.g.key }) + " · " + o.code;
    var review = S.results.map(function (r, i) {
      return '<li class="' + (r.ok ? "wb-ok" : "wb-fail") + '"><span class="wb-rv-i">' + (i + 1) + '</span>' +
        '<span class="wb-rv-w">' + esc(r.item.a) + ' + ' + esc(r.item.b) + ' → <b>' + esc(r.item.ans) + '</b></span>' +
        '<span class="wb-rv-mark">' + (r.ok ? "✓ +" + r.pts : "✗") + '</span></li>';
    }).join("");
    root.innerHTML = '<div class="q-stage result-card wb-result">' +
      '<div class="result-kicker">' + esc(UI.resultKicker) + '</div>' +
      '<h2 class="result-type"><span>' + esc(gi.label) + '</span></h2>' +
      '<p class="result-tagline">' + esc(t(UI.bestLine, { score: o.total, grade: o.g.key })) + (o.isBest ? ' · ' + esc(UI.newBest) : '') + '</p>' +
      '<div class="wb-big"><b>' + o.total + '</b><span>/ 1,000</span></div>' +
      '<div class="score-ring"><div class="score-facts">' +
        '<div><span>' + esc(UI.correctLabel) + '</span><b>' + S.correct + ' / ' + S.items.length + '</b></div>' +
        '<div><span>' + esc(UI.hintsLabel) + '</span><b>' + S.hints + '</b></div>' +
        '<div><span>' + esc(UI.wrongsLabel) + '</span><b>' + S.wrongs + '</b></div>' +
        '<div><span>' + esc(UI.modeLabel) + '</span><b>' + esc(o.isDaily ? UI.modeDaily : UI.modePractice) + '</b></div>' +
        '<div><span>' + esc(UI.gradeLabel) + '</span><b>' + esc(o.g.key) + '</b></div>' +
      '</div></div>' +
      '<div class="result-body"><p>' + esc(gi.summary) + '</p></div>' +
      '<ul class="wb-review">' + review + '</ul>' +
      '<div class="result-col" style="margin-top:6px"><h4>↻ ' + esc(gi.label) + '</h4><p style="margin:0;font-size:14.5px;line-height:1.8">' + esc(gi.tip) + '</p></div>' +
      '<div class="cg-result-extra"><p class="cg-code">' + esc(o.code) + '</p>' + (o.isDaily ? '' : '<p class="cg-note">' + esc(UI.practiceNote) + '</p>') + '</div>' +
      '<div class="result-actions">' +
        '<button type="button" class="btn btn-primary btn-sm" id="wbAgain">' + esc(o.isDaily ? UI.practiceAgainBtn : UI.againBtn) + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="wbCopy">' + esc(UI.copyResult) + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="wbShare">' + esc(UI.shareResult) + '</button>' +
      '</div>' +
      '<p class="cg-note">' + esc(UI.disclaimerShort) + '</p>' +
      '</div>';

    document.getElementById("wbAgain").addEventListener("click", function () { startMode("practice"); });
    document.getElementById("wbCopy").addEventListener("click", function () { window.QACopy(copyText, UI.copied); });
    document.getElementById("wbShare").addEventListener("click", function () { window.QAShare(UI.title, shareText, location.origin + location.pathname); });

    if (o.attach && window.PGLeaderboard) window.PGLeaderboard.attach(root, D.testId, o.total, o.g.key);
  }

  function viewDaily(rec) {
    S.mode = "daily";
    S.items = pickQuestions(dailySeed(rec.date));
    S.score = rec.score; S.correct = rec.correct || 0; S.hints = rec.hints || 0; S.wrongs = rec.wrongs || 0;
    S.results = S.items.map(function (it, i) {
      var ok = (rec.oks && rec.oks[i]) === 1;
      return { item: it, ok: ok, pts: (rec.pts && rec.pts[i]) || 0 };
    });
    S.attach = false;
    var g = gradeFor(rec.score);
    var gi = gradeInfo(g);
    renderResult({ total: rec.score, g: g, gi: gi, code: rec.code || ("BRIDGE-" + rec.date.replace(/-/g, "") + "-" + rec.score + "-" + g.key), isDaily: true, isBest: false, attach: false });
  }

  renderIntro();
})();
