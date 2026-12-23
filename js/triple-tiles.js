/* 팔레트 : PLAYGROUND — NO.25 트리플 타일 스택 engine (window.PG_TRIPLE_TILES)
 * 무한 스테이지 · 여러 층 타일 더미 · 가려지지 않은 맨 위 타일만 탭 · 슬롯 7칸에 같은 문양 3개 → 즉시 제거
 * 생성: 역생성(insertion 순서의 역순 = 해법 순서). 삽입한 타일은 항상 그 칸의 맨 위에 놓이므로,
 *      역순으로 집으면 어떤 타일도 가려지지 않고, 같은 문양 3개가 연속 삽입돼 해법대로만 풀어도 슬롯 최대 3칸이다.
 *      타일 총수는 항상 3의 배수. localStorage 최고 기록·이어하기 저장. 부스터: 되돌리기·빼기(3칸)·섞기 각 1회. */
(function () {
  "use strict";
  var root = document.getElementById("tripleApp");
  if (!root) return;
  var D = window.PG_TRIPLE_TILES;
  if (!D) return;
  var SLOT = D.slotSize || 7;
  var TEMP = D.tempSize || 3;
  var SYM = D.symbols || [];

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
  function rngFor(level, seed) { return mulberry32((hashStr("tt:" + level + ":" + seed) + (Number(seed) >>> 0)) >>> 0); }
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
  function symById(id) { for (var i = 0; i < SYM.length; i++) if (SYM[i].id === id) return SYM[i]; return null; }
  function clampInt(v, lo, hi) { v = parseInt(v, 10); if (isNaN(v)) v = lo; return Math.max(lo, Math.min(hi, v)); }

  /* ---------- difficulty curve ---------- */
  function levelConfig(L) {
    var groups = Math.min(3 + L, 16);                    // 3타일 묶음 수 (총 타일 = groups×3 → 항상 3의 배수)
    var symCount = Math.min(2 + Math.floor((L + 1) / 2), 8);
    var cols, rows;
    if (L <= 1) { cols = 3; rows = 3; }
    else if (L <= 2) { cols = 4; rows = 3; }
    else if (L <= 4) { cols = 4; rows = 4; }
    else if (L <= 6) { cols = 5; rows = 4; }
    else if (L <= 8) { cols = 5; rows = 5; }
    else { cols = 6; rows = 5; }
    var maxLayers = Math.min(2 + Math.floor(L / 2), 5);
    return {
      level: L, groups: groups, tiles: groups * 3, symbols: symCount,
      cols: cols, rows: rows, maxLayers: maxLayers,
      bias: Math.min(0.62, 0.34 + L * 0.03)
    };
  }

  /* ---------- reverse generation (guaranteed solvable) ---------- */
  function generate(L, seed) {
    var cfg = levelConfig(L);
    var rng = rngFor(L, seed);
    var syms = [];
    for (var i = 0; i < cfg.symbols && i < SYM.length; i++) syms.push(SYM[i].id);
    var gs = syms.slice();
    while (gs.length < cfg.groups) gs.push(syms[Math.floor(rng() * syms.length)]);
    shuffle(gs, rng);
    var cellList = [];
    for (var r = 0; r < cfg.rows; r++) for (var c = 0; c < cfg.cols; c++) cellList.push({ r: r, c: c, stack: [] });
    var tiles = [], ins = 0;
    for (var gi = 0; gi < gs.length; gi++) {
      var sym = gs[gi];
      for (var k = 0; k < 3; k++) {
        var avail = cellList.filter(function (cl) { return cl.stack.length < cfg.maxLayers; });
        var occupied = avail.filter(function (cl) { return cl.stack.length > 0; });
        var pool = (occupied.length && rng() < cfg.bias) ? occupied : avail;
        var pick = pool[Math.floor(rng() * pool.length)];
        var layer = pick.stack.length;
        var t = { id: tiles.length, sym: sym, r: pick.r, c: pick.c, layer: layer, ins: ins++, removed: false };
        pick.stack.push(t);
        tiles.push(t);
      }
    }
    return { cfg: cfg, tiles: tiles, seed: seed, level: L };
  }

  /* ---------- audio ---------- */
  var audioCtx = null, soundOn = true;
  try { var snd = localStorage.getItem(D.soundKey); if (snd === "0") soundOn = false; } catch (e) {}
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
  function sfxTap() { tone(600, 0.06, "triangle", 0.055, 0); }
  function sfxBlock() { tone(190, 0.12, "sawtooth", 0.035, 0); }
  function sfxMatch() { tone(660, 0.08, "sine", 0.055, 0); tone(880, 0.12, "sine", 0.06, 0.07); }
  function sfxWin() { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.16, "sine", 0.06, i * 0.09); }); }
  function sfxFail() { tone(330, 0.16, "triangle", 0.05, 0); tone(247, 0.24, "triangle", 0.05, 0.14); }

  /* ---------- DOM scaffold ---------- */
  root.innerHTML =
    '<div class="af-top">' +
      '<div><span class="af-kicker">TRIPLE TILE STACK · NO.25</span><h3 class="af-head">스테이지 <b id="ttLevel">1</b> <small>무한 스테이지</small></h3></div>' +
      '<div class="af-pills"><span class="af-pill">최고 클리어 <b id="ttBest">0</b></span><button type="button" class="af-snd" id="ttSound" aria-pressed="true">🔊 소리</button></div>' +
    '</div>' +
    '<div class="af-stage">' +
      '<div class="tt-board-wrap" id="ttBoardWrap"><div class="tt-board" id="ttBoard" role="group" aria-label="겹쳐진 타일 더미"></div></div>' +
      '<p class="af-msg" id="ttMsg" role="status" aria-live="polite"></p>' +
    '</div>' +
    '<div class="tt-stats"><span>남은 타일 <b id="ttRemain">0</b> / <b id="ttTotal">0</b></span><span class="af-legend">밝은 맨 위 타일만 고를 수 있어요</span></div>' +
    '<div class="tt-tray-row"><span class="af-label">임시 보관 <small id="ttTempN">0/3</small></span><div class="tt-temp" id="ttTemp" aria-label="임시 보관 3칸"></div></div>' +
    '<div class="tt-tray-row"><span class="af-label">대기 슬롯 <small id="ttSlotN">0/7</small> <small>같은 문양 3개 = 제거</small></span><div class="tt-slots" id="ttSlots" role="list"></div></div>' +
    '<div class="af-boosters">' +
      '<button type="button" class="btn btn-ghost btn-sm" id="ttUndo">↩ 되돌리기 <b id="ttUndoN">1</b></button>' +
      '<button type="button" class="btn btn-ghost btn-sm" id="ttPick">🧺 빼기 <b id="ttPickN">1</b></button>' +
      '<button type="button" class="btn btn-ghost btn-sm" id="ttShuffle">🔀 섞기 <b id="ttShuffleN">1</b></button>' +
      '<button type="button" class="btn btn-ghost btn-sm" id="ttRestart">↺ 다시 시작</button>' +
    '</div>' +
    '<div class="af-result" id="ttResult" hidden></div>';

  var elLevel = document.getElementById("ttLevel");
  var elBest = document.getElementById("ttBest");
  var elRemain = document.getElementById("ttRemain");
  var elTotal = document.getElementById("ttTotal");
  var elBoard = document.getElementById("ttBoard");
  var elBoardWrap = document.getElementById("ttBoardWrap");
  var elMsg = document.getElementById("ttMsg");
  var elTemp = document.getElementById("ttTemp");
  var elSlots = document.getElementById("ttSlots");
  var elTempN = document.getElementById("ttTempN");
  var elSlotN = document.getElementById("ttSlotN");
  var elUndo = document.getElementById("ttUndo");
  var elPick = document.getElementById("ttPick");
  var elShuffle = document.getElementById("ttShuffle");
  var elUndoN = document.getElementById("ttUndoN");
  var elPickN = document.getElementById("ttPickN");
  var elShuffleN = document.getElementById("ttShuffleN");
  var elSound = document.getElementById("ttSound");
  var elResult = document.getElementById("ttResult");

  /* ---------- LEVEL COMPLETE! 중앙 오버레이 ---------- */
  var elClear = document.createElement("button");
  elClear.type = "button"; elClear.id = "ttClear"; elClear.className = "af-clear"; elClear.hidden = true;
  elClear.setAttribute("aria-live", "assertive");
  elBoardWrap.appendChild(elClear);
  var elOver = document.createElement("div");
  elOver.id = "ttOver"; elOver.className = "af-over"; elOver.hidden = true;
  elOver.setAttribute("role", "dialog"); elOver.setAttribute("aria-modal", "false");
  elBoardWrap.appendChild(elOver);
  elOver.addEventListener("click", function (ev) {
    var b = ev.target.closest ? ev.target.closest(".af-over-btn") : null;
    if (b) retryAfterFail();
  });

  /* ---------- state ---------- */
  var S = null;
  var BOOST = D.boosters || { undo: 1, pickout: 1, shuffle: 1 };
  var pendingNext = null;

  function msg(t) { if (elMsg) elMsg.textContent = t || ""; }
  function tileOf(id) { if (!S) return null; for (var i = 0; i < S.tiles.length; i++) if (S.tiles[i].id === id) return S.tiles[i]; return null; }
  function isAccessible(tile) {
    for (var i = 0; i < S.tiles.length; i++) {
      var o = S.tiles[i];
      if (o.removed || o === tile) continue;
      if (o.r === tile.r && o.c === tile.c && o.layer > tile.layer) return false;
    }
    return true;
  }
  function remainingCount() { var n = 0; for (var i = 0; i < S.tiles.length; i++) if (!S.tiles[i].removed) n++; return n; }
  function saveState() {
    if (!S) return;
    saveJSON(D.saveKey, {
      v: 2, level: S.level, seed: S.seed,
      tiles: S.tiles.map(function (t) { return { id: t.id, sym: t.sym, r: t.r, c: t.c, layer: t.layer, ins: t.ins, removed: !!t.removed }; }),
      slot: S.slot.slice(), temp: S.temp.slice(), lastAdded: S.lastAdded,
      undo: S.undo, pickout: S.pickout, shuffle: S.shuffle, pickUsed: !!S.pickUsed, matched: S.matched
    });
  }
  function persistFresh(level, seed) {
    var g = generate(level, seed);
    saveJSON(D.saveKey, {
      v: 2, level: level, seed: seed,
      tiles: g.tiles.map(function (t) { return { id: t.id, sym: t.sym, r: t.r, c: t.c, layer: t.layer, ins: t.ins, removed: false }; }),
      slot: [], temp: [], lastAdded: null,
      undo: BOOST.undo, pickout: BOOST.pickout, shuffle: BOOST.shuffle, pickUsed: false, matched: 0
    });
  }

  /* ---------- layout ---------- */
  function boardLayout() {
    var cfg = S.cfg;
    var wrapW = elBoardWrap.clientWidth || root.clientWidth || 340;
    var maxW = Math.min(Math.max(wrapW, 260), 460);
    var gap = 5, offsetY = 7;
    var tile = Math.floor((maxW - (cfg.cols + 1) * gap) / cfg.cols);
    tile = Math.max(30, Math.min(tile, 58));
    var step = tile + gap;
    return {
      tile: tile, gap: gap, step: step, offsetY: offsetY,
      boardW: cfg.cols * step + gap,
      boardH: cfg.rows * step + gap + (cfg.maxLayers - 1) * offsetY
    };
  }

  /* ---------- render ---------- */
  function render() {
    if (!S) return;
    elLevel.textContent = String(S.level);
    elBest.textContent = String(loadBest());
    var remain = remainingCount();
    elRemain.textContent = String(remain); elTotal.textContent = String(S.tiles.length);
    elTempN.textContent = S.temp.length + "/" + TEMP;
    elSlotN.textContent = S.slot.length + "/" + SLOT;
    var lay = boardLayout();
    elBoard.style.width = lay.boardW + "px";
    elBoard.style.height = lay.boardH + "px";
    var bh = "";
    for (var i = 0; i < S.tiles.length; i++) {
      var t = S.tiles[i];
      if (t.removed) continue;
      var acc = isAccessible(t);
      var sym = symById(t.sym) || { emoji: "❔", ko: t.sym };
      var left = lay.gap + t.c * lay.step;
      var top = lay.gap + t.r * lay.step + (S.cfg.maxLayers - 1 - t.layer) * lay.offsetY;
      bh += '<button type="button" class="tt-tile' + (acc ? "" : " is-covered") + '" data-id="' + t.id + '" ' +
        'style="left:' + left + 'px;top:' + top + 'px;width:' + lay.tile + 'px;height:' + lay.tile + 'px;z-index:' + (t.layer + 1) + ';font-size:' + Math.round(lay.tile * 0.52) + 'px" ' +
        'aria-label="' + esc(sym.ko) + ' 타일 · ' + (acc ? "맨 위" : "가려짐") + '" aria-disabled="' + (acc ? "false" : "true") + '">' + sym.emoji + '</button>';
    }
    elBoard.innerHTML = bh;
    var sh = "";
    for (var s = 0; s < SLOT; s++) {
      if (s < S.slot.length) {
        var id = S.slot[s], st = tileOf(id), ssym = symById(st.sym) || { emoji: "❔", ko: "" };
        sh += '<button type="button" class="tt-stile' + (S.pickMode ? " is-pick" : "") + '" data-id="' + id + '" aria-label="' + esc(ssym.ko) + ' 슬롯 타일' + (S.pickMode ? " · 빼기 선택" : "") + '">' + ssym.emoji + '</button>';
      } else {
        sh += '<span class="tt-slot-empty" aria-hidden="true"></span>';
      }
    }
    elSlots.innerHTML = sh;
    var th = "";
    for (var k = 0; k < TEMP; k++) {
      if (k < S.temp.length) {
        var tid = S.temp[k], tt = tileOf(tid), tsym = symById(tt.sym) || { emoji: "❔", ko: "" };
        th += '<button type="button" class="tt-stile is-temp" data-id="' + tid + '" aria-label="' + esc(tsym.ko) + ' 임시 보관 타일 · 탭해서 슬롯으로">' + tsym.emoji + '</button>';
      } else {
        th += '<span class="tt-slot-empty" aria-hidden="true"></span>';
      }
    }
    elTemp.innerHTML = th;
    elUndoN.textContent = String(S.undo);
    elPickN.textContent = String(S.pickout);
    elShuffleN.textContent = String(S.shuffle);
    elUndo.disabled = S.undo <= 0 || S.phase !== "play";
    elPick.disabled = S.pickout <= 0 || S.phase !== "play";
    elShuffle.disabled = S.shuffle <= 0 || S.phase !== "play";
    elPick.classList.toggle("is-on", !!S.pickMode);
    elBoard.setAttribute("aria-label", "스테이지 " + S.level + " 타일 더미, 남은 타일 " + remain + "개");
  }

  /* ---------- core actions ---------- */
  function insertToSlot(t) {
    var idx = -1;
    for (var i = 0; i < S.slot.length; i++) { var ot = tileOf(S.slot[i]); if (ot && ot.sym === t.sym) idx = i; }
    if (idx === -1) S.slot.push(t.id); else S.slot.splice(idx + 1, 0, t.id);
    S.lastAdded = t.id;
  }
  function resolveMatches() {
    var out = [];
    var counts = {};
    for (var i = 0; i < S.slot.length; i++) { var t = tileOf(S.slot[i]); counts[t.sym] = (counts[t.sym] || 0) + 1; }
    var symsHit = Object.keys(counts).filter(function (s) { return counts[s] >= 3; });
    symsHit.forEach(function (sym) {
      var removed = 0, next = [];
      for (var j = 0; j < S.slot.length; j++) {
        var id = S.slot[j], tt = tileOf(id);
        if (tt.sym === sym && removed < 3) { removed++; tt.matched = true; } else next.push(id);
      }
      S.slot = next; S.matched = (S.matched || 0) + removed; out.push(sym);
    });
    if (S.lastAdded != null && S.slot.indexOf(S.lastAdded) === -1) S.lastAdded = null;
    return out;
  }
  function checkEnd() {
    var remain = remainingCount();
    if (remain === 0 && S.slot.length === 0 && S.temp.length === 0) { win(); return true; }
    if (S.slot.length >= SLOT) { fail(); return true; }
    return false;
  }
  /* 클리어 시에는 win()이 저장한 '다음 스테이지' 상태를 덮어쓰지 않는다 */
  function endAndSave() { if (S.phase !== "clear") saveState(); }
  function tapTile(id) {
    if (!S || S.phase !== "play" || S.pickMode) return;
    var t = tileOf(id);
    if (!t || t.removed) return;
    if (!isAccessible(t)) {
      var el = elBoard.querySelector('.tt-tile[data-id="' + id + '"]');
      if (el) { el.classList.remove("is-shake"); void el.offsetWidth; el.classList.add("is-shake"); }
      sfxBlock();
      msg("가려진 타일은 아직 고를 수 없어요. 밝은 맨 위 타일부터 고르세요.");
      return;
    }
    t.removed = true;
    insertToSlot(t);
    sfxTap();
    var matched = resolveMatches();
    if (matched.length) {
      sfxMatch();
      var names = matched.map(function (s) { var o = symById(s); return o ? o.ko : s; }).join(", ");
      msg("✨ 같은 문양 3개 매치! " + names + " 제거");
    } else {
      msg("슬롯에 담았어요 (" + S.slot.length + "/" + SLOT + "). 같은 문양 3개가 모이면 사라집니다.");
    }
    if (checkEnd()) { endAndSave(); return; }
    saveState(); render();
  }
  function afterSlotChange() {
    if (checkEnd()) { endAndSave(); return; }
    saveState(); render();
  }
  function doUndo() {
    if (!S || S.phase !== "play" || S.pickMode) return;
    if (S.undo <= 0) { msg("되돌리기는 스테이지마다 " + BOOST.undo + "번 사용할 수 있어요."); return; }
    if (S.lastAdded == null || S.slot.indexOf(S.lastAdded) === -1) { msg("되돌릴 타일이 없어요."); return; }
    var id = S.lastAdded, t = tileOf(id);
    S.slot.splice(S.slot.indexOf(id), 1);
    t.removed = false;
    S.lastAdded = null; S.undo--;
    sfxTap();
    msg("마지막으로 담은 타일을 보드로 되돌렸어요.");
    saveState(); render();
  }
  function togglePickMode() {
    if (!S || S.phase !== "play") return;
    if (S.pickMode) { S.pickMode = false; render(); msg("빼기를 취소했어요."); return; }
    if (S.pickout <= 0) { msg("빼기는 스테이지마다 " + BOOST.pickout + "번 사용할 수 있어요."); return; }
    if (!S.slot.length) { msg("슬롯에 타일이 없어서 뺄 수 없어요."); return; }
    if (S.temp.length >= TEMP) { msg("임시 보관칸이 가득 찼어요. 보관한 타일을 먼저 슬롯으로 돌려주세요."); return; }
    S.pickMode = true; render();
    msg("슬롯에서 임시 보관으로 옮길 타일을 최대 " + (TEMP - S.temp.length) + "개 선택하세요.");
  }
  function pickSlotTile(id) {
    if (!S || S.phase !== "play" || !S.pickMode) return;
    var i = S.slot.indexOf(id); if (i === -1) return;
    if (S.temp.length >= TEMP) { S.pickMode = false; render(); return; }
    S.slot.splice(i, 1);
    S.temp.push(id);
    if (S.lastAdded === id) S.lastAdded = null;
    if (S.pickout > 0 && !S.pickUsed) { S.pickout--; S.pickUsed = true; }
    sfxTap();
    if (S.temp.length >= TEMP || S.slot.length === 0) S.pickMode = false;
    msg(S.pickMode ? "더 옮길 타일을 선택하세요 (" + S.temp.length + "/" + TEMP + ")" : "임시 보관 완료 · 보관한 타일을 탭하면 슬롯으로 돌아갑니다.");
    saveState(); render();
  }
  function returnTemp(id) {
    if (!S || S.phase !== "play" || S.pickMode) return;
    var i = S.temp.indexOf(id); if (i === -1) return;
    if (S.slot.length >= SLOT) { msg("슬롯이 가득 차서 돌려놓을 수 없어요."); return; }
    S.temp.splice(i, 1);
    var t = tileOf(id);
    insertToSlot(t);
    sfxTap();
    var matched = resolveMatches();
    if (matched.length) { sfxMatch(); msg("✨ 임시 보관 타일을 돌려놓아 3개 매치!"); }
    else msg("임시 보관 타일을 슬롯으로 돌려놓았어요 (" + S.slot.length + "/" + SLOT + ").");
    afterSlotChange();
  }
  function doShuffle() {
    if (!S || S.phase !== "play" || S.pickMode) return;
    if (S.shuffle <= 0) { msg("섞기는 스테이지마다 " + BOOST.shuffle + "번 사용할 수 있어요."); return; }
    var board = S.tiles.filter(function (t) { return !t.removed; });
    if (!board.length) { msg("남은 타일이 없어요."); return; }
    var order = board.slice().sort(function (a, b) { return b.ins - a.ins; }); // 유효한 해법 꺼내기 순서
    var v = {};
    S.slot.concat(S.temp).forEach(function (id) { var t = tileOf(id); v[t.sym] = (v[t.sym] || 0) + 1; });
    var remain = {};
    board.forEach(function (t) { remain[t.sym] = (remain[t.sym] || 0) + 1; });
    var seq = [];
    var needs = [];
    Object.keys(remain).forEach(function (sym) {
      var mod = (v[sym] || 0) % 3; var need = mod === 0 ? 0 : 3 - mod;
      if (need > 0 && remain[sym] >= need) needs.push({ sym: sym, need: need });
    });
    needs.sort(function (a, b) { return a.need - b.need; });
    needs.forEach(function (o) { for (var i = 0; i < o.need; i++) seq.push(o.sym); });
    var used = {};
    seq.forEach(function (sym) { used[sym] = (used[sym] || 0) + 1; });
    Object.keys(remain).forEach(function (sym) {
      var left = remain[sym] - (used[sym] || 0);
      for (var i = 0; i < left; i++) seq.push(sym);
    });
    if (seq.length !== board.length) {
      msg("지금은 섞을 수 없어요. 잠시 후 다시 시도해 주세요.");
      return;
    }
    for (var k = 0; k < order.length; k++) order[k].sym = seq[k];
    S.shuffle--; S.lastAdded = null;
    sfxMatch();
    msg("🔀 남은 타일의 문양을 다시 섞었어요. 맨 위부터 차례로 3개씩 모이도록 정리했습니다.");
    saveState(); render();
  }
  function restartSame() {
    if (!S) return;
    elResult.hidden = true;
    startStage(S.level, S.seed);
  }
  /* ---------- LEVEL COMPLETE! 오버레이 · 자동 다음 스테이지 전환 ---------- */
  var CLEAR_MS = 1800;
  var clearTimer = null, clearLeft = 0, clearAt = 0;
  function cancelClearTimer() {
    if (clearTimer) { clearTimeout(clearTimer); clearTimer = null; }
    clearLeft = 0; clearAt = 0;
  }
  function armClearTimer(ms) {
    cancelClearTimer();
    ms = Math.max(0, ms);
    clearLeft = ms; clearAt = Date.now() + ms;
    clearTimer = setTimeout(advanceFromClear, ms);
  }
  function pauseClearTimer() {
    if (!clearTimer) return;
    clearLeft = Math.max(0, clearAt - Date.now());
    clearTimeout(clearTimer); clearTimer = null;
  }
  function resumeClearTimer() {
    if (clearTimer || clearLeft <= 0 || !pendingNext || !S || S.phase !== "clear") return;
    armClearTimer(clearLeft);
  }
  function showClear(lv, nextLevel) {
    elClear.style.setProperty("--cw", boardLayout().boardW + "px");
    elClear.innerHTML =
      '<span class="af-clear-stars" aria-hidden="true">✦ ✦ ✦</span>' +
      '<span class="af-clear-title">LEVEL COMPLETE!</span>' +
      '<span class="af-clear-sub">LEVEL ' + lv + '<i>→</i>LEVEL ' + nextLevel + '</span>' +
      '<span class="af-clear-bar" aria-hidden="true"><i></i></span>' +
      '<span class="af-clear-hint">TAP TO CONTINUE</span>';
    elClear.setAttribute("aria-label", "LEVEL COMPLETE! 스테이지 " + lv + " 클리어. 잠시 후 스테이지 " + nextLevel + "로 자동으로 넘어갑니다.");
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
    startStage(nx.level, nx.seed);
  }
  function win() {
    if (!S || S.phase !== "play") return;
    S.phase = "clear";
    var lv = S.level;
    var best = loadBest();
    if (lv > best) { best = lv; saveBest(best); }
    var nextLevel = lv + 1, nextSeed = newSeed();
    persistFresh(nextLevel, nextSeed);
    pendingNext = { level: nextLevel, seed: nextSeed };
    sfxWin();
    render();
    /* 기존 작은 결과 패널은 숨긴 채 리더보드 자동 등록 호스트로만 사용 */
    elResult.hidden = true;
    elResult.innerHTML = "";
    var host = document.createElement("div");
    host.hidden = true;
    elResult.appendChild(host);
    if (window.PGLeaderboard) { try { window.PGLeaderboard.attach(host, "triple_tiles", lv, "스테이지 " + lv + " 클리어"); } catch (e) {} }
    showClear(lv, nextLevel);
  }
  function hideGameOver() { elOver.hidden = true; elOver.innerHTML = ""; }
  function retryAfterFail() {
    if (!S || S.phase !== "fail") return;
    var lv = S.level;
    hideGameOver();
    startStage(lv, newSeed());
  }
  function fail() {
    if (!S || S.phase !== "play") return;
    S.phase = "fail";
    S.pickMode = false;
    sfxFail();
    render();
    elResult.hidden = true;
    elResult.innerHTML = "";
    elClear.hidden = true; elClear.innerHTML = "";
    elOver.style.setProperty("--cw", boardLayout().boardW + "px");
    elOver.innerHTML =
      '<span class="af-over-title">Game Over</span>' +
      '<span class="af-over-sub">대기 슬롯 <b>' + SLOT + '칸</b>이 매치 없이 가득 찼어요. 같은 문양 3개를 모으지 못했습니다.</span>' +
      '<button type="button" class="af-over-btn" id="ttRetry">Retry · 다시 도전</button>';
    elOver.hidden = false;
  }
  function startStage(level, seed) {
    elResult.hidden = true;
    pendingNext = null;
    hideClear(); hideGameOver();
    var g = generate(level, seed);
    S = {
      level: level, seed: seed, tiles: g.tiles, cfg: g.cfg, slot: [], temp: [], lastAdded: null,
      undo: BOOST.undo, pickout: BOOST.pickout, shuffle: BOOST.shuffle, pickUsed: false,
      matched: 0, phase: "play", pickMode: false
    };
    saveState(); render();
    msg("스테이지 " + level + " · 밝은 맨 위 타일부터 골라 같은 문양 3개를 모으세요.");
  }
  function restoreOrStart() {
    var sv = loadJSON(D.saveKey);
    if (sv && sv.v === 2 && sv.level >= 1 && sv.seed != null && Array.isArray(sv.tiles)) {
      try {
        var cfg = levelConfig(sv.level);
        var g = generate(sv.level, sv.seed);
        var valid = sv.tiles.length === g.tiles.length;
        var seenIds = {}, seenPos = {};
        if (valid) {
          sv.tiles.forEach(function (t) {
            if (!t || typeof t.id !== "number" || t.id < 0 || t.id >= sv.tiles.length || seenIds[t.id] || !symById(t.sym)) { valid = false; return; }
            seenIds[t.id] = 1;
            if (t.r < 0 || t.r >= cfg.rows || t.c < 0 || t.c >= cfg.cols || t.layer < 0 || t.layer >= cfg.maxLayers || typeof t.ins !== "number") { valid = false; return; }
            if (!t.removed) { var key = t.r + "," + t.c + "," + t.layer; if (seenPos[key]) valid = false; seenPos[key] = 1; }
          });
        }
        if (valid) {
          var tiles = sv.tiles.map(function (t) { return { id: t.id, sym: t.sym, r: t.r, c: t.c, layer: t.layer, ins: t.ins, removed: !!t.removed }; });
          var byId = {};
          tiles.forEach(function (t) { byId[t.id] = t; });
          var slot = (Array.isArray(sv.slot) ? sv.slot : []).filter(function (id) { return byId[id] && byId[id].removed; });
          slot = slot.filter(function (v, i, a) { return a.indexOf(v) === i; });
          var temp = (Array.isArray(sv.temp) ? sv.temp : []).filter(function (id) { return byId[id] && byId[id].removed && slot.indexOf(id) === -1; });
          temp = temp.filter(function (v, i, a) { return a.indexOf(v) === i; });
          if (slot.length < SLOT && temp.length <= TEMP) {
            slot.concat(temp).forEach(function (id) { byId[id].removed = true; });
            S = {
              level: sv.level, seed: sv.seed, tiles: tiles, cfg: cfg, slot: slot, temp: temp,
              lastAdded: (slot.indexOf(sv.lastAdded) !== -1 ? sv.lastAdded : null),
              undo: clampInt(sv.undo, 0, BOOST.undo), pickout: clampInt(sv.pickout, 0, BOOST.pickout), shuffle: clampInt(sv.shuffle, 0, BOOST.shuffle),
              pickUsed: !!sv.pickUsed, matched: Number(sv.matched) || 0, phase: "play", pickMode: false
            };
            elResult.hidden = true;
            render();
            msg("이어서 진행 · 스테이지 " + S.level + " · 남은 타일 " + remainingCount() + "개");
            return;
          }
        }
      } catch (e) {}
    }
    startStage(Math.max(1, loadBest() + 1), newSeed());
  }

  /* ---------- events ---------- */
  elBoard.addEventListener("click", function (ev) {
    var btn = ev.target.closest ? ev.target.closest(".tt-tile") : null;
    if (!btn) return;
    tapTile(parseInt(btn.getAttribute("data-id"), 10));
  });
  elSlots.addEventListener("click", function (ev) {
    var btn = ev.target.closest ? ev.target.closest(".tt-stile") : null;
    if (!btn) return;
    var id = parseInt(btn.getAttribute("data-id"), 10);
    if (S && S.pickMode) pickSlotTile(id);
    else msg("슬롯의 타일은 '🧺 빼기'를 켠 뒤에 임시 보관으로 옮길 수 있어요.");
  });
  elTemp.addEventListener("click", function (ev) {
    var btn = ev.target.closest ? ev.target.closest(".tt-stile") : null;
    if (!btn) return;
    returnTemp(parseInt(btn.getAttribute("data-id"), 10));
  });
  elUndo.addEventListener("click", doUndo);
  elPick.addEventListener("click", togglePickMode);
  elShuffle.addEventListener("click", doShuffle);
  document.getElementById("ttRestart").addEventListener("click", restartSame);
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
  window.addEventListener("resize", function () { if (S) render(); });

  /* QA / test hook */
  window.PG_TRIPLE_TILES_ENGINE = {
    generate: generate, levelConfig: levelConfig, isAccessible: isAccessible,
    getState: function () { return S; }, tileOf: tileOf
  };

  restoreOrStart();
})();
