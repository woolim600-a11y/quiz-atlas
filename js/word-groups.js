/* 팔레트 : PLAYGROUND — NO.44 16단어 4그룹 묶기 (Word Groups) engine (window.PG_WORD_GROUPS)
 * 16단어 → 공통 주제 4그룹(노랑→초록→파랑→보라) · 기회 4회 · 데일리(KST 날짜 시드, dayNum mod 14) + 무제한 연습
 * 이모지 결과 공유(스포일러 0) · 데일리 완주 시 TOP 10(word_groups) 등록
 * 전역 오염 방지: 모든 상태는 이 IIFE 안에만 둔다. */
(function () {
  "use strict";
  var root = document.getElementById("wgApp");
  if (!root) return;
  var D = window.PG_WORD_GROUPS;
  if (!D) return;
  var BANK = D.bank;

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
  var X = {
    ko: { kicker: "WORD GROUPS · NO.44", bestLabel: "최고 기록", bestNone: "아직 없음", bestLine: "최고 기록 · 실수 {n}회", mistakesShort: "실수 {n}회",
      dailyHint: "날짜 시드 · 모두 같은 퍼즐", unlimitedHint: "무작위 세트 · 무제한 연습", modeSwitch: "모드 선택으로 돌아가기",
      dailyInfo: "오늘의 데일리 · {date} · 모두에게 같은 퍼즐이에요.", unlimitedInfo: "무제한 연습 · {date} · 몇 번이고 새 퍼즐로 연습할 수 있어요.",
      progress: "정리한 그룹 {n} / 4", revealed: "정답 공개", resultSub: "그룹 {solved}/4 · 실수 {m}회 · {date} · {mode}", newBest: "새 최고 기록",
      practiceNote: "무제한 연습 기록은 기록 보드에 등록되지 않아요.", startDaily: "오늘의 데일리 시작", startUnlimited: "무제한 연습 시작", groupWord: "그룹" },
    en: { kicker: "WORD GROUPS · NO.44", bestLabel: "Best", bestNone: "None yet", bestLine: "Best · {n} mistakes", mistakesShort: "{n} mistakes",
      dailyHint: "Date-seeded · same puzzle for everyone", unlimitedHint: "Random sets · endless practice", modeSwitch: "Back to modes",
      dailyInfo: "Today's Daily · {date} · everyone gets the same puzzle.", unlimitedInfo: "Unlimited practice · {date} · play fresh sets as often as you like.",
      progress: "Groups solved {n} / 4", revealed: "Revealed", resultSub: "Groups {solved}/4 · {m} mistakes · {date} · {mode}", newBest: "New best",
      practiceNote: "Unlimited practice runs are not registered on the record board.", startDaily: "Start Today's Daily", startUnlimited: "Start Unlimited", groupWord: "Group" },
    ja: { kicker: "WORD GROUPS · NO.44", bestLabel: "最高記録", bestNone: "まだなし", bestLine: "最高記録・ミス{n}回", mistakesShort: "ミス{n}回",
      dailyHint: "日付シード・みんな同じ問題", unlimitedHint: "ランダムセット・無制限練習", modeSwitch: "モード選択に戻る",
      dailyInfo: "今日のデイリー · {date} · みんな同じ問題です。", unlimitedInfo: "無制限練習 · {date} · 何度でも新しい問題で練習できます。",
      progress: "整理したグループ {n} / 4", revealed: "答えを公開", resultSub: "グループ {solved}/4 · ミス{m}回 · {date} · {mode}", newBest: "新記録",
      practiceNote: "無制限練習の記録は記録ボードに登録されません。", startDaily: "今日のデイリーを始める", startUnlimited: "無制限練習を始める", groupWord: "グループ" },
    zh: { kicker: "WORD GROUPS · NO.44", bestLabel: "最佳纪录", bestNone: "暂无", bestLine: "最佳 · 失误 {n} 次", mistakesShort: "失误 {n} 次",
      dailyHint: "按日期 · 所有人同一题", unlimitedHint: "随机套组 · 无限练习", modeSwitch: "返回模式选择",
      dailyInfo: "今日挑战 · {date} · 所有人题目相同。", unlimitedInfo: "无限练习 · {date} · 可反复练习新题目。",
      progress: "已整理组 {n} / 4", revealed: "公布答案", resultSub: "组 {solved}/4 · 失误 {m} 次 · {date} · {mode}", newBest: "新纪录",
      practiceNote: "无限练习的记录不会登记到记录榜。", startDaily: "开始今日挑战", startUnlimited: "开始无限练习", groupWord: "组" },
    es: { kicker: "WORD GROUPS · NO.44", bestLabel: "Mejor", bestNone: "Aún no", bestLine: "Mejor · {n} errores", mistakesShort: "{n} errores",
      dailyHint: "Semilla por fecha · mismo puzle para todos", unlimitedHint: "Sets aleatorios · práctica sin límite", modeSwitch: "Volver a modos",
      dailyInfo: "Reto diario · {date} · todos reciben el mismo puzle.", unlimitedInfo: "Práctica ilimitada · {date} · juega series nuevas cuantas veces quieras.",
      progress: "Grupos resueltos {n} / 4", revealed: "Revelada", resultSub: "Grupos {solved}/4 · {m} errores · {date} · {mode}", newBest: "Nuevo mejor",
      practiceNote: "Las partidas de práctica ilimitada no se registran en la tabla.", startDaily: "Empezar el reto diario", startUnlimited: "Empezar práctica ilimitada", groupWord: "Grupo" },
    fr: { kicker: "WORD GROUPS · NO.44", bestLabel: "Record", bestNone: "Aucun", bestLine: "Record · {n} erreurs", mistakesShort: "{n} erreurs",
      dailyHint: "Seed par date · même grille pour tous", unlimitedHint: "Séries aléatoires · entraînement illimité", modeSwitch: "Retour aux modes",
      dailyInfo: "Défi du jour · {date} · tout le monde a la même grille.", unlimitedInfo: "Entraînement illimité · {date} · rejouez autant de séries que vous voulez.",
      progress: "Groupes résolus {n} / 4", revealed: "Révélée", resultSub: "Groupes {solved}/4 · {m} erreurs · {date} · {mode}", newBest: "Nouveau record",
      practiceNote: "Les parties en entraînement illimité ne sont pas inscrites au tableau.", startDaily: "Commencer le défi du jour", startUnlimited: "Commencer l'entraînement illimité", groupWord: "Groupe" }
  }[L] || {};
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

  /* ---------- date & rng ---------- */
  function seoulDateStr(d) {
    d = d || new Date();
    try {
      var parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(d);
      var y = "", m = "", dd = "";
      for (var i = 0; i < parts.length; i++) { if (parts[i].type === "year") y = parts[i].value; if (parts[i].type === "month") m = parts[i].value; if (parts[i].type === "day") dd = parts[i].value; }
      if (y && m && dd) return y + "-" + m + "-" + dd;
    } catch (e) {}
    var t = new Date(d.getTime() + 9 * 3600 * 1000);
    return t.getUTCFullYear() + "-" + String(t.getUTCMonth() + 1).padStart(2, "0") + "-" + String(t.getUTCDate()).padStart(2, "0");
  }
  function dateToDayNum(s) { var p = s.split("-"); return Math.floor(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000); }
  function addDays(s, n) { var p = s.split("-"); var t = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n)); return t.getUTCFullYear() + "-" + String(t.getUTCMonth() + 1).padStart(2, "0") + "-" + String(t.getUTCDate()).padStart(2, "0"); }
  function hashStr(s) { var h = 2166136261 >>> 0; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function seededShuffle(arr, rnd) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var tmp = a[i]; a[i] = a[j]; a[j] = tmp; } return a; }

  /* ---------- store (localStorage) ---------- */
  var STORE_KEY = D.localStorageKey || "pg43_word_groups_v1";
  function defaultStore() { return { v: 1, mode: "daily", streak: { cur: 0, best: 0, last: "" }, daily: { date: "", done: false, result: null, solved: 0, mistakes: 0 }, best: { mistakes: null, date: "" }, stats: { played: 0, won: 0 }, history: [] }; }
  var memStore = null;
  function loadStore() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) { var o = JSON.parse(raw); if (o && o.v === 1) { var d = defaultStore(); return Object.assign(d, o, { streak: Object.assign(d.streak, o.streak || {}), daily: Object.assign(d.daily, o.daily || {}), best: Object.assign(d.best, o.best || {}), stats: Object.assign(d.stats, o.stats || {}) }); } }
    } catch (e) {}
    return memStore ? JSON.parse(JSON.stringify(memStore)) : defaultStore();
  }
  function saveStore(st) { memStore = JSON.parse(JSON.stringify(st)); try { localStorage.setItem(STORE_KEY, JSON.stringify(st)); } catch (e) {} }
  var store = loadStore();

  var COLOR_EMOJI = { yellow: "🟨", green: "🟩", blue: "🟦", purple: "🟪" };
  var MODE_LABEL = D.modeLabels || { daily: "Today's Daily", unlimited: "Unlimited" };
  var state = null;
  var phase = "intro";

  function dailySetIndex(dateStr) { return ((dateToDayNum(dateStr) % BANK.sets.length) + BANK.sets.length) % BANK.sets.length; }
  function bestText() { return (store.best.mistakes === null) ? X.bestNone : tpl(X.bestLine, { n: store.best.mistakes }); }
  function statsHTML() {
    return '<div class="wg-stats">' +
      '<div><b>' + store.streak.cur + '</b><span>' + esc(UI.statStreak) + '</span></div>' +
      '<div><b>' + esc(store.best.mistakes === null ? "–" : tpl(X.mistakesShort, { n: store.best.mistakes })) + '</b><span>' + esc(UI.statBest) + '</span></div>' +
      '<div><b>' + (store.stats.played || 0) + '</b><span>' + esc(UI.statPlayed) + '</span></div>' +
      '</div>';
  }

  /* ---------- intro ---------- */
  function renderIntro() {
    phase = "intro";
    var steps = [UI.howto1, UI.howto2, UI.howto3].map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
    root.innerHTML = '<div class="q-stage cg-intro wg-intro">' +
      '<div class="result-kicker">' + esc(X.kicker) + '</div>' +
      '<h2 class="cg-title">' + esc(UI.title) + '</h2>' +
      '<p class="lead cg-lead">' + esc(UI.subtitle) + '</p>' +
      '<div class="quiz-badges cg-center"><span class="badge">' + esc(UI.category) + '</span>' +
      '<span class="badge gold">' + esc(X.bestLabel) + ' ' + esc(bestText()) + '</span></div>' +
      '<div class="cg-modes">' +
      '<button type="button" class="cg-mode" id="wgDaily"><b>' + esc(MODE_LABEL.daily) + '</b><span>' + esc(UI.modeDailySub) + ' · ' + esc(X.dailyHint) + '</span></button>' +
      '<button type="button" class="cg-mode" id="wgUnlimited"><b>' + esc(MODE_LABEL.unlimited) + '</b><span>' + esc(UI.modeUnlimitedSub) + ' · ' + esc(X.unlimitedHint) + '</span></button>' +
      '</div>' +
      '<div class="seq-howto"><b class="sch-howto-t">' + esc(UI.howtoTitle) + '</b><ul>' + steps + '</ul></div>' +
      statsHTML() +
      '<p class="cg-note">' + esc(UI.disclaimer) + '</p>' +
      '</div>';
    document.getElementById("wgDaily").addEventListener("click", function () { setMode("daily"); });
    document.getElementById("wgUnlimited").addEventListener("click", function () { setMode("unlimited"); });
  }

  /* ---------- round ---------- */
  function startRound(mode, setIdx) {
    phase = "play";
    var isDaily = mode === "daily";
    var dateStr = seoulDateStr();
    var set = BANK.sets[setIdx];
    var cards = [];
    for (var gi = 0; gi < set.groups.length; gi++) {
      for (var wi = 0; wi < set.groups[gi].words.length; wi++) cards.push({ word: set.groups[gi].words[wi], gi: gi });
    }
    var seed = isDaily ? hashStr(dateStr + "|no43|" + setIdx) : hashStr("u|" + Date.now() + "|" + Math.random());
    state = {
      mode: mode, isDaily: isDaily, setIdx: setIdx, date: dateStr, groups: set.groups,
      order: seededShuffle(cards, mulberry32(seed)),
      selected: [], solved: [], mistakes: 0, attempts: {}, log: [], over: false, won: false
    };
    renderPlay();
    renderBands();
    renderGrid();
    setFeedback("", "neutral");
    renderDailyInfo();
    updateStatus();
  }

  function renderPlay() {
    root.innerHTML = '<div class="q-stage wg-stage">' +
      '<div class="cg-hud"><span class="ct-pill" id="wgModePill"></span><span class="ct-pill" id="wgProgPill"></span>' +
      '<button type="button" class="btn btn-ghost btn-sm" id="wgBack">' + esc(X.modeSwitch) + '</button></div>' +
      '<p class="wg-dailyinfo" id="wgDailyInfo"></p>' +
      '<div class="wg-board">' +
      '<div class="wg-status"><span id="wgLivesText"></span><span id="wgProgressText"></span></div>' +
      '<div class="wg-bands" id="wgBands"></div>' +
      '<div class="wg-grid" id="wgGrid" role="group" aria-label="' + esc(UI.title) + '"></div>' +
      '<div class="wg-feedback" id="wgFb" role="status" aria-live="polite"></div>' +
      '<div class="wg-actions">' +
      '<button type="button" class="btn btn-ghost btn-sm" id="wgShuffle">' + esc(UI.btnShuffle) + '</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" id="wgClear">' + esc(UI.btnClear) + '</button>' +
      '<button type="button" class="btn btn-primary btn-sm" id="wgSubmit">' + esc(UI.btnSubmit) + '</button>' +
      '</div>' +
      '</div>' +
      '<p class="wg-hint">' + esc(UI.selectHint) + '</p>' +
      '</div>';
    document.getElementById("wgBack").addEventListener("click", renderIntro);
    document.getElementById("wgGrid").addEventListener("click", function (ev) {
      var t = ev.target.closest ? ev.target.closest(".wg-card") : null;
      if (t && t.getAttribute("data-word")) onCardClick(t.getAttribute("data-word"));
    });
    document.getElementById("wgShuffle").addEventListener("click", doShuffle);
    document.getElementById("wgClear").addEventListener("click", doClear);
    document.getElementById("wgSubmit").addEventListener("click", doSubmit);
  }

  function renderDailyInfo() {
    var el = document.getElementById("wgDailyInfo");
    if (!el || !state) return;
    if (state.isDaily) {
      var doneNote = (store.daily.date === state.date && store.daily.done) ? " " + UI.dailyDoneNote : "";
      el.textContent = tpl(X.dailyInfo, { date: state.date }) + doneNote;
    } else {
      el.textContent = tpl(X.unlimitedInfo, { date: state.date });
    }
    var mp = document.getElementById("wgModePill");
    if (mp) mp.textContent = MODE_LABEL[state.mode] + " · " + state.date;
  }

  function updateStatus() {
    var left = BANK.maxMistakes - state.mistakes;
    var dots = "";
    for (var i = 0; i < BANK.maxMistakes; i++) dots += '<span class="dot' + (i < left ? "" : " off") + '"></span>';
    var lives = document.getElementById("wgLivesText");
    if (lives) lives.innerHTML = esc(UI.livesLabel) + ' <span class="wg-lives" aria-hidden="true">' + dots + '</span>';
    var prog = document.getElementById("wgProgressText");
    if (prog) prog.textContent = tpl(X.progress, { n: state.solved.length });
    var pp = document.getElementById("wgProgPill");
    if (pp) pp.textContent = tpl(X.progress, { n: state.solved.length });
  }

  function renderBands() {
    var host = document.getElementById("wgBands");
    if (!host) return;
    var html = "";
    var order = state.solved.slice();
    if (state.over && !state.won) {
      for (var i = 0; i < state.groups.length; i++) { if (order.indexOf(i) < 0) order.push(i); }
    }
    for (var k = 0; k < order.length; k++) {
      var gi = order[k]; var g = state.groups[gi];
      var isRevealed = state.over && !state.won && order.indexOf(gi) >= state.solved.length;
      html += '<div class="wg-band ' + g.color + (isRevealed ? " revealed" : "") + '"><b>' + COLOR_EMOJI[g.color] + " " + esc(g.theme) + (isRevealed ? " · " + esc(X.revealed) : "") + '</b><span>' + esc(g.words.join(" · ")) + '</span></div>';
    }
    host.innerHTML = html;
  }

  function renderGrid() {
    var host = document.getElementById("wgGrid");
    if (!host) return;
    var html = "";
    for (var i = 0; i < state.order.length; i++) {
      var c = state.order[i];
      if (state.solved.indexOf(c.gi) >= 0) continue;
      var pressed = state.selected.indexOf(c.word) >= 0;
      html += '<button class="wg-card" type="button" data-word="' + esc(c.word) + '" aria-pressed="' + pressed + '">' + esc(c.word) + '</button>';
    }
    host.innerHTML = html;
  }

  function setFeedback(msg, tone) {
    var el = document.getElementById("wgFb");
    if (!el) return;
    el.textContent = msg || "";
    el.className = "wg-feedback " + (tone || "neutral");
  }

  function onCardClick(word) {
    if (!state || state.over) return;
    var idx = state.selected.indexOf(word);
    if (idx >= 0) { state.selected.splice(idx, 1); renderGrid(); return; }
    if (state.selected.length >= 4) { setFeedback(UI.feedbackMaxFour, "warn"); return; }
    state.selected.push(word);
    renderGrid();
  }

  function doShuffle() {
    if (!state || state.over) return;
    var rnd = mulberry32(hashStr("shuffle|" + Date.now() + "|" + Math.random()));
    state.order = seededShuffle(state.order, rnd);
    renderGrid();
  }
  function doClear() {
    if (!state || state.over) return;
    state.selected = [];
    renderGrid();
  }

  function doSubmit() {
    if (!state || state.over) return;
    if (state.selected.length !== 4) { setFeedback(UI.feedbackTooFew, "warn"); return; }
    var sel = state.selected.slice();
    var key = sel.slice().sort().join("|");
    if (state.attempts[key]) { setFeedback(UI.feedbackDuplicate, "warn"); return; }
    state.attempts[key] = true;
    var exact = -1;
    for (var gi = 0; gi < state.groups.length; gi++) {
      if (state.solved.indexOf(gi) >= 0) continue;
      var ws = state.groups[gi].words; var all = true;
      for (var w = 0; w < ws.length; w++) { if (sel.indexOf(ws[w]) < 0) { all = false; break; } }
      if (all) { exact = gi; break; }
    }
    if (exact >= 0) {
      state.solved.push(exact);
      state.log.push("correct");
      state.selected = [];
      setFeedback(UI.feedbackCorrect, "good");
      renderBands(); renderGrid(); updateStatus();
      if (state.solved.length === state.groups.length) finish(true);
      return;
    }
    var best = 0;
    for (var g2 = 0; g2 < state.groups.length; g2++) {
      if (state.solved.indexOf(g2) >= 0) continue;
      var n = 0; var words = state.groups[g2].words;
      for (var j = 0; j < words.length; j++) { if (sel.indexOf(words[j]) >= 0) n++; }
      if (n > best) best = n;
    }
    state.mistakes++;
    var kind = best >= 3 ? "oneAway" : (best === 2 ? "twoAway" : "far");
    state.log.push(kind);
    if (best >= 3) setFeedback(UI.feedbackOneAway, "warn");
    else if (best === 2) setFeedback(UI.feedbackTwoAway, "warn");
    else setFeedback(UI.feedbackWrong, "bad");
    state.selected = [];
    if (state.mistakes >= BANK.maxMistakes) { renderBands(); renderGrid(); updateStatus(); finish(false); return; }
    renderBands(); renderGrid(); updateStatus();
  }

  /* ---------- result ---------- */
  function recordResult(won) {
    store.stats.played = (store.stats.played || 0) + 1;
    if (won) store.stats.won = (store.stats.won || 0) + 1;
    if (won && (store.best.mistakes === null || state.mistakes < store.best.mistakes)) store.best = { mistakes: state.mistakes, date: state.date };
    if (state.isDaily) {
      var firstToday = !(store.daily.date === state.date && store.daily.done);
      if (firstToday) {
        store.daily = { date: state.date, done: true, result: won ? "win" : "lose", solved: state.solved.length, mistakes: state.mistakes };
        var prev = store.streak.last;
        if (prev === addDays(state.date, -1)) store.streak.cur = (store.streak.cur || 0) + 1; else store.streak.cur = 1;
        store.streak.last = state.date;
        if (store.streak.cur > (store.streak.best || 0)) store.streak.best = store.streak.cur;
      }
    }
    store.history = store.history || [];
    store.history.unshift({ date: state.date, mode: state.mode, result: won ? "win" : "lose", solved: state.solved.length, mistakes: state.mistakes });
    store.history = store.history.slice(0, 30);
    saveStore(store);
  }

  function finish(won) {
    phase = "result";
    state.over = true; state.won = won;
    var prevBest = store.best.mistakes;
    var grid = "";
    for (var i = 0; i < state.log.length; i++) {
      var k = state.log[i];
      var e = k === "correct" ? "🟩" : (k === "oneAway" ? "🟨" : (k === "twoAway" ? "🟦" : "⬛"));
      grid += (i ? "\n" : "") + e + e + e + e;
    }
    var solvedCount = state.solved.length;
    var text = tpl(UI.shareTemplate, { date: state.date, mode: MODE_LABEL[state.mode], solved: String(solvedCount), mistakes: String(state.mistakes), grid: grid });
    var firstToday = state.isDaily && !(store.daily.date === state.date && store.daily.done);
    recordResult(won);
    var isNewBest = won && (prevBest === null || state.mistakes < prevBest);

    root.innerHTML = '<div class="q-stage result-card wg-result">' +
      '<div class="result-kicker">' + esc(X.kicker) + '</div>' +
      '<h2 class="result-type"><span>' + esc(won ? UI.feedbackWin : UI.feedbackLose) + '</span></h2>' +
      '<p class="result-tagline">' + esc(tpl(X.resultSub, { solved: solvedCount, m: state.mistakes, date: state.date, mode: MODE_LABEL[state.mode] })) + (isNewBest ? " · " + esc(X.newBest) : "") + '</p>' +
      '<pre class="wg-resgrid" aria-label="emoji result">' + esc(grid) + '</pre>' +
      '<label class="wg-sr" for="wgShareBox">share</label>' +
      '<textarea class="wg-sharebox" id="wgShareBox" readonly rows="4">' + esc(text) + '</textarea>' +
      '<div class="result-actions">' +
      '<button type="button" class="btn btn-primary btn-sm" id="wgCopy">' + esc(UI.shareBtn) + '</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" id="wgAgain">' + esc(UI.againBtn) + '</button>' +
      (state.mode === "unlimited" ? '<button type="button" class="btn btn-ghost btn-sm" id="wgNext">' + esc(UI.nextBtn) + '</button>' : '') +
      '</div>' +
      statsHTML() +
      (state.isDaily ? '' : '<p class="cg-note wg-practicenote">' + esc(X.practiceNote) + '</p>') +
      '<p class="cg-note">' + esc(UI.disclaimer) + '</p>' +
      '</div>';

    document.getElementById("wgCopy").addEventListener("click", function () { if (window.QACopy) window.QACopy(text, UI.copied); });
    document.getElementById("wgAgain").addEventListener("click", function () { setMode(state.mode); });
    var nb = document.getElementById("wgNext");
    if (nb) nb.addEventListener("click", function () {
      var idx = Math.floor(Math.random() * BANK.sets.length);
      if (BANK.sets.length > 1 && state && idx === state.setIdx) idx = (idx + 1) % BANK.sets.length;
      startRound("unlimited", idx);
    });
    if (firstToday && window.PGLeaderboard) {
      window.PGLeaderboard.attach(root, D.testId, solvedCount, "실수 " + state.mistakes);
    }
    try { root.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (e) {}
  }

  function setMode(mode) {
    store.mode = mode; saveStore(store);
    if (mode === "daily") {
      startRound("daily", dailySetIndex(seoulDateStr()));
    } else {
      var last = state ? state.setIdx : -1;
      var idx = Math.floor(Math.random() * BANK.sets.length);
      if (BANK.sets.length > 1 && idx === last) idx = (idx + 1) % BANK.sets.length;
      startRound("unlimited", idx);
    }
  }

  renderIntro();
})();
