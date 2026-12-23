/* 팔레트 : PLAYGROUND — NO.24 개미 픽셀 플로우 engine (window.PG_ANT_FLOW)
 * 무한 스테이지 · 바깥 테두리(노출 픽셀)부터 같은 색 개미가 한 겹씩 제거 · 대기 슬롯 5칸 · 진공/되돌리기
 * 생성: 실루엣(과일·동물·음식·기하 대칭) 절차 생성 → 바깥으로부터의 깊이(depth) BFS → 깊이 밴드 = 색 한 겹.
 *      밴드마다 색이 하나뿐이라, 가장 바깥의 남은 밴드가 항상 유일하게 노출된 색이고 클리어 불가 판이 생기지 않는다.
 *      상자 색·개미 수 = 그 색 픽셀 수와 정확히 일치. localStorage 최고 기록·이어하기 저장. */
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
  try { var sv = localStorage.getItem(D.soundKey); if (sv === "0") soundOn = false; } catch (e) {}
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
    '<div class="af-row"><span class="af-label">개미 상자 <small>탭해서 슬롯으로</small></span><div class="af-boxes" id="afBoxes"></div></div>' +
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

  /* ---------- state ---------- */
  var S = null;
  var anim = null;        // { ants:[], eraseUntil:{}, endAt, done }
  var animating = false;
  var pendingNext = null;
  var view = { size: 320, dpr: 1 };

  function msg(t) { if (elMsg) elMsg.textContent = t || ""; }
  function tileTotal() { if (!S) return 0; var n = 0; for (var i = 0; i < S.bands.length; i++) n += S.bands[i].count; return n; }
  function countRemoved() { if (!S) return 0; var n = 0; for (var i = 0; i < S.bands.length; i++) if (S.bands[i].cleared) n += S.bands[i].count; return n; }
  function currentBand() { for (var i = 0; i < S.bands.length; i++) if (!S.bands[i].cleared) return i; return -1; }
  function saveState() {
    if (!S) return;
    var cleared = [];
    for (var i = 0; i < S.bands.length; i++) if (S.bands[i].cleared) cleared.push(i);
    saveJSON(D.saveKey, { v: 1, level: S.level, seed: S.seed, cleared: cleared, waiting: S.waiting.slice(), undo: S.undo, vacuum: S.vacuum });
  }
  function persistNext(level, seed) {
    saveJSON(D.saveKey, { v: 1, level: level, seed: seed, cleared: [], waiting: [], undo: BOOST_UNDO, vacuum: BOOST_VAC });
  }

  /* ---------- canvas ---------- */
  function resizeCanvas() {
    var wrap = document.getElementById("afCanvasWrap");
    var w = wrap ? wrap.clientWidth : 320;
    if (!w || w < 40) w = 320;
    w = Math.min(w, 430);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.style.width = w + "px"; canvas.style.height = w + "px";
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(w * dpr);
    view.size = w; view.dpr = dpr;
  }
  function padOf(size) { return Math.max(6, size * 0.025); }
  function cellGeom(idx) {
    var size = view.size, pad = padOf(size), cell = (size - pad * 2) / S.N;
    var x = idx % S.N, y = Math.floor(idx / S.N);
    return { cx: pad + (x + 0.5) * cell, cy: pad + (y + 0.5) * cell, w: cell, h: cell };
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
  function drawBoard(now) {
    if (!S) return;
    var ctx = canvas.getContext("2d");
    var size = view.size, dpr = view.dpr, N = S.N;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    var pad = padOf(size), cell = (size - pad * 2) / N;
    var gap = Math.max(1, cell * 0.075);
    var activeBand = S.phase === "play" ? currentBand() : -1;
    var pulse = 0.5 + 0.5 * Math.sin(now / 380);
    var erase = anim ? anim.eraseUntil : null;
    for (var i = 0; i < S.cells.length; i++) {
      var c = S.cells[i]; if (!c) continue;
      var hidden = c.removed, pop = 0, alpha = 1, scale = 1;
      if (hidden) {
        if (erase && erase[i] != null) {
          var at = erase[i];
          if (now < at) hidden = false;
          else if (now < at + 170) { hidden = false; pop = (now - at) / 170; alpha = 1 - pop; scale = 1 - 0.35 * pop; }
        }
        if (hidden) continue;
      }
      var col = D.colors[c.colorId] || { hex: "#8a95a3" };
      var gx = pad + c.x * cell + gap / 2, gy = pad + c.y * cell + gap / 2, gw = cell - gap, gh = cell - gap;
      var cx = pad + (c.x + 0.5) * cell, cy = pad + (c.y + 0.5) * cell;
      var ww = gw * scale, hh = gh * scale;
      ctx.globalAlpha = alpha;
      var isExp = activeBand !== -1 && c.band === activeBand && !c.removed && isExposedCell(c);
      if (isExp) { ctx.save(); ctx.shadowColor = "rgba(255,252,240," + (0.55 + 0.4 * pulse) + ")"; ctx.shadowBlur = cell * 0.32 + 2; }
      roundRect(ctx, cx - ww / 2, cy - hh / 2, ww, hh, Math.min(6, ww * 0.22));
      ctx.fillStyle = col.hex; ctx.fill();
      if (isExp) ctx.restore();
      ctx.globalAlpha = alpha * 0.22;
      roundRect(ctx, cx - ww / 2 + ww * 0.16, cy - hh / 2 + hh * 0.13, ww * 0.48, hh * 0.15, Math.min(3, hh * 0.075));
      ctx.fillStyle = "#ffffff"; ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (anim) {
      for (var k = 0; k < anim.ants.length; k++) {
        var a = anim.ants[k];
        if (now < a.t0) continue;
        var p = (now - a.t0) / a.dur; if (p > 1) p = 1;
        var e = 1 - Math.pow(1 - p, 2), u = 1 - e;
        var mx = (a.sx + a.tx) / 2 + a.nx * a.bend, my = (a.sy + a.ty) / 2 + a.ny * a.bend;
        var ax = u * u * a.sx + 2 * u * e * mx + e * e * a.tx;
        var ay = u * u * a.sy + 2 * u * e * my + e * e * a.ty;
        drawAnt(ctx, ax, ay, a.size, a.color);
      }
    }
  }
  function frame(ts) {
    requestAnimationFrame(frame);
    var now = (typeof ts === "number") ? ts : nowMs();
    drawBoard(now);
    if (anim && now >= anim.endAt) {
      var done = anim.done; anim = null;
      if (done) done();
    }
  }

  /* ---------- animation ---------- */
  function originPoint(bandIdx) {
    var cr = canvas.getBoundingClientRect();
    var el = root.querySelector('.af-box[data-band="' + bandIdx + '"]') || root.querySelector('.af-slot[data-band="' + bandIdx + '"]');
    if (el) {
      var r = el.getBoundingClientRect();
      var x = r.left + r.width / 2 - cr.left, y = r.top + r.height / 2 - cr.top;
      return { x: Math.max(12, Math.min(view.size - 12, x)), y: Math.max(8, Math.min(view.size - 8, y)) };
    }
    return { x: view.size / 2, y: view.size - 8 };
  }
  function startBandAnim(band, done) {
    var now = nowMs();
    var cells = band.cells.slice().sort(function (a, b) {
      return (S.cells[a].depth - S.cells[b].depth) || (S.cells[a].y - S.cells[b].y) || (S.cells[a].x - S.cells[b].x);
    });
    var origin = originPoint(band.band);
    var n = cells.length;
    var stagger = Math.max(3, Math.min(20, 300 / Math.max(1, n)));
    var dur = 290;
    var eraseUntil = {}, ants = [];
    var col = D.colors[band.colorId] || { hex: "#152238" };
    var antSize = Math.max(2.2, view.size / 105);
    for (var i = 0; i < n; i++) {
      var idx = cells[i], g = cellGeom(idx);
      var t0 = now + i * stagger + Math.random() * 18;
      var ex = origin.x + (Math.random() * 18 - 9), ey = origin.y + (Math.random() * 10 - 5);
      var dx = g.cx - ex, dy = g.cy - ey, len = Math.sqrt(dx * dx + dy * dy) || 1;
      var bend = (Math.random() * 2 - 1) * Math.min(26, len * 0.22);
      ants.push({ t0: t0, dur: dur, sx: ex, sy: ey, tx: g.cx, ty: g.cy, nx: -dy / len, ny: dx / len, bend: bend, size: antSize, color: col.hex });
      eraseUntil[idx] = t0 + dur;
    }
    anim = { ants: ants, eraseUntil: eraseUntil, endAt: now + (n - 1) * stagger + dur + 170, done: done };
  }

  /* ---------- core actions ---------- */
  function activateBand(bandIdx, done) {
    var band = S.bands[bandIdx];
    band.cleared = true;
    for (var i = 0; i < band.cells.length; i++) S.cells[band.cells[i]].removed = true;
    var wi = S.waiting.indexOf(bandIdx);
    if (wi !== -1) S.waiting.splice(wi, 1);
    sfxClear();
    saveState();
    render();
    startBandAnim(band, function () {
      var next = currentBand();
      if (next !== -1 && S.waiting.indexOf(next) !== -1) {
        msg("대기 중이던 " + esc((D.colors[S.bands[next].colorId] || {}).ko || "") + " 개미들이 달려 나갑니다!");
        activateBand(next, done);
      } else {
        if (done) done();
      }
    });
  }
  function finalizeAfterAction() {
    animating = false;
    if (!S) return;
    var b = currentBand();
    if (b === -1) { win(); return; }
    if (S.waiting.length >= SLOTS) { fail(); return; }
    saveState(); render();
  }
  function tapBox(bandIdx) {
    if (!S || S.phase !== "play" || animating) return;
    var band = S.bands[bandIdx];
    if (!band || band.cleared) return;
    if (S.waiting.indexOf(bandIdx) !== -1) { msg("이미 대기 슬롯에 있는 상자예요."); return; }
    if (S.waiting.length >= SLOTS) return;
    if (bandIdx === currentBand()) {
      S.waiting.push(bandIdx);
      sfxTap();
      animating = true;
      render();
      activateBand(bandIdx, finalizeAfterAction);
    } else {
      S.waiting.push(bandIdx);
      sfxBlock();
      msg("아직 바깥으로 드러나지 않은 색이에요. 대기 슬롯 " + S.waiting.length + "/" + SLOTS);
      saveState(); render();
      if (S.waiting.length >= SLOTS) { fail(); }
    }
  }
  function win() {
    S.phase = "clear";
    var lv = S.level;
    var best = loadBest();
    if (lv > best) { best = lv; saveBest(best); }
    var nextLevel = lv + 1, nextSeed = newSeed();
    persistNext(nextLevel, nextSeed);
    pendingNext = { level: nextLevel, seed: nextSeed };
    sfxWin();
    render();
    elResult.hidden = false;
    elResult.innerHTML =
      '<div class="af-result-card">' +
        '<div class="af-r-k">LEVEL CLEAR ✦</div>' +
        '<h3>레벨 ' + lv + ' 클리어!</h3>' +
        '<p>픽셀 ' + tileTotal() + '개를 모두 나랐어요. 최고 클리어 레벨은 <b>' + best + '</b>입니다. 다음 레벨은 보드와 색이 더 깊어집니다.</p>' +
        '<div class="af-r-actions">' +
          '<button type="button" class="btn btn-primary btn-sm" id="afNext">다음 레벨 ' + nextLevel + ' →</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="afReplay">이 판 다시</button>' +
        '</div>' +
      '</div>';
    document.getElementById("afNext").addEventListener("click", function () {
      elResult.hidden = true;
      startLevel(pendingNext.level, pendingNext.seed);
    });
    document.getElementById("afReplay").addEventListener("click", function () {
      elResult.hidden = true;
      startLevel(lv, S.seed);
    });
    if (window.PGLeaderboard) { try { window.PGLeaderboard.attach(elResult, "ant_flow", lv, "레벨 " + lv + " 클리어"); } catch (e) {} }
  }
  function fail() {
    if (!S || S.phase !== "play") return;
    S.phase = "fail";
    animating = false;
    sfxFail();
    render();
    elResult.hidden = false;
    elResult.innerHTML =
      '<div class="af-result-card is-fail">' +
        '<div class="af-r-k">SLOTS FULL</div>' +
        '<h3>대기 슬롯 5칸이 가득 찼어요</h3>' +
        '<p>아직 바깥으로 나오지 않은 색의 상자가 슬롯을 모두 막았어요. 바깥 테두리에서 빛나는 색부터 골라야 개미들이 일할 수 있습니다.</p>' +
        '<div class="af-r-actions">' +
          '<button type="button" class="btn btn-primary btn-sm" id="afRetry">레벨 ' + S.level + ' 다시 도전</button>' +
        '</div>' +
      '</div>';
    document.getElementById("afRetry").addEventListener("click", function () {
      elResult.hidden = true;
      startLevel(S.level, newSeed());
    });
  }
  function doUndo() {
    if (!S || S.phase !== "play" || animating) return;
    if (S.undo <= 0) { msg("되돌리기는 레벨마다 " + BOOST_UNDO + "번 사용할 수 있어요."); return; }
    if (!S.waiting.length) { msg("돌려놓을 대기 상자가 없어요."); return; }
    S.waiting.pop(); S.undo--;
    sfxTap();
    msg("대기 슬롯의 마지막 상자를 상자 줄로 되돌렸어요.");
    saveState(); render();
  }
  function doVacuum() {
    if (!S || S.phase !== "play" || animating) return;
    if (S.vacuum <= 0) { msg("진공은 레벨마다 " + BOOST_VAC + "번 사용할 수 있어요."); return; }
    var b = currentBand();
    if (b === -1) return;
    S.vacuum--;
    sfxTap();
    animating = true;
    msg("진공! 바깥 한 겹을 통째로 비웠어요.");
    render();
    activateBand(b, finalizeAfterAction);
  }
  function restartSame() {
    if (!S) return;
    elResult.hidden = true;
    startLevel(S.level, S.seed);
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
        bh += '<div class="af-box is-waiting" data-band="' + bi + '" aria-label="' + esc(col.ko) + ' 상자 · 대기 중"><span class="af-dot" style="background:' + col.hex + '"></span><span class="af-bn">' + esc(col.ko) + '</span><span class="af-bc">대기</span></div>';
      } else {
        bh += '<button type="button" class="af-box" data-band="' + bi + '" aria-label="' + esc(col.ko) + ' 개미 상자, 개미 ' + b.count + '마리"><span class="af-dot" style="background:' + col.hex + '"></span><span class="af-bn">' + esc(col.ko) + '</span><span class="af-bc">🐜 ' + b.count + '</span></button>';
      }
    }
    elBoxes.innerHTML = bh;
    var sh = "";
    for (var s = 0; s < SLOTS; s++) {
      if (s < S.waiting.length) {
        var wi = S.waiting[s], wb = S.bands[wi], wc = D.colors[wb.colorId] || { ko: "", hex: "#888" };
        sh += '<div class="af-slot is-filled" data-band="' + wi + '" role="listitem" aria-label="' + esc(wc.ko) + ' 상자 대기 중"><span class="af-dot" style="background:' + wc.hex + '"></span><span class="af-bn">' + esc(wc.ko) + '</span><span class="af-bc">🐜 ' + wb.count + '</span></div>';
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
    animating = false; anim = null; elResult.hidden = true;
    var board = buildBoard(level, seed);
    S = {
      level: level, seed: seed, N: board.N, cells: board.cells, bands: board.bands,
      displayOrder: board.displayOrder, waiting: [], undo: BOOST_UNDO, vacuum: BOOST_VAC, phase: "play"
    };
    saveState();
    resizeCanvas();
    render();
    msg("레벨 " + level + " · 바깥 테두리에서 빛나는 색의 개미 상자를 탭하세요.");
  }
  function restoreOrStart() {
    var sv = loadJSON(D.saveKey);
    if (sv && sv.v === 1 && sv.level >= 1 && sv.seed != null) {
      try {
        var board = buildBoard(sv.level, sv.seed);
        var K = board.bands.length;
        var cleared = Array.isArray(sv.cleared) ? sv.cleared.filter(function (i) { return i >= 0 && i < K && Math.floor(i) === i; }) : [];
        // cleared must be a prefix 0..k-1 (bands always clear in depth order)
        var isPrefix = true;
        for (var i = 0; i < cleared.length; i++) if (cleared.indexOf(i) === -1) { isPrefix = false; break; }
        var waiting = Array.isArray(sv.waiting) ? sv.waiting.filter(function (i) { return i >= 0 && i < K && cleared.indexOf(i) === -1 && Math.floor(i) === i; }) : [];
        waiting = waiting.filter(function (v, idx, arr) { return arr.indexOf(v) === idx; });
        if (isPrefix && cleared.length < K && waiting.length < SLOTS) {
          var cells = board.cells.map(function (c) { return c ? { idx: c.idx, x: c.x, y: c.y, depth: c.depth, band: c.band, colorId: c.colorId, removed: c.removed } : null; });
          var bands = board.bands.map(function (b, bi) { b.cleared = cleared.indexOf(bi) !== -1; return b; });
          for (var ci = 0; ci < cells.length; ci++) if (cells[ci] && cleared.indexOf(cells[ci].band) !== -1) cells[ci].removed = true;
          S = {
            level: sv.level, seed: sv.seed, N: board.N, cells: cells, bands: bands, displayOrder: board.displayOrder,
            waiting: waiting, undo: Math.max(0, Math.min(BOOST_UNDO, Number(sv.undo) || 0)),
            vacuum: Math.max(0, Math.min(BOOST_VAC, Number(sv.vacuum) || 0)), phase: "play"
          };
          animating = false; anim = null; elResult.hidden = true;
          resizeCanvas(); render();
          msg("이어서 진행 · 레벨 " + S.level + " · 대기 슬롯 " + waiting.length + "/" + SLOTS);
          return;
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
    isExposedCell: isExposedCell
  };

  restoreOrStart();
  requestAnimationFrame(frame);
})();
