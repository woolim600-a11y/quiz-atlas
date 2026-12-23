/* 팔레트 : PLAYGROUND — NO.24 개미 픽셀 플로우 engine (window.PG_ANT_FLOW)
 * 무한 스테이지 · 바깥 테두리(노출 픽셀)부터 같은 색 개미가 한 마리씩 차례로 나르기 · 대기 슬롯 5칸 · 진공/되돌리기
 * 생성: 실루엣(과일·동물·음식·기하 대칭) 절차 생성 → 바깥으로부터의 깊이(depth) BFS → 깊이 밴드 = 색 한 겹.
 *      밴드마다 색이 하나뿐이라, 가장 바깥의 남은 밴드가 항상 유일하게 노출된 색이고 클리어 불가 판이 생기지 않는다.
 *      상자 색·개미 수 = 그 색 픽셀 수와 정확히 일치. localStorage 최고 기록·이어하기 저장.
 * 흐름: 상자를 탭하면 대기 슬롯에 올라가고, 노출된 같은 색 블록을 왼쪽(열 x↑, 동률 y↑)부터 하나씩 물어
 *      보드 바로 위 중앙 개미굴(NEST)로 나른다. 마지막 개미가 마지막 블록을 넣으면 LEVEL COMPLETE! → 자동 다음 레벨.
 *      슬롯 5칸이 막혀 나갈 개미가 하나도 없으면 Game Over. */
(function () {
  "use strict";
  var root = document.getElementById("antApp");
  if (!root) return;
  var D = window.PG_ANT_FLOW;
  if (!D) return;
  var SLOTS = D.slots || 5;
  var BOOST_UNDO = (D.boosters && D.boosters.undo) || 2;
  var BOOST_VAC = (D.boosters && D.boosters.vacuum) || 1;

  /* ---------- utils ---------- */
  function hashStr(s) {
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function rngFor(level, seed) { return mulberry32((hashStr("af:" + level + ":" + seed) + (Number(seed) >>> 0)) >>> 0); }
  function shuffle(arr, rng) {
    for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
    return arr;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function loadJSON(k) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function saveJSON(k, o) { try { localStorage.setItem(k, JSON.stringify(o)); } catch (e) {} }
  function loadBest() { var n = 0; try { n = parseInt(localStorage.getItem(D.bestKey), 10) || 0; } catch (e) {} return n > 0 ? n : 0; }
  function saveBest(n) { try { localStorage.setItem(D.bestKey, String(n)); } catch (e) {} }
  function newSeed() { return ((Date.now() & 0xffffffff) ^ (Math.floor(Math.random() * 0x7fffffff))) >>> 0; }
  function nowMs() { return (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now(); }

  /* ---------- shapes ---------- */
  function shapeFn(kind, N, rng) {
    var half = (N - 1) / 2;
    var rot = rng() * Math.PI * 2;
    var exp = 1.4 + rng() * 1.4;
    return function (x, y) {
      var u = (x - half) / half, v = (y - half) / half;
      switch (kind) {
        case "circle": return u * u + v * v <= 0.88 * 0.88;
        case "diamond": return Math.abs(u) + Math.abs(v) <= 1.08;
        case "square": return Math.max(Math.abs(u), Math.abs(v)) <= 0.82;
        case "heart": { var hx = u * 1.2, hy = -v * 1.15 + 0.18; var q = hx * hx + hy * hy - 1; return q * q * q - hx * hx * hy * hy * hy <= 0; }
        case "star": {
          var a = Math.atan2(v, u) + rot, rad = Math.sqrt(u * u + v * v);
          var k = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
          var seg = Math.floor(k / (Math.PI / 5)), f = (k % (Math.PI / 5)) / (Math.PI / 5);
          var r0 = seg % 2 === 0 ? 1.02 : 0.5, r1 = seg % 2 === 0 ? 0.5 : 1.02;
          return rad <= r0 + (r1 - r0) * f;
        }
        case "oval": { var ca = Math.cos(rot), sa = Math.sin(rot); var rx = u * ca + v * sa, ry = -u * sa + v * ca; return (rx * rx) / (0.96 * 0.96) + (ry * ry) / (0.58 * 0.58) <= 1; }
        case "plus": return (Math.abs(u) <= 0.42 && Math.abs(v) <= 0.95) || (Math.abs(v) <= 0.42 && Math.abs(u) <= 0.95);
        case "hex": return Math.abs(u) * 0.866 + Math.abs(v) * 0.5 <= 0.86 && Math.abs(v) <= 0.98;
        case "blob": return Math.pow(Math.abs(u), exp) + Math.pow(Math.abs(v), exp) <= 1.02;
        case "moon": return (u * u + v * v <= 0.9 * 0.9) && ((u - 0.42) * (u - 0.42) + v * v >= 0.52 * 0.52);
        case "apple": return (u * u / (0.82 * 0.82) + v * v / (0.78 * 0.78) <= 1) && !(v < -0.5 && Math.abs(u) < 0.14);
      }
      return false;
    };
  }

  /* ---------- board generation (deterministic from level + seed) ---------- */
  function buildBoard(level, seed) {
    var N = Math.min(7 + 2 * Math.floor((level - 1) / 2), 15);
    var targetK = Math.min(3 + Math.floor((level - 1) / 2), 8);
    var rng = rngFor(level, seed);
    var kinds = shuffle((D.shapes || ["circle"]).slice(), rng);
    var fn = null, kind = "";
    for (var ki = 0; ki < kinds.length; ki++) {
      var f = shapeFn(kinds[ki], N, rng), cnt = 0;
      for (var yy = 0; yy < N; yy++) for (var xx = 0; xx < N; xx++) if (f(xx, yy)) cnt++;
      if (cnt >= Math.floor(N * N * 0.34) && cnt <= Math.floor(N * N * 0.8)) { fn = f; kind = kinds[ki]; break; }
    }
    if (!fn) { fn = shapeFn("circle", N, rng); kind = "circle"; }
    if (rng() % 2 === 1) { var prev = fn; fn = function (x, y) { return prev(N - 1 - x, y); }; }

    var filled = [], total = 0;
    for (var y = 0; y < N; y++) { filled[y] = []; for (var x = 0; x < N; x++) { var ins = !!fn(x, y); filled[y][x] = ins; if (ins) total++; } }
    if (total < 4) { for (var y2 = 0; y2 < N; y2++) for (var x2 = 0; x2 < N; x2++) { filled[y2][x2] = (x2 + y2) % 2 === 0 || (x2 > 0 && x2 < N - 1 && y2 > 0 && y2 < N - 1); } total = 0; for (y2 = 0; y2 < N; y2++) for (x2 = 0; x2 < N; x2++) if (filled[y2][x2]) total++; }

    /* depth BFS from the outside (grid border or empty neighbor) */
    var depth = [], queue = [];
    for (var y3 = 0; y3 < N; y3++) { depth[y3] = []; for (var x3 = 0; x3 < N; x3++) depth[y3][x3] = -1; }
    function exposedAt(x, y) {
      if (x === 0 || y === 0 || x === N - 1 || y === N - 1) return true;
      return !filled[y - 1][x] || !filled[y + 1][x] || !filled[y][x - 1] || !filled[y][x + 1];
    }
    for (var y4 = 0; y4 < N; y4++) for (var x4 = 0; x4 < N; x4++) if (filled[y4][x4] && exposedAt(x4, y4)) { depth[y4][x4] = 0; queue.push([x4, y4]); }
    var DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (var qi = 0; qi < queue.length; qi++) {
      var cx = queue[qi][0], cy = queue[qi][1], cd = depth[cy][cx];
      for (var di = 0; di < 4; di++) {
        var nx = cx + DIRS[di][0], ny = cy + DIRS[di][1];
        if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
        if (!filled[ny][nx] || depth[ny][nx] !== -1) continue;
        depth[ny][nx] = cd + 1; queue.push([nx, ny]);
      }
    }
    var Dmax = 0;
    for (y4 = 0; y4 < N; y4++) for (x4 = 0; x4 < N; x4++) if (filled[y4][x4] && depth[y4][x4] > Dmax) Dmax = depth[y4][x4];
    var K = Math.max(1, Math.min(targetK, Dmax + 1));

    /* palette: choose a curated 4-color palette (+ a second when K > 4) */
    var pi = Math.floor(rng() * D.palettes.length);
    var pal = D.palettes[pi].slice();
    if (K > 4) {
      var order = [];
      for (var pj = 0; pj < D.palettes.length; pj++) if (pj !== pi) order.push(pj);
      shuffle(order, rng);
      for (var oi = 0; oi < order.length && pal.length < K; oi++) {
        var extra = D.palettes[order[oi]];
        for (var ei = 0; ei < extra.length && pal.length < K; ei++) if (pal.indexOf(extra[ei]) === -1) pal.push(extra[ei]);
      }
      var allIds = Object.keys(D.colors);
      var guard = 0;
      while (pal.length < K && guard++ < 50) { var cand = allIds[Math.floor(rng() * allIds.length)]; if (pal.indexOf(cand) === -1) pal.push(cand); }
    }
    pal = pal.slice(0, K);

    var cells = new Array(N * N);
    var bands = [];
    for (var b = 0; b < K; b++) bands.push({ band: b, colorId: pal[b], count: 0, cells: [], cleared: false });
    for (var y5 = 0; y5 < N; y5++) {
      for (var x5 = 0; x5 < N; x5++) {
        if (!filled[y5][x5]) { cells[y5 * N + x5] = null; continue; }
        var d = Math.max(0, depth[y5][x5]);
        var bi = Math.min(K - 1, Math.floor(d * K / (Dmax + 1)));
        var idx = y5 * N + x5;
        cells[idx] = { idx: idx, x: x5, y: y5, depth: d, band: bi, colorId: pal[bi], removed: false };
        bands[bi].cells.push(idx); bands[bi].count++;
      }
    }
    /* safety: merge any empty band (never expected) */
    var validBands = bands.filter(function (b) { return b.count > 0; });
    if (validBands.length !== bands.length) {
      validBands.forEach(function (b, i) { b.band = i; });
      // remap cells
      bands = validBands;
      for (var ci = 0; ci < cells.length; ci++) {
        var cc = cells[ci]; if (!cc) continue;
        // find band containing this cell
        for (var bj = 0; bj < bands.length; bj++) if (bands[bj].cells.indexOf(ci) !== -1) { cc.band = bj; cc.colorId = bands[bj].colorId; break; }
      }
    }
    var displayOrder = [];
    for (var di2 = 0; di2 < bands.length; di2++) displayOrder.push(di2);
    shuffle(displayOrder, rng);
    return { N: N, kind: kind, seed: seed, level: level, cells: cells, bands: bands, displayOrder: displayOrder, total: total, K: bands.length };
  }

  /* ---------- audio ---------- */
  var audioCtx = null;
  var soundOn = true;
  try { var sv0 = localStorage.getItem(D.soundKey); if (sv0 === "0") soundOn = false; } catch (e) {}
  function tone(freq, dur, type, gain, delay) {
    if (!soundOn) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended" && audioCtx.resume) audioCtx.resume();
      var t0 = audioCtx.currentTime + (delay || 0);
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || "sine"; o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain || 0.06, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(t0); o.stop(t0 + dur + 0.02);
    } catch (e) {}
  }
  function sfxTap() { tone(620, 0.07, "triangle", 0.06, 0); }
  function sfxPick() { tone(760, 0.04, "triangle", 0.028, 0); }
  function sfxBlock() { tone(200, 0.13, "sawtooth", 0.04, 0); }
  function sfxClear() { tone(523, 0.08, "sine", 0.05, 0); tone(659, 0.08, "sine", 0.05, 0.06); tone(784, 0.12, "sine", 0.055, 0.12); }
  function sfxWin() { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.16, "sine", 0.06, i * 0.09); }); }
  function sfxFail() { tone(330, 0.16, "triangle", 0.05, 0); tone(247, 0.24, "triangle", 0.05, 0.14); }

  /* ---------- DOM scaffold ---------- */
  root.innerHTML =
    '<div class="af-top">' +
      '<div><span class="af-kicker">ANT PIXEL FLOW · NO.24</span><h3 class="af-head">레벨 <b id="afLevel">1</b> <small>무한 스테이지</small></h3></div>' +
      '<div class="af-pills"><span class="af-pill">최고 클리어 <b id="afBest">0</b></span><button type="button" class="af-snd" id="afSound" aria-pressed="true">🔊 소리</button></div>' +
    '</div>' +
    '<div class="af-stage">' +
      '<div class="af-canvas-wrap" id="afCanvasWrap"><canvas id="afCanvas" role="img" aria-label="픽셀 아트 보드"></canvas></div>' +
      '<p class="af-msg" id="afMsg" role="status" aria-live="polite"></p>' +
    '</div>' +
    '<div class="af-meter"><span>남은 픽셀 <b id="afLeft">0</b> / <b id="afTotal">0</b></span><span class="af-legend"><i class="af-glow"></i> 빛나는 테두리 = 지금 나를 수 있는 픽셀</span></div>' +
    '<div class="af-row"><span class="af-label">대기 슬롯 <small id="afSlotN">0/5</small></span><div class="af-slots" id="afSlots" role="list"></div></div>' +
    '<div class="af-row"><span class="af-label">개미 상자 <small>탭하면 슬롯에서 한 마리씩 출발</small></span><div class="af-boxes" id="afBoxes"></div></div>' +
    '<div class="af-boosters">' +
      '<button type="button" class="btn btn-ghost btn-sm" id="afUndo">↩ 되돌리기 <b id="afUndoN">2</b></button>' +
      '<button type="button" class="btn btn-ghost btn-sm" id="afVac">🌀 진공 <b id="afVacN">1</b></button>' +
      '<button type="button" class="btn btn-ghost btn-sm" id="afRestart">↺ 다시 시작</button>' +
    '</div>' +
    '<div class="af-result" id="afResult" hidden></div>';

  var canvas = document.getElementById("afCanvas");
  var elLevel = document.getElementById("afLevel");
  var elBest = document.getElementById("afBest");
  var elLeft = document.getElementById("afLeft");
  var elTotal = document.getElementById("afTotal");
  var elSlots = document.getElementById("afSlots");
  var elBoxes = document.getElementById("afBoxes");
  var elMsg = document.getElementById("afMsg");
  var elUndo = document.getElementById("afUndo");
  var elVac = document.getElementById("afVac");
  var elUndoN = document.getElementById("afUndoN");
  var elVacN = document.getElementById("afVacN");
  var elResult = document.getElementById("afResult");
  var elSound = document.getElementById("afSound");
  var elSlotN = document.getElementById("afSlotN");

  /* ---------- LEVEL COMPLETE! / Game Over 중앙 오버레이 ---------- */
  var elWrap = document.getElementById("afCanvasWrap");
  var elClear = document.createElement("button");
  elClear.type = "button"; elClear.id = "afClear"; elClear.className = "af-clear"; elClear.hidden = true;
  elClear.setAttribute("aria-live", "assertive");
  elWrap.appendChild(elClear);
  var elOver = document.createElement("div");
  elOver.id = "afOver"; elOver.className = "af-over"; elOver.hidden = true;
  elOver.setAttribute("role", "dialog"); elOver.setAttribute("aria-modal", "false");
  elWrap.appendChild(elOver);
  elOver.addEventListener("click", function (ev) {
    var b = ev.target.closest ? ev.target.closest(".af-over-btn") : null;
    if (b) retryAfterFail();
  });

  /* ---------- state ---------- */
  var S = null;
  var flying = [];        // 날고 있는 개미 {bi, idx, t0, tP, d1, d2, sx, sy, tx, ty, hx, hy, picked, ...}
  var reserved = {};      // idx -> bi (블록을 향해 출발한 개미가 예약한 셀)
  var nextDepart = {};    // bi -> 다음 개미 출발 허용 시각(ms)
  var pendingNext = null; // {level, seed}
  var view = { size: 320, dpr: 1 };
  var lastNestFlash = -1e9;

  function msg(t) { if (elMsg) elMsg.textContent = t || ""; }
  function tileTotal() { if (!S) return 0; var n = 0; for (var i = 0; i < S.bands.length; i++) n += S.bands[i].count; return n; }
  function countRemoved() { if (!S) return 0; var n = 0; for (var i = 0; i < S.bands.length; i++) n += S.bands[i].count - S.bands[i].left; return n; }
  function currentBand() { for (var i = 0; i < S.bands.length; i++) if (S.bands[i].left > 0) return i; return -1; }
  function bandHasFlying(bi) { for (var i = 0; i < flying.length; i++) if (flying[i].bi === bi) return true; return false; }
  function resetRun() { flying = []; reserved = {}; nextDepart = {}; }
  function saveState() {
    if (!S) return;
    var removed = [];
    for (var i = 0; i < S.cells.length; i++) if (S.cells[i] && S.cells[i].removed) removed.push(i);
    saveJSON(D.saveKey, { v: 2, level: S.level, seed: S.seed, removed: removed, waiting: S.waiting.slice(), undo: S.undo, vacuum: S.vacuum });
  }
  function persistNext(level, seed) {
    saveJSON(D.saveKey, { v: 2, level: level, seed: seed, removed: [], waiting: [], undo: BOOST_UNDO, vacuum: BOOST_VAC });
  }

  /* ---------- canvas geometry ---------- */
  function resizeCanvas() {
    var w = elWrap ? elWrap.clientWidth : 320;
    if (!w || w < 40) w = 320;
    w = Math.min(w, 430);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.style.width = w + "px"; canvas.style.height = w + "px";
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(w * dpr);
    view.size = w; view.dpr = dpr;
  }
  function padOf(size) { return Math.max(6, size * 0.025); }
  function holeH(size) { return Math.round(Math.max(32, size * 0.12)); }
  function metrics() {
    var size = view.size, hh = holeH(size), pad = padOf(size);
    var cell = (size - hh - pad * 2) / S.N;
    return { size: size, hh: hh, pad: pad, cell: cell, top: hh };
  }
  function holePoint() { var size = view.size, hh = holeH(size); return { x: size / 2, y: hh * 0.765 }; }
  function cellGeom(idx) {
    var m = metrics();
    var x = idx % S.N, y = Math.floor(idx / S.N);
    return { cx: m.pad + (x + 0.5) * m.cell, cy: m.top + m.pad + (y + 0.5) * m.cell, w: m.cell, h: m.cell };
  }
  function roundRect(ctx, x, y, w, h, r) {
    if (r > w / 2) r = w / 2; if (r > h / 2) r = h / 2;
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  function isExposedCell(c) {
    var N = S.N, x = c.x, y = c.y;
    if (x === 0 || y === 0 || x === N - 1 || y === N - 1) return true;
    var nb = [S.cells[(y - 1) * N + x], S.cells[(y + 1) * N + x], S.cells[y * N + x - 1], S.cells[y * N + x + 1]];
    for (var i = 0; i < 4; i++) if (!nb[i] || nb[i].removed) return true;
    return false;
  }
  function drawAnt(ctx, x, y, r, color) {
    ctx.save();
    ctx.strokeStyle = "#152238"; ctx.lineWidth = Math.max(1, r * 0.32); ctx.lineCap = "round";
    ctx.beginPath();
    for (var s = -1; s <= 1; s += 2) {
      ctx.moveTo(x - r * 0.2, y + s * r * 0.55); ctx.lineTo(x - r * 1.05, y + s * r * 1.3);
      ctx.moveTo(x + r * 0.3, y + s * r * 0.55); ctx.lineTo(x + r * 1.25, y + s * r * 1.1);
      ctx.moveTo(x + r * 0.8, y + s * r * 0.35); ctx.lineTo(x + r * 1.85, y + s * r * 0.75);
    }
    ctx.stroke();
    ctx.fillStyle = color || "#152238";
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + r * 1.15, y, r * 0.62, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.6)";
    ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.35, r * 0.28, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  /* 보드 바로 위 중앙 — 개미굴 입구(NEST) */
  function drawNest(ctx, m, now) {
    var size = m.size, hh = m.hh, cx = size / 2;
    var mh = hh * 0.56, mw = Math.min(size * 0.3, 132), baseY = hh - 1;
    var busy = false;
    for (var i = 0; i < flying.length; i++) if (flying[i].picked) { busy = true; break; }
    var pulse = 0.5 + 0.5 * Math.sin(now / 220);
    var flash = Math.max(0, 1 - (now - lastNestFlash) / 240);
    ctx.save();
    var g = ctx.createLinearGradient(0, baseY - mh * 1.5, 0, baseY);
    g.addColorStop(0, "#e2d1ad"); g.addColorStop(0.62, "#bfa374"); g.addColorStop(1, "#927649");
    ctx.beginPath();
    ctx.moveTo(cx - mw, baseY);
    ctx.bezierCurveTo(cx - mw * 0.9, baseY - mh * 1.28, cx - mw * 0.42, baseY - mh * 1.5, cx, baseY - mh * 1.5);
    ctx.bezierCurveTo(cx + mw * 0.42, baseY - mh * 1.5, cx + mw * 0.9, baseY - mh * 1.28, cx + mw, baseY);
    ctx.closePath();
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 1; ctx.strokeStyle = "rgba(21,34,56,.22)"; ctx.stroke();
    /* 흙더미 결 (작은 점) */
    ctx.fillStyle = "rgba(92,70,38,.28)";
    for (var d = 0; d < 5; d++) {
      var ang = Math.PI * (0.18 + d * 0.16), rr = mw * (0.52 + (d % 2) * 0.24);
      ctx.beginPath(); ctx.arc(cx + Math.cos(ang) * rr, baseY - Math.sin(ang) * mh * 0.5, Math.max(1, mh * 0.05), 0, Math.PI * 2); ctx.fill();
    }
    /* 구멍 */
    var hy = hh * 0.765, rw = mw * 0.4, rh = mh * 0.36;
    var hg = ctx.createRadialGradient(cx, hy, 1, cx, hy, rw * 1.15);
    hg.addColorStop(0, "#05070c"); hg.addColorStop(0.68, "#152238"); hg.addColorStop(1, "#28406a");
    ctx.beginPath(); ctx.ellipse(cx, hy, rw, rh, 0, 0, Math.PI * 2); ctx.fillStyle = hg; ctx.fill();
    ctx.lineWidth = Math.max(1.4, size * 0.0055);
    ctx.strokeStyle = "rgba(226,189,58," + Math.min(1, (busy ? 0.55 + 0.45 * pulse : 0.5) + flash * 0.5) + ")";
    ctx.shadowColor = "rgba(226,189,58,.6)"; ctx.shadowBlur = busy ? mh * 0.32 * (0.55 + 0.45 * pulse) : 0;
    ctx.stroke();
    ctx.shadowBlur = 0;
    /* 라벨 */
    ctx.font = "700 " + Math.round(Math.max(8, size * 0.024)) + "px 'Noto Sans KR',sans-serif";
    ctx.fillStyle = "#7c5e31"; ctx.textAlign = "right"; ctx.textBaseline = "middle";
    ctx.fillText("NEST", cx - mw - 6, hy);
    ctx.restore();
  }
  function bezPoint(sx, sy, tx, ty, nx, ny, bend, u) {
    var v = 1 - u;
    var mx = (sx + tx) / 2 + nx * bend, my = (sy + ty) / 2 + ny * bend;
    return { x: v * v * sx + 2 * v * u * mx + u * u * tx, y: v * v * sy + 2 * v * u * my + u * u * ty };
  }
  function perpOf(sx, sy, tx, ty) {
    var dx = tx - sx, dy = ty - sy, len = Math.sqrt(dx * dx + dy * dy) || 1;
    return { x: -dy / len, y: dx / len, len: len };
  }
  function drawAntState(ctx, a, now, m) {
    var r = a.size;
    if (!a.picked) {
      var p = Math.min(1, (now - a.t0) / a.d1); if (p <= 0) return;
      var u = p * 0.6 + p * p * (3 - 2 * p) * 0.4;
      var pos = bezPoint(a.sx, a.sy, a.tx, a.ty, a.nx, a.ny, a.bend, u);
      drawAnt(ctx, pos.x, pos.y, r, "#152238");
    } else {
      var p2 = Math.min(1, (now - a.tP) / a.d2);
      var u2 = 1 - Math.pow(1 - p2, 1.7);
      var pos2 = bezPoint(a.tx, a.ty, a.hx, a.hy, a.n2x, a.n2y, a.bend2, u2);
      var sc = 1 - 0.55 * p2 * p2;
      var col = D.colors[a.colorId] || { hex: "#8a95a3" };
      var bs = Math.min(22, Math.max(8, m.cell * 0.72)) * sc;
      ctx.save();
      ctx.globalAlpha = p2 > 0.72 ? Math.max(0.15, (1 - p2) / 0.28) : 1;
      roundRect(ctx, pos2.x - bs / 2, pos2.y - r * 1.6 - bs, bs, bs, Math.min(4, bs * 0.22));
      ctx.fillStyle = col.hex; ctx.fill();
      ctx.lineWidth = 1; ctx.strokeStyle = "rgba(21,34,56,.35)"; ctx.stroke();
      ctx.globalAlpha = ctx.globalAlpha * 0.32;
      roundRect(ctx, pos2.x - bs / 2 + bs * 0.16, pos2.y - r * 1.6 - bs + bs * 0.14, bs * 0.46, bs * 0.15, 2);
      ctx.fillStyle = "#fff"; ctx.fill();
      ctx.restore();
      drawAnt(ctx, pos2.x, pos2.y, r * sc, "#152238");
    }
  }
  function drawBoard(now) {
    if (!S) return;
    var ctx = canvas.getContext("2d");
    var m = metrics(), dpr = view.dpr, N = S.N;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, m.size, m.size);
    drawNest(ctx, m, now);
    var cell = m.cell, gap = Math.max(1, cell * 0.075);
    var pulse = 0.5 + 0.5 * Math.sin(now / 380);
    for (var i = 0; i < S.cells.length; i++) {
      var c = S.cells[i]; if (!c || c.removed) continue;
      var col = D.colors[c.colorId] || { hex: "#8a95a3" };
      var gx = m.pad + c.x * cell + gap / 2, gy = m.top + m.pad + c.y * cell + gap / 2, gw = cell - gap, gh = cell - gap;
      var cx = m.pad + (c.x + 0.5) * cell, cy = m.top + m.pad + (c.y + 0.5) * cell;
      var isExp = reserved[c.idx] == null && isExposedCell(c);
      if (isExp) { ctx.save(); ctx.shadowColor = "rgba(255,252,240," + (0.5 + 0.4 * pulse) + ")"; ctx.shadowBlur = cell * 0.3 + 2; }
      roundRect(ctx, cx - gw / 2, cy - gh / 2, gw, gh, Math.min(6, gw * 0.22));
      ctx.fillStyle = col.hex; ctx.fill();
      if (isExp) ctx.restore();
      ctx.globalAlpha = 0.22;
      roundRect(ctx, cx - gw / 2 + gw * 0.16, cy - gh / 2 + gh * 0.13, gw * 0.48, gh * 0.15, Math.min(3, gh * 0.075));
      ctx.fillStyle = "#ffffff"; ctx.fill();
      ctx.globalAlpha = 1;
    }
    for (var k = 0; k < flying.length; k++) drawAntState(ctx, flying[k], now, m);
  }
  function frame(ts) {
    requestAnimationFrame(frame);
    var now = (typeof ts === "number") ? ts : nowMs();
    tick(now);
    drawBoard(now);
  }

  /* ---------- 순차 개미 운반 스케줄러 ---------- */
  function pace() {
    var bigK = S ? Math.max(0, Math.min(1, (S.N - 7) / 8)) : 0;   // 7×7 → 15×15
    return { stagger: Math.round(120 - 30 * bigK), leg: Math.round(450 - 70 * bigK) };
  }
  function antSize() { return Math.max(2.6, view.size / 100); }
  function originPoint(bandIdx) {
    var cr = canvas.getBoundingClientRect();
    var el = root.querySelector('.af-slot[data-band="' + bandIdx + '"]') || root.querySelector('.af-box[data-band="' + bandIdx + '"]');
    if (el) {
      var r = el.getBoundingClientRect();
      var x = r.left + r.width / 2 - cr.left, y = r.top + r.height / 2 - cr.top;
      return { x: Math.max(14, Math.min(view.size - 14, x)), y: Math.min(view.size + 8, Math.max(14, y)) };
    }
    return { x: view.size / 2, y: view.size + 6 };
  }
  /* 노출된 같은 색 블록 중 왼쪽부터(열 x 오름차순, 동률 시 위→아래 y 오름차순) 하나 */
  function exposedTarget(bi) {
    var band = S.bands[bi], bestIdx = -1, bxx = 1e9, byy = 1e9;
    for (var i = 0; i < band.cells.length; i++) {
      var idx = band.cells[i], c = S.cells[idx];
      if (!c || c.removed || reserved[idx] != null) continue;
      if (!isExposedCell(c)) continue;
      if (c.x < bxx || (c.x === bxx && c.y < byy)) { bestIdx = idx; bxx = c.x; byy = c.y; }
    }
    return bestIdx;
  }
  function makeAnt(bi, idx, now) {
    var g = cellGeom(idx), o = originPoint(bi), hole = holePoint(), pc = pace();
    var d = perpOf(o.x, o.y, g.cx, g.cy);
    var bend = (Math.random() * 2 - 1) * Math.min(22, d.len * 0.18);
    var d2 = perpOf(g.cx, g.cy, hole.x, hole.y);
    var bend2 = (Math.random() * 2 - 1) * Math.min(24, d2.len * 0.22);
    return {
      bi: bi, idx: idx, colorId: S.bands[bi].colorId,
      t0: now, tP: 0, d1: pc.leg, d2: Math.round(pc.leg * 0.92),
      sx: o.x, sy: o.y, tx: g.cx, ty: g.cy, nx: d.x, ny: d.y, bend: bend,
      hx: hole.x, hy: hole.y, n2x: d2.x, n2y: d2.y, bend2: bend2,
      picked: false, size: antSize()
    };
  }
  function schedule(now) {
    if (!S || S.phase !== "play") return;
    for (var w = 0; w < S.waiting.length; w++) {
      var bi = S.waiting[w], band = S.bands[bi];
      if (!band || band.cleared || band.left <= 0) continue;
      var guard = 0;
      while (guard++ < 16) {
        if (nextDepart[bi] == null) nextDepart[bi] = 0;
        if (now < nextDepart[bi]) break;
        var idx = exposedTarget(bi);
        if (idx === -1) break;
        reserved[idx] = bi;
        flying.push(makeAnt(bi, idx, now));
        nextDepart[bi] = now + pace().stagger;
      }
    }
  }
  function pickBlock(a) {
    var band = S.bands[a.bi], c = S.cells[a.idx];
    if (!band || !c || c.removed) return;
    c.removed = true;
    if (band.left > 0) band.left--;
    delete reserved[a.idx];
    saveState(); render();
  }
  function finishBand(bi) {
    var band = S.bands[bi];
    if (!band || band.cleared) return;
    band.cleared = true;
    var wi = S.waiting.indexOf(bi);
    if (wi !== -1) S.waiting.splice(wi, 1);
    delete nextDepart[bi];
    sfxClear();
    saveState(); render();
  }
  function maybeFinishBand(bi) {
    var band = S.bands[bi];
    if (!band || band.cleared) return;
    if (band.left <= 0 && !bandHasFlying(bi)) finishBand(bi);
  }
  function tick(now) {
    if (!S) return;
    var i, a;
    for (i = 0; i < flying.length; i++) {
      a = flying[i];
      if (!a.picked && now - a.t0 >= a.d1) {
        a.picked = true; a.tP = a.t0 + a.d1;
        sfxPick();
        pickBlock(a);
      }
    }
    for (i = flying.length - 1; i >= 0; i--) {
      a = flying[i];
      if (a.picked && now - a.tP >= a.d2) {
        flying.splice(i, 1);
        lastNestFlash = now;
        maybeFinishBand(a.bi);
      }
    }
    if (!S || S.phase !== "play") return;
    schedule(now);
    if (S.phase === "play") checkEnd();
  }
  function checkEnd() {
    if (!S || S.phase !== "play") return;
    if (countRemoved() >= tileTotal()) {
      if (!flying.length) win();
      return;
    }
    if (S.waiting.length >= SLOTS) {
      if (flying.length) return;
      var canAct = false;
      for (var i = 0; i < S.waiting.length; i++) if (exposedTarget(S.waiting[i]) !== -1) { canAct = true; break; }
      if (!canAct) fail();
    }
  }

  /* ---------- core actions ---------- */
  function tapBox(bandIdx) {
    if (!S || S.phase !== "play") return;
    var band = S.bands[bandIdx];
    if (!band || band.cleared) return;
    if (S.waiting.indexOf(bandIdx) !== -1) { msg("이미 대기 슬롯에서 개미가 일하고 있어요."); return; }
    if (S.waiting.length >= SLOTS) { msg("대기 슬롯 " + SLOTS + "칸이 가득 찼어요."); return; }
    S.waiting.push(bandIdx);
    nextDepart[bandIdx] = 0;
    var col = D.colors[band.colorId] || { ko: "" };
    if (exposedTarget(bandIdx) !== -1) { sfxTap(); msg(col.ko + " 개미들이 한 마리씩 차례로 출발합니다!"); }
    else { sfxBlock(); msg("아직 바깥으로 드러나지 않은 색이에요. 대기 슬롯 " + S.waiting.length + "/" + SLOTS); }
    saveState(); render();
    var now = nowMs();
    schedule(now);
    checkEnd();
  }
  function doUndo() {
    if (!S || S.phase !== "play") return;
    if (S.undo <= 0) { msg("되돌리기는 레벨마다 " + BOOST_UNDO + "번 사용할 수 있어요."); return; }
    if (!S.waiting.length) { msg("돌려놓을 대기 상자가 없어요."); return; }
    var bi = S.waiting[S.waiting.length - 1], band = S.bands[bi];
    var i;
    /* 이 상자에서 출발한 개미·예약 취소 */
    for (i = flying.length - 1; i >= 0; i--) {
      if (flying[i].bi === bi) { delete reserved[flying[i].idx]; flying.splice(i, 1); }
    }
    /* 이 밴드의 블록 전부 되돌리기 */
    for (i = 0; i < band.cells.length; i++) {
      var c = S.cells[band.cells[i]];
      if (c) { c.removed = false; delete reserved[c.idx]; }
    }
    band.left = band.count; band.cleared = false;
    S.waiting.pop();
    delete nextDepart[bi];
    /* 다른 밴드의 아직 블록을 집지 않은 개미 중 목표가 더 이상 노출되지 않으면 취소 */
    for (i = flying.length - 1; i >= 0; i--) {
      var a = flying[i];
      if (a.picked) continue;
      var tc = S.cells[a.idx];
      if (!tc || tc.removed || !isExposedCell(tc) || tc.band !== a.bi) {
        delete reserved[a.idx];
        flying.splice(i, 1);
        delete nextDepart[a.bi];
      }
    }
    S.undo--;
    sfxTap();
    msg("마지막 대기 상자를 상자 줄로 되돌리고 진행 중이던 개미를 멈췄어요.");
    saveState(); render();
    var now = nowMs();
    schedule(now);
    checkEnd();
  }
  function doVacuum() {
    if (!S || S.phase !== "play") return;
    if (S.vacuum <= 0) { msg("진공은 레벨마다 " + BOOST_VAC + "번 사용할 수 있어요."); return; }
    var b = currentBand();
    if (b === -1) return;
    S.vacuum--;
    sfxTap();
    var band = S.bands[b], i;
    for (i = flying.length - 1; i >= 0; i--) {
      if (flying[i].bi === b) { delete reserved[flying[i].idx]; flying.splice(i, 1); }
    }
    for (i = 0; i < band.cells.length; i++) {
      var c = S.cells[band.cells[i]];
      if (c && !c.removed) { c.removed = true; delete reserved[c.idx]; }
    }
    band.left = 0;
    finishBand(b);
    msg("진공! 바깥 한 겹을 통째로 비웠어요.");
    tick(nowMs());
  }
  function restartSame() {
    if (!S) return;
    startLevel(S.level, S.seed);
  }

  /* ---------- LEVEL COMPLETE! 오버레이 · 자동 다음 레벨 전환 ---------- */
  var CLEAR_MS = 1800;
  var clearTimer = null, clearLeft = 0, clearAt = 0;
  function cancelClearTimer() {
    if (clearTimer) { clearTimeout(clearTimer); clearTimer = null; }
    clearLeft = 0; clearAt = 0;
  }
  function armClearTimer(ms) {
    cancelClearTimer();
    ms = Math.max(0, ms);
    clearLeft = ms; clearAt = nowMs() + ms;
    clearTimer = setTimeout(advanceFromClear, ms);
  }
  function pauseClearTimer() {
    if (!clearTimer) return;
    clearLeft = Math.max(0, clearAt - nowMs());
    clearTimeout(clearTimer); clearTimer = null;
  }
  function resumeClearTimer() {
    if (clearTimer || clearLeft <= 0 || !pendingNext || !S || S.phase !== "clear") return;
    armClearTimer(clearLeft);
  }
  function showClear(lv, nextLevel) {
    elOver.hidden = true; elOver.innerHTML = "";
    elClear.style.setProperty("--cw", (view.size || 320) + "px");
    elClear.innerHTML =
      '<span class="af-clear-stars" aria-hidden="true">✦ ✦ ✦</span>' +
      '<span class="af-clear-title">LEVEL COMPLETE!</span>' +
      '<span class="af-clear-sub">LEVEL ' + lv + '<i>→</i>LEVEL ' + nextLevel + '</span>' +
      '<span class="af-clear-bar" aria-hidden="true"><i></i></span>' +
      '<span class="af-clear-hint">TAP TO CONTINUE</span>';
    elClear.setAttribute("aria-label", "LEVEL COMPLETE! 레벨 " + lv + " 클리어. 잠시 후 레벨 " + nextLevel + "로 자동으로 넘어갑니다.");
    elClear.hidden = false;
    armClearTimer(CLEAR_MS);
  }
  function hideClear() {
    cancelClearTimer();
    elClear.hidden = true;
    elClear.innerHTML = "";
  }
  function advanceFromClear() {
    if (!S || S.phase !== "clear" || !pendingNext) { cancelClearTimer(); return; }
    var nx = pendingNext; pendingNext = null;
    hideClear();
    startLevel(nx.level, nx.seed);
  }
  function showGameOver(sub) {
    hideClear();
    elOver.style.setProperty("--cw", (view.size || 320) + "px");
    elOver.innerHTML =
      '<span class="af-over-title">Game Over</span>' +
      '<span class="af-over-sub">' + sub + '</span>' +
      '<button type="button" class="af-over-btn" id="afRetry">Retry · 다시 도전</button>';
    elOver.hidden = false;
  }
  function hideGameOver() { elOver.hidden = true; elOver.innerHTML = ""; }
  function retryAfterFail() {
    if (!S || S.phase !== "fail") return;
    var lv = S.level;
    hideGameOver();
    startLevel(lv, newSeed());
  }
  function win() {
    if (!S || S.phase !== "play") return;
    S.phase = "clear";
    resetRun();
    var lv = S.level;
    var best = loadBest();
    if (lv > best) { best = lv; saveBest(best); }
    var nextLevel = lv + 1, nextSeed = newSeed();
    persistNext(nextLevel, nextSeed);
    pendingNext = { level: nextLevel, seed: nextSeed };
    sfxWin();
    render();
    /* 기존 작은 결과 패널은 숨긴 채 리더보드 자동 등록 호스트로만 사용 */
    elResult.hidden = true;
    elResult.innerHTML = "";
    var host = document.createElement("div");
    host.hidden = true;
    elResult.appendChild(host);
    if (window.PGLeaderboard) { try { window.PGLeaderboard.attach(host, "ant_flow", lv, "레벨 " + lv + " 클리어"); } catch (e) {} }
    showClear(lv, nextLevel);
  }
  function fail() {
    if (!S || S.phase !== "play") return;
    S.phase = "fail";
    resetRun();
    sfxFail();
    render();
    elResult.hidden = true;
    elResult.innerHTML = "";
    showGameOver("대기 슬롯 <b>" + SLOTS + "칸</b>이 모두 막혀 더 이상 나갈 개미가 없어요. 지금 빛나는 색부터 탭해야 합니다.");
  }

  /* ---------- render ---------- */
  function render() {
    if (!S) return;
    elLevel.textContent = String(S.level);
    elBest.textContent = String(loadBest());
    var total = tileTotal(), left = total - countRemoved();
    elLeft.textContent = String(left); elTotal.textContent = String(total);
    elSlotN.textContent = S.waiting.length + "/" + SLOTS;
    var bh = "";
    for (var i = 0; i < S.displayOrder.length; i++) {
      var bi = S.displayOrder[i], b = S.bands[bi], col = D.colors[b.colorId] || { ko: "", hex: "#888" };
      if (b.cleared) {
        bh += '<div class="af-box is-done" data-band="' + bi + '" aria-label="' + esc(col.ko) + ' 상자 · 나르기 완료"><span class="af-dot" style="background:' + col.hex + '"></span><span class="af-bn">' + esc(col.ko) + '</span><span class="af-bc">✓</span></div>';
      } else if (S.waiting.indexOf(bi) !== -1) {
        bh += '<div class="af-box is-waiting" data-band="' + bi + '" aria-label="' + esc(col.ko) + ' 상자 · 대기 슬롯에서 개미 출발"><span class="af-dot" style="background:' + col.hex + '"></span><span class="af-bn">' + esc(col.ko) + '</span><span class="af-bc">🐜 ' + b.left + '</span></div>';
      } else {
        bh += '<button type="button" class="af-box" data-band="' + bi + '" aria-label="' + esc(col.ko) + ' 개미 상자, 개미 ' + b.left + '마리"><span class="af-dot" style="background:' + col.hex + '"></span><span class="af-bn">' + esc(col.ko) + '</span><span class="af-bc">🐜 ' + b.left + '</span></button>';
      }
    }
    elBoxes.innerHTML = bh;
    var sh = "";
    for (var s = 0; s < SLOTS; s++) {
      if (s < S.waiting.length) {
        var wi = S.waiting[s], wb = S.bands[wi], wc = D.colors[wb.colorId] || { ko: "", hex: "#888" };
        sh += '<div class="af-slot is-filled" data-band="' + wi + '" role="listitem" aria-label="' + esc(wc.ko) + ' 상자 · 남은 개미 ' + wb.left + '마리"><span class="af-dot" style="background:' + wc.hex + '"></span><span class="af-bn">' + esc(wc.ko) + '</span><span class="af-bc">' + (wb.left > 0 ? '🐜 ' + wb.left : '✓') + '</span></div>';
      } else {
        sh += '<div class="af-slot" role="listitem" aria-label="빈 대기 슬롯"><span class="af-empty">대기</span></div>';
      }
    }
    elSlots.innerHTML = sh;
    elUndoN.textContent = String(S.undo);
    elVacN.textContent = String(S.vacuum);
    elUndo.disabled = S.undo <= 0 || S.phase !== "play";
    elVac.disabled = S.vacuum <= 0 || S.phase !== "play";
    canvas.setAttribute("aria-label", "레벨 " + S.level + " 픽셀 보드, 남은 픽셀 " + left + "개");
  }

  /* ---------- lifecycle ---------- */
  function startLevel(level, seed) {
    resetRun();
    hideClear(); hideGameOver();
    pendingNext = null;
    elResult.hidden = true; elResult.innerHTML = "";
    var board = buildBoard(level, seed);
    for (var i = 0; i < board.bands.length; i++) board.bands[i].left = board.bands[i].count;
    S = {
      level: level, seed: seed, N: board.N, cells: board.cells, bands: board.bands,
      displayOrder: board.displayOrder, waiting: [], undo: BOOST_UNDO, vacuum: BOOST_VAC, phase: "play"
    };
    resizeCanvas();
    render();
    saveState();
    msg("레벨 " + level + " · 빛나는 바깥 픽셀의 색 상자를 탭하면 개미가 한 마리씩 나릅니다.");
  }
  function restoreOrStart() {
    var sv = loadJSON(D.saveKey);
    if (sv && (sv.v === 1 || sv.v === 2) && sv.level >= 1 && sv.seed != null) {
      try {
        var board = buildBoard(sv.level, sv.seed);
        var K = board.bands.length, nCells = board.cells.length;
        var removedSet = {}, ok = true, i;
        if (sv.v === 2) {
          if (!Array.isArray(sv.removed)) ok = false;
          else for (i = 0; i < sv.removed.length; i++) {
            var ri = sv.removed[i];
            if (typeof ri !== "number" || ri < 0 || ri >= nCells || !board.cells[ri] || Math.floor(ri) !== ri) { ok = false; break; }
            removedSet[ri] = 1;
          }
        } else {
          var clr = Array.isArray(sv.cleared) ? sv.cleared : [];
          for (i = 0; i < board.cells.length; i++) { var cc0 = board.cells[i]; if (cc0 && clr.indexOf(cc0.band) !== -1) removedSet[i] = 1; }
        }
        if (ok) {
          var cells = board.cells.map(function (c) { return c ? { idx: c.idx, x: c.x, y: c.y, depth: c.depth, band: c.band, colorId: c.colorId, removed: !!removedSet[c.idx] } : null; });
          var bands = board.bands.map(function (b) {
            var lft = 0;
            for (var j = 0; j < b.cells.length; j++) if (!removedSet[b.cells[j]]) lft++;
            b.count = b.cells.length; b.left = lft; b.cleared = lft === 0;
            return b;
          });
          var waiting = Array.isArray(sv.waiting) ? sv.waiting.filter(function (bi) { return typeof bi === "number" && bi >= 0 && bi < K && Math.floor(bi) === bi && !bands[bi].cleared; }) : [];
          waiting = waiting.filter(function (v, idx, arr) { return arr.indexOf(v) === idx; });
          if (waiting.length <= SLOTS) {
            S = {
              level: sv.level, seed: sv.seed, N: board.N, cells: cells, bands: bands, displayOrder: board.displayOrder,
              waiting: waiting,
              undo: Math.max(0, Math.min(BOOST_UNDO, Number(sv.undo) || 0)),
              vacuum: Math.max(0, Math.min(BOOST_VAC, Number(sv.vacuum) || 0)), phase: "play"
            };
            resetRun();
            hideClear(); hideGameOver(); pendingNext = null;
            resizeCanvas(); render();
            msg("이어서 진행 · 레벨 " + S.level + " · 남은 픽셀 " + (tileTotal() - countRemoved()) + "개");
            tick(nowMs());
            return;
          }
        }
      } catch (e) {}
    }
    startLevel(Math.max(1, loadBest() + 1), newSeed());
  }

  /* ---------- events ---------- */
  elBoxes.addEventListener("click", function (ev) {
    var btn = ev.target.closest ? ev.target.closest(".af-box") : null;
    if (!btn || btn.classList.contains("is-done") || btn.classList.contains("is-waiting")) return;
    tapBox(parseInt(btn.getAttribute("data-band"), 10));
  });
  elUndo.addEventListener("click", doUndo);
  elVac.addEventListener("click", doVacuum);
  document.getElementById("afRestart").addEventListener("click", restartSame);
  elClear.addEventListener("click", advanceFromClear);
  window.addEventListener("pagehide", pauseClearTimer);
  window.addEventListener("beforeunload", cancelClearTimer);
  window.addEventListener("pageshow", function (e) { if (e.persisted) resumeClearTimer(); });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) pauseClearTimer(); else resumeClearTimer();
  });
  elSound.addEventListener("click", function () {
    soundOn = !soundOn;
    try { localStorage.setItem(D.soundKey, soundOn ? "1" : "0"); } catch (e) {}
    elSound.textContent = soundOn ? "🔊 소리" : "🔇 소리 꺼짐";
    elSound.setAttribute("aria-pressed", soundOn ? "true" : "false");
    if (soundOn) sfxTap();
  });
  if (!soundOn) { elSound.textContent = "🔇 소리 꺼짐"; elSound.setAttribute("aria-pressed", "false"); }
  window.addEventListener("resize", function () { if (S) { resizeCanvas(); } });

  /* QA / test hook (read-only board builder + state accessor) */
  window.PG_ANT_FLOW_ENGINE = {
    buildBoard: buildBoard,
    levelRule: function (level) { return Math.min(7 + 2 * Math.floor((level - 1) / 2), 15); },
    colorCount: function (level) { return Math.min(3 + Math.floor((level - 1) / 2), 8); },
    getState: function () { return S; },
    currentBand: currentBand,
    isExposedCell: isExposedCell,
    exposedTarget: exposedTarget,
    flyingCount: function () { return flying.length; },
    holePoint: holePoint
  };

  restoreOrStart();
  requestAnimationFrame(frame);
})();
