/* 팔레트 : PLAYGROUND — NO.49 2027 신년 컬러 운세 (2027 New Year Colour Fortune) engine (window.PG_NEW_YEAR_COLOR)
 * 6문항 × 4선택 · 고른 답마다 8가지 색에 점수(주 색 +2, 보조 색 +1) · 최고점 색이 2027년의 대표 컬러
 * 결과 카드(컬러 스와치·키워드·한 해의 흐름·행운 포인트·해볼 일·조심할 것·색 비율·궁합 색) + 복사/공유
 * 완주 시 PGLeaderboard("new_year_color") 자동 등록(?dev=1 검증 모드는 등록 생략) */
(function () {
  "use strict";
  var root = document.getElementById("nycApp");
  if (!root) return;
  var D = window.PG_NEW_YEAR_COLOR;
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
  var DEV = false;
  try { DEV = new URLSearchParams(location.search).get("dev") === "1"; } catch (e) {}

  function tpl(s, vars) {
    s = s == null ? "" : String(s);
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split("{" + k + "}").join(String(vars[k])); });
    return s;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  var META = {};
  (D.colors || []).forEach(function (c) { META[c.id] = c; });
  var ORDER = D.colorOrder || Object.keys(META);

  var STORE_KEY = DEV ? (D.localStorageKey + "_dev") : D.localStorageKey;
  var LAST_KEY = DEV ? (D.lastKey + "_dev") : D.lastKey;
  function readLast() { try { return localStorage.getItem(LAST_KEY) || ""; } catch (e) { return ""; } }
  function writeLast(id) { try { localStorage.setItem(LAST_KEY, id); } catch (e) {} }
  function notePlayed(id) {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      var o = raw ? JSON.parse(raw) : { played: 0, counts: {} };
      o.played = (Number(o.played) || 0) + 1;
      o.counts = o.counts || {};
      o.counts[id] = (Number(o.counts[id]) || 0) + 1;
      localStorage.setItem(STORE_KEY, JSON.stringify(o));
    } catch (e) {}
  }

  var QS = UI.questions || [];
  var RAWQ = D.questions || [];
  var state = { idx: 0, answers: [], phase: "intro" };
  var KEYS = ["A", "B", "C", "D"];

  function shell(inner) {
    var p = Math.round((state.idx / QS.length) * 100);
    return '<div class="quiz-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + p + '" aria-label="' + esc(tpl(UI.completed, { p: p })) + '"><i style="width:' + p + '%"></i></div>' +
      '<div class="quiz-step"><span>' + esc(tpl(UI.qCounter, { i: Math.min(state.idx + 1, QS.length), n: QS.length })) + '</span><span>' + esc(tpl(UI.completed, { p: p })) + '</span></div>' + inner;
  }

  /* ---------- intro ---------- */
  function renderIntro() {
    state.phase = "intro";
    state.idx = 0;
    state.answers = [];
    var lastId = readLast();
    var lastHtml = "";
    if (lastId && UI.colors && UI.colors[lastId] && META[lastId]) {
      lastHtml = '<p class="nc-last"><span>' + esc(UI.lastLabel) + '</span><i style="background:' + esc(META[lastId].hex) + '" aria-hidden="true"></i><b>' + esc(UI.colors[lastId].name) + '</b></p>';
    }
    var steps = [UI.howto1, UI.howto2, UI.howto3].map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
    root.innerHTML = '<div class="q-stage cg-intro nc-intro">' +
      '<div class="result-kicker">' + esc(UI.introKicker) + '</div>' +
      '<h2 class="cg-title">' + esc(UI.title) + '</h2>' +
      '<p class="lead cg-lead">' + esc(UI.subtitle) + '</p>' +
      '<div class="quiz-badges cg-center"><span class="badge">' + esc(UI.category) + '</span><span class="badge gold">' + esc(UI.badge1) + '</span></div>' +
      '<div class="nc-start-wrap"><button type="button" class="btn btn-primary" id="ncStart">' + esc(UI.startBtn) + '</button></div>' +
      lastHtml +
      '<div class="seq-howto"><b class="sch-howto-t">' + esc(UI.howtoTitle) + '</b><ul>' + steps + '</ul>' +
        '<p class="nc-intro-note">' + esc(UI.introNote) + '</p></div>' +
      '<p class="cg-note">' + esc(UI.disclaimerShort) + '</p>' +
      '</div>';
    document.getElementById("ncStart").addEventListener("click", function () { state.idx = 0; state.answers = []; renderQ(); });
  }

  /* ---------- questions ---------- */
  function renderQ() {
    state.phase = "q";
    var q = QS[state.idx];
    if (!q) { renderResult(); return; }
    var opts = q.opts.map(function (txt, i) {
      var sel = state.answers[state.idx] === i ? " selected" : "";
      return '<button type="button" class="q-option nc-opt' + sel + '" data-i="' + i + '"><span class="opt-key">' + KEYS[i] + '</span><span>' + esc(txt) + '</span></button>';
    }).join("");
    root.innerHTML = shell('<div class="q-stage nc-stage">' +
      '<div class="q-num">' + esc(tpl(UI.qCounter, { i: state.idx + 1, n: QS.length })) + '</div>' +
      '<div class="q-text">' + esc(q.stem) + '</div>' +
      '<div class="q-options nc-options">' + opts + '</div>' +
      '<div class="q-nav"><button type="button" class="link-btn" id="ncBack"' + (state.idx === 0 ? ' disabled style="opacity:.35"' : '') + '>' + esc(UI.prevBtn) + '</button>' +
        '<span>' + esc(state.idx === QS.length - 1 ? UI.lastHint : UI.pickHint) + '</span></div>' +
      '</div>');
    root.querySelectorAll(".nc-opt").forEach(function (b) {
      b.addEventListener("click", function () {
        state.answers[state.idx] = parseInt(b.getAttribute("data-i"), 10);
        if (state.idx < QS.length - 1) { state.idx++; setTimeout(renderQ, 130); }
        else renderResult();
      });
    });
    var back = document.getElementById("ncBack");
    if (back && state.idx > 0) back.addEventListener("click", function () { state.idx--; renderQ(); });
  }

  /* ---------- scoring ---------- */
  function tally() {
    var sc = {};
    ORDER.forEach(function (id) { sc[id] = 0; });
    var total = 0;
    for (var qi = 0; qi < RAWQ.length; qi++) {
      var pick = state.answers[qi];
      if (pick == null) continue;
      var opt = RAWQ[qi].opts && RAWQ[qi].opts[pick];
      if (!opt || !opt.pts) continue;
      Object.keys(opt.pts).forEach(function (cid) {
        if (sc[cid] == null) sc[cid] = 0;
        sc[cid] += Number(opt.pts[cid]) || 0;
        total += Number(opt.pts[cid]) || 0;
      });
    }
    var win = ORDER[0];
    for (var i = 1; i < ORDER.length; i++) if (sc[ORDER[i]] > sc[win]) win = ORDER[i];
    var rows = ORDER.map(function (id, i) { return { id: id, score: sc[id] || 0, order: i }; });
    rows.sort(function (a, b) { return b.score - a.score || a.order - b.order; });
    return { code: win, scores: sc, rows: rows, total: total };
  }

  /* ---------- result ---------- */
  function renderResult() {
    state.phase = "result";
    var res = tally();
    var code = res.code;
    var R = (UI.colors && UI.colors[code]) || {};
    var M = META[code] || { hex: "#D6A545", soft: "#F4E3BF", deep: "#7A5A22" };
    writeLast(code);
    notePlayed(code);

    var shareLine = tpl(UI.shareTemplate, { name: R.name, hex: M.hex, keyword: R.keyword, tagline: R.tagline });
    var copyText = shareLine + "\n" + location.origin + location.pathname;
    var shareText = tpl(UI.shareText, { name: R.name, keyword: R.keyword, tagline: R.tagline });

    var bars = res.rows.slice(0, 4).map(function (r) {
      var cm = META[r.id] || {}, cr = (UI.colors && UI.colors[r.id]) || {};
      var pct = res.total ? Math.round((r.score / res.total) * 100) : 0;
      return '<div class="nc-bar' + (r.id === code ? " is-top" : "") + '"><span class="nc-bar-name"><i style="background:' + esc(cm.hex || "#ccc") + '" aria-hidden="true"></i>' + esc(cr.name || r.id) + '</span>' +
        '<span class="nc-bar-track"><i style="width:' + pct + '%;background:' + esc(cm.hex || "#ccc") + '"></i></span><b>' + pct + '%</b></div>';
    }).join("");

    var matchId = M.match;
    var mMeta = META[matchId] || {}, mUi = (UI.colors && UI.colors[matchId]) || {};

    root.innerHTML = '<div class="q-stage result-card nc-result">' +
      '<div class="result-kicker">' + esc(UI.resultKicker) + '</div>' +
      '<div class="nc-card" style="--nc:' + esc(M.hex) + ';--nc-soft:' + esc(M.soft) + ';--nc-deep:' + esc(M.deep) + '">' +
        '<div class="nc-swatch" aria-hidden="true"><span>' + esc(M.hex) + '</span></div>' +
        '<div class="nc-card-body">' +
          '<span class="nc-keyword">#' + esc(R.keyword) + '</span>' +
          '<h2 class="result-type nc-name">' + esc(R.name) + '</h2>' +
          '<p class="result-tagline nc-tag">' + esc(R.tagline) + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="nc-block nc-flow"><span class="nc-block-k">' + esc(UI.flowLabel) + '</span><p>' + esc(R.flow) + '</p></div>' +
      '<div class="nc-cols">' +
        '<div class="nc-block nc-lucky"><span class="nc-block-k">' + esc(UI.luckyLabel) + '</span><p>' + esc(R.lucky) + '</p></div>' +
        '<div class="nc-block nc-tip"><span class="nc-block-k">' + esc(UI.tipLabel) + '</span><p>' + esc(R.tip) + '</p></div>' +
        '<div class="nc-block nc-care"><span class="nc-block-k">' + esc(UI.careLabel) + '</span><p>' + esc(R.care) + '</p></div>' +
      '</div>' +
      '<div class="nc-mix"><h3 class="nc-mix-t">' + esc(UI.paletteTitle) + '</h3>' + bars + '</div>' +
      '<div class="nc-match"><span class="nc-match-k">' + esc(UI.matchLabel) + '</span><i style="background:' + esc(mMeta.hex || "#ccc") + '" aria-hidden="true"></i><b>' + esc(mUi.name || "") + '</b><small>#' + esc(mUi.keyword || "") + '</small></div>' +
      '<div class="result-actions">' +
        '<button type="button" class="btn btn-primary btn-sm" id="ncAgain">' + esc(UI.againBtn) + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="ncCopy">' + esc(UI.copyBtn) + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="ncShare">' + esc(UI.shareBtn) + '</button>' +
      '</div>' +
      '<p class="cg-note">' + esc(UI.resultNote) + '</p>' +
      (DEV ? '<p class="cg-note">' + esc(UI.devNote) + '</p>' : '') +
      '</div>';

    document.getElementById("ncAgain").addEventListener("click", renderIntro);
    document.getElementById("ncCopy").addEventListener("click", function () { if (window.QACopy) window.QACopy(copyText, UI.copied); });
    document.getElementById("ncShare").addEventListener("click", function () {
      if (window.QAShare) window.QAShare(UI.title, shareText, location.origin + location.pathname);
    });

    if (!DEV && window.PGLeaderboard) {
      try { window.PGLeaderboard.attach(root, D.testId, 0, code); } catch (e) {}
    }
  }

  renderIntro();

  /* ---------- verification hook ---------- */
  window.NewYearColor = {
    snapshot: function () {
      var res = state.phase === "result" ? tally() : null;
      return { phase: state.phase, idx: state.idx, answers: state.answers.slice(), code: res ? res.code : null, scores: res ? res.scores : null, dev: DEV, lang: SITE_LANG };
    },
    start: function () { state.idx = 0; state.answers = []; renderQ(); },
    reset: renderIntro
  };
})();
