/* 팔레트 : PLAYGROUND — NO.46 역사 연표 정렬 (Timeline Sort) engine (window.PG_TIMELINE_SORT)
 * 한국사·세계사 사건 6개를 오래된 순(위→아래)으로 정렬 · ↑/↓ 이동 + 카드 두 장 탭 교환
 * 정답 확인 → 사건별 연도·해설 공개 · 제자리 정답(0~6)·최장 순서(LIS)·인접 순서(0~5) 채점
 * 데일리(KST 날짜 시드 6개) + 무제한 연습(전체·한국사·세계사) · 데일리 완주 시 TOP 10(timeline_sort) 등록
 * 전역 오염 방지: 모든 상태는 이 IIFE 안에만 둔다. */
(function () {
  "use strict";
  var root = document.getElementById("tlApp");
  if (!root) return;
  var D = window.PG_TIMELINE_SORT;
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
    ko: { kicker: "TIMELINE SORT · NO.46", bestLabel: "최고 기록", bestNone: "아직 없음", bestLine: "최고 기록 · 제자리 {n}/6", bestShort: "제자리 {n}/6",
      dailyHint: "한국사·세계사 혼합 6문제", unlimitedHint: "테마별 무작위 6문제", modeSwitch: "모드 선택으로 돌아가기",
      dailyInfo: "오늘의 데일리 · {date} · 데일리는 한국사·세계사가 섞인 6문제예요.", unlimitedInfo: "무제한 연습 · 테마: {theme} · 새 문제를 몇 번이고 만들 수 있어요.",
      sortHint: "오래된 순 · 위 → 아래", progressWait: "6개 사건 · 탭 교환 가능", progressDone: "확인 완료",
      markExact: "🟩 제자리", markMisplaced: "🟨 다른 자리", moveUp: "{t} 위로 옮기기", moveDown: "{t} 아래로 옮기기", yearTheme: "{y}년 · {theme}",
      resultOther: "정답을 확인했어요", fbGood: "거의 다 맞혔어요. 카드마다 연도와 해설을 확인해 보세요.", fbWarn: "연도와 해설을 확인하고 다시 도전해 보세요.",
      resultSub: "제자리 정답 {exact}/6 · 최장 순서 {lis}/6 · 인접 순서 {adj}/5 · {mode}", newBest: "새 최고 기록",
      practiceNote: "무제한 연습 기록은 기록 보드에 등록되지 않아요." },
    en: { kicker: "TIMELINE SORT · NO.46", bestLabel: "Best", bestNone: "None yet", bestLine: "Best · {n}/6 in place", bestShort: "{n}/6",
      dailyHint: "Mixed Korean & world history, 6 events", unlimitedHint: "Random 6 by theme", modeSwitch: "Back to modes",
      dailyInfo: "Today's Daily · {date} · a mixed set of 6 Korean and world history events.", unlimitedInfo: "Unlimited practice · theme: {theme} · make fresh sets as often as you like.",
      sortHint: "Oldest first · top → bottom", progressWait: "6 events · tap two cards to swap", progressDone: "Checked",
      markExact: "🟩 In place", markMisplaced: "🟨 Wrong spot", moveUp: "Move {t} up", moveDown: "Move {t} down", yearTheme: "{y} · {theme}",
      resultOther: "Answers revealed", fbGood: "So close. Check each card's year and note.", fbWarn: "Check the years and notes, then try again.",
      resultSub: "In place {exact}/6 · Longest run {lis}/6 · Adjacent pairs {adj}/5 · {mode}", newBest: "New best",
      practiceNote: "Unlimited practice runs are not registered on the record board." },
    ja: { kicker: "TIMELINE SORT · NO.46", bestLabel: "最高記録", bestNone: "まだなし", bestLine: "最高記録・正位置 {n}/6", bestShort: "正位置 {n}/6",
      dailyHint: "韓国史・世界史ミックス6問", unlimitedHint: "テーマ別ランダム6問", modeSwitch: "モード選択に戻る",
      dailyInfo: "今日のデイリー · {date} · 韓国史と世界史が混ざった6問です。", unlimitedInfo: "無制限練習 · テーマ: {theme} · 何度でも新しい問題を作れます。",
      sortHint: "古い順 · 上 → 下", progressWait: "6つの出来事・タップで入れ替え可", progressDone: "確認完了",
      markExact: "🟩 正位置", markMisplaced: "🟨 別の位置", moveUp: "{t} を上へ", moveDown: "{t} を下へ", yearTheme: "{y}年 · {theme}",
      resultOther: "答えを確認しました", fbGood: "ほぼ合っています。カードごとの年と解説を見てみましょう。", fbWarn: "年と解説を確認して、もう一度挑戦してみましょう。",
      resultSub: "正位置 {exact}/6 · 最長順序 {lis}/6 · 隣接順序 {adj}/5 · {mode}", newBest: "新記録",
      practiceNote: "無制限練習の記録は記録ボードに登録されません。" },
    zh: { kicker: "TIMELINE SORT · NO.46", bestLabel: "最佳纪录", bestNone: "暂无", bestLine: "最佳 · 原位 {n}/6", bestShort: "原位 {n}/6",
      dailyHint: "韩国史·世界史混合 6 题", unlimitedHint: "按主题随机 6 题", modeSwitch: "返回模式选择",
      dailyInfo: "今日挑战 · {date} · 韩国史与世界史混合的 6 道题。", unlimitedInfo: "无限练习 · 主题：{theme} · 可反复生成新题目。",
      sortHint: "从早到晚 · 上 → 下", progressWait: "6 个事件 · 可点两张交换", progressDone: "已检查",
      markExact: "🟩 原位", markMisplaced: "🟨 位置不对", moveUp: "把 {t} 上移", moveDown: "把 {t} 下移", yearTheme: "{y} 年 · {theme}",
      resultOther: "已公布答案", fbGood: "很接近了。看看每张卡片的年份和说明吧。", fbWarn: "看看年份和说明，再挑战一次吧。",
      resultSub: "原位 {exact}/6 · 最长顺序 {lis}/6 · 相邻顺序 {adj}/5 · {mode}", newBest: "新纪录",
      practiceNote: "无限练习的记录不会登记到记录榜。" },
    es: { kicker: "TIMELINE SORT · NO.46", bestLabel: "Mejor", bestNone: "Aún no", bestLine: "Mejor · {n}/6 en su sitio", bestShort: "{n}/6",
      dailyHint: "6 eventos mezclados: Corea y mundo", unlimitedHint: "6 al azar por tema", modeSwitch: "Volver a modos",
      dailyInfo: "Reto diario · {date} · seis eventos de historia de Corea y del mundo.", unlimitedInfo: "Práctica ilimitada · tema: {theme} · crea series nuevas cuando quieras.",
      sortHint: "Del más antiguo al más reciente · arriba → abajo", progressWait: "6 eventos · toca dos tarjetas para cambiar", progressDone: "Comprobado",
      markExact: "🟩 En su sitio", markMisplaced: "🟨 Otro sitio", moveUp: "Subir {t}", moveDown: "Bajar {t}", yearTheme: "{y} · {theme}",
      resultOther: "Respuestas reveladas", fbGood: "Casi. Revisa el año y la nota de cada tarjeta.", fbWarn: "Revisa los años y las notas y vuelve a intentarlo.",
      resultSub: "En su sitio {exact}/6 · Racha más larga {lis}/6 · Pares adjuntos {adj}/5 · {mode}", newBest: "Nuevo mejor",
      practiceNote: "Las partidas de práctica ilimitada no se registran en la tabla." },
    fr: { kicker: "TIMELINE SORT · NO.46", bestLabel: "Record", bestNone: "Aucun", bestLine: "Record · {n}/6 en place", bestShort: "{n}/6",
      dailyHint: "6 événements : Corée et monde", unlimitedHint: "6 au hasard par thème", modeSwitch: "Retour aux modes",
      dailyInfo: "Défi du jour · {date} · six événements mêlant histoire de Corée et du monde.", unlimitedInfo: "Entraînement illimité · thème : {theme} · créez de nouvelles séries quand vous voulez.",
      sortHint: "Du plus ancien au plus récent · haut → bas", progressWait: "6 événements · touchez deux cartes pour échanger", progressDone: "Vérifié",
      markExact: "🟩 Bien placé", markMisplaced: "🟨 Mauvaise place", moveUp: "Monter {t}", moveDown: "Descendre {t}", yearTheme: "{y} · {theme}",
      resultOther: "Réponses révélées", fbGood: "Presque. Regardez l'année et la note de chaque carte.", fbWarn: "Vérifiez les années et les notes, puis réessayez.",
      resultSub: "En place {exact}/6 · Plus longue suite {lis}/6 · Paires adjacentes {adj}/5 · {mode}", newBest: "Nouveau record",
      practiceNote: "Les parties en entraînement illimité ne sont pas inscrites au tableau." }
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

  var PICK = BANK.pickCount || 6;
  var MODE_LABEL = D.modeLabels || { daily: "Today's Daily", unlimited: "Unlimited" };
  var THEME_LABEL = { all: UI.themeAll, kr: UI.themeKorean, world: UI.themeWorld };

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
  function addDays(s, n) { var p = s.split("-"); var t = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n)); return t.getUTCFullYear() + "-" + String(t.getUTCMonth() + 1).padStart(2, "0") + "-" + String(t.getUTCDate()).padStart(2, "0"); }
  function hashStr(s) { var h = 2166136261 >>> 0; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function seededShuffle(arr, rnd) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var tmp = a[i]; a[i] = a[j]; a[j] = tmp; } return a; }

  var STORE_KEY = D.localStorageKey || "pg45_timeline_sort_v1";
  function defaultStore() { return { v: 1, mode: "daily", playTheme: "all", streak: { cur: 0, best: 0, last: "" }, daily: { date: "", done: false, exact: 0, lis: 0, adj: 0 }, best: { exact: 0, date: "" }, stats: { played: 0 }, history: [] }; }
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
  var state = null;
  var phase = "intro";
  var introTheme = "all";

  function bestText() { return (store.best.exact > 0) ? tpl(X.bestLine, { n: store.best.exact }) : X.bestNone; }
  function statsHTML() {
    return '<div class="tl-stats">' +
      '<div><b>' + store.streak.cur + '</b><span>' + esc(UI.statStreak) + '</span></div>' +
      '<div><b>' + esc(store.best.exact > 0 ? tpl(X.bestShort, { n: store.best.exact }) : "–") + '</b><span>' + esc(UI.statBest) + '</span></div>' +
      '<div><b>' + (store.stats.played || 0) + '</b><span>' + esc(UI.statPlayed) + '</span></div>' +
      '</div>';
  }

  function poolFor(theme) {
    if (theme === "kr") return BANK.events.filter(function (e) { return e.theme === "kr"; });
    if (theme === "world") return BANK.events.filter(function (e) { return e.theme === "world"; });
    return BANK.events.slice();
  }
  function pickDaily(dateStr) { return seededShuffle(BANK.events, mulberry32(hashStr(dateStr + "|no45"))).slice(0, PICK); }
  function pickPractice(theme) {
    var pool = poolFor(theme);
    var prevIds = state ? state.order.map(function (e) { return e.id; }).sort().join(",") : "";
    for (var attempt = 0; attempt < 8; attempt++) {
      var rnd = mulberry32(hashStr("u|" + theme + "|" + Date.now() + "|" + Math.random() + "|" + attempt));
      var pick = seededShuffle(pool, rnd).slice(0, PICK);
      var ids = pick.map(function (e) { return e.id; }).sort().join(",");
      if (ids !== prevIds) return pick;
    }
    return seededShuffle(pool, mulberry32(hashStr("u|" + Date.now()))).slice(0, PICK);
  }

  /* ---------- intro ---------- */
  function renderIntro() {
    phase = "intro";
    var steps = [UI.howto1, UI.howto2, UI.howto3].map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
    var chips = ["all", "kr", "world"].map(function (th) {
      return '<button type="button" class="tl-chip" data-theme="' + th + '" aria-pressed="' + (introTheme === th ? "true" : "false") + '">' + esc(THEME_LABEL[th]) + '</button>';
    }).join("");
    root.innerHTML = '<div class="q-stage cg-intro tl-intro">' +
      '<div class="result-kicker">' + esc(X.kicker) + '</div>' +
      '<h2 class="cg-title">' + esc(UI.title) + '</h2>' +
      '<p class="lead cg-lead">' + esc(UI.subtitle) + '</p>' +
      '<div class="quiz-badges cg-center"><span class="badge">' + esc(UI.category) + '</span>' +
      '<span class="badge gold">' + esc(X.bestLabel) + ' ' + esc(bestText()) + '</span></div>' +
      '<div class="cg-modes">' +
      '<button type="button" class="cg-mode" id="tlDaily"><b>' + esc(MODE_LABEL.daily) + '</b><span>' + esc(UI.modeDailySub) + ' · ' + esc(X.dailyHint) + '</span></button>' +
      '<button type="button" class="cg-mode" id="tlUnlimited"><b>' + esc(MODE_LABEL.unlimited) + '</b><span>' + esc(UI.modeUnlimitedSub) + ' · ' + esc(X.unlimitedHint) + '</span></button>' +
      '</div>' +
      '<div class="tl-themerow"><span class="tl-themelabel">' + esc(UI.themeLabel) + '</span>' + chips + '</div>' +
      '<div class="seq-howto"><b class="sch-howto-t">' + esc(UI.howtoTitle) + '</b><ul>' + steps + '</ul></div>' +
      statsHTML() +
      '<p class="cg-note">' + esc(UI.disclaimer) + '</p>' +
      '</div>';
    document.getElementById("tlDaily").addEventListener("click", startDaily);
    document.getElementById("tlUnlimited").addEventListener("click", function () { startPractice(introTheme); });
    var cs = root.querySelectorAll(".tl-chip");
    for (var i = 0; i < cs.length; i++) {
      cs[i].addEventListener("click", function (ev) {
        introTheme = ev.currentTarget.getAttribute("data-theme");
        var all = root.querySelectorAll(".tl-chip");
        for (var j = 0; j < all.length; j++) all[j].setAttribute("aria-pressed", all[j] === ev.currentTarget ? "true" : "false");
      });
    }
  }

  /* ---------- play ---------- */
  function startDaily() {
    phase = "play";
    var dateStr = seoulDateStr();
    state = { mode: "daily", isDaily: true, date: dateStr, playTheme: "all", order: pickDaily(dateStr), selected: -1, checked: false, score: null };
    renderPlay(); renderDailyInfo(); renderList(); setFeedback("", "neutral");
  }
  function startPractice(theme) {
    phase = "play";
    store.playTheme = theme; saveStore(store);
    var dateStr = seoulDateStr();
    state = { mode: "unlimited", isDaily: false, date: dateStr, playTheme: theme, order: pickPractice(theme), selected: -1, checked: false, score: null };
    renderPlay(); renderDailyInfo(); renderList(); setFeedback("", "neutral");
  }

  function renderPlay() {
    root.innerHTML = '<div class="q-stage tl-stage">' +
      '<div class="cg-hud"><span class="ct-pill" id="tlModePill"></span><span class="ct-pill" id="tlStatusPill"></span>' +
      '<button type="button" class="btn btn-ghost btn-sm" id="tlBack">' + esc(X.modeSwitch) + '</button></div>' +
      '<p class="tl-dailyinfo" id="tlDailyInfo"></p>' +
      '<div class="tl-board">' +
      '<div class="tl-status"><span>' + esc(X.sortHint) + '</span><span id="tlProgressText"></span></div>' +
      '<div class="tl-list" id="tlList" role="group" aria-label="' + esc(UI.title) + '"></div>' +
      '<div class="tl-feedback" id="tlFb" role="status" aria-live="polite"></div>' +
      '<div class="tl-actions">' +
      '<button type="button" class="btn btn-primary tl-check" id="tlCheck">' + esc(UI.btnCheck) + '</button>' +
      '<button type="button" class="btn btn-ghost tl-check" id="tlRetry" hidden>' + esc(UI.btnRetry) + '</button>' +
      '<button type="button" class="btn btn-ghost tl-check" id="tlNext" hidden>' + esc(UI.btnNext) + '</button>' +
      '</div>' +
      '<p class="tl-hint">' + esc(UI.hintSwap) + '</p>' +
      '</div>' +
      '</div>';
    document.getElementById("tlBack").addEventListener("click", renderIntro);
    document.getElementById("tlList").addEventListener("click", function (ev) {
      var t = ev.target.closest ? ev.target.closest("button[data-act]") : null;
      if (!t) return;
      var pos = Number(t.getAttribute("data-pos"));
      var act = t.getAttribute("data-act");
      if (act === "up") movePos(pos, -1);
      else if (act === "down") movePos(pos, 1);
      else tapPos(pos);
    });
    document.getElementById("tlCheck").addEventListener("click", checkAnswer);
    document.getElementById("tlRetry").addEventListener("click", retrySame);
    document.getElementById("tlNext").addEventListener("click", function () {
      if (state.mode === "daily") startPractice(store.playTheme || "all");
      else startPractice(state.playTheme);
    });
  }

  function renderDailyInfo() {
    var el = document.getElementById("tlDailyInfo");
    if (!el || !state) return;
    if (state.isDaily) {
      var doneNote = (store.daily.date === state.date && store.daily.done) ? " " + UI.dailyDoneNote : "";
      el.textContent = tpl(X.dailyInfo, { date: state.date }) + doneNote;
    } else {
      el.textContent = tpl(X.unlimitedInfo, { date: state.date, theme: THEME_LABEL[state.playTheme] || state.playTheme });
    }
    var mp = document.getElementById("tlModePill");
    if (mp) mp.textContent = MODE_LABEL[state.mode] + " · " + state.date;
    var sp = document.getElementById("tlStatusPill");
    if (sp) sp.textContent = state.isDaily ? THEME_LABEL.all : THEME_LABEL[state.playTheme];
  }

  function setFeedback(msg, tone) {
    var el = document.getElementById("tlFb");
    if (!el) return;
    el.textContent = msg || "";
    el.className = "tl-feedback " + (tone || "neutral");
  }

  function renderStatus() {
    var el = document.getElementById("tlProgressText");
    if (el) el.textContent = state.checked ? X.progressDone : X.progressWait;
  }

  function renderList() {
    var host = document.getElementById("tlList");
    if (!host) return;
    var html = "";
    var sorted = state.order.slice().sort(function (a, b) { return a.year - b.year; });
    for (var i = 0; i < state.order.length; i++) {
      var ev = state.order[i];
      var cls = "tl-card";
      if (state.selected === i) cls += " selected";
      var mark = "";
      if (state.checked) {
        var exact = sorted[i].id === ev.id;
        cls += exact ? " exact" : " misplaced";
        mark = exact ? X.markExact : X.markMisplaced;
      }
      var themeKo = ev.theme === "kr" ? UI.themeKorean : UI.themeWorld;
      html += '<div class="' + cls + '" data-pos="' + i + '">';
      html += '<span class="tl-num" aria-hidden="true">' + (i + 1) + '</span>';
      html += '<button class="tl-main" type="button" data-act="tap" data-pos="' + i + '" aria-pressed="' + (state.selected === i ? "true" : "false") + '">' + esc(ev.title) + '</button>';
      html += '<span class="tl-ctrl">';
      html += '<button class="tl-icon" type="button" data-act="up" data-pos="' + i + '" aria-label="' + esc(tpl(X.moveUp, { t: ev.title })) + '"' + (i === 0 || state.checked ? " disabled" : "") + '>↑</button>';
      html += '<button class="tl-icon" type="button" data-act="down" data-pos="' + i + '" aria-label="' + esc(tpl(X.moveDown, { t: ev.title })) + '"' + (i === state.order.length - 1 || state.checked ? " disabled" : "") + '>↓</button>';
      html += '</span>';
      if (state.checked) {
        html += '<div class="tl-meta"><span class="tl-year">' + esc(tpl(X.yearTheme, { y: ev.year, theme: themeKo })) + '<span class="tl-mark">' + esc(mark) + '</span></span><p>' + esc(ev.fact) + '</p></div>';
      }
      html += '</div>';
    }
    host.innerHTML = html;
    renderStatus();
  }

  function movePos(pos, dir) {
    if (!state || state.checked) return;
    var j = pos + dir;
    if (j < 0 || j >= state.order.length) return;
    var tmp = state.order[pos]; state.order[pos] = state.order[j]; state.order[j] = tmp;
    state.selected = -1;
    renderList();
  }
  function tapPos(pos) {
    if (!state || state.checked) return;
    if (state.selected < 0) { state.selected = pos; renderList(); return; }
    if (state.selected === pos) { state.selected = -1; renderList(); return; }
    var a = state.selected, b = pos;
    var tmp = state.order[a]; state.order[a] = state.order[b]; state.order[b] = tmp;
    state.selected = -1;
    renderList();
  }
  function lisLength(seq) {
    var n = seq.length; if (!n) return 0;
    var dp = [], best = 0;
    for (var i = 0; i < n; i++) { dp[i] = 1; for (var j = 0; j < i; j++) { if (seq[j] < seq[i] && dp[j] + 1 > dp[i]) dp[i] = dp[j] + 1; } if (dp[i] > best) best = dp[i]; }
    return best;
  }

  function recordResult() {
    var s = state.score;
    store.stats.played = (store.stats.played || 0) + 1;
    if (s.exact > (store.best.exact || 0)) store.best = { exact: s.exact, date: state.date };
    if (state.isDaily) {
      var firstToday = !(store.daily.date === state.date && store.daily.done);
      if (firstToday) {
        store.daily = { date: state.date, done: true, exact: s.exact, lis: s.lis, adj: s.adj };
        var prev = store.streak.last;
        if (prev === addDays(state.date, -1)) store.streak.cur = (store.streak.cur || 0) + 1; else store.streak.cur = 1;
        store.streak.last = state.date;
        if (store.streak.cur > (store.streak.best || 0)) store.streak.best = store.streak.cur;
      }
    }
    store.history = store.history || [];
    store.history.unshift({ date: state.date, mode: state.mode, theme: state.playTheme, exact: s.exact, lis: s.lis, adj: s.adj });
    store.history = store.history.slice(0, 30);
    saveStore(store);
  }

  function checkAnswer() {
    if (!state || state.checked || phase !== "play") return;
    state.checked = true;
    var prevBest = store.best.exact || 0;
    var sorted = state.order.slice().sort(function (a, b) { return a.year - b.year; });
    var exact = 0, positions = [];
    for (var i = 0; i < state.order.length; i++) { var ok = sorted[i].id === state.order[i].id; if (ok) exact++; positions.push(ok); }
    var seq = state.order.map(function (e) { return e.year; });
    var lis = lisLength(seq);
    var adj = 0;
    for (var k = 0; k < seq.length - 1; k++) { if (seq[k] < seq[k + 1]) adj++; }
    state.score = { exact: exact, lis: lis, adj: adj, positions: positions, sorted: sorted };

    renderList();
    if (exact === 6) setFeedback(UI.perfect, "good");
    else if (exact >= 4) setFeedback(X.fbGood, "good");
    else setFeedback(X.fbWarn, "warn");
    document.getElementById("tlCheck").hidden = true;
    document.getElementById("tlRetry").hidden = false;
    document.getElementById("tlNext").hidden = false;

    var firstToday = state.isDaily && !(store.daily.date === state.date && store.daily.done);
    recordResult();
    var isNewBest = exact > prevBest;
    var grid = "";
    for (var p = 0; p < positions.length; p++) grid += positions[p] ? "🟩" : "🟨";
    var text = tpl(UI.shareTemplate, { date: state.date, mode: MODE_LABEL[state.mode], exact: String(exact), grid: grid });
    var card = document.createElement("div");
    card.className = "q-stage result-card tl-result";
    card.innerHTML = '<div class="result-kicker">' + esc(X.kicker) + '</div>' +
      '<h2 class="result-type"><span>' + esc(exact === 6 ? UI.perfect : X.resultOther) + '</span></h2>' +
      '<p class="result-tagline">' + esc(tpl(X.resultSub, { exact: exact, lis: lis, adj: adj, mode: MODE_LABEL[state.mode] })) + (isNewBest ? " · " + esc(X.newBest) : "") + '</p>' +
      '<div class="tl-scorerow">' +
      '<div><b>' + exact + '/6</b><span>' + esc(UI.scoreExact) + '</span></div>' +
      '<div><b>' + lis + '/6</b><span>' + esc(UI.scoreLis) + '</span></div>' +
      '<div><b>' + adj + '/5</b><span>' + esc(UI.scoreAdj) + '</span></div>' +
      '</div>' +
      '<pre class="tl-resgrid" aria-label="emoji result">' + esc(grid) + '</pre>' +
      '<textarea class="tl-sharebox" id="tlShareBox" readonly rows="4" aria-label="share">' + esc(text) + '</textarea>' +
      '<div class="result-actions">' +
      '<button type="button" class="btn btn-primary btn-sm" id="tlCopy">' + esc(UI.shareBtn) + '</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" id="tlAgain">' + esc(UI.btnRetry) + '</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" id="tlNext2">' + esc(UI.btnNext) + '</button>' +
      '</div>' +
      (state.isDaily ? '' : '<p class="cg-note tl-practicenote">' + esc(X.practiceNote) + '</p>') +
      '<p class="cg-note">' + esc(UI.disclaimer) + '</p>';
    root.appendChild(card);
    card.querySelector("#tlCopy").addEventListener("click", function () { if (window.QACopy) window.QACopy(text, UI.copied); });
    card.querySelector("#tlAgain").addEventListener("click", retrySame);
    card.querySelector("#tlNext2").addEventListener("click", function () {
      if (state.mode === "daily") startPractice(store.playTheme || "all");
      else startPractice(state.playTheme);
    });
    if (firstToday && window.PGLeaderboard) {
      window.PGLeaderboard.attach(root, D.testId, exact, "최장 " + lis + " · 인접 " + adj);
    }
    try { card.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (e) {}
  }

  function retrySame() {
    if (!state) return;
    var seed = hashStr("r|" + Date.now() + "|" + Math.random());
    state.order = seededShuffle(state.order, mulberry32(seed));
    state.selected = -1; state.checked = false; state.score = null;
    phase = "play";
    // 결과 카드가 붙어 있으면 제거하고 같은 판을 다시 그린다.
    var old = root.querySelector(".tl-result");
    if (old) old.parentNode.removeChild(old);
    var lw = root.querySelector(".lb-wrap");
    if (lw) lw.parentNode.removeChild(lw);
    if (!document.getElementById("tlList")) { renderPlay(); }
    renderDailyInfo();
    renderList();
    setFeedback("", "neutral");
    document.getElementById("tlCheck").hidden = false;
    document.getElementById("tlRetry").hidden = true;
    document.getElementById("tlNext").hidden = true;
  }

  renderIntro();
})();
