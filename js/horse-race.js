/* 팔레트 : PLAYGROUND — 팔레트 더비: 경마 레이스 (NO.47 · /horse-race)
 * 6마리 경주마 · 날씨(맑음/흐림/비) × 컨디션(최상/양호/보통) → 몬테카를로 600판으로 예상 배율 산출
 * 1,200m 2D Canvas 실시간 중계: 출발 게이트 카운트다운 · 트랙 스크롤 · 관중석 · 먼지/비 파티클
 * 다리가 움직이는 말 달리기 애니메이션 · 실시간 순위·하이라이트 자막 · 포토 피니시 슬로모션
 * 응원 탭 기세 게이지 · Web Audio 효과음(출발 총성·말발굽·환호, 음소거 토글)
 * 결과 순위표·적중 포인트·연승 기록·결과 카드 복사 · 저장: localStorage(pg_horse_race_v1)
 * 기록: PGLeaderboard("horse_race") — 닉네임 옆 전설의 알 대표 배지 호환 */
(function () {
  "use strict";
  var root = document.getElementById("hrApp");
  if (!root) return;

  /* ── 언어 · 공통 유틸 ───────────────────────────────── */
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
  var DEV = false;
  try { DEV = new URLSearchParams(location.search).get("dev") === "1"; } catch (e) {}
  function T(s) {
    try { if (window.PGI18n && typeof window.PGI18n.t === "function") return window.PGI18n.t(s); } catch (e) {}
    return s;
  }
  var LOC = { ko: "ko-KR", en: "en-US", ja: "ja-JP", "zh-CN": "zh-CN", es: "es-ES", fr: "fr-FR" };
  var UNIT_PTS = { ko: "점", en: " pts", ja: "点", "zh-CN": " 分", es: " pts", fr: " pts" };
  var NUM_PFX = { ko: "번", en: "No.", ja: "番", "zh-CN": "号", es: "Nº", fr: "Nº" };
  function fmtN(n) { try { return Number(n).toLocaleString(LOC[SITE_LANG] || "en-US"); } catch (e) { return String(n); } }
  function pts(n) { return fmtN(n) + (UNIT_PTS[SITE_LANG] || UNIT_PTS.en); }
  function numPfx(no) { return SITE_LANG === "ko" ? (no + "번") : ((NUM_PFX[SITE_LANG] || NUM_PFX.en) + no); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function mkRng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function shade(hex, amt) {
    var h = String(hex).replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    function mix(c) { return Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt); }
    return "rgb(" + mix(r) + "," + mix(g) + "," + mix(b) + ")";
  }

  /* ── 출전마 6마리 ──────────────────────────────────── */
  var HORSES = [
    { no: 1, id: "beonga", ko: "번개", en: "Volt", ja: "雷光", "zh-CN": "闪电", es: "Relámpago", fr: "Éclair",
      body: "#7c5cff", mane: "#3d2a9e", hi: "#b6a5ff", cloth: "#f3efff", ink: "#4a33c9",
      speed: 95, stamina: 60, kick: 68, style: { ko: "선행형", en: "Front-runner", ja: "先行型", "zh-CN": "领跑型", es: "Puntera", fr: "Meneuse" } },
    { no: 2, id: "yuseong", ko: "유성", en: "Meteor", ja: "流星", "zh-CN": "流星", es: "Meteoro", fr: "Météore",
      body: "#ff8a3d", mane: "#a8470c", hi: "#ffc08c", cloth: "#fff3e6", ink: "#c1560f",
      speed: 72, stamina: 70, kick: 97, style: { ko: "추입형", en: "Closer", ja: "追込型", "zh-CN": "追赶型", es: "Remontadora", fr: "Finisseuse" } },
    { no: 3, id: "jilpung", ko: "질풍", en: "Gale", ja: "疾風", "zh-CN": "疾风", es: "Ráfaga", fr: "Rafale",
      body: "#12a5a5", mane: "#075a5a", hi: "#7fe3dd", cloth: "#e8fffd", ink: "#0a6f6f",
      speed: 80, stamina: 79, kick: 72, style: { ko: "균형형", en: "All-rounder", ja: "バランス型", "zh-CN": "均衡型", es: "Equilibrada", fr: "Polyvalente" } },
    { no: 4, id: "baekseol", ko: "백설", en: "Snow", ja: "白雪", "zh-CN": "白雪", es: "Nieve", fr: "Neige",
      body: "#d7e9fb", mane: "#6e93bd", hi: "#ffffff", cloth: "#ffffff", ink: "#3f6ea3", light: true,
      speed: 74, stamina: 80, kick: 81, style: { ko: "균형형", en: "All-rounder", ja: "バランス型", "zh-CN": "均衡型", es: "Equilibrada", fr: "Polyvalente" } },
    { no: 5, id: "jeokto", ko: "적토", en: "Blaze", ja: "赤兎", "zh-CN": "赤兔", es: "Brasa", fr: "Braise",
      body: "#e5484d", mane: "#7c1619", hi: "#ff9a9c", cloth: "#ffeceb", ink: "#b02a2f",
      speed: 90, stamina: 68, kick: 67, style: { ko: "선행형", en: "Front-runner", ja: "先行型", "zh-CN": "领跑型", es: "Puntera", fr: "Meneuse" } },
    { no: 6, id: "keulrobeo", ko: "클로버", en: "Clover", ja: "クローバー", "zh-CN": "四叶草", es: "Trébol", fr: "Trèfle",
      body: "#2fa45a", mane: "#14532a", hi: "#8ee6a9", cloth: "#effff2", ink: "#1c7a3e",
      speed: 64, stamina: 94, kick: 82, style: { ko: "스태미나형", en: "Stayer", ja: "スタミナ型", "zh-CN": "耐力型", es: "Resistente", fr: "Endurante" } }
  ];

  /* ── 컨디션 · 날씨 ─────────────────────────────────── */
  var COND = [
    { mult: 1.02, emoji: "☀️", ko: "최상", en: "Peak", ja: "絶好", "zh-CN": "最佳", es: "Óptima", fr: "Forme" },
    { mult: 1.005, emoji: "🌤️", ko: "양호", en: "Good", ja: "良好", "zh-CN": "良好", es: "Buena", fr: "Bonne" },
    { mult: 0.99, emoji: "⛅", ko: "보통", en: "Fair", ja: "普通", "zh-CN": "一般", es: "Normal", fr: "Normale" }
  ];
  var WEATHER = [
    { emoji: "☀️", ko: "맑음", en: "Sunny", ja: "晴れ", "zh-CN": "晴", es: "Soleado", fr: "Ensoleillé",
      desc: { ko: "빠른 마른 트랙 · 스피드형이 조금 유리", en: "Fast dry track · front-runners get a small edge", ja: "速い乾いた馬場・スピード型が少し有利", "zh-CN": "干燥快速赛道 · 领跑型稍占优势", es: "Pista seca y rápida · las punteras tienen una ligera ventaja", fr: "Piste sèche et rapide · les meneuses ont un léger avantage" } },
    { emoji: "☁️", ko: "흐림", en: "Cloudy", ja: "曇り", "zh-CN": "阴", es: "Nublado", fr: "Nuageux",
      desc: { ko: "선선한 트랙 · 막판 스퍼트가 잘 터진다", en: "Cool air · late kicks land harder", ja: "涼しい馬場・終盤のスパートが決まりやすい", "zh-CN": "凉爽赛道 · 末段冲刺更易发挥", es: "Aire fresco · los remates finales funcionan mejor", fr: "Air frais · les sprints finaux portent mieux" } },
    { emoji: "🌧️", ko: "비", en: "Rain", ja: "雨", "zh-CN": "雨", es: "Lluvia", fr: "Pluie",
      desc: { ko: "젖은 진흙 트랙 · 스태미나형이 유리", en: "Wet, muddy track · stayers get an edge", ja: "濡れた泥馬場・スタミナ型が有利", "zh-CN": "湿滑泥地 · 耐力型占优", es: "Pista mojada y fangosa · las resistentes tienen ventaja", fr: "Piste mouillée et boueuse · les endurantes ont l'avantage" } }
  ];
  function hName(h) { return SITE_LANG === "ko" ? h.ko : (h[SITE_LANG] || h.en); }
  function hStyle(h) { return h.style[SITE_LANG] || h.style.en; }
  function condName(i) { var c = COND[i]; return SITE_LANG === "ko" ? c.ko : (c[SITE_LANG] || c.en); }
  function wName(i) { var w = WEATHER[i]; return SITE_LANG === "ko" ? w.ko : (w[SITE_LANG] || w.en); }
  function wDesc(i) { return WEATHER[i].desc[SITE_LANG] || WEATHER[i].desc.en; }

  /* ── 레이스 모델 (1,200m · 평균 우승 24초) ─────────────── */
  var TARGET_T = 24;
  var WORLD_PX = 5200;
  var MIN_STAKE = 100;
  var START_POINTS = 10000;
  var RECHARGE = 5000;
  var MC_N = 600;

  function weatherFactor(w, sp, st, kk) {
    if (w === 0) return 1 + 0.015 * (sp - 0.78);
    if (w === 1) return 1 + 0.015 * (kk - 0.75);
    return 1 + 0.015 * (st - 0.78) - 0.003 * (sp - 0.78);
  }
  function buildRunner(h, condIdx, w, rng) {
    var sp = h.speed / 100, st = h.stamina / 100, kk = h.kick / 100;
    var power = 0.45 * sp + 0.30 * st + 0.25 * kk;
    var overall = (1 + 1.6 * (power - 0.775)) * COND[condIdx].mult * weatherFactor(w, sp, st, kk) * (0.945 + rng() * 0.11);
    var r = {
      horse: h, no: h.no, cond: condIdx, overall: overall,
      early: 0.10 * (sp - 0.74), kickA: 0.30 * (kk - 0.74), stay: 0.20 * (st - 0.74),
      surgeAt: rng() < 0.35 ? (4 + rng() * 13) : -99, surgeA: 0.025 + rng() * 0.035,
      ph1: rng() * 6.283, ph2: rng() * 6.283,
      progress: 0, finishT: null, cheer: 0, gphase: rng() * 6.283, dustAcc: 0
    };
    r.norm = 1 / (1 + r.early * 0.12496 + r.stay * 0.29 + r.kickA * 0.235);
    return r;
  }
  function rawShape(r, p, t) {
    var s = 1;
    s += r.early * Math.exp(-t / 3.0);
    var late = Math.max(0, (p - 0.42) / 0.58); late = late * late * (3 - 2 * late); s += r.stay * late;
    var k = Math.min(1, Math.max(0, (p - 0.68) / 0.17)); k = k * k * (3 - 2 * k); s += r.kickA * k;
    if (r.surgeAt > 0) { var u = (t - r.surgeAt) / 1.6; if (u > 0 && u < 1) s += r.surgeA * Math.sin(Math.PI * u); }
    s *= 1 + 0.020 * Math.sin(1.9 * t + r.ph1) + 0.015 * Math.sin(4.7 * t + r.ph2);
    return s;
  }
  function speedAt(r, t, p) {
    return (1 / TARGET_T) * r.overall * rawShape(r, p, t) * r.norm;
  }
  function simWinner(rs) {
    var n = rs.length, times = [], left = n, t = 0, i, j;
    for (i = 0; i < n; i++) times.push(-1);
    var first = 0;
    while (left > 0 && t < 70) {
      t += 0.25;
      for (j = 0; j < n; j++) {
        if (times[j] >= 0) continue;
        var p = rs[j].progress > 1 ? 1 : rs[j].progress;
        rs[j].progress += speedAt(rs[j], t, p) * 0.25;
        if (rs[j].progress >= 1) { times[j] = t; left--; if (first === 0 || t < times[first]) { /* keep */ } if (left === n - 1) first = j; }
      }
    }
    return first;
  }
  function estimateProbs(field, weather) {
    var wins = [0, 0, 0, 0, 0, 0], N = MC_N, rng = Math.random;
    for (var i = 0; i < N; i++) {
      var rs = [];
      for (var k = 0; k < field.length; k++) rs.push(buildRunner(field[k].horse, field[k].cond, weather, rng));
      wins[simWinner(rs)]++;
    }
    var out = [];
    for (var j = 0; j < wins.length; j++) out.push(wins[j] / N);
    return out;
  }
  function condRoll() { var x = Math.random(); return x < 0.25 ? 0 : (x < 0.85 ? 1 : 2); }
  function weatherRoll() { var x = Math.random(); return x < 0.45 ? 0 : (x < 0.75 ? 1 : 2); }
  function newRaceDay(forceWeather) {
    var w = (forceWeather != null && forceWeather >= 0 && forceWeather <= 2) ? forceWeather : weatherRoll();
    var field = [];
    for (var i = 0; i < HORSES.length; i++) field.push({ no: HORSES[i].no, horse: HORSES[i], cond: condRoll(), prob: 1 / 6, mult: 6 });
    var probs = estimateProbs(field, w);
    for (var k = 0; k < field.length; k++) {
      var p = Math.max(0.03, probs[k]);
      field[k].prob = p;
      field[k].mult = Math.max(1.3, Math.min(25, Math.round((0.90 / p) * 10) / 10));
    }
    return { id: Date.now(), weather: w, field: field };
  }

  /* ── 하이라이트 자막 템플릿 ─────────────────────────── */
  var CMT = {
    ko: {
      gate: "{no}번 {name}, 출발이 좋다!", lead: "{no}번 {name}, 선두로 나섰다!", half: "절반 통과! 선두는 {no}번 {name}!",
      kick: "{no}번 {name}, 막판 스퍼트!", chase: "{no}번 {name}, 무서운 추격전!", photo: "포토 피니시! 초접전이다!",
      win: "결승선 통과! 1위는 {no}번 {name}!", cheer: "응원 열기 상승! {no}번 {name}, 기세가 오른다!"
    },
    en: {
      gate: "{no} {name} is off to a great start!", lead: "{no} {name} takes the lead!", half: "Halfway! {no} {name} leads the pack!",
      kick: "{no} {name} turns on the late kick!", chase: "{no} {name} is charging up the field!", photo: "Photo finish! Too close to call!",
      win: "Across the line! {no} {name} wins!", cheer: "The crowd roars! {no} {name} surges ahead!"
    },
    ja: {
      gate: "{no}番 {name}、好スタート！", lead: "{no}番 {name}、先頭に立った！", half: "中間点通過！先頭は{no}番 {name}！",
      kick: "{no}番 {name}、ここから末脚スパート！", chase: "{no}番 {name}、凄まじい追い上げ！", photo: "フォトフィニッシュ！大接戦！",
      win: "ゴールイン！1着は{no}番 {name}！", cheer: "応援の熱が上昇！{no}番 {name}、勢いが増す！"
    },
    "zh-CN": {
      gate: "{no}号 {name}，起步漂亮！", lead: "{no}号 {name}，冲到最前面！", half: "通过半程！领先的是{no}号 {name}！",
      kick: "{no}号 {name}，末段发力冲刺！", chase: "{no}号 {name}，猛烈追击！", photo: "终点摄影！难分难解！",
      win: "冲过终点！第一名是{no}号 {name}！", cheer: "助威热潮升温！{no}号 {name}，气势更盛！"
    },
    es: {
      gate: "¡{no} {name} sale con un gran arranque!", lead: "¡{no} {name} se pone en cabeza!", half: "¡Mitad de carrera! ¡Lidera {no} {name}!",
      kick: "¡{no} {name} lanza el remate final!", chase: "¡{no} {name} llega como un huracán!", photo: "¡Foto finish! ¡Demasiado cerca!",
      win: "¡Cruza la meta! ¡Gana {no} {name}!", cheer: "¡El público estalla! ¡{no} {name} cobra impulso!"
    },
    fr: {
      gate: "{no} {name} prend un excellent départ !", lead: "{no} {name} passe en tête !", half: "Mi-parcours ! {no} {name} mène la course !",
      kick: "{no} {name} déclenche son sprint final !", chase: "{no} {name} revient à toute vitesse !", photo: "Photo finish ! Ils sont au coude-à-coude !",
      win: "Ligne franchie ! {no} {name} s'impose !", cheer: "La foule s'enflamme ! {no} {name} gagne en élan !"
    }
  };
  function cmt(kind, r) {
    var tab = CMT[SITE_LANG] || CMT.en;
    return String(tab[kind] || "").replace("{no}", String(r.no)).replace("{name}", hName(r.horse));
  }

  /* ── 저장 상태 ─────────────────────────────────────── */
  var STORE_KEY = DEV ? "pg_horse_race_v1_dev" : "pg_horse_race_v1";
  function freshState() {
    return { v: 1, points: START_POINTS, streak: 0, bestStreak: 0, races: 0, hits: 0, netGain: 0, muted: false, pending: null };
  }
  function loadState() {
    var s = freshState();
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return s;
      var p = JSON.parse(raw);
      if (!p || typeof p !== "object") return s;
      if (typeof p.points === "number" && isFinite(p.points)) s.points = Math.max(0, Math.round(p.points));
      if (typeof p.streak === "number") s.streak = Math.max(0, Math.round(p.streak));
      if (typeof p.bestStreak === "number") s.bestStreak = Math.max(s.streak, Math.round(p.bestStreak));
      if (typeof p.races === "number") s.races = Math.max(0, Math.round(p.races));
      if (typeof p.hits === "number") s.hits = Math.max(0, Math.round(p.hits));
      if (typeof p.netGain === "number" && isFinite(p.netGain)) s.netGain = Math.round(p.netGain);
      s.muted = !!p.muted;
      if (p.pending && typeof p.pending.stake === "number" && p.pending.stake > 0) {
        /* 레이스 도중 새로고침되면 투입한 포인트를 돌려준다 */
        s.points += Math.round(p.pending.stake);
      }
    } catch (e) {}
    return s;
  }
  function saveState() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
  }
  var state = loadState();
  saveState();

  /* ── Web Audio (외부 음원 0) ─────────────────────────── */
  var AC = null, noiseBuf = null;
  function actx() {
    if (AC) return AC;
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try { AC = new C(); } catch (e) { return null; }
    return AC;
  }
  function resumeAC() { if (AC && AC.state === "suspended") { try { AC.resume(); } catch (e) {} } }
  function tone(freq, dur, type, vol, when, slideTo, att) {
    if (state.muted) return;
    var c = actx(); if (!c) return;
    resumeAC();
    var t0 = c.currentTime + (when || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    var a = att == null ? 0.008 : att;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol || 0.08), t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.04);
  }
  function noise(dur, vol, when, hp, lp) {
    if (state.muted) return;
    var c = actx(); if (!c) return;
    resumeAC();
    if (!noiseBuf) {
      var len = Math.floor(c.sampleRate * 1.6);
      noiseBuf = c.createBuffer(1, len, c.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    var t0 = c.currentTime + (when || 0);
    var src = c.createBufferSource(); src.buffer = noiseBuf;
    src.loop = true;
    var f = c.createBiquadFilter();
    f.type = hp ? "highpass" : (lp ? "lowpass" : "bandpass");
    f.frequency.setValueAtTime(hp || lp || 900, t0);
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol || 0.1), t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(c.destination);
    src.start(t0); src.stop(t0 + dur + 0.05);
  }
  var sfx = {
    tick: function () { tone(660, 0.09, "square", 0.05); },
    go: function () { noise(0.24, 0.26, 0, 800, 0); tone(170, 0.2, "triangle", 0.24, 0, 55); tone(1250, 0.09, "square", 0.05, 0.005, 500); },
    hoof: function () { noise(0.035, 0.05, 0, 0, 420); tone(110 + Math.random() * 40, 0.05, "sine", 0.055, 0, 70); },
    cheerTap: function (k) { var f = 460 + k * 3 + Math.random() * 50; tone(f, 0.07, "triangle", 0.05, 0, f * 1.5); noise(0.1, 0.025, 0, 520, 0); },
    crowd: function () { noise(1.6, 0.11, 0, 560, 0); noise(0.9, 0.05, 0.1, 0, 280); },
    win: function () { var seq = [523, 659, 784, 1047, 1319]; for (var i = 0; i < seq.length; i++) tone(seq[i], 0.26, "triangle", 0.075, i * 0.11); noise(1.3, 0.09, 0.05, 560, 0); },
    lose: function () { tone(392, 0.22, "sine", 0.06, 0); tone(311, 0.22, "sine", 0.06, 0.17); tone(247, 0.34, "sine", 0.06, 0.34); },
    photo: function () { tone(1500, 0.03, "square", 0.05); tone(1000, 0.03, "square", 0.05, 0.07); tone(1500, 0.03, "square", 0.05, 0.14); },
    deny: function () { tone(180, 0.12, "sawtooth", 0.035); },
    tap: function () { tone(720, 0.05, "triangle", 0.05); }
  };

  /* ── 화면 상태 ─────────────────────────────────────── */
  var phase = "predict";      /* predict | countdown | racing | result */
  var day = null;
  var pick = null;            /* 고른 말 번호 1..6 */
  var stakeSel = 500;         /* 100 | 500 | 1000 | "all" */
  var race = null;
  var lastResult = null;
  var qaSpeed = 1;
  var uiSpeed = 1;
  var el = {};                /* 자주 쓰는 DOM 참조 */
  var rafId = 0, lastTs = 0;

  function effStake() {
    if (stakeSel === "all") return state.points;
    return Math.min(stakeSel, state.points);
  }
  function pickField() {
    if (!pick || !day) return null;
    for (var i = 0; i < day.field.length; i++) if (day.field[i].no === pick) return day.field[i];
    return null;
  }
  function myRunner() {
    if (!race) return null;
    for (var i = 0; i < race.runners.length; i++) if (race.runners[i].no === race.pickNo) return race.runners[i];
    return null;
  }

  /* ── 셸 구성 ──────────────────────────────────────── */
  function shellHTML() {
    return '<div class="hr-wrap">' +
      '<div class="hr-topbar">' +
        '<div class="hr-logo"><span aria-hidden="true">🏇</span><b>팔레트 더비</b><small>1,200m · NO.47</small></div>' +
        '<div class="hr-topright">' +
          '<span class="hr-stat hr-wchip" id="hrWeatherChip"></span>' +
          '<span class="hr-stat hr-pchip" title="응원 포인트"><i aria-hidden="true">✦</i><b id="hrPts">0</b><span id="hrPtsUnit" class="hr-pts-unit"></span></span>' +
          '<button type="button" class="hr-btn-icon" id="hrMuteBtn" aria-label="소리 끄기" aria-pressed="false">🔊</button>' +
        '</div>' +
      '</div>' +
      '<div class="hr-body" id="hrBody"></div>' +
      '<p class="hr-foot">✦ ' + T("실제 돈이나 재화와 교환되지 않는 놀이용 가상 포인트입니다 · 기록은 이 브라우저에 자동 저장됩니다") + '</p>' +
    '</div>';
  }

  function updateTopbar() {
    if (el.pts) el.pts.textContent = fmtN(state.points);
    if (el.ptsUnit) el.ptsUnit.textContent = UNIT_PTS[SITE_LANG] || UNIT_PTS.en;
    if (el.wchip && day) {
      el.wchip.textContent = WEATHER[day.weather].emoji + " " + wName(day.weather);
    }
    if (el.mute) {
      el.mute.textContent = state.muted ? "🔇" : "🔊";
      el.mute.setAttribute("aria-pressed", state.muted ? "true" : "false");
      el.mute.setAttribute("aria-label", state.muted ? T("소리 켜기") : T("소리 끄기"));
    }
  }

  /* ── 예측 화면 ─────────────────────────────────────── */
  function svgHorse(h) {
    var b = h.body, m = h.mane;
    return '<svg class="hr-svg" viewBox="0 0 80 52" aria-hidden="true">' +
      '<path d="M9 31 C0 24 2 40 7 43 C10 37 12 36 16 35 Z" fill="' + m + '"/>' +
      '<path d="M19 34 L13 49 M26 35 L23 49 M36 35 L41 49 M43 34 L51 47" stroke="' + b + '" stroke-width="5" stroke-linecap="round" fill="none"/>' +
      '<ellipse cx="30" cy="31" rx="17" ry="9" fill="' + b + '"/>' +
      '<path d="M39 26 L50 12 L56 16 L47 33 Z" fill="' + b + '"/>' +
      '<ellipse cx="56" cy="14" rx="8.5" ry="5.6" fill="' + b + '" transform="rotate(20 56 14)"/>' +
      '<path d="M49 9 L50 3 L54 8 Z" fill="' + b + '"/>' +
      '<path d="M40 25 C34 17 28 18 25 22 C32 21 38 25 42 31 Z" fill="' + m + '"/>' +
      '<circle cx="59" cy="12.5" r="1.3" fill="#101826"/>' +
      '<rect x="24" y="25" width="13" height="12" rx="2.5" fill="' + h.cloth + '"/>' +
      '<text x="30.5" y="34.5" font-size="9" font-weight="800" text-anchor="middle" fill="' + h.ink + '" font-family="system-ui,sans-serif">' + h.no + '</text>' +
      '</svg>';
  }
  function statRow(label, val) {
    return '<span class="hr-statrow"><span class="hr-sn">' + T(label) + '</span><span class="hr-sbar"><i style="width:' + val + '%"></i></span><b>' + val + '</b></span>';
  }
  function hcardHTML(f) {
    var h = f.horse, c = COND[f.cond];
    var sel = pick === h.no;
    return '<button type="button" class="hr-hcard' + (sel ? " is-sel" : "") + '" role="radio" aria-checked="' + (sel ? "true" : "false") + '" data-no="' + h.no + '">' +
      '<span class="hr-hhead"><span class="hr-numb' + (h.light ? " lt" : "") + '" style="--c:' + h.body + '">' + h.no + '</span>' +
      '<span class="hr-hname">' + esc(hName(h)) + '</span>' +
      '<span class="hr-hcond">' + c.emoji + ' ' + esc(condName(f.cond)) + '</span></span>' +
      '<span class="hr-hpic">' + svgHorse(h) + '</span>' +
      '<span class="hr-hstyle">' + esc(hStyle(h)) + '</span>' +
      statRow("스피드", h.speed) + statRow("스태미나", h.stamina) + statRow("막판 스퍼트", h.kick) +
      '<span class="hr-hmult"><span>' + T("예상 배율") + '</span><b>×' + f.mult.toFixed(1) + '</b></span>' +
      (sel ? '<span class="hr-hsel" aria-hidden="true">✓</span>' : '') +
    '</button>';
  }
  function chipBtn(v, label) {
    var dis = (typeof v === "number" && v > state.points);
    return '<button type="button" class="hr-chipbtn" data-stake="' + v + '" aria-pressed="' + (String(stakeSel) === String(v) ? "true" : "false") + '"' + (dis ? " disabled" : "") + '>' + label + '</button>';
  }
  function recLine() {
    var r = state.races, h = state.hits, l = SITE_LANG;
    if (l === "ko") return r + "전 " + h + "승";
    if (l === "ja") return r + "戦 " + h + "勝";
    if (l === "zh-CN") return r + " 战 " + h + " 胜";
    if (l === "es") return r + " carreras · " + h + " aciertos";
    if (l === "fr") return r + " courses · " + h + " réussites";
    return r + " runs · " + h + " wins";
  }
  function statLine() {
    var s = state.streak, b = state.bestStreak, l = SITE_LANG;
    var ng = (state.netGain >= 0 ? "+" : "−") + fmtN(Math.abs(state.netGain)) + (UNIT_PTS[l] || UNIT_PTS.en);
    if (l === "ko") return "🔥 연승 " + s + " · 최고 " + b + "연승 · 누적 " + ng;
    if (l === "ja") return "🔥 連勝 " + s + "・最高 " + b + "連勝・累計 " + ng;
    if (l === "zh-CN") return "🔥 连胜 " + s + " · 最高 " + b + " 连胜 · 累计 " + ng;
    if (l === "es") return "🔥 Racha " + s + " · Mejor " + b + " · Neto " + ng;
    if (l === "fr") return "🔥 Série " + s + " · Record " + b + " · Net " + ng;
    return "🔥 Streak " + s + " · Best " + b + " · Net " + ng;
  }
  function payoutLine(f, st) {
    var back = Math.round(st * f.mult), netS = "+" + pts(back - st), l = SITE_LANG, tail;
    if (l === "ko") tail = "적중 시 <b>" + pts(back) + "</b> (순이득 <b>" + netS + "</b>)";
    else if (l === "ja") tail = "的中で <b>" + pts(back) + "</b>（純利益 <b>" + netS + "</b>）";
    else if (l === "zh-CN") tail = "命中可得 <b>" + pts(back) + "</b>（净赚 <b>" + netS + "</b>）";
    else if (l === "es") tail = "si acierta <b>" + pts(back) + "</b> (neto <b>" + netS + "</b>)";
    else if (l === "fr") tail = "si ça passe <b>" + pts(back) + "</b> (net <b>" + netS + "</b>)";
    else tail = "wins <b>" + pts(back) + "</b> (net <b>" + netS + "</b>)";
    return "<b>" + numPfx(f.no) + " " + esc(hName(f.horse)) + " · ×" + f.mult.toFixed(1) + "</b> → " + tail;
  }
  function hallNote(R) {
    var l = SITE_LANG;
    var hn = l === "ko" ? "명예의 전당" : (l === "ja" ? "殿堂" : (l === "zh-CN" ? "名人堂" : (l === "es" ? "Salón de la Fama" : (l === "fr" ? "Panthéon" : "Hall of Fame"))));
    var link = '<a href="#leaderboard">' + hn + ' ↓</a>';
    if (R.newBest) {
      if (l === "ko") return "🏆 새 최고 연승 기록! " + link + "에 자동 등록했어요";
      if (l === "ja") return "🏆 最高連勝記録を更新！" + link + "に自動登録しました";
      if (l === "zh-CN") return "🏆 新的最高连胜纪录！已自动登记到" + link;
      if (l === "es") return "🏆 ¡Nuevo récord de racha! Registrado automáticamente en " + link;
      if (l === "fr") return "🏆 Nouveau record de série ! Inscrit automatiquement au " + link;
      return "🏆 New best streak! Registered automatically in the " + link;
    }
    if (l === "ko") return "🏆 최고 " + R.bestStreak + "연승 · " + link;
    if (l === "ja") return "🏆 最高 " + R.bestStreak + "連勝・" + link;
    if (l === "zh-CN") return "🏆 最高 " + R.bestStreak + " 连胜 · " + link;
    if (l === "es") return "🏆 Mejor racha: " + R.bestStreak + " · Ver " + link;
    if (l === "fr") return "🏆 Meilleure série : " + R.bestStreak + " · Voir " + link;
    return "🏆 Best: " + R.bestStreak + " · View " + link;
  }
  function renderPredict() {
    phase = "predict";
    race = null;
    if (el.body) {
      var w = day.weather;
      var low = state.points < MIN_STAKE;
      var h = '<div class="hr-predict">' +
        '<div class="hr-daybar">' +
          '<div class="hr-daycell"><span class="hr-dayk">' + T("오늘의 트랙") + '</span><b>' + WEATHER[w].emoji + ' ' + esc(wName(w)) + '</b><small>' + esc(wDesc(w)) + '</small></div>' +
          '<div class="hr-daycell"><span class="hr-dayk">' + T("내 전적") + '</span><b>' + recLine() + '</b><small>' + statLine() + '</small></div>' +
        '</div>' +
        '<div class="hr-hgrid" role="radiogroup" aria-label="' + T("우승 예상 말 선택") + '">' +
          day.field.map(hcardHTML).join("") +
        '</div>' +
        '<div class="hr-stakebox">' +
          '<div class="hr-stakelabel"><span>' + T("투입할 응원 포인트") + '</span><b id="hrStakeView"></b></div>' +
          '<div class="hr-chips" id="hrChips">' +
            chipBtn(100, "100") + chipBtn(500, "500") + chipBtn(1000, "1,000") + chipBtn("all", T("전체")) +
          '</div>' +
          '<p class="hr-payout" id="hrPayout"></p>' +
          '<button type="button" class="hr-go" id="hrGoBtn" disabled>🏁 ' + T("출발! · 우승 예측하고 응원하기") + '</button>' +
          '<p class="hr-err" id="hrErr" role="alert"></p>' +
          '<div class="hr-recharge" id="hrRecharge"' + (low ? "" : " hidden") + '>' +
            '<p>' + T("응원 포인트가 부족해요. 무료 응원 포인트 5,000점을 받아 계속 응원할 수 있어요.") + '</p>' +
            '<button type="button" class="btn btn-gold btn-sm" id="hrRechargeBtn">' + T("무료 응원 포인트 +5,000") + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';
      el.body.innerHTML = h;
      bindPredict();
      updatePredictUI();
    }
    updateTopbar();
  }
  function bindPredict() {
    var cards = el.body.querySelectorAll(".hr-hcard");
    for (var i = 0; i < cards.length; i++) {
      cards[i].addEventListener("click", function () {
        var no = Number(this.getAttribute("data-no"));
        pick = (pick === no) ? null : no;
        sfx.tap();
        var all = el.body.querySelectorAll(".hr-hcard");
        for (var k = 0; k < all.length; k++) {
          var on = Number(all[k].getAttribute("data-no")) === pick;
          all[k].setAttribute("aria-checked", on ? "true" : "false");
          all[k].classList.toggle("is-sel", on);
          var old = all[k].querySelector(".hr-hsel");
          if (on && !old) { var sp = document.createElement("span"); sp.className = "hr-hsel"; sp.setAttribute("aria-hidden", "true"); sp.textContent = "✓"; all[k].appendChild(sp); }
          if (!on && old) old.parentNode.removeChild(old);
        }
        updatePredictUI();
      });
    }
    var chips = el.body.querySelectorAll(".hr-chipbtn");
    for (var j = 0; j < chips.length; j++) {
      chips[j].addEventListener("click", function () {
        var v = this.getAttribute("data-stake");
        stakeSel = (v === "all") ? "all" : Number(v);
        for (var k = 0; k < chips.length; k++) chips[k].setAttribute("aria-pressed", chips[k].getAttribute("data-stake") === v ? "true" : "false");
        sfx.tap();
        updatePredictUI();
      });
    }
    var go = el.body.querySelector("#hrGoBtn");
    if (go) go.addEventListener("click", onGo);
    var rc = el.body.querySelector("#hrRechargeBtn");
    if (rc) rc.addEventListener("click", onRecharge);
  }
  function updatePredictUI() {
    if (phase !== "predict" || !el.body) return;
    var f = pickField();
    var st = effStake();
    var sv = el.body.querySelector("#hrStakeView");
    if (sv) sv.textContent = stakeSel === "all" ? (T("전체") + " · " + pts(st)) : pts(st);
    var po = el.body.querySelector("#hrPayout");
    if (po) {
      if (!f) po.innerHTML = T("말을 고르면 적중 시 받을 포인트가 표시됩니다");
      else if (st < MIN_STAKE) po.innerHTML = T("말을 고르면 적중 시 받을 포인트가 표시됩니다");
      else po.innerHTML = payoutLine(f, st);
    }
    var err = el.body.querySelector("#hrErr");
    var go = el.body.querySelector("#hrGoBtn");
    var low = state.points < MIN_STAKE || st < MIN_STAKE;
    var rc = el.body.querySelector("#hrRecharge");
    if (rc) rc.hidden = !(state.points < MIN_STAKE);
    if (go) {
      go.disabled = !(f && st >= MIN_STAKE && st <= state.points && !low);
    }
    if (err) {
      if (state.points < MIN_STAKE) err.textContent = T("보유 포인트가 100점 미만이에요. 무료 응원 포인트를 받아 주세요.");
      else if (st < MIN_STAKE) err.textContent = T("최소 100점부터 투입할 수 있어요.");
      else if (!f) err.textContent = "";
      else err.textContent = "";
    }
  }
  function onRecharge() {
    state.points += RECHARGE;
    saveState();
    updateTopbar();
    /* 칩 활성 상태 갱신 */
    var chips = el.body.querySelectorAll(".hr-chipbtn");
    for (var i = 0; i < chips.length; i++) {
      var v = chips[i].getAttribute("data-stake");
      if (v !== "all") chips[i].disabled = Number(v) > state.points;
    }
    sfx.win();
    if (window.QAToast) window.QAToast("+" + pts(RECHARGE) + " " + T("응원 포인트 지급!"));
    updatePredictUI();
  }

  /* ── 출발 ─────────────────────────────────────────── */
  function onGo() {
    var st = effStake();
    if (!pick || !day) return;
    if (st < MIN_STAKE || st > state.points) { sfx.deny(); return; }
    resumeAC();
    state.points -= st;
    state.pending = { stake: st, pick: pick };
    saveState();
    var field = day.field;
    var runners = [];
    for (var i = 0; i < field.length; i++) {
      var r = buildRunner(field[i].horse, field[i].cond, day.weather, Math.random);
      r.cheer = 0; r.progress = 0; r.finishT = null;
      runners.push(r);
    }
    race = {
      stake: st, pickNo: pick, field: field, runners: runners,
      t: 0, cd: 3.0, cdShown: "", leader: runners[0], lastLeadNo: 0, finishCount: 0, winT: 0,
      flags: {}, slowT: 0, photoDone: false, zoom: 1, hype: 0.2, hoofAcc: 0, gateOpen: 0,
      ended: false, order: null, gphase: 0, rankCheck: 0, lastCmtAt: -9
    };
    phase = "countdown";
    lastResult = null;
    particles = [];
    uiSpeed = 1;
    renderRaceScreen();
    updateTopbar();
    scrollToApp();
    lastTs = 0;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(frame);
  }

  /* ── 레이스 화면 ──────────────────────────────────── */
  function dotsHTML() {
    var out = "";
    for (var i = 0; i < race.runners.length; i++) {
      var h = race.runners[i].horse;
      out += '<span class="hr-pdot r' + ((h.no - 1) % 3) + (h.light ? " lt" : "") + (h.no === race.pickNo ? " mine" : "") + '" data-no="' + h.no + '" style="background:' + h.body + '">' + h.no + '</span>';
    }
    return out;
  }
  function renderRaceScreen() {
    if (!el.body) return;
    el.body.innerHTML = '<div class="hr-race">' +
      '<div class="hr-racebar">' +
        '<div class="hr-lead"><small>' + T("선두") + '</small><b id="hrLeadName"></b></div>' +
        '<div class="hr-ptrack" id="hrPtrack" aria-hidden="true">' + dotsHTML() + '</div>' +
        '<div class="hr-clock"><b id="hrClock">0.0</b><small>' + T("초") + '</small></div>' +
      '</div>' +
      '<div class="hr-canvasbox">' +
        '<canvas id="hrCanvas" class="hr-canvas" aria-label="' + T("경마 레이스 2D 중계 화면") + '"></canvas>' +
        '<div class="hr-big" id="hrBig" aria-hidden="true"></div>' +
        '<div class="hr-pf" id="hrPf" hidden>📸 ' + T("포토 피니시!") + '</div>' +
      '</div>' +
      '<div class="hr-commbox" id="hrCommBox"><span class="hr-commtag">' + T("중계") + '</span><p id="hrComm" aria-live="polite"></p></div>' +
      '<div class="hr-cheerrow">' +
        '<button type="button" class="hr-cheer" id="hrCheerBtn"><span aria-hidden="true">🔥</span><b>' + T("응원하기!") + '</b><small>' + T("연타로 기세 UP") + '</small></button>' +
        '<div class="hr-gaugewrap"><div class="hr-gaugex"><i id="hrGauge"></i></div><div class="hr-gaugexl"><span>' + T("기세 게이지") + '</span><b id="hrGaugePct">0%</b></div></div>' +
        '<button type="button" class="hr-btn-icon hr-spbtn" id="hrSpeedBtn" aria-label="' + T("배속 전환") + '">×1</button>' +
      '</div>' +
    '</div>';
    el.leadName = el.body.querySelector("#hrLeadName");
    el.clock = el.body.querySelector("#hrClock");
    el.dots = el.body.querySelectorAll(".hr-pdot");
    el.big = el.body.querySelector("#hrBig");
    el.pf = el.body.querySelector("#hrPf");
    el.comm = el.body.querySelector("#hrComm");
    el.commBox = el.body.querySelector("#hrCommBox");
    el.gauge = el.body.querySelector("#hrGauge");
    el.gaugePct = el.body.querySelector("#hrGaugePct");
    el.cheerBtn = el.body.querySelector("#hrCheerBtn");
    el.speedBtn = el.body.querySelector("#hrSpeedBtn");
    setupCanvas();
    bindRace();
  }
  function bindRace() {
    if (el.cheerBtn) {
      el.cheerBtn.addEventListener("pointerdown", function (e) { e.preventDefault(); cheerTap(); });
      el.cheerBtn.addEventListener("click", function (e) { e.preventDefault(); });
    }
    if (el.speedBtn) {
      el.speedBtn.addEventListener("click", function () {
        uiSpeed = uiSpeed === 1 ? 2 : 1;
        el.speedBtn.textContent = "×" + uiSpeed;
      });
    }
    document.addEventListener("keydown", onKey);
  }
  function onKey(e) {
    if (phase !== "racing" && phase !== "countdown") return;
    if (e.code === "Space" || e.key === " ") {
      var ae = document.activeElement;
      if (ae && ae.tagName === "BUTTON" && ae !== el.cheerBtn) return;
      e.preventDefault();
      if (phase === "racing") cheerTap();
    }
  }
  function cheerTap() {
    if (phase !== "racing" || !race) return;
    var r = myRunner(); if (!r) return;
    r.cheer = Math.min(100, r.cheer + 9);
    race.hype = Math.min(1, race.hype + 0.12);
    sfx.cheerTap(r.cheer);
    if (r.cheer >= 100 && !race.flags.cheerFull) {
      race.flags.cheerFull = true;
      say(cmt("cheer", r));
    }
  }
  function say(text) {
    if (!el.comm) return;
    el.comm.textContent = text;
    if (el.commBox) {
      el.commBox.classList.remove("pulse");
      void el.commBox.offsetWidth;
      el.commBox.classList.add("pulse");
    }
  }
  function setBig(text, on) {
    if (!el.big) return;
    el.big.textContent = text;
    el.big.classList.toggle("on", !!on);
  }

  /* ── 캔버스 ───────────────────────────────────────── */
  var cv = null, cg = null;
  var view = { W: 0, H: 0, dpr: 1, laneTop: 0, laneH: 0, standTop: 0 };
  var crowdTile = null, rain = [];
  function setupCanvas() {
    cv = document.getElementById("hrCanvas");
    if (!cv) return;
    cg = cv.getContext("2d");
    buildCrowd();
    resizeCanvas();
  }
  function resizeCanvas() {
    if (!cv || !cg) return;
    var box = cv.parentNode;
    var w = Math.max(280, Math.floor(box.clientWidth || cv.clientWidth));
    var h = w >= 760 ? 470 : (w >= 520 ? 424 : 392);
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    cv.style.height = h + "px";
    cg.setTransform(dpr, 0, 0, dpr, 0, 0);
    view.W = w; view.H = h; view.dpr = dpr;
    view.laneTop = Math.round(h * 0.30);
    view.laneH = (h - view.laneTop - 6) / 6;
    view.standTop = view.laneTop - 60;
    if (!rain.length) {
      for (var i = 0; i < 70; i++) rain.push({ x: Math.random() * 900, y: Math.random() * 500, len: 10 + Math.random() * 14, sp: 520 + Math.random() * 320 });
    }
  }
  function buildCrowd() {
    if (crowdTile) return;
    var cols = ["#3d5a80", "#c8553d", "#e0b04a", "#5a8f7b", "#8c6bb1", "#2f4858", "#d98a6c", "#6c8eaf", "#b34e6a", "#4c956c"];
    crowdTile = [];
    var R = mkRng(20261226);
    for (var i = 0; i < 160; i++) {
      crowdTile.push({ x: R() * 640, row: Math.floor(R() * 4), ph: R() * 6.28, c: cols[Math.floor(R() * cols.length)], r: 2.3 + R() * 1.5 });
    }
    crowdTile.sort(function (a, b) { return a.x - b.x; });
  }
  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  function drawCloud(g, x, y, w) {
    var h = w * 0.34;
    g.beginPath();
    g.ellipse(x, y, w * 0.5, h * 0.5, 0, 0, 6.283);
    g.ellipse(x - w * 0.24, y + h * 0.14, w * 0.3, h * 0.4, 0, 0, 6.283);
    g.ellipse(x + w * 0.26, y + h * 0.12, w * 0.32, h * 0.42, 0, 0, 6.283);
    g.fill();
  }
  function drawSky(W, wx, time) {
    var g = cg, hmax = view.standTop + 16;
    var gr = g.createLinearGradient(0, -20, 0, hmax);
    if (wx === 0) { gr.addColorStop(0, "#63b0ee"); gr.addColorStop(0.6, "#aedbfa"); gr.addColorStop(1, "#e6f4ff"); }
    else if (wx === 1) { gr.addColorStop(0, "#879db4"); gr.addColorStop(0.6, "#c3d0dd"); gr.addColorStop(1, "#e4e9ef"); }
    else { gr.addColorStop(0, "#48596f"); gr.addColorStop(0.6, "#7d90a4"); gr.addColorStop(1, "#a9b4c0"); }
    g.fillStyle = gr; g.fillRect(-80, -80, W + 160, hmax + 80);
    if (wx === 0) {
      var sx = W * 0.82, sy = 44;
      g.fillStyle = "rgba(255,236,170,.35)"; g.beginPath(); g.arc(sx, sy, 38 + Math.sin(time * 1.2) * 2, 0, 6.283); g.fill();
      g.fillStyle = "rgba(255,240,180,.95)"; g.beginPath(); g.arc(sx, sy, 21, 0, 6.283); g.fill();
    }
    g.fillStyle = wx === 0 ? "rgba(255,255,255,.88)" : (wx === 1 ? "rgba(238,243,248,.85)" : "rgba(205,214,224,.8)");
    for (var i = 0; i < 4; i++) {
      var cw = 84 + i * 26, cx = ((i * 250 + time * (7 + i * 2.5)) % (W + 320)) - 160, cy = 26 + (i % 2) * 24;
      drawCloud(g, cx, cy, cw);
    }
  }
  function drawHills(W) {
    var g = cg, y0 = view.standTop + 8;
    g.fillStyle = "rgba(96,138,160,.42)";
    g.beginPath(); g.moveTo(-60, y0 + 8);
    for (var x = -60; x <= W + 60; x += 20) {
      g.lineTo(x, y0 + 4 - (Math.sin(x * 0.011 + 1.3) * 0.5 + 0.5) * 26 - Math.sin(x * 0.031) * 4);
    }
    g.lineTo(W + 60, y0 + 12); g.closePath(); g.fill();
  }
  function drawStand(W, camX, time, excite) {
    var g = cg, top = view.standTop, bot = view.laneTop - 4, h = bot - top;
    g.fillStyle = "#e9e1d1"; g.fillRect(-60, top, W + 120, h);
    var px = camX * 0.3;
    g.fillStyle = "rgba(21,34,56,.07)";
    var c0 = ((px % 140) + 140) % 140;
    for (var x = -c0 - 200; x < W + 200; x += 140) g.fillRect(x, top, 2, h);
    /* roof & gold trim */
    g.fillStyle = "#182a46"; g.fillRect(-60, top - 12, W + 120, 14);
    g.fillStyle = "#c4a26b"; g.fillRect(-60, top + 1, W + 120, 2.5);
    /* bunting */
    var offB = ((px * 1.2) % 84 + 84) % 84;
    for (var b = -offB - 84; b < W + 84; b += 84) {
      g.fillStyle = (Math.floor((b + px) / 84) % 2 === 0) ? "#c8553d" : "#3d5a80";
      g.beginPath(); g.moveTo(b, top + 2); g.lineTo(b + 12, top + 2); g.lineTo(b + 6, top + 11); g.closePath(); g.fill();
    }
    /* crowd rows */
    var off = ((px % 640) + 640) % 640;
    for (var k = -1; k * 640 - off < W + 40; k++) {
      var base = k * 640 - off;
      for (var i = 0; i < crowdTile.length; i++) {
        var p = crowdTile[i], sx = base + p.x;
        if (sx < -12 || sx > W + 12) continue;
        var bob = Math.sin(time * (3.2 + excite * 3.5) + p.ph) * (0.8 + excite * 2.6);
        var sy = top + 13 + p.row * 10.4 + bob;
        g.fillStyle = p.c;
        g.beginPath(); g.arc(sx, sy, p.r, 0, 6.283); g.fill();
        g.fillStyle = "rgba(20,28,44,.18)";
        g.fillRect(sx - p.r, sy + p.r + 0.5, p.r * 2, 2.2);
      }
    }
    /* rail */
    g.fillStyle = "#f7f4ec"; g.fillRect(-60, bot - 1, W + 120, 3);
    g.fillStyle = "rgba(255,255,255,.85)";
    var po = ((camX * 0.55) % 46 + 46) % 46;
    for (var rx = -po - 46; rx < W + 46; rx += 46) g.fillRect(rx, bot - 9, 2, 11);
    /* grass strip under rail */
    g.fillStyle = "rgba(86,150,96,.9)"; g.fillRect(-60, bot + 2, W + 120, view.laneTop - bot - 2);
  }
  function drawTrack(W, camX) {
    var g = cg, y0 = view.laneTop, lh = view.laneH, H = view.H, wx = day.weather;
    var base = wx === 0 ? "#d8a05a" : (wx === 1 ? "#c49456" : "#95704b");
    var gr = g.createLinearGradient(0, y0, 0, H);
    gr.addColorStop(0, shade(base, 0.06)); gr.addColorStop(1, shade(base, -0.16));
    g.fillStyle = gr; g.fillRect(-60, y0, W + 120, H - y0);
    for (var i = 0; i < 6; i++) {
      if (i % 2 === 1) { g.fillStyle = "rgba(0,0,0,.045)"; g.fillRect(-60, y0 + i * lh, W + 120, lh); }
    }
    /* scrolling dashes — speed sensation */
    g.strokeStyle = "rgba(255,255,255,.34)"; g.lineWidth = 1.5;
    g.setLineDash([16, 14]); g.lineDashOffset = ((camX % 30) + 30) % 30;
    for (var j = 0; j <= 6; j++) { var y = y0 + j * lh; g.beginPath(); g.moveTo(-60, y); g.lineTo(W + 60, y); g.stroke(); }
    g.setLineDash([]); g.lineDashOffset = 0;
    /* rain sheen */
    if (wx === 2) {
      g.fillStyle = "rgba(200,225,250,.08)";
      for (var s = 0; s < 5; s++) g.fillRect(0, y0 + lh * (s * 1.3 + 0.4), W, 4);
    }
    /* lane number badges */
    for (var k = 0; k < 6; k++) {
      var cy = y0 + k * lh + lh * 0.5, h = HORSES[k];
      var rad = Math.min(12, lh * 0.25);
      g.fillStyle = h.body; g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 2;
      g.beginPath(); g.arc(18, cy, rad, 0, 6.283); g.fill(); g.stroke();
      g.fillStyle = h.light ? "#23456f" : "#ffffff";
      g.font = "800 " + Math.round(rad * 1.05) + "px 'Noto Sans KR',system-ui,sans-serif";
      g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(String(k + 1), 18, cy + 0.5);
    }
  }
  function drawMarkers(W, camX) {
    var g = cg, y0 = view.laneTop;
    for (var k = 1; k <= 5; k++) {
      var x = (k / 6) * WORLD_PX - camX;
      if (x < -70 || x > W + 70) continue;
      var rem = 1200 - k * 200;
      g.fillStyle = "rgba(255,255,255,.7)"; g.fillRect(x - 1.5, y0 - 27, 3, 27);
      g.fillStyle = "#1b2c47"; roundRect(g, x - 26, y0 - 45, 52, 20, 5); g.fill();
      g.fillStyle = "#f6f1e4"; g.font = "700 10.5px 'Noto Sans KR',system-ui,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(rem + "m", x, y0 - 34.5);
    }
  }
  function drawGate(W, camX, gateOpen) {
    var x = 0 - camX;
    if (x < -160 || x > W + 160) return;
    var g = cg, y0 = view.laneTop, lh = view.laneH, H = view.H;
    g.fillStyle = "rgba(255,250,240,.9)"; g.fillRect(x - 2, y0, 3, H - y0);
    for (var i = 0; i < 6; i++) {
      var top = y0 + i * lh + lh * 0.16, bot = y0 + (i + 1) * lh - lh * 0.06;
      var gx = x - 54, L = bot - top;
      g.strokeStyle = "#eef2f7"; g.lineWidth = 2.4; g.lineCap = "round";
      g.beginPath(); g.moveTo(gx, bot); g.lineTo(gx, top); g.lineTo(x - 6, top); g.stroke();
      var th = gateOpen * 1.3;
      g.beginPath(); g.moveTo(x - 6, top); g.lineTo(x - 6 + Math.sin(th) * L, top + Math.cos(th) * L); g.stroke();
      /* stall number */
      g.fillStyle = HORSES[i].body;
      g.beginPath(); g.arc(gx + 8, top + 8, 7.5, 0, 6.283); g.fill();
      g.fillStyle = HORSES[i].light ? "#23456f" : "#ffffff";
      g.font = "800 9px 'Noto Sans KR',system-ui,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(String(i + 1), gx + 8, top + 8.5);
    }
  }
  function drawFinish(W, camX) {
    var x = WORLD_PX - camX;
    if (x < -90 || x > W + 90) return;
    var g = cg, y0 = view.laneTop, H = view.H, sq = Math.max(6, Math.min(8, Math.round(view.laneH / 7)));
    for (var row = 0; row * sq < H - y0; row++) {
      for (var col = 0; col < 2; col++) {
        g.fillStyle = (row + col) % 2 ? "#ffffff" : "#1b2434";
        g.fillRect(x - 2 * sq + col * sq, y0 + row * sq, sq, Math.min(sq, H - y0 - row * sq));
      }
    }
    g.fillStyle = "rgba(255,225,161,.22)"; g.fillRect(x - 2 * sq - 5, y0, 4, H - y0);
    g.fillStyle = "#f6f1e4"; g.fillRect(x - 28, y0 - 34, 3, 40); g.fillRect(x + 24, y0 - 34, 3, 40);
    g.fillStyle = "#1b2c47"; roundRect(g, x - 32, y0 - 48, 60, 17, 4); g.fill();
    g.strokeStyle = "#c4a26b"; g.lineWidth = 1.2; roundRect(g, x - 32, y0 - 48, 60, 17, 4); g.stroke();
    g.fillStyle = "#ffe1a1"; g.font = "800 10px 'Noto Sans KR',system-ui,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("FINISH", x - 2, y0 - 39);
  }
  function legPath(g, hx, hy, ph, dir, gallop) {
    var sw, flex;
    if (gallop) { sw = Math.sin(ph) * 0.95; flex = Math.max(0, Math.sin(ph + 1.0)) * 1.25; }
    else { sw = 0.05 * Math.sin(ph); flex = 0; }
    var l1 = 11, l2 = 13;
    var kx = hx + Math.sin(sw) * l1, ky = hy + Math.cos(sw) * l1;
    var a2 = sw - flex * dir;
    var fx = kx + Math.sin(a2) * l2, fy = ky + Math.cos(a2) * l2;
    g.beginPath(); g.moveTo(hx, hy); g.lineTo(kx, ky); g.lineTo(fx, fy); g.stroke();
    g.beginPath(); g.arc(fx, fy, 2.4, 0, 6.283); g.fill();
  }
  function drawHorse(g, cx, gy, sc, h, phaseN, gallop, mine, boost, finished) {
    g.save();
    g.translate(cx, gy); g.scale(sc, sc);
    /* shadow */
    g.fillStyle = "rgba(15,10,5,.24)";
    g.beginPath(); g.ellipse(0, 1, 30, 5.2, 0, 0, 6.283); g.fill();
    var bob = gallop ? Math.abs(Math.sin(phaseN)) * 3.0 : Math.sin(phaseN * 0.8) * 0.8;
    g.translate(0, -bob);
    var far = shade(h.body, -0.30);
    /* far legs */
    g.strokeStyle = far; g.fillStyle = shade(h.body, -0.42); g.lineWidth = 5.2; g.lineCap = "round"; g.lineJoin = "round";
    legPath(g, -13, -25, phaseN + 2.75, -1, gallop);
    legPath(g, 11, -25, phaseN + 0.55, 1, gallop);
    /* tail */
    var tw = gallop ? Math.sin(phaseN) * 5 : Math.sin(phaseN * 0.7) * 2;
    g.strokeStyle = h.mane; g.lineWidth = 5.4; g.lineCap = "round";
    g.beginPath(); g.moveTo(-21, -37); g.quadraticCurveTo(-36, -42 + tw, -45, -30 + tw * 1.4); g.stroke();
    g.lineWidth = 3.4;
    g.beginPath(); g.moveTo(-21, -35); g.quadraticCurveTo(-33, -30 + tw, -40, -21 + tw * 1.1); g.stroke();
    /* body */
    g.fillStyle = h.body;
    g.beginPath(); g.ellipse(0, -32, 23, 11.5, 0, 0, 6.283); g.fill();
    g.fillStyle = "rgba(255,255,255,.20)";
    g.beginPath(); g.ellipse(-2, -37, 15, 4.4, -0.08, 0, 6.283); g.fill();
    g.strokeStyle = "rgba(12,20,36,.34)"; g.lineWidth = 1.6;
    g.beginPath(); g.ellipse(0, -32, 23, 11.5, 0, 0, 6.283); g.stroke();
    /* saddle cloth + number */
    g.fillStyle = h.cloth; roundRect(g, -9, -41, 18, 15, 3.5); g.fill();
    g.fillStyle = h.ink; g.font = "800 11px 'Noto Sans KR',system-ui,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(String(h.no), 0, -33.2);
    /* near legs */
    g.strokeStyle = h.body; g.fillStyle = shade(h.body, -0.55); g.lineWidth = 5.4; g.lineCap = "round"; g.lineJoin = "round";
    legPath(g, -17, -24, phaseN + 3.05, -1, gallop);
    legPath(g, 8, -24, phaseN + 0.15, 1, gallop);
    /* neck */
    g.strokeStyle = h.body; g.lineWidth = 13; g.lineCap = "round";
    g.beginPath(); g.moveTo(12, -38); g.lineTo(25, -52); g.stroke();
    g.strokeStyle = "rgba(12,20,36,.24)"; g.lineWidth = 1.3;
    g.beginPath(); g.moveTo(16.5, -32.5); g.lineTo(30, -45); g.stroke();
    /* head */
    g.save();
    g.translate(29, -55); g.rotate(-0.30);
    g.fillStyle = h.body;
    g.beginPath(); g.ellipse(3, 0, 10.5, 7, 0, 0, 6.283); g.fill();
    g.strokeStyle = "rgba(12,20,36,.32)"; g.lineWidth = 1.4; g.stroke();
    g.fillStyle = shade(h.body, 0.18);
    g.beginPath(); g.ellipse(10.5, 2, 4.6, 3.6, 0, 0, 6.283); g.fill();
    g.fillStyle = h.body;
    g.beginPath(); g.moveTo(-2, -5); g.lineTo(-4.5, -14); g.lineTo(2.5, -6.5); g.closePath(); g.fill();
    g.fillStyle = "#101826"; g.beginPath(); g.arc(2.2, -1.8, 1.5, 0, 6.283); g.fill();
    g.fillStyle = "#ffffff"; g.beginPath(); g.arc(2.8, -2.3, 0.55, 0, 6.283); g.fill();
    g.fillStyle = "rgba(16,24,38,.55)"; g.beginPath(); g.arc(12.3, 1.4, 0.8, 0, 6.283); g.fill();
    g.strokeStyle = h.mane; g.lineWidth = 3.2; g.lineCap = "round";
    g.beginPath(); g.moveTo(-1, -6); g.quadraticCurveTo(-7, -8, -8, -2); g.stroke();
    g.restore();
    /* mane */
    g.strokeStyle = h.mane; g.lineWidth = 4.6; g.lineCap = "round";
    g.beginPath(); g.moveTo(15, -45); g.quadraticCurveTo(10, -50 + tw * 0.35, 6, -52 + tw * 0.45); g.stroke();
    g.beginPath(); g.moveTo(21, -53); g.quadraticCurveTo(15, -59, 11, -58 + tw * 0.35); g.stroke();
    /* cheer boost aura + speed lines */
    if (boost > 0.02) {
      g.strokeStyle = "rgba(255,214,120," + (0.22 + boost * 0.5) + ")"; g.lineWidth = 2.4; g.lineCap = "round";
      for (var i = 0; i < 3; i++) {
        var ly = -40 + i * 12 + Math.sin(phaseN + i) * 3, ll = 14 + boost * 18 + Math.sin(phaseN * 2 + i * 2) * 5;
        g.beginPath(); g.moveTo(-30 - (i % 2) * 4, ly); g.lineTo(-30 - ll, ly + (i - 1) * 2); g.stroke();
      }
    }
    /* my pick marker */
    if (mine) {
      var my = -74 + Math.sin(phaseN * 0.25) * 2.2;
      g.fillStyle = "#ffd166"; g.strokeStyle = "rgba(27,40,66,.55)"; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(0, my); g.lineTo(-4.4, my - 6.5); g.lineTo(-1.6, my - 6.5); g.lineTo(-1.6, my - 12); g.lineTo(1.6, my - 12); g.lineTo(1.6, my - 6.5); g.lineTo(4.4, my - 6.5); g.closePath();
      g.fill(); g.stroke();
    }
    g.restore();
  }
  function spawnDust(r, gy) {
    var baseX = r.progress * WORLD_PX - 14;
    particles.push({
      wx: baseX + (Math.random() - 0.5) * 10, y: gy - 2,
      vx: -26 - Math.random() * 44, vy: -6 - Math.random() * 22,
      life: 0.5 + Math.random() * 0.35, max: 0.8,
      r: 2 + Math.random() * 2.6, wet: day.weather === 2
    });
    if (particles.length > 200) particles.splice(0, particles.length - 200);
  }
  var particles = [];
  function drawParticles(W, camX, rdt) {
    var g = cg;
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life -= rdt; if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.wx += p.vx * rdt; p.y += p.vy * rdt; p.vy += 30 * rdt;
      var sx = p.wx - camX; if (sx < -30 || sx > W + 30) continue;
      var a = Math.max(0, p.life / p.max);
      g.fillStyle = p.wet ? "rgba(212,230,246," + (a * 0.62) + ")" : "rgba(236,208,162," + (a * 0.58) + ")";
      g.beginPath(); g.arc(sx, p.y, p.r * (1.5 - a * 0.7), 0, 6.283); g.fill();
    }
  }
  function drawRainFX(W, H, rdt) {
    var g = cg;
    g.strokeStyle = "rgba(216,234,252,.42)"; g.lineWidth = 1.15;
    for (var i = 0; i < rain.length; i++) {
      var d = rain[i];
      d.y += d.sp * rdt; d.x -= d.sp * 0.16 * rdt;
      if (d.y > H) { d.y = -20 - Math.random() * 40; d.x = Math.random() * (W + 160); }
      if (d.x < -20) d.x += W + 160;
      g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x - 3.2, d.y + d.len); g.stroke();
    }
  }
  function drawScene(now, rdt) {
    if (!cg || !race) return;
    var W = view.W, H = view.H, time = now / 1000, wx = day.weather;
    var g = cg, rs = race.runners;
    var lead = race.leader || rs[0];
    var anchor = W < 520 ? 0.50 : 0.60;
    var camX = (phase === "countdown") ? (-W * anchor + 26) : (lead.progress * WORLD_PX - W * anchor);
    if (phase === "racing" && race.t < 1.2) camX = (-W * anchor + 26) + (camX - (-W * anchor + 26)) * Math.min(1, race.t / 1.2);
    g.save();
    if (race.zoom > 1.001) { g.translate(W / 2, H / 2); g.scale(race.zoom, race.zoom); g.translate(-W / 2, -H / 2); }
    drawSky(W, wx, time);
    drawHills(W);
    var excite = phase === "racing" ? Math.min(1, 0.3 + race.t / 12 + race.hype) : 0.22;
    drawStand(W, camX, time, excite);
    drawTrack(W, camX);
    drawMarkers(W, camX);
    drawGate(W, camX, phase === "countdown" ? 0 : race.gateOpen);
    drawFinish(W, camX);
    drawParticles(W, camX, rdt);
    /* horses */
    var y0 = view.laneTop, lh = view.laneH;
    var sc = Math.max(0.5, Math.min(0.92, lh / 66));
    for (var i = 0; i < rs.length; i++) {
      var r = rs[i], h = r.horse;
      var gy = y0 + (i + 1) * lh - lh * 0.12;
      var sx = r.progress * WORLD_PX - camX;
      if (sx < -120 || sx > W + 120) continue;
      var gallop = phase === "racing";
      drawHorse(g, sx, gy, sc, h, gallop ? r.gphase : race.gphase + i * 0.9, gallop, r.no === race.pickNo, r.cheer / 100, r.finishT != null);
    }
    if (wx === 2) drawRainFX(W, H, rdt);
    if (wx === 0) {
      g.fillStyle = "rgba(255,246,214,.06)";
      g.beginPath(); g.moveTo(W * 0.82, 44); g.lineTo(W * 0.82 - 220, H); g.lineTo(W * 0.82 - 60, H); g.closePath(); g.fill();
    }
    g.restore();
  }

  /* ── 프레임 루프 ──────────────────────────────────── */
  function frame(ts) {
    if (phase !== "countdown" && phase !== "racing") return;
    var now = ts || 0;
    var rdt = lastTs ? Math.min(0.05, (now - lastTs) / 1000) : 0.016;
    lastTs = now;
    if (phase === "countdown") {
      race.cd -= rdt;
      race.gphase += rdt * 1.5;
      var n = Math.ceil(race.cd);
      var txt = race.cd > 0 ? String(n) : T("출발!");
      if (race.cd < -0.75) { txt = ""; }
      if (txt !== race.cdShown) {
        race.cdShown = txt;
        setBig(txt, !!txt);
        if (race.cd > 0) sfx.tick();
      }
      if (race.cd <= 0) {
        phase = "racing";
        race.t = 0;
        race.goFlash = 0.85;
        sfx.go();
        race.hype = 0.3;
        say(T("출발!"));
      }
      drawScene(now, rdt);
      rafId = requestAnimationFrame(frame);
      return;
    }
    /* racing */
    if (race.goFlash > 0) { race.goFlash -= rdt; if (race.goFlash <= 0) setBig("", false); }
    var tsx = 1;
    if (race.slowT > 0) { race.slowT -= rdt; tsx = 0.3; if (race.slowT <= 0 && el.pf) el.pf.hidden = true; }
    var zt = race.slowT > 0 ? 1.12 : 1;
    race.zoom += (zt - race.zoom) * Math.min(1, rdt * 8);
    if (Math.abs(race.zoom - 1) < 0.001 && zt === 1) race.zoom = 1;
    var dt = rdt * tsx * uiSpeed * qaSpeed;
    race.gateOpen = Math.min(1, race.gateOpen + rdt * 3.6);
    stepRace(dt, rdt, tsx);
    if (!race) return;
    drawScene(now, rdt * tsx);
    updateHud();
    if (race.ended) { finishRace(); return; }
    rafId = requestAnimationFrame(frame);
  }
  function stepRace(dt, rdt) {
    race.t += dt;
    var rs = race.runners, i;
    for (i = 0; i < rs.length; i++) {
      var r = rs[i];
      if (r.cheer > 0) r.cheer = Math.max(0, r.cheer - 10 * dt);
      r.gphase += dt * (17 + 12 * r.overall);
      if (r.finishT != null) continue;
      var p = Math.min(1, r.progress);
      var v = speedAt(r, race.t, p);
      if (r.cheer > 0) v *= 1 + 0.05 * (r.cheer / 100);
      if (race.winT && r.progress > 0.9) v *= 1.12;
      r.progress += v * dt;
      if (r.progress >= 1) {
        r.progress = 1; r.finishT = race.t;
        race.finishCount++;
        if (!race.winT) {
          race.winT = race.t;
          sfx.crowd();
          say(cmt("win", r));
        }
      }
      /* dust */
      r.dustAcc += dt * (r.overall > 0 ? 10 : 0);
      while (r.dustAcc > 1) { r.dustAcc -= 1; spawnDust(r, view.laneTop + (i + 1) * view.laneH - view.laneH * 0.12); }
    }
    /* 대표 선두 */
    var best = rs[0];
    for (i = 1; i < rs.length; i++) if (rs[i].progress > best.progress) best = rs[i];
    race.leader = best;
    /* 말발굽 소리 */
    race.hoofAcc += rdt * Math.sqrt(dt / Math.max(rdt, 0.001));
    if (race.hoofAcc > 0.125) { race.hoofAcc = 0; sfx.hoof(); }
    /* 자막 */
    checkCommentary(best);
    /* 포토 피니시 판정 */
    if (!race.photoDone && best.progress >= 0.93) {
      race.photoDone = true;
      var sorted = rs.slice().sort(function (a, b) { return b.progress - a.progress; });
      if (sorted[0].progress - sorted[1].progress < 0.016) {
        race.slowT = 1.5;
        if (el.pf) el.pf.hidden = false;
        sfx.photo();
        say(Cmt2("photo"));
      }
    }
    if (race.finishCount >= rs.length || (race.winT && race.t > race.winT + 4.2)) {
      race.ended = true;
    }
  }
  function Cmt2(kind) { var tab = CMT[SITE_LANG] || CMT.en; return tab[kind] || ""; }
  function checkCommentary(lead) {
    var t = race.t, i;
    if (!race.flags.gate && t >= 1.0) {
      race.flags.gate = true;
      var top = race.runners.slice().sort(function (a, b) { return b.progress - a.progress; })[0];
      say(cmt("gate", top));
    }
    if (!race.flags.half && lead.progress >= 0.5 && t - race.lastCmtAt > 1.2) {
      race.flags.half = true; race.lastCmtAt = t; say(cmt("half", lead));
    }
    if (!race.flags.kick && lead.progress >= 0.70 && t - race.lastCmtAt > 1.2) {
      race.flags.kick = true; race.lastCmtAt = t;
      var cands = [];
      for (i = 0; i < race.runners.length; i++) if (race.runners[i].progress > 0.55 && race.runners[i].finishT == null) cands.push(race.runners[i]);
      cands.sort(function (a, b) { return (b.horse.kick + b.cheer * 0.2) - (a.horse.kick + a.cheer * 0.2); });
      say(cmt("kick", cands[0] || lead));
    }
    /* 선두 교체 */
    if (race.lastLeadNo && race.lastLeadNo !== lead.no) {
      if (!race.leadCool || t - race.leadCool > 1.6) {
        race.leadCool = t; race.lastCmtAt = t;
        if (lead.progress < 0.86) say(cmt("lead", lead));
      }
      race.preLeadNo = race.lastLeadNo;
    }
    race.lastLeadNo = lead.no;
    /* 추격전: 4위 밖에서 2위 안으로 */
    race.rankCheck = (race.rankCheck || 0) + 1;
    if (race.rankCheck % 12 === 0) {
      var srt = race.runners.slice().sort(function (a, b) { return b.progress - a.progress; });
      for (i = 0; i < srt.length; i++) {
        var r = srt[i], rk = i + 1;
        if (r.prevRank && r.prevRank >= 4 && rk <= 2 && !r.chased && t > 2 && t - race.lastCmtAt > 1.5) {
          r.chased = true; race.lastCmtAt = t; say(cmt("chase", r));
        }
        r.prevRank = rk;
      }
    }
  }
  function updateHud() {
    if (!race || !el.leadName) return;
    var lead = race.leader;
    if (lead) {
      var pfx = numPfx(lead.horse.no);
      el.leadName.textContent = pfx + " " + hName(lead.horse);
      el.leadName.style.color = lead.horse.light ? "#d7e9fb" : lead.horse.hi;
    }
    if (el.clock) el.clock.textContent = race.t.toFixed(1);
    if (el.dots) {
      for (var i = 0; i < el.dots.length; i++) {
        var no = Number(el.dots[i].getAttribute("data-no"));
        var r = race.runners[no - 1];
        if (r) el.dots[i].style.left = (2 + r.progress * 92).toFixed(2) + "%";
      }
    }
    var mr = myRunner();
    if (mr && el.gauge) {
      el.gauge.style.width = Math.round(mr.cheer) + "%";
      if (el.gaugePct) el.gaugePct.textContent = Math.round(mr.cheer) + "%";
    }
  }

  /* ── 결과 ─────────────────────────────────────────── */
  function finishRace() {
    race.ended = true;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    if (el.pf) el.pf.hidden = true;
    setBig("", false);
    var rs = race.runners.slice();
    rs.sort(function (a, b) {
      var ta = a.finishT != null ? a.finishT : (race.t + (1 - a.progress) * 24 + 9);
      var tb = b.finishT != null ? b.finishT : (race.t + (1 - b.progress) * 24 + 9);
      return ta - tb;
    });
    var order = rs.map(function (r) { return r.no; });
    race.order = order;
    var winner = rs[0];
    var pickR = null;
    for (var i = 0; i < rs.length; i++) if (rs[i].no === race.pickNo) pickR = rs[i];
    var won = winner.no === race.pickNo;
    var fld = pickField();
    var mult = fld ? fld.mult : 1;
    var payout = won ? Math.round(race.stake * mult) : 0;
    var prevBest = state.bestStreak;
    state.races += 1;
    if (won) {
      state.hits += 1; state.streak += 1; state.netGain += payout - race.stake;
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;
    } else {
      state.streak = 0; state.netGain -= race.stake;
    }
    state.points += payout;
    state.pending = null;
    saveState();
    var newBest = won && state.streak > prevBest && state.streak >= 1;
    lastResult = {
      won: won, winnerNo: winner.no, winnerName: hName(winner.horse), pickNo: race.pickNo, pickName: hName(pickR.horse),
      mult: mult, stake: race.stake, payout: payout, net: won ? payout - race.stake : -race.stake,
      streak: state.streak, bestStreak: state.bestStreak, newBest: newBest, points: state.points,
      order: order.map(function (no) {
        var r = race.runners[no - 1];
        return { no: no, name: hName(r.horse), light: !!r.horse.light, body: r.horse.body, cond: r.cond, t: r.finishT != null ? r.finishT : race.t, gap: (r.finishT != null ? r.finishT : race.t) - winner.finishT };
      }),
      weather: day.weather
    };
    phase = "result";
    if (won) sfx.win(); else sfx.lose();
    renderResult();
    updateTopbar();
    /* 새 최고 연승이면 명예의 전당에 자동 등록 (dev 모드에서는 저장하지 않음) */
    if (newBest && !DEV) attachHall(true);
    else if (DEV) { /* 검증 모드: 기록 저장 생략 */ }
  }
  function timeStr(t) {
    return (Math.round(t * 100) / 100).toFixed(2) + T("초");
  }
  function renderResult() {
    if (!el.body || !lastResult) return;
    var R = lastResult;
    var kicker, line, streakLine;
    if (R.won) {
      kicker = "🎉 " + T("우승 예측 적중!");
      line = T("투입") + " " + pts(R.stake) + " × " + R.mult.toFixed(1) + " = <b>" + pts(R.payout) + "</b> · " + T("순이득") + " <b>+" + pts(R.net) + "</b>";
      streakLine = "🔥 " + (R.streak >= 2 ? (R.streak + T("연승 달성!")) : T("첫 적중!")) + " · " + T("보유 포인트") + " " + pts(R.points);
    } else {
      kicker = "😅 " + T("아쉽게 빗나갔어요");
      line = T("투입") + " " + pts(R.stake) + " · " + T("이번 레이스 순변동") + " <b class='hr-neg'>−" + pts(R.stake) + "</b>";
      streakLine = T("연승 기록이 0으로 돌아갔어요") + " · " + T("보유 포인트") + " " + pts(R.points);
    }
    var rows = "";
    for (var i = 0; i < R.order.length; i++) {
      var o = R.order[i], c = COND[o.cond];
      var mine = o.no === R.pickNo;
      rows += '<div class="hr-rrow' + (i === 0 ? " is-win" : "") + (mine ? " is-mine" : "") + '">' +
        '<span class="hr-rrank">' + (i + 1) + '</span>' +
        '<span class="hr-rname"><i class="hr-numb sm' + (o.light ? " lt" : "") + '" style="--c:' + o.body + '">' + o.no + '</i>' + esc(o.name) + (mine ? '<em class="hr-mytag">' + T("내 예측") + '</em>' : '') + '</span>' +
        '<span class="hr-rcond" aria-label="' + esc(condName(o.cond)) + '">' + c.emoji + '</span>' +
        '<span class="hr-rtime">' + timeStr(o.t) + (i > 0 ? '<small>+' + o.gap.toFixed(2) + '</small>' : '') + '</span>' +
      '</div>';
    }
    var note;
    if (DEV) note = '<p class="hr-resnote">🧪 <b>' + T("검증 모드(dev)") + '</b> · ' + T("기록 등록과 저장은 분리된 공간에서 처리됩니다") + '</p>';
    else note = '<p class="hr-resnote">' + hallNote(R) + '</p>';
    el.body.innerHTML = '<div class="hr-result">' +
      '<div class="hr-resb ' + (R.won ? "hit" : "miss") + '">' +
        '<span class="hr-resk">' + kicker + '</span>' +
        '<h3 class="hr-restitle">' + T("1위") + ' — ' + numPfx(R.winnerNo) + ' ' + esc(R.winnerName) + '</h3>' +
        '<p class="hr-resmoney">' + line + '</p>' +
        '<p class="hr-resstreak">' + streakLine + '</p>' +
      '</div>' +
      '<div class="hr-rank">' +
        '<div class="hr-rrow hr-rhead"><span>' + T("순위") + '</span><span>' + T("말") + '</span><span></span><span>' + T("기록") + '</span></div>' +
        rows +
      '</div>' +
      '<div class="hr-res-actions">' +
        '<button type="button" class="btn btn-primary hr-again" id="hrAgainBtn">🏁 ' + T("다시 도전") + '</button>' +
        '<button type="button" class="btn btn-ghost hr-copy" id="hrCopyBtn">📋 ' + T("결과 카드 복사") + '</button>' +
      '</div>' +
      note +
      '<p class="hr-next">' + T("다른 테스트 보기") + ' → <a href="/#tests">PLAYGROUND</a></p>' +
    '</div>';
    var ag = el.body.querySelector("#hrAgainBtn");
    if (ag) ag.addEventListener("click", onAgain);
    var cp = el.body.querySelector("#hrCopyBtn");
    if (cp) cp.addEventListener("click", onCopyResult);
    scrollToApp();
  }
  function scrollToApp() {
    try { root.scrollIntoView({ block: "start", behavior: "auto" }); } catch (e) {}
  }
  function onAgain() {
    day = newRaceDay();
    pick = null;
    race = null; particles = [];
    sfx.tap();
    renderPredict();
    scrollToApp();
  }
  function onCopyResult() {
    var R = lastResult; if (!R) return;
    var lines = [];
    lines.push("🏇 팔레트 더비 — 1,200m · " + WEATHER[R.weather].emoji + " " + wName(R.weather));
    lines.push("🥇 " + T("1위") + " " + numPfx(R.winnerNo) + " " + R.winnerName + " (" + R.order[0].t.toFixed(2) + "s)");
    if (R.won) lines.push("✅ " + T("내 예측") + " " + numPfx(R.pickNo) + " " + R.pickName + " ×" + R.mult.toFixed(1) + " → +" + pts(R.payout - R.stake) + " · " + R.streak + T("연승"));
    else lines.push("❌ " + T("내 예측") + " " + numPfx(R.pickNo) + " " + R.pickName + " → " + R.order.find(function (o) { return o.no === R.pickNo; }).no + T("번") + " · " + T("아쉽게 빗나갔어요"));
    lines.push("✦ " + T("보유 포인트") + " " + pts(R.points) + " · " + T("최고") + " " + R.bestStreak + T("연승"));
    lines.push(location.origin + "/horse-race");
    var text = lines.join("\n");
    if (window.QACopy) window.QACopy(text, T("결과 카드가 복사되었습니다"));
    else if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text);
  }
  function attachHall(auto) {
    var host = document.getElementById("hrHallHost");
    if (!host) return false;
    if (!window.PGLeaderboard || typeof window.PGLeaderboard.attach !== "function") return false;
    var stat = document.getElementById("hrBoardStatic");
    if (stat) stat.hidden = true;
    host.hidden = false;
    host.innerHTML = "";
    var detail = "적중 " + state.hits + "/" + state.races + " · 누적 " + (state.netGain >= 0 ? "+" : "−") + fmtN(Math.abs(state.netGain)) + "점";
    try { window.PGLeaderboard.attach(host, "horse_race", state.bestStreak, detail); } catch (e) {}
    return true;
  }

  /* ── 검증용 훅 ────────────────────────────────────── */
  window.PaletteDerby = {
    snapshot: function () {
      return {
        phase: phase, points: state.points, streak: state.streak, bestStreak: state.bestStreak, races: state.races, hits: state.hits,
        netGain: state.netGain, muted: state.muted, dev: DEV, lang: SITE_LANG,
        weather: day ? day.weather : null,
        conds: day ? day.field.map(function (f) { return f.cond; }) : null,
        mults: day ? day.field.map(function (f) { return f.mult; }) : null,
        probs: day ? day.field.map(function (f) { return Math.round(f.prob * 1000) / 1000; }) : null,
        pick: pick, stakeSel: stakeSel, effStake: effStake(),
        raceT: race ? Math.round(race.t * 100) / 100 : null,
        progress: race ? race.runners.map(function (r) { return Math.round(r.progress * 1000) / 1000; }) : null,
        cheer: race && myRunner() ? Math.round(myRunner().cheer) : 0,
        order: race && race.order ? race.order.slice() : null,
        lastResult: lastResult ? JSON.parse(JSON.stringify(lastResult)) : null,
        zoom: race ? Math.round(race.zoom * 100) / 100 : 1, speed: uiSpeed * qaSpeed,
        photo: race ? { done: !!race.photoDone, slowT: Math.round(race.slowT * 100) / 100, visible: !!(el.pf && !el.pf.hidden) } : null,
        gateOpen: race ? Math.round(race.gateOpen * 100) / 100 : 0
      };
    },
    seed: function (patch) {
      if (!patch || typeof patch !== "object") return false;
      if (typeof patch.points === "number") state.points = Math.max(0, Math.round(patch.points));
      if (typeof patch.streak === "number") state.streak = Math.max(0, Math.round(patch.streak));
      if (typeof patch.bestStreak === "number") state.bestStreak = Math.max(0, Math.round(patch.bestStreak));
      if (typeof patch.races === "number") state.races = Math.max(0, Math.round(patch.races));
      if (typeof patch.hits === "number") state.hits = Math.max(0, Math.round(patch.hits));
      if (typeof patch.netGain === "number") state.netGain = Math.round(patch.netGain);
      if (typeof patch.muted === "boolean") state.muted = patch.muted;
      state.pending = null;
      saveState();
      if (phase === "predict") renderPredict(); else updateTopbar();
      return true;
    },
    newDay: function (w) { day = newRaceDay(w); pick = null; race = null; renderPredict(); return this.snapshot(); },
    start: function (o) {
      if (o && o.pick != null) pick = Number(o.pick);
      if (o && o.stake != null) stakeSel = o.stake;
      if (phase === "predict" && el.body) {
        var all = el.body.querySelectorAll(".hr-hcard");
        for (var k = 0; k < all.length; k++) {
          var on = Number(all[k].getAttribute("data-no")) === pick;
          all[k].setAttribute("aria-checked", on ? "true" : "false");
          all[k].classList.toggle("is-sel", on);
        }
        updatePredictUI();
      }
      if (!pick) return false;
      onGo();
      return true;
    },
    setSpeed: function (x) { qaSpeed = Math.max(0.25, Math.min(8, Number(x) || 1)); return qaSpeed; },
    finishNow: function () {
      if (!race || phase !== "racing") return false;
      for (var i = 0; i < race.runners.length; i++) {
        var r = race.runners[i];
        if (r.finishT == null) {
          r.finishT = (race.winT || race.t) + 0.05 + i * 0.02;
          r.progress = 1;
          race.finishCount++;
          if (!race.winT) race.winT = race.t;
        }
      }
      return true;
    },
    reset: function () { state = freshState(); saveState(); day = newRaceDay(); pick = null; race = null; renderPredict(); return true; },
    model: { estimateProbs: estimateProbs, buildRunner: buildRunner, speedAt: speedAt }
  };

  /* ── 전역 이벤트 ──────────────────────────────────── */
  function onResize() {
    if (phase === "countdown" || phase === "racing") { resizeCanvas(); }
  }
  function onI18nReady() {
    updateTopbar();
    if (phase === "predict") renderPredict();
    else if (phase === "result") renderResult();
    else if (phase === "racing" || phase === "countdown") {
      /* 동적 자막·버튼 라벨은 T() 호출 시점에 이미 번역되므로 생략 */
    }
  }

  function init() {
    root.innerHTML = shellHTML();
    el.pts = root.querySelector("#hrPts");
    el.ptsUnit = root.querySelector("#hrPtsUnit");
    el.wchip = root.querySelector("#hrWeatherChip");
    el.mute = root.querySelector("#hrMuteBtn");
    el.body = root.querySelector("#hrBody");
    el.mute.addEventListener("click", function () {
      state.muted = !state.muted; saveState(); updateTopbar();
      if (!state.muted) sfx.tap();
    });
    window.addEventListener("resize", onResize);
    window.addEventListener("pg-i18n-ready", onI18nReady);
    document.addEventListener("keydown", onKey);
    /* 명예의 전당 수동 등록 버튼 */
    var hb = document.getElementById("hrHallBtn");
    if (hb) hb.addEventListener("click", function () {
      if (state.bestStreak < 1) { if (window.QAToast) window.QAToast(T("아직 등록할 연승 기록이 없어요. 한 번 우승 예측을 맞혀 보세요!")); return; }
      if (DEV) { if (window.QAToast) window.QAToast(T("검증 모드에서는 기록을 저장하지 않습니다")); return; }
      attachHall(false);
    });
    day = newRaceDay();
    renderPredict();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
