/* 팔레트 : PLAYGROUND — NO.45 수식 블록 퍼즐 (Equation Guess) engine (window.PG_EQUATION_GUESS)
 * 8칸 등식 · 6회 시도 · 유효성 검사(등호 1개·선행 0 금지·0 나누기 금지·정수 나눗셈·사칙연산 우선순위)
 * 피드백 초록/노랑/회색(중복 문자 정확 처리) · 데일리(KST 날짜 시드, dayNum mod 41) + 무제한 연습
 * 데일리 완주 시 TOP 10(equation_guess) 등록 · 전역 오염 방지: 모든 상태는 이 IIFE 안에만 둔다. */
(function () {
  "use strict";
  var root = document.getElementById("eqApp");
  if (!root) return;
  var D = window.PG_EQUATION_GUESS;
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
    ko: { kicker: "EQUATION GUESS · NO.45", bestLabel: "최고 기록", bestNone: "아직 없음", bestLine: "최고 기록 · {n}회 시도", triesShort: "{n}회",
      dailyHint: "날짜 시드 · 모두 같은 등식", unlimitedHint: "무작위 등식 · 무제한 연습", modeSwitch: "모드 선택으로 돌아가기",
      dailyInfo: "오늘의 데일리 · {date} · 모두에게 같은 등식이에요.", unlimitedInfo: "무제한 연습 · {date} · 몇 번이고 새 등식으로 연습할 수 있어요.",
      progress: "시도 {n} / 6", nearGreen: "거의 다 왔어요! 초록 칸 {n}/8", goodGreen: "좋아요! 초록 칸 {n}/8", validNoGreen: "등식은 성립해요! 이제 칸을 맞춰 보세요.",
      answerLine: "정답: {a}", resultSub: "시도 {n}/6 · {date} · {mode}", newBest: "새 최고 기록",
      practiceNote: "무제한 연습 기록은 기록 보드에 등록되지 않아요.", startDaily: "오늘의 데일리 시작", startUnlimited: "무제한 연습 시작",
      maxFull: "8칸이 모두 찼어요. 지우거나 제출해 주세요.", invalid: "등식이 성립하지 않아요.",
      slotAria: "{i}번째 칸", slotEmpty: "{i}번째 칸 비어 있음", cellAria: "{i}번째 칸 {c}",
      keyPlus: "더하기", keyMinus: "빼기", keyTimes: "곱하기", keyDiv: "나누기", keyEq: "등호" },
    en: { kicker: "EQUATION GUESS · NO.45", bestLabel: "Best", bestNone: "None yet", bestLine: "Best · {n} tries", triesShort: "{n} tries",
      dailyHint: "Date-seeded · same equation for everyone", unlimitedHint: "Random equations · endless practice", modeSwitch: "Back to modes",
      dailyInfo: "Today's Daily · {date} · everyone gets the same equation.", unlimitedInfo: "Unlimited practice · {date} · try fresh equations as often as you like.",
      progress: "Try {n} / 6", nearGreen: "Almost there! {n}/8 green", goodGreen: "Nice! {n}/8 green", validNoGreen: "The equation works! Now line up the slots.",
      answerLine: "Answer: {a}", resultSub: "Tries {n}/6 · {date} · {mode}", newBest: "New best",
      practiceNote: "Unlimited practice runs are not registered on the record board.", startDaily: "Start Today's Daily", startUnlimited: "Start Unlimited",
      maxFull: "All 8 slots are full. Erase or submit.", invalid: "That equation does not work.",
      slotAria: "Slot {i}", slotEmpty: "Slot {i} empty", cellAria: "Slot {i} {c}",
      keyPlus: "Plus", keyMinus: "Minus", keyTimes: "Times", keyDiv: "Divide", keyEq: "Equals" },
    ja: { kicker: "EQUATION GUESS · NO.45", bestLabel: "最高記録", bestNone: "まだなし", bestLine: "最高記録・{n}回目", triesShort: "{n}回",
      dailyHint: "日付シード・みんな同じ式", unlimitedHint: "ランダムな式・無制限練習", modeSwitch: "モード選択に戻る",
      dailyInfo: "今日のデイリー · {date} · みんな同じ式です。", unlimitedInfo: "無制限練習 · {date} · 何度でも新しい式で練習できます。",
      progress: "試行 {n} / 6", nearGreen: "もう少し！緑マス {n}/8", goodGreen: "いい調子！緑マス {n}/8", validNoGreen: "式は成立します！あとはマスを合わせましょう。",
      answerLine: "正解: {a}", resultSub: "試行 {n}/6 · {date} · {mode}", newBest: "新記録",
      practiceNote: "無制限練習の記録は記録ボードに登録されません。", startDaily: "今日のデイリーを始める", startUnlimited: "無制限練習を始める",
      maxFull: "8マスすべて埋まりました。消すか提出してください。", invalid: "式が成立しません。",
      slotAria: "{i}番目のマス", slotEmpty: "{i}番目のマス 空き", cellAria: "{i}番目のマス {c}",
      keyPlus: "たす", keyMinus: "ひく", keyTimes: "かける", keyDiv: "わる", keyEq: "イコール" },
    zh: { kicker: "EQUATION GUESS · NO.45", bestLabel: "最佳纪录", bestNone: "暂无", bestLine: "最佳 · {n} 次尝试", triesShort: "{n} 次",
      dailyHint: "按日期 · 所有人同一等式", unlimitedHint: "随机等式 · 无限练习", modeSwitch: "返回模式选择",
      dailyInfo: "今日挑战 · {date} · 所有人等式相同。", unlimitedInfo: "无限练习 · {date} · 可反复练习新等式。",
      progress: "尝试 {n} / 6", nearGreen: "就差一点！绿色格 {n}/8", goodGreen: "不错！绿色格 {n}/8", validNoGreen: "等式成立！接下来对齐格子吧。",
      answerLine: "答案: {a}", resultSub: "尝试 {n}/6 · {date} · {mode}", newBest: "新纪录",
      practiceNote: "无限练习的记录不会登记到记录榜。", startDaily: "开始今日挑战", startUnlimited: "开始无限练习",
      maxFull: "8 格已满，请擦除或提交。", invalid: "等式不成立。",
      slotAria: "第 {i} 格", slotEmpty: "第 {i} 格 空", cellAria: "第 {i} 格 {c}",
      keyPlus: "加", keyMinus: "减", keyTimes: "乘", keyDiv: "除", keyEq: "等号" },
    es: { kicker: "EQUATION GUESS · NO.45", bestLabel: "Mejor", bestNone: "Aún no", bestLine: "Mejor · {n} intentos", triesShort: "{n} intentos",
      dailyHint: "Semilla por fecha · misma ecuación para todos", unlimitedHint: "Ecuaciones aleatorias · práctica sin límite", modeSwitch: "Volver a modos",
      dailyInfo: "Reto diario · {date} · todos reciben la misma ecuación.", unlimitedInfo: "Práctica ilimitada · {date} · prueba ecuaciones nuevas cuantas veces quieras.",
      progress: "Intento {n} / 6", nearGreen: "¡Casi! {n}/8 en verde", goodGreen: "¡Bien! {n}/8 en verde", validNoGreen: "¡La ecuación funciona! Ahora coloca bien las casillas.",
      answerLine: "Respuesta: {a}", resultSub: "Intentos {n}/6 · {date} · {mode}", newBest: "Nuevo mejor",
      practiceNote: "Las partidas de práctica ilimitada no se registran en la tabla.", startDaily: "Empezar el reto diario", startUnlimited: "Empezar práctica ilimitada",
      maxFull: "Las 8 casillas están llenas. Borra o envía.", invalid: "Esa ecuación no se cumple.",
      slotAria: "Casilla {i}", slotEmpty: "Casilla {i} vacía", cellAria: "Casilla {i} {c}",
      keyPlus: "Más", keyMinus: "Menos", keyTimes: "Por", keyDiv: "Dividir", keyEq: "Igual" },
    fr: { kicker: "EQUATION GUESS · NO.45", bestLabel: "Record", bestNone: "Aucun", bestLine: "Record · {n} essais", triesShort: "{n} essais",
      dailyHint: "Seed par date · même équation pour tous", unlimitedHint: "Équations aléatoires · entraînement illimité", modeSwitch: "Retour aux modes",
      dailyInfo: "Défi du jour · {date} · tout le monde a la même équation.", unlimitedInfo: "Entraînement illimité · {date} · rejouez autant de nouvelles équations que vous voulez.",
      progress: "Essai {n} / 6", nearGreen: "Presque ! {n}/8 en vert", goodGreen: "Bien ! {n}/8 en vert", validNoGreen: "L'équation est juste ! Alignez maintenant les cases.",
      answerLine: "Réponse : {a}", resultSub: "Essais {n}/6 · {date} · {mode}", newBest: "Nouveau record",
      practiceNote: "Les parties en entraînement illimité ne sont pas inscrites au tableau.", startDaily: "Commencer le défi du jour", startUnlimited: "Commencer l'entraînement illimité",
      maxFull: "Les 8 cases sont remplies. Effacez ou validez.", invalid: "Cette équation n'est pas valide.",
      slotAria: "Case {i}", slotEmpty: "Case {i} vide", cellAria: "Case {i} {c}",
      keyPlus: "Plus", keyMinus: "Moins", keyTimes: "Fois", keyDiv: "Diviser", keyEq: "Égal" }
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

  var SLOTS = 8, MAX_TRIES = 6;
  var MODE_LABEL = D.modeLabels || { daily: "Today's Daily", unlimited: "Unlimited" };
  var DISPLAY = { "*": "×", "/": "÷", "-": "−" };
  function disp(ch) { return DISPLAY[ch] || ch; }
  function dispStr(s) { var o = ""; for (var i = 0; i < s.length; i++) o += disp(s.charAt(i)); return o; }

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

  var STORE_KEY = D.localStorageKey || "pg44_equation_guess_v1";
  function defaultStore() { return { v: 1, mode: "daily", streak: { cur: 0, best: 0, last: "" }, daily: { date: "", done: false, result: null, tries: 0 }, best: { tries: null, date: "" }, stats: { played: 0, won: 0 }, history: [] }; }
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

  function eqIndexForDate(dateStr) { return ((dateToDayNum(dateStr) % BANK.count) + BANK.count) % BANK.count; }
  function bestText() { return (store.best.tries === null) ? X.bestNone : tpl(X.bestLine, { n: store.best.tries }); }
  function statsHTML() {
    return '<div class="eq-stats">' +
      '<div><b>' + store.streak.cur + '</b><span>' + esc(UI.statStreak) + '</span></div>' +
      '<div><b>' + esc(store.best.tries === null ? "–" : tpl(X.triesShort, { n: store.best.tries })) + '</b><span>' + esc(UI.statBest) + '</span></div>' +
      '<div><b>' + (store.stats.played || 0) + '</b><span>' + esc(UI.statPlayed) + '</span></div>' +
      '</div>';
  }

  /* ---------- equation validation & feedback ---------- */
  function analyzeEquation(s) {
    if (s.length !== SLOTS) return { ok: false, code: "length" };
    if (!/^[0-9+\-*/=]+$/.test(s)) return { ok: false, code: "chars" };
    var eqCount = (s.match(/=/g) || []).length;
    if (eqCount !== 1) return { ok: false, code: "equals" };
    var parts = s.split("=");
    var Lft = parts[0], R = parts[1];
    if (!Lft || !R) return { ok: false, code: "shape" };
    if (!/^[0-9]+$/.test(R)) return { ok: false, code: "shape" };
    if (R.length > 1 && R.charAt(0) === "0") return { ok: false, code: "leadingZero" };
    var toks = Lft.match(/\d+|[+\-*/]/g);
    if (!toks || toks.join("") !== Lft) return { ok: false, code: "shape" };
    if (toks.length % 2 === 0) return { ok: false, code: "shape" };
    for (var i = 0; i < toks.length; i++) {
      if (i % 2 === 0) {
        if (!/^\d+$/.test(toks[i])) return { ok: false, code: "shape" };
        if (toks[i].length > 1 && toks[i].charAt(0) === "0") return { ok: false, code: "leadingZero" };
      } else {
        if ("+-*/".indexOf(toks[i]) < 0) return { ok: false, code: "shape" };
      }
    }
    if (toks.length === 1) return { ok: false, code: "shape" };
    var nums = [], ops = [];
    for (var j = 0; j < toks.length; j += 2) { nums.push(Number(toks[j])); if (j + 1 < toks.length) ops.push(toks[j + 1]); }
    var vals = [nums[0]], ostack = [];
    for (var k = 0; k < ops.length; k++) {
      var op = ops[k], n = nums[k + 1];
      if (op === "*" || op === "/") {
        var a = vals.pop();
        if (op === "*") { vals.push(a * n); }
        else {
          if (n === 0) return { ok: false, code: "divzero" };
          if (a % n !== 0) return { ok: false, code: "fraction" };
          vals.push(a / n);
        }
      } else { vals.push(n); ostack.push(op); }
    }
    var total = vals[0];
    for (var m = 0; m < ostack.length; m++) { total = (ostack[m] === "+") ? total + vals[m + 1] : total - vals[m + 1]; }
    if (!isFinite(total)) return { ok: false, code: "shape" };
    if (total !== Number(R)) return { ok: false, code: "mismatch" };
    return { ok: true, value: total };
  }
  function scoreGuess(guess, target) {
    var res = [], cnt = {}, i, c;
    for (i = 0; i < SLOTS; i++) res.push("absent");
    for (i = 0; i < SLOTS; i++) { c = target.charAt(i); cnt[c] = (cnt[c] || 0) + 1; }
    for (i = 0; i < SLOTS; i++) { if (guess.charAt(i) === target.charAt(i)) { res[i] = "correct"; cnt[guess.charAt(i)]--; } }
    for (i = 0; i < SLOTS; i++) {
      if (res[i] !== "correct") {
        c = guess.charAt(i);
        if (cnt[c] > 0) { res[i] = "present"; cnt[c]--; }
      }
    }
    return res;
  }

  /* ---------- intro ---------- */
  function renderIntro() {
    phase = "intro";
    var steps = [UI.howto1, UI.howto2, UI.howto3].map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
    root.innerHTML = '<div class="q-stage cg-intro eq-intro">' +
      '<div class="result-kicker">' + esc(X.kicker) + '</div>' +
      '<h2 class="cg-title">' + esc(UI.title) + '</h2>' +
      '<p class="lead cg-lead">' + esc(UI.subtitle) + '</p>' +
      '<div class="quiz-badges cg-center"><span class="badge">' + esc(UI.category) + '</span>' +
      '<span class="badge gold">' + esc(X.bestLabel) + ' ' + esc(bestText()) + '</span></div>' +
      '<div class="cg-modes">' +
      '<button type="button" class="cg-mode" id="eqDaily"><b>' + esc(MODE_LABEL.daily) + '</b><span>' + esc(UI.modeDailySub) + ' · ' + esc(X.dailyHint) + '</span></button>' +
      '<button type="button" class="cg-mode" id="eqUnlimited"><b>' + esc(MODE_LABEL.unlimited) + '</b><span>' + esc(UI.modeUnlimitedSub) + ' · ' + esc(X.unlimitedHint) + '</span></button>' +
      '</div>' +
      '<div class="seq-howto"><b class="sch-howto-t">' + esc(UI.howtoTitle) + '</b><ul>' + steps + '</ul></div>' +
      statsHTML() +
      '<p class="cg-note">' + esc(UI.disclaimer) + '</p>' +
      '</div>';
    document.getElementById("eqDaily").addEventListener("click", function () { setMode("daily"); });
    document.getElementById("eqUnlimited").addEventListener("click", function () { setMode("unlimited"); });
  }

  /* ---------- round ---------- */
  function startRound(mode, idx) {
    phase = "play";
    var dateStr = seoulDateStr();
    state = { mode: mode, isDaily: mode === "daily", date: dateStr, idx: idx, answer: BANK.equations[idx].expr, rows: [], current: "", cursor: 0, keys: {}, over: false, won: false };
    var host = document.getElementById("eqRows");
    if (!host) { renderPlay(); host = document.getElementById("eqRows"); }
    render();
    renderDailyInfo();
  }

  function renderPlay() {
    var keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "+", "-", "*", "/", "="];
    var keyHtml = "";
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i], label = disp(k), aria = "";
      if (k === "+") aria = X.keyPlus; else if (k === "-") aria = X.keyMinus; else if (k === "*") aria = X.keyTimes; else if (k === "/") aria = X.keyDiv; else if (k === "=") aria = X.keyEq;
      keyHtml += '<button class="eq-key' + (k === "+" || k === "-" || k === "*" || k === "/" || k === "=" ? " op" : "") + '" type="button" data-key="' + esc(k) + '"' + (aria ? ' aria-label="' + esc(aria) + '"' : '') + '>' + esc(label) + '</button>';
    }
    keyHtml += '<button class="eq-key del" type="button" data-key="Backspace" aria-label="' + esc(UI.btnBackspace) + '">⌫ ' + esc(UI.btnBackspace) + '</button>';
    root.innerHTML = '<div class="q-stage eq-stage">' +
      '<div class="cg-hud"><span class="ct-pill" id="eqModePill"></span><span class="ct-pill" id="eqProgPill"></span>' +
      '<button type="button" class="btn btn-ghost btn-sm" id="eqBack">' + esc(X.modeSwitch) + '</button></div>' +
      '<p class="eq-dailyinfo" id="eqDailyInfo"></p>' +
      '<div class="eq-board">' +
      '<div class="eq-status"><span id="eqTriesText"></span><span id="eqProgressText"></span></div>' +
      '<div class="eq-rows" id="eqRows" role="group" aria-label="' + esc(UI.title) + '"></div>' +
      '<div class="eq-feedback" id="eqFb" role="status" aria-live="polite"></div>' +
      '<div class="eq-keypad" id="eqKeypad" role="group" aria-label="' + esc(UI.inputHint) + '">' + keyHtml + '</div>' +
      '<div class="eq-submitrow"><button class="btn btn-primary btn-sm" id="eqSubmit" type="button">' + esc(UI.btnSubmit) + '</button></div>' +
      '<p class="eq-hint">' + esc(UI.precedenceHint) + '</p>' +
      '<p class="eq-hint eq-hint2">' + esc(UI.inputHint) + ' ' + esc(UI.keyHint) + '</p>' +
      '</div>' +
      '</div>';
    document.getElementById("eqBack").addEventListener("click", renderIntro);
    document.getElementById("eqKeypad").addEventListener("click", function (ev) {
      var t = ev.target.closest ? ev.target.closest(".eq-key") : null;
      if (t && t.getAttribute("data-key")) press(t.getAttribute("data-key"));
    });
    document.getElementById("eqRows").addEventListener("click", function (ev) {
      var t = ev.target.closest ? ev.target.closest(".eq-cell[data-slot]") : null;
      if (t) placeCursor(Number(t.getAttribute("data-slot")));
    });
    document.getElementById("eqRows").addEventListener("keydown", function (ev) {
      var t = ev.target.closest ? ev.target.closest(".eq-cell[data-slot]") : null;
      if (t && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); placeCursor(Number(t.getAttribute("data-slot"))); }
    });
    document.getElementById("eqSubmit").addEventListener("click", submitGuess);
  }

  function renderDailyInfo() {
    var el = document.getElementById("eqDailyInfo");
    if (!el || !state) return;
    if (state.isDaily) {
      var doneNote = (store.daily.date === state.date && store.daily.done) ? " " + UI.dailyDoneNote : "";
      el.textContent = tpl(X.dailyInfo, { date: state.date }) + doneNote;
    } else {
      el.textContent = tpl(X.unlimitedInfo, { date: state.date });
    }
    var mp = document.getElementById("eqModePill");
    if (mp) mp.textContent = MODE_LABEL[state.mode] + " · " + state.date;
  }

  function renderStatus() {
    var left = MAX_TRIES - state.rows.length;
    var dots = "";
    for (var i = 0; i < MAX_TRIES; i++) dots += '<span class="dot' + (i < left ? "" : " off") + '"></span>';
    var tt = document.getElementById("eqTriesText");
    if (tt) tt.innerHTML = esc(UI.tryLabel) + ' <span class="eq-lives" aria-hidden="true">' + dots + '</span>';
    var pg = document.getElementById("eqProgressText");
    if (pg) pg.textContent = tpl(X.progress, { n: state.rows.length });
    var pp = document.getElementById("eqProgPill");
    if (pp) pp.textContent = tpl(X.progress, { n: state.rows.length });
  }

  function renderRows() {
    var host = document.getElementById("eqRows");
    if (!host) return;
    var html = "";
    for (var r = 0; r < MAX_TRIES; r++) {
      var row = state.rows[r];
      if (row) {
        html += '<div class="eq-row done" data-row="' + r + '">';
        for (var i = 0; i < SLOTS; i++) {
          var ch = row.chars.charAt(i);
          html += '<div class="eq-cell ' + row.status[i] + '" aria-label="' + esc(tpl(X.cellAria, { i: i + 1, c: disp(ch) })) + '">' + esc(disp(ch)) + '</div>';
        }
        html += '</div>';
      } else if (r === state.rows.length && !state.over) {
        html += '<div class="eq-row current" data-row="' + r + '">';
        for (var j = 0; j < SLOTS; j++) {
          var c = j < state.current.length ? state.current.charAt(j) : "";
          var cls = c ? "filled" : "empty";
          if (j === state.cursor) cls += " cursor";
          var aria = c ? tpl(X.cellAria, { i: j + 1, c: disp(c) }) : tpl(X.slotEmpty, { i: j + 1 });
          html += '<div class="eq-cell ' + cls + '" data-slot="' + j + '" role="button" tabindex="0" aria-label="' + esc(aria) + '">' + esc(c ? disp(c) : "") + '</div>';
        }
        html += '</div>';
      } else {
        html += '<div class="eq-row" data-row="' + r + '">';
        for (var k = 0; k < SLOTS; k++) html += '<div class="eq-cell empty" aria-hidden="true"></div>';
        html += '</div>';
      }
    }
    host.innerHTML = html;
  }

  function renderKeys() {
    var btns = root.querySelectorAll("#eqKeypad .eq-key");
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i]; var k = b.getAttribute("data-key");
      b.classList.remove("correct", "present", "absent");
      if (state.keys[k]) b.classList.add(state.keys[k]);
    }
  }
  function render() { renderStatus(); renderRows(); renderKeys(); }

  function setFeedback(msg, tone) {
    var el = document.getElementById("eqFb");
    if (!el) return;
    el.textContent = msg || "";
    el.className = "eq-feedback " + (tone || "neutral");
  }

  function press(key) {
    if (!state || state.over || phase !== "play") return;
    if (key === "Backspace") {
      if (state.cursor > 0) {
        state.current = state.current.slice(0, state.cursor - 1) + state.current.slice(state.cursor);
        state.cursor--;
      }
      render(); return;
    }
    if (key.length !== 1 || "0123456789+-*/=".indexOf(key) < 0) return;
    if (state.current.length >= SLOTS && state.cursor >= state.current.length) { setFeedback(X.maxFull, "warn"); return; }
    state.current = state.current.slice(0, state.cursor) + key + state.current.slice(state.cursor);
    if (state.current.length > SLOTS) state.current = state.current.slice(0, SLOTS);
    state.cursor = Math.min(state.cursor + 1, SLOTS);
    render();
  }
  function placeCursor(slot) {
    if (!state || state.over) return;
    if (slot <= state.current.length) { state.cursor = slot; render(); }
  }

  function submitGuess() {
    if (!state || state.over || phase !== "play") return;
    var g = state.current;
    if (g.length !== SLOTS) { setFeedback(UI.feedbackTooShort, "warn"); return; }
    var res = analyzeEquation(g);
    if (!res.ok) {
      var msg = ({
        length: UI.feedbackTooShort,
        chars: UI.feedbackChars,
        shape: UI.feedbackChars,
        equals: UI.feedbackEquals,
        leadingZero: UI.feedbackLeadingZero,
        divzero: UI.feedbackDivZero,
        fraction: UI.feedbackFraction,
        mismatch: UI.feedbackMismatch
      })[res.code] || X.invalid;
      setFeedback(msg, "warn");
      return;
    }
    for (var i = 0; i < state.rows.length; i++) { if (state.rows[i].chars === g) { setFeedback(UI.feedbackDuplicate, "warn"); return; } }
    var status = scoreGuess(g, state.answer);
    state.rows.push({ chars: g, status: status });
    var rank = { absent: 1, present: 2, correct: 3 };
    for (var c = 0; c < SLOTS; c++) {
      var ch = g.charAt(c), stt = status[c];
      if (!state.keys[ch] || rank[stt] > rank[state.keys[ch]]) state.keys[ch] = stt;
    }
    state.current = ""; state.cursor = 0;
    if (g === state.answer) { render(); finish(true); return; }
    if (state.rows.length >= MAX_TRIES) { render(); finish(false); return; }
    var greens = status.filter(function (x) { return x === "correct"; }).length;
    if (greens >= 6) setFeedback(tpl(X.nearGreen, { n: greens }), "good");
    else if (greens >= 3) setFeedback(tpl(X.goodGreen, { n: greens }), "good");
    else setFeedback(X.validNoGreen, "neutral");
    render();
  }

  /* ---------- result ---------- */
  function recordResult(won) {
    store.stats.played = (store.stats.played || 0) + 1;
    if (won) store.stats.won = (store.stats.won || 0) + 1;
    if (won && (store.best.tries === null || state.rows.length < store.best.tries)) store.best = { tries: state.rows.length, date: state.date };
    if (state.isDaily) {
      var firstToday = !(store.daily.date === state.date && store.daily.done);
      if (firstToday) {
        store.daily = { date: state.date, done: true, result: won ? "win" : "lose", tries: state.rows.length };
        var prev = store.streak.last;
        if (prev === addDays(state.date, -1)) store.streak.cur = (store.streak.cur || 0) + 1; else store.streak.cur = 1;
        store.streak.last = state.date;
        if (store.streak.cur > (store.streak.best || 0)) store.streak.best = store.streak.cur;
      }
    }
    store.history = store.history || [];
    store.history.unshift({ date: state.date, mode: state.mode, result: won ? "win" : "lose", tries: state.rows.length });
    store.history = store.history.slice(0, 30);
    saveStore(store);
  }

  function finish(won) {
    phase = "result";
    state.over = true; state.won = won;
    var prevBest = store.best.tries;
    var grid = "";
    for (var i = 0; i < state.rows.length; i++) {
      var st = state.rows[i].status; var line = "";
      for (var c = 0; c < SLOTS; c++) line += st[c] === "correct" ? "🟩" : (st[c] === "present" ? "🟨" : "⬛");
      grid += (i ? "\n" : "") + line;
    }
    var tries = state.rows.length;
    var text = tpl(UI.shareTemplate, { date: state.date, mode: MODE_LABEL[state.mode], tries: String(tries), grid: grid });
    var firstToday = state.isDaily && !(store.daily.date === state.date && store.daily.done);
    recordResult(won);
    var isNewBest = won && (prevBest === null || tries < prevBest);

    root.innerHTML = '<div class="q-stage result-card eq-result">' +
      '<div class="result-kicker">' + esc(X.kicker) + '</div>' +
      '<h2 class="result-type"><span>' + esc(won ? UI.feedbackWin : UI.feedbackLose) + '</span></h2>' +
      '<p class="result-tagline">' + esc(tpl(X.resultSub, { n: tries, date: state.date, mode: MODE_LABEL[state.mode] })) + (isNewBest ? " · " + esc(X.newBest) : "") + '</p>' +
      '<p class="eq-answer">' + esc(UI.answerLabel) + ': <code>' + esc(dispStr(state.answer)) + '</code></p>' +
      '<pre class="eq-resgrid" aria-label="emoji result">' + esc(grid) + '</pre>' +
      '<textarea class="eq-sharebox" id="eqShareBox" readonly rows="4" aria-label="share">' + esc(text) + '</textarea>' +
      '<div class="result-actions">' +
      '<button type="button" class="btn btn-primary btn-sm" id="eqCopy">' + esc(UI.shareBtn) + '</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" id="eqAgain">' + esc(UI.againBtn) + '</button>' +
      (state.mode === "unlimited" ? '<button type="button" class="btn btn-ghost btn-sm" id="eqNext">' + esc(UI.nextBtn) + '</button>' : '') +
      '</div>' +
      statsHTML() +
      (state.isDaily ? '' : '<p class="cg-note eq-practicenote">' + esc(X.practiceNote) + '</p>') +
      '<p class="cg-note">' + esc(UI.disclaimer) + '</p>' +
      '</div>';

    document.getElementById("eqCopy").addEventListener("click", function () { if (window.QACopy) window.QACopy(text, UI.copied); });
    document.getElementById("eqAgain").addEventListener("click", function () { setMode(state.mode); });
    var nb = document.getElementById("eqNext");
    if (nb) nb.addEventListener("click", function () {
      var idx = Math.floor(Math.random() * BANK.count);
      if (BANK.count > 1 && state && idx === state.idx) idx = (idx + 1) % BANK.count;
      startRound("unlimited", idx);
    });
    if (firstToday && window.PGLeaderboard) {
      var val = won ? (7 - tries) : 0;
      window.PGLeaderboard.attach(root, D.testId, val, "");
    }
    try { root.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (e) {}
  }

  function setMode(mode) {
    store.mode = mode; saveStore(store);
    if (mode === "daily") {
      startRound("daily", eqIndexForDate(seoulDateStr()));
    } else {
      var last = state ? state.idx : -1;
      var idx = Math.floor(Math.random() * BANK.count);
      if (BANK.count > 1 && idx === last) idx = (idx + 1) % BANK.count;
      startRound("unlimited", idx);
    }
  }

  document.addEventListener("keydown", function (ev) {
    if (phase !== "play" || !state || state.over) return;
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (ev.defaultPrevented) return;
    var tag = (ev.target && ev.target.tagName) ? ev.target.tagName : "";
    if (tag === "TEXTAREA" || tag === "INPUT") return;
    if (ev.key === "Backspace") { ev.preventDefault(); press("Backspace"); }
    else if (ev.key === "Enter") { ev.preventDefault(); submitGuess(); }
    else if (ev.key.length === 1 && "0123456789+-*/=".indexOf(ev.key) >= 0) { ev.preventDefault(); press(ev.key); }
  });

  renderIntro();
})();
