/* 팔레트 : PLAYGROUND — NO.41 정상으로! (To the Top!) engine
 * 무한 계단 아케이드: 두 버튼(방향 전환 TURN / 오르기 CLIMB)만으로 끝없이 오르는 계단 게임.
 * 캔버스 등각 계단 · 낮→노을→밤→우주 배경 · 타이머 바 · 콤보/점수 · Web Audio 효과음(음소거 토글)
 * 결과: STAIR-{SCORE}-{GRADE} · PGLeaderboard.attach(root, "endless_stairs", score, detail) */
(function () {
  "use strict";
  var root = document.getElementById("stairsApp");
  if (!root) return;

  /* ── 언어 (ko / 그 외 영어 폴백) ─────────────────────── */
  var LANGS = { ko: 1, en: 1, ja: 1, "zh-CN": 1, es: 1, fr: 1 };
  function detectLang() {
    var q = null, saved = null;
    try { q = new URLSearchParams(location.search).get("lang"); } catch (e) {}
    try { saved = localStorage.getItem("pg_lang"); } catch (e) {}
    if (q && LANGS[q]) return q;
    if (saved && LANGS[saved]) return saved;
    return "ko";
  }
  var SITE_LANG = detectLang();
  function L(ko, en) { return SITE_LANG === "ko" ? ko : en; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function loadJSON(key) { try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function saveJSON(key, obj) { try { localStorage.setItem(key, JSON.stringify(obj)); } catch (e) {} }
  function kstDateKey() {
    try { var d = new Date(Date.now() + 9 * 3600 * 1000); return d.toISOString().slice(0, 10); } catch (e) { return ""; }
  }

  /* ── 상수 ──────────────────────────────────────────── */
  var TEST_ID = "endless_stairs";
  var BEST_KEY = "pg_endless_stairs_best";
  var MUTE_KEY = "pg_endless_stairs_mute";
  var JUMP_MS = 165;
  var TURN_MS = 95;
  var LAND_MS = 150;
  var COMBO_WINDOW = 1600;
  var RECOVER = 0.155;
  var COUNT_STEP = 520;
  var GRADES = [[300, "S+"], [200, "S"], [120, "A"], [60, "B"], [0, "C"]];
  var GRADE_INFO = {
    "S+": { label: L("정상의 지배자", "Ruler of the Summit"), tip: L("300점 이상 — 흔들림 없는 리듬으로 끝까지 오르는 완벽한 등반입니다.", "300+ points — an unbroken rhythm all the way up.") },
    "S": { label: L("계단의 달인", "Stair Master"), tip: L("200점 이상 — 방향 전환과 오르기가 몸에 익었습니다. 콤보를 끊지 마세요.", "200+ points — TURN and CLIMB are second nature. Don't break the combo.") },
    "A": { label: L("탄탄한 등반가", "Steady Climber"), tip: L("120점 이상 — 속도를 조금만 올리면 S 등급이 보입니다.", "120+ points — a little more speed puts S within reach.") },
    "B": { label: L("성장하는 등반가", "Rising Climber"), tip: L("60점 이상 — 다음 계단을 미리 보고 손을 준비하면 기록이 쑥 오릅니다.", "60+ points — anticipate the next step and your score will jump.") },
    "C": { label: L("첫 발걸음", "First Step"), tip: L("아직 첫 구간입니다. 반짝이는 계단이 어느 쪽인지 먼저 보고 누르면 금방 익숙해집니다.", "Just getting started. Check which side glows before you press.") }
  };
  function gradeFor(score) {
    for (var i = 0; i < GRADES.length; i++) if (score >= GRADES[i][0]) return GRADES[i][1];
    return "C";
  }
  function drainTime(k) { return Math.max(2.3, 5.2 - k * 0.02); }
  function loadBest() {
    var b = loadJSON(BEST_KEY);
    if (!b || typeof b !== "object" || Array.isArray(b)) return null;
    if (typeof b.score !== "number") return null;
    return b;
  }
  function saveBest(rec) { saveJSON(BEST_KEY, rec); }

  /* ── 효과음 (Web Audio · 외부 음원 0) ───────────────── */
  var AC = null;
  var muted = false;
  try { muted = localStorage.getItem(MUTE_KEY) === "1"; } catch (e) {}
  function audioCtx() {
    if (muted) return null;
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    if (!AC) { try { AC = new C(); } catch (e) { return null; } }
    if (AC.state === "suspended") { try { AC.resume(); } catch (e) {} }
    return AC;
  }
  function beep(freq, dur, type, vol, slideTo) {
    var ac = audioCtx();
    if (!ac) return;
    try {
      var t0 = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.06, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(ac.destination);
      o.start(t0); o.stop(t0 + dur + 0.03);
    } catch (e) {}
  }
  function sfxTick() { beep(660, 0.07, "sine", 0.05); }
  function sfxGo() { beep(990, 0.15, "sine", 0.07); }
  function sfxTurn() { beep(540, 0.05, "triangle", 0.04, 430); }
  function sfxClimb(combo) {
    var f = 330 * Math.pow(2, Math.min(combo, 24) / 30);
    beep(f, 0.085, "triangle", 0.065, f * 1.32);
    if (combo % 5 === 0) {
      later(function () { beep(f * 1.5, 0.07, "sine", 0.045); }, 55);
      later(function () { beep(f * 2.0, 0.11, "sine", 0.05); }, 115);
    }
  }
  function sfxFail() { beep(340, 0.5, "sawtooth", 0.06, 70); }
  function sfxBest() {
    beep(660, 0.1, "sine", 0.055); later(function () { beep(880, 0.1, "sine", 0.055); }, 110);
    later(function () { beep(1175, 0.2, "sine", 0.06); }, 220);
  }
  function toggleMute() {
    muted = !muted;
    try { localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch (e) {}
    var b = document.getElementById("esMute");
    if (b) { b.textContent = muted ? "🔇" : "🔊"; b.setAttribute("aria-pressed", muted ? "true" : "false"); }
    if (!muted) beep(720, 0.07, "sine", 0.05);
  }

  /* ── 스타일 주입 ────────────────────────────────────── */
  function injectCss() {
    if (document.getElementById("esCss")) return;
    var st = document.createElement("style"); st.id = "esCss";
    st.textContent =
      ".es-wrap{max-width:520px;margin:0 auto;display:flex;flex-direction:column;gap:10px;font-variant-numeric:tabular-nums;box-sizing:border-box}" +
      ".es-wrap *{box-sizing:border-box}" +
      ".es-hud{display:flex;align-items:stretch;gap:8px;width:100%}" +
      ".es-stat{flex:1 1 0;min-width:0;background:#fffdf8;border:1px solid #e3dccb;border-radius:12px;padding:6px 10px;display:flex;flex-direction:column;line-height:1.15;text-align:left;overflow:hidden}" +
      ".es-stat span{font-size:10.5px;letter-spacing:.08em;color:#8a7a55;font-weight:700;white-space:nowrap}" +
      ".es-stat b{font-size:clamp(17px,5vw,23px);color:#152238;font-weight:700;white-space:nowrap}" +
      ".es-combo{flex:0 1 auto;min-width:0;align-self:stretch;display:flex;align-items:center;padding:0 10px;border-radius:12px;background:#e9e2d2;color:#6b6350;font-size:12.5px;font-weight:700;white-space:nowrap;overflow:hidden;transition:transform .12s,background .2s}" +
      ".es-combo.on{background:linear-gradient(135deg,#b08d4f,#e2b463);color:#152238}" +
      ".es-combo.pop{transform:scale(1.12)}" +
      ".es-mute{flex:0 0 auto;width:42px;border-radius:12px;border:1px solid #e3dccb;background:#fffdf8;font-size:18px;cursor:pointer;line-height:1;padding:0}" +
      ".es-timer{width:100%;height:12px;border-radius:99px;background:#e9e2d2;overflow:hidden;box-shadow:inset 0 1px 2px rgba(15,26,44,.10)}" +
      ".es-timer i{display:block;height:100%;width:100%;border-radius:99px;background:linear-gradient(90deg,#3fa66b,#8fc46a 55%,#e0b060)}" +
      ".es-timer.warn i{background:linear-gradient(90deg,#e0a03c,#e0783c)}" +
      ".es-timer.low i{background:linear-gradient(90deg,#ff5f6d,#ff2d55);animation:esPulse .3s infinite alternate}" +
      "@keyframes esPulse{from{opacity:.6}to{opacity:1}}" +
      ".es-canvasbox{position:relative;width:100%;height:clamp(300px,92vw,420px);border-radius:18px;overflow:hidden;background:#74c0ec;box-shadow:inset 0 0 0 1px rgba(21,34,56,.12)}" +
      ".es-canvasbox canvas{display:block;width:100%;height:100%;touch-action:none}" +
      ".es-ready{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;font-family:'Noto Serif KR',serif;font-size:clamp(50px,16vw,92px);font-weight:700;color:#fffdf8;text-shadow:0 4px 24px rgba(15,26,44,.45);opacity:0;transition:opacity .14s}" +
      ".es-ready.show{opacity:1}" +
      ".es-hint{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);padding:6px 14px;border-radius:99px;background:rgba(15,26,44,.74);color:#fff7e6;font-size:12.5px;font-weight:600;pointer-events:none;opacity:0;transition:opacity .2s;white-space:nowrap;max-width:92%;overflow:hidden;text-overflow:ellipsis}" +
      ".es-hint.show{opacity:1}" +
      ".es-controls{display:flex;gap:10px;width:100%}" +
      ".es-btn{flex:1 1 0;min-width:0;height:86px;border-radius:18px;border:none;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font-weight:700;font-size:clamp(15px,4.3vw,18px);color:#f5efdf;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation;transition:transform .06s,filter .15s;box-shadow:0 8px 18px -10px rgba(15,26,44,.55);padding:0}" +
      ".es-btn .es-ico{font-size:22px;line-height:1}" +
      ".es-btn small{font-size:10.5px;font-weight:600;opacity:.62;letter-spacing:.02em;white-space:nowrap}" +
      ".es-btn:active,.es-btn.down{transform:scale(.96);filter:brightness(1.14)}" +
      ".es-turn{background:linear-gradient(160deg,#3d5780,#22375a)}" +
      ".es-climb{background:linear-gradient(160deg,#c99d4e,#986d2a);color:#fffaf0}" +
      ".es-intro{text-align:center;padding:8px 2px 6px}" +
      ".es-intro h2{font-family:'Noto Serif KR',serif;font-size:clamp(28px,7.4vw,36px);margin:2px 0 8px;color:#152238}" +
      ".es-intro .es-lead{margin:0 auto 16px;max-width:430px;color:#44536a;font-size:15px;line-height:1.7}" +
      ".es-how{list-style:none;margin:0 auto 18px;padding:0;max-width:430px;text-align:left;display:grid;gap:8px}" +
      ".es-how li{display:flex;gap:10px;align-items:flex-start;background:#fffdf8;border:1px solid #e3dccb;border-radius:12px;padding:10px 12px;font-size:14px;line-height:1.55;color:#33425a}" +
      ".es-how b{flex:0 0 auto;width:22px;height:22px;border-radius:50%;background:#152238;color:#f5efdf;font-size:12px;display:grid;place-items:center;margin-top:1px}" +
      ".es-startline{display:flex;justify-content:center}" +
      ".es-intro .es-best{margin:14px 0 0;font-size:13.5px;color:#6b6350}" +
      ".es-intro .es-keys{margin:8px 0 0;font-size:12px;color:#8a7a55;line-height:1.6}" +
      ".es-result .tp-big span{color:#b08d4f}" +
      "@media (max-width:420px){.es-btn{height:80px}.es-btn small{font-size:9.5px}}";
    document.head.appendChild(st);
  }

  /* ── 상태 ──────────────────────────────────────────── */
  var G = null;
  var rafId = 0, lastT = 0;
  var timers = [];
  function later(fn, ms) { var id = setTimeout(fn, ms); timers.push(id); return id; }
  function clearTimers() { while (timers.length) clearTimeout(timers.pop()); }

  /* ── 캔버스 ────────────────────────────────────────── */
  var canvas = null, ctx = null, W = 0, H = 0, dpr = 1;
  var DX = 48, DY = 30, SW = 38, SH = 19, DEPTH = 25, anchorX = 0, anchorY = 0;
  var STARS = [], CLOUDS = [];
  (function initSeed() {
    var s = 12345;
    function r() { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }
    for (var i = 0; i < 90; i++) STARS.push({ x: r(), y: r() * 0.82, r: 0.6 + r() * 1.4, ph: r() * 6.283, sp: 0.6 + r() * 1.8 });
    for (var j = 0; j < 6; j++) CLOUDS.push({ x: r(), y: 0.06 + r() * 0.42, s: 0.55 + r() * 0.75, v: 0.002 + r() * 0.004 });
  })();

  function layoutCanvas() {
    canvas = document.getElementById("esCanvas");
    if (!canvas) { ctx = null; return; }
    ctx = canvas.getContext("2d");
    var box = canvas.parentNode;
    W = box.clientWidth || 320;
    H = box.clientHeight || 340;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    DX = Math.min(56, Math.max(38, W * 0.15));
    DY = Math.min(34, Math.max(26, H * 0.085));
    SW = DX * 0.80;
    SH = SW * 0.5;
    DEPTH = SH * 1.35;
    anchorX = W * 0.5;
    anchorY = H * 0.64;
  }
  window.addEventListener("resize", function () { if (document.getElementById("esCanvas")) layoutCanvas(); });

  /* ── 배경 팔레트: 낮 → 노을 → 밤 → 우주 ─────────────── */
  var PHASES = [
    { at: 0, skyTop: [116, 192, 236], skyBot: [238, 248, 255], top: [255, 247, 232], left: [226, 205, 170], right: [194, 170, 132], accent: [228, 168, 62], star: 0, cloud: 0.95, sun: 1, moon: 0, planet: 0, hill: [168, 206, 216] },
    { at: 28, skyTop: [68, 52, 128], skyBot: [255, 160, 112], top: [255, 228, 200], left: [212, 142, 112], right: [160, 96, 92], accent: [255, 190, 84], star: 0.2, cloud: 0.65, sun: 1, moon: 0, planet: 0, hill: [122, 86, 130] },
    { at: 58, skyTop: [8, 18, 46], skyBot: [36, 64, 112], top: [218, 228, 248], left: [92, 118, 168], right: [58, 80, 124], accent: [255, 214, 122], star: 0.9, cloud: 0.18, sun: 0, moon: 1, planet: 0, hill: [26, 42, 76] },
    { at: 98, skyTop: [6, 6, 20], skyBot: [34, 18, 78], top: [228, 216, 255], left: [110, 88, 176], right: [68, 50, 128], accent: [188, 164, 255], star: 1, cloud: 0, sun: 0, moon: 0, planet: 1, hill: [22, 16, 54] }
  ];
  function lerp(a, b, t) { return a + (b - a) * t; }
  function interp(a, b, t) {
    var o = {};
    for (var key in a) {
      if (key === "at") continue;
      if (Array.isArray(a[key])) o[key] = [lerp(a[key][0], b[key][0], t), lerp(a[key][1], b[key][1], t), lerp(a[key][2], b[key][2], t)];
      else o[key] = lerp(a[key], b[key], t);
    }
    return o;
  }
  function mixPhase(k) {
    if (k <= PHASES[0].at) return interp(PHASES[0], PHASES[0], 0);
    for (var i = 1; i < PHASES.length; i++) {
      if (k < PHASES[i].at) return interp(PHASES[i - 1], PHASES[i], (k - PHASES[i - 1].at) / (PHASES[i].at - PHASES[i - 1].at));
    }
    var last = PHASES[PHASES.length - 1];
    return interp(last, last, 0);
  }
  function rgb(c) { return "rgb(" + Math.round(c[0]) + "," + Math.round(c[1]) + "," + Math.round(c[2]) + ")"; }
  function rgba(c, a) { return "rgba(" + Math.round(c[0]) + "," + Math.round(c[1]) + "," + Math.round(c[2]) + "," + a + ")"; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  /* ── 경로 생성 ──────────────────────────────────────── */
  /* ?seed=N 이 있으면 같은 계단 배치로 재현한다(검증용). 없으면 매번 무작위. */
  function readSeed() {
    try {
      var v = new URLSearchParams(location.search).get("seed");
      if (v && /^\d+$/.test(v)) return Number(v) >>> 0;
    } catch (e) {}
    return null;
  }
  function makeRng(seed) {
    var a = seed >>> 0;
    return function () {
      a += 0x6D2B79F5;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function makePath(seed) {
    var rng = (seed == null) ? Math.random : makeRng(seed);
    var dirs = [0], xs = [0], prev = 0, streak = 0;
    for (var k = 1; k < 6000; k++) {
      var d = rng() < 0.5 ? -1 : 1;
      if (d === prev && streak >= 3) d = -d;
      streak = (d === prev) ? streak + 1 : 1;
      prev = d;
      dirs[k] = d;
      xs[k] = xs[k - 1] + d;
    }
    return { dirs: dirs, xs: xs };
  }

  /* ── 화면 좌표 ──────────────────────────────────────── */
  function stepScreen(k) {
    return { x: anchorX + (G.path.xs[k] - G.camX) * DX, y: anchorY - (k - G.camY) * DY };
  }

  /* ── 인트로 ─────────────────────────────────────────── */
  function renderIntro() {
    clearTimers();
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    G = null;
    var best = loadBest();
    var bestTxt = best ? L(best.score + "점 · " + best.stairs + "계단", best.score + " pts · " + best.stairs + " stairs") : L("아직 기록이 없습니다", "No record yet");
    root.innerHTML = '<div class="es-intro q-stage">' +
      '<div class="result-kicker">TO THE TOP · NO.41</div>' +
      '<h2>' + esc(L("정상으로!", "To the Top!")) + '</h2>' +
      '<p class="es-lead">' + esc(L("반짝이는 다음 계단을 보고 방향을 바꾼 뒤 오르세요. 한 번이라도 엇갈리거나 타이머가 바닥나면 그대로 추락입니다.", "Read the glowing next step, turn if needed, then climb. One mismatch or an empty timer sends you falling.")) + '</p>' +
      '<ol class="es-how">' +
        '<li><b>1</b><span>' + esc(L("반짝이는 다음 계단이 왼쪽인지 오른쪽인지 확인", "Spot whether the glowing next step is on the left or right")) + '</span></li>' +
        '<li><b>2</b><span>' + esc(L("캐릭터가 반대쪽을 보면 방향 전환, 같은 쪽을 보면 바로 오르기", "Facing the other way? TURN. Facing that way? CLIMB.")) + '</span></li>' +
        '<li><b>3</b><span>' + esc(L("오를 때마다 타이머가 회복되고, 높이 오를수록 더 빨리 줄어듭니다. 콤보를 이어 점수를 쌓으세요", "Every climb refills the timer, which drains faster as you rise. Chain combos to score more.")) + '</span></li>' +
      '</ol>' +
      '<div class="es-startline"><button type="button" class="btn btn-primary" id="esStart">' + esc(L("시작하기", "Start")) + '</button></div>' +
      '<p class="es-best">' + esc(L("최고 기록 ", "Best ")) + '<b>' + esc(bestTxt) + '</b></p>' +
      '<p class="es-keys">' + esc(L("PC 키보드: ← / A / Space = 방향 전환 · → / D / ↑ / Enter = 오르기", "Keyboard: ← / A / Space = TURN · → / D / ↑ / Enter = CLIMB")) + '</p>' +
      '</div>';
    document.getElementById("esStart").addEventListener("click", startGame);
  }

  /* ── 시작 ──────────────────────────────────────────── */
  function startGame() {
    clearTimers();
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    var seed = readSeed();
    var path = makePath(seed);
    G = {
      phase: "count", k: 0, stairs: 0, score: 0, combo: 0, maxCombo: 0, lastClimbAt: 0,
      started: false, seed: seed,
      face: -path.dirs[1],
      timer: 1, path: path,
      state: "idle", jumpT: 0, jumpFrom: 0, jumpTo: 0, turnT: 1, landT: 1,
      fallT: 0, fallX: 0, fallY: 0, fallVX: 0, fallVY: 0, fallRot: 0, fallSpin: 0,
      failReason: "", bufferedClimb: false,
      camX: 0, camY: 0, shake: 0, previewK: null,
      particles: [], pops: [],
      best: loadBest(), newBest: false
    };
    renderStageDOM();
    layoutCanvas();
    updateHud(false);
    paintTimer();
    startLoop();
    countdown();
  }

  function renderStageDOM() {
    root.innerHTML =
      '<div class="es-wrap q-stage">' +
        '<div class="es-hud">' +
          '<div class="es-stat"><span>' + esc(L("계단", "STAIRS")) + '</span><b id="esStairs">0</b></div>' +
          '<div class="es-stat"><span>' + esc(L("점수", "SCORE")) + '</span><b id="esScore">0</b></div>' +
          '<div class="es-combo" id="esCombo">' + esc(L("콤보 ", "Combo ") + "0") + '</div>' +
          '<button type="button" class="es-mute" id="esMute" aria-label="' + esc(L("효과음 켜기/끄기", "Toggle sound effects")) + '" aria-pressed="' + (muted ? "true" : "false") + '">' + (muted ? "🔇" : "🔊") + '</button>' +
        '</div>' +
        '<div class="es-timer" id="esTimer" role="progressbar" aria-label="' + esc(L("남은 시간", "Time left")) + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100"><i id="esTimerFill"></i></div>' +
        '<div class="es-canvasbox"><canvas id="esCanvas" aria-label="' + esc(L("계단 오르기 게임 화면", "Stair climbing game screen")) + '"></canvas><div class="es-ready" id="esReady"></div><div class="es-hint" id="esHint">' + esc(L("버튼을 누르면 출발!", "Press a button to go!")) + '</div></div>' +
        '<div class="es-controls">' +
          '<button type="button" class="es-btn es-turn" id="esTurn" aria-label="' + esc(L("방향 전환 (키보드 ←, A, Space)", "Turn (keyboard Left, A, Space)")) + '"><span class="es-ico" aria-hidden="true">↺</span><span>' + esc(L("방향 전환", "TURN")) + '</span><small>' + esc(L("← / A / Space", "← / A / Space")) + '</small></button>' +
          '<button type="button" class="es-btn es-climb" id="esClimb" aria-label="' + esc(L("오르기 (키보드 →, D, ↑, Enter)", "Climb (keyboard Right, D, Up, Enter)")) + '"><span class="es-ico" aria-hidden="true">↑</span><span>' + esc(L("오르기", "CLIMB")) + '</span><small>' + esc(L("→ / D / ↑ / Enter", "→ / D / ↑ / Enter")) + '</small></button>' +
        '</div>' +
      '</div>';
    bindPress(document.getElementById("esTurn"), function () { action("turn"); });
    bindPress(document.getElementById("esClimb"), function () { action("climb"); });
    document.getElementById("esMute").addEventListener("click", toggleMute);
  }
  function bindPress(el, fn) {
    el.addEventListener("pointerdown", function (e) {
      if (e.button != null && e.button !== 0) return;
      e.preventDefault();
      el.classList.add("down");
      fn();
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (ev) {
      el.addEventListener(ev, function () { el.classList.remove("down"); });
    });
  }
  function flashBtn(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.classList.add("down");
    setTimeout(function () { el.classList.remove("down"); }, 80);
  }

  /* ── 카운트다운 ─────────────────────────────────────── */
  function countdown() {
    var el = document.getElementById("esReady");
    var seq = ["3", "2", "1", L("출발!", "GO!")];
    seq.forEach(function (label, i) {
      later(function () {
        if (!G || G.phase !== "count" || !el) return;
        el.textContent = label;
        el.style.transition = "transform .05s, opacity .1s";
        el.style.transform = "scale(1.3)";
        el.classList.add("show");
        var id = label;
        setTimeout(function () {
          if (!el || el.textContent !== id) return;
          el.style.transition = "transform .3s ease-out, opacity .2s";
          el.style.transform = "scale(1)";
        }, 40);
        if (i === 3) sfxGo(); else sfxTick();
      }, i * COUNT_STEP);
    });
    later(function () {
      if (!G) return;
      G.phase = "play";
      G.state = "idle";
      G.started = false;
      G.lastClimbAt = performance.now();
      if (el) el.classList.remove("show");
      var hint = document.getElementById("esHint");
      if (hint) hint.classList.add("show");
      paintTimer();
    }, 3 * COUNT_STEP + 280);
  }

  /* ── 입력 ──────────────────────────────────────────── */
  function action(kind) {
    if (!G || G.phase !== "play") return;
    if (G.state === "fall") return;
    if (!G.started) {
      G.started = true;
      G.lastClimbAt = performance.now();
      var hint = document.getElementById("esHint");
      if (hint) hint.classList.remove("show");
    }
    if (kind === "turn") {
      G.face = -G.face;
      G.turnT = 0;
      sfxTurn();
      var s = stepScreen(G.k);
      spawnDust(s.x, s.y, 3, "#fff3d0");
    } else {
      if (G.state === "jump") { G.bufferedClimb = true; return; }
      tryClimb();
    }
  }

  function tryClimb() {
    if (!G || G.phase !== "play") return;
    var next = G.k + 1;
    var req = G.path.dirs[next];
    if (G.face === req) {
      var now = performance.now();
      G.stairs = next;
      G.combo = (G.combo > 0 && now - G.lastClimbAt <= COMBO_WINDOW) ? G.combo + 1 : 1;
      G.lastClimbAt = now;
      if (G.combo > G.maxCombo) G.maxCombo = G.combo;
      var mult = 1 + Math.floor(G.combo / 10);
      G.score += mult;
      G.timer = Math.min(1, G.timer + RECOVER);
      G.state = "jump";
      G.jumpFrom = G.k;
      G.jumpTo = next;
      G.jumpT = 0;
      G.k = next;
      sfxClimb(G.combo);
      var fs = stepScreen(next);
      addPop("+" + mult, fs.x, fs.y - SH * 2.2, mult > 1 ? "#ffd76a" : "#ffffff");
      if (G.combo > 0 && G.combo % 10 === 0) addPop(L("콤보 ×" + mult, "COMBO ×" + mult), anchorX, anchorY - DY * 2.6, "#ffd76a");
      updateHud(true);
    } else {
      fail("wrong");
    }
  }

  function land() {
    if (!G) return;
    G.state = "idle";
    G.landT = 0;
    var s = stepScreen(G.k);
    spawnDust(s.x, s.y, 5, "#fff3d0");
    if (G.bufferedClimb) {
      G.bufferedClimb = false;
      tryClimb();
    }
  }

  function fail(reason) {
    if (!G || G.phase !== "play") return;
    G.phase = "falling";
    G.failReason = reason;
    G.state = "fall";
    G.fallT = 0;
    G.fallX = 0; G.fallY = 0;
    G.fallVY = -280;
    G.fallVX = (reason === "wrong") ? G.face * 130 : 0;
    G.fallSpin = (reason === "wrong") ? G.face * 7.5 : (Math.random() < 0.5 ? -5 : 5);
    G.fallRot = 0;
    G.shake = 1;
    G.bufferedClimb = false;
    sfxFail();
    later(function () { if (G) showResult(); }, 820);
  }

  document.addEventListener("keydown", function (e) {
    if (!G || G.phase !== "play") return;
    if (e.repeat) return;
    var k = e.key, c = e.code;
    if (k === "ArrowLeft" || k === "a" || k === "A" || c === "KeyA" || k === " " || k === "Spacebar" || c === "Space") {
      e.preventDefault();
      action("turn"); flashBtn("esTurn");
    } else if (k === "ArrowRight" || k === "ArrowUp" || k === "d" || k === "D" || c === "KeyD" || k === "Enter" || c === "Enter" || c === "NumpadEnter" || c === "ArrowRight" || c === "ArrowUp") {
      e.preventDefault();
      action("climb"); flashBtn("esClimb");
    }
  }, { passive: false });

  /* ── HUD ───────────────────────────────────────────── */
  var comboPopT = 0;
  function updateHud(pop) {
    var s = document.getElementById("esStairs");
    if (!s) return;
    s.textContent = String(G.stairs);
    document.getElementById("esScore").textContent = String(G.score);
    var c = document.getElementById("esCombo");
    var mult = 1 + Math.floor(G.combo / 10);
    c.textContent = L("콤보 ", "Combo ") + G.combo + (mult > 1 ? " ×" + mult : "");
    c.classList.toggle("on", G.combo >= 5);
    if (pop) {
      c.classList.remove("pop"); void c.offsetWidth; c.classList.add("pop");
      clearTimeout(comboPopT);
      comboPopT = setTimeout(function () { if (c) c.classList.remove("pop"); }, 140);
    }
  }
  function paintTimer() {
    var fill = document.getElementById("esTimerFill"), box = document.getElementById("esTimer");
    if (!fill || !box || !G) return;
    var v = clamp(G.timer, 0, 1);
    fill.style.width = (v * 100).toFixed(1) + "%";
    box.classList.toggle("warn", v < 0.45 && v >= 0.22);
    box.classList.toggle("low", v < 0.22);
  }

  /* ── 파티클 ────────────────────────────────────────── */
  function spawnDust(sx, sy, n, col) {
    if (!G) return;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, sp = 25 + Math.random() * 70;
      G.particles.push({ x: sx + (Math.random() - 0.5) * 16, y: sy - 2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 35, life: 0.32 + Math.random() * 0.28, max: 0.6, r: 1.8 + Math.random() * 2.6, col: col || "#ffffff" });
    }
  }
  function addPop(text, x, y, col) {
    if (!G) return;
    G.pops.push({ text: text, x: x, y: y, life: 0.8, max: 0.8, col: col || "#ffffff" });
  }
  function updateParticles(dt) {
    var i;
    for (i = G.particles.length - 1; i >= 0; i--) {
      var q = G.particles[i];
      q.life -= dt;
      if (q.life <= 0) { G.particles.splice(i, 1); continue; }
      q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 520 * dt; q.vx *= 0.97;
    }
    for (i = G.pops.length - 1; i >= 0; i--) {
      var p = G.pops[i];
      p.life -= dt;
      if (p.life <= 0) G.pops.splice(i, 1); else p.y -= 44 * dt;
    }
  }

  /* ── 루프 ──────────────────────────────────────────── */
  function startLoop() {
    lastT = performance.now();
    rafId = requestAnimationFrame(frame);
  }
  function frame(now) {
    rafId = 0;
    if (!G) return;
    var dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;
    update(dt, now);
    if (ctx) draw(now);
    if (G && G.phase !== "result") rafId = requestAnimationFrame(frame);
  }
  function update(dt, now) {
    if (G.phase === "play") {
      if (G.started) {
        G.timer -= dt / drainTime(G.k);
        if (G.timer <= 0) { G.timer = 0; fail("time"); }
      }
      if (G.phase === "play" && G.started && G.combo > 0 && now - G.lastClimbAt > COMBO_WINDOW) { G.combo = 0; updateHud(false); }
      if (G.phase === "play" && G.state === "jump") {
        G.jumpT += dt * 1000 / JUMP_MS;
        if (G.jumpT >= 1) { G.jumpT = 1; land(); }
      }
    } else if (G.phase === "falling") {
      G.fallT += dt;
      G.fallVY += 2300 * dt;
      G.fallY += G.fallVY * dt;
      G.fallX += G.fallVX * dt;
      G.fallRot += G.fallSpin * dt;
    }
    if (G.turnT < 1) G.turnT = Math.min(1, G.turnT + dt * 1000 / TURN_MS);
    if (G.landT < 1) G.landT = Math.min(1, G.landT + dt * 1000 / LAND_MS);
    var tx = G.path.xs[G.k], ty = G.k;
    G.camX += (tx - G.camX) * Math.min(1, dt * 7);
    G.camY += (ty - G.camY) * Math.min(1, dt * 11);
    if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 2.6);
    updateParticles(dt);
    if (document.getElementById("esTimerFill")) paintTimer();
  }

  /* ── 그리기 ────────────────────────────────────────── */
  function draw(now) {
    var alt = (G.previewK != null) ? G.previewK : G.camY;
    var p = mixPhase(alt);
    drawBackground(p, now, alt);
    ctx.save();
    if (G.shake > 0) ctx.translate((Math.random() - 0.5) * G.shake * 9, (Math.random() - 0.5) * G.shake * 9);
    drawSteps(p, now);
    drawPlayer(p, now);
    drawParticles();
    ctx.restore();
  }

  function drawBackground(p, now, alt) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, rgb(p.skyTop));
    g.addColorStop(1, rgb(p.skyBot));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    if (p.star > 0.02) {
      for (var i = 0; i < STARS.length; i++) {
        var s = STARS[i];
        var tw = 0.55 + 0.45 * Math.sin(now * 0.001 * s.sp + s.ph);
        ctx.globalAlpha = clamp(p.star * tw, 0, 1);
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    /* 해: 낮 하늘 → 노을에 지고, 밤/우주엔 사라짐 */
    var sunA = clamp(p.sun, 0, 1) * (1 - clamp((alt - 30) / 16, 0, 1));
    if (sunA > 0.02) {
      var sunT = clamp(alt / 28, 0, 1);
      var sunX = W * 0.72, sunY = lerp(H * 0.17, H * 0.86, sunT);
      var sr = W * 0.24;
      var sg = ctx.createRadialGradient(sunX, sunY, sr * 0.05, sunX, sunY, sr);
      sg.addColorStop(0, "rgba(255,238,190," + (0.9 * sunA) + ")");
      sg.addColorStop(0.35, "rgba(255,214,140," + (0.42 * sunA) + ")");
      sg.addColorStop(1, "rgba(255,200,120,0)");
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(sunX, sunY, sr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(" + Math.round(lerp(255, 255, sunT)) + "," + Math.round(lerp(234, 160, sunT)) + "," + Math.round(lerp(170, 100, sunT)) + "," + sunA + ")";
      ctx.beginPath(); ctx.arc(sunX, sunY, W * 0.052, 0, Math.PI * 2); ctx.fill();
    }

    /* 달: 노을 뒤 밤에 떠오름, 우주에서 사라짐 */
    var moonA = clamp(p.moon, 0, 1) * clamp((alt - 46) / 12, 0, 1);
    if (moonA > 0.02) {
      var moonX = W * 0.75, moonY = lerp(H * 0.72, H * 0.2, clamp((alt - 46) / 30, 0, 1));
      var mr = W * 0.062;
      var mg = ctx.createRadialGradient(moonX, moonY, mr * 0.2, moonX, moonY, mr * 3.2);
      mg.addColorStop(0, "rgba(220,232,255," + (0.42 * moonA) + ")");
      mg.addColorStop(1, "rgba(220,232,255,0)");
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.arc(moonX, moonY, mr * 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(246,240,214," + moonA + ")";
      ctx.beginPath(); ctx.arc(moonX, moonY, mr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(206,200,176," + (0.5 * moonA) + ")";
      ctx.beginPath(); ctx.arc(moonX - mr * 0.28, moonY - mr * 0.15, mr * 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(moonX + mr * 0.3, moonY + mr * 0.24, mr * 0.14, 0, Math.PI * 2); ctx.fill();
    }

    /* 구름 */
    if (p.cloud > 0.02) {
      for (var c = 0; c < CLOUDS.length; c++) {
        var cl = CLOUDS[c];
        var cx = ((cl.x - G.camX * 0.01 - now * 0.000006 * (1 + c)) % 1 + 1) % 1 * (W + 220) - 110;
        var cy = cl.y * H;
        var cs = cl.s * (W / 390);
        ctx.fillStyle = "rgba(255,255,255," + (0.72 * p.cloud) + ")";
        ctx.beginPath();
        ctx.ellipse(cx, cy, 44 * cs, 15 * cs, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - 22 * cs, cy - 6 * cs, 24 * cs, 14 * cs, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 16 * cs, cy - 9 * cs, 28 * cs, 17 * cs, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    /* 우주 행성 */
    if (p.planet > 0.02) {
      var px = W * 0.76, py = H * 0.25, pr = W * 0.09;
      ctx.save();
      ctx.globalAlpha = p.planet;
      ctx.strokeStyle = "rgba(190,170,255,.78)";
      ctx.lineWidth = pr * 0.26;
      ctx.beginPath(); ctx.ellipse(px, py, pr * 1.8, pr * 0.5, -0.35, Math.PI, Math.PI * 2); ctx.stroke();
      var pg = ctx.createRadialGradient(px - pr * 0.35, py - pr * 0.35, pr * 0.1, px, py, pr);
      pg.addColorStop(0, "#dccaff"); pg.addColorStop(0.55, "#8f6be0"); pg.addColorStop(1, "#3c2a7a");
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(px, py, pr * 1.8, pr * 0.5, -0.35, 0, Math.PI); ctx.stroke();
      ctx.fillStyle = "rgba(190,210,255,.9)";
      ctx.beginPath(); ctx.arc(W * 0.18, H * 0.16, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(160,170,230,.7)";
      ctx.beginPath(); ctx.arc(W * 0.3, H * 0.33, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    /* 먼 언덕 실루엣 */
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = rgb(p.hill);
    var off = (G.camX * 6) % 400;
    ctx.beginPath();
    ctx.moveTo(-20, H);
    for (var x = -20; x <= W + 20; x += 20) {
      var y = H * 0.88 + Math.sin((x + off) * 0.012) * H * 0.035 + Math.sin((x + off) * 0.027) * H * 0.015;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W + 20, H);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawSteps(p, now) {
    var kmin = Math.max(0, Math.floor(G.camY) - 6);
    var kmax = Math.min(G.path.xs.length - 2, Math.floor(G.camY) + 7);
    for (var k = kmin; k <= kmax; k++) {
      var s = stepScreen(k);
      if (s.x < -SW * 2 || s.x > W + SW * 2) continue;
      var top = p.top, left = p.left, right = p.right;
      if (k === 0) { top = [Math.min(255, p.top[0] + 4), Math.min(255, p.top[1] + 2), p.top[2]]; }
      else if (k % 2 === 1) { left = [Math.max(0, p.left[0] - 8), Math.max(0, p.left[1] - 8), Math.max(0, p.left[2] - 8)]; }
      var isNext = (k === G.k + 1) && (G.phase === "play" || G.phase === "count");
      var pulse = 0;
      if (isNext) {
        pulse = 0.5 + 0.5 * Math.sin(now * 0.007);
        top = [lerp(p.top[0], p.accent[0], 0.55 + 0.25 * pulse), lerp(p.top[1], p.accent[1], 0.55 + 0.25 * pulse), lerp(p.top[2], p.accent[2], 0.55 + 0.25 * pulse)];
        left = [lerp(p.left[0], p.accent[0], 0.35), lerp(p.left[1], p.accent[1], 0.35), lerp(p.left[2], p.accent[2], 0.35)];
        right = [lerp(p.right[0], p.accent[0], 0.3), lerp(p.right[1], p.accent[1], 0.3), lerp(p.right[2], p.accent[2], 0.3)];
      }
      var c = {
        top: rgb(top), topHi: rgb([Math.min(255, top[0] + 16), Math.min(255, top[1] + 16), Math.min(255, top[2] + 16)]),
        left: rgb(left), right: rgb(right)
      };
      var scale = (k === 0) ? 1.12 : 1;
      drawBlock(s.x, s.y, c, scale, isNext ? p.accent : null, pulse);
      if (isNext) {
        var dir = G.path.dirs[k];
        drawArrow(s.x, s.y, dir, rgb(p.accent), pulse);
      }
    }
  }

  function drawBlock(sx, sy, c, scale, glow, pulse) {
    var sw = SW * scale, sh = SH * scale, dp = DEPTH * scale;
    ctx.save();
    if (glow) { ctx.shadowColor = rgba(glow, 0.85); ctx.shadowBlur = 14 + 8 * pulse; }
    ctx.fillStyle = c.left;
    ctx.beginPath();
    ctx.moveTo(sx - sw, sy); ctx.lineTo(sx, sy + sh); ctx.lineTo(sx, sy + sh + dp); ctx.lineTo(sx - sw, sy + dp);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = c.right;
    ctx.beginPath();
    ctx.moveTo(sx + sw, sy); ctx.lineTo(sx, sy + sh); ctx.lineTo(sx, sy + sh + dp); ctx.lineTo(sx + sw, sy + dp);
    ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    var grd = ctx.createLinearGradient(sx - sw, sy - sh, sx + sw, sy + sh);
    grd.addColorStop(0, c.topHi);
    grd.addColorStop(1, c.top);
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.moveTo(sx, sy - sh); ctx.lineTo(sx + sw, sy); ctx.lineTo(sx, sy + sh); ctx.lineTo(sx - sw, sy);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.28)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx - sw, sy); ctx.lineTo(sx, sy + sh); ctx.lineTo(sx + sw, sy);
    ctx.stroke();
    ctx.restore();
  }

  function drawArrow(sx, sy, dir, col, pulse) {
    var a = 0.62 + 0.38 * pulse;
    ctx.save();
    ctx.translate(sx, sy - 1);
    ctx.globalAlpha = a;
    ctx.fillStyle = col;
    var u = dir * (SW * 0.34);
    ctx.beginPath();
    ctx.moveTo(u, 0);
    ctx.lineTo(-u * 0.45, -SH * 0.6);
    ctx.lineTo(-u * 0.45, SH * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawPlayer(p, now) {
    var from = stepScreen(G.jumpFrom), to = stepScreen(G.jumpTo);
    var px, py, rot = 0, alpha = 1, stretch = 1, hopY = 0;
    var floorX, floorY, arcT = 0;

    if (G.phase === "falling" || G.state === "fall") {
      var base = stepScreen(G.k);
      px = base.x + G.fallX;
      py = base.y + G.fallY;
      rot = G.fallRot;
      alpha = clamp(1 - (G.fallT - 0.45) / 0.4, 0, 1);
      floorX = base.x; floorY = base.y + Math.max(0, G.fallY);
    } else if (G.state === "jump") {
      var u = G.jumpT;
      var e = u * u * (3 - 2 * u);
      px = lerp(from.x, to.x, e);
      py = lerp(from.y, to.y, e) - Math.sin(Math.PI * u) * DY * 1.75;
      floorX = lerp(from.x, to.x, e);
      floorY = lerp(from.y, to.y, e);
      arcT = Math.sin(Math.PI * u);
      stretch = 1 + 0.12 * Math.sin(Math.PI * u);
      rot = (G.path.dirs[G.k] * 0.08) * Math.sin(Math.PI * u);
    } else {
      px = to.x; py = to.y - Math.abs(Math.sin(now * 0.003)) * 1.6;
      floorX = to.x; floorY = to.y;
      if (G.landT < 1) {
        var sq = Math.sin(Math.PI * G.landT);
        stretch = 1 - 0.18 * sq;
      }
    }

    /* 턴 애니메이션(2D 플립 + 살짝 점프) */
    var sx;
    if (G.turnT < 1 && G.phase !== "falling") {
      var tt = 1 - Math.pow(1 - G.turnT, 2);
      sx = G.face * (-1 + 2 * tt);
      hopY = Math.sin(Math.PI * G.turnT) * 7;
    } else {
      sx = G.face;
    }
    py -= hopY;

    /* 그림자 */
    var shW = SW * 0.46 * (1 - 0.3 * arcT);
    ctx.save();
    ctx.globalAlpha = 0.22 * alpha;
    ctx.fillStyle = "#0f1a2c";
    ctx.beginPath();
    ctx.ellipse(floorX, floorY + 3, shW, shW * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    var blink = (now % 3600) > 3440;
    drawChar(px, py, sx, rot, alpha, stretch, blink, p);

    /* 머리 위 방향 화살표 */
    if (G.phase !== "falling") {
      var ch = Math.max(30, SH * 2.15);
      var ay = py - ch * 1.06 - Math.sin(now * 0.005) * 2;
      ctx.save();
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = "#ffd76a";
      ctx.strokeStyle = "rgba(15,26,44,.35)";
      ctx.lineWidth = 1.5;
      var u2 = G.face * 8;
      ctx.beginPath();
      ctx.moveTo(px + u2, ay);
      ctx.lineTo(px - u2 * 0.55, ay - 6.5);
      ctx.lineTo(px - u2 * 0.55, ay + 6.5);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }

  function roundRect(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function drawChar(px, py, faceScale, rot, alpha, stretch, blink, p) {
    var ch = Math.max(30, SH * 2.15);
    var R = ch * 0.42, BH = ch * 0.5;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(px, py);
    ctx.rotate(rot);
    var sxf = Math.abs(faceScale) < 0.08 ? (faceScale < 0 ? -0.08 : 0.08) : faceScale;
    ctx.scale(sxf, stretch);
    ctx.translate(0, -ch * 0.02);

    /* 발 */
    ctx.fillStyle = "#22375a";
    ctx.beginPath(); ctx.ellipse(-R * 0.42, 0, R * 0.27, R * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(R * 0.42, 0, R * 0.27, R * 0.16, 0, 0, Math.PI * 2); ctx.fill();

    /* 몸통 (복숭아 그라데이션) */
    var by = -ch * 0.5;
    var grd = ctx.createLinearGradient(0, by - BH, 0, by + BH);
    grd.addColorStop(0, "#ffa274");
    grd.addColorStop(1, "#ff5f70");
    ctx.fillStyle = grd;
    roundRect(ctx, -R, by - BH, R * 2, BH * 2, R * 0.92);
    ctx.fill();

    /* 배 하이라이트 */
    ctx.fillStyle = "rgba(255,245,228,.9)";
    ctx.beginPath();
    ctx.ellipse(0, by + BH * 0.3, R * 0.6, BH * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();

    /* 눈 (바라보는 쪽으로 살짝 치우침 → 스케일 반전으로 방향 표현) */
    var f = R * 0.13, ex = f, ey = by - BH * 0.16;
    if (!blink) {
      ctx.fillStyle = "#152238";
      ctx.beginPath(); ctx.ellipse(ex - R * 0.3, ey, R * 0.17, R * 0.25, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(ex + R * 0.3, ey, R * 0.17, R * 0.25, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(ex - R * 0.26, ey - R * 0.08, R * 0.065, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(ex + R * 0.34, ey - R * 0.08, R * 0.065, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.strokeStyle = "#152238";
      ctx.lineWidth = Math.max(1.6, R * 0.09);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(ex - R * 0.44, ey); ctx.lineTo(ex - R * 0.16, ey);
      ctx.moveTo(ex + R * 0.16, ey); ctx.lineTo(ex + R * 0.44, ey);
      ctx.stroke();
    }

    /* 볼터치 */
    ctx.fillStyle = "rgba(255,138,150,.6)";
    ctx.beginPath(); ctx.ellipse(ex - R * 0.66, by + BH * 0.08, R * 0.15, R * 0.095, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(ex + R * 0.66, by + BH * 0.08, R * 0.15, R * 0.095, 0, 0, Math.PI * 2); ctx.fill();

    /* 입 */
    ctx.strokeStyle = "#152238";
    ctx.lineWidth = Math.max(1.4, R * 0.075);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(ex, by + BH * 0.08, R * 0.16, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    /* 금색 머리띠 */
    ctx.strokeStyle = "#f2c14e";
    ctx.lineWidth = Math.max(2.6, R * 0.17);
    ctx.beginPath();
    ctx.moveTo(-R * 0.84, by - BH * 0.66);
    ctx.quadraticCurveTo(0, by - BH * 0.98, R * 0.84, by - BH * 0.66);
    ctx.stroke();

    ctx.restore();
  }

  function drawParticles() {
    var i;
    for (i = 0; i < G.particles.length; i++) {
      var q = G.particles[i];
      ctx.save();
      ctx.globalAlpha = clamp(q.life / q.max, 0, 1) * 0.9;
      ctx.fillStyle = q.col;
      ctx.beginPath();
      ctx.arc(q.x, q.y, q.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (i = 0; i < G.pops.length; i++) {
      var p = G.pops[i];
      ctx.save();
      ctx.globalAlpha = clamp(p.life / p.max * 1.4, 0, 1);
      ctx.font = "700 16px 'Noto Sans KR', 'Malgun Gothic', sans-serif";
      ctx.textAlign = "center";
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = "rgba(15,26,44,.55)";
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.col;
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    }
  }

  /* ── 결과 ──────────────────────────────────────────── */
  function showResult() {
    clearTimers();
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    if (!G) return;
    G.phase = "result";
    var score = G.score, stairs = G.stairs, maxCombo = G.maxCombo;
    var reason = G.failReason || "wrong";
    var g = gradeFor(score);
    var gi = GRADE_INFO[g];
    var prevBest = G.best ? Number(G.best.score || 0) : 0;
    var isBest = score > 0 && score > prevBest;
    var bestScore = isBest ? score : prevBest;
    if (isBest) {
      saveBest({ score: score, stairs: stairs, combo: maxCombo, grade: g, date: kstDateKey() });
      sfxBest();
    }
    var code = "STAIR-" + score + "-" + g;
    var detail = L(stairs + "계단 · 콤보 " + maxCombo, stairs + " stairs · combo " + maxCombo);
    var reasonTxt = reason === "time"
      ? L("타이머가 바닥나 더 오르지 못했습니다.", "The timer ran out before the next step.")
      : L("방향이 엇갈려 계단을 헛디뎠습니다.", "A wrong direction — you slipped off the step.");
    var shareLine = L("정상으로! " + score + "점 · 등급 " + g + " · " + stairs + "계단 · 최고 콤보 " + maxCombo, "To the Top! " + score + " pts · Grade " + g + " · " + stairs + " stairs · best combo " + maxCombo);
    var copyText = shareLine + "\n" + code + "\n" + location.origin + location.pathname;
    var shareText = L("정상으로! " + score + "점 (" + g + ")", "To the Top! " + score + " pts (" + g + ")") + " · " + code;
    var summary = L(
      "계단 " + stairs + "개를 올라 " + score + "점을 얻었습니다. 최고 콤보 " + maxCombo + ". " + reasonTxt,
      "Climbed " + stairs + " stairs for " + score + " points. Best combo " + maxCombo + ". " + reasonTxt
    );

    root.innerHTML = '<div class="q-stage result-card es-result">' +
      '<div class="result-kicker">TO THE TOP · NO.41 · RESULT</div>' +
      '<h2 class="result-type"><span>' + esc(gi.label) + '</span></h2>' +
      '<p class="result-tagline">' + esc(reasonTxt) + (isBest && score > 0 ? ' · ' + esc(L("새 최고 기록!", "New best!")) : '') + '</p>' +
      '<div class="tp-big"><b>' + score.toLocaleString("ko-KR") + '</b><span>' + esc(L("점", "pts")) + '</span></div>' +
      '<div class="score-ring"><div class="score-facts">' +
        '<div><span>' + esc(L("오른 계단", "Stairs climbed")) + '</span><b>' + stairs + '</b></div>' +
        '<div><span>' + esc(L("최고 콤보", "Best combo")) + '</span><b>' + maxCombo + '</b></div>' +
        '<div><span>' + esc(L("등급", "Grade")) + '</span><b>' + esc(g) + '</b></div>' +
        '<div><span>' + esc(L("최고 기록", "Best score")) + '</span><b>' + bestScore.toLocaleString("ko-KR") + esc(L("점", " pts")) + '</b></div>' +
      '</div></div>' +
      '<div class="result-body"><p>' + esc(summary) + '</p></div>' +
      '<div class="result-col" style="margin-top:6px"><h4>↻ ' + esc(gi.label) + '</h4><p style="margin:0;font-size:14.5px;line-height:1.8">' + esc(gi.tip) + '</p></div>' +
      '<div class="cg-result-extra"><p class="cg-code">' + esc(code) + '</p></div>' +
      '<div class="result-actions">' +
        '<button type="button" class="btn btn-primary btn-sm" id="esAgain">' + esc(L("다시 하기", "Try again")) + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="esCopy">' + esc(L("결과 복사", "Copy result")) + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="esShare">' + esc(L("결과 공유", "Share")) + '</button>' +
      '</div>' +
      '<p class="cg-note">' + esc(L("참고용 아케이드 놀이 기록이며 의학·심리 진단이 아닙니다. 기록은 기기·입력 방식에 따라 달라질 수 있습니다.", "For fun only — not a medical or psychological diagnosis. Results may vary by device and input.")) + '</p>' +
      '</div>';

    document.getElementById("esAgain").addEventListener("click", startGame);
    document.getElementById("esCopy").addEventListener("click", function () { if (window.QACopy) window.QACopy(copyText, L("결과가 복사되었습니다", "Result copied")); });
    document.getElementById("esShare").addEventListener("click", function () {
      if (window.QAShare) window.QAShare(L("정상으로! 기록", "To the Top! result"), shareText, location.origin + location.pathname);
      else if (window.QACopy) window.QACopy(copyText, L("결과 링크가 복사되었습니다", "Result link copied"));
    });

    if (window.PGLeaderboard && window.PGLeaderboard.attach) window.PGLeaderboard.attach(root, TEST_ID, score, detail);
  }

  /* ── 읽기 전용 상태 스냅샷(검증용) ─────────────────── */
  window.PG_ENDLESS_STAIRS = {
    snapshot: function () {
      if (!G) return null;
      return {
        phase: G.phase, state: G.state, started: G.started, stairs: G.stairs, score: G.score,
        combo: G.combo, maxCombo: G.maxCombo, face: G.face, timer: Math.round(G.timer * 1000) / 1000,
        nextDir: G.path.dirs[G.k + 1], upcoming: G.path.dirs.slice(G.k + 1, G.k + 21), failReason: G.failReason,
        previewK: G.previewK == null ? null : G.previewK
      };
    },
    /* 고도별 배경(낮→노을→밤→우주) 미리보기 — 경로·점수·타이머에는 영향 없음 */
    previewAltitude: function (k) {
      if (!G) return false;
      G.previewK = (k == null) ? null : Number(k);
      return true;
    }
  };

  injectCss();
  renderIntro();
})();
