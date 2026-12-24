/* 팔레트 : PLAYGROUND — NO.29 2027 신년 키워드 테스트 engine (window.PG_KEYWORD_2027)
 * 6문항 · 3축(추진 방식 · 에너지 방향 · 호흡) × 2문항 · 8키워드
 * 축별 다수결, 1:1 동점은 그 축의 마지막 문항 선택 채택 · 결과 코드 KEY2027-{3글자} */
(function () {
  "use strict";
  var root = document.getElementById("keyword2027App");
  if (!root) return;
  var D = window.PG_KEYWORD_2027;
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
  function t(s, vars) {
    s = s == null ? "" : String(s);
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split("{" + k + "}").join(String(vars[k])); });
    return s;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '\"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function readLast() { try { return localStorage.getItem(D.lastKey) || ""; } catch (e) { return ""; } }
  function writeLast(code) { try { localStorage.setItem(D.lastKey, code); } catch (e) {} }

  var QS = UI.questions || [];
  var OV = D.optionValues || [];
  var state = { idx: 0, answers: [], phase: "intro" };

  function shell(inner) {
    var p = Math.round((state.idx / QS.length) * 100);
    return '<div class="quiz-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + p + '" aria-label="' + esc(t(UI.completed, { p: p })) + '"><i style="width:' + p + '%"></i></div>' +
      '<div class="quiz-step"><span>' + esc(t(UI.qCounter, { i: Math.min(state.idx + 1, QS.length), n: QS.length })) + '</span><span>' + esc(t(UI.completed, { p: p })) + '</span></div>' + inner;
  }

  /* ---------- intro ---------- */
  function renderIntro() {
    state.phase = "intro";
    state.idx = 0;
    state.answers = [];
    var lastCode = readLast();
    var lastHtml = "";
    if (lastCode && UI.results && UI.results[lastCode]) {
      lastHtml = '<p class="kw-last"><span>' + esc(UI.lastLabel) + '</span> <b>' + esc(UI.results[lastCode].keyword) + '</b> <small>KEY2027-' + esc(lastCode) + '</small></p>';
    }
    var steps = [UI.howto1, UI.howto2, UI.howto3].map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
    var badges = (UI.axes || []).map(function (a) { return '<span class="badge">' + esc(a.label) + '</span>'; }).join("");
    root.innerHTML = '<div class="q-stage cg-intro kw-intro">' +
      '<div class="result-kicker">' + esc(UI.resultKicker) + '</div>' +
      '<h2 class="cg-title">' + esc(UI.title) + '</h2>' +
      '<p class="lead cg-lead">' + esc(UI.subtitle) + '</p>' +
      '<div class="quiz-badges cg-center"><span class="badge">' + esc(UI.category) + '</span>' + badges + '</div>' +
      '<div class="kw-start-wrap"><button type="button" class="btn btn-primary" id="kwStart">' + esc(UI.startBtn) + '</button></div>' +
      lastHtml +
      '<div class="seq-howto"><b class="sch-howto-t">' + esc(UI.howtoTitle) + '</b><ul>' + steps + '</ul>' +
        '<p class="kw-intro-note">' + esc(UI.introNote) + '</p></div>' +
      '<p class="cg-note">' + esc(UI.disclaimerShort) + '</p>' +
      '</div>';
    document.getElementById("kwStart").addEventListener("click", function () { state.idx = 0; state.answers = []; renderQ(); });
  }

  /* ---------- questions ---------- */
  function renderQ() {
    state.phase = "q";
    var q = QS[state.idx];
    var ax = (UI.axes || [])[q.axis] || { label: "" };
    var keys = ["A", "B"];
    var texts = [q.a, q.b];
    var opts = texts.map(function (txt, i) {
      var sel = state.answers[state.idx] === i ? " selected" : "";
      return '<button type="button" class="q-option kw-opt' + sel + '" data-i="' + i + '"><span class="opt-key">' + keys[i] + '</span><span>' + esc(txt) + '</span></button>';
    }).join("");
    root.innerHTML = shell('<div class="q-stage kw-stage">' +
      '<div class="q-num">Q' + (state.idx + 1) + ' · ' + esc(ax.label) + '</div>' +
      '<div class="q-text">' + esc(q.prompt) + '</div>' +
      '<div class="q-options kw-options">' + opts + '</div>' +
      '<div class="q-nav"><button type="button" class="link-btn" id="kwBack"' + (state.idx === 0 ? ' disabled style="opacity:.35"' : '') + '>' + esc(UI.prevBtn) + '</button>' +
        '<span>' + esc(state.idx === QS.length - 1 ? UI.lastHint : UI.pickHint) + '</span></div>' +
      '</div>');
    root.querySelectorAll(".kw-opt").forEach(function (b) {
      b.addEventListener("click", function () {
        state.answers[state.idx] = parseInt(b.getAttribute("data-i"), 10);
        if (state.idx < QS.length - 1) { state.idx++; setTimeout(renderQ, 120); }
        else renderResult();
      });
    });
    var back = document.getElementById("kwBack");
    if (back && state.idx > 0) back.addEventListener("click", function () { state.idx--; renderQ(); });
  }

  /* ---------- scoring ---------- */
  function tally() {
    var counts = [{}, {}, {}];
    var lastChoice = {};
    for (var qi = 0; qi < QS.length; qi++) {
      var ax = QS[qi].axis;
      var pick = state.answers[qi] == null ? 0 : state.answers[qi];
      var vals = OV[qi] || [];
      var v = vals[pick];
      if (v == null) continue;
      counts[ax][v] = (counts[ax][v] || 0) + 1;
      lastChoice[ax] = v;
    }
    var code = "";
    var rows = [];
    for (var a = 0; a < 3; a++) {
      var poles = D.axisLetters[a];
      var c0 = counts[a][poles[0]] || 0, c1 = counts[a][poles[1]] || 0;
      var win, tie = false;
      if (c0 > c1) win = poles[0];
      else if (c1 > c0) win = poles[1];
      else { win = lastChoice[a] || poles[0]; tie = true; }
      code += win;
      var axUI = (UI.axes || [])[a] || {};
      var winIdx = poles.indexOf(win);
      rows.push({
        label: axUI.label || "",
        win: winIdx === 0 ? axUI.p0 : axUI.p1,
        desc: winIdx === 0 ? axUI.p0d : axUI.p1d,
        letter: win, tie: tie, pct: Math.round((Math.max(c0, c1) / 2) * 100)
      });
    }
    return { code: code, rows: rows };
  }

  /* ---------- result ---------- */
  function renderResult() {
    state.phase = "result";
    var res = tally();
    var code = res.code;
    var R = (UI.results || {})[code] || (UI.results || {})["MOF"];
    var match = (UI.results || {})[R.match] || null;
    writeLast(code);
    var codeStr = "KEY2027-" + code;
    var shareLine = t(UI.shareTemplate, { keyword: R.keyword, tagline: R.tagline });
    var copyText = shareLine + "\n" + codeStr + "\n" + location.origin + location.pathname;
    var shareText = t(UI.shareText, { keyword: R.keyword, code: code });

    var axisHtml = res.rows.map(function (r) {
      return '<div class="kw-axis"><span class="kw-axis-k">' + esc(r.label) + '</span>' +
        '<div class="kw-axis-m"><b>' + esc(r.win) + '</b><small>' + esc(r.desc) + (r.tie ? ' · ' + esc(UI.tieNote) : '') + '</small></div>' +
        '<span class="kw-axis-l" aria-hidden="true">' + esc(r.letter) + '</span></div>';
    }).join("");
    var tips = (R.tips || []).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");

    root.innerHTML = '<div class="q-stage result-card kw-result">' +
      '<div class="result-kicker">' + esc(UI.resultKicker) + '</div>' +
      '<div class="kw-hero"><span class="kw-year" aria-hidden="true">2027</span>' +
        '<h2 class="kw-keyword">' + esc(R.keyword) + '</h2>' +
        '<p class="result-tagline">' + esc(R.tagline) + '</p></div>' +
      '<div class="result-body"><p>' + esc(R.desc) + '</p></div>' +
      '<div class="kw-blocks">' +
        '<div class="kw-block"><span class="kw-block-k">' + esc(UI.flowLabel) + '</span><p>' + esc(R.flow) + '</p></div>' +
        '<div class="kw-block"><span class="kw-block-k">' + esc(UI.tipLabel) + '</span><ul>' + tips + '</ul></div>' +
        '<div class="kw-block kw-care"><span class="kw-block-k">' + esc(UI.careLabel) + '</span><p>' + esc(R.care) + '</p></div>' +
      '</div>' +
      '<div class="kw-axes"><h3 class="kw-axes-t">' + esc(UI.axesTitle) + '</h3>' + axisHtml + '</div>' +
      (match ? '<div class="kw-match"><span class="kw-match-k">' + esc(UI.matchLabel) + '</span><b>' + esc(match.keyword) + '</b><small>' + esc(R.match) + '</small></div>' : '') +
      '<div class="cg-result-extra"><p class="cg-code">' + esc(codeStr) + '</p><p class="cg-note">' + esc(UI.resultNote) + '</p></div>' +
      '<div class="result-actions">' +
        '<button type="button" class="btn btn-primary btn-sm" id="kwAgain">' + esc(UI.againBtn) + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="kwCopy">' + esc(UI.copyResult) + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="kwShare">' + esc(UI.shareResult) + '</button>' +
      '</div>' +
      '<p class="cg-note">' + esc(UI.disclaimerShort) + '</p>' +
      '</div>';

    document.getElementById("kwAgain").addEventListener("click", renderIntro);
    document.getElementById("kwCopy").addEventListener("click", function () { window.QACopy(copyText, UI.copied); });
    document.getElementById("kwShare").addEventListener("click", function () { window.QAShare(UI.title, shareText, location.origin + location.pathname); });

    if (window.PGLeaderboard) window.PGLeaderboard.attach(root, D.testId, 0, code);
  }

  renderIntro();
})();
