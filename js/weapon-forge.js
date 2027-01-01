/* 팔레트 : PLAYGROUND — 전설의 대장간: 무기 강화하기 (NO.43 · /weapon-forge)
 * 무기 4종(검 · 창 · 활 · 도끼) × 강화 단계 +0~+30 = 124종 고유 외형 도감.
 * 확률표 공개 · 판매 골드 · 파괴 방지 보호석(골드 구매 / 파괴 3회 누적 지급) · Web Audio 대장간 사운드
 * 저장: localStorage(pg_weapon_forge_v1) · 기록: PGLeaderboard("weapon_forge") */
(function () {
  "use strict";

  var TEST_ID = "weapon_forge";
  var KEY = "pg_weapon_forge_v1";
  var MAX = 30;
  var STONE_PRICE = 500;
  var IMG_BASE = "/weapon-forge/img/";
  var TRAIN_MIN = 1, TRAIN_MAX = 25;   /* 수련하기: 허수아비 1회 타격당 골드 범위 (양 끝 포함) */

  /* ── 무기 정의 (티어별 이름 11개 = +0~+2 … +30) ───────────── */
  var WEAPONS = [
    {
      id: "sword", icon: "⚔️", name: "검", kind: "장검",
      names: ["녹슨 단검", "정제된 철검", "기사단의 장검", "흑철 다마스쿠스", "원소 각성검", "마도 룬검", "고대 유물 장검", "심연에 물든 장검", "성좌의 천상검", "차원 균열검", "창세의 신살검"]
    },
    {
      id: "spear", icon: "🔱", name: "창", kind: "장창",
      names: ["녹슨 창끝", "정제된 철창", "기사단의 장창", "흑철 다마스쿠스 창", "원소 각성창", "마도 룬창", "고대 유물 장창", "심연에 물든 장창", "성좌의 천상창", "차원 균열창", "창세의 신창"]
    },
    {
      id: "bow", icon: "🏹", name: "활", kind: "장궁",
      names: ["녹슨 사냥활", "정제된 철궁", "기사단의 장궁", "흑철 다마스쿠스 활", "원소 각성궁", "마도 룬궁", "고대 유물 장궁", "심연에 물든 장궁", "성좌의 천상궁", "차원 균열궁", "창세의 신궁"]
    },
    {
      id: "axe", icon: "🪓", name: "도끼", kind: "전투도끼",
      names: ["녹슨 도끼", "정제된 철도끼", "기사단의 전투도끼", "흑철 다마스쿠스 도끼", "원소 각성도끼", "마도 룬도끼", "고대 유물 전투도끼", "심연에 물든 전투도끼", "성좌의 천상도끼", "차원 균열도끼", "창세의 신도끼"]
    }
  ];

  /* ── 시각 티어 11단계 ─────────────────────────────────── */
  var TIERS = [
    { lo: 0, hi: 2, label: "I", name: "녹슨 고철", color: "#a5947c" },
    { lo: 3, hi: 5, label: "II", name: "정제된 강철", color: "#b9c9d9" },
    { lo: 6, hi: 8, label: "III", name: "기사단 명장", color: "#e6b95e" },
    { lo: 9, hi: 11, label: "IV", name: "흑철 다마스쿠스", color: "#9384ea" },
    { lo: 12, hi: 14, label: "V", name: "원소 각성", color: "#63d4f5" },
    { lo: 15, hi: 17, label: "VI", name: "마도 룬", color: "#ff8a4d" },
    { lo: 18, hi: 20, label: "VII", name: "고대 유물", color: "#ffd166" },
    { lo: 21, hi: 23, label: "VIII", name: "심연의 신기", color: "#c46bff" },
    { lo: 24, hi: 26, label: "IX", name: "성좌 천계", color: "#ffe9a8" },
    { lo: 27, hi: 29, label: "X", name: "차원 초월", color: "#6fe3ff" },
    { lo: 30, hi: 30, label: "XI", name: "창세 신화", color: "#fff3c4" }
  ];

  /* ── 확률표: 현재 L강 → L+1강 시도 [성공, 유지, 하락, 파괴] (합 100) ── */
  var PROB = [
    [100, 0, 0, 0], [100, 0, 0, 0], [95, 5, 0, 0], [92, 6, 2, 0], [88, 8, 4, 0],
    [84, 10, 6, 0], [80, 12, 8, 0], [76, 13, 11, 0], [72, 14, 14, 0], [68, 15, 17, 0],
    [62, 16, 19, 3], [58, 16, 22, 4], [54, 17, 24, 5], [50, 17, 27, 6], [46, 17, 30, 7],
    [42, 18, 32, 8], [38, 18, 35, 9], [35, 18, 37, 10], [32, 18, 39, 11], [29, 18, 41, 12],
    [26, 17, 44, 13], [23, 17, 46, 14], [20, 17, 48, 15], [18, 16, 50, 16], [16, 16, 51, 17],
    [14, 15, 52, 19], [12, 14, 53, 21], [10, 13, 54, 23], [8, 12, 55, 25], [6, 11, 56, 27]
  ];

  function tierIdx(lv) { for (var i = 0; i < TIERS.length; i++) if (lv >= TIERS[i].lo && lv <= TIERS[i].hi) return i; return 0; }
  function isWeaponId(id) { for (var i = 0; i < WEAPONS.length; i++) if (WEAPONS[i].id === id) return true; return false; }
  function weaponOf(id) { for (var i = 0; i < WEAPONS.length; i++) if (WEAPONS[i].id === id) return WEAPONS[i]; return WEAPONS[0]; }
  function cost(lv) { return Math.round(14 * Math.pow(1.105, lv) + 8 * lv + 10); }
  function sellPrice(lv) {
    if (lv <= 0) return 0;
    if (lv === 1) return 15;   /* 누적 강화 비용 24 G보다 저렴 */
    if (lv === 2) return 40;   /* 누적 57 G보다 저렴 */
    if (lv === 3) return 80;   /* 누적 100 G보다 저렴 */
    return Math.round(25 * Math.pow(lv, 1.72)) + 5;
  }
  function degAmt(lv) { return lv >= 20 ? 2 : 1; }
  /* 한국어 조사: 숫자 읽기의 받침 유무 (0 영·1 일·3 삼·6 육·7 칠·8 팔 → 을, 나머지 → 를) */
  function eul(lv) { var d = Math.abs(Math.round(lv)) % 10; return (d === 0 || d === 1 || d === 3 || d === 6 || d === 7 || d === 8) ? "을" : "를"; }
  /* 무기 이름 받침에 맞는 목적격 조사 (검·창·활 → 을, 도끼 → 를) */
  function eulWord(s) { var t = String(s || ""); if (!t) return "를"; var c = t.charCodeAt(t.length - 1) - 0xAC00; return (c >= 0 && c < 11172 && (c % 28) !== 0) ? "을" : "를"; }
  function fmtN(n) { return Number(n).toLocaleString("ko-KR"); }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function timeStr(t) { var d = new Date(t); return pad2(d.getHours()) + ":" + pad2(d.getMinutes()) + ":" + pad2(d.getSeconds()); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); }

  /* ── 상태 ─────────────────────────────────────────────── */
  function freshState() {
    var w = {}, seen = {};
    for (var i = 0; i < WEAPONS.length; i++) { w[WEAPONS[i].id] = { lv: 0, best: 0 }; seen[WEAPONS[i].id] = { 0: 1 }; }
    return { v: 1, gold: 500, stones: 0, breaks: 0, pity: 0, weapon: "sword", w: w, seen: seen,
      bestOverall: 0, bestSale: 0, sales: 0, soldGold: 0, muted: false, log: [],
      trainHits: 0, trainGold: 0 };
  }
  var state = load();
  var busy = false;
  var pendingId = null;    /* 강화 연출 중인 무기의 id — 연출 도중 탭을 바꿔도 결과는 이 무기에만 적용된다 */
  var forced = null;       /* 검증용 훅: 다음 판정을 강제 (success|maintain|downgrade|destroy) */
  var sellArmed = false, sellArmTimer = null;
  var popTimer = null, shakeTimer = null, flashTimer = null;
  var hitAnimTimer = null;
  var mode = "forge";   /* 상단 탭: forge(강화하기) | train(수련하기) — 저장하지 않음(불러오면 기존처럼 강화하기) */
  var root, el = {};

  function load() {
    var s = freshState();
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return s;
      var p = JSON.parse(raw);
      if (!p || typeof p !== "object") return s;
      if (typeof p.gold === "number" && isFinite(p.gold)) s.gold = Math.max(0, Math.round(p.gold));
      if (typeof p.stones === "number") s.stones = Math.max(0, Math.round(p.stones));
      if (typeof p.breaks === "number") s.breaks = Math.max(0, Math.round(p.breaks));
      if (typeof p.pity === "number") s.pity = Math.min(2, Math.max(0, Math.round(p.pity)));
      if (p.weapon && weaponOf(p.weapon).id === p.weapon) s.weapon = p.weapon;
      if (typeof p.bestOverall === "number") s.bestOverall = Math.min(MAX, Math.max(0, Math.round(p.bestOverall)));
      if (typeof p.bestSale === "number") s.bestSale = Math.max(0, Math.round(p.bestSale));
      if (typeof p.sales === "number") s.sales = Math.max(0, p.sales);
      if (typeof p.soldGold === "number") s.soldGold = Math.max(0, Math.round(p.soldGold));
      if (typeof p.trainHits === "number" && isFinite(p.trainHits)) s.trainHits = Math.max(0, Math.round(p.trainHits));
      if (typeof p.trainGold === "number" && isFinite(p.trainGold)) s.trainGold = Math.max(0, Math.round(p.trainGold));
      s.muted = !!p.muted;
      if (p.w && typeof p.w === "object") {
        for (var i = 0; i < WEAPONS.length; i++) {
          var id = WEAPONS[i].id, x = p.w[id];
          if (x && typeof x === "object") {
            s.w[id].lv = Math.min(MAX, Math.max(0, Math.round(Number(x.lv) || 0)));
            s.w[id].best = Math.min(MAX, Math.max(0, Math.round(Number(x.best) || 0)));
          }
        }
      }
      if (p.seen && typeof p.seen === "object") {
        for (var j = 0; j < WEAPONS.length; j++) {
          var sid = WEAPONS[j].id;
          var src = p.seen[sid];
          if (src && typeof src === "object") {
            s.seen[sid] = {};
            for (var k in src) {
              var lv = Number(k);
              if (src[k] && isFinite(lv) && lv >= 0 && lv <= MAX) s.seen[sid][String(Math.round(lv))] = 1;
            }
          }
          s.seen[sid][String(s.w[sid].lv)] = 1;
          s.seen[sid]["0"] = 1;
        }
      }
      if (Array.isArray(p.log)) {
        s.log = p.log.filter(function (x) { return x && typeof x.m === "string"; }).slice(0, 14);
      }
      /* 최고 기록 보정 */
      for (var q = 0; q < WEAPONS.length; q++) {
        var wid = WEAPONS[q].id;
        if (s.w[wid].lv > s.w[wid].best) s.w[wid].best = s.w[wid].lv;
        if (s.w[wid].best > s.bestOverall) s.bestOverall = s.w[wid].best;
      }
    } catch (e) { /* 손상된 저장값은 초기 상태로 */ }
    return s;
  }

  function save() {
    try {
      state.log = state.log.slice(0, 14);
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {}
  }

  /* ── Web Audio (외부 에셋 0) ───────────────────────────── */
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
      var len = Math.floor(c.sampleRate * 1.2);
      noiseBuf = c.createBuffer(1, len, c.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    var t0 = c.currentTime + (when || 0);
    var src = c.createBufferSource(); src.buffer = noiseBuf;
    var f = c.createBiquadFilter();
    f.type = hp ? "highpass" : (lp ? "lowpass" : "bandpass");
    f.frequency.setValueAtTime(hp || lp || 1200, t0);
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol || 0.1), t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(c.destination);
    src.start(t0); src.stop(t0 + dur + 0.03);
  }
  var sfx = {
    swing: function () { noise(0.18, 0.05, 0, 0, 420); tone(320, 0.14, "sine", 0.03, 0, 620); },
    hit: function () {
      tone(160, 0.2, "triangle", 0.15, 0, 82);
      tone(760, 0.24, "square", 0.035, 0, 500);
      tone(1520, 0.16, "sine", 0.032, 0.004, 1080);
      noise(0.09, 0.13, 0, 2400, 0);
    },
    success: function (lv) {
      var base = 523.25;
      var notes = lv >= 24 ? [0, 4, 7, 12, 16] : [0, 4, 7, 12];
      for (var i = 0; i < notes.length; i++) tone(base * Math.pow(2, notes[i] / 12), 0.24, "triangle", 0.085, i * 0.07, 0, 0.01);
      if (lv >= 15) tone(base * 4, 0.5, "sine", 0.04, 0.3, 0, 0.02);
      noise(0.25, 0.03, 0, 5200, 0);
    },
    maintain: function () { tone(110, 0.18, "sine", 0.1, 0, 68); noise(0.07, 0.05, 0, 520, 0); },
    downgrade: function () { tone(340, 0.28, "sawtooth", 0.055, 0, 130); tone(230, 0.32, "triangle", 0.05, 0.08, 88); },
    destroy: function () {
      noise(0.5, 0.22, 0, 0, 1700);
      tone(72, 0.62, "sawtooth", 0.16, 0, 28);
      tone(920, 0.36, "square", 0.05, 0.02, 130);
      tone(220, 0.5, "triangle", 0.07, 0.05, 40);
    },
    protect: function () { tone(660, 0.16, "sine", 0.08, 0, 990); tone(990, 0.3, "triangle", 0.07, 0.12, 1320); },
    sell: function () { tone(1568, 0.12, "sine", 0.07, 0, 0); tone(2093, 0.26, "sine", 0.07, 0.09, 0, 0.004); noise(0.05, 0.04, 0, 5200, 0); },
    straw: function () { noise(0.07, 0.085, 0, 0, 1100); tone(196, 0.12, "triangle", 0.1, 0, 118); tone(1320, 0.05, "sine", 0.028, 0.008, 980); },
    buy: function () { tone(880, 0.12, "triangle", 0.07, 0, 1320); tone(1320, 0.2, "sine", 0.05, 0.1); },
    deny: function () { tone(140, 0.14, "square", 0.05, 0, 105); },
    fanfare: function () {
      var seq = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568, 2093];
      for (var i = 0; i < seq.length; i++) tone(seq[i], 0.55, "triangle", 0.09, i * 0.11, 0, 0.01);
      noise(0.6, 0.05, 0.7, 3200, 0);
      tone(130.8, 0.9, "sawtooth", 0.05, 0.75, 65.4);
    }
  };

  /* ── 수련하기: 허수아비 SVG (다크+골드 톤, 외부 에셋 0) ───── */
  var DUMMY_SVG =
    '<svg class="wf-dummy-svg" viewBox="0 0 220 292" aria-hidden="true" focusable="false">' +
      '<defs>' +
        '<linearGradient id="wfDgWood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#463619"/><stop offset=".5" stop-color="#7a5f38"/><stop offset="1" stop-color="#3c2d16"/></linearGradient>' +
        '<linearGradient id="wfDgBurlap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c6a97c"/><stop offset="1" stop-color="#8a6d47"/></linearGradient>' +
        '<linearGradient id="wfDgHat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ecc873"/><stop offset="1" stop-color="#a8792c"/></linearGradient>' +
        '<radialGradient id="wfDgTarget" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".62" stop-color="#e0b45c"/><stop offset="1" stop-color="#8a6420"/></radialGradient>' +
      '</defs>' +
      /* 바닥 그림자와 링 */
      '<ellipse cx="110" cy="280" rx="78" ry="11" fill="#000" opacity=".55"/>' +
      '<ellipse cx="110" cy="279" rx="62" ry="6.5" fill="none" stroke="#e0b45c" stroke-opacity=".3" stroke-width="2"/>' +
      /* 기둥과 가로대 */
      '<rect x="103" y="104" width="14" height="172" rx="5" fill="url(#wfDgWood)"/>' +
      '<rect x="106" y="110" width="3" height="158" rx="1.5" fill="#fff" opacity=".08"/>' +
      '<rect x="22" y="118" width="176" height="14" rx="6" fill="url(#wfDgWood)"/>' +
      /* 양쪽 짚손 */
      '<g stroke="#e6bd6a" stroke-width="3.6" stroke-linecap="round" fill="none" opacity=".95">' +
        '<path d="M24 125 L6 113"/><path d="M24 125 L4 125"/><path d="M24 125 L7 137"/><path d="M24 125 L18 141"/>' +
        '<path d="M196 125 L214 113"/><path d="M196 125 L216 125"/><path d="M196 125 L213 137"/><path d="M196 125 L202 141"/>' +
      '</g>' +
      '<rect x="22" y="115" width="9" height="20" rx="3" fill="#e0b45c"/><rect x="189" y="115" width="9" height="20" rx="3" fill="#e0b45c"/>' +
      /* 몸통 (베 포대) */
      '<path d="M80 108 C70 126 68 160 76 182 C84 200 136 200 144 182 C152 160 150 126 140 108 C132 99 88 99 80 108 Z" fill="url(#wfDgBurlap)" stroke="#5a4729" stroke-width="2.5"/>' +
      '<g stroke="#6f5733" stroke-width="1.6" stroke-linecap="round" opacity=".8">' +
        '<path d="M84 128 L92 124"/><path d="M82 152 L90 148"/><path d="M136 128 L128 124"/><path d="M138 154 L130 150"/>' +
      '</g>' +
      /* 꿰맨 조각 */
      '<g transform="rotate(-8 130 122)"><rect x="120" y="113" width="20" height="16" rx="3" fill="#a98a5c" stroke="#5a4729" stroke-width="1.6"/>' +
        '<path d="M122 117 L138 117 M122 125 L138 125" stroke="#5a4729" stroke-width="1.2" stroke-dasharray="2.5 2.5"/></g>' +
      /* 가슴 과녁 */
      '<circle cx="110" cy="150" r="21" fill="#2a1f10" opacity=".55"/>' +
      '<circle cx="110" cy="150" r="21" fill="none" stroke="url(#wfDgTarget)" stroke-width="3.5"/>' +
      '<circle cx="110" cy="150" r="12" fill="none" stroke="#e0b45c" stroke-width="2.4" opacity=".9"/>' +
      '<circle cx="110" cy="150" r="4.5" fill="#ffd166"/>' +
      /* 밧줄 허리띠 */
      '<rect x="72" y="178" width="76" height="10" rx="5" fill="#e0b45c"/>' +
      '<path d="M80 178 L86 188 M92 178 L98 188 M104 178 L110 188 M116 178 L122 188 M128 178 L134 188 M140 178 L145 186" stroke="#8a6420" stroke-width="1.6" opacity=".8"/>' +
      /* 아래로 삐져나온 짚 */
      '<g stroke="#e6bd6a" stroke-width="3.4" stroke-linecap="round" fill="none">' +
        '<path d="M84 190 L78 207"/><path d="M94 194 L90 213"/><path d="M106 196 L105 215"/><path d="M118 196 L120 215"/><path d="M130 194 L134 213"/><path d="M140 190 L146 206"/>' +
      '</g>' +
      /* 목 밧줄 */
      '<path d="M94 108 Q110 118 126 108" fill="none" stroke="#e0b45c" stroke-width="4" stroke-linecap="round"/>' +
      /* 머리 */
      '<circle cx="110" cy="82" r="31" fill="url(#wfDgBurlap)" stroke="#5a4729" stroke-width="2.5"/>' +
      '<g stroke="#e6bd6a" stroke-width="3.4" stroke-linecap="round" fill="none">' +
        '<path d="M82 90 L70 100"/><path d="M84 98 L76 111"/><path d="M138 90 L150 100"/><path d="M136 98 L144 111"/>' +
      '</g>' +
      /* 단추 눈 */
      '<circle cx="98" cy="80" r="6" fill="#33240f"/><circle cx="122" cy="80" r="6" fill="#33240f"/>' +
      '<g stroke="#e0b45c" stroke-width="1.4" stroke-linecap="round"><path d="M95 77 L101 83 M101 77 L95 83"/><path d="M119 77 L125 83 M125 77 L119 83"/></g>' +
      '<circle cx="96.5" cy="77.5" r="1.3" fill="#ffe9a8"/><circle cx="120.5" cy="77.5" r="1.3" fill="#ffe9a8"/>' +
      /* 꿰맨 입 */
      '<path d="M99 96 Q110 104 121 96" fill="none" stroke="#33240f" stroke-width="2.4" stroke-dasharray="3 3.4" stroke-linecap="round"/>' +
      /* 짚모자 */
      '<ellipse cx="110" cy="54" rx="54" ry="11" fill="#8a6420"/>' +
      '<path d="M110 16 L66 54 Q110 66 154 54 Z" fill="url(#wfDgHat)" stroke="#8a6420" stroke-width="2"/>' +
      '<path d="M110 21 L84 52 M110 21 L97 58 M110 21 L110 60 M110 21 L123 58 M110 21 L136 52" stroke="#a97c2c" stroke-width="1.6" opacity=".7"/>' +
      '<path d="M72 50 Q110 61 148 50" fill="none" stroke="#b0452f" stroke-width="5" stroke-linecap="round"/>' +
      '<circle cx="110" cy="16" r="4" fill="#ffd166"/>' +
    '</svg>';

  /* ── DOM 구성 ─────────────────────────────────────────── */
  function build() {
    root = document.getElementById("forgeApp");
    if (!root) return false;
    var tabsHtml = "";
    for (var i = 0; i < WEAPONS.length; i++) {
      tabsHtml += '<button type="button" class="wf-tab" role="tab" data-wf-tab="' + WEAPONS[i].id + '" aria-selected="false">' +
        '<span class="wf-tab-ic" aria-hidden="true">' + WEAPONS[i].icon + '</span>' +
        '<span class="wf-tab-tx"><b>' + WEAPONS[i].name + '</b><small data-wf-tablv="' + WEAPONS[i].id + '">+0</small></span></button>';
    }
    root.innerHTML =
      '<div class="wf-app" id="wfApp">' +
        '<div class="wf-top">' +
          '<div class="wf-stat"><span class="wf-ic" aria-hidden="true">🪙</span><span class="wf-stat-t"><small>골드</small><b id="wfGold">500</b></span></div>' +
          '<div class="wf-stat"><span class="wf-ic" aria-hidden="true">🛡️</span><span class="wf-stat-t"><small>보호석</small><b id="wfStones">0</b></span></div>' +
          '<div class="wf-stat wf-stat-rec"><span class="wf-ic" aria-hidden="true">🏆</span><span class="wf-stat-t"><small>최고 강화</small><b id="wfBest">+0</b></span></div>' +
          '<button type="button" class="wf-mute" id="wfMute" aria-pressed="false" aria-label="대장간 소리 켜기/끄기">🔊</button>' +
        '</div>' +
        '<div class="wf-modes" role="tablist" aria-label="플레이 모드">' +
          '<button type="button" class="wf-mode is-on" id="wfModeForge" role="tab" aria-selected="true" aria-controls="wfPanelForge" data-wf-mode="forge"><span class="wf-mode-ic" aria-hidden="true">🔨</span><span>강화하기</span></button>' +
          '<button type="button" class="wf-mode" id="wfModeTrain" role="tab" aria-selected="false" aria-controls="wfPanelTrain" tabindex="-1" data-wf-mode="train"><span class="wf-mode-ic" aria-hidden="true">🎯</span><span>수련하기</span></button>' +
        '</div>' +
        '<div class="wf-panel" id="wfPanelForge" role="tabpanel" aria-labelledby="wfModeForge">' +
        '<div class="wf-tabs" role="tablist" aria-label="무기 선택">' + tabsHtml + '</div>' +
        '<div class="wf-stage" id="wfStage" data-tier="0">' +
          '<div class="wf-aura" aria-hidden="true"></div>' +
          '<div class="wf-ring" aria-hidden="true"></div>' +
          '<div class="wf-ring wf-ring-2" aria-hidden="true"></div>' +
          '<div class="wf-particles" id="wfParticles" aria-hidden="true"></div>' +
          '<div class="wf-weapon" id="wfWeapon">' +
            '<img id="wfImg" alt="" decoding="async">' +
            '<div class="wf-ph" id="wfPh" hidden><span class="wf-ph-ic" aria-hidden="true">⚔️</span><small>이미지 준비 중</small></div>' +
          '</div>' +
          '<div class="wf-hammer" id="wfHammer" aria-hidden="true">🔨</div>' +
          '<div class="wf-flash" id="wfFlash" aria-hidden="true"></div>' +
          '<div class="wf-pop" id="wfPop" role="status" aria-live="assertive"></div>' +
          '<div class="wf-tier" id="wfTier">TIER I · 녹슨 고철</div>' +
          '<div class="wf-lvchip" id="wfLvChip">+0</div>' +
        '</div>' +
        '<div class="wf-name-row">' +
          '<h3 class="wf-name" id="wfName">녹슨 단검 <em>+0</em></h3>' +
          '<div class="wf-next" id="wfNext">다음 단계 +1</div>' +
        '</div>' +
        '<div class="wf-bar" aria-hidden="true"><i id="wfBarFill"></i><span class="wf-bar-mk" style="left:40%"></span><span class="wf-bar-mk" style="left:60%"></span><span class="wf-bar-mk" style="left:80%"></span></div>' +
        '<div class="wf-probs" id="wfProbs">' +
          '<div class="wf-pr wf-pr-ok"><small>성공</small><b id="wfPSuc">100%</b></div>' +
          '<div class="wf-pr wf-pr-stay"><small>유지</small><b id="wfPStay">0%</b></div>' +
          '<div class="wf-pr wf-pr-down"><small>하락</small><b id="wfPDown">0%</b></div>' +
          '<div class="wf-pr wf-pr-break"><small>파괴</small><b id="wfPBreak">0%</b></div>' +
        '</div>' +
        '<div class="wf-btns">' +
          '<button type="button" class="wf-btn wf-forge" id="wfEnhance"><span class="wf-btn-ic" aria-hidden="true">🔨</span><span class="wf-btn-tx"><b>강화하기</b><small id="wfCost">24 G</small></span></button>' +
          '<button type="button" class="wf-btn wf-sell" id="wfSell"><span class="wf-btn-ic" aria-hidden="true">💰</span><span class="wf-btn-tx"><b id="wfSellLbl">판매</b><small id="wfSellAmt">+0 G</small></span></button>' +
          '<button type="button" class="wf-btn wf-stone" id="wfBuyStone"><span class="wf-btn-ic" aria-hidden="true">🛡️</span><span class="wf-btn-tx"><b>보호석</b><small>' + STONE_PRICE + ' G</small></span></button>' +
          '<button type="button" class="wf-btn wf-share" id="wfShare"><span class="wf-btn-ic" aria-hidden="true">🔗</span><span class="wf-btn-tx"><b>결과 카드</b><small>복사</small></span></button>' +
        '</div>' +
        '<p class="wf-note" id="wfNote"></p>' +
        '<div class="wf-log">' +
          '<div class="wf-log-head"><h4>실시간 강화 로그</h4><span>최근 ' + 10 + '건</span></div>' +
          '<ul class="wf-log-list" id="wfLogList"></ul>' +
        '</div>' +
        '<div class="wf-codex" id="wfCodex">' +
          '<div class="wf-codex-head"><h4>무기 도감</h4><span class="wf-codex-count" id="wfCodexCount">1 / 124</span></div>' +
          '<div class="wf-codex-bar" aria-hidden="true"><i id="wfCodexFill"></i></div>' +
          '<p class="wf-codex-desc">한 번이라도 손에 넣은 강화 단계는 도감에 영구히 기록됩니다. 무기 4종 × <b>+0~+30</b> = 총 124종.</p>' +
          '<div id="wfCodexBody"></div>' +
        '</div>' +
        '</div>' +
        '<div class="wf-panel wf-train" id="wfPanelTrain" role="tabpanel" aria-labelledby="wfModeTrain" hidden>' +
          '<div class="wf-tstats">' +
            '<div class="wf-tstat"><small>누적 수련 횟수</small><b id="wfTrainHits">0</b></div>' +
            '<div class="wf-tstat wf-tstat-gold"><small>획득 골드</small><b id="wfTrainGold">0 G</b></div>' +
          '</div>' +
          '<div class="wf-tstage" id="wfTrainStage">' +
            '<div class="wf-tglow" aria-hidden="true"></div>' +
            '<div class="wf-tring" aria-hidden="true"></div>' +
            '<button type="button" class="wf-dummy" id="wfDummy" aria-label="허수아비 때리기 — 한 번에 1 G에서 25 G 획득">' +
              '<span class="wf-dummy-in"><span class="wf-dummy-shake" id="wfDummyShake">' + DUMMY_SVG + '</span></span>' +
            '</button>' +
            '<div class="wf-tbadge" aria-hidden="true">1 G ~ 25 G</div>' +
            '<div class="wf-tfloat-host" id="wfTFloatHost" aria-hidden="true"></div>' +
          '</div>' +
          '<p class="wf-tguide">허수아비를 클릭하거나 Space · Enter로 때리면 한 번에 1 G ~ 25 G를 법니다. 번 골드는 강화하기 탭에 그대로 반영됩니다.</p>' +
        '</div>' +
      '</div>';

    var ids = ["wfApp", "wfGold", "wfStones", "wfBest", "wfMute", "wfStage", "wfParticles", "wfWeapon", "wfImg", "wfPh", "wfHammer", "wfFlash", "wfPop",
      "wfTier", "wfLvChip", "wfName", "wfNext", "wfBarFill", "wfPSuc", "wfPStay", "wfPDown", "wfPBreak", "wfEnhance", "wfCost", "wfSell", "wfSellLbl",
      "wfSellAmt", "wfBuyStone", "wfShare", "wfNote", "wfLogList", "wfCodexBody", "wfCodexCount", "wfCodexFill",
      "wfPanelForge", "wfPanelTrain", "wfModeForge", "wfModeTrain", "wfTrainHits", "wfTrainGold", "wfTrainStage", "wfDummy", "wfDummyShake", "wfTFloatHost"];
    for (var k = 0; k < ids.length; k++) el[ids[k]] = document.getElementById(ids[k]);

    el.wfImg.addEventListener("error", function () { showImgError(); });
    el.wfImg.addEventListener("load", function () { el.wfPh.hidden = true; el.wfImg.style.visibility = "visible"; });
    el.wfMute.addEventListener("click", toggleMute);
    el.wfEnhance.addEventListener("click", onEnhance);
    el.wfSell.addEventListener("click", onSellClick);
    el.wfBuyStone.addEventListener("click", onBuyStone);
    el.wfShare.addEventListener("click", onShare);
    el.wfDummy.addEventListener("click", onDummyHit);
    var modeHost = root.querySelector(".wf-modes");
    if (modeHost) {
      modeHost.addEventListener("click", function (ev) {
        var btn = ev.target && ev.target.closest ? ev.target.closest("[data-wf-mode]") : null;
        if (!btn) return;
        setMode(btn.getAttribute("data-wf-mode"));
      });
      modeHost.addEventListener("keydown", function (ev) {
        if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
        var next = mode === "forge" ? "train" : "forge";
        setMode(next);
        var target = next === "train" ? el.wfModeTrain : el.wfModeForge;
        if (target && target.focus) target.focus();
        ev.preventDefault();
      });
    }
    /* 탭 선택: 버튼 안쪽(아이콘·글자)을 눌러도 항상 가장 가까운 [data-wf-tab] 버튼으로 위임한다.
       강화 연출 중에도 탭 전환을 막지 않는다 — 진행 중인 강화는 pendingId의 무기에만 적용된다. */
    var tabHost = root.querySelector(".wf-tabs");
    if (tabHost) tabHost.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("[data-wf-tab]") : null;
      if (!btn) return;
      selectWeapon(btn.getAttribute("data-wf-tab"));
    });
    var hallBtn = document.getElementById("wfHallBtn");
    if (hallBtn) hallBtn.addEventListener("click", function () {
      if (state.bestOverall <= 0) {
        if (window.QAToast) window.QAToast("+1강 이상 성공하면 명예의 전당에 등록할 수 있습니다");
        return;
      }
      submitRecord();
    });
    el.wfCodexBody.addEventListener("click", function (ev) {
      var cell = ev.target && ev.target.closest ? ev.target.closest("[data-wf-codex]") : null;
      if (!cell) return;
      var parts = cell.getAttribute("data-wf-codex").split("-");
      var wp = weaponOf(parts[0]), lv = Number(parts[1]);
      if (state.seen[wp.id] && state.seen[wp.id][String(lv)]) previewLevel(wp, lv);
    });
    return true;
  }

  /* ── 이미지 ───────────────────────────────────────────── */
  var previewOverride = null; /* {weapon, lv} 도감 미리보기 */
  function imgUrl(id, lv) { return IMG_BASE + id + "-" + lv + ".webp"; }
  var imgWeaponId = null; /* 지금 화면에 걸려 있는 이미지의 무기 id (실패 시 아이콘 표시용) */
  function showImgError() {
    el.wfImg.style.visibility = "hidden";
    el.wfPh.hidden = false;
    var wp = weaponOf(imgWeaponId || curWeapon().id);
    el.wfPh.querySelector(".wf-ph-ic").textContent = wp.icon;
  }
  function renderImage(id, lv) {
    var url = imgUrl(id, lv);
    imgWeaponId = id;
    el.wfImg.onerror = showImgError;
    el.wfPh.hidden = true;
    el.wfImg.style.visibility = "visible";
    el.wfImg.alt = weaponOf(id).names[tierIdx(lv)] + " +" + lv + " 일러스트";
    if (el.wfImg.getAttribute("data-src") !== url) {
      el.wfImg.setAttribute("data-src", url);
      el.wfImg.removeAttribute("src");
      el.wfImg.src = url;
    }
  }
  /* 다음 +1, +2 단계만 미리 불러 둔다 (124장 일괄 로드 금지) */
  function preloadNext(id, lv) {
    for (var d = 1; d <= 2; d++) {
      var n = lv + d;
      if (n > MAX) break;
      var im = new Image();
      im.src = imgUrl(id, n);
    }
    if (lv > 0) { var pv = new Image(); pv.src = imgUrl(id, lv - 1); }
  }

  /* ── 렌더 ─────────────────────────────────────────────── */
  function curWeapon() {
    if (!isWeaponId(state.weapon)) state.weapon = WEAPONS[0].id; /* 저장값이 손상돼도 잘못된 무기로 새지 않게 */
    return weaponOf(state.weapon);
  }
  function curLv() { return state.w[curWeapon().id].lv; }
  /* 강화·판매 버튼이 적용될 무기 — 도감 미리보기 중이면 보고 있는 무기가 대상 */
  function actionWeapon() { return previewOverride ? previewOverride.weapon : curWeapon(); }
  function countSeen() {
    var n = 0;
    for (var i = 0; i < WEAPONS.length; i++) n += Object.keys(state.seen[WEAPONS[i].id] || {}).length;
    return n;
  }
  function discover(id, lv) { if (!state.seen[id]) state.seen[id] = {}; state.seen[id][String(lv)] = 1; }

  function renderTabs() {
    var tabs = root.querySelectorAll("[data-wf-tab]");
    for (var i = 0; i < tabs.length; i++) {
      var id = tabs[i].getAttribute("data-wf-tab");
      tabs[i].setAttribute("aria-selected", id === state.weapon ? "true" : "false");
      tabs[i].classList.toggle("is-on", id === state.weapon);
      var lab = tabs[i].querySelector("[data-wf-tablv]");
      if (lab) lab.textContent = "+" + state.w[id].lv;
    }
  }
  function renderStats() {
    el.wfGold.textContent = fmtN(state.gold);
    el.wfStones.textContent = String(state.stones);
    el.wfBest.textContent = "+" + state.bestOverall;
    var m = state.muted;
    el.wfMute.textContent = m ? "🔇" : "🔊";
    el.wfMute.setAttribute("aria-pressed", m ? "true" : "false");
    el.wfMute.setAttribute("aria-label", m ? "대장간 소리 켜기" : "대장간 소리 끄기");
  }
  function renderTrain() {
    if (el.wfTrainHits) el.wfTrainHits.textContent = fmtN(state.trainHits || 0);
    if (el.wfTrainGold) el.wfTrainGold.textContent = fmtN(state.trainGold || 0) + " G";
  }
  /* 상단 탭 전환: 강화하기(forge) ↔ 수련하기(train). 골드·상태는 하나로 공유된다. */
  function setMode(next) {
    mode = next === "train" ? "train" : "forge";
    var isTrain = mode === "train";
    if (el.wfPanelForge) el.wfPanelForge.hidden = isTrain;
    if (el.wfPanelTrain) el.wfPanelTrain.hidden = !isTrain;
    if (el.wfModeForge) {
      el.wfModeForge.classList.toggle("is-on", !isTrain);
      el.wfModeForge.setAttribute("aria-selected", isTrain ? "false" : "true");
      el.wfModeForge.tabIndex = isTrain ? -1 : 0;
    }
    if (el.wfModeTrain) {
      el.wfModeTrain.classList.toggle("is-on", isTrain);
      el.wfModeTrain.setAttribute("aria-selected", isTrain ? "true" : "false");
      el.wfModeTrain.tabIndex = isTrain ? 0 : -1;
    }
    if (isTrain) renderTrain(); else renderAll();   /* 강화하기로 돌아오면 버튼·확률·골드를 최신 상태로 */
  }
  function renderParticles(lv, color) {
    var host = el.wfParticles;
    if (!host) return;
    var count = Math.min(26, Math.round(3 + lv * 0.8));
    var html = "";
    for (var i = 0; i < count; i++) {
      var x = Math.round(Math.random() * 100);
      var dur = (1.6 + Math.random() * 2.4).toFixed(2);
      var dl = (Math.random() * -3).toFixed(2);
      var sz = (2 + Math.random() * 4).toFixed(1);
      var dx = Math.round(-30 + Math.random() * 60);
      html += '<span style="--x:' + x + '%;--d:' + dur + 's;--dl:' + dl + 's;--s:' + sz + 'px;--dx:' + dx + 'px"></span>';
    }
    host.innerHTML = html;
    host.style.setProperty("--wf-c", color);
  }
  function renderWeapon() {
    var wp = curWeapon();
    var view = previewOverride || { weapon: wp, lv: curLv() };
    var vw = view.weapon, lv = view.lv;
    var ti = tierIdx(lv), tier = TIERS[ti];
    var stage = el.wfStage;
    stage.dataset.tier = String(ti);
    stage.style.setProperty("--wf-c", tier.color);
    stage.style.setProperty("--wf-glow", (lv / MAX).toFixed(3));
    stage.classList.toggle("has-ring", ti >= 3);
    stage.classList.toggle("has-ring2", ti >= 6);
    stage.classList.toggle("is-preview", !!previewOverride);
    renderImage(vw.id, lv);
    preloadNext(curWeapon().id, curLv());
    renderParticles(lv, tier.color);
    el.wfTier.textContent = "TIER " + tier.label + " · " + tier.name + (previewOverride ? " · 도감 미리보기" : "");
    el.wfLvChip.textContent = "+" + lv;
    var name = vw.names[ti];
    if (previewOverride) {
      el.wfName.innerHTML = esc(name) + ' <em>+' + lv + "</em>";
      var realLv = state.w[vw.id].lv;
      el.wfNext.textContent = "도감 미리보기 — 무기 강화하기를 누르면 " + vw.name + eulWord(vw.name) + " 선택해 +" + realLv + "에서 강화합니다";
    } else {
      el.wfName.innerHTML = esc(name) + ' <em>+' + lv + "</em>";
      el.wfNext.textContent = lv >= MAX ? "최고 단계 달성 — 창세의 신화" : "다음 단계 +" + (lv + 1) + " · " + wp.names[tierIdx(lv + 1)];
    }
    el.wfBarFill.style.width = Math.min(100, (lv / MAX) * 100).toFixed(1) + "%";
    if (!previewOverride) {
      var row = lv < MAX ? PROB[lv] : null;
      el.wfPSuc.textContent = row ? row[0] + "%" : "—";
      el.wfPStay.textContent = row ? row[1] + "%" : "—";
      el.wfPDown.textContent = row ? row[2] + "%" + (row[2] ? " (−" + degAmt(lv) + ")" : "") : "—";
      el.wfPBreak.textContent = row ? row[3] + "%" : "—";
    } else {
      el.wfPSuc.textContent = "—"; el.wfPStay.textContent = "—"; el.wfPDown.textContent = "—"; el.wfPBreak.textContent = "—";
    }
  }
  function renderButtons() {
    var aw = actionWeapon();
    var lv = state.w[aw.id].lv;
    var c = cost(lv), sp = sellPrice(lv);
    if (lv >= MAX) {
      el.wfEnhance.disabled = true;
      el.wfEnhance.querySelector("b").textContent = aw.name + " 최고 단계";
      el.wfCost.textContent = "MAX +30";
    } else {
      el.wfEnhance.disabled = busy || state.gold < c;
      el.wfEnhance.querySelector("b").textContent = busy ? "두드리는 중…" : "무기 강화하기";
      el.wfCost.textContent = state.gold < c ? "골드 부족 · " + fmtN(c) + " G 필요" : "-" + fmtN(c) + " G · " + aw.name + " +" + (lv + 1) + " 도전";
    }
    el.wfEnhance.classList.toggle("is-poor", !busy && lv < MAX && state.gold < c);
    el.wfSell.disabled = busy;
    el.wfSellLbl.textContent = sellArmed ? "정말 +" + lv + " 판매?" : "판매";
    el.wfSell.classList.toggle("is-armed", sellArmed);
    el.wfSellAmt.textContent = "+" + fmtN(sp) + " G";
    el.wfBuyStone.disabled = busy || state.gold < STONE_PRICE;
    el.wfBuyStone.classList.toggle("is-poor", !busy && state.gold < STONE_PRICE);
    el.wfShare.disabled = busy;
  }
  function renderNote() {
    var lv = state.w[actionWeapon().id].lv;
    var parts = [];
    if (state.stones > 0) parts.push("🛡️ 보호석 " + state.stones + "개 보유 — 파괴 판정 시 자동으로 1개를 써서 +" + lv + eul(lv) + " 지킵니다.");
    else parts.push("⚠️ 보호석이 없으면 파괴 판정 시 무기가 +0으로 초기화됩니다.");
    parts.push("💥 파괴 누적 " + state.pity + "/3 — 3회가 되면 보호석 1개를 무료로 지급합니다.");
    if (lv > 0) parts.push("하락 시 +" + Math.max(0, lv - degAmt(lv)) + "로 내려갑니다.");
    el.wfNote.textContent = parts.join(" ");
  }
  function renderLog() {
    var list = state.log.slice(0, 10);
    if (!list.length) {
      el.wfLogList.innerHTML = '<li class="wf-log-empty">아직 강화 기록이 없습니다. 첫 망치를 내려놓아 보세요.</li>';
      return;
    }
    var html = "";
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      html += '<li class="wf-log-item wf-k-' + esc(it.k || "stay") + '"><span class="wf-log-dot" aria-hidden="true"></span><span class="wf-log-m">' + esc(it.m) + '</span><time>' + esc(timeStr(it.t || Date.now())) + "</time></li>";
    }
    el.wfLogList.innerHTML = html;
  }
  function renderCodex() {
    var total = WEAPONS.length * (MAX + 1);
    var seen = countSeen();
    el.wfCodexCount.textContent = seen + " / " + total + " · " + ((seen / total) * 100).toFixed(1) + "%";
    el.wfCodexFill.style.width = ((seen / total) * 100).toFixed(1) + "%";
    var html = "";
    for (var i = 0; i < WEAPONS.length; i++) {
      var wp = WEAPONS[i], sn = state.seen[wp.id] || {};
      var got = Object.keys(sn).length;
      html += '<div class="wf-cd-group"><div class="wf-cd-head"><b>' + wp.icon + " " + wp.name + "</b><span>" + got + " / " + (MAX + 1) + "</span></div>";
      html += '<div class="wf-cd-grid">';
      for (var lv = 0; lv <= MAX; lv++) {
        var on = !!sn[String(lv)];
        var tcol = TIERS[tierIdx(lv)].color;
        var cur = !previewOverride && wp.id === state.weapon && lv === curLv();
        if (on) {
          html += '<button type="button" class="wf-cd-cell is-on' + (cur ? " is-cur" : "") + '" data-wf-codex="' + wp.id + "-" + lv + '" style="--c:' + tcol + '" title="' + esc(wp.names[tierIdx(lv)]) + " +" + lv + '" aria-label="' + esc(wp.names[tierIdx(lv)]) + " 플러스 " + lv + ' 미리보기">' +
            '<img loading="lazy" decoding="async" src="' + imgUrl(wp.id, lv) + '" alt=""><span>+' + lv + "</span></button>";
        } else {
          html += '<span class="wf-cd-cell is-off" aria-label="미획득 단계">+' + lv + "</span>";
        }
      }
      html += "</div></div>";
    }
    el.wfCodexBody.innerHTML = html;
    var imgs = el.wfCodexBody.querySelectorAll("img");
    for (var k = 0; k < imgs.length; k++) imgs[k].addEventListener("error", function () { this.style.display = "none"; });
  }
  var codexSig = "";
  function codexSignature() {
    var parts = [state.weapon, curLv(), previewOverride ? previewOverride.weapon.id + "-" + previewOverride.lv : "-"];
    for (var i = 0; i < WEAPONS.length; i++) parts.push(Object.keys(state.seen[WEAPONS[i].id] || {}).length);
    return parts.join("|");
  }
  function renderCodexIfNeeded() {
    var sig = codexSignature();
    if (sig === codexSig) return;
    codexSig = sig;
    renderCodex();
  }
  function renderAll() {
    renderTabs(); renderStats(); renderWeapon(); renderButtons(); renderNote(); renderLog(); renderCodexIfNeeded(); renderTrain();
  }

  /* ── 연출 ─────────────────────────────────────────────── */
  function showPop(main, sub, kind) {
    var p = el.wfPop;
    p.className = "wf-pop k-" + kind;
    p.innerHTML = '<b>' + esc(main) + "</b>" + (sub ? "<small>" + esc(sub) + "</small>" : "");
    /* 강제로 재생 */
    void p.offsetWidth;
    p.classList.add("show");
    clearTimeout(popTimer);
    popTimer = setTimeout(function () { p.classList.remove("show"); }, 1600);
  }
  function flash(kind) {
    var f = el.wfFlash;
    f.className = "wf-flash f-" + kind;
    void f.offsetWidth;
    f.classList.add("on");
    clearTimeout(flashTimer);
    flashTimer = setTimeout(function () { f.classList.remove("on"); }, 520);
  }
  function shake() {
    var s = el.wfStage;
    s.classList.remove("wf-shake");
    void s.offsetWidth;
    s.classList.add("wf-shake");
    clearTimeout(shakeTimer);
    shakeTimer = setTimeout(function () { s.classList.remove("wf-shake"); }, 620);
  }

  /* ── 기록 등록 (명예의 전당) ────────────────────────────── */
  var hallAttached = false;
  function submitRecord(wid) {
    var host = document.getElementById("wfHallHost");
    if (!host) return;
    if (!window.PGLeaderboard || typeof window.PGLeaderboard.attach !== "function") return;
    var wp = wid && isWeaponId(wid) ? weaponOf(wid) : curWeapon();
    var lv = state.w[wp.id].lv;
    var detail = wp.name + " +" + lv + " · 판매 " + fmtN(state.bestSale) + "G";
    host.hidden = false;
    host.innerHTML = "";
    var stat = document.getElementById("wfBoardStatic");
    if (stat) stat.hidden = true;
    try { window.PGLeaderboard.attach(host, TEST_ID, state.bestOverall, detail); } catch (e) {}
    hallAttached = true;
  }

  /* ── 동작 ─────────────────────────────────────────────── */
  function selectWeapon(id) {
    if (!isWeaponId(id)) return;
    state.weapon = id;
    previewOverride = null;
    disarmSell();
    if (busy) el.wfStage.classList.remove("wf-striking"); /* 진행 중인 강화는 두드린 무기(pendingId)에만 적용된다 */
    save();
    renderAll();
  }
  function previewLevel(wp, lv) {
    if (busy) { if (window.QAToast) window.QAToast("강화 연출이 끝난 뒤에 도감을 미리 볼 수 있습니다"); return; }
    disarmSell();
    previewOverride = { weapon: wp, lv: lv };
    renderWeapon(); renderButtons(); renderNote();
    showPop(wp.names[tierIdx(lv)] + " +" + lv, "도감 미리보기 · 무기 강화하기를 누르면 " + wp.name + eulWord(wp.name) + " 선택해 강화합니다", "preview");
  }
  /* 도감 미리보기 중에 강화·판매를 누르면, 지금 보고 있는 무기를 실제 선택 무기로 확정한다.
     "눈에 보이는 무기가 강화된다" — 미리보기 중인 다른 무기를 두고 선택된 무기(검)가 강화되던 문제를 막는다. */
  function commitPreview() {
    if (!previewOverride) return false;
    var wp = previewOverride.weapon;
    previewOverride = null;
    if (wp && isWeaponId(wp.id) && state.weapon !== wp.id) {
      state.weapon = wp.id;
      disarmSell();
      save();
      return true;
    }
    return false;
  }
  function toggleMute() {
    state.muted = !state.muted;
    save();
    renderStats();
    if (!state.muted) sfx.buy();
  }
  function pushLog(k, m) {
    state.log.unshift({ t: Date.now(), k: k, m: m });
    state.log = state.log.slice(0, 14);
  }
  function disarmSell() {
    sellArmed = false;
    clearTimeout(sellArmTimer);
  }
  function onEnhance() {
    if (busy) return;
    if (commitPreview()) renderAll();   /* 도감 미리보기 중이면 보고 있던 무기를 선택해 그 무기를 강화 */
    var wp = curWeapon(), lv = curLv();
    if (lv >= MAX) { showPop("이미 +30", "최고 단계입니다", "stay"); sfx.deny(); return; }
    var c = cost(lv);
    if (state.gold < c) { showPop("골드 부족", fmtN(c) + " G 필요", "stay"); sfx.deny(); return; }
    disarmSell();
    busy = true;
    pendingId = wp.id;   /* 이번 강화의 대상 무기를 고정 — 연출 중 탭을 바꿔도 이 무기에만 적용 */
    state.gold -= c;
    renderStats(); renderButtons(); renderNote();
    el.wfStage.classList.remove("wf-striking");
    void el.wfStage.offsetWidth;
    el.wfStage.classList.add("wf-striking");
    sfx.swing();
    setTimeout(function () { sfx.hit(); }, 250);
    setTimeout(function () { resolveEnhance(); }, 640);
  }
  function resolveEnhance() {
    var id = pendingId || curWeapon().id;   /* 연출 중 탭을 바꿨더라도 결과는 두드린 무기에 적용 */
    pendingId = null;
    var wp = weaponOf(id), lv = state.w[id].lv;
    var row = PROB[lv];
    var res;
    if (forced) { res = forced; forced = null; }
    else {
      var roll = Math.random() * 100;
      if (roll < row[0]) res = "success";
      else if (roll < row[0] + row[1]) res = "maintain";
      else if (roll < row[0] + row[1] + row[2]) res = "downgrade";
      else res = "destroy";
    }
    if (res === "destroy" && lv === 0) res = "maintain"; /* +0은 파괴 없음(안전장치) */
    el.wfStage.classList.remove("wf-striking");

    if (res === "success") {
      var nlv = lv + 1;
      state.w[id].lv = nlv;
      discover(id, nlv);
      var ti = tierIdx(nlv), prevTi = tierIdx(lv);
      if (nlv > state.w[id].best) state.w[id].best = nlv;
      var newBest = nlv > state.bestOverall;
      if (newBest) state.bestOverall = nlv;
      pushLog("ok", wp.name + " +" + lv + " → +" + nlv + " 강화 성공" + (ti > prevTi ? " · 티어 " + TIERS[ti].label + " 승급!" : ""));
      if (nlv === MAX) {
        showPop(wp.name + " 전설 완성! +30", wp.names[ti] + " — 창세의 신화", "max");
        flash("max"); sfx.fanfare();
        pushLog("max", "★ " + wp.name + " +30 " + wp.names[ti] + " 완성!");
      } else if (ti > prevTi) {
        showPop(wp.name + " 성공! +" + nlv, "TIER " + TIERS[ti].label + " · " + TIERS[ti].name, "ok");
        flash("ok"); sfx.success(nlv);
      } else {
        showPop(wp.name + " 성공! +" + nlv, wp.names[ti] + (nlv >= 20 ? " · 진짜 도파민 구간" : ""), "ok");
        flash("ok"); sfx.success(nlv);
      }
      if (newBest) submitRecord(id);
    } else if (res === "maintain") {
      pushLog("stay", wp.name + " +" + lv + " 유지");
      showPop(wp.name + " 유지 +" + lv, "아무 일도 일어나지 않았다…", "stay");
      sfx.maintain();
    } else if (res === "downgrade") {
      var amt = degAmt(lv), dlv = Math.max(0, lv - amt);
      state.w[id].lv = dlv;
      discover(id, dlv);
      pushLog("down", wp.name + " +" + lv + " → +" + dlv + " 하락 (−" + (lv - dlv) + ")");
      showPop(wp.name + " 하락 +" + dlv, "+" + lv + "에서 " + (lv - dlv) + "단계 내려갔습니다", "down");
      sfx.downgrade();
    } else { /* destroy */
      if (state.stones > 0) {
        state.stones -= 1;
        pushLog("protect", wp.name + " +" + lv + " 파괴 판정 → 보호석 발동! (남은 " + state.stones + "개)");
        showPop("보호석 발동!", wp.name + " +" + lv + eul(lv) + " 지켰습니다", "protect");
        flash("protect"); sfx.protect();
      } else {
        state.w[id].lv = 0;
        state.breaks += 1;
        state.pity += 1;
        var gifted = false;
        if (state.pity >= 3) { state.pity -= 3; state.stones += 1; gifted = true; }
        pushLog("break", wp.name + " +" + lv + " → +0 파괴!" + (gifted ? " (파괴 3회 누적 · 보호석 1개 지급)" : ""));
        showPop(wp.name + " 파괴! +" + lv + " → +0", gifted ? "파괴 3회 누적 — 보호석 1개를 무료로 지급했습니다" : "무기가 산산조각 났습니다", "break");
        flash("break"); shake(); sfx.destroy();
      }
    }
    busy = false;
    save();
    renderAll();
  }
  function onSellClick() {
    if (busy) return;
    if (commitPreview()) renderAll();   /* 도감 미리보기 중이면 보고 있던 무기를 판매 대상으로 확정 */
    var wp = curWeapon(), id = wp.id, lv = state.w[id].lv;
    if (lv >= 10 && !sellArmed) {
      sellArmed = true;
      clearTimeout(sellArmTimer);
      sellArmTimer = setTimeout(function () { sellArmed = false; renderButtons(); }, 2600);
      renderButtons();
      return;
    }
    disarmSell();
    var amt = sellPrice(lv);
    state.gold += amt;
    state.sales += 1;
    state.soldGold += amt;
    state.w[id].lv = 0;
    discover(id, 0);
    var newSale = false;
    if (amt > state.bestSale) { state.bestSale = amt; newSale = true; }
    pushLog("sell", wp.name + " +" + lv + " 판매 → +" + fmtN(amt) + " G");
    showPop("판매 완료 +" + fmtN(amt) + " G", wp.name + " +" + lv + " → 새 +0 무기 지급", "sell");
    sfx.sell();
    if (newSale) submitRecord(id);
    save();
    renderAll();
  }
  function onBuyStone() {
    if (busy) return;
    previewOverride = null;
    if (state.gold < STONE_PRICE) { showPop("골드 부족", STONE_PRICE + " G 필요", "stay"); sfx.deny(); return; }
    state.gold -= STONE_PRICE;
    state.stones += 1;
    pushLog("buy", "보호석 1개 구매 (−" + fmtN(STONE_PRICE) + " G · 보유 " + state.stones + "개)");
    showPop("보호석 +1", "보유 " + state.stones + "개 · 파괴 시 자동 방어", "buy");
    sfx.buy();
    save();
    renderAll();
  }
  function onShare() {
    if (commitPreview()) renderAll();
    var wp = curWeapon(), lv = curLv();
    var total = WEAPONS.length * (MAX + 1), seen = countSeen();
    var line = "⚔️ 전설의 대장간: 무기 강화하기 — " + wp.icon + " " + wp.name + " +" + lv + " · 최고 +" + state.bestOverall + " · 도감 " + seen + "/" + total + " · 판매 누적 " + fmtN(state.soldGold) + " G";
    var code = "FORGE-" + wp.id.toUpperCase() + "-" + lv;
    var text = line + "\n" + code + "\n" + location.origin + "/weapon-forge";
    if (window.QACopy) window.QACopy(text, "결과 카드가 복사되었습니다");
    else if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text);
    showPop("결과 카드 복사", "스포일러 없는 요약 · " + code, "preview");
  }

  /* ── 수련하기: 허수아비 타격 ─────────────────────────────
     클릭/탭(또는 Space·Enter)마다 1 G ~ 25 G 랜덤 정수를 즉시 지급한다.
     골드는 강화하기와 같은 state.gold에 바로 더해지고 save()로 저장된다. */
  function prefersReduced() {
    try { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; }
  }
  function onDummyHit(ev) {
    var gain = TRAIN_MIN + Math.floor(Math.random() * (TRAIN_MAX - TRAIN_MIN + 1));
    state.gold += gain;
    state.trainHits = (state.trainHits || 0) + 1;
    state.trainGold = (state.trainGold || 0) + gain;
    save();
    renderStats(); renderTrain();

    var stage = el.wfTrainStage, host = el.wfTFloatHost;
    if (stage && host) {
      var rect = stage.getBoundingClientRect();
      var px, py;
      var hasPoint = ev && typeof ev.clientX === "number" && (ev.clientX !== 0 || ev.clientY !== 0);
      if (hasPoint) { px = ev.clientX - rect.left; py = ev.clientY - rect.top; }
      else { px = rect.width * (0.38 + Math.random() * 0.24); py = rect.height * 0.42; }
      px = Math.max(26, Math.min(rect.width - 26, px));
      py = Math.max(30, Math.min(rect.height - 26, py));

      /* +N G 플로팅 팝업 (터치 지점 / 키보드는 허수아비 위쪽) */
      var f = document.createElement("span");
      f.className = "wf-tfloat" + (gain >= 20 ? " is-big" : gain >= 10 ? " is-mid" : "");
      f.style.left = ((px / rect.width) * 100).toFixed(2) + "%";
      f.style.top = ((py / rect.height) * 100).toFixed(2) + "%";
      f.style.setProperty("--dx", Math.round(-26 + Math.random() * 52) + "px");
      f.textContent = "+" + gain + " G";
      host.appendChild(f);
      setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, 950);

      /* 짚 먼지 파티클 */
      if (!prefersReduced()) {
        for (var i = 0; i < 5; i++) {
          var s = document.createElement("span");
          s.className = "wf-tstraw";
          var ang = (-155 + Math.random() * 130) * Math.PI / 180;
          var dist = 28 + Math.random() * 46;
          s.style.left = px.toFixed(1) + "px";
          s.style.top = py.toFixed(1) + "px";
          s.style.setProperty("--sx", Math.round(Math.cos(ang) * dist) + "px");
          s.style.setProperty("--sy", Math.round(Math.sin(ang) * dist - 14) + "px");
          s.style.setProperty("--sr", Math.round(-140 + Math.random() * 280) + "deg");
          s.style.setProperty("--sd", (0.45 + Math.random() * 0.25).toFixed(2) + "s");
          host.appendChild(s);
          (function (node) { setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 780); })(s);
        }
      }
    }

    /* 허수아비 흔들림 */
    var sh = el.wfDummyShake;
    if (sh && !prefersReduced()) {
      sh.classList.remove("is-hit");
      void sh.offsetWidth;
      sh.classList.add("is-hit");
      clearTimeout(hitAnimTimer);
      hitAnimTimer = setTimeout(function () { sh.classList.remove("is-hit"); }, 360);
    }
    sfx.straw();
  }

  /* ── 검증용 읽기 훅 (화면·저장에는 영향 없음) ────────────── */
  window.WFForge = {
    snapshot: function () {
      return {
        weapon: state.weapon, lv: curLv(), gold: state.gold, stones: state.stones, breaks: state.breaks, pity: state.pity,
        bestOverall: state.bestOverall, bestSale: state.bestSale, soldGold: state.soldGold, sales: state.sales,
        seen: countSeen(), muted: state.muted, busy: busy, prob: curLv() < MAX ? PROB[curLv()].slice() : null,
        cost: curLv() < MAX ? cost(curLv()) : null, sellPrice: sellPrice(curLv()),
        weapons: JSON.parse(JSON.stringify(state.w)), log: state.log.slice(0, 5),
        trainHits: state.trainHits || 0, trainGold: state.trainGold || 0, mode: mode
      };
    },
    force: function (k) { forced = k || null; return forced; },
    mode: function (next) { if (next) { setMode(next); } return mode; },
    /* 검증 전용: 준비된 상태 세팅 (새로고침 없는 테스트용) */
    seed: function (patch) {
      if (!patch || typeof patch !== "object") return false;
      previewOverride = null;
      if (typeof patch.gold === "number") state.gold = patch.gold;
      if (typeof patch.stones === "number") state.stones = patch.stones;
      if (typeof patch.weapon === "string" && isWeaponId(patch.weapon)) state.weapon = patch.weapon;
      if (patch.lv != null) { var id = curWeapon().id; state.w[id].lv = Math.max(0, Math.min(MAX, patch.lv | 0)); discover(id, state.w[id].lv); if (state.w[id].lv > state.w[id].best) state.w[id].best = state.w[id].lv; if (state.w[id].lv > state.bestOverall) state.bestOverall = state.w[id].lv; }
      if (typeof patch.bestSale === "number") state.bestSale = patch.bestSale;
      if (typeof patch.trainHits === "number") state.trainHits = Math.max(0, Math.round(patch.trainHits));
      if (typeof patch.trainGold === "number") state.trainGold = Math.max(0, Math.round(patch.trainGold));
      save(); renderAll(); return true;
    },
    reset: function () { previewOverride = null; pendingId = null; busy = false; state = freshState(); save(); renderAll(); return true; }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  function init() {
    if (!build()) return;
    if (PROB.length !== MAX) { /* 확률표 행 수 검증 */ }
    renderAll();
  }
})();
