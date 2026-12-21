/* 팔레트 : PLAYGROUND — NO.17 실시간 온라인 섯다 (멀티 대전 + 전 유저 패턴 통합 학습 AI)
 * 화투 20장 SVG · 족보·특수패 판정 · 2/3장 베팅 엔진 위에
 * online 멀티(Firestore seotda_rooms · seotda_matchmaking)와 전 유저 학습 두뇌(global_ai_brain/seotda_v1)를 얹었다.
 * UX 카피·족보표·AI 배지: data/seotda-ux.js (6개국어)
 * 랭킹: playground_records/seotda/scores (보유자산 · PGLeaderboard.attach) */
(function () {
  'use strict';
  var root = document.getElementById('seotdaApp');
  if (!root) return;


/* ===== i18n helpers ===== */
function T(s) {
  try { if (window.PGI18n && typeof window.PGI18n.t === 'function') return window.PGI18n.t(s); } catch (e) {}
  return s;
}
function TF(s, vars) {
  var out = T(s);
  if (vars) { for (var k in vars) out = out.split('{' + k + '}').join(String(vars[k])); }
  return out;
}
function curLang() {
  try { if (window.PGI18n && window.PGI18n.lang) return window.PGI18n.lang; } catch (e) {}
  try { var q = new URLSearchParams(location.search).get('lang'); if (q) return q; } catch (e) {}
  return 'ko';
}

/* ===== 기본 유틸 ===== */
function readLS(key, fallback) {
  try { var v = localStorage.getItem(key); return v == null ? fallback : v; } catch (e) { return fallback; }
}
function writeLS(key, value) { try { localStorage.setItem(key, String(value)); } catch (e) {} }
function readSS(key, fallback) {
  try { var v = sessionStorage.getItem(key); return v == null ? fallback : v; } catch (e) { return fallback; }
}
function writeSS(key, value) { try { sessionStorage.setItem(key, String(value)); } catch (e) {} }
function intOr(v, d) { var n = parseInt(v, 10); return Number.isFinite(n) ? n : d; }
function fmt(n) {
  var v = Math.round(Number(n) || 0);
  return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
  });
}
function randHex(bytes) {
  var out = '';
  var a = new Uint8Array(bytes || 16);
  if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(a);
  else for (var i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256);
  for (var j = 0; j < a.length; j++) out += (a[j] < 16 ? '0' : '') + a[j].toString(16);
  return out;
}
function fnv1a(str) {
  var h = 2166136261 >>> 0;
  for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
function mulberry32(seed) {
  var a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    var t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function seededShuffle(arr, seedStr) {
  var rnd = mulberry32(fnv1a(seedStr));
  var a = arr.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(rnd() * (i + 1));
    var t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

/* ===== SHA-256 (동기 구현, 커밋-리빌 해시용) ===== */
var SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
];
function sha256hex(msg) {
  var bytes = [];
  for (var i = 0; i < msg.length; i++) {
    var c = msg.charCodeAt(i);
    if (c < 0x80) bytes.push(c);
    else if (c < 0x800) { bytes.push(0xc0 | (c >> 6), 0x80 | (c & 63)); }
    else { bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); }
  }
  var bitLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  for (var s = 7; s >= 0; s--) bytes.push((s >= 4 ? 0 : (bitLen >>> (s * 8)) & 255));
  var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  var w = new Array(64);
  for (var off = 0; off < bytes.length; off += 64) {
    for (var t = 0; t < 16; t++) {
      w[t] = (bytes[off + t * 4] << 24) | (bytes[off + t * 4 + 1] << 16) | (bytes[off + t * 4 + 2] << 8) | bytes[off + t * 4 + 3];
    }
    for (t = 16; t < 64; t++) {
      var s0 = ((w[t - 15] >>> 7) | (w[t - 15] << 25)) ^ ((w[t - 15] >>> 18) | (w[t - 15] << 14)) ^ (w[t - 15] >>> 3);
      var s1 = ((w[t - 2] >>> 17) | (w[t - 2] << 15)) ^ ((w[t - 2] >>> 19) | (w[t - 2] << 13)) ^ (w[t - 2] >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
    }
    var a = H[0], b = H[1], c2 = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for (t = 0; t < 64; t++) {
      var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      var ch = (e & f) ^ (~e & g);
      var temp1 = (h + S1 + ch + SHA256_K[t] + w[t]) | 0;
      var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      var maj = (a & b) ^ (a & c2) ^ (b & c2);
      var temp2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + temp1) | 0; d = c2; c2 = b; b = a; a = (temp1 + temp2) | 0;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c2) | 0; H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  var hex = '';
  for (var k = 0; k < 8; k++) hex += ('00000000' + (H[k] >>> 0).toString(16)).slice(-8);
  return hex;
}

/* ===== 상태 ===== */
var KEYS = {
  balance: 'pg_seotda_balance',
  nick: 'pg_seotda_nick',
  muted: 'pg_seotda_muted',
  cardMode: 'pg_seotda_cardmode',
  seats: 'pg_seotda_seats',
  wins: 'pg_seotda_wins',
  losses: 'pg_seotda_losses',
  rematches: 'pg_seotda_rematches',
  uid: 'pg_seotda_uid'
};
var START_BALANCE = 5000;
var CHARGE_AMOUNT = 2000;
var ROOM_TTL = 2 * 60 * 60 * 1000;
var TURN_MS = 30000;
var PEEL_MS = 30000;
var REVEAL_MS = 20000;
var COMMIT_MS = 45000;
var CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

var state = {
  balance: START_BALANCE,
  nickname: '',
  muted: false,
  cardMode: '2',
  seats: '2',
  wins: 0,
  losses: 0,
  rematches: 0,
  uid: ''
};

function defaultNick() {
  return '플레이어 ' + String(1000 + Math.floor(Math.random() * 9000));
}
function loadState() {
  state.balance = Math.max(0, intOr(readLS(KEYS.balance, ''), START_BALANCE));
  state.nickname = (readLS(KEYS.nick, '') || '').trim().slice(0, 12) || '';
  if (!state.nickname) {
    try { state.nickname = (localStorage.getItem('pg_nick') || '').trim().slice(0, 12); } catch (e) {}
  }
  if (!state.nickname) state.nickname = defaultNick();
  state.wins = Math.max(0, intOr(readLS(KEYS.wins, '0'), 0));
  state.losses = Math.max(0, intOr(readLS(KEYS.losses, '0'), 0));
  state.rematches = Math.max(0, intOr(readLS(KEYS.rematches, '0'), 0));
  state.cardMode = readLS(KEYS.cardMode, '2') === '3' ? '3' : '2';
  state.seats = readLS(KEYS.seats, '2') === '3' ? '3' : '2';
  state.muted = readLS(KEYS.muted, '0') === '1';
  state.uid = readSS(KEYS.uid, '');
  if (!state.uid) { state.uid = 'u' + randHex(8); writeSS(KEYS.uid, state.uid); }
  writeLS(KEYS.balance, state.balance);
  writeLS(KEYS.nick, state.nickname);
}
function saveBalance() { writeLS(KEYS.balance, Math.max(0, Math.round(state.balance))); }
function saveNickname(nn) {
  state.nickname = nn;
  writeLS(KEYS.nick, nn);
  try { localStorage.setItem('pg_nick', nn); } catch (e) {}
}

/* ===== Firebase (atelier-select · 지연 로드) ===== */
var FIREBASE_CONFIG = {
  apiKey: 'AIzaSyAOREa3LeiJUOWNmZ9IxvPck3CQTOZ-hhA',
  authDomain: 'atelier-select.firebaseapp.com',
  projectId: 'atelier-select',
  storageBucket: 'atelier-select.firebasestorage.app',
  messagingSenderId: '962177254631',
  appId: '1:962177254631:web:300486c8f0617a5f67ce42'
};
var fb = { ready: null, db: null, fs: null, mods: null, err: null };
function initFirebase() {
  if (fb.ready) return fb.ready;
  fb.ready = Promise.all([
    import('https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js')
  ]).then(function (mods) {
    var appMod = mods[0], fsMod = mods[1];
    var app = appMod.initializeApp(FIREBASE_CONFIG, 'pg-seotda');
    fb.db = fsMod.getFirestore(app);
    fb.fs = fsMod;
    fb.mods = mods;
    return fb;
  }).catch(function (e) {
    fb.err = e;
    console.warn('Seotda firebase init failed', e);
    return fb;
  });
  return fb.ready;
}
function fsErr(e) {
  var code = (e && e.code) ? String(e.code) : (e && e.message ? String(e.message) : 'unknown');
  if (/resource-exhausted|429|quota/i.test(code + ' ' + (e && e.message || ''))) return 'quota';
  if (/permission-denied/i.test(code)) return 'perm';
  if (/not-found/i.test(code)) return 'notfound';
  if (/unavailable|offline/i.test(code)) return 'offline';
  return code;
}

/* ===== 전 유저 패턴 통합 학습 AI — global_ai_brain/seotda_v1 =====
 * 1판이 끝날 때만 increment() 로 원자적 누적한다.
 * 문서 1개(seotda_v1)만 읽고, 5분 TTL 세션 캐시로 과도한 읽기를 막는다.
 * 베이지안 스무딩: rate = (prior * K + count) / (K + total) */
var BRAIN_COLL = 'global_ai_brain';
var BRAIN_ID = 'seotda_v1';
var BRAIN_TTL = 5 * 60 * 1000;
var BRAIN_TIERS = ['high', 'midHigh', 'midLow', 'bluffTier'];
var BRAIN_PRIOR = 0.35, BRAIN_K = 20;
var brain = { data: null, at: 0, loading: null };

function zeroTier() { return { hands: 0, agg: 0, dec: 0 }; }
function seedBrain() {
  return {
    v: 1, totalHands: 0,
    tierStats: { high: zeroTier(), midHigh: zeroTier(), midLow: zeroTier(), bluffTier: zeroTier() },
    aggressionIndex: 0, aggressionSamples: 0, updatedAt: 0
  };
}
function sanitizeBrain(raw) {
  var b = seedBrain();
  if (!raw || typeof raw !== 'object') return b;
  b.totalHands = Math.max(0, intOr(raw.totalHands, 0));
  b.aggressionIndex = Math.max(0, intOr(raw.aggressionIndex, 0));
  b.aggressionSamples = Math.max(0, intOr(raw.aggressionSamples, 0));
  b.updatedAt = Math.max(0, intOr(raw.updatedAt, 0));
  BRAIN_TIERS.forEach(function (t) {
    var src = raw.tierStats && raw.tierStats[t] ? raw.tierStats[t] : null;
    if (src) b.tierStats[t] = { hands: Math.max(0, intOr(src.hands, 0)), agg: Math.max(0, intOr(src.agg, 0)), dec: Math.max(0, intOr(src.dec, 0)) };
  });
  return b;
}
function loadBrainCache() {
  try {
    var raw = sessionStorage.getItem('pg_seotda_brain');
    if (!raw) return;
    var o = JSON.parse(raw);
    if (o && o.at && Date.now() - o.at < BRAIN_TTL) { brain.data = sanitizeBrain(o.data); brain.at = o.at; }
  } catch (e) {}
}
function saveBrainCache(data, at) {
  try { sessionStorage.setItem('pg_seotda_brain', JSON.stringify({ at: at, data: data })); } catch (e) {}
}
function getBrain(force) {
  if (!force && brain.data && Date.now() - brain.at < BRAIN_TTL) return Promise.resolve(brain.data);
  if (brain.loading) return brain.loading;
  brain.loading = initFirebase().then(function () {
    if (!fb.db) return brain.data || seedBrain();
    var fs = fb.fs;
    return fs.getDoc(fs.doc(fb.db, BRAIN_COLL, BRAIN_ID)).then(function (snap) {
      if (snap.exists()) {
        brain.data = sanitizeBrain(snap.data());
      } else {
        brain.data = seedBrain();
        return fs.setDoc(fs.doc(fb.db, BRAIN_COLL, BRAIN_ID), brain.data).catch(function () {});
      }
      brain.at = Date.now();
      saveBrainCache(brain.data, brain.at);
      return brain.data;
    });
  }).catch(function (e) {
    console.warn('Seotda brain load failed', e);
    return brain.data || seedBrain();
  }).then(function (d) {
    brain.loading = null;
    return d;
  });
  return brain.loading;
}
/* AI 학습 단계 1~5 (누적 10·30·75·150판에서 열림) */
function brainLevel(totalHands) {
  var t = Math.max(0, totalHands || 0);
  if (t >= 150) return 5;
  if (t >= 75) return 4;
  if (t >= 30) return 3;
  if (t >= 10) return 2;
  return 1;
}
function brainProfile() {
  var b = brain.data || seedBrain();
  var totalHands = b.totalHands || 0;
  var level = brainLevel(totalHands);
  var globalAgg = (BRAIN_PRIOR * BRAIN_K + (b.aggressionIndex || 0)) / (BRAIN_K + (b.aggressionSamples || 0));
  var tiers = {};
  BRAIN_TIERS.forEach(function (t) {
    var ts = b.tierStats[t] || zeroTier();
    var k = 10;
    tiers[t] = {
      hands: ts.hands || 0,
      rate: (BRAIN_PRIOR * k + (ts.agg || 0)) / (k + (ts.dec || 0))
    };
  });
  return { ok: !!(brain.data && brain.at), totalHands: totalHands, level: level, globalAgg: globalAgg, tiers: tiers };
}
function brainTilt() {
  var p = brainProfile();
  var g = p.globalAgg;                                  // 0.1~0.8, 기준 0.35
  var aggrMul = Math.max(0.82, Math.min(1.18, 0.94 + 0.45 * (g - BRAIN_PRIOR)));
  var bluffMul = Math.max(0.75, Math.min(1.35, 1.35 - 1.1 * g));
  var tightMul = Math.max(0.9, Math.min(1.12, 0.96 + 0.3 * (g - BRAIN_PRIOR)));
  var fieldBluffy = Math.max(0, Math.min(1, (p.tiers.bluffTier.rate - 0.30) / 0.30));
  return { level: p.level, aggrMul: aggrMul, bluffMul: bluffMul, tightMul: tightMul, bluffy: fieldBluffy * 0.7 };
}
function comboBrainTier(combo) {
  if (!combo) return 'bluffTier';
  if (combo.type === 'gwangttaeng' || combo.type === 'ttaeng' || combo.type === 'jogbo') return 'high';
  if (combo.type === 'special') return 'midLow';
  var k = combo.kicker || 0;
  if (k >= 8) return 'midHigh';
  if (k >= 4) return 'midLow';
  return 'bluffTier';
}
/* 사람의 한 판 기록을 전 유저 지표에 1회 누적한다 (익명 카운터만). */
function noteHandToBrain(tier, agg, dec) {
  agg = Math.max(0, Math.min(3, intOr(agg, 0)));
  dec = Math.max(0, Math.min(3, intOr(dec, 0)));
  if (BRAIN_TIERS.indexOf(tier) === -1) tier = 'bluffTier';
  return initFirebase().then(function () {
    if (!fb.db) return;
    var fs = fb.fs;
    var ref = fs.doc(fb.db, BRAIN_COLL, BRAIN_ID);
    var upd = {
      totalHands: fs.increment(1),
      aggressionIndex: fs.increment(agg),
      aggressionSamples: fs.increment(dec),
      updatedAt: Date.now()
    };
    upd['tierStats.' + tier + '.hands'] = fs.increment(1);
    upd['tierStats.' + tier + '.agg'] = fs.increment(agg);
    upd['tierStats.' + tier + '.dec'] = fs.increment(dec);
    return fs.updateDoc(ref, upd).catch(function (e) {
      if (fsErr(e) === 'notfound') {
        return fs.setDoc(ref, seedBrain()).then(function () { return fs.updateDoc(ref, upd); });
      }
      throw e;
    }).then(function () {
      /* 로컬 캐시도 즉시 갱신해 표시가 바로 바뀌게 한다 */
      if (brain.data) {
        var b = brain.data;
        b.totalHands = (b.totalHands || 0) + 1;
        b.aggressionIndex = (b.aggressionIndex || 0) + agg;
        b.aggressionSamples = (b.aggressionSamples || 0) + dec;
        var ts = b.tierStats[tier] || zeroTier();
        ts.hands += 1; ts.agg += agg; ts.dec += dec;
        b.tierStats[tier] = ts;
        b.updatedAt = Date.now();
        brain.at = Date.now();
        saveBrainCache(b, brain.at);
      }
    });
  }).catch(function (e) {
    console.warn('Seotda brain note failed', fsErr(e));
  });
}

/* ===== SOUND (mini-app 그대로) ===== */

/* ===== SOUND ===== */
const Sound = (() => {
  let ctx = null;
  let muted = false;
  function getCtx() {
    if (muted || typeof window === 'undefined') return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) { try { ctx = new AC(); } catch (e) { ctx = null; return null; } }
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    return ctx;
  }
  function tone(freq, dur, opts) {
    const c = getCtx(); if (!c) return;
    const o = opts || {};
    const t0 = c.currentTime + (o.delay || 0);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (o.slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, o.slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(o.gain || 0.06, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(c.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.03);
  }
  function thump(dur, gain, delay, freq) {
    const c = getCtx(); if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 1700; f.Q.value = 0.8;
    const g = c.createGain(); g.gain.value = gain || 0.05;
    src.connect(f); f.connect(g); g.connect(c.destination);
    src.start(t0);
  }
  return {
    setMuted(v) { muted = !!v; },
    isMuted() { return muted; },
    unlock() { getCtx(); },
    deal() { thump(0.06, 0.04, 0, 1500); thump(0.05, 0.03, 0.07, 1900); },
    chip() { tone(1250, 0.035, { type: 'triangle', gain: 0.045 }); tone(1650, 0.05, { type: 'triangle', gain: 0.035, delay: 0.045 }); thump(0.03, 0.025, 0.01, 2600); },
    check() { tone(240, 0.07, { type: 'sine', gain: 0.05 }); thump(0.03, 0.02, 0, 700); },
    fold() { tone(320, 0.15, { type: 'sine', gain: 0.05, slideTo: 150 }); },
    peelStart() { thump(0.035, 0.02, 0, 2200); },
    peel() { tone(520, 0.16, { type: 'sine', gain: 0.035, slideTo: 880 }); thump(0.05, 0.025, 0.02, 2300); },
    flip() { thump(0.05, 0.04, 0, 1500); tone(660, 0.05, { type: 'triangle', gain: 0.03, delay: 0.02 }); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, { type: 'triangle', gain: 0.055, delay: i * 0.09 })); },
    lose() { [392, 330, 262].forEach((f, i) => tone(f, 0.2, { type: 'sine', gain: 0.05, delay: i * 0.11 })); },
    rematch() { tone(440, 0.12, { type: 'triangle', gain: 0.05 }); tone(440, 0.12, { type: 'triangle', gain: 0.05, delay: 0.16 }); },
    click() { tone(900, 0.03, { type: 'triangle', gain: 0.03 }); }
  };
})();


/* ===== ENGINE BEGIN ===== */
const KIND_LABEL = { gwang: '광', yeolkkeut: '열끗', tti: '띠', pi: '피' };
const DECK = [
  { id: '1-0', m: 1, kind: 'gwang', name: '1월 송학 광' },
  { id: '1-1', m: 1, kind: 'pi', name: '1월 송학 피' },
  { id: '2-0', m: 2, kind: 'yeolkkeut', name: '2월 매화 열끗' },
  { id: '2-1', m: 2, kind: 'tti', name: '2월 매화 띠' },
  { id: '3-0', m: 3, kind: 'gwang', name: '3월 벚꽃 광' },
  { id: '3-1', m: 3, kind: 'pi', name: '3월 벚꽃 피' },
  { id: '4-0', m: 4, kind: 'yeolkkeut', name: '4월 흑싸리 열끗' },
  { id: '4-1', m: 4, kind: 'pi', name: '4월 흑싸리 피' },
  { id: '5-0', m: 5, kind: 'yeolkkeut', name: '5월 난초 열끗' },
  { id: '5-1', m: 5, kind: 'tti', name: '5월 난초 띠' },
  { id: '6-0', m: 6, kind: 'yeolkkeut', name: '6월 모란 열끗' },
  { id: '6-1', m: 6, kind: 'tti', name: '6월 모란 띠' },
  { id: '7-0', m: 7, kind: 'yeolkkeut', name: '7월 홍싸리 열끗' },
  { id: '7-1', m: 7, kind: 'pi', name: '7월 홍싸리 피' },
  { id: '8-0', m: 8, kind: 'gwang', name: '8월 공산명월 광' },
  { id: '8-1', m: 8, kind: 'yeolkkeut', name: '8월 공산명월 열끗' },
  { id: '9-0', m: 9, kind: 'yeolkkeut', name: '9월 국진 열끗' },
  { id: '9-1', m: 9, kind: 'pi', name: '9월 국진 피' },
  { id: '10-0', m: 10, kind: 'yeolkkeut', name: '10월 단풍 열끗' },
  { id: '10-1', m: 10, kind: 'pi', name: '10월 단풍 피' }
];
const CARD_BY_ID = {};
DECK.forEach(c => { CARD_BY_ID[c.id] = c; });

function cardOf(c) { return typeof c === 'string' ? CARD_BY_ID[c] : c; }

function makeCombo(a, b, key, type, score, label, sub, extra) {
  const lo = Math.min(a.m, b.m), hi = Math.max(a.m, b.m);
  const o = { cards: [a.id, b.id], months: [lo, hi], key, type, score, label, sub, special: null };
  if (extra) { for (const k in extra) o[k] = extra[k]; }
  return o;
}

function evaluateCombo(ca, cb) {
  const a = cardOf(ca), b = cardOf(cb);
  if (a.id === b.id) throw new Error('duplicate card: ' + a.id);
  const ids = [a.id, b.id];
  const has = id => ids[0] === id || ids[1] === id;
  const m1 = a.m, m2 = b.m;
  const lo = Math.min(m1, m2), hi = Math.max(m1, m2);

  // 광땡 — 38광땡이 최강, 13광땡과 18광땡은 같은 순위
  if (a.kind === 'gwang' && b.kind === 'gwang') {
    if (has('3-0') && has('8-0')) return makeCombo(a, b, 'gwang38', 'gwangttaeng', 1000, '38광땡', '3광 + 8광');
    if (has('1-0') && has('8-0')) return makeCombo(a, b, 'gwang18', 'gwangttaeng', 990, '18광땡', '1광 + 8광');
    if (has('1-0') && has('3-0')) return makeCombo(a, b, 'gwang13', 'gwangttaeng', 990, '13광땡', '1광 + 3광');
  }
  // 땡
  if (m1 === m2) {
    const label = m1 === 10 ? '장땡' : m1 === 1 ? '1땡(삥땡)' : m1 + '땡';
    return makeCombo(a, b, 'ttaeng' + m1, 'ttaeng', 900 + m1, label, m1 + '월 땡', { month: m1 });
  }
  // 특수패 (패 종류까지 따지는 조합)
  if ((m1 === 3 && m2 === 7) || (m1 === 7 && m2 === 3)) return makeCombo(a, b, 'ttaengjabi', 'special', 700, '땡잡이', '3월 + 7월', { special: 'ttaengjabi' });
  if (has('4-0') && has('7-0')) return makeCombo(a, b, 'eosa', 'special', 701, '암행어사', '4열끗 + 7열끗', { special: 'eosa' });
  if (has('4-0') && has('9-0')) return makeCombo(a, b, 'meonggusa', 'special', 703, '멍텅구리 구사', '4열끗 + 9열끗', { special: 'meonggusa' });
  if (lo === 4 && hi === 9) return makeCombo(a, b, 'gusa', 'special', 703, '구사', '4월 + 9월', { special: 'gusa' });
  // 이름 있는 족보
  if (lo === 1 && hi === 2) return makeCombo(a, b, 'alli', 'jogbo', 800, '알리', '1월 + 2월');
  if (lo === 1 && hi === 4) return makeCombo(a, b, 'doksa', 'jogbo', 790, '독사', '1월 + 4월');
  if (lo === 1 && hi === 9) return makeCombo(a, b, 'guping', 'jogbo', 780, '구삥', '1월 + 9월');
  if (lo === 1 && hi === 10) return makeCombo(a, b, 'jangping', 'jogbo', 770, '장삥', '1월 + 10월');
  if (lo === 4 && hi === 10) return makeCombo(a, b, 'jangsa', 'jogbo', 760, '장사', '4월 + 10월');
  if (lo === 4 && hi === 6) return makeCombo(a, b, 'seryuk', 'jogbo', 750, '세륙', '4월 + 6월');
  // 끗
  const k = (m1 + m2) % 10;
  const label = k === 9 ? '갑오' : k === 0 ? '망통' : k + '끗';
  return makeCombo(a, b, 'kkeut' + k, 'kkeut', 700 + k, label, m1 + '월 + ' + m2 + '월 · ' + k + '끗', { kicker: k });
}

// 3장 중 최고 조합 선택용 잠재 점수: 특수패 조합은 일반 끗보다 위, 세륙 아래
function potentialScore(c) {
  if (c.type === 'special') {
    if (c.special === 'eosa') return 744;
    if (c.special === 'ttaengjabi') return 742;
    if (c.special === 'meonggusa') return 741;
    return 740;
  }
  return c.score;
}

function selectBest(cards) {
  const list = cards.map(cardOf);
  if (list.length < 2) throw new Error('need at least 2 cards');
  if (list.length === 2) {
    const combo = evaluateCombo(list[0], list[1]);
    return { combo, pair: [0, 1], all: [{ pair: [0, 1], combo }] };
  }
  const pairs = [[0, 1], [0, 2], [1, 2]];
  const all = pairs.map(p => ({ pair: p, combo: evaluateCombo(list[p[0]], list[p[1]]) }));
  let best = all[0];
  for (let i = 1; i < all.length; i++) {
    if (potentialScore(all[i].combo) > potentialScore(best.combo)) best = all[i];
  }
  return { combo: best.combo, pair: best.pair, all };
}

// entries: [{id, combo}] — 실제로 오픈한(다이하지 않은) 참가자들의 최고 조합
function resolveShowdown(entries) {
  const list = entries.map(e => ({ id: e.id, combo: e.combo }));
  const hasTtaeng19For = id => list.some(x => x.id !== id && x.combo.type === 'ttaeng' && x.combo.month >= 1 && x.combo.month <= 9);
  const hasGwangttaengFor = id => list.some(x => x.id !== id && (x.combo.key === 'gwang18' || x.combo.key === 'gwang13'));

  const rows = list.map(x => {
    const c = x.combo;
    let effScore = c.score, effLabel = c.label, effNote = '', active = null;
    if (c.special === 'ttaengjabi') {
      if (hasTtaeng19For(x.id)) { effScore = 909.5; effLabel = '땡잡이'; effNote = '상대의 땡을 잡음'; active = true; }
      else { effScore = 700; effLabel = '땡잡이 · 망통'; effNote = '상대에 땡이 없어 망통'; active = false; }
    } else if (c.special === 'eosa') {
      if (hasGwangttaengFor(x.id)) { effScore = 992; effLabel = '암행어사'; effNote = '상대의 광땡을 잡음'; active = true; }
      else { effScore = 701; effLabel = '암행어사 · 1끗'; effNote = '상대에 광땡이 없어 1끗'; active = false; }
    } else if (c.special === 'gusa') {
      effScore = 703; effLabel = '구사 · 3끗'; effNote = '상대 최고 패가 알리 이하면 재경기';
    } else if (c.special === 'meonggusa') {
      effScore = 703; effLabel = '멍텅구리 구사 · 3끗'; effNote = '상대 최고 패가 9땡 이하면 재경기';
    }
    return { id: x.id, combo: c, effScore, effLabel, effNote, active };
  });

  const maxOther = id => {
    let m = -Infinity;
    for (const r of rows) if (r.id !== id && r.effScore > m) m = r.effScore;
    return m;
  };
  for (const r of rows) {
    if (r.combo.special === 'gusa' && maxOther(r.id) <= 800) {
      return { result: 'rematch', winners: [], reason: 'gusa', note: '구사 — 상대 최고 패가 알리 이하라 재경기', rows };
    }
    if (r.combo.special === 'meonggusa' && maxOther(r.id) <= 909) {
      return { result: 'rematch', winners: [], reason: 'meonggusa', note: '멍텅구리 구사 — 상대 최고 패가 9땡 이하라 재경기', rows };
    }
  }
  let max = -Infinity;
  for (const r of rows) if (r.effScore > max) max = r.effScore;
  const winners = rows.filter(r => r.effScore === max).map(r => r.id);
  if (winners.length > 1) {
    return { result: 'rematch', winners, reason: 'tie', note: '같은 족보로 비겨 재경기', rows };
  }
  const win = rows.find(r => r.id === winners[0]);
  let reason = 'normal';
  if (win.combo.special === 'ttaengjabi') reason = 'ttaengjabi';
  else if (win.combo.special === 'eosa') reason = 'eosa';
  return { result: 'win', winners, reason, note: win.effLabel + ' 승리', rows };
}

/* ── 베팅 규칙 ── */
// 기본 판돈(앤티) 100냥, 베팅 단위 100냥. 판당 베팅 한도는 없다(보유 칩·전체 판돈만으로 제한).
const RULES = { ante: 100, betUnit: 100 };

function betOptions(g, idx) {
  const p = g.players[idx];
  const unit = RULES.betUnit;
  const toCall = Math.max(0, g.currentBet - p.bet);
  // 상대(다른 참가자) 중 아직 칩이 남아 응수할 수 있는 사람이 있어야 판돈을 올릴 수 있다.
  const canRaise = g.players.some(q => q !== p && !q.folded && !q.allIn);
  const opts = {};
  opts.check = { enabled: toCall === 0, pay: 0 };
  opts.call = { enabled: toCall > 0 && p.chips > 0, pay: Math.min(toCall, p.chips) };
  // 삥: 상대 베팅이 없을 때 기본 단위(100냥)만큼 베팅
  const pingNew = g.currentBet + unit;
  opts.ping = { enabled: canRaise && toCall === 0 && p.chips >= unit, pay: unit, newBet: pingNew };
  // 따당: 직전 베팅(현재 최고 베팅액)의 2배로 올림
  const ddNew = g.currentBet * 2;
  opts.tdadang = { enabled: canRaise && toCall > 0 && g.currentBet > 0 && p.chips >= (ddNew - p.bet), pay: ddNew - p.bet, newBet: ddNew };
  // 쿼터: 현재 총 판돈의 25%를 100냥 단위로 올림 → 콜 위에 추가로 베팅
  const qAdd = Math.max(unit, Math.ceil(g.pot * 0.25 / unit) * unit);
  const qNew = g.currentBet + qAdd;
  opts.quarter = { enabled: canRaise && p.chips >= (qNew - p.bet), pay: qNew - p.bet, newBet: qNew };
  // 하프: 현재 총 판돈의 50%를 100냥 단위로 올림 → 그만큼을 콜 위에 추가로 베팅
  const halfAdd = Math.max(unit, Math.ceil(g.pot * 0.5 / unit) * unit);
  const halfNew = g.currentBet + halfAdd;
  opts.half = { enabled: canRaise && p.chips >= (halfNew - p.bet), pay: halfNew - p.bet, newBet: halfNew };
  opts.die = { enabled: true, pay: 0 };
  return { toCall, opts };
}

function applyBetAction(g, idx, action) {
  const p = g.players[idx];
  if (!p || p.folded || p.allIn) return { ok: false, error: 'inactive' };
  const info = betOptions(g, idx);
  const opt = info.opts[action];
  if (!opt || !opt.enabled) return { ok: false, error: 'unavailable' };
  const before = g.currentBet;
  let paid = 0;
  if (action === 'check') {
    p.acted = true;
  } else if (action === 'die') {
    p.folded = true;
    p.acted = true;
  } else {
    paid = Math.min(opt.pay, p.chips);
    p.chips -= paid;
    p.bet += paid;
    p.committed += paid;
    g.pot += paid;
    if (p.chips <= 0) { p.chips = 0; p.allIn = true; }
    if (opt.newBet && opt.newBet > before) {
      g.currentBet = opt.newBet;
      g.lastRaise = opt.newBet - before;
      for (const q of g.players) {
        if (q !== p && !q.folded && !q.allIn) q.acted = false;
      }
    }
    p.acted = true;
  }
  return { ok: true, paid, action };
}

function roundStatus(g) {
  const active = g.players.filter(p => !p.folded);
  if (active.length <= 1) return { over: true, foldWin: true, active: active.map(p => p.id) };
  const pending = g.players.some(p => !p.folded && !p.allIn && !p.acted);
  return { over: !pending, foldWin: false, active: active.map(p => p.id) };
}

function nextTurn(g, from) {
  const n = g.players.length;
  for (let k = 1; k <= n; k++) {
    const i = ((from + k) % n + n) % n;
    const p = g.players[i];
    if (!p.folded && !p.allIn) return i;
  }
  return -1;
}

// 이번 라운드에서 아무도 못 받아준(언콜드) 초과 베팅은 주인에게 돌려준다.
// (예: 500냥 콜을 300냥 올인으로 받았을 때 200냥은 판돈에 남기지 않는다)
function refundUncalled(g) {
  const active = g.players.filter(p => !p.folded);
  if (active.length < 2) return 0;
  let top = -1, topN = 0, second = 0;
  for (const p of active) {
    const b = p.bet;
    if (b > top) { second = top < 0 ? 0 : top; top = b; topN = 1; }
    else if (b === top) { topN++; }
    else if (b > second) { second = b; }
  }
  if (topN !== 1) return 0;
  const excess = top - second;
  if (excess <= 0) return 0;
  const hi = active.find(p => p.bet === top);
  hi.chips += excess;
  hi.bet -= excess;
  hi.committed -= excess;
  g.pot -= excess;
  if (hi.chips > 0) hi.allIn = false;
  return excess;
}
/* ===== ENGINE END ===== */

/* ===== CARD ART BEGIN ===== */
function _r1(v) { return Math.round(v * 10) / 10; }
function _pt(cx, cy, r, deg) {
  const a = (deg - 90) * Math.PI / 180;
  return [_r1(cx + Math.cos(a) * r), _r1(cy + Math.sin(a) * r)];
}

// 둥근 5잎 꽃 (매화)
function plumFlower(cx, cy, r, petal, center, rot) {
  let s = '<g transform="translate(' + cx + ' ' + cy + ') rotate(' + (rot || 0) + ')">';
  for (let i = 0; i < 5; i++) {
    const p = _pt(0, 0, r * 0.58, i * 72);
    s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + _r1(r * 0.46) + '" fill="' + petal + '"/>';
  }
  s += '<circle r="' + _r1(r * 0.24) + '" fill="' + center + '"/>';
  for (let i = 0; i < 5; i++) {
    const p = _pt(0, 0, r * 0.36, i * 72 + 36);
    s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + _r1(r * 0.085) + '" fill="#FFF6DC"/>';
  }
  s += '</g>';
  return s;
}

// 갈라진 5잎 벚꽃
function sakura(cx, cy, r, petal, center, rot) {
  let s = '<g transform="translate(' + cx + ' ' + cy + ') rotate(' + (rot || 0) + ')">';
  for (let i = 0; i < 5; i++) {
    s += '<path d="M0 0 C' + _r1(-0.5 * r) + ' ' + _r1(-0.3 * r) + ' ' + _r1(-0.62 * r) + ' ' + _r1(-0.86 * r) + ' ' + _r1(-0.22 * r) + ' ' + _r1(-1.02 * r) +
      ' L0 ' + _r1(-0.82 * r) + ' L' + _r1(0.22 * r) + ' ' + _r1(-1.02 * r) +
      ' C' + _r1(0.62 * r) + ' ' + _r1(-0.86 * r) + ' ' + _r1(0.5 * r) + ' ' + _r1(-0.3 * r) + ' 0 0 Z" fill="' + petal + '" transform="rotate(' + (i * 72) + ')"/>';
  }
  s += '<circle r="' + _r1(r * 0.2) + '" fill="' + center + '"/>';
  for (let i = 0; i < 5; i++) {
    const p = _pt(0, 0, r * 0.34, i * 72 + 36);
    s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + _r1(r * 0.075) + '" fill="' + center + '"/>';
  }
  s += '</g>';
  return s;
}

function leaf(x, y, len, wid, fill, rot) {
  return '<ellipse cx="0" cy="' + _r1(-len / 2) + '" rx="' + _r1(wid / 2) + '" ry="' + _r1(len / 2) + '" fill="' + fill + '" transform="translate(' + x + ' ' + y + ') rotate(' + (rot || 0) + ')"/>';
}

// 소나무 잎 송이 (부채꼴)
function pinePad(cx, cy, r, rot) {
  let s = '<g transform="translate(' + cx + ' ' + cy + ') rotate(' + (rot || 0) + ')">';
  for (let i = 0; i <= 8; i++) {
    const a = -76 + i * 19;
    const p1 = _pt(0, 1, r * 0.55, a);
    const p2 = _pt(0, 1, r * 1.02, a);
    s += '<line x1="' + p1[0] + '" y1="' + p1[1] + '" x2="' + p2[0] + '" y2="' + p2[1] + '" stroke="#26221E" stroke-width="2.6" stroke-linecap="round"/>';
  }
  s += '<path d="M' + _r1(-r * 0.82) + ' 1 A' + _r1(r * 0.82) + ' ' + _r1(r * 0.82) + ' 0 0 1 ' + _r1(r * 0.82) + ' 1 Z" fill="#3D3833"/>';
  s += '<ellipse cx="0" cy="1" rx="' + _r1(r * 0.42) + '" ry="' + _r1(r * 0.2) + '" fill="#26221E" opacity=".85"/>';
  s += '<rect x="' + _r1(-r * 0.16) + '" y="1" width="' + _r1(r * 0.32) + '" height="' + _r1(r * 0.22) + '" rx="2" fill="#6B4423"/>';
  s += '</g>';
  return s;
}

function mapleLeaf(x, y, s, fill, rot) {
  return '<g transform="translate(' + x + ' ' + y + ') rotate(' + (rot || 0) + ') scale(' + (s || 1) + ')">' +
    '<rect x="-0.8" y="-0.5" width="1.6" height="4.6" rx="0.8" fill="#6B4423"/>' +
    '<path d="M0 0 L-2.2 -1.5 L-4.8 -0.9 L-3.5 -3.3 L-6.6 -5.5 L-3.5 -5.9 L-2.3 -8.9 L0 -6.7 L2.3 -8.9 L3.5 -5.9 L6.6 -5.5 L3.5 -3.3 L4.8 -0.9 L2.2 -1.5 Z" fill="' + fill + '"/>' +
    '<path d="M0 -1.4 L0 -6.4 M0 -3.2 L-3.2 -5 M0 -3.2 L3.2 -5 M0 -2.2 L-2.6 -1.4 M0 -2.2 L2.6 -1.4" stroke="#5A1A12" stroke-opacity=".28" stroke-width=".7" fill="none" stroke-linecap="round"/>' +
    '</g>';
}

function chrysanthemum(cx, cy, r) {
  let s = '<g transform="translate(' + cx + ' ' + cy + ')">';
  for (let i = 0; i < 18; i++) {
    s += '<ellipse cx="0" cy="' + _r1(-r * 0.72) + '" rx="' + _r1(r * 0.145) + '" ry="' + _r1(r * 0.3) + '" fill="#E8A62C" transform="rotate(' + (i * 20) + ')"/>';
  }
  for (let i = 0; i < 14; i++) {
    s += '<ellipse cx="0" cy="' + _r1(-r * 0.47) + '" rx="' + _r1(r * 0.135) + '" ry="' + _r1(r * 0.25) + '" fill="#F2C552" transform="rotate(' + _r1(i * 25.714 + 10) + ')"/>';
  }
  for (let i = 0; i < 10; i++) {
    s += '<ellipse cx="0" cy="' + _r1(-r * 0.25) + '" rx="' + _r1(r * 0.12) + '" ry="' + _r1(r * 0.19) + '" fill="#D9342B" transform="rotate(' + (i * 36 + 5) + ')"/>';
  }
  s += '<circle r="' + _r1(r * 0.16) + '" fill="#C98A26"/><circle r="' + _r1(r * 0.07) + '" fill="#8E5A14"/>';
  s += '</g>';
  return s;
}

function peony(cx, cy, r) {
  const u = r / 30;
  const petal = 'M0 -3 C-10 -5 -15 -16 -11 -25 C-8 -31 -2 -31 0 -26 C2 -31 8 -31 11 -25 C15 -16 10 -5 0 -3 Z';
  let s = '<g transform="translate(' + cx + ' ' + cy + ')">';
  for (let i = 0; i < 6; i++) s += '<path d="' + petal + '" fill="#B3261E" transform="rotate(' + (i * 60) + ') scale(' + (u * 1.05).toFixed(3) + ')"/>';
  for (let i = 0; i < 5; i++) s += '<path d="' + petal + '" fill="#D9342B" transform="rotate(' + (i * 72 + 24) + ') scale(' + (u * 0.74).toFixed(3) + ')"/>';
  for (let i = 0; i < 4; i++) s += '<path d="' + petal + '" fill="#E8503F" transform="rotate(' + (i * 90 + 12) + ') scale(' + (u * 0.46).toFixed(3) + ')"/>';
  s += '<circle r="' + _r1(r * 0.16) + '" fill="#F7D16B"/>';
  for (let i = 0; i < 6; i++) { const p = _pt(0, 0, r * 0.14, i * 60); s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + _r1(r * 0.045) + '" fill="#C98A26"/>'; }
  s += '</g>';
  return s;
}

function butterfly(x, y, s, rot, c1, c2) {
  return '<g transform="translate(' + x + ' ' + y + ') rotate(' + (rot || 0) + ') scale(' + (s || 1) + ')">' +
    '<path d="M0 0 C-4 -12 -18 -14 -18 -5 C-18 1 -8 3 0 0 Z" fill="' + c1 + '"/>' +
    '<path d="M0 0 C4 -12 18 -14 18 -5 C18 1 8 3 0 0 Z" fill="' + c1 + '"/>' +
    '<path d="M0 0 C-4 5 -13 12 -9 4 C-6 0 -2 0 0 0 Z" fill="' + c2 + '"/>' +
    '<path d="M0 0 C4 5 13 12 9 4 C6 0 2 0 0 0 Z" fill="' + c2 + '"/>' +
    '<circle cx="-11" cy="-5" r="2.6" fill="#FFF3D0" opacity=".85"/><circle cx="11" cy="-5" r="2.6" fill="#FFF3D0" opacity=".85"/>' +
    '<ellipse cx="0" cy="-2" rx="1.6" ry="7" fill="#3A2A1C"/>' +
    '<path d="M-1 -8 C-4 -12 -6 -13 -8 -13 M1 -8 C4 -12 6 -13 8 -13" stroke="#3A2A1C" stroke-width=".9" fill="none" stroke-linecap="round"/>' +
    '</g>';
}

// 나는 기러기 (멀리서 본 V자 날개)
function goose(x, y, s, fill) {
  return '<g transform="translate(' + x + ' ' + y + ') scale(' + (s || 1) + ')">' +
    '<path d="M-11 4 C-6 -2 -1 -3.5 0 0 C1 -3.5 6 -2 11 4 C6 1 2.5 2 0 3.2 C-2.5 2 -6 1 -11 4 Z" fill="' + fill + '"/>' +
    '</g>';
}

// 등나무(흑싸리) 꽃 송이 — 위에서 아래로 늘어짐
function wisteria(x, y, len, n, w) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const yy = y + len * t;
    const ww = w * (1 - t * 0.55);
    const off = (i % 2 ? 1 : -1) * ww * 0.26;
    s += '<circle cx="' + _r1(x + off) + '" cy="' + _r1(yy) + '" r="' + _r1(ww * 0.48) + '" fill="' + (i % 2 ? '#2A2622' : '#191614') + '"/>';
    s += '<circle cx="' + _r1(x - off * 0.55) + '" cy="' + _r1(yy + ww * 0.18) + '" r="' + _r1(ww * 0.32) + '" fill="#4A443E"/>';
  }
  return s;
}

// 붓꽃(난초) 꽃
function irisFlower(cx, cy, r, rot) {
  let s = '<g transform="translate(' + cx + ' ' + cy + ') rotate(' + (rot || 0) + ')">';
  s += '<path d="M0 0 C' + _r1(-r * 0.95) + ' ' + _r1(r * 0.15) + ' ' + _r1(-r * 1.05) + ' ' + _r1(r * 0.72) + ' ' + _r1(-r * 0.46) + ' ' + _r1(r * 0.9) + ' C' + _r1(-r * 0.3) + ' ' + _r1(r * 0.55) + ' ' + _r1(-r * 0.14) + ' ' + _r1(r * 0.28) + ' 0 0 Z" fill="#24509A"/>';
  s += '<path d="M0 0 C' + _r1(r * 0.95) + ' ' + _r1(r * 0.15) + ' ' + _r1(r * 1.05) + ' ' + _r1(r * 0.72) + ' ' + _r1(r * 0.46) + ' ' + _r1(r * 0.9) + ' C' + _r1(r * 0.3) + ' ' + _r1(r * 0.55) + ' ' + _r1(r * 0.14) + ' ' + _r1(r * 0.28) + ' 0 0 Z" fill="#24509A"/>';
  s += '<ellipse cx="' + _r1(-r * 0.42) + '" cy="' + _r1(-r * 0.42) + '" rx="' + _r1(r * 0.3) + '" ry="' + _r1(r * 0.62) + '" fill="#2E62B8" transform="rotate(-26 ' + _r1(-r * 0.42) + ' ' + _r1(-r * 0.42) + ')"/>';
  s += '<ellipse cx="' + _r1(r * 0.42) + '" cy="' + _r1(-r * 0.42) + '" rx="' + _r1(r * 0.3) + '" ry="' + _r1(r * 0.62) + '" fill="#2E62B8" transform="rotate(26 ' + _r1(r * 0.42) + ' ' + _r1(-r * 0.42) + ')"/>';
  s += '<ellipse cx="0" cy="' + _r1(-r * 0.62) + '" rx="' + _r1(r * 0.32) + '" ry="' + _r1(r * 0.66) + '" fill="#5B8AD6"/>';
  s += '<ellipse cx="0" cy="' + _r1(r * 0.5) + '" rx="' + _r1(r * 0.2) + '" ry="' + _r1(r * 0.45) + '" fill="#1E4080"/>';
  s += '<path d="M0 ' + _r1(-r * 0.3) + ' L0 ' + _r1(r * 0.42) + '" stroke="#F2C552" stroke-width="' + _r1(r * 0.14) + '" stroke-linecap="round"/>';
  s += '</g>';
  return s;
}

const CARD_ART = {

  /* ───────── 1월 송학 ───────── */
  '1-0':
    // 해
    '<circle cx="87" cy="47" r="24" fill="#E8754F" opacity=".28"/>' +
    '<circle cx="87" cy="47" r="17.5" fill="#D24A31"/>' +
    '<circle cx="87" cy="47" r="17.5" fill="none" stroke="#F0A27E" stroke-width="1.4" opacity=".8"/>' +
    // 소나무 기둥과 가지
    '<path d="M92 154 C91 132 87 112 84 94 C83 88 82 84 80 78" fill="none" stroke="#6B4423" stroke-width="7" stroke-linecap="round"/>' +
    '<path d="M86 104 C78 98 72 96 66 94" fill="none" stroke="#6B4423" stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M84 92 C92 88 98 86 102 84" fill="none" stroke="#6B4423" stroke-width="4" stroke-linecap="round"/>' +
    pinePad(82, 78, 20, -6) + pinePad(102, 88, 13, 34) + pinePad(64, 96, 15, -34) +
    pinePad(98, 112, 14, 28) + pinePad(70, 118, 14, -28) +
    // 학 몸통
    '<path d="M26 105 C19 101 13 97 10 91 C17 92 24 94 31 98 Z" fill="#24211D"/>' +
    '<path d="M25 113 C18 111 13 107 11 102 C17 104 23 106 28 108 Z" fill="#24211D"/>' +
    '<path d="M27 113 C29 99 45 93 59 99 C67 103 68 115 60 122 C48 130 29 127 27 113 Z" fill="#FFFDF4" stroke="#D9CDB2" stroke-width="1"/>' +
    '<path d="M35 117 C40 106 53 102 61 108 C56 118 42 124 35 117 Z" fill="#EDE4D0"/>' +
    '<path d="M38 118 C44 112 52 109 58 110 M40 121 C46 116 52 114 57 114" stroke="#D4C7AC" stroke-width=".9" fill="none" stroke-linecap="round"/>' +
    // 목·머리
    '<path d="M55 106 C61 96 61 86 59 76" fill="none" stroke="#24211D" stroke-width="4.6" stroke-linecap="round"/>' +
    '<circle cx="59" cy="74" r="5" fill="#24211D"/>' +
    '<path d="M55.5 71.5 A4.6 4.6 0 0 1 63 70.2 Z" fill="#D24A31"/>' +
    '<circle cx="60.6" cy="75.2" r="1.5" fill="#FFFDF4"/>' +
    '<path d="M63.5 73.6 L78 76.8 L63.5 79 Z" fill="#D9A441"/>' +
    '<circle cx="60.2" cy="73.4" r=".9" fill="#FFFDF4"/>' +
    // 다리
    '<path d="M42 125 L38 140 L36 153 M51 125 L50 140 L52 153" fill="none" stroke="#24211D" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M31 153 L36 153 L41 153 M47 153 L52 153 L57 153" fill="none" stroke="#24211D" stroke-width="2.2" stroke-linecap="round"/>',

  '1-1':
    '<path d="M20 153 C38 130 48 108 66 86 C78 71 90 62 102 56" fill="none" stroke="#6B4423" stroke-width="6" stroke-linecap="round"/>' +
    '<path d="M46 112 C56 102 68 100 80 94" fill="none" stroke="#6B4423" stroke-width="3.6" stroke-linecap="round"/>' +
    '<path d="M68 84 C60 76 52 70 42 66" fill="none" stroke="#6B4423" stroke-width="3.4" stroke-linecap="round"/>' +
    '<path d="M36 130 C44 124 52 124 58 128" fill="none" stroke="#6B4423" stroke-width="3.2" stroke-linecap="round"/>' +
    pinePad(102, 54, 17, 38) + pinePad(82, 92, 16, 4) + pinePad(40, 64, 15, -46) +
    pinePad(60, 128, 13, 86) + pinePad(30, 140, 12, -70) +
    '<ellipse cx="71" cy="79" rx="5" ry="7.2" fill="#8A5A2E" transform="rotate(-35 71 79)"/>' +
    '<path d="M66 74 L76 84 M68 78 L74 80 M68 82 L76 78" stroke="#5C3B22" stroke-width=".9" fill="none" opacity=".7"/>',

  /* ───────── 2월 매조 ───────── */
  '2-0':
    // 매화 가지
    '<path d="M16 152 C34 130 44 112 64 96 C80 84 94 72 104 58" fill="none" stroke="#4A2E18" stroke-width="6" stroke-linecap="round"/>' +
    '<path d="M52 104 C48 90 40 78 30 68" fill="none" stroke="#4A2E18" stroke-width="3.6" stroke-linecap="round"/>' +
    '<path d="M86 78 C94 80 102 86 106 94" fill="none" stroke="#4A2E18" stroke-width="3.4" stroke-linecap="round"/>' +
    '<path d="M34 132 C28 140 24 146 22 152" fill="none" stroke="#4A2E18" stroke-width="3.2" stroke-linecap="round"/>' +
    plumFlower(30, 64, 12, '#D9412F', '#F0C25A', 8) +
    plumFlower(60, 86, 11.5, '#D9412F', '#F0C25A', -14) +
    plumFlower(96, 60, 11, '#D9412F', '#F0C25A', 20) +
    plumFlower(104, 96, 8.5, '#E8705C', '#C8432F', 0) +
    plumFlower(44, 122, 9.5, '#E8705C', '#C8432F', -22) +
    plumFlower(24, 144, 8, '#D9412F', '#F0C25A', 30) +
    '<circle cx="76" cy="70" r="4.2" fill="#D9412F"/><circle cx="78" cy="64" r="2.6" fill="#F4A9B4"/><circle cx="50" cy="72" r="3" fill="#D9412F"/>' +
    // 휘파람새
    '<path d="M90 67 C96 70 102 75 106 80 C100 78 94 74 88 71 Z" fill="#8A6E36"/>' +
    '<ellipse cx="80" cy="62" rx="13.5" ry="9.8" fill="#B79A55" transform="rotate(-14 80 62)"/>' +
    '<ellipse cx="78" cy="66" rx="9.8" ry="6.2" fill="#F3E6BE" transform="rotate(-14 78 66)"/>' +
    '<circle cx="67" cy="55" r="7.8" fill="#B79A55"/>' +
    '<path d="M60.5 51.2 C65 47 72 47.5 75 51" fill="none" stroke="#FFFDF4" stroke-width="2.2" stroke-linecap="round"/>' +
    '<path d="M62.5 54 L71 56" stroke="#3A2C18" stroke-width="1.8" stroke-linecap="round"/>' +
    '<circle cx="66.4" cy="54.8" r="1.35" fill="#24170E"/>' +
    '<path d="M60.5 55 L51 57.2 L60.5 59.4 Z" fill="#3A2C18"/>' +
    '<path d="M77 57.5 C84 55 90 58 92 64 C86 65.5 80 65 76 63 Z" fill="#8A6E36"/>' +
    '<path d="M76.5 70 L75 86 M83 70 L83.5 81" stroke="#3A2C18" stroke-width="1.8" stroke-linecap="round"/>' +
    '<path d="M70 87 L75 86 L81 87 M79 81 L84 81 L89 80" stroke="#3A2C18" stroke-width="1.8" stroke-linecap="round"/>',

  '2-1':
    '<g transform="translate(60 92) rotate(-45)">' +
      '<path d="M-54 -9.5 L46 -9.5 L57 0 L46 9.5 L-54 9.5 L-44 0 Z" fill="#C8432F"/>' +
      '<path d="M-44 0 L-54 9.5 L46 9.5 L57 0 Z" fill="#9E2F22" opacity=".55"/>' +
      '<path d="M-54 -9.5 L46 -9.5 L50 -5.5 L-50 -5.5 Z" fill="#E06A52" opacity=".55"/>' +
      '<path d="M-40 -4.5 L40 -4.5" stroke="#F3D9A8" stroke-width="1.2" opacity=".55" fill="none"/>' +
    '</g>' +
    '<path d="M28 130 C44 114 58 100 76 84" fill="none" stroke="#4A2E18" stroke-width="3.2" stroke-linecap="round"/>' +
    plumFlower(42, 116, 10.5, '#F7D9DE', '#C8432F', 12) +
    plumFlower(66, 90, 12, '#F7D9DE', '#C8432F', -10) +
    plumFlower(90, 66, 10, '#F7D9DE', '#C8432F', 24) +
    '<circle cx="78" cy="62" r="4" fill="#C8432F"/>',

  /* ───────── 3월 벚꽃 ───────── */
  '3-0':
    // 만막(장막): 붉은 천과 흰 세로 줄, 아래는 둥근 물결
    '<rect x="44" y="27" width="64" height="4.4" rx="2.2" fill="#D9A441"/>' +
    '<path d="M48 31 L106 31 L106 64 L48 64 Z" fill="#C8432F"/>' +
    '<rect x="53" y="31" width="5.6" height="33" fill="#FBF0D6"/>' +
    '<rect x="65.4" y="31" width="5.6" height="33" fill="#FBF0D6"/>' +
    '<rect x="77.8" y="31" width="5.6" height="33" fill="#FBF0D6"/>' +
    '<rect x="90.2" y="31" width="5.6" height="33" fill="#FBF0D6"/>' +
    '<circle cx="51.2" cy="64" r="4.4" fill="#C8432F"/><circle cx="58.5" cy="64" r="4.4" fill="#FBF0D6"/>' +
    '<circle cx="65.8" cy="64" r="4.4" fill="#C8432F"/><circle cx="73.1" cy="64" r="4.4" fill="#FBF0D6"/>' +
    '<circle cx="80.4" cy="64" r="4.4" fill="#C8432F"/><circle cx="87.7" cy="64" r="4.4" fill="#FBF0D6"/>' +
    '<circle cx="95" cy="64" r="4.4" fill="#C8432F"/><circle cx="102.3" cy="64" r="4.4" fill="#FBF0D6"/>' +
    '<circle cx="106" cy="64" r="4.4" fill="#C8432F"/>' +
    '<path d="M48 31 L106 31 L106 38 C94 42 82 36 70 40 C60 43 52 38 48 38 Z" fill="#A8301F" opacity=".55"/>' +
    // 벚꽃 가지
    '<path d="M14 152 C30 130 40 112 58 98 C74 86 88 78 100 70" fill="none" stroke="#5A3A22" stroke-width="5.6" stroke-linecap="round"/>' +
    '<path d="M46 112 C40 98 32 88 22 80" fill="none" stroke="#5A3A22" stroke-width="3.4" stroke-linecap="round"/>' +
    '<path d="M66 94 C72 100 78 108 80 116" fill="none" stroke="#5A3A22" stroke-width="3.2" stroke-linecap="round"/>' +
    sakura(28, 118, 12, '#D9342B', '#F2C14E', 10) +
    sakura(54, 96, 13.5, '#E8503F', '#F2C14E', -18) +
    sakura(78, 82, 11.5, '#D9342B', '#F2C14E', 24) +
    sakura(98, 70, 10, '#E8503F', '#F2C14E', -8) +
    sakura(22, 78, 10.5, '#D9342B', '#F2C14E', 36) +
    sakura(82, 116, 8, '#E8503F', '#F2C14E', 14) +
    '<ellipse cx="64" cy="128" rx="3.4" ry="2.2" fill="#D9342B" transform="rotate(35 64 128)"/>' +
    '<ellipse cx="42" cy="140" rx="3" ry="2" fill="#E8503F" transform="rotate(-20 42 140)"/>',

  '3-1':
    '<path d="M20 152 C38 128 50 110 70 90 C82 78 94 66 100 56" fill="none" stroke="#5A3A22" stroke-width="5.6" stroke-linecap="round"/>' +
    '<path d="M54 106 C50 90 42 78 32 68" fill="none" stroke="#5A3A22" stroke-width="3.4" stroke-linecap="round"/>' +
    '<path d="M76 84 C84 88 94 92 102 94" fill="none" stroke="#5A3A22" stroke-width="3.2" stroke-linecap="round"/>' +
    leaf(46, 102, 13, 6, '#2E3A2E', -70) + leaf(72, 88, 12, 5.5, '#2E3A2E', 60) + leaf(88, 80, 11, 5, '#3A4A3A', 30) +
    sakura(32, 122, 12, '#D9342B', '#F2C14E', 12) +
    sakura(58, 98, 13.5, '#E8503F', '#F2C14E', -14) +
    sakura(82, 74, 11.5, '#D9342B', '#F2C14E', 20) +
    sakura(98, 56, 9.5, '#E8503F', '#F2C14E', -6) +
    sakura(66, 130, 9, '#E8503F', '#F2C14E', 30) +
    sakura(100, 94, 8.5, '#D9342B', '#F2C14E', -24) +
    '<ellipse cx="40" cy="142" rx="3.2" ry="2.1" fill="#D9342B" transform="rotate(30 40 142)"/>' +
    '<ellipse cx="86" cy="112" rx="3" ry="2" fill="#E8503F" transform="rotate(-30 86 112)"/>' +
    '<ellipse cx="72" cy="146" rx="2.8" ry="1.9" fill="#D9342B" transform="rotate(12 72 146)"/>',

  /* ───────── 4월 흑싸리 ───────── */
  '4-0':
    // 등나무 잎과 늘어진 꽃
    '<path d="M110 42 C98 38 88 40 80 46" fill="none" stroke="#3B4A32" stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M82 48 C80 54 79 58 78 64 M92 46 C92 52 92 56 92 60 M104 46 C104 52 104 58 104 62" fill="none" stroke="#3B4A32" stroke-width="2.6" stroke-linecap="round"/>' +
    leaf(88, 42, 15, 7, '#232A22', -40) + leaf(103, 38, 14, 6.5, '#39423A', -20) + leaf(72, 50, 13, 6, '#39423A', -100) +
    wisteria(78, 64, 58, 9, 11) + wisteria(92, 60, 72, 11, 12) + wisteria(104, 62, 50, 8, 10) +
    wisteria(84, 104, 18, 4, 7) +
    // 두견새가 앉은 가지
    '<path d="M10 105 C24 102 40 102 56 107" fill="none" stroke="#3B4A32" stroke-width="3.4" stroke-linecap="round"/>' +
    // 두견새
    '<path d="M46 88 C58 90 68 96 76 104 C66 104 56 98 50 94 Z" fill="#4A4038"/>' +
    '<ellipse cx="39" cy="81" rx="15.5" ry="10.5" fill="#4A4038" transform="rotate(-18 39 81)"/>' +
    '<ellipse cx="41" cy="86" rx="11" ry="6.4" fill="#EFE5D2" transform="rotate(-18 41 86)"/>' +
    '<path d="M33 83 L37 88 M40 85 L44 90 M47 85 L51 90 M52 81 L56 86" stroke="#6E5D4C" stroke-width="1.5" stroke-linecap="round"/>' +
    '<circle cx="26" cy="69" r="8" fill="#4A4038"/>' +
    '<path d="M22 75 C19 81 25 87 33 87 C31 81 29 77 25 75 Z" fill="#EFE5D2"/>' +
    '<circle cx="23" cy="67" r="1.7" fill="#F6E7B8"/>' +
    '<circle cx="23" cy="67" r=".85" fill="#1E1A16"/>' +
    '<path d="M18 68 L8 71 L18 73 Z" fill="#2B241E"/>' +
    '<path d="M31 87 L29 102 M37 88 L37 103" stroke="#2B241E" stroke-width="1.8" stroke-linecap="round"/>' +
    '<path d="M23 103 L33 102 M34 103 L43 104" stroke="#2B241E" stroke-width="1.8" stroke-linecap="round"/>',

  '4-1':
    '<path d="M110 44 C98 40 84 42 74 50" fill="none" stroke="#3B4A32" stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M74 50 C70 58 68 64 67 72 M90 46 C90 54 90 60 90 68 M104 46 C104 54 104 60 104 66" fill="none" stroke="#3B4A32" stroke-width="2.6" stroke-linecap="round"/>' +
    leaf(84, 44, 16, 7.5, '#232A22', -40) + leaf(98, 38, 15, 7, '#39423A', -18) + leaf(66, 54, 14, 6.5, '#39423A', -105) + leaf(108, 54, 13, 6, '#232A22', 40) +
    wisteria(67, 72, 56, 9, 11) + wisteria(90, 68, 76, 12, 13) + wisteria(104, 66, 50, 8, 10) +
    wisteria(78, 104, 22, 4, 8) + wisteria(98, 102, 18, 4, 8),

  /* ───────── 5월 난초 ───────── */
  '5-0':
    // 붓꽃 잎과 꽃
    '<path d="M34 132 C28 108 22 90 16 70" fill="none" stroke="#2E6A4E" stroke-width="4.2" stroke-linecap="round"/>' +
    '<path d="M38 132 C38 106 42 86 48 64" fill="none" stroke="#3A7D5B" stroke-width="4.2" stroke-linecap="round"/>' +
    '<path d="M42 132 C48 112 56 98 66 86" fill="none" stroke="#2E6A4E" stroke-width="3.8" stroke-linecap="round"/>' +
    '<path d="M36 132 C24 122 16 116 10 112" fill="none" stroke="#44906A" stroke-width="3.4" stroke-linecap="round"/>' +
    irisFlower(48, 66, 15, 0) + irisFlower(24, 86, 12, -28) +
    // 야츠하시(붉은 다리)
    '<path d="M14 130 Q60 112 106 130 L106 136 Q60 118 14 136 Z" fill="#C8432F"/>' +
    '<path d="M16 127 Q60 109 104 127" fill="none" stroke="#E06A52" stroke-width="2" opacity=".8"/>' +
    '<rect x="20" y="132" width="5.5" height="18" rx="1.6" fill="#A8301F"/>' +
    '<rect x="44" y="126" width="5.5" height="22" rx="1.6" fill="#A8301F"/>' +
    '<rect x="70" y="126" width="5.5" height="22" rx="1.6" fill="#A8301F"/>' +
    '<rect x="94" y="132" width="5.5" height="18" rx="1.6" fill="#A8301F"/>' +
    '<path d="M16 118 Q60 100 104 118 L104 114 Q60 96 16 114 Z" fill="#D9583B"/>',

  '5-1':
    '<g transform="translate(60 94) rotate(-45)">' +
      '<path d="M-54 -9.5 L46 -9.5 L57 0 L46 9.5 L-54 9.5 L-44 0 Z" fill="#2E5E9E"/>' +
      '<path d="M-44 0 L-54 9.5 L46 9.5 L57 0 Z" fill="#1F4478" opacity=".6"/>' +
      '<path d="M-54 -9.5 L46 -9.5 L50 -5.5 L-50 -5.5 Z" fill="#6E9AD0" opacity=".5"/>' +
      '<path d="M-40 -4.5 L40 -4.5" stroke="#CFE0F4" stroke-width="1.2" opacity=".6" fill="none"/>' +
    '</g>' +
    '<path d="M40 130 C44 108 52 92 66 76" fill="none" stroke="#2E6A4E" stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M44 130 C54 118 66 110 80 104" fill="none" stroke="#44906A" stroke-width="3.4" stroke-linecap="round"/>' +
    '<path d="M42 130 C36 122 30 118 24 116" fill="none" stroke="#3A7D5B" stroke-width="3.2" stroke-linecap="round"/>' +
    irisFlower(68, 74, 14, 0) + irisFlower(86, 100, 11, 26),

  /* ───────── 6월 모란 ───────── */
  '6-0':
    // 잎
    leaf(28, 132, 30, 15, '#2E6A4E', -56) + leaf(44, 136, 28, 14, '#3A7D5B', -14) +
    leaf(76, 130, 30, 15, '#2E6A4E', 48) + leaf(64, 138, 26, 13, '#3A7D5B', 14) +
    '<path d="M52 124 L50 152" fill="none" stroke="#2E6A4E" stroke-width="4.4" stroke-linecap="round"/>' +
    peony(50, 92, 30) +
    // 나비 두 마리
    butterfly(90, 60, 0.95, 22, '#E8B54A', '#D98E2C') +
    butterfly(26, 62, 0.8, -28, '#F0C25A', '#D9583B') +
    '<circle cx="94" cy="84" r="3" fill="#E8503F"/><circle cx="86" cy="112" r="2.6" fill="#E8503F"/>',

  '6-1':
    '<g transform="translate(60 94) rotate(-45)">' +
      '<path d="M-54 -9.5 L46 -9.5 L57 0 L46 9.5 L-54 9.5 L-44 0 Z" fill="#2E62B8"/>' +
      '<path d="M-44 0 L-54 9.5 L46 9.5 L57 0 Z" fill="#1F4478" opacity=".6"/>' +
      '<path d="M-54 -9.5 L46 -9.5 L50 -5.5 L-50 -5.5 Z" fill="#6E9AD0" opacity=".55"/>' +
      '<path d="M-40 -4.5 L40 -4.5" stroke="#E2D4F2" stroke-width="1.2" opacity=".55" fill="none"/>' +
    '</g>' +
    leaf(32, 134, 26, 13, '#2E6A4E', -50) + leaf(62, 130, 26, 13, '#3A7D5B', 40) +
    '<path d="M48 120 L46 148" fill="none" stroke="#2E6A4E" stroke-width="4" stroke-linecap="round"/>' +
    peony(46, 108, 21) +
    leaf(90, 72, 20, 10, '#3A7D5B', 50) +
    peony(80, 88, 12) +
    '<circle cx="32" cy="62" r="3.2" fill="#E8503F"/><circle cx="100" cy="116" r="3" fill="#E8503F"/>',

  /* ───────── 7월 홍싸리 ───────── */
  '7-0':
    // 싸리 가지와 붉은 잎
    '<path d="M14 152 C26 130 32 110 46 92 C56 80 68 72 82 68" fill="none" stroke="#5A3A28" stroke-width="4.6" stroke-linecap="round"/>' +
    '<path d="M36 116 C42 104 48 94 56 84" fill="none" stroke="#5A3A28" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M22 138 C32 130 42 126 52 126" fill="none" stroke="#5A3A28" stroke-width="3" stroke-linecap="round"/>' +
    leaf(30, 124, 15, 7, '#C8432F', -50) + leaf(44, 104, 15, 7, '#D9583B', -40) +
    leaf(24, 138, 14, 6.5, '#D9583B', -80) + leaf(38, 130, 13, 6, '#C8432F', -60) +
    leaf(52, 92, 14, 6.5, '#D9583B', -30) + leaf(66, 78, 13, 6, '#C8432F', -10) +
    '<circle cx="56" cy="68" r="4.4" fill="#E0604A"/><circle cx="64" cy="63" r="3.4" fill="#E0604A"/><circle cx="72" cy="64" r="3" fill="#E0604A"/>' +
    // 멧돼지
    '<path d="M98 118 C104 112 106 118 102 124" fill="none" stroke="#5E4636" stroke-width="2.6" stroke-linecap="round"/>' +
    '<rect x="58" y="128" width="8" height="22" rx="3" fill="#5E4636"/>' +
    '<rect x="70" y="130" width="8" height="20" rx="3" fill="#6E5444"/>' +
    '<rect x="88" y="130" width="8" height="20" rx="3" fill="#5E4636"/>' +
    '<rect x="96" y="128" width="8" height="22" rx="3" fill="#6E5444"/>' +
    '<path d="M46 112 C48 98 66 92 84 96 C96 99 102 108 100 120 C98 132 86 138 72 138 C58 138 46 130 44 118 Z" fill="#7A6050"/>' +
    '<path d="M50 104 C56 96 68 93 80 95 C88 96 94 100 98 106 C88 100 72 98 58 104 Z" fill="#5E4636"/>' +
    '<path d="M52 100 L55 94 L58 99 M62 97 L65 91 L68 96 M73 96 L76 90 L79 95" fill="none" stroke="#5E4636" stroke-width="2.2" stroke-linecap="round"/>' +
    '<path d="M56 112 C46 108 36 112 32 122 C29 131 36 140 48 140 C58 140 64 132 64 122 C64 116 61 113 56 112 Z" fill="#8A6E5A"/>' +
    '<path d="M32 124 C24 125 22 130 26 134 C31 138 38 136 40 131 Z" fill="#6E5444"/>' +
    '<circle cx="28.5" cy="130" r="1.4" fill="#2B2118"/>' +
    '<path d="M36 134 L39 128" stroke="#FFF6E0" stroke-width="2.4" stroke-linecap="round"/>' +
    '<path d="M50 114 L44 110 L49 118 Z" fill="#6E5444"/>' +
    '<circle cx="45" cy="120" r="1.8" fill="#FFF6E0"/><circle cx="44.6" cy="120" r=".9" fill="#2B2118"/>' +

    '<circle cx="70" cy="110" r="2.6" fill="#F7E9C8" opacity=".8"/><circle cx="82" cy="108" r="2.4" fill="#F7E9C8" opacity=".8"/><circle cx="90" cy="116" r="2.2" fill="#F7E9C8" opacity=".8"/>',

  '7-1':
    '<path d="M22 152 C36 130 46 112 64 92 C74 80 82 68 88 56" fill="none" stroke="#5A3A28" stroke-width="4.8" stroke-linecap="round"/>' +
    '<path d="M50 104 C56 94 62 86 70 78" fill="none" stroke="#5A3A28" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M34 130 C46 124 58 124 70 128" fill="none" stroke="#5A3A28" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M66 90 C74 94 82 94 92 90" fill="none" stroke="#5A3A28" stroke-width="2.8" stroke-linecap="round"/>' +
    leaf(36, 122, 16, 7.5, '#C8432F', -52) + leaf(52, 104, 16, 7.5, '#D9583B', -40) +
    leaf(64, 84, 15, 7, '#C8432F', -34) + leaf(80, 64, 14, 6.5, '#D9583B', -30) +
    leaf(28, 142, 15, 7, '#D9583B', -76) + leaf(46, 136, 15, 7, '#C8432F', -58) +
    leaf(64, 128, 14, 6.5, '#C8432F', -24) + leaf(88, 88, 14, 6.5, '#D9583B', 10) +
    leaf(70, 76, 13, 6, '#C8432F', -50) + leaf(90, 58, 13, 6, '#C8432F', -22) +
    '<circle cx="76" cy="54" r="4.4" fill="#E0604A"/><circle cx="84" cy="50" r="3.4" fill="#E0604A"/>' +
    '<circle cx="94" cy="104" r="4.2" fill="#E0604A"/><circle cx="100" cy="96" r="3.2" fill="#E0604A"/>' +
    '<circle cx="26" cy="112" r="3.6" fill="#E0604A"/>',

  /* ───────── 8월 공산명월 ───────── */
  '8-0':
    '<circle cx="80" cy="60" r="30" fill="#F6DFA0" opacity=".32"/>' +
    '<circle cx="80" cy="60" r="23" fill="#F2E7C4"/>' +
    '<circle cx="80" cy="60" r="23" fill="none" stroke="#F9ECC0" stroke-width="1.6" opacity=".9"/>' +
    '<circle cx="77" cy="57" r="17" fill="#FFF9EC"/>' +
    '<circle cx="74" cy="54" r="10.5" fill="#FFF8E2"/>' +
    '<path d="M40 54 C48 48 58 49 64 55 C56 57 46 57 40 54 Z" fill="#C9B37C" opacity=".85"/>' +
    '<path d="M96 84 C104 78 112 80 116 84" fill="none" stroke="#C9B37C" stroke-width="3" opacity=".8" stroke-linecap="round"/>' +
    // 산
    '<path d="M8 150 C26 126 42 124 58 136 C72 116 90 112 112 140 L112 156 L8 156 Z" fill="#B3261E"/>' +
    '<path d="M8 156 C28 140 48 142 64 148 C78 136 98 134 112 148 L112 156 Z" fill="#1E1A18"/>' +
    // 억새
    '<path d="M28 152 C26 134 24 118 20 100" fill="none" stroke="#C9A65A" stroke-width="2.4" stroke-linecap="round"/>' +
    '<path d="M20 100 C12 92 10 80 14 70 C22 78 26 90 22 100 Z" fill="#E8C97E"/>' +
    '<path d="M40 152 C42 138 46 126 52 114" fill="none" stroke="#C9A65A" stroke-width="2.2" stroke-linecap="round"/>' +
    '<path d="M52 114 C46 106 44 96 48 86 C56 92 58 104 54 114 Z" fill="#E8C97E"/>' +
    '<path d="M96 152 C98 142 102 132 108 124" fill="none" stroke="#C9A65A" stroke-width="2" stroke-linecap="round"/>' +
    '<path d="M108 124 C104 116 104 108 108 100 C114 106 114 116 110 124 Z" fill="#E8C97E"/>',

  '8-1':
    '<circle cx="80" cy="56" r="23" fill="#F6DFA0" opacity=".3"/>' +
    '<circle cx="80" cy="56" r="17" fill="#F2E7C4"/>' +
    '<circle cx="80" cy="56" r="17" fill="none" stroke="#F9ECC0" stroke-width="1.4" opacity=".9"/>' +
    '<circle cx="78" cy="54" r="12" fill="#FFF9EC"/>' +
    '<circle cx="76" cy="52" r="7.5" fill="#FFF8E2"/>' +
    goose(26, 102, 1.15, '#1E1A18') + goose(46, 86, 0.95, '#1E1A18') + goose(48, 118, 0.95, '#1E1A18') +
    '<path d="M8 150 C26 130 44 130 58 140 C74 122 92 120 112 142 L112 156 L8 156 Z" fill="#B3261E"/>' +
    '<path d="M8 156 C30 142 48 144 66 150 C80 140 98 138 112 150 L112 156 Z" fill="#1E1A18"/>' +
    '<path d="M100 150 C102 138 106 128 112 120" fill="none" stroke="#C9A65A" stroke-width="2" stroke-linecap="round"/>' +
    '<path d="M112 120 C108 112 108 104 112 96 C118 102 118 112 114 120 Z" fill="#E8C97E"/>',

  /* ───────── 9월 국화 ───────── */
  '9-0':
    '<path d="M44 106 C42 122 40 136 38 150" fill="none" stroke="#2E6A4E" stroke-width="4.4" stroke-linecap="round"/>' +
    '<path d="M52 104 C58 116 66 124 74 128" fill="none" stroke="#2E6A4E" stroke-width="3.6" stroke-linecap="round"/>' +
    leaf(34, 124, 20, 12, '#3A7D5B', -58) + leaf(56, 126, 20, 12, '#2E6A4E', 52) + leaf(40, 144, 16, 9, '#44906A', -28) +
    chrysanthemum(48, 76, 30) +
    // 국화주 잔
    '<path d="M70 122 L106 122 L100 142 Q88 148 76 142 Z" fill="#F7F2E2" stroke="#3C6E9F" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M73 130 L103 130" stroke="#3C6E9F" stroke-width="2"/>' +
    '<path d="M78 136 L98 136" stroke="#8FB4D6" stroke-width="1.4"/>' +
    '<rect x="82" y="144" width="12" height="4.4" rx="1.8" fill="#EDE7D4" stroke="#3C6E9F" stroke-width="1.4"/>' +
    '<ellipse cx="88" cy="122" rx="18" ry="3.6" fill="#EFE9D6" stroke="#3C6E9F" stroke-width="1.6"/>' +
    '<ellipse cx="88" cy="122" rx="13" ry="2.2" fill="#F5E3A0"/>',

  '9-1':
    '<path d="M26 152 C40 130 52 112 72 92 C82 82 92 72 98 62" fill="none" stroke="#2E6A4E" stroke-width="4.4" stroke-linecap="round"/>' +
    '<path d="M50 112 C60 116 70 116 80 112" fill="none" stroke="#2E6A4E" stroke-width="3.2" stroke-linecap="round"/>' +
    leaf(36, 124, 20, 11, '#3A7D5B', -64) + leaf(58, 102, 19, 11, '#2E6A4E', -32) + leaf(76, 112, 18, 10, '#44906A', 20) +
    chrysanthemum(54, 88, 24) +
    chrysanthemum(94, 58, 11) +
    leaf(88, 78, 16, 9, '#3A7D5B', 44) +
    '<circle cx="40" cy="142" r="4.6" fill="#F2C552"/><circle cx="40" cy="142" r="2.2" fill="#C98A26"/>',

  /* ───────── 10월 단풍 ───────── */
  '10-0':
    // 사슴
    '<path d="M44 76 C42 66 38 60 32 56 M40 65 L46 59 M36 61 L30 68" fill="none" stroke="#6B4423" stroke-width="2.6" stroke-linecap="round"/>' +
    '<path d="M49 76 C51 68 53 62 59 58 M53 66 L49 60" fill="none" stroke="#6B4423" stroke-width="2.6" stroke-linecap="round"/>' +
    '<rect x="54" y="120" width="7" height="30" rx="3" fill="#9A6532"/>' +
    '<rect x="62" y="122" width="7" height="28" rx="3" fill="#B0763E"/>' +
    '<rect x="86" y="120" width="7" height="30" rx="3" fill="#9A6532"/>' +
    '<rect x="94" y="122" width="7" height="28" rx="3" fill="#B0763E"/>' +
    '<path d="M58 146 L61 146 M62 146 L65 146 M90 146 L93 146 M94 146 L97 146" stroke="#4A3018" stroke-width="3" stroke-linecap="round"/>' +
    '<ellipse cx="78" cy="112" rx="26" ry="15" fill="#B0763E"/>' +
    '<path d="M56 118 C52 106 50 98 48 90 L55 84 C62 92 66 104 70 112 Z" fill="#B0763E"/>' +
    '<ellipse cx="44" cy="84" rx="12" ry="8.5" fill="#B0763E" transform="rotate(-24 44 84)"/>' +
    '<ellipse cx="34" cy="90" rx="5.4" ry="4.4" fill="#9A6532" transform="rotate(-24 34 90)"/>' +
    '<ellipse cx="50" cy="77" rx="5.4" ry="2.8" fill="#9A6532" transform="rotate(-50 50 77)"/>' +
    '<circle cx="42" cy="82" r="1.7" fill="#FFF6E0"/><circle cx="41.6" cy="82" r=".9" fill="#24170E"/>' +
    '<circle cx="38" cy="87" r="1.3" fill="#3A2414"/>' +
    '<ellipse cx="103" cy="108" rx="4" ry="2.6" fill="#B0763E" transform="rotate(30 103 108)"/>' +
    '<circle cx="70" cy="106" r="2.6" fill="#F8E9C8"/><circle cx="80" cy="104" r="2.4" fill="#F8E9C8"/><circle cx="90" cy="108" r="2.3" fill="#F8E9C8"/><circle cx="74" cy="116" r="2.2" fill="#F8E9C8"/><circle cx="86" cy="116" r="2.2" fill="#F8E9C8"/>' +
    // 단풍잎
    mapleLeaf(26, 58, 1.55, '#C8432F', -22) + mapleLeaf(62, 50, 1.35, '#E0763D', 18) +
    mapleLeaf(102, 72, 1.25, '#E8A23B', 34) + mapleLeaf(22, 96, 1.15, '#D9583B', -38) +
    mapleLeaf(106, 130, 1.1, '#C8432F', 24),

  '10-1':
    '<path d="M22 152 C40 128 52 108 72 88 C84 76 96 64 102 54" fill="none" stroke="#5A3A22" stroke-width="5.4" stroke-linecap="round"/>' +
    '<path d="M54 106 C60 98 66 92 74 88" fill="none" stroke="#5A3A22" stroke-width="3.2" stroke-linecap="round"/>' +
    '<path d="M40 126 C52 122 62 120 74 114" fill="none" stroke="#5A3A22" stroke-width="3" stroke-linecap="round"/>' +
    mapleLeaf(42, 122, 1.55, '#C8432F', -26) +
    mapleLeaf(68, 96, 1.5, '#E0763D', 14) +
    mapleLeaf(88, 72, 1.35, '#D9583B', 32) +
    mapleLeaf(60, 138, 1.35, '#E8A23B', -12) +
    mapleLeaf(88, 106, 1.25, '#C8432F', 24) +
    mapleLeaf(100, 52, 1.05, '#E0763D', 46)

};

const CARD_BADGE = { gwang: '#A8301F', yeolkkeut: '#9E3A2E', tti: '#2E4E7E', pi: '#6B4A2A' };

function cardSVG(card) {
  const c = cardOf(card);
  const art = CARD_ART[c.id] || '';
  const isG = c.kind === 'gwang';
  const seal = isG
    ? '<circle cx="98" cy="21" r="11.5" fill="#C81E1E" stroke="#FFF3D6" stroke-width="1.4"/>' +
      '<text x="98" y="26.2" text-anchor="middle" font-size="13.5" font-weight="700" fill="#FFF6E0" font-family="Hanna, Do Hyeon, Pretendard, sans-serif">光</text>'
    : '';
  return '<svg viewBox="0 0 120 180" class="card-svg" role="img" aria-label="' + c.name + '">' +
    '<rect x="1.5" y="1.5" width="117" height="177" rx="11" fill="#B3261E" stroke="#7A1510" stroke-width="1.5"/>' +
    '<rect x="6.5" y="6.5" width="107" height="167" rx="7" fill="#FBF3E0" stroke="#8A1C14" stroke-width="1.2"/>' +
    (isG ? '<rect x="9.2" y="9.2" width="101.6" height="161.6" rx="5.5" fill="none" stroke="#D9A441" stroke-width="1.3" opacity=".85"/>' : '') +
    art +
    '<circle cx="21" cy="21" r="11.5" fill="#24170E" stroke="' + (isG ? '#E3B964' : '#6B4A2A') + '" stroke-width="1.6"/>' +
    '<text x="21" y="25.4" text-anchor="middle" font-size="' + (c.m === 10 ? '11.5' : '13') + '" font-weight="700" fill="#F3D38A" font-family="Bodoni Moda, Georgia, serif">' + c.m + '</text>' +
    seal +
    '<rect x="8" y="155" width="44" height="17" rx="8.5" fill="' + CARD_BADGE[c.kind] + '"/>' +
    (isG ? '<circle cx="17.5" cy="163.5" r="2" fill="#F4D48A"/>' : '') +
    '<text x="' + (isG ? '32' : '30') + '" y="167.6" text-anchor="middle" font-size="10.5" font-weight="700" fill="#FFF7E2" font-family="Pretendard, sans-serif">' + KIND_LABEL[c.kind] + '</text>' +
    '</svg>';
}

const CARD_BACK_SVG = '<svg viewBox="0 0 120 180" class="card-svg" aria-hidden="true">' +
  '<rect x="1.5" y="1.5" width="117" height="177" rx="11" fill="#0F3027" stroke="#140E08" stroke-width="3"/>' +
  '<rect x="7" y="7" width="106" height="166" rx="7" fill="none" stroke="#D9B25F" stroke-width="1.6"/>' +
  '<rect x="12" y="12" width="96" height="156" rx="5" fill="none" stroke="#8A6A2E" stroke-width="1"/>' +
  '<path d="M60 40 L88 90 L60 140 L32 90 Z" fill="none" stroke="#D9B25F" stroke-width="1.6"/>' +
  '<path d="M60 56 L78 90 L60 124 L42 90 Z" fill="#12392E" stroke="#B08A45" stroke-width="1.2"/>' +
  '<circle cx="60" cy="90" r="9" fill="#C8432F"/><circle cx="60" cy="90" r="3.4" fill="#F3D38A"/>' +
  '<path d="M14 14 L34 14 M14 14 L14 34 M106 14 L86 14 M106 14 L106 34 M14 166 L34 166 M14 166 L14 146 M106 166 L86 166 M106 166 L106 146" stroke="#D9B25F" stroke-width="2" stroke-linecap="round" fill="none"/>' +
  '</svg>';
/* ===== CARD ART END ===== */

/* ===== AI ===== */
// AI 성향 — 판돈 키우기(aggr), 팟 오즈 대비 콜 기준(tight), 블러핑 빈도(bluff)가 다르다.
const AI_STYLES = {
  aggressive: { key: 'aggressive', label: '공격형', aggr: 1.35, tight: 0.88, bluff: 0.16 },
  cautious:   { key: 'cautious',   label: '신중형', aggr: 0.72, tight: 1.15, bluff: 0.03 },
  bluffer:    { key: 'bluffer',    label: '블러퍼', aggr: 1.05, tight: 0.96, bluff: 0.32 },
  balanced:   { key: 'balanced',   label: '균형형', aggr: 1.0,  tight: 1.0,  bluff: 0.08 }
};
const AI_2P_STYLES = ['aggressive', 'cautious', 'bluffer'];
function aiStyleOf(p) { return AI_STYLES[p && p.style] || AI_STYLES.balanced; }

/* ── 족보 기대 승률(equity) ──
   상대 패는 모르므로 남은 덱에서 상대 패를 무작위로 뽑아 겨루게 한다.
   AI는 아직 안 쪼갠 카드(p.cards[dealt..])를 보지 못한다 → 공개된 앞쪽 카드만 사용.
   값은 (카드 장수·상대 수·공개된 내 카드)로만 정해지므로 한 번 계산해 캐시한다. */
const AI_EQ_SAMPLES = 220;
const AI_EQ_CACHE = {};

// resolveShowdown과 같은 규칙으로 각 조합의 실효 점수를 낸다
function _aiEffScores(combos) {
  const n = combos.length;
  const out = new Array(n);
  for (let i = 0; i < n; i++) {
    const c = combos[i];
    if (c.special === 'ttaengjabi') {
      let hit = false;
      for (let j = 0; j < n; j++) {
        const o = combos[j];
        if (j !== i && o.type === 'ttaeng' && o.month >= 1 && o.month <= 9) { hit = true; break; }
      }
      out[i] = hit ? 909.5 : 700;
    } else if (c.special === 'eosa') {
      let hit = false;
      for (let j = 0; j < n; j++) {
        const o = combos[j];
        if (j !== i && (o.key === 'gwang18' || o.key === 'gwang13')) { hit = true; break; }
      }
      out[i] = hit ? 992 : 701;
    } else if (c.special === 'gusa' || c.special === 'meonggusa') {
      out[i] = 703;
    } else {
      out[i] = c.score;
    }
  }
  return out;
}

// combos[0] = AI. 반환: 1 승, 0.5 재경기, 0 패
function _aiDuelOutcome(combos) {
  const n = combos.length;
  const eff = _aiEffScores(combos);
  for (let i = 0; i < n; i++) {
    const c = combos[i];
    if (c.special !== 'gusa' && c.special !== 'meonggusa') continue;
    let mx = -Infinity;
    for (let j = 0; j < n; j++) if (j !== i && eff[j] > mx) mx = eff[j];
    if (c.special === 'gusa' && mx <= 800) return 0.5;
    if (c.special === 'meonggusa' && mx <= 909) return 0.5;
  }
  let max = -Infinity;
  for (let i = 0; i < n; i++) if (eff[i] > max) max = eff[i];
  let winners = 0;
  for (let i = 0; i < n; i++) if (eff[i] === max) winners++;
  if (winners > 1) return 0.5;
  return eff[0] === max ? 1 : 0;
}

function _aiSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h || 12345;
}

// pool을 건드리지 않고 n장 뽑기 → { picked, rest }
function _aiDraw(pool, n, rnd) {
  if (n <= 0) return { picked: [], rest: pool };
  const a = pool.slice();
  const picked = [];
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(rnd() * (a.length - i));
    const t = a[i]; a[i] = a[j]; a[j] = t;
    picked.push(a[i]);
  }
  return { picked: picked, rest: a.slice(n) };
}

function _aiCalcEquity(vis, cardCount, oppCount, key) {
  const used = {};
  for (let i = 0; i < vis.length; i++) used[vis[i].id] = true;
  const pool = DECK.filter(c => !used[c.id]);
  const aiNeed = cardCount - vis.length;
  const fixedCombo = aiNeed === 0 ? selectBest(vis).combo : null;
  let seed = _aiSeed(key);
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const n = AI_EQ_SAMPLES;
  let total = 0;
  for (let s = 0; s < n; s++) {
    let rest = pool;
    let aiCombo = fixedCombo;
    if (!aiCombo) {
      const d = _aiDraw(rest, aiNeed, rnd);
      rest = d.rest;
      aiCombo = selectBest(vis.concat(d.picked)).combo;
    }
    const combos = [aiCombo];
    for (let o = 0; o < oppCount; o++) {
      const d = _aiDraw(rest, cardCount, rnd);
      rest = d.rest;
      combos.push(selectBest(d.picked).combo);
    }
    total += _aiDuelOutcome(combos);
  }
  return total / n;
}

// AI가 지금 공개된 패로 견줄 때의 기대 승률 (0~1, 무승부·재경기는 0.5)
function aiEquity(g, idx) {
  const p = g.players[idx];
  const cardCount = g.settings.cardCount;
  const visN = Math.max(1, Math.min(g.dealt, p.cards.length, cardCount));
  const vis = p.cards.slice(0, visN);
  let oppCount = 0;
  for (const q of g.players) if (q !== p && !q.folded) oppCount++;
  if (oppCount < 1) oppCount = 1;
  const ids = vis.map(c => c.id).sort();
  const key = cardCount + '|' + oppCount + '|' + ids.join(',');
  if (Object.prototype.hasOwnProperty.call(AI_EQ_CACHE, key)) return AI_EQ_CACHE[key];
  const eq = _aiCalcEquity(vis, cardCount, oppCount, key);
  AI_EQ_CACHE[key] = eq;
  return eq;
}

// [[행동, 가중치], ...] 중 무작위 가중 선택
function _aiPickWeighted(list) {
  let total = 0;
  for (let i = 0; i < list.length; i++) if (list[i][1] > 0) total += list[i][1];
  if (total <= 0) return null;
  let r = Math.random() * total;
  for (let i = 0; i < list.length; i++) {
    const w = list[i][1];
    if (w <= 0) continue;
    r -= w;
    if (r < 0) return list[i][0];
  }
  return list[list.length - 1][0];
}



/* ── 사람이 본 카드만으로 지금 패가 약한지 강한지 판단 (AI 연습전용) ── */
function classifyHandForRead(g, idx) {
  var p = g.players[idx];
  if (!p || !p.cards || !p.cards.length) return { weak: false, strong: false };
  var cardCount = g.settings.cardCount;
  var visN = p.isAI ? Math.min(g.dealt, p.cards.length, cardCount) : Math.min(Math.max(1, G.userRevealed || 1), p.cards.length, cardCount);
  var vis = p.cards.slice(0, visN);
  if (visN >= 2) {
    var c = selectBest(vis).combo;
    if (c.type === 'kkeut') return { weak: (c.kicker || 0) <= 3, strong: (c.kicker || 0) >= 8 };
    if (c.type === 'gwangttaeng' || c.type === 'ttaeng' || c.type === 'jogbo') return { weak: false, strong: true };
    return { weak: false, strong: false };
  }
  var oppCount = 0;
  for (var i = 0; i < g.players.length; i++) { var q = g.players[i]; if (q !== p && !q.folded) oppCount++; }
  if (oppCount < 1) oppCount = 1;
  var eq = aiEquity(g, idx);
  var fair = 1 / (1 + oppCount);
  return { weak: eq < fair - 0.03, strong: eq >= fair + 0.09 };
}

/* ── AI 베팅 결정 ──
   ① 기대 승률(eq): 지금 공개된 내 패 + 아직 안 본 카드의 평균 잠재력으로 상대(들)를 이길 확률
   ② edge = eq − 1/(1+상대 수): 공정 몫(1:1 0.5, 3인 0.333)보다 얼마나 유리한가
   ③ 팟 오즈 = toCall / (pot + toCall)
   ④ 성향(aggr·tight·bluff) + 전 유저 학습 두뇌(brainTilt: 베이지안 스무딩된 공격성·블러핑 경향) */
function chooseAIAction(g, idx) {
  var info = betOptions(g, idx);
  var o = info.opts;
  var toCall = info.toCall;
  var p = g.players[idx];
  var base = aiStyleOf(p);
  var tilt = brainTilt();
  var style = {
    aggr: base.aggr * tilt.aggrMul,
    tight: base.tight * tilt.tightMul,
    bluff: base.bluff * tilt.bluffMul
  };
  var can = function (a) { return !!(o[a] && o[a].enabled); };
  var eq = aiEquity(g, idx);
  var oppCount = 0;
  for (var i = 0; i < g.players.length; i++) { var q = g.players[i]; if (q !== p && !q.folded) oppCount++; }
  if (oppCount < 1) oppCount = 1;
  var edge = eq - 1 / (1 + oppCount);

  /* 전 유저 학습 두뇌에서 읽은 필드 성향 (블러핑 많은 판이면 함정 콜을 늘린다) */
  var bluffy = 0, foldy = 0, strongOnly = 0;
  if (tilt.level >= 2) { bluffy = tilt.bluffy; }

  if (toCall === 0) {
    if (!can('ping') && !can('quarter') && !can('half')) return 'check';
    var bluffW = style.bluff * (1 + 1.8 * foldy);
    var trapW = 1 + 0.9 * bluffy;
    var w;
    if (edge >= 0.28) {
      w = [['half', 0.42 * style.aggr], ['quarter', 0.26 * style.aggr], ['ping', 0.16], ['check', 0.10 * trapW]];
    } else if (edge >= 0.15) {
      w = [['half', 0.14 * style.aggr], ['quarter', 0.30 * style.aggr], ['ping', 0.30], ['check', 0.30 * trapW]];
    } else if (edge >= 0.06) {
      w = [['quarter', 0.10 * style.aggr], ['ping', 0.46], ['check', 0.46 * trapW]];
    } else if (edge >= -0.04) {
      w = [['ping', 0.07 * style.aggr * (1 + 0.6 * foldy)], ['quarter', 0.02 * style.aggr], ['check', 0.93]];
    } else {
      w = [['ping', bluffW], ['quarter', bluffW * 0.22], ['check', 1]];
    }
    var avail = w.filter(function (x) { return x[0] === 'check' || can(x[0]); });
    return _aiPickWeighted(avail) || 'check';
  }

  var odds = toCall / (g.pot + toCall);
  var need = odds * style.tight;
  need *= (1 - 0.42 * bluffy);
  var bigBet = toCall >= RULES.betUnit * 2 || toCall >= g.pot * 0.3;
  need += strongOnly * (bigBet ? 0.14 : 0.04);
  var margin = eq - need;

  if (margin <= 0) {
    var bluffRaise = Math.min(0.5, style.bluff * (0.3 + 1.6 * foldy) * (1 - 0.7 * strongOnly));
    var edgeOk = margin > (-0.035 - 0.06 * foldy);
    if (edgeOk && can('tdadang') && o.tdadang.pay <= p.chips * 0.4 && Math.random() < bluffRaise) return 'tdadang';
    if (edgeOk && can('half') && o.half.pay <= p.chips * 0.4 && Math.random() < bluffRaise * 0.5) return 'half';
    return 'die';
  }

  var bluffRaiseW = style.bluff * (1 + 1.8 * foldy) * (1 - 0.7 * strongOnly);
  var trapCut = 1 - 0.45 * bluffy;
  var rw;
  if (edge >= 0.28) {
    rw = [['tdadang', 0.42 * style.aggr], ['half', 0.26 * style.aggr], ['quarter', 0.16 * style.aggr], ['call', 0.10]];
  } else if (edge >= 0.15) {
    rw = [['tdadang', 0.24 * style.aggr], ['half', 0.18 * style.aggr], ['quarter', 0.20 * style.aggr], ['call', 0.36]];
  } else if (edge >= 0.06) {
    rw = [['tdadang', 0.05 * style.aggr * trapCut], ['half', 0.08 * style.aggr * trapCut], ['quarter', 0.12 * style.aggr * trapCut], ['call', 0.78]];
  } else if (margin >= 0.08) {
    rw = [['half', bluffRaiseW * 0.30], ['quarter', bluffRaiseW * 0.20], ['tdadang', bluffRaiseW * 0.20], ['call', 1]];
  } else {
    rw = [['half', bluffRaiseW * 0.12], ['quarter', bluffRaiseW * 0.10], ['call', 1]];
  }
  var raisable = function (a) { return can(a) && (o[a].pay <= p.chips * 0.55 || edge >= 0.28); };
  var avail2 = rw.filter(function (x) { return x[0] === 'call' ? can('call') : raisable(x[0]); });
  var pick = _aiPickWeighted(avail2);
  if (pick) return pick;
  return can('call') ? 'call' : 'die';
}

/* ===== AI 연습 대전 로컬 엔진 (mini-app 엔진 그대로 + 전 유저 두뇌 반영) ===== */
var G = {
  settings: { cardCount: 2, seats: 2 },
  phase: 'lobby',
  players: [],
  deck: [],
  pot: 0,
  round: 0,
  currentBet: 0,
  lastRaise: 0,
  turn: 0,
  dealt: 0,
  userRevealed: 0,
  previewCard: null,
  result: null,
  handStartBalance: 0,
  lastAction: ''
};
var aiTimer = null;
var roundTimer = null;
var aiAttachedKey = '';

function shuffle(arr) {
  for (var i = arr.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }
  return arr;
}
function settingsFromState() {
  return { cardCount: state.cardMode === '3' ? 3 : 2, seats: state.seats === '3' ? 3 : 2 };
}
/* AI 상대 이름 — 기계식 라벨 대신 실제 한국 사람 이름/닉네임 풀에서 중복 없이 배정 */
var AI_NAME_POOL = ['민준', '서연', '지훈', '하은', '도윤', '수빈', '재현', '유진', '현우', '지민', '서준', '지우', '예준', '수아', '하준', '채원', '시우', '다은', '건우', '유나', '태윤', '소율', '윤호', '가은'];
function pickAiNames(n) {
  var pool = AI_NAME_POOL.slice();
  for (var i = pool.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
  return pool.slice(0, n);
}
function makePlayers(seats) {
  var list = [{
    id: 0, name: '나', isAI: false, chips: state.balance,
    folded: false, allIn: false, acted: false, bet: 0, committed: 0,
    cards: [], shown: false, _anim: false
  }];
  var aiNames = pickAiNames(seats - 1);
  var aiDefs = seats === 2
    ? [{ name: aiNames[0], style: AI_2P_STYLES[Math.floor(Math.random() * AI_2P_STYLES.length)] }]
    : [{ name: aiNames[0], style: 'aggressive' }, { name: aiNames[1], style: 'cautious' }];
  for (var i = 0; i < seats - 1; i++) {
    list.push({
      id: i + 1, name: aiDefs[i].name, style: aiDefs[i].style, isAI: true, chips: 5000,
      folded: false, allIn: false, acted: false, bet: 0, committed: 0,
      cards: [], shown: false, _anim: false
    });
  }
  return list;
}
function startAiHand(rematch) {
  clearTimeout(aiTimer); aiTimer = null;
  clearTimeout(roundTimer); roundTimer = null;
  var s = settingsFromState();
  G.settings = s;
  if (!rematch) {
    if (state.balance < RULES.ante) {
      G.phase = 'lobby'; render();
      return;
    }
    G.players = makePlayers(s.seats);
    G.pot = 0;
    G.handStartBalance = state.balance;
    G.deck = shuffle(DECK.slice());
    for (var pi = 0; pi < G.players.length; pi++) {
      var pl = G.players[pi];
      if (pl.isAI && pl.chips < RULES.ante) pl.chips = 5000;
      pl.chips -= RULES.ante;
      pl.committed = RULES.ante;
      G.pot += RULES.ante;
    }
    G.players[0].chips = state.balance - RULES.ante;
    state.balance = G.players[0].chips;
    saveBalance();
  } else {
    G.players[0].chips = state.balance;
    G.handStartBalance = G.handStartBalance || state.balance;
  }
  var need = G.players.length * s.cardCount;
  if (G.deck.length < need) G.deck = shuffle(DECK.slice());
  for (var i = 0; i < G.players.length; i++) {
    var p = G.players[i];
    p.folded = false; p.acted = false; p.bet = 0;
    p.cards = []; p.shown = false; p._anim = false;
  }
  for (var a = 0; a < G.players.length; a++) {
    for (var c = 0; c < s.cardCount; c++) G.players[a].cards.push(G.deck.pop());
  }
  for (var b = 0; b < G.players.length; b++) G.players[b].allIn = G.players[b].chips <= 0;
  G.dealt = 1;
  G.userRevealed = 1;
  G.previewCard = null;
  G.result = null;
  G.round = 0;
  G.currentBet = 0;
  G.lastRaise = 0;
  for (var d = 0; d < G.players.length; d++) { G.players[d].bet = 0; G.players[d].acted = false; }
  G.phase = 'bet';
  G.turn = nextTurn(G, -1);
  G.lastAction = rematch ? '재경기 — 새 패를 돌렸습니다' : (s.cardCount === 3 ? '3장 섯다 — 첫 패 공개, 1차 베팅' : '첫 패 공개 — 1차 베팅');
  G.humanStat = { dec: 0, agg: 0 };
  Sound.deal();
  render();
  if (G.turn === -1) { beginRoundWithoutTurns(); return; }
  scheduleTurn();
}
function scheduleTurn() {
  clearTimeout(aiTimer); aiTimer = null;
  if (G.phase !== 'bet') return;
  var p = G.players[G.turn];
  if (!p || !p.isAI) return;
  aiTimer = setTimeout(function () { aiTimer = null; aiTakeTurn(); }, 520 + Math.random() * 480);
}
function describeAction(p, action, paid) {
  var who = p.id === 0 ? T('나') : (T(p.name) + (p.style && AI_STYLES[p.style] ? ' · ' + T(AI_STYLES[p.style].label) : ''));
  if (action === 'check') return who + ': ' + T('체크');
  if (action === 'die') return who + ': ' + T('다이');
  if (action === 'call') return who + ': ' + TF('콜 {n}칩', { n: fmt(paid) });
  if (action === 'ping') return who + ': ' + TF('삥 {n}칩', { n: fmt(paid) });
  if (action === 'tdadang') return who + ': ' + TF('따당 {n}칩', { n: fmt(paid) });
  if (action === 'quarter') return who + ': ' + TF('쿼터 {n}칩', { n: fmt(paid) });
  if (action === 'half') return who + ': ' + TF('하프 {n}칩', { n: fmt(paid) });
  return who + ': ' + action;
}
function userAct(action) {
  if (G.phase !== 'bet' || G.turn !== 0 || !G.players.length) return;
  var pre = { toCall: betOptions(G, 0).toCall, pot: G.pot, round: G.round, weak: false, strong: false };
  var hc = classifyHandForRead(G, 0);
  pre.weak = hc.weak; pre.strong = hc.strong;
  var res = applyBetAction(G, 0, action);
  if (!res.ok) return;
  if (G.humanStat) {
    G.humanStat.dec += 1;
    if (action === 'ping' || action === 'quarter' || action === 'half' || action === 'tdadang') G.humanStat.agg += 1;
  }
  if (action === 'check') Sound.check();
  else if (action === 'die') Sound.fold();
  else Sound.chip();
  G.lastAction = describeAction(G.players[0], action, res.paid);
  state.balance = G.players[0].chips;
  saveBalance();
  afterBetAction(0);
}
function aiTakeTurn() {
  if (G.phase !== 'bet') return;
  var idx = G.turn;
  var p = G.players[idx];
  if (!p || !p.isAI || p.folded || p.allIn) return;
  var action = chooseAIAction(G, idx);
  var res = applyBetAction(G, idx, action);
  if (!res.ok) {
    var info = betOptions(G, idx);
    action = info.opts.check.enabled ? 'check' : (info.opts.call.enabled ? 'call' : 'die');
    res = applyBetAction(G, idx, action);
  }
  if (!res.ok) return;
  if (action === 'check') Sound.check();
  else if (action === 'die') Sound.fold();
  else Sound.chip();
  G.lastAction = describeAction(p, action, res.paid);
  afterBetAction(idx);
}
function afterBetAction(idx) {
  var st = roundStatus(G);
  clearTimeout(roundTimer); roundTimer = null;
  if (st.over) {
    G.phase = 'wait';
    render();
    roundTimer = setTimeout(function () { roundTimer = null; finishBetRound(st); }, 420);
    return;
  }
  var nt = nextTurn(G, idx);
  if (nt === -1) {
    G.phase = 'wait';
    render();
    roundTimer = setTimeout(function () { roundTimer = null; finishBetRound({ over: true, foldWin: false }); }, 420);
    return;
  }
  G.turn = nt;
  G.phase = 'bet';
  render();
  if (G.players[nt].isAI) scheduleTurn();
}
function beginRoundWithoutTurns() {
  clearTimeout(roundTimer);
  roundTimer = setTimeout(function () { roundTimer = null; finishBetRound({ over: true, foldWin: false }); }, 520);
}
function finishBetRound(st) {
  var active = G.players.filter(function (p) { return !p.folded; });
  if (active.length <= 1) { settleFoldWin(active[0]); return; }
  var refunded = refundUncalled(G);
  if (refunded > 0) { state.balance = G.players[0].chips; saveBalance(); }
  var you = G.players[0];
  if (G.round + 1 < G.settings.cardCount) {
    G.dealt = G.round + 2;
    G.previewCard = null;
    G.turn = -1;
    if (you.folded) {
      G.userRevealed = Math.min(G.dealt, you.cards.length);
      G.round += 1;
      G.phase = 'wait';
      G.lastAction = TF('{n}차 베팅 준비…', { n: G.round + 1 });
      render();
      clearTimeout(roundTimer);
      roundTimer = setTimeout(function () { roundTimer = null; startBetRound(); }, 520);
      return;
    }
    G.phase = 'peel';
    G.lastAction = (G.settings.cardCount === 3 ? TF('{n}번째 패를 쪼아 보세요 — 밀거나 탭', { n: G.round + 2 }) : '두 번째 패를 쪼아 보세요 — 밀거나 탭');
    render();
  } else {
    enterShowdown();
  }
}
function completePeel() {
  if (G.phase !== 'peel') return;
  G.userRevealed = G.round + 2;
  G.dealt = G.userRevealed;
  G.round += 1;
  startBetRound();
}
function startBetRound() {
  clearTimeout(roundTimer); roundTimer = null;
  G.phase = 'bet';
  G.currentBet = 0;
  G.lastRaise = 0;
  for (var i = 0; i < G.players.length; i++) { G.players[i].bet = 0; G.players[i].acted = false; }
  G.turn = nextTurn(G, -1);
  G.lastAction = TF('{n}차 베팅', { n: G.round + 1 }) + (G.round === G.settings.cardCount - 1 ? ' — ' + T('마지막 베팅') : '');
  Sound.deal();
  render();
  if (G.turn === -1) { beginRoundWithoutTurns(); return; }
  scheduleTurn();
}
/* 한국어 주격 조사 이/가: 마지막 글자의 받침 유무((c-0xAC00)%28)로 고른다. 국어 외에는 조사가 번역문에 포함된다. */
function koreanJosa(name) {
  var s = String(name || '').replace(/\s+$/, '');
  if (!s) return '가';
  var c = s.charCodeAt(s.length - 1);
  if (c >= 0xAC00 && c <= 0xD7A3) return (c - 0xAC00) % 28 > 0 ? '이' : '가';
  return '가';
}
function settleFoldWin(winner) {
  if (!winner) { goMenu(); return; }
  var pot = G.pot;
  winner.chips += pot;
  if (winner.id === 0) { state.balance = winner.chips; saveBalance(); }
  var rows = G.players.map(function (p) {
    return {
      id: p.id, uid: p.id === 0 ? 'me' : ('ai' + p.id), name: p.id === 0 ? '나' : p.name, folded: p.folded, isAI: p.isAI,
      cards: p.folded ? [] : p.cards, pair: null, label: p.folded ? '다이' : T('승리'), baseLabel: p.folded ? '다이' : '승리',
      note: '',
      delta: (p.id === winner.id ? pot : 0) - p.committed, won: p.id === winner.id
    };
  });
  G.result = {
    type: 'fold', kind: 'fold', winners: [winner.id], foldWin: true, pot: pot, rows: rows,
    note: winner.id === 0 ? T('상대가 다이했습니다 — 판돈을 가져갑니다') : winner.name + T(koreanJosa(winner.name) + ' 판돈을 가져갔습니다')
  };
  G.pot = 0;
  finishAiHand('fold');
}
function enterShowdown() {
  G.phase = 'showdown';
  G.turn = -1;
  G.previewCard = null;
  G.lastAction = '오픈!';
  render();
  var ais = G.players.filter(function (p) { return p.isAI && !p.folded; });
  var i = 0;
  var revealNext = function () {
    if (i < ais.length) {
      ais[i].shown = true;
      ais[i]._anim = true;
      i++;
      Sound.flip();
      render();
      roundTimer = setTimeout(revealNext, 430);
    } else {
      roundTimer = setTimeout(finishShowdown, 520);
    }
  };
  roundTimer = setTimeout(revealNext, 380);
}
/* 쇼다운 정산 (AI 연습·온라인 공용 순수 함수).
 * order: 참가 uid 배열, cardsByUid: {uid: [cards]}, folded: {uid:bool}, committed: {uid:원금}, pot: 판돈
 * 반환: { kind:'win'|'split'|'rematch', winners:[uid], awards:{uid:amt}, note, res, betPot } */
function settleShowdown(order, cardsByUid, folded, committed, pot) {
  var active = order.filter(function (u) { return !folded[u]; });
  var entries = active.map(function (u) { return { id: u, combo: selectBest(cardsByUid[u]).combo }; });
  var res = resolveShowdown(entries);
  var awards = {};
  if (res.result === 'win') {
    var w = res.winners[0];
    awards[w] = pot;
    return { kind: 'win', winners: [w], awards: awards, note: res.note, res: res, active: active };
  }
  /* 재경기 조건 — 이미 다이한 참가자가 있으면 남은 참가자들이 판돈을 나눠 가진다 */
  if (active.length < order.length) {
    var n = active.length;
    var share = Math.floor(pot / n);
    active.forEach(function (u, k) {
      awards[u] = share + (k === 0 ? pot - share * n : 0);
    });
    return { kind: 'split', winners: active.slice(), awards: awards, note: '재경기 조건이지만 이미 다이했으므로 남은 참가자가 판돈을 나눠 가집니다', res: res, active: active };
  }
  return { kind: 'rematch', winners: [], awards: awards, note: res.note, res: res, active: active };
}

function makeShowdownRows(res, pot, awards) {
  return res.rows.map(function (r) {
    var pid = r.id === 'me' ? 0 : intOr(String(r.id).slice(2), -1);
    var p = G.players.filter(function (x) { return x.id === pid; })[0] || G.players[0];
    var sel = selectBest(p.cards);
    var aw = (awards && awards[p.id]) || 0;
    return {
      id: p.id, uid: p.id === 0 ? 'me' : ('ai' + p.id), name: p.id === 0 ? '나' : p.name, folded: false, isAI: p.isAI,
      cards: p.cards, pair: sel.pair,
      label: sel.combo.label, baseLabel: sel.combo.label, note: sel.combo.sub + (r.effNote ? ' · ' + r.effNote : ''),
      delta: aw - p.committed, won: aw > 0
    };
  });
}
function finishShowdown() {
  clearTimeout(roundTimer); roundTimer = null;
  var pot = G.pot;
  var cardsByUid = {}, folded = {}, committed = {}, order = [];
  G.players.forEach(function (p) {
    var u = p.id === 0 ? 'me' : ('ai' + p.id);
    order.push(u); cardsByUid[u] = p.cards; folded[u] = p.folded; committed[u] = p.committed;
  });
  var st = settleShowdown(order, cardsByUid, folded, committed, pot);
  var awardsById = {};
  Object.keys(st.awards).forEach(function (u) {
    var pid = u === 'me' ? 0 : intOr(u.slice(2), -1);
    awardsById[pid] = st.awards[u];
  });
  G.players.forEach(function (p) { if (awardsById[p.id]) p.chips += awardsById[p.id]; });
  G.result = {
    type: 'showdown', kind: st.kind, winners: st.res.result === 'win' ? st.res.winners : [], pot: pot, res: st.res,
    rows: makeShowdownRows(st.res, pot, awardsById).concat(G.players.filter(function (p) { return p.folded; }).map(function (p) {
      return { id: p.id, uid: p.id === 0 ? 'me' : ('ai' + p.id), name: p.id === 0 ? '나' : p.name, folded: true, isAI: p.isAI, cards: [], pair: null, label: '다이', baseLabel: '', note: '', delta: -p.committed, won: false };
    })),
    note: st.note
  };
  if (st.kind !== 'rematch') G.pot = 0;
  state.balance = Math.max(0, G.players[0].chips);
  saveBalance();
  finishAiHand(st.kind);
}
function finishAiHand(kind) {
  var user = G.players[0];
  G.result.kind = kind;
  if (kind === 'rematch') {
    state.rematches += 1;
    writeLS(KEYS.rematches, state.rematches);
    Sound.rematch();
  } else {
    var userWon = (G.result.winners || []).indexOf(0) !== -1;
    if (userWon) { state.wins += 1; writeLS(KEYS.wins, state.wins); Sound.win(); }
    else { state.losses += 1; writeLS(KEYS.losses, state.losses); Sound.lose(); }
  }
  state.balance = Math.max(0, user.chips);
  saveBalance();
  G.result.delta = state.balance - G.handStartBalance;
  G.phase = 'result';
  G.resultKey = 'ai-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
  /* 전 유저 두뇌에 이번 판 기록 1회 누적 */
  try {
    var best = selectBest(user.cards);
    var tier = comboBrainTier(best.combo);
    var hs = G.humanStat || { dec: 0, agg: 0 };
    noteHandToBrain(tier, hs.agg, hs.dec);
    G.result.myCombo = best.combo;
  } catch (e) {}
  render();
  attachResultLeaderboard(G.resultKey, G.result);
}
function goMenu() {
  clearTimeout(aiTimer); aiTimer = null;
  clearTimeout(roundTimer); roundTimer = null;
  G.phase = 'lobby';
  G.players = [];
  G.pot = 0;
  G.result = null;
  G.previewCard = null;
  G.dealt = 0;
  G.userRevealed = 0;
  G.lastAction = '';
}


/* ===== 온라인 멀티 (Firestore: seotda_rooms · seotda_matchmaking) =====
 * · 1방 = 1문서(seotda_rooms/{6자리 코드}) 단일 onSnapshot (list 금지·get/단건만)
 * · 빠른 매칭 = seotda_matchmaking/{1v1|3p} 대기열 문서 1개를 트랜잭션으로 읽어 매칭
 * · 커밋-리빌: 게임 중에는 players[uid].handHash(sha256(cards|seed))만 두고
 *   showdown 에서 game.revealed[uid] 로 공개한다.
 * · 모든 게임 상태 변경은 트랜잭션 + turnSeq 단조 증가(+1)로 충돌을 막는다.
 * · 베팅 차례 제한시간 30초(deadlineAt) — 지나면 상대/본인 클라이언트가 자동 다이 처리. */
var CODE_RE = /^[A-Z0-9]{6}$/;
var MATCH_WAIT_MS = 60000;
function newRoomCode() {
  var s = '';
  for (var i = 0; i < 6; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return s;
}
var queue = { kind: '', mode: '1v1', code: '', startedAt: 0, unsubRoom: null, unsubMM: null, keepCode: '', tickTimer: null };
var online = {
  code: '', room: null, unsub: null, hands: {}, myHand: null, handKey: '',
  secret: { handNo: 0, seed: '', commit: '' },
  busy: {}, stat: { handNo: 0, dec: 0, agg: 0 }, attached: {},
  startSeenAt: 0, seenHand: 0, resultKey: ''
};
var lbAttached = {};

function roomRef(code) { return fb.fs.doc(fb.db, 'seotda_rooms', code); }
function neededPlayers(room) { return room.mode === '3p' ? 3 : 2; }
function ensureFb() {
  if (fb.ready) return fb.ready;
  return initFirebase();
}
function toastFBErr(e) {
  var c = fsErr(e);
  if (c === 'quota') toast('요청이 잠시 지연되고 있어요. 잠시 후 다시 시도해 주세요.');
  else if (c === 'perm') toast('지금은 서버에 연결할 수 없어요. 잠시 후 다시 시도해 주세요.');
  else if (c === 'offline') toast('네트워크가 불안정해요. 연결을 확인해 주세요.');
  else toast('연결에 실패했어요. 잠시 후 다시 시도해 주세요.');
}
function buildRoom(code, mode, cardCount, plist, hostUid, now) {
  var need = mode === '3p' ? 3 : 2;
  var players = {}, wallets = {}, order = [];
  plist.forEach(function (p, i) {
    order.push(p.uid);
    players[p.uid] = { uid: p.uid, nick: String(p.nick || '').slice(0, 12) || '플레이어', seat: i, joinedAt: now };
    wallets[p.uid] = START_BALANCE;
  });
  return {
    code: code, mode: mode, cardCount: cardCount, hostUid: hostUid,
    createdAt: now, updatedAt: now, expiresAt: now + ROOM_TTL,
    status: plist.length >= need ? 'playing' : 'waiting',
    order: order, players: players, wallets: wallets, game: null
  };
}

/* ── 방 만들기 ── */
function createRoom() {
  ensureFb().then(function () {
    if (!fb.db) { toastFBErr(fb.err || new Error('offline')); return; }
    tryCreateRoom(0);
  });
}
function tryCreateRoom(attempt) {
  var fs = fb.fs;
  var code = newRoomCode();
  var mode = state.seats === '3' ? '3p' : '1v1';
  var cardCount = state.cardMode === '3' ? 3 : 2;
  fs.getDoc(roomRef(code)).then(function (snap) {
    if (snap.exists()) { if (attempt < 5) tryCreateRoom(attempt + 1); return; }
    var now = Date.now();
    var doc = buildRoom(code, mode, cardCount, [{ uid: state.uid, nick: state.nickname }], state.uid, now);
    return fs.setDoc(roomRef(code), doc).then(function () {
      queue.kind = 'room'; queue.code = code; queue.mode = mode; queue.startedAt = now;
      app.screen = 'queue';
      listenRoom(code);
      startQueueTicker();
      render();
    });
  }).catch(function (e) { console.warn('createRoom failed', e); toastFBErr(e); });
}

/* ── 방 코드 입장 ── */
function joinRoomByCode(raw) {
  var code = String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!CODE_RE.test(code)) { toast('6자리 방 코드를 입력해 주세요.'); return; }
  ensureFb().then(function () {
    if (!fb.db) { toastFBErr(fb.err || new Error('offline')); return; }
    var fs = fb.fs;
    fs.getDoc(roomRef(code)).then(function (snap) {
      if (!snap.exists()) { toast('방을 찾을 수 없어요. 코드를 다시 확인해 주세요.'); return; }
      var r = snap.data();
      if (r.status === 'closed') { toast('닫힌 방이에요.'); return; }
      if (r.players && r.players[state.uid]) { enterExistingRoom(code); return; }
      if (r.order.length >= neededPlayers(r)) { toast(r.status === 'waiting' ? '방이 가득 찼어요.' : '이미 시작된 방이에요.'); return; }
      fs.runTransaction(fb.db, function (tx) {
        var ref = roomRef(code);
        return tx.get(ref).then(function (s) {
          if (!s.exists()) return { err: 'missing' };
          var cur = s.data();
          if (cur.status === 'closed') return { err: 'closed' };
          if (cur.players && cur.players[state.uid]) return { ok: true };
          if (cur.order.length >= neededPlayers(cur)) return { err: 'full' };
          var now = Date.now();
          var order = cur.order.concat([state.uid]);
          var upd = {
            updatedAt: now,
            status: order.length >= neededPlayers(cur) ? 'playing' : 'waiting',
            order: order
          };
          upd['players.' + state.uid] = { uid: state.uid, nick: String(state.nickname).slice(0, 12) || '플레이어', seat: cur.order.length, joinedAt: now };
          upd['wallets.' + state.uid] = START_BALANCE;
          tx.update(ref, upd);
          return { ok: true };
        });
      }).then(function (res) {
        if (res && res.err) {
          if (res.err === 'full') toast('방이 가득 찼어요.');
          else if (res.err === 'missing') toast('방을 찾을 수 없어요.');
          else if (res.err === 'closed') toast('닫힌 방이에요.');
          return;
        }
        enterExistingRoom(code);
      });
    }).catch(function (e) { console.warn('joinRoom failed', e); toastFBErr(e); });
  });
}
function enterExistingRoom(code) {
  if (queue.kind) cancelQueue(true);
  listenRoom(code);
  app.screen = 'online';
  render();
}

/* ── 방 단건 onSnapshot 구독 ── */
function listenRoom(code) {
  if (online.unsub) { try { online.unsub(); } catch (e) {} online.unsub = null; }
  online.code = code; online.room = null; online.hands = {}; online.handKey = ''; online.myHand = null;
  online.secret = { handNo: 0, seed: '', commit: '' };
  online.busy = {}; online.stat = { handNo: 0, dec: 0, agg: 0 }; online.attached = {};
  online.startSeenAt = 0; online.seenHand = 0; online.resultKey = '';
  online.unsub = fb.fs.onSnapshot(roomRef(code), function (snap) {
    if (!snap.exists()) { toast('방이 닫혔습니다.'); leaveOnline(); return; }
    onRoomData(snap.data());
  }, function (err) { console.warn('room snapshot err', err); toastFBErr(err); });
}
function onRoomData(room) {
  online.room = room;
  if (app.screen === 'queue' && queue.kind === 'room' && room.code === queue.code) {
    if ((room.players && room.players[state.uid] && room.status === 'playing') || room.game) {
      queue.kind = ''; stopQueueTicker();
      app.screen = 'online'; render();
      stepOnline(room);
      return;
    }
  } else if (app.screen === 'ai' && queue.keepCode === room.code) {
    if (room.status === 'playing' && room.players && room.players[state.uid]) {
      queue.keepCode = '';
      resetAiLocal();
      app.screen = 'online'; online.startSeenAt = 0; online.seenHand = 0; online.resultKey = '';
      toast('상대가 입장했습니다! 온라인 대전으로 전환합니다.');
      Sound.rematch();
      render();
      stepOnline(room);
      return;
    }
  } else if (app.screen === 'online' && room.code === online.code) {
    render();
    stepOnline(room);
    return;
  }
  render();
}
function resetAiLocal() {
  clearTimeout(aiTimer); aiTimer = null;
  clearTimeout(roundTimer); roundTimer = null;
  G.phase = 'lobby'; G.players = []; G.pot = 0; G.result = null; G.dealt = 0; G.userRevealed = 0;
}
function leaveOnline() {
  if (online.unsub) { try { online.unsub(); } catch (e) {} online.unsub = null; }
  online.code = ''; online.room = null; online.hands = {}; online.handKey = ''; online.myHand = null;
  online.busy = {}; online.resultKey = '';
  resetAiLocal();
  app.screen = 'menu';
  render();
}

/* ── 대기열(빠른 매칭) ── */
function quickMatch() {
  ensureFb().then(function () {
    if (!fb.db) { toastFBErr(fb.err || new Error('offline')); return; }
    runQuickMatchTx(0);
  });
}
function runQuickMatchTx(attempt) {
  var fs = fb.fs;
  var mode = state.seats === '3' ? '3p' : '1v1';
  var cardCount = state.cardMode === '3' ? 3 : 2;
  var mmRef = fs.doc(fb.db, 'seotda_matchmaking', mode);
  var now = Date.now();
  var myUid = state.uid, myNick = state.nickname;
  fs.runTransaction(fb.db, function (tx) {
    return tx.get(mmRef).then(function (snap) {
      var waiters = (snap.exists() && snap.data() && snap.data().waiters) ? snap.data().waiters : {};
      var keep = {}, candidates = [];
      Object.keys(waiters).forEach(function (k) {
        var w = waiters[k];
        if (!w || typeof w !== 'object') return;
        if (now - (w.joinedAt || 0) > MATCH_WAIT_MS) return;
        if (w.code && now - (w.joinedAt || 0) > 15000) return;
        if (k === myUid) return;
        keep[k] = w;
        if (!w.code) candidates.push(w);
      });
      var need = mode === '3p' ? 2 : 1;
      if (candidates.length >= need) {
        var picked = candidates.slice(0, need);
        var plist = picked.map(function (w) { return { uid: w.uid, nick: w.nick || '플레이어' }; });
        plist.push({ uid: myUid, nick: myNick });
        var code = newRoomCode();
        var rRef = fs.doc(fb.db, 'seotda_rooms', code);
        return tx.get(rRef).then(function (rs) {
          if (rs.exists()) return { retry: true };
          tx.set(rRef, buildRoom(code, mode, cardCount, plist, plist[0].uid, now));
          var nextWaiters = {};
          Object.keys(keep).forEach(function (k) {
            if (!picked.some(function (w) { return w.uid === k; })) nextWaiters[k] = keep[k];
          });
          picked.forEach(function (w) { nextWaiters[w.uid] = { uid: w.uid, nick: w.nick, joinedAt: w.joinedAt, code: code }; });
          tx.set(mmRef, { waiters: nextWaiters, updatedAt: now });
          return { matched: code };
        });
      }
      keep[myUid] = { uid: myUid, nick: myNick, joinedAt: now, code: '' };
      tx.set(mmRef, { waiters: keep, updatedAt: now });
      return { waiting: true };
    });
  }).then(function (res) {
    if (!res) return;
    if (res.retry) { if (attempt < 4) runQuickMatchTx(attempt + 1); return; }
    if (res.matched) {
      if (queue.kind === 'quick') unsubscribeQueue();
      listenRoom(res.matched);
      app.screen = 'online';
      render();
      return;
    }
    queue.kind = 'quick'; queue.mode = mode; queue.code = ''; queue.startedAt = now;
    app.screen = 'queue';
    subscribeMM(mmRef);
    startQueueTicker();
    render();
  }).catch(function (e) { console.warn('quickMatch failed', e); toastFBErr(e); });
}
function subscribeMM(mmRef) {
  if (queue.unsubMM) { try { queue.unsubMM(); } catch (e) {} queue.unsubMM = null; }
  queue.unsubMM = fb.fs.onSnapshot(mmRef, function (snap) {
    if (app.screen !== 'queue' || queue.kind !== 'quick') return;
    var d = snap.exists() ? snap.data() : null;
    var w = d && d.waiters ? d.waiters[state.uid] : null;
    if (w && w.code) {
      var code = w.code;
      unsubscribeQueue();
      stopQueueTicker();
      queue.kind = '';
      removeMyWaiter(mmRef);
      listenRoom(code);
      app.screen = 'online';
      render();
    } else if (!w) {
      toast('대기 시간이 지났어요. 다시 시도해 주세요.');
      cancelQueue();
    }
  }, function (err) { console.warn('matchmaking snapshot err', err); });
}
function removeMyWaiter(mmRef) {
  try {
    return fb.fs.runTransaction(fb.db, function (tx) {
      return tx.get(mmRef).then(function (snap) {
        if (!snap.exists()) return;
        var w = (snap.data() && snap.data().waiters) ? snap.data().waiters : {};
        if (!w[state.uid]) return;
        delete w[state.uid];
        tx.set(mmRef, { waiters: w, updatedAt: Date.now() });
      });
    }).catch(function () {});
  } catch (e) { return Promise.resolve(); }
}
function unsubscribeQueue() {
  if (queue.unsubMM) { try { queue.unsubMM(); } catch (e) {} queue.unsubMM = null; }
}
function startQueueTicker() {
  stopQueueTicker();
  queue.tickTimer = setInterval(function () {
    if (app.screen !== 'queue') { stopQueueTicker(); return; }
    renderQueue();
    if (queue.kind === 'quick' && Date.now() - queue.startedAt > MATCH_WAIT_MS) {
      cancelQueue();
      toast('대기 시간이 지났어요. AI 연습 대전으로 바로 즐겨 보세요.');
    }
  }, 500);
}
function stopQueueTicker() { if (queue.tickTimer) { clearInterval(queue.tickTimer); queue.tickTimer = null; } }
function cancelQueue(keepRoom) {
  stopQueueTicker();
  unsubscribeQueue();
  var kind = queue.kind, code = queue.code;
  queue.kind = ''; queue.code = '';
  if (kind === 'quick') {
    if (fb.db) removeMyWaiter(fb.fs.doc(fb.db, 'seotda_matchmaking', queue.mode || (state.seats === '3' ? '3p' : '1v1')));
  } else if (kind === 'room' && code && fb.db && !keepRoom) {
    try {
      fb.fs.updateDoc(roomRef(code), { status: 'closed', updatedAt: Date.now() }).catch(function () {});
    } catch (e) {}
    if (online.code === code) { if (online.unsub) { try { online.unsub(); } catch (e) {} online.unsub = null; } online.code = ''; online.room = null; }
  }
  if (!keepRoom) { app.screen = 'menu'; render(); }
}
/* 대기 중 AI 연습 대전: 만든 방은 열어 둔 채(리스너 유지) 로컬 AI와 먼저 즐긴다 */
function startAiFromQueue() {
  if (queue.kind === 'quick') { cancelQueue(true); }
  else if (queue.kind === 'room') { queue.keepCode = queue.code; queue.kind = ''; stopQueueTicker(); }
  startAiPractice();
}

/* ── 온라인 핸드 계산 (커밋-리빌 시드 → 결정적 셔플) ── */
function ensureSecret(handNo) {
  if (online.secret.handNo !== handNo) {
    var seed = randHex(16);
    online.secret = { handNo: handNo, seed: seed, commit: sha256hex(seed) };
  }
}
function deriveOnlineHands(room) {
  var g = room && room.game;
  if (!g || !g.seeds) return null;
  var order = room.order;
  var all = order.every(function (u) { return !!g.seeds[u]; });
  if (!all) return null;
  var key = room.code + '#' + g.handNo + '#' + order.map(function (u) { return g.seeds[u]; }).join('');
  if (online.handKey === key) return online.hands;
  var seedStr = order.map(function (u) { return g.seeds[u]; }).join('|') + '|' + g.handNo + '|' + room.code;
  var deck = seededShuffle(DECK, seedStr);
  var hands = {};
  order.forEach(function (u) { hands[u] = []; });
  order.forEach(function (u) {
    for (var i = 0; i < room.cardCount; i++) hands[u].push(deck.pop().id);
  });
  online.handKey = key;
  online.hands = hands;
  online.myHand = hands[state.uid] || null;
  return hands;
}
function handHashOf(cards, salt) { return sha256hex(cards.join(',') + '|' + salt); }

/* ── game 어댑터 (미니앱 엔진 betOptions/applyBetAction/roundStatus/nextTurn/refundUncalled 재사용) ── */
function roomToGame(room) {
  var g = room.game, order = room.order;
  return {
    players: order.map(function (uid) {
      var p = g.players[uid];
      return { id: uid, uid: uid, chips: (room.wallets && room.wallets[uid]) || 0, folded: !!p.folded, allIn: !!p.allIn, acted: !!p.acted, bet: p.bet || 0, committed: p.committed || 0, peeled: p.peeled || 1 };
    }),
    currentBet: g.currentBet || 0, pot: g.pot || 0, round: g.round || 0,
    settings: { cardCount: room.cardCount }
  };
}
function packAdapter(upd, room, adapter) {
  room.order.forEach(function (uid, i) {
    var p = adapter.players[i];
    upd['game.players.' + uid + '.folded'] = !!p.folded;
    upd['game.players.' + uid + '.allIn'] = !!p.allIn;
    upd['game.players.' + uid + '.acted'] = !!p.acted;
    upd['game.players.' + uid + '.bet'] = p.bet || 0;
    upd['game.players.' + uid + '.committed'] = p.committed || 0;
    upd['game.players.' + uid + '.peeled'] = p.peeled || 1;
    upd['wallets.' + uid] = Math.max(0, Math.round(p.chips || 0));
  });
}
function firstActiveUid(room, adapter) {
  for (var i = 0; i < room.order.length; i++) {
    if (!adapter.players[i].folded && !adapter.players[i].allIn) return room.order[i];
  }
  for (var j = 0; j < room.order.length; j++) if (!adapter.players[j].folded) return room.order[j];
  return '';
}
function actionVerb(action) {
  if (action === 'check') return T('체크');
  if (action === 'die') return T('다이');
  if (action === 'call') return T('콜');
  if (action === 'ping') return T('삥');
  if (action === 'tdadang') return T('따당');
  if (action === 'quarter') return T('쿼터');
  if (action === 'half') return T('하프');
  return action;
}
function describeOnlineAction(room, actorUid, action, paid) {
  var nick = (room.players[actorUid] && room.players[actorUid].nick) || '?';
  var who = actorUid === state.uid ? T('나') : nick;
  if (action === 'check' || action === 'die') return who + ': ' + actionVerb(action);
  return who + ': ' + actionVerb(action) + ' ' + fmt(paid) + T('칩');
}
function buildFoldResult(room, adapter, winIdx, pot) {
  var rows = room.order.map(function (u, i) {
    var p = adapter.players[i];
    var won = i === winIdx;
    return {
      uid: u, name: (room.players[u] && room.players[u].nick) || '플레이어', folded: !!p.folded, cards: [],
      label: p.folded ? '다이' : (won ? '승리' : ''), baseLabel: p.folded ? '다이' : '', note: '',
      delta: (won ? pot : 0) - (p.committed || 0), won: won
    };
  });
  return { handNo: room.game.handNo, kind: 'fold', winners: winIdx == null ? [] : [room.order[winIdx]], pot: pot, rows: rows, reason: 'fold', at: Date.now() };
}
function settleInto(room, g, revMap, upd, now) {
  var order = room.order;
  var active = order.filter(function (u) { return !g.players[u].folded; });
  var cardsByUid = {}, folded = {}, committed = {};
  order.forEach(function (u) {
    folded[u] = !!g.players[u].folded;
    committed[u] = g.players[u].committed || 0;
    cardsByUid[u] = !folded[u] ? ((revMap[u] && revMap[u].cards) || []) : [];
  });
  var st = settleShowdown(order, cardsByUid, folded, committed, g.pot);
  var effByUid = {};
  (st.res.rows || []).forEach(function (r) { effByUid[r.id] = r; });
  var rows = order.map(function (u) {
    var fp = g.players[u];
    var nick = (room.players[u] && room.players[u].nick) || '플레이어';
    if (fp.folded) {
      return { uid: u, name: nick, folded: true, cards: [], label: '다이', baseLabel: '다이', note: '', delta: -(fp.committed || 0), won: false };
    }
    var combo = selectBest(cardsByUid[u]).combo;
    var eff = effByUid[u] || {};
    return {
      uid: u, name: nick, folded: false, cards: cardsByUid[u],
      label: eff.effLabel || combo.label, baseLabel: combo.label, note: eff.effNote || '',
      delta: (st.awards[u] || 0) - (fp.committed || 0), won: !!st.awards[u]
    };
  });
  order.forEach(function (u) { if (st.awards[u]) upd['wallets.' + u] = Math.max(0, Math.round(((room.wallets && room.wallets[u]) || 0) + st.awards[u])); });
  upd['game.phase'] = 'result';
  upd['game.turnUid'] = '';
  upd['game.deadlineAt'] = 0;
  if (st.kind !== 'rematch') upd['game.pot'] = 0;
  upd['game.result'] = { handNo: g.handNo, kind: st.kind, winners: st.winners, pot: g.pot, rows: rows, reason: (st.res && st.res.reason) || '', at: now };
  upd['game.lastActor'] = ''; upd['game.lastAct'] = 'settle'; upd['game.lastPaid'] = 0;
  upd['game.lastActionAt'] = now;
  return st;
}

/* ── 트랜잭션 1: 다음 판/첫 판 시작 (방장·아무나) ── */
function beginHandTx(code) {
  var fs = fb.fs;
  return fs.runTransaction(fb.db, function (tx) {
    var ref = roomRef(code);
    return tx.get(ref).then(function (snap) {
      if (!snap.exists()) return { ok: false };
      var room = snap.data(), game = room.game;
      if (room.status !== 'playing') return { ok: false };
      if (room.order.length < neededPlayers(room)) return { ok: false };
      if (game && game.phase !== 'result') return { ok: false };
      var isRematch = !!(game && game.result && game.result.kind === 'rematch');
      var now = Date.now();
      var wallets = {};
      room.order.forEach(function (u) {
        var w = (room.wallets && room.wallets[u]) || 0;
        if (!isRematch) {
          if (w < ANTE) w += CHARGE_AMOUNT;
          w -= ANTE;
        }
        wallets[u] = Math.max(0, w);
      });
      var pot = isRematch ? (game.pot || 0) : ANTE * room.order.length;
      var players = {};
      room.order.forEach(function (u) {
        players[u] = { folded: false, allIn: wallets[u] <= 0, acted: false, bet: 0, committed: isRematch ? 0 : ANTE, peeled: 1 };
      });
      var newGame = {
        handNo: (game ? game.handNo : 0) + 1,
        cardCount: room.cardCount,
        phase: 'commit',
        commits: {}, seeds: {}, hashes: {}, revealed: {},
        pot: pot, currentBet: 0, round: 0,
        turnUid: '', turnSeq: (game ? game.turnSeq : 0) + 1,
        turnStartedAt: 0, deadlineAt: now + COMMIT_MS,
        players: players,
        lastActor: '', lastAct: 'new', lastPaid: 0, lastActionAt: now,
        result: null, startedAt: now
      };
      var upd = { updatedAt: now, game: newGame };
      room.order.forEach(function (u) { upd['wallets.' + u] = wallets[u]; });
      tx.update(ref, upd);
      return { ok: true };
    });
  }).catch(function (e) { console.warn('beginHandTx', fsErr(e)); return { ok: false }; });
}

/* ── 트랜잭션 2: 커밋 → 시드 → 해시 ── */
function writeCommitTx(code) {
  var fs = fb.fs;
  return fs.runTransaction(fb.db, function (tx) {
    var ref = roomRef(code);
    return tx.get(ref).then(function (snap) {
      if (!snap.exists()) return { ok: false };
      var room = snap.data(), g = room.game;
      if (!g || g.phase !== 'commit' || (g.commits && g.commits[state.uid])) return { ok: false, skip: true };
      ensureSecret(g.handNo);
      var now = Date.now();
      var upd = { updatedAt: now, 'game.turnSeq': g.turnSeq + 1 };
      upd['game.commits.' + state.uid] = online.secret.commit;
      upd['game.lastActor'] = state.uid; upd['game.lastAct'] = 'commit'; upd['game.lastPaid'] = 0;
      upd['game.lastActionAt'] = now;
      tx.update(ref, upd);
      return { ok: true };
    });
  }).catch(function (e) { console.warn('writeCommitTx', fsErr(e)); return { ok: false }; });
}
function writeSeedTx(code) {
  var fs = fb.fs;
  return fs.runTransaction(fb.db, function (tx) {
    var ref = roomRef(code);
    return tx.get(ref).then(function (snap) {
      if (!snap.exists()) return { ok: false };
      var room = snap.data(), g = room.game;
      if (!g || g.phase !== 'commit' || (g.seeds && g.seeds[state.uid])) return { ok: false, skip: true };
      if (!room.order.every(function (u) { return g.commits && g.commits[u]; })) return { ok: false };
      ensureSecret(g.handNo);
      var now = Date.now();
      var upd = { updatedAt: now, 'game.turnSeq': g.turnSeq + 1 };
      upd['game.seeds.' + state.uid] = online.secret.seed;
      upd['game.lastActionAt'] = now;
      tx.update(ref, upd);
      return { ok: true };
    });
  }).catch(function (e) { console.warn('writeSeedTx', fsErr(e)); return { ok: false }; });
}
function writeHashTx(code) {
  var fs = fb.fs;
  return fs.runTransaction(fb.db, function (tx) {
    var ref = roomRef(code);
    return tx.get(ref).then(function (snap) {
      if (!snap.exists()) return { ok: false };
      var room = snap.data(), g = room.game;
      if (!g || g.phase !== 'commit' || (g.hashes && g.hashes[state.uid])) return { ok: false, skip: true };
      if (!room.order.every(function (u) { return g.seeds && g.seeds[u]; })) return { ok: false };
      var hands = deriveOnlineHands(room);
      if (!hands || !hands[state.uid]) return { ok: false };
      var hash = handHashOf(hands[state.uid], g.seeds[state.uid]);
      var now = Date.now();
      var upd = { updatedAt: now, 'game.turnSeq': g.turnSeq + 1 };
      upd['game.hashes.' + state.uid] = hash;
      upd['game.seeds.' + state.uid] = g.seeds[state.uid];
      upd['game.lastActionAt'] = now;
      tx.update(ref, upd);
      return { ok: true };
    });
  }).catch(function (e) { console.warn('writeHashTx', fsErr(e)); return { ok: false }; });
}
function startBetTx(code) {
  var fs = fb.fs;
  return fs.runTransaction(fb.db, function (tx) {
    var ref = roomRef(code);
    return tx.get(ref).then(function (snap) {
      if (!snap.exists()) return { ok: false };
      var room = snap.data(), g = room.game;
      if (!g || g.phase !== 'commit') return { ok: false };
      if (!room.order.every(function (u) { return g.seeds && g.seeds[u]; })) return { ok: false };
      var adapter = roomToGame(room);
      var now = Date.now();
      var upd = { updatedAt: now, 'game.turnSeq': g.turnSeq + 1 };
      upd['game.phase'] = 'bet';
      upd['game.round'] = 0;
      upd['game.currentBet'] = 0;
      room.order.forEach(function (u) { upd['game.players.' + u + '.bet'] = 0; upd['game.players.' + u + '.acted'] = false; });
      upd['game.turnUid'] = firstActiveUid(room, adapter);
      upd['game.turnStartedAt'] = now;
      upd['game.deadlineAt'] = now + TURN_MS;
      upd['game.lastActor'] = ''; upd['game.lastAct'] = 'start'; upd['game.lastPaid'] = 0;
      upd['game.lastActionAt'] = now;
      tx.update(ref, upd);
      return { ok: true };
    });
  }).catch(function (e) { console.warn('startBetTx', fsErr(e)); return { ok: false }; });
}

/* ── 트랜잭션 3: 베팅 액션 (사람 or 자동 다이) ── */
function applyOnlineActionTx(code, actorUid, action, expectedSeq, isAuto) {
  var fs = fb.fs;
  return fs.runTransaction(fb.db, function (tx) {
    var ref = roomRef(code);
    return tx.get(ref).then(function (snap) {
      if (!snap.exists()) return { ok: false, err: 'missing' };
      var room = snap.data(), g = room.game;
      if (!g || g.phase !== 'bet' || g.turnUid !== actorUid) return { ok: false, err: 'turn' };
      if (expectedSeq && g.turnSeq !== expectedSeq) return { ok: false, err: 'seq' };
      var idx = room.order.indexOf(actorUid);
      if (idx < 0) return { ok: false, err: 'player' };
      var adapter = roomToGame(room);
      var res = applyBetAction(adapter, idx, action);
      if (!res.ok) return { ok: false, err: res.error };
      var now = Date.now();
      var upd = { updatedAt: now, 'game.turnSeq': g.turnSeq + 1, 'game.lastActor': actorUid, 'game.lastAct': isAuto ? 'auto' : action, 'game.lastPaid': res.paid || 0, 'game.lastActionAt': now };
      packAdapter(upd, room, adapter);
      upd['game.pot'] = adapter.pot;
      upd['game.currentBet'] = adapter.currentBet;
      var st = roundStatus(adapter);
      if (st.over) {
        var activeIdx = [];
        adapter.players.forEach(function (p, i) { if (!p.folded) activeIdx.push(i); });
        if (activeIdx.length <= 1) {
          var winIdx = activeIdx.length ? activeIdx[0] : null;
          var pot = adapter.pot;
          if (winIdx != null) adapter.players[winIdx].chips += pot;
          packAdapter(upd, room, adapter);
          upd['game.pot'] = 0;
          upd['game.phase'] = 'result';
          upd['game.turnUid'] = '';
          upd['game.deadlineAt'] = 0;
          upd['game.result'] = buildFoldResult(room, adapter, winIdx, pot);
          upd['game.lastAct'] = 'settle';
        } else {
          var refunded = refundUncalled(adapter);
          if (refunded > 0) { packAdapter(upd, room, adapter); upd['game.pot'] = adapter.pot; }
          if (g.round + 1 < room.cardCount) {
            upd['game.phase'] = 'peel';
            upd['game.turnUid'] = '';
            upd['game.deadlineAt'] = now + PEEL_MS;
            upd['game.lastAct'] = 'peel';
          } else {
            upd['game.phase'] = 'showdown';
            upd['game.turnUid'] = '';
            upd['game.deadlineAt'] = now + REVEAL_MS;
            upd['game.lastAct'] = 'showdown';
          }
        }
      } else {
        var nt = nextTurn(adapter, idx);
        upd['game.turnUid'] = nt === -1 ? actorUid : room.order[nt];
        upd['game.turnStartedAt'] = now;
        upd['game.deadlineAt'] = now + TURN_MS;
      }
      tx.update(ref, upd);
      return { ok: true, paid: res.paid };
    });
  }).catch(function (e) { console.warn('applyOnlineActionTx', fsErr(e)); return { ok: false, err: fsErr(e) }; });
}

/* ── 트랜잭션 4: 패 쪼기 ── */
function peelTx(code) {
  var fs = fb.fs;
  return fs.runTransaction(fb.db, function (tx) {
    var ref = roomRef(code);
    return tx.get(ref).then(function (snap) {
      if (!snap.exists()) return { ok: false };
      var room = snap.data(), g = room.game;
      if (!g || g.phase !== 'peel') return { ok: false, skip: true };
      var me = state.uid;
      if (!g.players[me] || g.players[me].folded) return { ok: false };
      var target = Math.min(room.cardCount, (g.round || 0) + 2);
      if ((g.players[me].peeled || 1) >= target) return { ok: false, skip: true };
      var now = Date.now();
      var upd = { updatedAt: now, 'game.turnSeq': g.turnSeq + 1 };
      upd['game.players.' + me + '.peeled'] = target;
      upd['game.lastActor'] = me; upd['game.lastAct'] = 'peel'; upd['game.lastPaid'] = 0;
      upd['game.lastActionAt'] = now;
      var active = room.order.filter(function (u) { return !g.players[u].folded; });
      var allPeeled = active.every(function (u) { return (u === me ? target : (g.players[u].peeled || 1)) >= target; });
      if (allPeeled) {
        var adapter = roomToGame(room);
        upd['game.lastActor'] = ''; upd['game.lastAct'] = 'start';
        upd['game.phase'] = 'bet';
        upd['game.round'] = (g.round || 0) + 1;
        upd['game.currentBet'] = 0;
        active.forEach(function (u) { upd['game.players.' + u + '.bet'] = 0; upd['game.players.' + u + '.acted'] = false; });
        upd['game.turnUid'] = firstActiveUid(room, adapter);
        upd['game.turnStartedAt'] = now;
        upd['game.deadlineAt'] = now + TURN_MS;
      }
      tx.update(ref, upd);
      return { ok: true };
    });
  }).catch(function (e) { console.warn('peelTx', fsErr(e)); return { ok: false }; });
}

/* ── 트랜잭션 5: 쇼다운 공개(리빌) + 정산 ── */
function revealTx(code) {
  var fs = fb.fs;
  return fs.runTransaction(fb.db, function (tx) {
    var ref = roomRef(code);
    return tx.get(ref).then(function (snap) {
      if (!snap.exists()) return { ok: false };
      var room = snap.data(), g = room.game;
      if (!g || g.phase !== 'showdown') return { ok: false, skip: true };
      var me = state.uid;
      if (!g.players[me] || g.players[me].folded) return { ok: false };
      if (g.revealed && g.revealed[me]) return { ok: false, skip: true };
      var hands = deriveOnlineHands(room);
      if (!hands || !hands[me]) return { ok: false };
      var cards = hands[me];
      var salt = g.seeds[me];
      var now = Date.now();
      var upd = { updatedAt: now, 'game.turnSeq': g.turnSeq + 1 };
      upd['game.revealed.' + me] = { cards: cards, salt: salt };
      upd['game.lastActor'] = me; upd['game.lastAct'] = 'reveal'; upd['game.lastPaid'] = 0;
      upd['game.lastActionAt'] = now;
      var revMap = {};
      room.order.forEach(function (u) { revMap[u] = u === me ? { cards: cards, salt: salt } : (g.revealed ? g.revealed[u] : null); });
      var active = room.order.filter(function (u) { return !g.players[u].folded; });
      var allRev = active.every(function (u) { return !!revMap[u]; });
      if (allRev) settleInto(room, g, revMap, upd, now);
      tx.update(ref, upd);
      return { ok: true };
    });
  }).catch(function (e) { console.warn('revealTx', fsErr(e)); return { ok: false }; });
}

/* ── 트랜잭션 6: 커밋/쪼기/오픈 단계 무응답 정리 (제한시간 경과 시) ── */
function stallTx(code) {
  var fs = fb.fs;
  return fs.runTransaction(fb.db, function (tx) {
    var ref = roomRef(code);
    return tx.get(ref).then(function (snap) {
      if (!snap.exists()) return { ok: false };
      var room = snap.data(), g = room.game;
      if (!g) return { ok: false };
      var phase = g.phase;
      if (phase !== 'commit' && phase !== 'peel' && phase !== 'showdown') return { ok: false };
      var now = Date.now();
      if (!g.deadlineAt || now < g.deadlineAt + 1500) return { ok: false };
      var adapter = roomToGame(room);
      if (phase === 'commit') {
        var missingC = room.order.filter(function (u) { return !(g.seeds && g.seeds[u]); });
        if (!missingC.length) {
          /* 시드는 다 모였는데 방장이 베팅 시작을 안 누른 경우 — 아무나 시작 */
          var upd0 = { updatedAt: now, 'game.turnSeq': g.turnSeq + 1 };
          upd0['game.phase'] = 'bet'; upd0['game.round'] = 0; upd0['game.currentBet'] = 0;
          upd0['game.turnUid'] = firstActiveUid(room, adapter);
          upd0['game.turnStartedAt'] = now; upd0['game.deadlineAt'] = now + TURN_MS;
          upd0['game.lastActor'] = ''; upd0['game.lastAct'] = 'start'; upd0['game.lastPaid'] = 0; upd0['game.lastActionAt'] = now;
          tx.update(ref, upd0);
          return { ok: true };
        }
        var updC = { updatedAt: now, 'game.turnSeq': g.turnSeq + 1 };
        missingC.forEach(function (u) { var i = room.order.indexOf(u); adapter.players[i].folded = true; });
        packAdapter(updC, room, adapter);
        updC['game.lastActionAt'] = now;
        var act1 = [];
        adapter.players.forEach(function (p, i) { if (!p.folded) act1.push(i); });
        if (act1.length <= 1) {
          var w1 = act1.length ? act1[0] : null;
          var pot1 = adapter.pot;
          if (w1 != null) adapter.players[w1].chips += pot1;
          packAdapter(updC, room, adapter);
          updC['game.pot'] = 0; updC['game.phase'] = 'result'; updC['game.turnUid'] = ''; updC['game.deadlineAt'] = 0;
          updC['game.result'] = buildFoldResult(room, adapter, w1, pot1);
          updC['game.lastAct'] = 'settle';
        } else {
          updC['game.phase'] = 'bet'; updC['game.round'] = 0; updC['game.currentBet'] = 0;
          updC['game.turnUid'] = firstActiveUid(room, adapter);
          updC['game.turnStartedAt'] = now; updC['game.deadlineAt'] = now + TURN_MS;
          updC['game.lastActor'] = ''; updC['game.lastAct'] = 'start'; updC['game.lastPaid'] = 0;
        }
        tx.update(ref, updC);
        return { ok: true };
      }
      if (phase === 'peel') {
        var target = (g.round || 0) + 2;
        var missingP = room.order.filter(function (u) { return !g.players[u].folded && (g.players[u].peeled || 1) < target; });
        if (!missingP.length) return { ok: false };
        var updP = { updatedAt: now, 'game.turnSeq': g.turnSeq + 1 };
        missingP.forEach(function (u) { var i = room.order.indexOf(u); adapter.players[i].folded = true; });
        packAdapter(updP, room, adapter);
        var act2 = [];
        adapter.players.forEach(function (p, i) { if (!p.folded) act2.push(i); });
        if (act2.length <= 1) {
          var w2 = act2.length ? act2[0] : null;
          var pot2 = adapter.pot;
          if (w2 != null) adapter.players[w2].chips += pot2;
          packAdapter(updP, room, adapter);
          updP['game.pot'] = 0; updP['game.phase'] = 'result'; updP['game.turnUid'] = ''; updP['game.deadlineAt'] = 0;
          updP['game.result'] = buildFoldResult(room, adapter, w2, pot2);
          updP['game.lastAct'] = 'settle';
        } else if (act2.every(function (i) { return adapter.players[i].peeled >= target; })) {
          updP['game.phase'] = 'bet'; updP['game.round'] = (g.round || 0) + 1; updP['game.currentBet'] = 0;
          act2.forEach(function (i) { updP['game.players.' + room.order[i] + '.bet'] = 0; updP['game.players.' + room.order[i] + '.acted'] = false; });
          updP['game.turnUid'] = firstActiveUid(room, adapter);
          updP['game.turnStartedAt'] = now; updP['game.deadlineAt'] = now + TURN_MS;
          updP['game.lastActor'] = ''; updP['game.lastAct'] = 'start'; updP['game.lastPaid'] = 0;
        } else {
          updP['game.deadlineAt'] = now + 15000;
        }
        tx.update(ref, updP);
        return { ok: true };
      }
      /* showdown */
      var missingR = room.order.filter(function (u) { return !g.players[u].folded && !(g.revealed && g.revealed[u]); });
      if (!missingR.length) return { ok: false };
      var updR = { updatedAt: now, 'game.turnSeq': g.turnSeq + 1 };
      missingR.forEach(function (u) { var i = room.order.indexOf(u); adapter.players[i].folded = true; });
      packAdapter(updR, room, adapter);
      var act3 = [];
      adapter.players.forEach(function (p, i) { if (!p.folded) act3.push(i); });
      if (act3.length <= 1) {
        var w3 = act3.length ? act3[0] : null;
        var pot3 = adapter.pot;
        if (w3 != null) adapter.players[w3].chips += pot3;
        packAdapter(updR, room, adapter);
        updR['game.pot'] = 0; updR['game.phase'] = 'result'; updR['game.turnUid'] = ''; updR['game.deadlineAt'] = 0;
        updR['game.result'] = buildFoldResult(room, adapter, w3, pot3);
        updR['game.lastAct'] = 'settle';
      } else {
        /* 남은 활동 참가자의 공개 패로 정산 */
        var g2 = { handNo: g.handNo, pot: g.pot, players: {} };
        room.order.forEach(function (u, i) {
          g2.players[u] = { folded: adapter.players[i].folded, committed: adapter.players[i].committed };
        });
        settleInto(room, g2, g.revealed || {}, updR, now);
      }
      tx.update(ref, updR);
      return { ok: true };
    });
  }).catch(function (e) { console.warn('stallTx', fsErr(e)); return { ok: false }; });
}

/* ── 스냅샷이 바뀔 때마다 각 클라이언트가 자기 몫의 다음 단계를 트랜잭션으로 진행 ── */
function guard(key, fn) {
  if (online.busy[key]) return;
  online.busy[key] = true;
  Promise.resolve().then(fn).catch(function (e) { console.warn('guard ' + key, e); }).then(function () {
    online.busy[key] = false;
  });
}
function stepOnline(room) {
  if (!room || room.code !== online.code || app.screen !== 'online') return;
  if (!room.players || !room.players[state.uid]) return;
  var fs = fb.fs, g = room.game, now = Date.now(), me = state.uid;
  if (room.status !== 'playing') return;
  if (!g) {
    if (room.hostUid === me) guard('begin', function () { return beginHandTx(room.code); });
    return;
  }
  if (g.phase === 'commit') {
    ensureSecret(g.handNo);
    if (!g.commits || !g.commits[me]) { guard('commit', function () { return writeCommitTx(room.code); }); return; }
    var allCommits = room.order.every(function (u) { return g.commits && g.commits[u]; });
    if (allCommits && (!g.seeds || !g.seeds[me])) { guard('seed', function () { return writeSeedTx(room.code); }); return; }
    var allSeeds = room.order.every(function (u) { return g.seeds && g.seeds[u]; });
    if (allSeeds) {
      deriveOnlineHands(room);
      if (online.seenHand !== g.handNo) { online.seenHand = g.handNo; online.startSeenAt = now; }
      if (!g.hashes || !g.hashes[me]) { guard('hash', function () { return writeHashTx(room.code); }); return; }
      var allHash = room.order.every(function (u) { return g.hashes && g.hashes[u]; });
      var overdue = now - online.startSeenAt > 6000;
      if ((allHash || overdue) && room.hostUid === me) guard('start', function () { return startBetTx(room.code); });
    }
    return;
  }
  if (g.phase === 'bet') {
    if (now > (g.deadlineAt || 0) + 900) {
      var actor = g.turnUid || '';
      if (actor) guard('autodie', function () { return applyOnlineActionTx(room.code, actor, 'die', g.turnSeq, true); });
    }
    return;
  }
  if (g.phase === 'peel') {
    if (now > (g.deadlineAt || 0) + 1500) guard('stall', function () { return stallTx(room.code); });
    return;
  }
  if (g.phase === 'showdown') {
    deriveOnlineHands(room);
    var myP = g.players && g.players[me];
    if (myP && !myP.folded && (!g.revealed || !g.revealed[me])) { guard('reveal', function () { return revealTx(room.code); }); return; }
    if (now > (g.deadlineAt || 0) + 1500) guard('stall', function () { return stallTx(room.code); });
    return;
  }
  if (g.phase === 'result') onOnlineResult(room);
}
/* 활성 탭 복귀 보완: 백그라운드 탭은 타이머가 지연되므로, 화면이 다시 보이자마자 방장 진행을 즉시 재개한다. */
try {
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    if (app.screen === 'online' && online.room) stepOnline(online.room);
  });
  window.addEventListener('pageshow', function () {
    if (!document.hidden && app.screen === 'online' && online.room) stepOnline(online.room);
  });
} catch (e) {}

/* 결과 화면으로 넘어온 온라인 한 판: 랭킹 등록(1회) + 전 유저 두뇌 누적(1회) + 전적 갱신 */
function onOnlineResult(room) {
  var g = room.game, res = g && g.result;
  if (!res) return;
  var key = room.code + '#' + g.handNo;
  if (online.attached[key]) return;
  online.attached[key] = true;
  var me = state.uid;
  var st = (online.stat && online.stat.handNo === g.handNo) ? online.stat : { dec: 0, agg: 0 };
  var cards = (online.hands && online.hands[me]) || [];
  var meRow = (res.rows || []).filter(function (r) { return r.uid === me; })[0];
  if (!cards.length && meRow && meRow.cards) cards = meRow.cards;
  var tier = 'bluffTier';
  try { if (cards && cards.length) tier = comboBrainTier(selectBest(cards).combo); } catch (e) {}
  noteHandToBrain(tier, st.agg, st.dec);
  var won = (res.kind === 'win' || res.kind === 'split') && (res.winners || []).indexOf(me) !== -1;
  if (res.kind === 'rematch') { state.rematches += 1; writeLS(KEYS.rematches, state.rematches); Sound.rematch(); }
  else if (won) { state.wins += 1; writeLS(KEYS.wins, state.wins); Sound.win(); }
  else { state.losses += 1; writeLS(KEYS.losses, state.losses); Sound.lose(); }
  if (room.wallets && typeof room.wallets[me] === 'number') {
    state.balance = Math.max(0, room.wallets[me]);
    saveBalance();
  }
  render();
  attachResultLeaderboard(key, res);
}

/* ── 랭킹(playground_records/seotda/scores) 자동 등록 ── */
function attachResultLeaderboard(key, result) {
  var el = document.getElementById('sdResAttach');
  if (!el) return;
  if (!window.PGLeaderboard || typeof window.PGLeaderboard.attach !== 'function') {
    if (!key) return;
    lbAttached[key + ':retry'] = (lbAttached[key + ':retry'] || 0) + 1;
    if (lbAttached[key + ':retry'] < 40) setTimeout(function () { attachResultLeaderboard(key, result); }, 250);
    return;
  }
  if (lbAttached[key]) return;
  lbAttached[key] = true;
  el.innerHTML = '';
  var detail = '';
  try {
    if (result.kind === 'fold') {
      var wonFold = (result.winners || []).indexOf(state.uid) !== -1 || (result.winners || []).indexOf(0) !== -1;
      detail = wonFold ? '다이 승리' : '다이';
    } else if (result.kind === 'rematch') {
      detail = '재경기';
    } else {
      var row = (result.rows || []).filter(function (r) { return r.uid === state.uid || r.uid === 'me' || r.id === 0; })[0];
      detail = row ? String(row.label || '') : '';
      var won = (result.kind === 'win' || result.kind === 'split') && ((result.winners || []).indexOf(state.uid) !== -1 || (result.winners || []).indexOf(0) !== -1);
      if (won) detail = '승리 · ' + detail;
    }
  } catch (e) {}
  detail = Array.from(String(detail || '')).slice(0, 40).join('');
  var val = Math.max(0, Math.min(100000, Math.round(state.balance)));
  try { window.PGLeaderboard.attach(el, 'seotda', val, detail); } catch (e) { console.warn('lb attach failed', e); }
}


/* ===== UX 문구 (data/seotda-ux.js · 6개국어) ===== */
function UX(section, path, vars) {
  var data = window.PG_SEOTDA_UX || {};
  var lang = curLang();
  function pick(lg) {
    var sec = data[section] && data[section][lg];
    if (!sec) return null;
    var parts = String(path).split('.');
    var cur = sec;
    for (var i = 0; i < parts.length; i++) { if (cur == null) return null; cur = cur[parts[i]]; }
    return cur;
  }
  var v = pick(lang);
  if (v == null) v = pick('ko');
  if (typeof v !== 'string') return v;
  if (vars) Object.keys(vars).forEach(function (k) { v = v.split('{' + k + '}').join(String(vars[k])); });
  return v;
}
function brainLevelIndex(total) {
  total = total || 0;
  if (total >= 150) return 5;
  if (total >= 75) return 4;
  if (total >= 30) return 3;
  if (total >= 10) return 2;
  return 1;
}

/* ===== 앱 화면 상태 ===== */
var app = { screen: 'menu', previewCard: null, resKey: '', toastTimer: null, peelBound: null };
function $(id) { return document.getElementById(id); }

function toast(msg) {
  var t = $('sdToast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'sdToast';
    t.className = 'sd-toast';
    t.setAttribute('role', 'status');
    root.appendChild(t);
  }
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(app.toastTimer);
  app.toastTimer = setTimeout(function () { t.hidden = true; }, 3200);
}

/* ===== DOM 골격 ===== */
function buildDom() {
  root.innerHTML = '' +
  '<div class="shell">' +
    '<div class="topbar">' +
      '<div class="brand"><span class="brand-mark" aria-hidden="true"></span><div class="sd-h">실시간 온라인 섯다</div></div>' +
      '<span class="chips-pill" id="sdBalPill"><span class="coin" aria-hidden="true"></span><span id="sdBal">5,000칩</span></span>' +
      '<button class="tb-btn sd-nick" id="sdNickBtn" type="button" aria-label="닉네임 변경"><span class="sd-nick-txt">플레이어</span></button>' +
      '<button class="tb-btn" id="sdJokboBtn" type="button">족보표</button>' +
      '<button class="tb-btn" id="sdMuteBtn" type="button" aria-pressed="false">소리 켜짐</button>' +
      '<button class="ai-pill" id="sdBrainBtn" type="button" aria-live="polite">AI Lv.1 · 전 유저 학습 연결 중</button>' +
    '</div>' +

    '<section id="sdMenu" class="sd-menu" aria-label="게임 모드">' +
      '<div class="sd-panel">' +
        '<p class="panel-kicker">PLAY MODE</p>' +
        '<h3 class="panel-title">누구와 겨룰까요?</h3>' +
        '<p class="panel-sub" id="sdMenuIntro"></p>' +
        '<div class="seg-block"><div class="seg-label">패 방식</div>' +
          '<div class="seg" id="sdSegCard" role="group" aria-label="패 방식">' +
            '<button class="seg-btn" type="button" data-cm="2">2장 섯다</button>' +
            '<button class="seg-btn" type="button" data-cm="3">3장 섯다</button>' +
          '</div></div>' +
        '<div class="seg-block"><div class="seg-label">인원</div>' +
          '<div class="seg" id="sdSegSeats" role="group" aria-label="인원">' +
            '<button class="seg-btn" type="button" data-seats="2">1:1 대전</button>' +
            '<button class="seg-btn" type="button" data-seats="3">3인전</button>' +
          '</div></div>' +
        '<div class="mode-grid">' +
          '<button class="mode-card primary" id="sdQuickBtn" type="button"><b>실시간 매칭</b><span id="sdQuickD"></span></button>' +
          '<button class="mode-card" id="sdCreateBtn" type="button"><b>방 만들기</b><span id="sdCreateD"></span></button>' +
          '<div class="mode-card join">' +
            '<label for="sdJoinCode"><b>방 참여</b><span id="sdJoinD"></span></label>' +
            '<div class="sd-join-row"><input id="sdJoinCode" type="text" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="6자리 코드 입력" aria-label="입장 코드">' +
            '<button class="cta sm" id="sdJoinBtn" type="button">입장하기</button></div>' +
          '</div>' +
          '<button class="mode-card" id="sdAiBtn" type="button"><b>AI 대전</b><span id="sdAiD"></span></button>' +
        '</div>' +
        '<p class="panel-meta" id="sdMenuMeta"></p>' +
        '<p class="panel-stats" id="sdMenuStats"></p>' +
        '<button class="cta charge" id="sdChargeBtn" type="button" hidden>무료 충전 +2,000칩</button>' +
      '</div>' +
    '</section>' +

    '<section id="sdQueue" class="sd-queue" hidden aria-live="polite">' +
      '<div class="sd-panel sd-queue-panel">' +
        '<p class="panel-kicker" id="sdQueueKicker">LIVE MATCH</p>' +
        '<h3 class="panel-title" id="sdQueueTitle">상대를 찾는 중입니다</h3>' +
        '<p class="panel-sub" id="sdQueueSub"></p>' +
        '<div class="sd-code" id="sdQueueCode" hidden>' +
          '<span id="sdQueueCodeLbl">입장 코드</span>' +
          '<strong id="sdQueueCodeVal">ABC234</strong>' +
          '<button class="ghost sm" id="sdCopyCode" type="button">코드 복사</button>' +
        '</div>' +
        '<p class="panel-stats" id="sdQueueInfo"></p>' +
        '<div class="sd-dots" aria-hidden="true"><i></i><i></i><i></i></div>' +
        '<div class="sd-queue-btns">' +
          '<button class="cta" id="sdQueueAiBtn" type="button">AI 대전으로 시작</button>' +
          '<button class="ghost" id="sdQueueCancelBtn" type="button">취소</button>' +
        '</div>' +
        '<p class="panel-stats" id="sdQueueNote"></p>' +
      '</div>' +
    '</section>' +

    '<section id="sdTableWrap" hidden>' +
      '<div class="table" id="sdTable">' +
        '<div class="sd-roomchip" id="sdRoomChip" hidden></div>' +
        '<div class="seats" id="sdSeats" aria-label="상대 좌석"></div>' +
        '<div class="center" aria-label="판돈">' +
          '<div class="pot"><span class="pot-chips" aria-hidden="true"><i></i><i></i><i></i></span>' +
          '<span class="pot-label">판돈</span><span class="pot-amt" id="sdPot">0<small>칩</small></span></div>' +
          '<div class="round-line" id="sdRoundLine"></div>' +
          '<div class="sd-timer" id="sdTimer" hidden><span class="sd-timer-bar" id="sdTimerBar"></span></div>' +
        '</div>' +
        '<div class="me" aria-label="내 패">' +
          '<div class="me-cards" id="sdMyCards"></div>' +
          '<div class="hand-tag" id="sdHandTag"></div>' +
        '</div>' +
        '<div class="ticker" id="sdTicker" aria-live="polite"></div>' +
        '<div class="actions" id="sdActions" role="group" aria-label="베팅">' +
          '<button class="act" type="button" data-act="check"><span>체크</span><small id="sdSub-check">—</small></button>' +
          '<button class="act call" type="button" data-act="call"><span>콜</span><small id="sdSub-call">—</small></button>' +
          '<button class="act" type="button" data-act="ping"><span>삥</span><small id="sdSub-ping">—</small></button>' +
          '<button class="act" type="button" data-act="tdadang"><span>따당</span><small id="sdSub-tdadang">—</small></button>' +
          '<button class="act" type="button" data-act="quarter"><span>쿼터</span><small id="sdSub-quarter">—</small></button>' +
          '<button class="act" type="button" data-act="half"><span>하프</span><small id="sdSub-half">—</small></button>' +
          '<button class="act die" type="button" data-act="die"><span>다이</span><small id="sdSub-die">—</small></button>' +
        '</div>' +
      '</div>' +
      '<div class="sd-table-foot">' +
        '<span class="panel-stats" id="sdTableInfo"></span>' +
        '<button class="tb-btn" id="sdLeaveBtn" type="button">나가기</button>' +
      '</div>' +
      '<div class="overlay" id="sdOverlayResult" hidden>' +
        '<div class="panel" role="region" aria-label="판 결과">' +
          '<h2 class="res-title" id="sdResTitle">승리!</h2>' +
          '<p class="res-amount" id="sdResAmount">+0칩</p>' +
          '<div class="res-rows" id="sdResRows"></div>' +
          '<p class="res-note" id="sdResNote"></p>' +
          '<div class="res-btns">' +
            '<button class="cta" id="sdNextBtn" type="button">다음 판</button>' +
            '<button class="ghost" id="sdMenuBtn" type="button">로비로</button>' +
          '</div>' +
          '<div class="sd-res-attach" id="sdResAttach"></div>' +
        '</div>' +
      '</div>' +
    '</section>' +
  '</div>' +

  '<div class="backdrop" id="sdSheetJokbo" hidden>' +
    '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sdJokboTitle">' +
      '<div class="sheet-head"><h2 id="sdJokboTitle">섯다 족보표</h2>' +
      '<button class="ghost" type="button" data-sdclose="sdSheetJokbo">닫기</button></div>' +
      '<div class="sheet-body" id="sdJokboBody"></div>' +
    '</div>' +
  '</div>' +

  '<div class="backdrop" id="sdSheetBrain" hidden>' +
    '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sdBrainTitle">' +
      '<div class="sheet-head"><h2 id="sdBrainTitle">AI 학습 현황</h2>' +
      '<button class="ghost" type="button" data-sdclose="sdSheetBrain">닫기</button></div>' +
      '<div class="sheet-body" id="sdBrainBody"></div>' +
    '</div>' +
  '</div>' +

  '<div class="backdrop" id="sdSheetNick" hidden>' +
    '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sdNickTitle">' +
      '<div class="sheet-head"><h2 id="sdNickTitle">닉네임 바꾸기</h2>' +
      '<button class="ghost" type="button" data-sdclose="sdSheetNick">닫기</button></div>' +
      '<div class="sheet-body">' +
        '<label class="field-label" for="sdNickInput">기록 보드와 대전에 표시할 닉네임 (1~12자)</label>' +
        '<input class="text-input" id="sdNickInput" type="text" maxlength="12" autocomplete="off" enterkeyhint="done" placeholder="예: 섯다꾼">' +
        '<p class="field-err" id="sdNickErr"></p>' +
        '<div class="sheet-actions">' +
          '<button class="ghost" id="sdNickCancelBtn" type="button" data-sdclose="sdSheetNick">취소</button>' +
          '<button class="cta" id="sdNickSave" type="button">저장</button>' +
        '</div>' +
      '</div>' +
    '</div>' +
  '</div>';
}

/* ===== 상단 바 ===== */
function renderTop() {
  $('sdBal').textContent = fmt(state.balance) + T('칩');
  var nickTxt = $('sdNickBtn').querySelector('.sd-nick-txt');
  if (nickTxt) nickTxt.textContent = state.nickname; else $('sdNickBtn').textContent = state.nickname;
  $('sdJokboBtn').textContent = T('족보표');
  $('sdLeaveBtn').textContent = T('나가기');
  $('sdNickCancelBtn').textContent = T('취소');
  $('sdNickSave').textContent = T('저장');
  $('sdMuteBtn').textContent = state.muted ? T('소리 꺼짐') : T('소리 켜짐');
  $('sdMuteBtn').setAttribute('aria-pressed', state.muted ? 'true' : 'false');
  var prof = brainProfile();
  if (prof.ok) {
    $('sdBrainBtn').textContent = TF('전 유저 {n}판 학습 완료 · AI Lv.{lv}', { n: fmt(prof.totalHands), lv: brainLevelIndex(prof.totalHands) });
  } else {
    $('sdBrainBtn').textContent = T('AI Lv.1 · 전 유저 학습 연결 중');
  }
}

/* ===== 메뉴 ===== */
function renderMenu() {
  var s = settingsFromState();
  document.querySelectorAll('#sdSegCard .seg-btn').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-cm') === state.cardMode); });
  document.querySelectorAll('#sdSegSeats .seg-btn').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-seats') === state.seats); });
  $('sdMenuIntro').textContent = UX('lobby', 'intro') || '';
  $('sdQuickBtn').querySelector('b').textContent = UX('lobby', 'matchmaking');
  $('sdQuickD').textContent = UX('lobby', 'matchmaking_desc');
  $('sdCreateBtn').querySelector('b').textContent = UX('lobby', 'create_room');
  $('sdCreateD').textContent = UX('lobby', 'create_room_desc');
  $('sdAiBtn').querySelector('b').textContent = UX('lobby', 'vs_ai');
  $('sdAiD').textContent = UX('lobby', 'vs_ai_desc');
  $('sdJoinD').textContent = UX('lobby', 'join_room_desc');
  $('sdJoinCode').placeholder = UX('lobby', 'code_input_placeholder');
  $('sdJoinBtn').textContent = UX('lobby', 'join_submit');
  var cardName = s.cardCount === 3 ? UX('modes', 'card_modes.card_3.name') : UX('modes', 'card_modes.card_2.name');
  var playerName = s.seats === 3 ? UX('modes', 'player_modes.players_3.name') : UX('modes', 'player_modes.players_2.name');
  $('sdMenuMeta').innerHTML = T('선택한 모드') + ' · <b>' + esc(cardName) + ' · ' + esc(playerName) + '</b><br>' + T('기본 판돈') + ' <b>' + fmt(RULES.ante) + T('칩') + '</b> · ' + T('보유 칩') + ' <b>' + fmt(state.balance) + T('칩') + '</b>';
  $('sdMenuStats').textContent = TF('전적 {w}승 {l}패 · 재경기 {r}회', { w: state.wins, l: state.losses, r: state.rematches });
  var canPlay = state.balance >= RULES.ante;
  $('sdChargeBtn').hidden = canPlay;
}

/* ===== 대기 화면 ===== */
function renderQueue() {
  var isRoom = queue.kind === 'room';
  var mode = queue.mode === '3p' ? '3p' : '1v1';
  var cardCount = state.cardMode === '3' ? 3 : 2;
  var s = settingsFromState();
  if (isRoom) {
    $('sdQueueKicker').textContent = 'PRIVATE ROOM';
    $('sdQueueTitle').textContent = UX('room', 'title') || '대기방';
    $('sdQueueSub').textContent = UX('room', 'code_desc') || '';
    $('sdQueueCode').hidden = false;
    $('sdQueueCodeLbl').textContent = UX('room', 'code_label');
    $('sdQueueCodeVal').textContent = queue.code;
    $('sdCopyCode').textContent = UX('room', 'copy_code');
    var total = mode === '3p' ? 3 : 2;
    var joined = (online.room && online.room.order) ? online.room.order.length : 1;
    $('sdQueueInfo').textContent = UX('room', 'players_count', { joined: joined, total: total }) + ' · ' + UX('room', 'invite_text', { host: state.nickname, code: queue.code });
    $('sdQueueAiBtn').textContent = UX('matching', 'switch_to_ai');
    $('sdQueueCancelBtn').textContent = UX('room', 'leave_room');
    $('sdQueueNote').textContent = T('방은 열어 둔 채 AI 대전으로 먼저 연습할 수 있습니다. 다른 참가자가 입장하면 바로 온라인 대전으로 바뀝니다.');
  } else {
    $('sdQueueKicker').textContent = 'LIVE MATCHMAKING';
    $('sdQueueTitle').textContent = UX('matching', 'searching') || '상대를 찾는 중입니다';
    $('sdQueueSub').textContent = UX('matching', 'searching_desc') || '';
    $('sdQueueCode').hidden = true;
    var secs = Math.max(0, Math.floor((Date.now() - queue.startedAt) / 1000));
    var mm = String(Math.floor(secs / 60)).padStart(2, '0') + ':' + String(secs % 60).padStart(2, '0');
    var cardName = cardCount === 3 ? UX('modes', 'card_modes.card_3.name') : UX('modes', 'card_modes.card_2.name');
    var playerName = mode === '3p' ? UX('modes', 'player_modes.players_3.name') : UX('modes', 'player_modes.players_2.name');
    $('sdQueueInfo').textContent = UX('matching', 'elapsed', { time: mm }) + ' · ' + UX('matching', 'mode_line', { card_mode: cardName, players: playerName });
    $('sdQueueAiBtn').textContent = UX('matching', 'switch_to_ai');
    $('sdQueueCancelBtn').textContent = UX('matching', 'cancel');
    $('sdQueueNote').textContent = UX('matching', 'queue_notice') || '';
  }
}

/* ===== 테이블 뷰모델 ===== */
function localUidOf(p) { return p.id === 0 ? 'me' : ('ai' + p.id); }
function tCombo(s) {
  if (!s) return '';
  return String(s).split(' · ').map(function (part) {
    var tr = T(part);
    if (tr !== part) return tr;
    var m;
    if ((m = part.match(/^(\d+)월 \+ (\d+)월$/))) return TF('{a}월 + {b}월', { a: m[1], b: m[2] });
    if ((m = part.match(/^(\d+)월 \+ (\d+)월 · (\d+)끗$/))) return TF('{a}월 + {b}월 · {k}끗', { a: m[1], b: m[2], k: m[3] });
    if ((m = part.match(/^(\d+)월 땡$/))) return TF('{a}월 땡', { a: m[1] });
    if (/ 승리$/.test(part)) { var wl = T(part.slice(0, -3)); return curLang() === 'ja' ? wl + T('승리') : wl + ' ' + T('승리'); }
    return part;
  }).join(' · ');
}
function buildVmAi() {
  var g = G;
  var cc = g.settings.cardCount;
  var inShow = g.phase === 'showdown' || g.phase === 'result';
  var players = [];
  for (var i = 0; i < g.players.length; i++) {
    var p = g.players[i];
    var isMe = p.id === 0;
    var revealedN;
    if (isMe) revealedN = g.userRevealed;
    else revealedN = Math.min(g.dealt, cc);
    var showFaces = isMe ? true : (inShow && p.shown && !p.folded);
    players.push({
      key: isMe ? 'me' : 'ai' + p.id, name: isMe ? T('나') : T(p.name), isMe: isMe, isAI: p.isAI,
      tag: p.style && AI_STYLES[p.style] ? T(AI_STYLES[p.style].label) : '',
      chips: p.chips, folded: p.folded, allIn: p.allIn, acted: p.acted, bet: p.bet,
      cards: p.cards, revealedN: revealedN, showFaces: showFaces, anim: !!p._anim,
      isTurn: g.phase === 'bet' && g.turn === p.id
    });
    if (p.isAI && inShow && p._anim) p._anim = false;
  }
  var me = players[0];
  var info = (g.phase === 'bet' || g.phase === 'wait' || g.phase === 'peel') && g.players.length ? betOptions(g, 0) : null;
  return {
    mode: 'ai', cardCount: cc, phase: g.phase, round: g.round, pot: g.pot, currentBet: g.currentBet,
    players: players, me: me, opps: players.slice(1),
    myTurn: g.phase === 'bet' && g.turn === 0,
    opts: info ? info.opts : null, toCall: info ? info.toCall : 0,
    ticker: T(g.lastAction || ''), timer: null,
    canPeel: g.phase === 'peel' && !g.players[0].folded && g.userRevealed < g.dealt,
    roomCode: '', isOnline: false
  };
}
function buildVmOnline() {
  var room = online.room, g = room && room.game, myUid = state.uid;
  if (!room) return null;
  var cc = room.cardCount;
  if (!g) {
    return { mode: 'online', cardCount: cc, phase: 'wait', round: 0, pot: 0, currentBet: 0, players: [], me: null, opps: [], myTurn: false, opts: null, toCall: 0, ticker: TF('{n}명 중 {m}명 입장 — 곧 시작합니다', { n: neededPlayers(room), m: room.order.length }), timer: null, canPeel: false, roomCode: room.code, isOnline: true };
  }
  var hands = online.hands || {};
  var players = [];
  for (var i = 0; i < room.order.length; i++) {
    var uid = room.order[i];
    var gp = g.players[uid] || { folded: false, allIn: false, acted: false, bet: 0, peeled: 1 };
    var isMe = uid === myUid;
    var nick = (room.players[uid] && room.players[uid].nick) || '플레이어';
    var cards = hands[uid] || (isMe && online.myHand) || [];
    var rev = null;
    if (g.revealed && g.revealed[uid]) rev = g.revealed[uid].cards;
    var resRow = (g.result && g.result.rows) ? g.result.rows.filter(function (r) { return r.uid === uid; })[0] : null;
    var showFaces = isMe ? true : !!(rev || (resRow && !resRow.folded && resRow.cards));
    var revealedN;
    if (isMe) revealedN = Math.min(cc, gp.peeled || 0);
    else if (showFaces) revealedN = cc;
    else revealedN = 0;
    players.push({
      key: uid, name: isMe ? (T('나') + ' · ' + nick) : nick, shortName: nick, isMe: isMe, isAI: false,
      tag: uid === room.hostUid ? T('방장') : '',
      chips: (room.wallets && room.wallets[uid]) || 0,
      folded: !!gp.folded, allIn: !!gp.allIn, acted: !!gp.acted, bet: gp.bet || 0,
      cards: (rev && !isMe) ? rev : cards,
      revealedN: revealedN, showFaces: showFaces, anim: false,
      isTurn: g.phase === 'bet' && g.turnUid === uid, peeled: gp.peeled || 1
    });
  }
  var meIdx = room.order.indexOf(myUid);
  var me = players[meIdx] || null;
  var opps = players.filter(function (p) { return !p.isMe; });
  var adapter = roomToGame(room);
  var info = null;
  if (g.phase === 'bet' && meIdx >= 0) info = betOptions(adapter, meIdx);
  return {
    mode: 'online', cardCount: cc, phase: g.phase, round: g.round || 0, pot: g.pot || 0, currentBet: g.currentBet || 0,
    players: players, me: me, opps: opps,
    myTurn: g.phase === 'bet' && g.turnUid === myUid,
    opts: info ? info.opts : null, toCall: info ? info.toCall : 0,
    ticker: onlineTicker(room), timer: { active: g.phase === 'bet' && !!g.turnUid, deadlineAt: g.deadlineAt || 0, turnUid: g.turnUid || '' },
    canPeel: g.phase === 'peel' && me && !me.folded && (me.peeled || 1) < Math.min(cc, (g.round || 0) + 2),
    roomCode: room.code, isOnline: true, hostUid: room.hostUid
  };
}
function onlineTicker(room) {
  var g = room && room.game;
  if (!g) return '';
  var act = g.lastAct || '';
  var who = g.lastActor === state.uid ? T('나') : ((room.players[g.lastActor] && room.players[g.lastActor].nick) || '');
  var paid = g.lastPaid || 0;
  if (act === 'check') return who + ': ' + T('체크');
  if (act === 'die') return who + ': ' + T('다이');
  if (act === 'auto') return TF('{name}님이 응답이 없어 자동 다이', { name: g.lastActor === state.uid ? T('나') : who });
  if (act === 'call') return who + ': ' + TF('콜 {n}칩', { n: fmt(paid) });
  if (act === 'ping') return who + ': ' + TF('삥 {n}칩', { n: fmt(paid) });
  if (act === 'tdadang') return who + ': ' + TF('따당 {n}칩', { n: fmt(paid) });
  if (act === 'quarter') return who + ': ' + TF('쿼터 {n}칩', { n: fmt(paid) });
  if (act === 'half') return who + ': ' + TF('하프 {n}칩', { n: fmt(paid) });
  if (act === 'start') return TF('{n}차 베팅 시작', { n: (g.round || 0) + 1 });
  if (act === 'peel') return TF('{n}차 베팅 — 패 쪼기', { n: (g.round || 0) + 1 });
  if (act === 'showdown') return T('오픈! 족보를 판정합니다');
  if (act === 'settle') return T('정산 완료');
  if (act === 'new') return T('새 판을 준비하고 있습니다');
  return '';
}

/* ===== 테이블 렌더 ===== */
function seatStatusText(p, vm) {
  if (p.folded) return T('다이');
  if (vm.phase === 'showdown' || vm.phase === 'result') {
    if (p.showFaces && p.cards && p.cards.length >= 2) {
      var sel = selectBest(p.cards);
      return '<strong>' + esc(tCombo(sel.combo.label)) + '</strong>';
    }
    return vm.phase === 'showdown' ? T('오픈 중…') : '';
  }
  if (vm.phase === 'peel') return p.peeled >= (vm.round + 2) ? T('패를 쪼았습니다') : T('패를 기다리는 중');
  if (vm.phase === 'bet' || vm.phase === 'wait') {
    if (vm.phase === 'bet' && p.isTurn) return T('고민 중…');
    if (p.allIn) return T('올인');
    if (p.bet > 0) return '<strong>' + fmt(p.bet) + T('칩') + '</strong> ' + T('베팅');
    if (p.acted) return T('체크');
    return '';
  }
  return '';
}
function renderTable() {
  var vm = app.screen === 'ai' ? buildVmAi() : buildVmOnline();
  if (!vm) return;
  app.vm = vm;
  var inShow = vm.phase === 'showdown' || vm.phase === 'result';

  /* 방 코드 칩 */
  var chip = $('sdRoomChip');
  if (vm.isOnline) {
    chip.hidden = false;
    chip.textContent = TF('방 코드 {code}', { code: vm.roomCode });
  } else {
    chip.hidden = true;
  }

  /* 좌석 */
  var seatHtml = vm.opps.map(function (p) {
    var cardsHtml = '';
    for (var i = 0; i < vm.cardCount; i++) {
      if (i < p.revealedN) {
        var sel = (p.cards.length >= 2) ? selectBest(p.cards) : null;
        var cls = 'card';
        if (p.anim) cls += ' revealed';
        if (vm.cardCount === 3 && sel && vm.phase !== 'peel' && p.revealedN >= 3) cls += sel.pair.indexOf(i) !== -1 ? ' best' : ' unused';
        cardsHtml += '<div class="' + cls + '">' + (p.showFaces && p.cards[i] ? cardSVG(p.cards[i]) : CARD_BACK_SVG) + '</div>';
      } else if (i < (vm.phase === 'commit' ? 0 : vm.cardCount) && vm.phase !== 'commit') {
        cardsHtml += '<div class="card back">' + CARD_BACK_SVG + '</div>';
      } else {
        cardsHtml += '<div class="card slot" aria-hidden="true"></div>';
      }
    }
    var status = seatStatusText(p, vm);
    var cls2 = 'seat' + (p.isTurn ? ' turn' : '') + (p.folded ? ' folded' : '');
    return '<div class="' + cls2 + '">' +
      '<div class="seat-head"><span class="seat-name">' + esc(p.name) + '</span>' +
      (p.tag ? '<span class="seat-tag">' + esc(p.tag) + '</span>' : '') +
      '<span class="seat-chips">' + fmt(p.chips) + T('칩') + '</span></div>' +
      '<div class="seat-cards">' + cardsHtml + '</div>' +
      '<div class="seat-status">' + status + '</div>' +
      '</div>';
  }).join('');
  $('sdSeats').innerHTML = seatHtml;

  /* 가운데 */
  var shownPot = (vm.phase === 'result' && app.resultPot != null) ? app.resultPot : vm.pot;
  $('sdPot').innerHTML = fmt(shownPot) + '<small>' + T('칩') + '</small>';
  var line = $('sdRoundLine');
  if (vm.phase === 'commit' || vm.phase === 'wait') {
    line.innerHTML = '<b>' + esc(T('패 준비')) + '</b> · ' + esc(T('커밋-리빌 시드로 공정하게 패를 섞고 있습니다')) + '…';
  } else if (vm.phase === 'bet') {
    if (vm.myTurn) {
      line.innerHTML = '<b>' + TF('{n}차 베팅', { n: vm.round + 1 }) + '</b> · ' + (vm.toCall > 0 ? TF('콜 {n}칩', { n: fmt(vm.toCall) }) : T('베팅 없음'));
    } else {
      var t = vm.players.filter(function (x) { return x.isTurn; })[0];
      line.innerHTML = '<b>' + esc(TF('{n}차 베팅', { n: vm.round + 1 })) + '</b> · ' + esc(t ? t.name + ' ' + T('차례…') : '…');
    }
  } else if (vm.phase === 'peel') {
    line.innerHTML = '<b>' + esc(T('패 쪼기')) + '</b> · ' + esc(T('카드를 탭하거나 밀어서 젖히세요'));
  } else if (vm.phase === 'showdown') {
    line.innerHTML = '<b>' + esc(T('오픈!')) + '</b> ' + esc(T('족보를 판정합니다'));
  } else if (vm.phase === 'result') {
    var rk = app.resKeyKind;
    line.innerHTML = rk === 'rematch' ? '<b>' + esc(T('재경기')) + '</b>' : esc(T('정산 완료'));
  }
  /* 타이머 */
  var tm = $('sdTimer');
  if (vm.timer && vm.timer.active) {
    tm.hidden = false;
    var rem = Math.max(0, vm.timer.deadlineAt - Date.now());
    var pct = Math.max(0, Math.min(100, rem / TURN_MS * 100));
    $('sdTimerBar').style.width = pct.toFixed(1) + '%';
    tm.classList.toggle('low', rem < 8000);
  } else {
    tm.hidden = true;
  }

  /* 내 패 */
  var box = $('sdMyCards');
  var tag = $('sdHandTag');
  var me = vm.me;
  if (!me) { box.innerHTML = ''; tag.textContent = ''; return; }
  var myVisN = Math.min(vm.cardCount, me.revealedN || 0);
  var revealed = me.cards.slice(0, myVisN);
  var bestSel = revealed.length >= 2 ? selectBest(revealed) : null;
  var bestPair = bestSel ? bestSel.pair : null;
  var tagText = '';
  if (bestSel) {
    if (vm.cardCount === 3 && myVisN >= 3 && app.previewCard != null) {
      var pi = app.previewCard;
      var others = [0, 1, 2].filter(function (k) { return k !== pi; });
      var best = null;
      for (var oi = 0; oi < others.length; oi++) {
        var kk = others[oi];
        if (!revealed[kk] || !revealed[pi]) continue;
        var cmb = evaluateCombo(revealed[pi], revealed[kk]);
        if (!best || potentialScore(cmb) > potentialScore(best.combo)) best = { other: kk, combo: cmb };
      }
      if (best) bestPair = [pi, best.other];
      tagText = TF('미리보기 {label} ({sub}) · 최종 자동: {final}', { label: tCombo(best ? best.combo.label : bestSel.combo.label), sub: tCombo(best ? best.combo.sub : bestSel.combo.sub), final: tCombo(bestSel.combo.label) });
    } else if (vm.cardCount === 3 && myVisN >= 3) {
      tagText = TF('최고 조합: {label} ({sub})', { label: tCombo(bestSel.combo.label), sub: tCombo(bestSel.combo.sub) });
    } else {
      tagText = (vm.cardCount === 3 ? T('현재 조합: ') : T('내 조합: ')) + tCombo(bestSel.combo.label) + ' (' + tCombo(bestSel.combo.sub) + ')';
    }
  } else if (vm.phase === 'commit' || vm.phase === 'wait') {
    tagText = T('패를 섞는 중…');
  }
  var html = '';
  for (var i = 0; i < vm.cardCount; i++) {
    if (i < myVisN) {
      var cls3 = 'card face';
      if (vm.cardCount === 3 && bestPair) cls3 += bestPair.indexOf(i) !== -1 ? ' best' : ' unused';
      var canTap = vm.cardCount === 3 && myVisN >= 3;
      html += '<div class="' + cls3 + '" data-idx="' + i + '"' + (canTap ? ' role="button" tabindex="0"' : '') +
        ' aria-label="' + esc(me.cards[i] ? cardOf(me.cards[i]).name : '') + '">' + cardSVG(me.cards[i]) + '</div>';
    } else if (vm.canPeel && i === myVisN) {
      html += '<div class="card peek" id="sdPeelCard" role="button" tabindex="0" style="--peel:0" aria-label="패 쪼기 — 탭하거나 아래로 밀어서 젖히세요">' +
        '<div class="face">' + cardSVG(me.cards[i]) + '</div>' +
        '<div class="cover">' + CARD_BACK_SVG + '<span class="peel-hint">' + esc(T('쪼기 · 탭 또는 밀기')) + '</span></div>' +
        '</div>';
    } else if (vm.canPeel && i === myVisN + 1) {
      html += '<div class="card slot" aria-hidden="true"></div>';
    } else {
      html += '<div class="card slot" aria-hidden="true"></div>';
    }
  }
  box.innerHTML = html;
  tag.textContent = tagText;
  var faces = box.querySelectorAll('.card.face[data-idx]');
  faces.forEach(function (elm) {
    if (!elm.hasAttribute('role')) return;
    var idx = parseInt(elm.getAttribute('data-idx'), 10);
    var toggle = function () {
      if (vm.phase === 'commit' || vm.phase === 'peel') return;
      app.previewCard = app.previewCard === idx ? null : idx;
      Sound.click();
      render();
    };
    elm.addEventListener('click', toggle);
    elm.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
  });
  if (vm.canPeel) bindPeel();

  /* 티커 */
  $('sdTicker').textContent = vm.ticker || '';

  /* 베팅 버튼 */
  var acts = { check: '체크', call: '콜', ping: '삥', tdadang: '따당', quarter: '쿼터', half: '하프', die: '다이' };
  var subs = { check: '베팅 없음', call: '—', ping: '—', tdadang: '—', quarter: '—', half: '—' };
  if (vm.opts) {
    if (vm.opts.call.enabled) subs.call = fmt(vm.opts.call.pay) + T('칩');
    if (vm.opts.ping.enabled) subs.ping = fmt(vm.opts.ping.pay) + T('칩');
    if (vm.opts.tdadang.enabled) subs.tdadang = fmt(vm.opts.tdadang.pay) + T('칩');
    if (vm.opts.quarter.enabled) subs.quarter = fmt(vm.opts.quarter.pay) + T('칩');
    if (vm.opts.half.enabled) subs.half = fmt(vm.opts.half.pay) + T('칩');
  }
  document.querySelectorAll('#sdActions .act').forEach(function (btn) {
    var a = btn.getAttribute('data-act');
    var enabled = false;
    if (vm.myTurn && vm.opts) enabled = !!(vm.opts[a] && vm.opts[a].enabled);
    btn.disabled = !enabled;
    var label = btn.querySelector('span');
    if (label) label.textContent = UX('actions', a === 'tdadang' ? 'ttadang_button' : (a + '_button')) || acts[a];
    if (a !== 'die') {
      var sub = $('sdSub-' + a);
      if (sub) sub.textContent = T(subs[a]);
    }
  });

  /* 하단 정보 */
  var info = T('전적') + ' ' + state.wins + T('승') + ' ' + state.losses + T('패');
  if (vm.isOnline) info = TF('온라인 대전 · 방 코드 {code} · ', { code: vm.roomCode }) + info;
  else info = T('AI 대전 · ') + info;
  $('sdTableInfo').textContent = info;

  /* 결과 오버레이 */
  renderResult(vm);
}

function bindPeel() {
  var el = $('sdPeelCard');
  if (!el) return;
  var st = { busy: false, drag: null };
  var setPeel = function (v) { el.style.setProperty('--peel', String(Math.max(0, Math.min(1, v)))); };
  var autoFinish = function (from) {
    if (st.busy) return;
    st.busy = true;
    el.classList.add('auto');
    setPeel(from);
    requestAnimationFrame(function () { setPeel(1); });
    Sound.peel();
    var remain = Math.max(140, 820 * (1 - from));
    setTimeout(function () { st.busy = false; doPeelComplete(); }, remain + 60);
  };
  el.addEventListener('pointerdown', function (e) {
    if (st.busy) return;
    el.classList.remove('auto');
    st.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, peel: 0 };
    try { el.setPointerCapture(e.pointerId); } catch (err) {}
    Sound.unlock();
    Sound.peelStart();
  });
  el.addEventListener('pointermove', function (e) {
    if (!st.drag || st.drag.id !== e.pointerId) return;
    var dx = e.clientX - st.drag.x, dy = e.clientY - st.drag.y;
    if (Math.hypot(dx, dy) > 6) st.drag.moved = true;
    var rect = el.getBoundingClientRect();
    var dist = Math.max(dx * 0.85, dy, 0) / (rect.height * 0.8);
    st.drag.peel = Math.max(0, Math.min(1, dist));
    setPeel(st.drag.peel);
    if (e.cancelable) e.preventDefault();
  });
  var end = function (e) {
    if (!st.drag || st.drag.id !== e.pointerId) return;
    var d = st.drag; st.drag = null;
    if (d.moved) {
      if (d.peel >= 0.3) autoFinish(d.peel);
      else { el.classList.add('auto'); setPeel(0); setTimeout(function () { el.classList.remove('auto'); }, 260); }
    } else autoFinish(0);
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); autoFinish(0); } });
}
function doPeelComplete() {
  if (!app.vm || !app.vm.canPeel) return;
  if (app.vm.mode === 'ai') {
    if (G.phase === 'peel') completePeel();
  } else if (app.vm.mode === 'online') {
    guard('peel', function () { return peelTx(online.code); });
  }
}

/* 결과 오버레이 */
function resultView() {
  if (app.screen === 'ai') {
    if (G.phase !== 'result' || !G.result) return null;
    var r = G.result;
    var kind = r.kind === 'rematch' ? 'rematch' : ((r.winners || []).indexOf(0) !== -1 ? 'win' : 'lose');
    return {
      key: 'ai#' + (G.resultKey || app.aiResKey || ''),
      kind: kind, pot: r.pot, delta: r.delta || 0, note: r.note || '',
      rows: (r.rows || []).map(function (x) {
        return { isMe: x.id === 0, name: x.id === 0 ? T('나') : T(x.name), folded: x.folded, cards: x.cards || [], pair: x.pair, label: x.label, note: x.note, delta: x.delta, won: x.won };
      })
    };
  }
  if (app.screen === 'online') {
    var room = online.room, g = room && room.game;
    if (!g || g.phase !== 'result' || !g.result) return null;
    var res = g.result;
    var meUid = state.uid;
    var meRow = (res.rows || []).filter(function (x) { return x.uid === meUid; })[0] || {};
    var isWin = (res.winners || []).indexOf(meUid) !== -1;
    var k2 = res.kind === 'rematch' ? 'rematch' : (isWin ? 'win' : 'lose');
    return {
      key: room.code + '#' + g.handNo,
      kind: k2, rawKind: res.kind, pot: res.pot, delta: meRow.delta || 0, note: res.reason || '',
      rows: (res.rows || []).map(function (x) {
        var sel = null;
        if (!x.folded && x.cards && x.cards.length >= 2) sel = selectBest(x.cards);
        return { isMe: x.uid === meUid, name: x.uid === meUid ? T('나') : x.name, folded: x.folded, cards: x.cards || [], pair: sel ? sel.pair : null, label: x.label, note: x.note, delta: x.delta, won: x.won };
      })
    };
  }
  return null;
}
function resRowHtml(r) {
  var cardsHtml = '';
  if (!r.folded && r.cards && r.cards.length) {
    if (r.cards.length >= 3 && r.pair) {
      cardsHtml = r.pair.map(function (i) { return '<div class="card">' + cardSVG(r.cards[i]) + '</div>'; }).join('');
    } else {
      cardsHtml = r.cards.map(function (c) { return '<div class="card">' + cardSVG(c) + '</div>'; }).join('');
    }
  }
  var label = r.label || (r.folded ? '다이' : '');
  var info = '<b>' + esc(tCombo(label)) + '</b>' + (r.note ? esc(tCombo(r.note)) : (r.folded ? esc(T('이번 판 포기')) : ''));
  var sign = r.delta > 0 ? '+' : r.delta < 0 ? '−' : '';
  var dcls = 'rdelta ' + (r.delta > 0 ? 'plus' : r.delta < 0 ? 'minus' : '');
  return '<div class="res-row' + (r.won ? ' won' : '') + '">' +
    '<span class="rname">' + esc(r.name) + '</span>' +
    '<span class="rcards">' + cardsHtml + '</span>' +
    '<span class="rinfo">' + info + '</span>' +
    '<span class="' + dcls + '">' + (r.delta === 0 ? '0' + T('칩') : sign + fmt(Math.abs(r.delta)) + T('칩')) + '</span>' +
    '</div>';
}
function renderResult(vm) {
  var rv = resultView();
  var ov = $('sdOverlayResult');
  if (!rv) { ov.hidden = true; app.resKey = ''; return; }
  ov.hidden = false;
  app.resKeyKind = rv.kind;
  var title = $('sdResTitle'), amt = $('sdResAmount');
  if (rv.kind === 'rematch') {
    title.textContent = T('재경기');
    title.className = 'res-title rematch';
    amt.textContent = TF('판돈 {n}칩 유지', { n: fmt(rv.pot) });
    amt.className = 'res-amount';
  } else {
    title.textContent = (rv.kind === 'win' ? UX('table', 'result_win') : UX('table', 'result_lose')) + (rv.kind === 'win' ? '!' : '');
    title.className = 'res-title ' + (rv.kind === 'win' ? 'win' : 'lose');
    var d = rv.delta || 0;
    amt.textContent = (d >= 0 ? '+' : '−') + fmt(Math.abs(d)) + T('칩');
    amt.className = 'res-amount' + (d < 0 ? ' minus' : '');
  }
  $('sdResRows').innerHTML = (rv.rows || []).map(resRowHtml).join('');
  var note = '';
  if (rv.kind === 'rematch') note = T('같은 족보·구사 조건으로 판돈을 유지한 채 재경기합니다.');
  else note = tCombo(rv.note || '');
  $('sdResNote').textContent = note;
  $('sdNextBtn').textContent = rv.kind === 'rematch' ? T('재경기 시작') : UX('actions', 'next_round');
  $('sdMenuBtn').textContent = UX('actions', 'to_lobby');
  if (rv.key !== app.resKey) {
    app.resKey = rv.key;
    $('sdResAttach').innerHTML = '';
  }
}

/* ===== 메인 render ===== */
function render() {
  renderTop();
  $('sdMenu').hidden = app.screen !== 'menu';
  $('sdQueue').hidden = app.screen !== 'queue';
  $('sdTableWrap').hidden = !(app.screen === 'ai' || app.screen === 'online');
  if (app.screen === 'menu') renderMenu();
  else if (app.screen === 'queue') renderQueue();
  else renderTable();
}

/* ===== 족보표 / 두뇌 시트 ===== */
function openSheet(id) {
  var el = $(id);
  if (!el) return;
  el.hidden = false;
  if (id === 'sdSheetJokbo') renderJokbo();
  if (id === 'sdSheetBrain') renderBrainSheet();
  if (id === 'sdSheetNick') {
    $('sdNickInput').value = state.nickname;
    $('sdNickErr').textContent = '';
    setTimeout(function () { try { $('sdNickInput').focus(); } catch (e) {} }, 60);
  }
}
function closeSheet(id) { var el = $(id); if (el) el.hidden = true; }

function renderJokbo() {
  var body = $('sdJokboBody');
  if (!body) return;
  var data = window.PG_SEOTDA_UX || {};
  var lang = curLang();
  function sec(name) { return (data[name] && (data[name][lang] || data[name].ko)) || null; }
  var rk = sec('rankings'), sr = sec('special_rules');
  var html = '';
  if (rk && rk.items) {
    html += '<h3 class="jk-group">' + esc(rk.title) + ' <span>' + esc(rk.subtitle) + '</span></h3>';
    html += '<div class="jk-table-wrap"><table class="jk-table"><thead><tr><th>' + esc(rk.col_name) + '</th><th>' + esc(rk.col_marker) + '</th><th>' + esc(rk.col_rule) + '</th></tr></thead><tbody>';
    rk.items.forEach(function (it) {
      html += '<tr><td><b>' + esc(it.name) + '</b></td><td class="jk-mark">' + esc(it.marker) + '</td><td>' + esc(it.short_rule || '') + ' <em>' + esc(it.beats_or_note || '') + '</em></td></tr>';
    });
    html += '</tbody></table></div>';
    if (rk.note) html += '<p class="jk-note">' + esc(rk.note) + '</p>';
  }
  if (sr && sr.items) {
    html += '<h3 class="jk-group">' + esc(sr.title) + ' <span>' + esc(sr.subtitle) + '</span></h3>';
    html += '<ul class="jk-list">';
    sr.items.forEach(function (it) {
      html += '<li><b>' + esc(it.name) + '</b><span>' + esc(it.marker) + ' · ' + esc(it.short_rule) + '</span><em>' + esc(it.beats_or_note) + '</em></li>';
    });
    html += '</ul>';
    if (sr.rematch_items) {
      html += '<h3 class="jk-group">' + esc(sr.rematch_title) + '</h3><ul class="jk-list">';
      sr.rematch_items.forEach(function (it) { html += '<li><b>' + esc(it.label) + '</b><span>' + esc(it.desc) + '</span></li>'; });
      html += '</ul>';
    }
    if (sr.special_priority_note) html += '<p class="jk-note">' + esc(sr.special_priority_note) + ' ' + esc(sr.rule_variant_note || '') + '</p>';
  }
  html += '<h3 class="jk-group">' + esc(T('베팅 규칙')) + '</h3><ul class="jk-list">' +
    '<li><b>' + esc(T('판돈 · 삥')) + '</b><span>' + esc(T('기본 판돈 100칩, 삥 100칩')) + '</span><em>' + esc(T('체크·삥은 걸린 베팅이 없을 때만 가능')) + '</em></li>' +
    '<li><b>' + esc(T('콜')) + '</b><span>' + esc(T('앞사람이 건 금액만큼 맞춤')) + '</span><em>' + esc(T('칩이 모자라면 가진 만큼만 올인')) + '</em></li>' +
    '<li><b>' + esc(T('따당')) + '</b><span>' + esc(T('직전 베팅액의 2배로 올림')) + '</span></li>' +
    '<li><b>' + esc(T('쿼터 · 하프')) + '</b><span>' + esc(T('현재 총 판돈의 25% · 50%를 100칩 단위로 올림')) + '</span><em>' + esc(T('콜 위에 그만큼 추가로 베팅')) + '</em></li>' +
    '<li><b>' + esc(T('다이')) + '</b><span>' + esc(T('이번 판 포기')) + '</span><em>' + esc(T('이미 낸 금액은 판돈에 남음')) + '</em></li>' +
    '<li><b>' + esc(T('턴 제한 시간')) + '</b><span>' + esc(T('베팅 차례는 30초')) + '</span><em>' + esc(T('시간이 지나면 자동 다이 · 연결이 끊겨도 30초 뒤 정리됩니다')) + '</em></li>' +
    '</ul>' +
    '<p class="jk-note">' + esc(T('2장 섯다: 1차 베팅 → 둘째 패 쪼기 → 2차 베팅 → 오픈. 3장 섯다: 셋째 패까지 세 번 베팅합니다. 같은 족보는 재경기(판돈 유지), 3장은 가장 높은 2장 조합을 자동으로 골라 겨릅니다. 내 패를 누르면 다른 조합을 미리 볼 수 있습니다.')) + '</p>';
  body.innerHTML = html;
}

function renderBrainSheet() {
  var body = $('sdBrainBody');
  if (!body) return;
  var prof = brainProfile();
  var lv = brainLevelIndex(prof.totalHands);
  var lvObj = null;
  try { lvObj = UX('ai_levels', 'levels.' + (lv - 1)); } catch (e) {}
  var levels = [];
  try { levels = (window.PG_SEOTDA_UX.ai_levels[curLang()] || window.PG_SEOTDA_UX.ai_levels.ko).levels || []; } catch (e) {}
  var html = '';
  html += '<h3 class="jk-group">' + esc(UX('ai_levels', 'title') || 'AI 학습 단계') + '</h3>';
  html += '<p class="jk-note">' + esc(UX('ai_levels', 'subtitle') || '') + '</p>';
  html += '<div class="sd-brain-now"><b>' + esc(UX('ai_levels', 'current_level') || '') + ' Lv.' + lv + ' · ' + esc(lvObj ? lvObj.label : '') + '</b>' +
    '<span>' + esc(TF('전 유저 누적 {n}판 학습', { n: fmt(prof.totalHands) })) + '</span></div>';
  html += '<ul class="jk-list">';
  levels.forEach(function (item) {
    var on = item.level === lv ? ' class="on"' : '';
    html += '<li' + on + '><b>Lv.' + item.level + ' ' + esc(item.label) + '</b><span>' + esc(item.subtitle) + '</span><em>' + esc(item.unlock_hint || '') + '</em></li>';
  });
  html += '</ul>';
  if (lvObj && lvObj.tooltip) html += '<p class="jk-note">' + esc(lvObj.tooltip) + '</p>';
  html += '<p class="jk-note">' + esc(UX('ai_levels', 'ai_notice') || '') + '</p>';

  /* 전 유저 패턴 인사이트 (집계 가능한 지표만 값 표시) */
  var pb = null;
  try { pb = (window.PG_SEOTDA_UX.pattern_badges[curLang()] || window.PG_SEOTDA_UX.pattern_badges.ko); } catch (e) {}
  if (pb && pb.items) {
    html += '<h3 class="jk-group">' + esc(pb.title) + ' <span>' + esc(pb.subtitle) + '</span></h3>';
    var b = brain.data || seedBrain();
    var tiers = prof.tiers;
    var computed = {
      bluff_rate: { pct: Math.round(tiers.bluffTier.rate * 100), n: (b.tierStats.bluffTier && b.tierStats.bluffTier.dec) || 0 },
      raise_response: { pct: Math.round(prof.globalAgg * 100), n: b.aggressionSamples || 0 }
    };
    html += '<ul class="jk-list">';
    pb.items.forEach(function (it) {
      var c = computed[it.id];
      if (c && c.n >= 3) {
        html += '<li><b>' + esc(it.label) + '</b><span>' + esc(it.teaser.split(' · ')[0].split('{pct}').join(String(c.pct)).split('{n}').join(String(c.n))) + '</span><em>' + esc(it.tooltip.split('{pct}').join(String(c.pct)).split('{n}').join(String(c.n))) + '</em></li>';
      } else {
        html += '<li class="dim"><b>' + esc(it.label) + '</b><span>' + esc((pb.empty_state || '').split('{n}').join('3')) + '</span></li>';
      }
    });
    html += '</ul>';
    if (pb.notice) html += '<p class="jk-note">' + esc(pb.notice) + '</p>';
  }
  body.innerHTML = html;
}

/* ===== 베팅/다음 판 동작 ===== */
function onActionClick(action) {
  if (app.screen === 'ai') {
    Sound.unlock();
    userAct(action);
  } else if (app.screen === 'online') {
    var room = online.room, g = room && room.game;
    if (!g || g.phase !== 'bet' || g.turnUid !== state.uid) return;
    Sound.unlock();
    if (!online.stat || online.stat.handNo !== g.handNo) online.stat = { handNo: g.handNo, dec: 0, agg: 0 };
    online.stat.dec += 1;
    if (action === 'ping' || action === 'quarter' || action === 'half' || action === 'tdadang') online.stat.agg += 1;
    if (action === 'check') Sound.check(); else if (action === 'die') Sound.fold(); else Sound.chip();
    var seq = g.turnSeq;
    applyOnlineActionTx(online.code, state.uid, action, seq);
  }
}
function onNextRound() {
  Sound.click();
  if (app.screen === 'ai') {
    if (!G.result) return;
    app.resKey = '';
    if (G.result.kind === 'rematch') { startAiHand(true); }
    else if (state.balance < RULES.ante) { goMenu(); app.screen = 'menu'; render(); toast(T('칩이 부족합니다. 무료 충전 버튼을 눌러 주세요.')); }
    else startAiHand(false);
  } else if (app.screen === 'online') {
    if (!online.room || !online.room.game || online.room.game.phase !== 'result') return;
    app.resKey = '';
    guard('next', function () { return beginHandTx(online.code); });
  }
}
function onBackToMenu() {
  Sound.click();
  if (app.screen === 'online') {
    leaveOnline();
  } else {
    goMenu();
    app.screen = 'menu';
    render();
  }
}
function copyRoomCode() {
  var code = queue.code || (online.room && online.room.code) || '';
  if (!code) return;
  var done = function () { toast(UX('room', 'copy_toast', { code: code })); var b = $('sdCopyCode'); if (b) { b.textContent = UX('room', 'copied'); setTimeout(function () { if ($('sdCopyCode')) $('sdCopyCode').textContent = UX('room', 'copy_code'); }, 1600); } };
  var fail = function () { toast(UX('room', 'copy_failed')); };
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(done).catch(fail);
    } else fail();
  } catch (e) { fail(); }
}
function chargeChips() {
  state.balance += CHARGE_AMOUNT;
  saveBalance();
  Sound.chip();
  render();
  toast(TF('무료 충전 +{n}칩', { n: fmt(CHARGE_AMOUNT) }));
}
function toggleMute() {
  state.muted = !state.muted;
  writeLS(KEYS.muted, state.muted ? '1' : '0');
  Sound.setMuted(state.muted);
  if (!state.muted) Sound.click();
  renderTop();
}
function startAiPractice() {
  Sound.unlock();
  if (state.balance < RULES.ante) {
    if (app.screen === 'menu') { toast(T('칩이 부족합니다. 무료 충전 버튼을 눌러 주세요.')); return; }
    state.balance += CHARGE_AMOUNT; saveBalance();
  }
  clearTimeout(aiTimer); aiTimer = null;
  clearTimeout(roundTimer); roundTimer = null;
  app.previewCard = null; app.resKey = ''; app.resKeyKind = '';
  app.aiResKey = 'ai-' + Date.now();
  G.resultKey = app.aiResKey;
  app.screen = 'ai';
  render();
  startAiHand(false);
}
function startAiFromMenu() {
  if (queue.kind) cancelQueue(true);
  startAiPractice();
}

/* ===== 초기화 ===== */
function bindEvents() {
  $('sdQuickBtn').addEventListener('click', function () { Sound.click(); quickMatch(); });
  $('sdCreateBtn').addEventListener('click', function () { Sound.click(); createRoom(); });
  $('sdJoinBtn').addEventListener('click', function () { Sound.click(); joinRoomByCode($('sdJoinCode').value); });
  $('sdJoinCode').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); joinRoomByCode($('sdJoinCode').value); } });
  $('sdJoinCode').addEventListener('input', function () { this.value = this.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); });
  $('sdAiBtn').addEventListener('click', function () { Sound.click(); startAiFromMenu(); });
  $('sdChargeBtn').addEventListener('click', chargeChips);
  $('sdQueueAiBtn').addEventListener('click', function () { Sound.click(); startAiFromQueue(); });
  $('sdQueueCancelBtn').addEventListener('click', function () { Sound.click(); cancelQueue(); });
  $('sdCopyCode').addEventListener('click', copyRoomCode);
  $('sdJokboBtn').addEventListener('click', function () { Sound.click(); openSheet('sdSheetJokbo'); });
  $('sdBrainBtn').addEventListener('click', function () { Sound.click(); openSheet('sdSheetBrain'); });
  $('sdMuteBtn').addEventListener('click', toggleMute);
  $('sdNickBtn').addEventListener('click', function () { Sound.click(); openSheet('sdSheetNick'); });
  $('sdNextBtn').addEventListener('click', onNextRound);
  $('sdMenuBtn').addEventListener('click', onBackToMenu);
  $('sdLeaveBtn').addEventListener('click', function () {
    if (app.screen === 'online') { Sound.fold(); leaveOnline(); toast(T('방에서 나왔습니다.')); }
    else { Sound.click(); onBackToMenu(); }
  });
  document.querySelectorAll('#sdSegCard .seg-btn').forEach(function (b) {
    b.addEventListener('click', function () { state.cardMode = b.getAttribute('data-cm') === '3' ? '3' : '2'; writeLS(KEYS.cardMode, state.cardMode); Sound.click(); renderMenu(); });
  });
  document.querySelectorAll('#sdSegSeats .seg-btn').forEach(function (b) {
    b.addEventListener('click', function () { state.seats = b.getAttribute('data-seats') === '3' ? '3' : '2'; writeLS(KEYS.seats, state.seats); Sound.click(); renderMenu(); });
  });
  document.querySelectorAll('#sdActions .act').forEach(function (b) {
    b.addEventListener('click', function () { onActionClick(b.getAttribute('data-act')); });
  });
  document.querySelectorAll('[data-sdclose]').forEach(function (b) {
    b.addEventListener('click', function () { closeSheet(b.getAttribute('data-sdclose')); });
  });
  document.querySelectorAll('#seotdaApp .backdrop').forEach(function (bd) {
    bd.addEventListener('click', function (e) { if (e.target === bd) bd.hidden = true; });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') document.querySelectorAll('#seotdaApp .backdrop').forEach(function (bd) { bd.hidden = true; });
  });
  $('sdNickSave').addEventListener('click', saveNickFromInput);
  $('sdNickInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); saveNickFromInput(); } });
}
function saveNickFromInput() {
  var raw = $('sdNickInput').value || '';
  var nn = raw.trim().replace(/\s+/g, ' ').slice(0, 12);
  if (!nn) { $('sdNickErr').textContent = T('닉네임을 1자 이상 입력해 주세요.'); return; }
  if (/[<>]/.test(nn)) { $('sdNickErr').textContent = T('사용할 수 없는 문자가 들어 있습니다.'); return; }
  saveNickname(nn);
  Sound.click();
  closeSheet('sdSheetNick');
  render();
}

/* 타이머 루프: 0.5초마다 제한시간 바 갱신 + 만료 시 자동 다이/정리 호출 */
function tickLoop() {
  if (app.screen === 'online' && online.room && online.room.game && online.room.game.phase === 'bet') {
    var g = online.room.game;
    var tm = $('sdTimer');
    if (tm && !tm.hidden) {
      var rem = Math.max(0, (g.deadlineAt || 0) - Date.now());
      $('sdTimerBar').style.width = Math.max(0, Math.min(100, rem / TURN_MS * 100)).toFixed(1) + '%';
      tm.classList.toggle('low', rem < 8000);
    }
    if (Date.now() > (g.deadlineAt || 0) + 900) stepOnline(online.room);
  } else if (app.screen === 'online' && online.room) {
    stepOnline(online.room);
  }
}

function init() {
  window.__sdErrs = [];
  window.addEventListener('error', function (e) { try { window.__sdErrs.push(String(e.message || e.error) + (e.error && e.error.stack ? ' @ ' + String(e.error.stack).split('\n').slice(0, 3).join(' <- ').slice(0, 400) : '')); } catch (x) {} });
  window.addEventListener('unhandledrejection', function (e) { try { window.__sdErrs.push('rej:' + String(e.reason)); } catch (x) {} });
  loadState();
  loadBrainCache();
  Sound.setMuted(state.muted);
  buildDom();
  bindEvents();
  render();
  getBrain().then(function () { render(); if (!$('sdSheetBrain').hidden) renderBrainSheet(); });
  try {
    window.addEventListener('pg-i18n-ready', function () { render(); if (!$('sdSheetJokbo').hidden) renderJokbo(); if (!$('sdSheetBrain').hidden) renderBrainSheet(); });
  } catch (e) {}
  setInterval(tickLoop, 500);
  /* 주소에 ?room=ABCDEF 가 있으면 바로 입장 시도 */
  try {
    var qr = new URLSearchParams(location.search).get('room');
    if (qr && CODE_RE.test(qr.toUpperCase())) { $('sdJoinCode').value = qr.toUpperCase(); setTimeout(function () { joinRoomByCode(qr); }, 400); }
  } catch (e) {}
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

})();
