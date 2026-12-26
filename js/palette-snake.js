/* 팔레트 : PLAYGROUND — NO.48 팔레트 스네이크 (Palette Snake) engine (window.PG_PALETTE_SNAKE)
 * 19×19 보드 · 캔버스 2D · 방향키/WASD/스와이프/방향 버튼 · 4개 먹을 때마다 속도 UP
 * 색방울 1개 = 10점 · 최고 기록은 localStorage · 게임 오버 시 PGLeaderboard("palette_snake") 자동 등록
 * ?dev=1 검증 모드: 저장 키 분리 + 리더보드 등록 생략. 전역 오염 방지: 모든 상태는 이 IIFE 안에만 둔다. */
(function () {
  "use strict";
  var root = document.getElementById("psApp");
  if (!root) return;
  var D = window.PG_PALETTE_SNAKE;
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
  var STORE_KEY = DEV ? (D.localStorageKey + "_dev") : D.localStorageKey;
  var SND_KEY = STORE_KEY + "_sound";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function tpl(s, vars) {
    s = s == null ? "" : String(s);
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split("{" + k + "}").join(String(vars[k])); });
    return s;
  }
  function T(key, vars) { return tpl(UI[key] == null ? key : UI[key], vars); }

  var COLS = (D.board && D.board.cols) || 19;
  var ROWS = (D.board && D.board.rows) || 19;
  var SP = D.speed || {};
  var BASE_TICK = SP.baseTickMs || 150;
  var STEP_MS = SP.stepMs || 10;
  var MIN_TICK = SP.minTickMs || 70;
  var PER_LEVEL = SP.eatPerLevel || 4;
  var SCORE_PER = D.scorePerDrop || 10;
  var DROP_COLORS = ["#e5484d", "#f08a24", "#f2c230", "#3fa65c", "#3b82f6", "#b46bd8"];

  /* ---------- store ---------- */
  var mem = null;
  function loadStore() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) { var o = JSON.parse(raw); if (o && typeof o === "object") { mem = { best: Number(o.best) || 0 }; return mem; } }
    } catch (e) {}
    return mem || { best: 0 };
  }
  function saveBest(v) { mem = { best: v }; store.best = v; try { localStorage.setItem(STORE_KEY, JSON.stringify(mem)); } catch (e) {} }
  var store = loadStore();
  var soundOn = true;
  try { soundOn = localStorage.getItem(SND_KEY) !== "0"; } catch (e) {}

  /* ---------- audio ---------- */
  var actx = null;
  function beep(freq, dur, type, vol) {
    if (!soundOn) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!actx) actx = new AC();
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = type || "triangle";
      o.frequency.value = freq;
      g.gain.value = vol || 0.05;
      o.connect(g); g.connect(actx.destination);
      var now = actx.currentTime;
      g.gain.setValueAtTime(vol || 0.05, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.start(now); o.stop(now + dur + 0.02);
    } catch (e) {}
  }

  /* ---------- DOM shell ---------- */
  root.innerHTML =
    '<div class="ps-wrap">' +
      '<div class="ps-hud">' +
        '<div class="ps-stat ps-stat-score"><span>' + esc(T("score")) + '</span><b id="psScore">0</b></div>' +
        '<div class="ps-stat"><span>' + esc(T("best")) + '</span><b id="psBest">' + (Number(store.best) || 0) + '</b></div>' +
        '<div class="ps-stat"><span>' + esc(T("length")) + '</span><b id="psLen">' + esc(T("lengthUnit", { n: 3 })) + '</b></div>' +
        '<div class="ps-stat"><span>' + esc(T("speed")) + '</span><b id="psLvl">' + esc(T("levelShort", { n: 1 })) + '</b></div>' +
        '<button type="button" class="ps-iconbtn" id="psSound" aria-label="' + esc(soundOn ? UI.soundOn : UI.soundOff) + '">' + (soundOn ? "🔊" : "🔇") + '</button>' +
      '</div>' +
      '<div class="ps-stage" id="psStage">' +
        '<canvas id="psCanvas" class="ps-canvas" role="img" aria-label="' + esc(UI.boardLabel) + '"></canvas>' +
        '<div class="ps-overlay" id="psOverlay"></div>' +
      '</div>' +
      '<div class="ps-bar">' +
        '<div class="ps-dpad" role="group">' +
          '<button type="button" class="ps-dbtn ps-up" data-dir="up" aria-label="' + esc(UI.dirUp) + '">▲</button>' +
          '<button type="button" class="ps-dbtn ps-left" data-dir="left" aria-label="' + esc(UI.dirLeft) + '">◀</button>' +
          '<button type="button" class="ps-dbtn ps-center" id="psPause" aria-label="' + esc(UI.pauseBtn) + '">❚❚</button>' +
          '<button type="button" class="ps-dbtn ps-right" data-dir="right" aria-label="' + esc(UI.dirRight) + '">▶</button>' +
          '<button type="button" class="ps-dbtn ps-down" data-dir="down" aria-label="' + esc(UI.dirDown) + '">▼</button>' +
        '</div>' +
        '<div class="ps-side">' +
          '<button type="button" class="btn btn-ghost btn-sm ps-restart" id="psRestart">' + esc(T("restartBtn")) + '</button>' +
          '<p class="ps-hint">' + esc(UI.keyboardHint) + '</p>' +
          '<p class="ps-hint ps-hint-m">' + esc(UI.swipeHint) + '</p>' +
        '</div>' +
      '</div>' +
      '<div id="psResult" class="ps-result"></div>' +
      '<p class="ps-foot">' + esc(UI.footNote) + '</p>' +
    '</div>';

  var canvas = document.getElementById("psCanvas");
  var ctx = canvas.getContext("2d");
  var ov = document.getElementById("psOverlay");
  var stage = document.getElementById("psStage");
  var elScore = document.getElementById("psScore");
  var elBest = document.getElementById("psBest");
  var elLen = document.getElementById("psLen");
  var elLvl = document.getElementById("psLvl");
  var elSound = document.getElementById("psSound");
  var elPause = document.getElementById("psPause");
  var elResult = document.getElementById("psResult");

  /* ---------- state ---------- */
  var state = "ready"; // ready | running | paused | over
  var snake = [], dir = { x: 1, y: 0 }, pendingDirs = [];
  var food = null, eaten = 0, score = 0, level = 1, tickMs = BASE_TICK, acc = 0;
  var particles = [], overReason = "", newBest = false, lastTs = 0, cellPx = 16, boardPx = 304;

  function levelFor(n) { return Math.min(99, 1 + Math.floor(n / PER_LEVEL)); }
  function tickFor(lv) { return Math.max(MIN_TICK, BASE_TICK - (lv - 1) * STEP_MS); }

  function resetBoard() {
    snake = [{ x: 9, y: 9 }, { x: 8, y: 9 }, { x: 7, y: 9 }];
    dir = { x: 1, y: 0 };
    pendingDirs = [];
    eaten = 0; score = 0; level = 1; tickMs = BASE_TICK; acc = 0;
    particles = []; overReason = ""; newBest = false;
    spawnFood();
    updateHud();
  }

  function occupied(x, y) {
    for (var i = 0; i < snake.length; i++) if (snake[i].x === x && snake[i].y === y) return true;
    return false;
  }
  function spawnFood() {
    var free = [];
    for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) if (!occupied(x, y)) free.push({ x: x, y: y });
    if (!free.length) { food = null; return; }
    var c = free[Math.floor(Math.random() * free.length)];
    food = { x: c.x, y: c.y, color: DROP_COLORS[Math.floor(Math.random() * DROP_COLORS.length)], born: performance.now() };
  }

  function updateHud() {
    if (elScore) elScore.textContent = String(score);
    if (elBest) elBest.textContent = String(Math.max(Number(store.best) || 0, score));
    if (elLen) elLen.textContent = T("lengthUnit", { n: snake.length });
    if (elLvl) elLvl.textContent = T("levelShort", { n: level });
  }

  /* ---------- overlay ---------- */
  function showOverlayReady() {
    ov.className = "ps-overlay ps-ov-ready";
    ov.innerHTML = '<div class="ps-ov-in">' +
      '<div class="ps-ov-kicker">' + esc(UI.kicker) + '</div>' +
      '<h3>' + esc(UI.readyTitle) + '</h3>' +
      '<p class="ps-ov-lead">' + esc(UI.readyLead) + '</p>' +
      '<p class="ps-ov-steps">' + esc(UI.readySteps) + '</p>' +
      '<button type="button" class="btn btn-primary ps-ov-btn" id="psStart">' + esc(UI.startBtn) + '</button>' +
      '</div>';
    bind("psStart", startGame);
  }
  function showOverlayPaused() {
    ov.className = "ps-overlay ps-ov-paused";
    ov.innerHTML = '<div class="ps-ov-in">' +
      '<h3>' + esc(UI.paused) + '</h3>' +
      '<p class="ps-ov-lead">' + esc(UI.pausedSub) + '</p>' +
      '<button type="button" class="btn btn-primary ps-ov-btn" id="psResume">' + esc(UI.resumeBtn) + '</button>' +
      '</div>';
    bind("psResume", resumeGame);
  }
  function showOverlayOver() {
    ov.className = "ps-overlay ps-ov-over";
    var reason = overReason === "self" ? UI.overSelf : UI.overWall;
    ov.innerHTML = '<div class="ps-ov-in">' +
      '<div class="ps-ov-kicker">' + esc(UI.kicker) + '</div>' +
      '<h3>' + esc(UI.overTitle) + '</h3>' +
      '<p class="ps-ov-lead">' + esc(reason) + '</p>' +
      '<div class="ps-ov-grid">' +
        '<div><span>' + esc(UI.finalScore) + '</span><b id="psOvScore">' + score + '</b></div>' +
        '<div><span>' + esc(UI.finalLength) + '</span><b>' + esc(T("lengthUnit", { n: snake.length })) + '</b></div>' +
        '<div><span>' + esc(UI.eaten) + '</span><b>' + eaten + '</b></div>' +
      '</div>' +
      (newBest ? '<p class="ps-ov-newbest">🎉 ' + esc(UI.newBest) + ' · ' + esc(T("bestLine", { n: store.best })) + '</p>' : '<p class="ps-ov-best">' + esc(T("bestLine", { n: store.best })) + '</p>') +
      '<div class="ps-ov-acts">' +
        '<button type="button" class="btn btn-primary ps-ov-btn" id="psAgain">' + esc(UI.restartBtn) + '</button>' +
        '<button type="button" class="btn btn-ghost ps-ov-btn" id="psShare">' + esc(UI.shareBtn) + '</button>' +
      '</div>' +
      '</div>';
    bind("psAgain", startGame);
    var sh = document.getElementById("psShare");
    if (sh) sh.addEventListener("click", function () {
      var txt = T("shareTemplate", { score: score, len: snake.length, lvl: level }) + "\n" + location.origin + location.pathname;
      if (window.QACopy) window.QACopy(txt, UI.shareCopied);
    });
  }
  function bind(id, fn) { var el = document.getElementById(id); if (el) el.addEventListener("click", fn); }

  /* ---------- flow ---------- */
  function startGame() {
    resetBoard();
    state = "running";
    elResult.innerHTML = "";
    ov.className = "ps-overlay ps-hidden";
    ov.innerHTML = "";
    acc = 0;
    beep(440, 0.08, "triangle", 0.05);
    setTimeout(function () { beep(660, 0.1, "triangle", 0.05); }, 90);
    updateHud();
  }
  function pauseGame() {
    if (state !== "running") return;
    state = "paused";
    showOverlayPaused();
  }
  function resumeGame() {
    if (state !== "paused") return;
    state = "running";
    ov.className = "ps-overlay ps-hidden";
    ov.innerHTML = "";
    acc = 0;
  }
  function togglePause() {
    if (state === "running") pauseGame();
    else if (state === "paused") resumeGame();
  }

  function gameOver(reason) {
    if (state !== "running") return;
    state = "over";
    overReason = reason;
    newBest = false;
    if (score > (Number(store.best) || 0)) { newBest = true; saveBest(score); }
    beep(190, 0.28, "sawtooth", 0.05);
    showOverlayOver();
    updateHud();
    if (!DEV && window.PGLeaderboard) {
      elResult.innerHTML = "";
      var detail = "길이 " + snake.length + "칸 · 속도 Lv." + level;
      try { window.PGLeaderboard.attach(elResult, D.testId, score, detail); } catch (e) {}
    } else if (DEV) {
      elResult.innerHTML = '<p class="ps-devnote">' + esc(UI.devNote) + '</p>';
    }
  }

  function queueDir(name) {
    var nd = null;
    if (name === "up") nd = { x: 0, y: -1 };
    else if (name === "down") nd = { x: 0, y: 1 };
    else if (name === "left") nd = { x: -1, y: 0 };
    else if (name === "right") nd = { x: 1, y: 0 };
    if (!nd) return;
    if (state === "ready" || state === "over") { startGame(); }
    var last = pendingDirs.length ? pendingDirs[pendingDirs.length - 1] : dir;
    if (nd.x === last.x && nd.y === last.y) return;
    if (nd.x === -last.x && nd.y === -last.y) return;
    if (pendingDirs.length < 2) pendingDirs.push(nd);
  }

  function burst(px, py, color) {
    for (var i = 0; i < 10; i++) {
      var a = (Math.PI * 2 * i) / 10 + Math.random() * 0.5, sp = 1.2 + Math.random() * 2.2;
      particles.push({ x: px, y: py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 420, max: 420, color: color });
    }
  }

  function step() {
    if (pendingDirs.length) {
      var nd = pendingDirs.shift();
      if (!(nd.x === -dir.x && nd.y === -dir.y)) dir = nd;
    }
    var head = snake[0];
    var nx = head.x + dir.x, ny = head.y + dir.y;
    if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) { gameOver("wall"); return; }
    var eating = food && nx === food.x && ny === food.y;
    var limit = eating ? snake.length : snake.length - 1;
    for (var i = 0; i < limit; i++) {
      if (snake[i].x === nx && snake[i].y === ny) { gameOver("self"); return; }
    }
    snake.unshift({ x: nx, y: ny });
    if (eating) {
      score += SCORE_PER;
      eaten += 1;
      burst(nx + 0.5, ny + 0.5, food.color);
      var col = food.color;
      var nl = levelFor(eaten);
      if (nl > level) { level = nl; tickMs = tickFor(level); beep(880, 0.12, "square", 0.04); }
      else { beep(620 + (eaten % 6) * 70, 0.07, "triangle", 0.05); }
      spawnFood();
      updateHud();
      if (!food) { gameOver("wall"); return; }
    } else {
      snake.pop();
    }
  }

  /* ---------- drawing ---------- */
  function resize() {
    var r = stage.getBoundingClientRect();
    var size = Math.max(120, Math.floor(Math.min(r.width, r.height || r.width)));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(size * dpr) || canvas.height !== Math.round(size * dpr)) {
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
    }
    boardPx = size;
    cellPx = size / COLS;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function lerp(a, b, t) { return Math.round(a + (b - a) * t); }
  function mix(c1, c2, t) {
    return "rgb(" + lerp(c1[0], c2[0], t) + "," + lerp(c1[1], c2[1], t) + "," + lerp(c1[2], c2[2], t) + ")";
  }

  function draw(ts) {
    if (ts == null) ts = performance.now();
    var dt = lastTs ? Math.min(100, ts - lastTs) : 16;
    lastTs = ts;
    var s = boardPx;
    // background
    var bg = ctx.createLinearGradient(0, 0, 0, s);
    bg.addColorStop(0, "#0b1424"); bg.addColorStop(1, "#101c31");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, s, s);
    // grid dots
    ctx.fillStyle = "rgba(255,255,255,.05)";
    for (var gy = 0; gy < ROWS; gy++) for (var gx = 0; gx < COLS; gx++) {
      ctx.beginPath();
      ctx.arc((gx + 0.5) * cellPx, (gy + 0.5) * cellPx, Math.max(0.7, cellPx * 0.045), 0, Math.PI * 2);
      ctx.fill();
    }
    // food glow + body
    if (food) {
      var cx = (food.x + 0.5) * cellPx, cy = (food.y + 0.5) * cellPx;
      var pulse = 1 + 0.09 * Math.sin(ts / 190);
      ctx.save();
      ctx.shadowColor = food.color; ctx.shadowBlur = cellPx * 0.95;
      ctx.fillStyle = food.color;
      ctx.beginPath(); ctx.arc(cx, cy, cellPx * 0.3 * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = "rgba(255,255,255,.75)";
      ctx.beginPath(); ctx.arc(cx - cellPx * 0.09, cy - cellPx * 0.09, cellPx * 0.075, 0, Math.PI * 2); ctx.fill();
    }
    var headC = [242, 207, 140], tailC = [79, 127, 176];
    var pad = Math.max(1, cellPx * 0.08), rad = Math.max(2, cellPx * 0.24);
    for (var i = snake.length - 1; i >= 0; i--) {
      var seg = snake[i];
      var tt = snake.length <= 1 ? 0 : i / (snake.length - 1);
      ctx.fillStyle = i === 0 ? "#f4d79b" : mix(headC, tailC, Math.min(1, tt * 1.15));
      rr(seg.x * cellPx + pad, seg.y * cellPx + pad, cellPx - pad * 2, cellPx - pad * 2, rad);
      ctx.fill();
    }
    // eyes
    if (snake.length) {
      var h = snake[0];
      var hx = (h.x + 0.5) * cellPx, hy = (h.y + 0.5) * cellPx;
      var ox = dir.x * cellPx * 0.16, oy = dir.y * cellPx * 0.16;
      var px = dir.x === 0 ? cellPx * 0.17 : 0, py = dir.y === 0 ? cellPx * 0.17 : 0;
      ctx.fillStyle = "#0d1930";
      ctx.beginPath(); ctx.arc(hx + ox + px, hy + oy + py, Math.max(1.2, cellPx * 0.085), 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(hx + ox - px, hy + oy - py, Math.max(1.2, cellPx * 0.085), 0, Math.PI * 2); ctx.fill();
    }
    // particles
    for (var p = particles.length - 1; p >= 0; p--) {
      var q = particles[p];
      q.life -= dt;
      if (q.life <= 0) { particles.splice(p, 1); continue; }
      q.x += q.vx * dt / 60; q.y += q.vy * dt / 60;
      q.vx *= 0.97; q.vy *= 0.97;
      ctx.globalAlpha = Math.max(0, q.life / q.max);
      ctx.fillStyle = q.color;
      ctx.beginPath(); ctx.arc(q.x * cellPx, q.y * cellPx, Math.max(1, cellPx * 0.1 * (q.life / q.max)), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function loop(ts) {
    if (state === "running") {
      var dt = lastTs ? Math.min(120, ts - lastTs) : 16;
      acc += dt;
      var guard = 0;
      while (state === "running" && acc >= tickMs && guard < 8) { acc -= tickMs; step(); guard++; }
      if (state === "running" && acc > tickMs * 8) acc = 0;
    }
    draw(ts);
    requestAnimationFrame(loop);
  }

  /* ---------- input ---------- */
  window.addEventListener("keydown", function (e) {
    var tg = e.target;
    if (tg && (tg.tagName === "INPUT" || tg.tagName === "TEXTAREA" || tg.tagName === "SELECT" || tg.isContentEditable)) return;
    var k = e.key;
    var handled = true;
    if (k === "ArrowUp" || k === "w" || k === "W") queueDir("up");
    else if (k === "ArrowDown" || k === "s" || k === "S") queueDir("down");
    else if (k === "ArrowLeft" || k === "a" || k === "A") queueDir("left");
    else if (k === "ArrowRight" || k === "d" || k === "D") queueDir("right");
    else if (k === " " || k === "Enter") {
      if (state === "ready" || state === "over") startGame();
      else if (state === "paused") resumeGame();
      else if (state === "running" && k === "Enter") pauseGame();
    }
    else if (k === "p" || k === "P" || k === "Escape") togglePause();
    else handled = false;
    if (handled) e.preventDefault();
  }, { passive: false });

  var ptr = null;
  canvas.style.touchAction = "none";
  canvas.addEventListener("pointerdown", function (e) {
    ptr = { x: e.clientX, y: e.clientY, id: e.pointerId };
  });
  canvas.addEventListener("pointerup", function (e) {
    if (!ptr || e.pointerId !== ptr.id) return;
    var dx = e.clientX - ptr.x, dy = e.clientY - ptr.y;
    ptr = null;
    if (Math.abs(dx) < 20 && Math.abs(dy) < 20) {
      if (state === "ready" || state === "over") startGame();
      return;
    }
    if (Math.abs(dx) > Math.abs(dy)) queueDir(dx > 0 ? "right" : "left");
    else queueDir(dy > 0 ? "down" : "up");
  });
  canvas.addEventListener("pointercancel", function () { ptr = null; });

  root.querySelectorAll(".ps-dbtn[data-dir]").forEach(function (b) {
    b.addEventListener("click", function () { queueDir(b.getAttribute("data-dir")); });
  });
  if (elPause) elPause.addEventListener("click", togglePause);
  bind("psRestart", startGame);
  if (elSound) elSound.addEventListener("click", function () {
    soundOn = !soundOn;
    try { localStorage.setItem(SND_KEY, soundOn ? "1" : "0"); } catch (e) {}
    elSound.textContent = soundOn ? "🔊" : "🔇";
    elSound.setAttribute("aria-label", soundOn ? UI.soundOn : UI.soundOff);
    if (soundOn) beep(660, 0.07, "triangle", 0.05);
  });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && state === "running") pauseGame();
  });

  /* ---------- boot ---------- */
  resetBoard();
  showOverlayReady();
  resize();
  if (window.ResizeObserver) { try { new ResizeObserver(resize).observe(stage); } catch (e) {} }
  window.addEventListener("resize", resize);
  requestAnimationFrame(loop);

  /* ---------- verification hook ---------- */
  window.PaletteSnake = {
    snapshot: function () {
      return {
        state: state, score: score, eaten: eaten, len: snake.length, level: level,
        best: Number(store.best) || 0, tickMs: tickMs, newBest: newBest, overReason: overReason,
        dev: DEV, dir: { x: dir.x, y: dir.y }, head: { x: snake[0].x, y: snake[0].y },
        food: food ? { x: food.x, y: food.y, color: food.color } : null,
        cols: COLS, rows: ROWS
      };
    },
    start: startGame,
    queueDir: queueDir,
    setPaused: togglePause
  };
})();
