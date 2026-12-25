/* 팔레트 : PLAYGROUND — NO.42 전설의 알 (Mystery Egg) engine
 * 1만/10만/100만 번 알 클리커 + 전 유저 합산 100만 번 레이드 알 + 희귀 배지 24종 도감.
 * 진행도·도감은 localStorage 자동 저장, 레이드 카운터는 Firestore analytics/playground_egg_raid_v1(doc) 누적 델타(3초 묶음).
 * 클릭: 흔들림·파티클·크리티컬/콤보·10/25/50/75/90% 금 가기·Web Audio 효과음(음소거 토글)·초당 클릭 제한(토큰 버킷)
 * 부화: 빛 터짐 + 희귀도 프레임 + 획득 카드 → PGLeaderboard("mystery_egg") 자동 등록(배지 이모지가 닉네임 옆에 표시됨) */
(function () {
  "use strict";
  var root = document.getElementById("eggApp");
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
  function L(ko, en) { return SITE_LANG === "ko" ? ko : en; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function fmt(n) {
    try { return Number(n).toLocaleString(SITE_LANG === "ko" ? "ko-KR" : "en-US"); } catch (e) { return String(n); }
  }
  function pctStr(x) {
    var v = Math.floor(x * 1000) / 10;
    return (v % 1 === 0 ? String(v) : v.toFixed(1)) + "%";
  }
  function loadJSON(key) { try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function saveJSON(key, obj) { try { localStorage.setItem(key, JSON.stringify(obj)); } catch (e) {} }
  function toast(msg) {
    if (typeof window.QAToast === "function") { window.QAToast(msg); return; }
    var el = document.getElementById("egToast");
    if (!el) return;
    el.textContent = msg; el.classList.add("on");
    clearTimeout(el._t); el._t = setTimeout(function () { el.classList.remove("on"); }, 1900);
  }

  /* ── 상수 ──────────────────────────────────────────── */
  var TEST_ID = "mystery_egg";
  /* ?dev=1 검증은 운영 저장소와 완전히 분리된 키를 쓴다 */
  var STORE_KEY = DEV ? "pg_mystery_egg_v2_dev" : "pg_mystery_egg_v2";
  var MUTE_KEY = "pg_egg_mute";
  var NICK_KEY = "pg_nick";
  var BADGE_KEY = "pg_badge";
  var COMBO_WINDOW = 1400;
  var CRIT_MULT = 5;
  var MILESTONES = [0.1, 0.25, 0.5, 0.75, 0.9];
  var RARITY_ORDER = ["common", "rare", "epic", "legendary", "mythic"];
  var RARITY = {
    common: { ko: "일반", en: "Common", c1: "#dfe7f0", c2: "#8ea1b6", rim: "#f2f6fa", plate: "#33445c", ink: "#57687e" },
    rare: { ko: "레어", en: "Rare", c1: "#8fd0ff", c2: "#3f6fd0", rim: "#c3e6ff", plate: "#1d3364", ink: "#2f6fd0" },
    epic: { ko: "에픽", en: "Epic", c1: "#dcb3ff", c2: "#7b3fd1", rim: "#edd8ff", plate: "#3a1d66", ink: "#7b3fd1" },
    legendary: { ko: "전설", en: "Legendary", c1: "#ffe69a", c2: "#c98a1e", rim: "#fff3c9", plate: "#4d3308", ink: "#b07a12" },
    mythic: { ko: "신화", en: "Mythic", c1: "#ff9ad5", c2: "#59d6ff", c3: "#ffe07a", rim: "#ffffff", plate: "#2a1a4a", ink: "#a03fb8" }
  };
  function rname(k) { return SITE_LANG === "ko" ? RARITY[k].ko : RARITY[k].en; }

  /* 배지 24종 — 일반 6 · 레어 6 · 에픽 5 · 전설 4 · 신화 3 */
  var BADGES = [
    { id: "pearl", emoji: "⚪", rarity: "common", ko: "여명의 진주", en: "Pearl of Dawn", dko: "동이 틀 때 조개가 품은 첫 진주. 은은한 빛이 알의 시작을 닮았습니다.", den: "The first pearl a shell held at daybreak." },
    { id: "coin", emoji: "🪙", rarity: "common", ko: "행운의 놋쇠 동전", en: "Lucky Brass Coin", dko: "오래 돌린 동전일수록 앞면이 잘 나온다는 우스갯소리가 있습니다.", den: "A worn coin that always seems to land heads-up." },
    { id: "marble", emoji: "🔵", rarity: "common", ko: "푸른 유리구슬", en: "Blue Glass Marble", dko: "가장 흔하지만 제일 반짝입니다.", den: "The most common one — and the shiniest." },
    { id: "clover", emoji: "🍀", rarity: "common", ko: "네잎클로버", en: "Four-leaf Clover", dko: "네 장 중 하나만 행운이라 했습니다.", den: "One in four leaves is said to be luck." },
    { id: "feather", emoji: "🪶", rarity: "common", ko: "하얀 깃털", en: "White Feather", dko: "알 속에서 누군가 날갯짓을 예습했습니다.", den: "Someone inside the egg rehearsed their wings." },
    { id: "shell", emoji: "🐚", rarity: "common", ko: "작은 조개껍데기", en: "Tiny Seashell", dko: "귀에 대면 바다 대신 알의 맥박이 들립니다.", den: "Hold it to your ear and hear the egg's pulse." },

    { id: "diamond", emoji: "💎", rarity: "rare", ko: "하늘 다이아몬드", en: "Sky Diamond", dko: "수천 번의 타격 끝에 단단함이 빛으로 바뀌었습니다.", den: "After thousands of taps, hardness turned into light." },
    { id: "crystal", emoji: "🔮", rarity: "rare", ko: "수정 구슬", en: "Crystal Orb", dko: "알을 두드린 횟수를 희미하게 비춰 줍니다.", den: "It faintly mirrors how many times you tapped." },
    { id: "key", emoji: "🗝️", rarity: "rare", ko: "행운의 열쇠", en: "Key of Fortune", dko: "무엇이든 여는 열쇠지만, 여는 건 작은 상자뿐입니다.", den: "Opens anything — mostly a small box." },
    { id: "bell", emoji: "🔔", rarity: "rare", ko: "은방울", en: "Silver Bell", dko: "흔들면 알이 깨지기 전에 미리 울어 줍니다.", den: "It rings just before the shell gives way." },
    { id: "compass", emoji: "🧭", rarity: "rare", ko: "황금 나침반", en: "Golden Compass", dko: "바늘이 가리키는 곳은 언제나 '다음 알'입니다.", den: "Its needle always points to the next egg." },
    { id: "beads", emoji: "📿", rarity: "rare", ko: "기도의 염주", en: "Prayer Beads", dko: "한 알 두드릴 때마다 구슬 하나가 반짝입니다.", den: "One bead glows for every tap." },

    { id: "ring", emoji: "💍", rarity: "epic", ko: "루비 반지", en: "Ruby Ring", dko: "약속의 보석. 알을 깬 자에게만 나타난다고 합니다.", den: "A promise stone said to appear only to egg-breakers." },
    { id: "wand", emoji: "🪄", rarity: "epic", ko: "별빛 마법 지팡이", en: "Starlight Wand", dko: "한 번 흔들면 금이 한 줄 더 갑니다.", den: "One wave adds another crack to the shell." },
    { id: "fleur", emoji: "⚜️", rarity: "epic", ko: "왕실 백합 문장", en: "Royal Fleur-de-lis", dko: "오래된 왕국의 가문이 알을 보물로 여겼습니다.", den: "An old royal house treasured its eggs." },
    { id: "trident", emoji: "🔱", rarity: "epic", ko: "심해의 삼지창", en: "Abyssal Trident", dko: "바다 밑 100만 겹의 압력을 견뎌 낸 보석입니다.", den: "Jewelry that withstood a million layers of the deep." },
    { id: "medal", emoji: "🏅", rarity: "epic", ko: "황금 메달", en: "Golden Medal", dko: "참가한 모든 사람에게 주는 참가상 중에서 가장 귀한 것.", den: "The rarest of all participation prizes." },

    { id: "crown", emoji: "👑", rarity: "legendary", ko: "황금 왕관", en: "Golden Crown", dko: "알의 주인이 되었다는 증표. 닉네임 옆이 가장 빛나는 순간입니다.", den: "Proof that you own the egg — a crown beside your name." },
    { id: "dragon", emoji: "🐉", rarity: "legendary", ko: "용의 비늘", en: "Dragon Scale", dko: "전설의 용이 알을 한 번 깨고 다시 낳았다고 합니다.", den: "A legendary dragon once hatched it and laid it back." },
    { id: "star", emoji: "🌟", rarity: "legendary", ko: "북극성", en: "Polaris", dko: "밤하늘에서 길을 잃은 클리커의 등불입니다.", den: "A lantern for every tapper lost in the night sky." },
    { id: "bolt", emoji: "⚡", rarity: "legendary", ko: "천둥의 인장", en: "Thunder Sigil", dko: "10만 번의 손끝이 모여 천둥이 되었습니다.", den: "A hundred thousand taps gathered into thunder." },

    { id: "unicorn", emoji: "🦄", rarity: "mythic", ko: "무지개 유니콘", en: "Rainbow Unicorn", dko: "100만 번의 두드림이 만든 상상의 보석. 만난 사람은 아주 운이 좋은 사람입니다.", den: "An imagined jewel born of a million taps." },
    { id: "planet", emoji: "🪐", rarity: "mythic", ko: "창세의 행성", en: "Planet of Genesis", dko: "알 하나가 우주 하나를 품었다고 합니다.", den: "They say one egg held a whole universe." },
    { id: "galaxy", emoji: "🌌", rarity: "mythic", ko: "은하의 심장", en: "Heart of the Galaxy", dko: "가장 낮은 확률, 가장 높은 반짝임. 전설의 알이 건넨 최종 보상입니다.", den: "Lowest odds, brightest shine — the final prize of the Mystery Egg." }
  ];
  var BADGE_BY_ID = {};
  (function () { for (var i = 0; i < BADGES.length; i++) BADGE_BY_ID[BADGES[i].id] = BADGES[i]; })();
  var POOL = {};
  (function () {
    for (var i = 0; i < RARITY_ORDER.length; i++) POOL[RARITY_ORDER[i]] = [];
    for (var j = 0; j < BADGES.length; j++) POOL[BADGES[j].rarity].push(BADGES[j]);
  })();
  function bname(b) { return SITE_LANG === "ko" ? b.ko : b.en; }
  function bdesc(b) { return SITE_LANG === "ko" ? b.dko : b.den; }

  var EGGS = [
    { id: "10k", target: 10000, ko: "1만 번 알", en: "10K Egg", sub: "10,000", theme: "silver" },
    { id: "100k", target: 100000, ko: "10만 번 알", en: "100K Egg", sub: "100,000", theme: "aurora" },
    { id: "1m", target: 1000000, ko: "100만 번 알", en: "1M Egg", sub: "1,000,000", theme: "cosmic" }
  ];
  var EGG_BY_ID = {};
  (function () { for (var i = 0; i < EGGS.length; i++) EGG_BY_ID[EGGS[i].id] = EGGS[i]; })();
  var RAID_TARGET = 1000000;

  /* 알 등급별 희귀도 확률(%) — 일반·레어·에픽·전설·신화 순, 합계 100 */
  var ODDS = {
    "10k": [70, 22, 6, 1.8, 0.2],
    "100k": [40, 32, 18, 8, 2],
    "1m": [12, 23, 30, 23, 12],
    "raid": [10, 25, 30, 23, 12]
  };

  /* ── 상태 (localStorage 자동 저장) ─────────────────── */
  function freshState() {
    var eggs = {};
    for (var i = 0; i < EGGS.length; i++) eggs[EGGS[i].id] = { p: 0, hatches: 0 };
    return { v: 1, eggs: eggs, totalHatches: 0, badges: {}, equipped: null, bestCombo: 0, raid: { round: 0, my: 0, claimed: [], lastTotal: null }, firstAt: Date.now() };
  }
  function loadState() {
    var s = loadJSON(STORE_KEY), out = freshState(), i, id, o, k;
    if (!s || typeof s !== "object" || s.v !== 1) return out;
    if (s.eggs && typeof s.eggs === "object") {
      for (i = 0; i < EGGS.length; i++) {
        id = EGGS[i].id; o = s.eggs[id];
        if (o && typeof o === "object") {
          out.eggs[id].p = Math.max(0, Math.min(EGGS[i].target - 1, Math.floor(Number(o.p) || 0)));
          out.eggs[id].hatches = Math.max(0, Math.floor(Number(o.hatches) || 0));
        }
      }
    }
    if (s.badges && typeof s.badges === "object") {
      for (k in s.badges) if (Object.prototype.hasOwnProperty.call(s.badges, k) && BADGE_BY_ID[k]) out.badges[k] = Math.max(1, Math.floor(Number(s.badges[k]) || 1));
    }
    out.equipped = (s.equipped && out.badges[s.equipped]) ? s.equipped : null;
    out.totalHatches = Math.max(0, Math.floor(Number(s.totalHatches) || 0));
    out.bestCombo = Math.max(0, Math.floor(Number(s.bestCombo) || 0));
    if (s.raid && typeof s.raid === "object") {
      out.raid.round = Math.max(0, Math.floor(Number(s.raid.round) || 0));
      out.raid.my = Math.max(0, Math.floor(Number(s.raid.my) || 0));
      out.raid.claimed = Array.isArray(s.raid.claimed) ? s.raid.claimed.filter(function (x) { return typeof x === "number"; }).slice(-50) : [];
      out.raid.lastTotal = (typeof s.raid.lastTotal === "number" && s.raid.lastTotal >= 0) ? Math.floor(s.raid.lastTotal) : null;
    }
    return out;
  }
  var st = loadState();
  var saveTimer = null;
  function saveState() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    st.equipped = (st.equipped && st.badges[st.equipped]) ? st.equipped : null;
    saveJSON(STORE_KEY, st);
    try { if (st.equipped) localStorage.setItem(BADGE_KEY, st.equipped); else localStorage.removeItem(BADGE_KEY); } catch (e) {}
  }
  function scheduleSave() {
    if (saveTimer) return;
    saveTimer = setTimeout(function () { saveTimer = null; saveState(); }, 400);
  }
  function unlockedCount() {
    var n = 0;
    for (var i = 0; i < BADGES.length; i++) if (st.badges[BADGES[i].id]) n++;
    return n;
  }
  function rarityOwned(r) {
    var n = 0, pool = POOL[r];
    for (var i = 0; i < pool.length; i++) if (st.badges[pool[i].id]) n++;
    return n;
  }
  function getNick() { try { return String(localStorage.getItem(NICK_KEY) || "").trim(); } catch (e) { return ""; } }
  function setNick(v) { try { if (v) localStorage.setItem(NICK_KEY, v); else localStorage.removeItem(NICK_KEY); } catch (e) {} }

  /* ── 효과음 (Web Audio · 외부 음원 0) ───────────────── */
  var AC = null, muted = false;
  try { muted = localStorage.getItem(MUTE_KEY) === "1"; } catch (e) {}
  function audioCtx() {
    if (muted) return null;
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    if (!AC) { try { AC = new C(); } catch (e) { return null; } }
    if (AC.state === "suspended") { try { AC.resume(); } catch (e) {} }
    return AC;
  }
  function beep(freq, dur, type, vol, slideTo, delay) {
    var ac = audioCtx();
    if (!ac) return;
    try {
      var t0 = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.05, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(ac.destination);
      o.start(t0); o.stop(t0 + dur + 0.04);
    } catch (e) {}
  }
  function sfxTap(combo, crit) {
    var base = 300 + Math.min(combo, 60) * 6;
    if (crit) { beep(base * 1.5, 0.09, "square", 0.05, base * 3); beep(base * 3, 0.16, "sine", 0.055, base * 4, 0.05); }
    else beep(base, 0.055, "triangle", 0.045, base * 1.25);
  }
  function sfxCrack(stage) {
    beep(180 + stage * 25, 0.22, "sawtooth", 0.055, 70);
    beep(1400 - stage * 90, 0.1, "square", 0.022, 900, 0.01);
  }
  function sfxDeny() { beep(150, 0.07, "sine", 0.03, 110); }
  function sfxHatch(rarityIdx) {
    var steps = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568];
    var n = Math.min(steps.length, 3 + rarityIdx);
    for (var i = 0; i < n; i++) beep(steps[i], 0.2, "sine", 0.06, null, i * 0.085);
    beep(1568 + rarityIdx * 120, 0.5, "triangle", 0.05, null, n * 0.085);
  }
  function sfxUi() { beep(620, 0.05, "sine", 0.035); }
  function renderMute() {
    var b = document.getElementById("egMute");
    if (!b) return;
    b.textContent = muted ? "🔇" : "🔊";
    b.setAttribute("aria-pressed", muted ? "true" : "false");
    b.setAttribute("aria-label", muted ? L("효과음 켜기", "Sound on") : L("효과음 끄기", "Sound off"));
  }

  /* ── 배지 아트 (인라인 SVG 메달리온) ─────────────────── */
  var artSeq = 0;
  function badgeArt(b, size, extraCls) {
    var R = RARITY[b.rarity], uid = "egb" + (++artSeq);
    var grad = '<linearGradient id="' + uid + 'r" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="' + R.c1 + '"/>' +
      (R.c3 ? '<stop offset=".5" stop-color="' + R.c3 + '"/>' : '') +
      '<stop offset="1" stop-color="' + R.c2 + '"/></linearGradient>' +
      '<radialGradient id="' + uid + 'g" cx="50%" cy="34%" r="62%"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset=".55" stop-color="' + R.c1 + '" stop-opacity=".28"/><stop offset="1" stop-color="' + R.c2 + '" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="' + uid + 'p" cx="42%" cy="30%" r="80%"><stop offset="0" stop-color="' + R.plate + '" stop-opacity=".55"/><stop offset="1" stop-color="' + R.plate + '"/></radialGradient>';
    var rays = "";
    if (b.rarity === "legendary" || b.rarity === "mythic") {
      rays = '<g opacity=".8">';
      for (var i = 0; i < 12; i++) rays += '<path d="M50 50 L' + (50 + 48 * Math.cos(i * Math.PI / 6)).toFixed(1) + ' ' + (50 + 48 * Math.sin(i * Math.PI / 6)).toFixed(1) + '" stroke="' + R.rim + '" stroke-width="' + (i % 2 ? 1 : 2.2) + '" stroke-linecap="round" opacity="' + (i % 2 ? .35 : .7) + '"/>';
      rays += '</g>';
    }
    var sparks = "";
    if (b.rarity !== "common") {
      var pts = b.rarity === "epic" ? [[22, 24, 3], [80, 20, 2.4], [84, 74, 2.6]] :
        b.rarity === "mythic" ? [[18, 30, 3.4], [82, 18, 3], [86, 68, 3.2], [24, 80, 2.8], [50, 9, 2.6]] :
          [[22, 24, 2.8], [80, 22, 2.4], [82, 76, 2.4], [20, 70, 2.2]];
      for (var j = 0; j < pts.length; j++) {
        var p = pts[j], x = p[0], y = p[1], s = p[2];
        sparks += '<path d="M' + x + ' ' + (y - s) + ' L' + (x + s * .35) + ' ' + (y - s * .35) + ' L' + (x + s) + ' ' + y + ' L' + (x + s * .35) + ' ' + (y + s * .35) + ' L' + x + ' ' + (y + s) + ' L' + (x - s * .35) + ' ' + (y + s * .35) + ' L' + (x - s) + ' ' + y + ' L' + (x - s * .35) + ' ' + (y - s * .35) + ' Z" fill="' + R.rim + '" opacity=".95"/>';
      }
    }
    return '<svg class="eg-bs' + (extraCls ? " " + extraCls : "") + '" width="' + size + '" height="' + size + '" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
      '<defs>' + grad + '</defs>' + rays +
      '<circle cx="50" cy="50" r="45" fill="url(#' + uid + 'r)"/>' +
      '<circle cx="50" cy="50" r="37.5" fill="url(#' + uid + 'p)"/>' +
      '<circle cx="50" cy="50" r="37.5" fill="url(#' + uid + 'g)"/>' +
      '<circle cx="50" cy="50" r="45" fill="none" stroke="' + R.rim + '" stroke-width="2" opacity=".9"/>' +
      '<circle cx="50" cy="50" r="41" fill="none" stroke="' + R.plate + '" stroke-width=".8" opacity=".45"/>' +
      '<text x="50" y="51" text-anchor="middle" dominant-baseline="central" font-size="36" font-family="\'Apple Color Emoji\',\'Segoe UI Emoji\',\'Noto Color Emoji\',\'Noto Emoji\',sans-serif">' + b.emoji + '</text>' +
      sparks + '</svg>';
  }

  /* ── 알 SVG ─────────────────────────────────────────── */
  function eggSVG(prefix) {
    var p = prefix || "p";
    return '<svg class="eg-egg-svg" viewBox="0 0 220 280" data-stage="0" aria-hidden="true" focusable="false">' +
      '<defs>' +
      '<radialGradient id="egShell_' + p + '_silver" cx="34%" cy="26%" r="84%"><stop offset="0" stop-color="#ffffff"/><stop offset=".42" stop-color="#dfe7f0"/><stop offset=".78" stop-color="#a9b8c9"/><stop offset="1" stop-color="#6f8199"/></radialGradient>' +
      '<radialGradient id="egShell_' + p + '_aurora" cx="34%" cy="26%" r="84%"><stop offset="0" stop-color="#f2e9ff"/><stop offset=".38" stop-color="#b9c9ff"/><stop offset=".72" stop-color="#8f9df0"/><stop offset="1" stop-color="#5a5fc4"/></radialGradient>' +
      '<radialGradient id="egShell_' + p + '_cosmic" cx="34%" cy="26%" r="84%"><stop offset="0" stop-color="#fff8dc"/><stop offset=".36" stop-color="#ffd97a"/><stop offset=".68" stop-color="#d9962f"/><stop offset="1" stop-color="#5a3a86"/></radialGradient>' +
      '<radialGradient id="egShell_' + p + '_raid" cx="34%" cy="26%" r="84%"><stop offset="0" stop-color="#f0fdff"/><stop offset=".38" stop-color="#8fe6ff"/><stop offset=".74" stop-color="#3f8fd8"/><stop offset="1" stop-color="#243f8f"/></radialGradient>' +
      '<radialGradient id="egShine_' + p + '" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffffff" stop-opacity=".9"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="egLeak_' + p + '" cx="50%" cy="46%" r="55%"><stop offset="0" stop-color="#fffbe8" stop-opacity=".95"/><stop offset=".55" stop-color="#ffe9a8" stop-opacity=".55"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient>' +
      '</defs>' +
      '<ellipse cx="110" cy="264" rx="68" ry="9" fill="#000" opacity=".38"/>' +
      '<path class="eg-glow" d="M110 14C58 14 22 96 22 158c0 62 40 104 88 104s88-42 88-104C198 96 162 14 110 14Z" fill="url(#egLeak_' + p + ')"/>' +
      '<path class="eg-shell" d="M110 14C58 14 22 96 22 158c0 62 40 104 88 104s88-42 88-104C198 96 162 14 110 14Z" fill="url(#egShell_' + p + '_silver)"/>' +
      '<ellipse cx="76" cy="88" rx="24" ry="36" fill="url(#egShine_' + p + ')" opacity=".6" transform="rotate(-20 76 88)"/>' +
      '<g fill="#ffffff" opacity=".42"><circle cx="150" cy="118" r="4.2"/><circle cx="62" cy="172" r="3"/><circle cx="130" cy="208" r="5"/><circle cx="162" cy="182" r="2.6"/><circle cx="92" cy="58" r="2.6"/><circle cx="54" cy="118" r="2.2"/><circle cx="176" cy="142" r="2"/></g>' +
      '<g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke="#16243b" stroke-width="3.2" opacity=".86">' +
      '<g class="eg-crack" data-c="1"><path d="M60 70l12 12-7 10 14 10-4 12"/><path d="M66 84l12-2"/></g>' +
      '<g class="eg-crack" data-c="2"><path d="M172 100l-14 12 9 10-15 12 8 12"/><path d="M164 118l-12-3"/></g>' +
      '<g class="eg-crack" data-c="3"><path d="M108 30l-8 20 13 12-16 16 12 16-7 18"/><path d="M100 62l14 4"/></g>' +
      '<g class="eg-crack" data-c="4"><path d="M56 200l16-6-4-16 18-8-2-16"/><path d="M72 180l-14-6"/></g>' +
      '<g class="eg-crack" data-c="5"><path d="M154 200l-12-10 6-14-16-8 10-14"/><path d="M146 174l14-2"/></g>' +
      '</g></svg>';
  }

  /* ── 스타일 주입 ────────────────────────────────────── */
  var CSS = `
.quiz-shell.egg-shell{padding:0;border:0;background:transparent;box-shadow:none;border-radius:0;overflow:visible;margin-top:26px}
.eg-wrap{--eg-card:rgba(255,255,255,.06);--eg-line:rgba(255,255,255,.13);position:relative;background:radial-gradient(120% 90% at 50% 0%,#1d3150 0%,#101d33 55%,#0b1526 100%);border:1px solid rgba(196,162,107,.3);border-radius:24px;padding:14px;color:#e8edf3;box-shadow:0 24px 60px -24px rgba(15,26,44,.6)}
.eg-wrap button{font-family:inherit;cursor:pointer}
.eg-top{display:flex;align-items:center;gap:8px;margin-bottom:10px}
.eg-tabs{display:flex;gap:4px;flex:1;min-width:0;background:rgba(255,255,255,.06);padding:4px;border-radius:999px}
.eg-tab{flex:1 1 0;min-width:0;border:0;background:transparent;color:#aebdd0;padding:8px 4px;border-radius:999px;font-size:13px;font-weight:600;line-height:1.25;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center;gap:4px;transition:.2s}
.eg-tab[aria-selected="true"]{background:linear-gradient(180deg,#d6b37c,#a9854f);color:#1a1306;box-shadow:0 6px 14px -8px rgba(0,0,0,.6)}
.eg-mute{flex:none;width:38px;height:38px;border-radius:50%;border:1px solid var(--eg-line);background:rgba(255,255,255,.06);color:#e8edf3;font-size:16px;line-height:1;padding:0}
.eg-mute:focus-visible,.eg-tab:focus-visible,.eg-tier:focus-visible,.eg-cell:focus-visible{outline:2px solid #e6d6b8;outline-offset:2px}
.eg-panel{margin-top:4px}
.eg-tiers{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.eg-tier{border:1px solid var(--eg-line);background:rgba(255,255,255,.04);color:#cfd9e6;border-radius:12px;padding:7px 2px;font-size:13px;font-weight:600;line-height:1.25;transition:.2s}
.eg-tier small{display:block;font-size:10px;font-weight:500;opacity:.7;letter-spacing:.02em}
.eg-tier[aria-pressed="true"]{border-color:rgba(196,162,107,.78);background:linear-gradient(180deg,rgba(196,162,107,.26),rgba(196,162,107,.08));color:#fff6e2}
.eg-arena{position:relative;display:grid;place-items:center;height:316px;margin-top:6px;border-radius:18px;overflow:hidden;background:radial-gradient(62% 56% at 50% 52%,var(--eg-glow,rgba(196,162,107,.18)),transparent 72%)}
#egPanelPersonal[data-theme="silver"]{--eg-glow:rgba(200,214,230,.22);--eg-fill1:#e6edf6;--eg-fill2:#93a6bc}
#egPanelPersonal[data-theme="aurora"]{--eg-glow:rgba(150,130,255,.3);--eg-fill1:#c9b6ff;--eg-fill2:#6f8cf0}
#egPanelPersonal[data-theme="cosmic"]{--eg-glow:rgba(255,200,90,.28);--eg-fill1:#ffe08a;--eg-fill2:#c98a1e}
#egPanelRaid{--eg-glow:rgba(90,200,255,.3);--eg-fill1:#9fe9ff;--eg-fill2:#3f7fd8}
.eg-fx{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4}
.eg-egg{position:relative;z-index:2;border:0;background:transparent;padding:0;width:clamp(168px,52vw,208px);touch-action:manipulation;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;filter:drop-shadow(0 18px 22px rgba(0,0,0,.45));transition:transform .07s ease-out}
.eg-egg:focus-visible{outline:2px solid #e6d6b8;outline-offset:8px;border-radius:44%}
.eg-egg:active{transform:scale(.975)}
.eg-egg.wob{animation:egWob .16s ease-out}
@keyframes egWob{0%{transform:rotate(0) scale(1)}30%{transform:rotate(-3deg) scale(.985)}65%{transform:rotate(2.4deg) scale(1.01)}100%{transform:rotate(0) scale(1)}}
.eg-egg-svg{display:block;width:100%;height:auto;overflow:visible}
.eg-glow{opacity:0;transition:opacity .3s}
.eg-egg-svg.leak .eg-glow{opacity:.8;animation:egPulse .9s ease-in-out infinite alternate}
@keyframes egPulse{from{opacity:.35}to{opacity:.92}}
.eg-crack{opacity:0;transition:opacity .22s ease}
.eg-crack.on{opacity:1}
.eg-pops{position:absolute;inset:0;pointer-events:none;z-index:5;overflow:hidden}
.eg-pop{position:absolute;transform:translate(-50%,-50%);font-weight:800;font-size:15px;color:#fff;text-shadow:0 2px 8px rgba(0,0,0,.6);animation:egPop .72s ease-out forwards;white-space:nowrap}
.eg-pop.crit{font-size:19px;color:#ffd76a;text-shadow:0 0 12px rgba(255,180,60,.9),0 2px 6px rgba(0,0,0,.6)}
.eg-pop.warn{color:#ffb3a0;font-size:13px;font-weight:700}
@keyframes egPop{0%{opacity:1;transform:translate(-50%,-50%) scale(.7)}18%{transform:translate(-50%,-62%) scale(1.08)}100%{opacity:0;transform:translate(-50%,-165%) scale(1)}}
.eg-combo{position:absolute;right:10px;top:10px;z-index:6;font-size:13px;font-weight:800;color:#ffd76a;background:rgba(15,26,44,.74);border:1px solid rgba(255,215,106,.35);padding:4px 10px;border-radius:999px;opacity:0;transform:translateY(-4px);transition:opacity .2s,transform .2s;pointer-events:none;white-space:nowrap}
.eg-combo.on{opacity:1;transform:none}
.eg-prog{margin-top:8px}
.eg-prog-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;font-size:13.5px;color:#cfd9e6}
.eg-prog-head b{font-variant-numeric:tabular-nums;font-size:15px;color:#fff6e2}
.eg-prog-head .eg-num{font-variant-numeric:tabular-nums;font-weight:700;color:#fff6e2}
.eg-bar{position:relative;height:12px;border-radius:999px;background:rgba(255,255,255,.11);margin-top:8px;overflow:visible}
.eg-bar>i{position:absolute;left:0;top:0;bottom:0;width:0%;border-radius:999px;background:linear-gradient(90deg,var(--eg-fill1,#e6edf6),var(--eg-fill2,#93a6bc));transition:width .12s linear;box-shadow:0 0 14px -2px var(--eg-glow,rgba(255,255,255,.4))}
.eg-tick{position:absolute;top:-3px;bottom:-3px;width:2px;border-radius:2px;background:rgba(255,255,255,.4)}
.eg-tick.on{background:#ffd76a}
.eg-milestones{font-size:11.5px;color:#8ea3bd;margin:8px 0 0;line-height:1.5}
.eg-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:10px}
.eg-stat{background:var(--eg-card);border:1px solid var(--eg-line);border-radius:12px;padding:8px 4px;text-align:center;min-width:0}
.eg-stat small{display:block;font-size:10.5px;color:#9fb1c6;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.eg-stat b{display:block;font-size:15px;color:#fff6e2;font-variant-numeric:tabular-nums;line-height:1.35}
.eg-hint{font-size:12px;color:#8ea3bd;margin:10px 0 0;line-height:1.65}
.eg-raid-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:2px}
.eg-raid-badge{display:inline-block;font-size:11.5px;font-weight:800;letter-spacing:.08em;color:#8fe6ff;border:1px solid rgba(143,230,255,.4);border-radius:999px;padding:2px 9px;margin-right:6px;white-space:nowrap}
.eg-status{font-size:11.5px;padding:2px 9px;border-radius:999px;background:rgba(255,255,255,.08);color:#aebdd0;white-space:nowrap}
.eg-status.on{color:#9ff0c0}
.eg-status.off{color:#f2b6a4}
.eg-raid-my{font-size:12.5px;color:#9fb1c6;white-space:nowrap}
.eg-raid-my b{color:#fff6e2;font-variant-numeric:tabular-nums}
.eg-arena-raid{height:300px}
.eg-col{background:#f6f2ea;color:#152238;border-radius:16px;padding:12px;margin-top:2px}
.eg-col-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.eg-col-k{display:block;font-size:11px;letter-spacing:.14em;font-weight:700;color:#a9854f;text-transform:uppercase}
.eg-col-head b{font-family:var(--serif,Georgia,serif);font-size:26px;line-height:1.2;color:#152238}
.eg-col-head small{font-size:13px;color:#66748a;margin-left:6px;font-weight:600}
.eg-col .btn-ghost{color:#2c3a52;border-color:rgba(21,34,56,.22)}
.eg-col .btn-ghost:hover{background:#ece6da}
.eg-profile{background:#fff;border:1px solid rgba(21,34,56,.12);border-radius:14px;padding:10px 12px;margin-top:10px}
.eg-profile-view{display:flex;align-items:center;gap:6px;min-width:0}
.eg-prof-badge{flex:none;display:inline-flex;align-items:center}
.eg-prof-nick{font-weight:700;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.eg-prof-tag{flex:none;margin-left:auto;font-size:10.5px;font-weight:700;letter-spacing:.08em;color:#a9854f;border:1px solid rgba(169,133,79,.4);border-radius:999px;padding:1px 7px;white-space:nowrap}
.eg-prof-edit{display:flex;gap:6px;margin-top:8px}
.eg-nick-input{flex:1;min-width:0;border:1px solid rgba(21,34,56,.2);border-radius:10px;padding:8px 10px;font-size:13.5px;font-family:inherit;background:#fbf8f1;color:#152238}
.eg-nick-input:focus{outline:2px solid rgba(169,133,79,.5);outline-offset:1px}
.eg-prof-note{font-size:11.5px;color:#66748a;line-height:1.6;margin:8px 0 0}
.eg-rar-counts{display:flex;flex-wrap:wrap;gap:5px;margin-top:10px}
.eg-rc{display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:700;border-radius:999px;padding:3px 9px;background:#fff;border:1px solid rgba(21,34,56,.12);color:#2c3a52;white-space:nowrap}
.eg-rc i{width:8px;height:8px;border-radius:50%;display:inline-block}
.eg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:7px;margin-top:10px}
.eg-cell{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;background:#fff;border:1px solid rgba(21,34,56,.1);border-radius:14px;padding:8px 3px 7px;min-width:0;transition:transform .15s,box-shadow .15s;color:#152238}
.eg-cell:hover{transform:translateY(-2px);box-shadow:0 10px 18px -12px rgba(21,34,56,.45)}
.eg-cell-art{display:block;line-height:0}
.eg-cell-name{font-size:10.5px;font-weight:600;line-height:1.3;text-align:center;max-width:100%;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;word-break:keep-all}
.eg-cell-sub{font-size:9.5px;color:#8a97a8;font-weight:600;line-height:1.2}
.eg-cell.equipped{border-color:#a9854f;box-shadow:0 0 0 2px rgba(169,133,79,.35)}
.eg-cell.locked{background:#efeae0;border-style:dashed}
.eg-cell.locked .eg-cell-art{filter:brightness(0) opacity(.3)}
.eg-cell.locked .eg-cell-name{color:#8a97a8}
.eg-cell-eq{position:absolute;top:-5px;right:-3px;font-size:9px;font-weight:800;background:#a9854f;color:#fff8ec;border-radius:999px;padding:1px 6px;letter-spacing:.02em}
.eg-toast{position:fixed;left:50%;bottom:26px;transform:translate(-50%,20px);background:rgba(15,26,44,.94);color:#f6f0e3;font-size:13px;padding:10px 16px;border-radius:999px;opacity:0;pointer-events:none;transition:.25s;z-index:500;max-width:calc(100vw - 32px);text-align:center}
.eg-toast.on{opacity:1;transform:translate(-50%,0)}
.eg-modal{position:fixed;inset:0;z-index:400;display:grid;place-items:center;padding:16px}
.eg-modal-bg{position:absolute;inset:0;background:rgba(7,12,24,.82);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px)}
.eg-modal.eg-common{--rar:#8ea0b6}
.eg-modal.eg-rare{--rar:#3f7fdc}
.eg-modal.eg-epic{--rar:#8a4fdb}
.eg-modal.eg-legendary{--rar:#c9952e}
.eg-modal.eg-mythic{--rar:#b95ad8}
.eg-burst{position:absolute;left:50%;top:50%;width:0;height:0;pointer-events:none}
.eg-burst i{position:absolute;left:-3px;top:-250px;width:6px;height:250px;transform-origin:50% 250px;background:linear-gradient(to top,rgba(255,255,255,0),var(--rar,#e6d6b8));border-radius:999px;opacity:0;animation:egBurst 1.05s ease-out forwards;animation-delay:var(--d,0s)}
@keyframes egBurst{0%{opacity:0;transform:rotate(var(--a)) scaleY(.08)}22%{opacity:.95}100%{opacity:0;transform:rotate(var(--a)) scaleY(1.2)}}
.eg-card{position:relative;width:min(332px,100%);max-height:calc(100vh - 32px);overflow:auto;background:linear-gradient(180deg,#fffdf8,#f7f2e7);color:#152238;border-radius:24px;padding:24px 16px 12px;text-align:center;box-shadow:0 30px 80px -18px rgba(0,0,0,.7);border:2px solid var(--rar,#c4a26b);animation:egCardIn .42s cubic-bezier(.2,.9,.3,1.15)}
@keyframes egCardIn{0%{opacity:0;transform:scale(.72) translateY(14px)}100%{opacity:1;transform:none}}
.eg-card.eg-small{padding:20px 16px 14px;width:min(320px,100%)}
.eg-rar{display:inline-block;font-size:11.5px;font-weight:800;letter-spacing:.14em;color:#fff;background:var(--rar,#a9854f);border-radius:999px;padding:3px 12px}
.eg-card-art{display:flex;justify-content:center;margin:12px 0 6px;filter:drop-shadow(0 10px 18px rgba(0,0,0,.25))}
.eg-card-name{font-family:var(--serif,Georgia,serif);font-size:23px;margin:0;line-height:1.3;color:#152238}
.eg-card-src{font-size:12.5px;color:#66748a;margin:3px 0 0}
.eg-card-desc{font-size:13px;color:#2c3a52;line-height:1.65;margin:10px 0 0}
.eg-card-dup{font-size:13px;font-weight:700;color:#2c3a52;margin:10px 0 12px}
.eg-card-actions{display:flex;justify-content:center;gap:8px;flex-wrap:wrap}
.eg-card-actions .btn{padding:10px 16px;font-size:13.5px}
.eg-card-actions .btn-ghost{color:#2c3a52;border-color:rgba(21,34,56,.22)}
.eg-share{margin-top:6px;background:none;border:0;color:#66748a;font-size:12px;text-decoration:underline;text-underline-offset:2px;padding:5px 8px}
.eg-odds-table{width:100%;border-collapse:collapse;font-size:12px;margin-top:8px}
.eg-odds-table th,.eg-odds-table td{padding:6px 3px;text-align:center;border-bottom:1px solid rgba(21,34,56,.1);white-space:nowrap}
.eg-odds-table th{font-size:11px;color:#66748a;font-weight:700}
.eg-odds-table td:first-child,.eg-odds-table th:first-child{text-align:left;font-weight:700}
.eg-odds-note{font-size:11.5px;color:#66748a;line-height:1.6;margin:10px 0 0;text-align:left}
.eg-close-x{position:absolute;top:8px;right:10px;border:0;background:transparent;font-size:18px;line-height:1;color:#66748a;padding:6px}
.eg-close-x:focus-visible{outline:2px solid #a9854f;border-radius:8px}
@media (max-width:420px){
  .eg-wrap{padding:11px;border-radius:20px}
  .eg-tab{font-size:12.5px;gap:3px;padding:8px 2px}
  .eg-arena{height:288px}
  .eg-arena-raid{height:276px}
  .eg-egg{width:clamp(156px,46vw,188px)}
  .eg-stat b{font-size:14px}
  .eg-grid{grid-template-columns:repeat(3,1fr)}
  .eg-card-name{font-size:21px}
}
@media (prefers-reduced-motion:reduce){.eg-egg.wob,.eg-burst i,.eg-card,.eg-pop{animation:none!important}}
`;

  function injectCss() {
    var stl = document.createElement("style");
    stl.id = "egCss";
    stl.textContent = CSS;
    document.head.appendChild(stl);
  }

  /* ── 마크업 ────────────────────────────────────────── */
  var HTML =
    '<div class="eg-wrap" id="egWrap" data-mode="personal">' +
      '<div class="eg-top">' +
        '<div class="eg-tabs" role="tablist" aria-label="' + esc(L("전설의 알 모드", "Mystery Egg modes")) + '">' +
          '<button type="button" class="eg-tab" role="tab" id="egTabPersonal" aria-selected="true" aria-controls="egPanelPersonal">🥚 ' + esc(L("개인 알", "Solo")) + '</button>' +
          '<button type="button" class="eg-tab" role="tab" id="egTabRaid" aria-selected="false" aria-controls="egPanelRaid" tabindex="-1">🌍 ' + esc(L("레이드", "Raid")) + '</button>' +
          '<button type="button" class="eg-tab" role="tab" id="egTabCol" aria-selected="false" aria-controls="egPanelCol" tabindex="-1">💎 ' + esc(L("도감", "Codex")) + '</button>' +
        '</div>' +
        '<button type="button" class="eg-mute" id="egMute" aria-label="효과음 끄기" aria-pressed="false">🔊</button>' +
      '</div>' +

      '<section class="eg-panel" id="egPanelPersonal" role="tabpanel" aria-labelledby="egTabPersonal" data-theme="silver">' +
        '<div class="eg-tiers" role="group" aria-label="' + esc(L("알 등급 선택", "Choose an egg")) + '">' +
          '<button type="button" class="eg-tier" data-egg="10k" aria-pressed="true">' + esc(L("1만 번 알", "10K Egg")) + '<small>10,000</small></button>' +
          '<button type="button" class="eg-tier" data-egg="100k" aria-pressed="false">' + esc(L("10만 번 알", "100K Egg")) + '<small>100,000</small></button>' +
          '<button type="button" class="eg-tier" data-egg="1m" aria-pressed="false">' + esc(L("100만 번 알", "1M Egg")) + '<small>1,000,000</small></button>' +
        '</div>' +
        '<div class="eg-arena" id="egArena" data-theme="silver">' +
          '<canvas class="eg-fx" id="egFx" aria-hidden="true"></canvas>' +
          '<button type="button" class="eg-egg" id="egEgg" aria-label="' + esc(L("알 두드리기", "Tap the egg")) + '">' + eggSVG("p") + '</button>' +
          '<div class="eg-pops" id="egPops" aria-hidden="true"></div>' +
          '<div class="eg-combo" id="egCombo" aria-live="off"></div>' +
        '</div>' +
        '<div class="eg-prog">' +
          '<div class="eg-prog-head"><span><span class="eg-num" id="egProgText">0</span> / <span id="egProgTarget">10,000</span></span><b id="egProgPct">0%</b></div>' +
          '<div class="eg-bar" id="egBar"><i id="egBarFill"></i><span class="eg-tick" style="left:10%"></span><span class="eg-tick" style="left:25%"></span><span class="eg-tick" style="left:50%"></span><span class="eg-tick" style="left:75%"></span><span class="eg-tick" style="left:90%"></span></div>' +
          '<p class="eg-milestones" id="egMileText"></p>' +
        '</div>' +
        '<div class="eg-stats">' +
          '<div class="eg-stat"><small>' + esc(L("이 알 부화", "This egg hatched")) + '</small><b id="egStatHatch">0</b></div>' +
          '<div class="eg-stat"><small>' + esc(L("전체 부화", "Total hatches")) + '</small><b id="egStatTotal">0</b></div>' +
          '<div class="eg-stat"><small>' + esc(L("최고 콤보", "Best combo")) + '</small><b id="egStatCombo">0</b></div>' +
        '</div>' +
        '<p class="eg-hint" id="egHintPersonal"></p>' +
      '</section>' +

      '<section class="eg-panel" id="egPanelRaid" role="tabpanel" aria-labelledby="egTabRaid" hidden>' +
        '<div class="eg-raid-head">' +
          '<div><span class="eg-raid-badge" id="egRaidRound">RAID #1</span><span class="eg-status" id="egRaidStatus">' + esc(L("연결 중…", "Connecting…")) + '</span></div>' +
          '<b id="egRaidPct">0%</b>' +
        '</div>' +
        '<div class="eg-arena eg-arena-raid" id="egRaidArena" data-theme="raid">' +
          '<canvas class="eg-fx" id="egRaidFx" aria-hidden="true"></canvas>' +
          '<button type="button" class="eg-egg" id="egRaidEgg" aria-label="' + esc(L("레이드 알 두드리기", "Tap the raid egg")) + '">' + eggSVG("r") + '</button>' +
          '<div class="eg-pops" id="egRaidPops" aria-hidden="true"></div>' +
          '<div class="eg-combo" id="egRaidCombo" aria-live="off"></div>' +
        '</div>' +
        '<div class="eg-prog">' +
          '<div class="eg-prog-head"><span><span class="eg-num" id="egRaidTotal">0</span> / 1,000,000</span><span class="eg-raid-my">' + esc(L("내 기여", "My taps")) + ' <b id="egRaidMy">0</b></span></div>' +
          '<div class="eg-bar" id="egRaidBar"><i id="egRaidBarFill"></i></div>' +
          '<p class="eg-milestones" id="egRaidCum"></p>' +
        '</div>' +
        '<p class="eg-hint" id="egHintRaid"></p>' +
      '</section>' +

      '<section class="eg-panel eg-col" id="egPanelCol" role="tabpanel" aria-labelledby="egTabCol" hidden>' +
        '<div class="eg-col-head">' +
          '<div><span class="eg-col-k">' + esc(L("도감 수집률", "Collection")) + '</span><b id="egColPct">0%</b><small id="egColCount">0 / 24</small></div>' +
          '<button type="button" class="btn btn-ghost btn-sm eg-odds-btn" id="egOddsBtn">' + esc(L("확률표", "Odds")) + '</button>' +
        '</div>' +
        '<div class="eg-profile">' +
          '<div class="eg-profile-view"><span class="eg-prof-badge" id="egProfBadge"></span><span class="eg-prof-nick" id="egProfNick"></span><span class="eg-prof-tag">' + esc(L("내 프로필", "My profile")) + '</span></div>' +
          '<div class="eg-prof-edit"><input type="text" class="eg-nick-input" id="egNickInput" maxlength="20" placeholder="' + esc(L("공개 닉네임", "Public nickname")) + '" aria-label="' + esc(L("공개 닉네임", "Public nickname")) + '"><button type="button" class="btn btn-primary btn-sm" id="egNickSave">' + esc(L("닉네임 저장", "Save")) + '</button></div>' +
          '<p class="eg-prof-note" id="egProfNote"></p>' +
        '</div>' +
        '<div class="eg-rar-counts" id="egRarCounts"></div>' +
        '<div class="eg-grid" id="egGrid"></div>' +
      '</section>' +
    '</div>' +
    '<div id="egOverlayHost"></div><div class="eg-toast" id="egToast" role="status" aria-live="polite"></div>';

  root.classList.add("egg-shell");
  root.innerHTML = HTML;

  /* ── 요소 참조 ─────────────────────────────────────── */
  var $ = function (id) { return document.getElementById(id); };
  var els = {
    wrap: $("egWrap"), tabs: [$("egTabPersonal"), $("egTabRaid"), $("egTabCol")],
    panels: [$("egPanelPersonal"), $("egPanelRaid"), $("egPanelCol")],
    mute: $("egMute"),
    arena: $("egArena"), egg: $("egEgg"), pops: $("egPops"), combo: $("egCombo"), fx: $("egFx"),
    progText: $("egProgText"), progTarget: $("egProgTarget"), progPct: $("egProgPct"), bar: $("egBar"), barFill: $("egBarFill"), mileText: $("egMileText"),
    statHatch: $("egStatHatch"), statTotal: $("egStatTotal"), statCombo: $("egStatCombo"), hintPersonal: $("egHintPersonal"),
    raidArena: $("egRaidArena"), raidEgg: $("egRaidEgg"), raidPops: $("egRaidPops"), raidCombo: $("egRaidCombo"), raidFx: $("egRaidFx"),
    raidRound: $("egRaidRound"), raidStatus: $("egRaidStatus"), raidPct: $("egRaidPct"), raidTotal: $("egRaidTotal"), raidMy: $("egRaidMy"), raidBar: $("egRaidBar"), raidBarFill: $("egRaidBarFill"), raidCum: $("egRaidCum"), hintRaid: $("egHintRaid"),
    colPct: $("egColPct"), colCount: $("egColCount"), oddsBtn: $("egOddsBtn"), profBadge: $("egProfBadge"), profNick: $("egProfNick"), nickInput: $("egNickInput"), nickSave: $("egNickSave"), profNote: $("egProfNote"), rarCounts: $("egRarCounts"), grid: $("egGrid"),
    overlayHost: $("egOverlayHost")
  };

  /* ── 상태 변수 ─────────────────────────────────────── */
  var mode = "personal";
  var curEggId = "10k";
  function curEgg() { return EGG_BY_ID[curEggId]; }
  var combo = 0, lastTapAt = -1e9, lastPointerTap = -1e9, bestComboSession = 0;
  var busy = false;
  var lastDrop = null;
  var hintShot = { personal: 0, raid: 0 };
  var comboHideTimer = null;

  function Bucket(cap, rate) { this.cap = cap; this.rate = rate; this.tokens = cap; this.last = 0; }
  Bucket.prototype.take = function (now) {
    if (!this.last) this.last = now;
    var dt = Math.max(0, now - this.last) / 1000; this.last = now;
    this.tokens = Math.min(this.cap, this.tokens + dt * this.rate);
    if (this.tokens >= 1) { this.tokens -= 1; return true; }
    return false;
  };
  var buckets = { personal: new Bucket(12, 8), raid: new Bucket(12, 8) };

  /* ── 확률 ──────────────────────────────────────────── */
  function rollRarityIdx(odds, r) {
    var acc = 0;
    for (var i = 0; i < odds.length; i++) { acc += odds[i]; if (r < acc) return i; }
    return 0;
  }
  function rollBadge(key, r1, r2) {
    var odds = ODDS[key];
    var a = (r1 == null) ? Math.random() : r1;
    var b = (r2 == null) ? Math.random() : r2;
    var idx = rollRarityIdx(odds, a * 100);
    var pool = POOL[RARITY_ORDER[idx]];
    var bi = Math.max(0, Math.min(pool.length - 1, Math.floor(b * pool.length)));
    return pool[bi];
  }
  function grantBadge(b) {
    var isNew = !st.badges[b.id];
    st.badges[b.id] = (st.badges[b.id] || 0) + 1;
    st.totalHatches = (st.totalHatches || 0) + 1;
    return isNew;
  }

  /* ── 금 가기 단계 ──────────────────────────────────── */
  function stageOf(frac) {
    var s = 0;
    for (var i = 0; i < MILESTONES.length; i++) if (frac >= MILESTONES[i]) s = i + 1;
    return s;
  }
  function paintEgg(theme, frac) {
    var svg = els.egg.querySelector(".eg-egg-svg");
    if (!svg) return;
    var shell = svg.querySelector(".eg-shell");
    if (shell) shell.setAttribute("fill", "url(#egShell_p_" + theme + ")");
    var stage = stageOf(frac);
    svg.setAttribute("data-stage", String(stage));
    svg.classList.toggle("leak", stage >= 5);
    var gs = svg.querySelectorAll(".eg-crack");
    for (var i = 0; i < gs.length; i++) gs[i].classList.toggle("on", stage >= Number(gs[i].getAttribute("data-c")));
    var ticks = els.bar.querySelectorAll(".eg-tick");
    for (var t = 0; t < ticks.length; t++) ticks[t].classList.toggle("on", frac >= MILESTONES[t]);
  }

  /* ── 파티클 캔버스 ─────────────────────────────────── */
  function Fx(canvas) {
    this.cv = canvas; this.ctx = canvas.getContext ? canvas.getContext("2d") : null;
    this.parts = []; this.raf = 0; this.dpr = 1; this.w = 0; this.h = 0;
  }
  Fx.prototype.resize = function () {
    var cv = this.cv; if (!cv || !this.ctx) return;
    var r = cv.parentNode.getBoundingClientRect();
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = Math.max(1, Math.round(r.width)); this.h = Math.max(1, Math.round(r.height));
    cv.width = Math.round(this.w * this.dpr); cv.height = Math.round(this.h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  };
  Fx.prototype.burst = function (x, y, n, colors, power, shape) {
    if (!this.ctx) return;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, sp = (0.35 + Math.random() * 0.65) * (power || 3.2);
      this.parts.push({
        x: x, y: y, vx: Math.cos(a) * sp + (x - this.w / 2) * 0.012, vy: Math.sin(a) * sp - 0.8 - Math.random() * 1.2,
        life: 480 + Math.random() * 380, age: 0, size: 1.6 + Math.random() * 3.2,
        color: colors[Math.floor(Math.random() * colors.length)], shape: shape || "dot", rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.3
      });
    }
    this.start();
  };
  Fx.prototype.start = function () {
    if (this.raf || !this.ctx) return;
    var self = this, last = performance.now();
    function frame(t) {
      var dt = Math.min(48, t - last); last = t;
      var ctx = self.ctx;
      ctx.clearRect(0, 0, self.w, self.h);
      var alive = 0;
      for (var i = 0; i < self.parts.length; i++) {
        var p = self.parts[i]; p.age += dt;
        if (p.age >= p.life) continue;
        p.x += p.vx * dt * 0.06; p.y += p.vy * dt * 0.06; p.vy += 0.045 * dt * 0.06; p.rot += p.vr;
        var k = 1 - p.age / p.life;
        ctx.globalAlpha = Math.max(0, k);
        ctx.fillStyle = p.color;
        if (p.shape === "shard") {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.beginPath(); ctx.moveTo(0, -p.size * 1.5); ctx.lineTo(p.size, p.size); ctx.lineTo(-p.size * 0.8, p.size * 0.7); ctx.closePath(); ctx.fill();
          ctx.restore();
        } else if (p.shape === "star") {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.beginPath();
          for (var s = 0; s < 8; s++) { var rr = s % 2 ? p.size * 0.45 : p.size * 1.5, ang = s * Math.PI / 4; ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); }
          ctx.closePath(); ctx.fill(); ctx.restore();
        } else {
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.5 + 0.5 * k), 0, Math.PI * 2); ctx.fill();
        }
        alive++;
      }
      ctx.globalAlpha = 1;
      self.parts = self.parts.filter(function (p) { return p.age < p.life; });
      self.raf = self.parts.length ? requestAnimationFrame(frame) : 0;
      if (!self.parts.length) ctx.clearRect(0, 0, self.w, self.h);
    }
    this.raf = requestAnimationFrame(frame);
  };
  var fxP = new Fx(els.fx), fxR = new Fx(els.raidFx);
  function themeColors(theme) {
    if (theme === "aurora") return ["#c9b6ff", "#8fa8ff", "#ffffff", "#6fd6ff"];
    if (theme === "cosmic") return ["#ffe08a", "#ffc14d", "#ffffff", "#d9962f"];
    if (theme === "raid") return ["#8fe6ff", "#59b6ff", "#ffffff", "#c9f2ff"];
    return ["#ffffff", "#dfe7f0", "#a9b8c9", "#f6e7c4"];
  }
  function rarityColors(r) {
    var R = RARITY[r];
    return [R.c1, R.c2, R.rim, R.c3 || "#ffffff"];
  }

  /* ── 팝업 텍스트 ───────────────────────────────────── */
  function pop(host, x, y, text, cls) {
    var s = document.createElement("span");
    s.className = "eg-pop" + (cls ? " " + cls : "");
    s.textContent = text;
    s.style.left = Math.max(14, Math.min(host.clientWidth - 14, x)) + "px";
    s.style.top = Math.max(14, Math.min(host.clientHeight - 14, y)) + "px";
    host.appendChild(s);
    setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 760);
  }
  function showCombo(el, n) {
    if (n >= 2) {
      el.textContent = "🔥 " + n + (n >= 15 ? " · ×" + (1 + Math.min(3, Math.floor(n / 15))) : "");
      el.classList.add("on");
    } else el.classList.remove("on");
    clearTimeout(comboHideTimer);
    comboHideTimer = setTimeout(function () { els.combo.classList.remove("on"); els.raidCombo.classList.remove("on"); }, 1600);
  }
  function wobble(el) {
    el.classList.remove("wob");
    void el.offsetWidth;
    el.classList.add("wob");
  }

  /* ── 개인 알 클릭 ──────────────────────────────────── */
  function gainFor(now) {
    if (now - lastTapAt <= COMBO_WINDOW) combo += 1; else combo = 1;
    lastTapAt = now;
    if (combo > st.bestCombo) st.bestCombo = combo;
    var bonus = Math.min(3, Math.floor(combo / 15));
    var critChance = 0.05 + Math.min(0.05, combo * 0.0005);
    var crit = Math.random() < critChance;
    return { gain: (1 + bonus) * (crit ? CRIT_MULT : 1), crit: crit, bonus: bonus };
  }
  function tapPersonal(now, x, y) {
    var egg = curEgg(), e = st.eggs[egg.id];
    var g = gainFor(now);
    var gain = Math.min(g.gain, egg.target - e.p);
    var prevFrac = e.p / egg.target;
    e.p += gain;
    var frac = e.p / egg.target;
    sfxTap(combo, g.crit);
    wobble(els.egg);
    fxP.burst(x, y, g.crit ? 16 : 7, themeColors(egg.theme), g.crit ? 5.2 : 3.2, g.crit ? "star" : "dot");
    pop(els.pops, x, y - 8, (g.crit ? "CRITICAL +" : "+") + fmt(gain), g.crit ? "crit" : "");
    showCombo(els.combo, combo);
    paintEgg(egg.theme, frac);
    updatePersonalUI();
    var ps = stageOf(prevFrac), ns = stageOf(frac);
    if (ns > ps && frac < 1) {
      sfxCrack(ns);
      var rc = els.arena.getBoundingClientRect();
      fxP.burst(rc.width / 2, rc.height * 0.45, 14, ["#ffffff", "#e6d6b8", "#c4a26b"], 4.6, "shard");
      pop(els.pops, rc.width / 2, rc.height * 0.3, L("금이 갔다! " + Math.round(MILESTONES[ns - 1] * 100) + "%", "Cracked! " + Math.round(MILESTONES[ns - 1] * 100) + "%"), "crit");
    }
    if (e.p >= egg.target) hatchPersonal(egg);
    scheduleSave();
  }
  function tapRaid(now, x, y) {
    var g = gainFor(now);
    raid.pending += g.gain;
    sfxTap(combo, g.crit);
    wobble(els.raidEgg);
    fxR.burst(x, y, g.crit ? 16 : 7, themeColors("raid"), g.crit ? 5.2 : 3.2, g.crit ? "star" : "dot");
    pop(els.raidPops, x, y - 8, (g.crit ? "CRITICAL +" : "+") + fmt(g.gain), g.crit ? "crit" : "");
    showCombo(els.raidCombo, combo);
    renderRaid();
    if (raid.pending >= 30 || Date.now() - raid.lastFlush >= FLUSH_MS) raidFlush(false);
  }
  function tapAt(m, clientX, clientY, rect, target) {
    if (busy) return;
    if (DEV && devFreeze) return;
    var now = performance.now();
    var x = clientX - rect.left, y = clientY - rect.top;
    var b = buckets[m];
    if (!b.take(now)) {
      if (now - hintShot[m] > 1400) {
        hintShot[m] = now; sfxDeny();
        pop(m === "personal" ? els.pops : els.raidPops, x, y - 8, L("너무 빨라요!", "Too fast!"), "warn");
      }
      return;
    }
    if (m === "personal") tapPersonal(now, x, y); else tapRaid(now, x, y);
  }

  /* ── 부화 연출 ─────────────────────────────────────── */
  function unlockedPct() { return unlockedCount() / BADGES.length; }
  function showHatchOverlay(opt) {
    busy = true;
    var b = opt.badge, newCount = st.badges[b.id] || 1;
    var equipLabel;
    if (st.equipped === b.id) equipLabel = L("이미 장착 중 ✓", "Equipped ✓");
    else if (st.equipped) equipLabel = L("대표 배지로 교체", "Swap as my badge");
    else equipLabel = L("대표 배지로 장착", "Wear as my badge");
    var burst = "";
    for (var i = 0; i < 14; i++) burst += '<i style="--a:' + (i * (360 / 14)) + 'deg;--d:' + (i * 14) + 'ms"></i>';
    var size = b.rarity === "mythic" || b.rarity === "legendary" ? 136 : 124;
    els.overlayHost.innerHTML =
      '<div class="eg-modal eg-' + b.rarity + '" role="dialog" aria-modal="true" aria-label="' + esc(L("알 부화!", "Egg hatched!")) + '">' +
        '<div class="eg-modal-bg" data-act="close"></div>' +
        '<div class="eg-burst" aria-hidden="true">' + burst + '</div>' +
        '<div class="eg-card">' +
          '<button type="button" class="eg-close-x" data-act="close" aria-label="' + esc(L("닫기", "Close")) + '">✕</button>' +
          '<div class="eg-rar">' + esc(rname(b.rarity)) + '</div>' +
          '<div class="eg-card-art">' + badgeArt(b, size) + '</div>' +
          '<h3 class="eg-card-name">' + esc(bname(b)) + '</h3>' +
          '<p class="eg-card-src">' + esc(opt.sourceLabel) + '</p>' +
          '<p class="eg-card-desc">' + esc(bdesc(b)) + '</p>' +
          '<p class="eg-card-dup">' + esc(opt.isNew ? L("🎉 첫 발견! 도감 " + unlockedCount() + "/" + BADGES.length + " (" + pctStr(unlockedPct()) + ")", "🎉 New! Codex " + unlockedCount() + "/" + BADGES.length + " (" + pctStr(unlockedPct()) + ")") : L("중복 획득 ×" + newCount, "Duplicate ×" + newCount)) + '</p>' +
          '<div class="eg-card-actions">' +
            '<button type="button" class="btn btn-gold eg-equip" data-act="equip"' + (st.equipped === b.id ? " disabled" : "") + '>' + esc(equipLabel) + '</button>' +
            '<button type="button" class="btn btn-ghost eg-ok" data-act="close">' + esc(L("확인", "OK")) + '</button>' +
          '</div>' +
          '<button type="button" class="eg-share" data-act="share">' + esc(L("결과 공유하기", "Share result")) + '</button>' +
        '</div>' +
      '</div>';
    var modal = els.overlayHost.querySelector(".eg-modal");
    modal.addEventListener("click", function (ev) {
      var t = ev.target.closest ? ev.target.closest("[data-act]") : null;
      if (!t) return;
      var act = t.getAttribute("data-act");
      if (act === "equip") {
        equipBadge(b.id);
        t.disabled = true; t.textContent = L("장착 완료 ✓", "Equipped ✓");
      } else if (act === "share") {
        var txt = "🥚 " + L("전설의 알", "Mystery Egg") + " · " + rname(b.rarity) + " " + bname(b) + " " + b.emoji + " " +
          L("획득! (" + opt.sourceLabel + ") 도감 " + unlockedCount() + "/" + BADGES.length, "unlocked! (" + opt.sourceLabel + ") Codex " + unlockedCount() + "/" + BADGES.length);
        var url = location.origin + location.pathname;
        if (typeof window.QAShare === "function") window.QAShare("전설의 알", txt, url);
        else if (typeof window.QACopy === "function") window.QACopy(txt + " " + url, "복사되었습니다");
      } else if (act === "close") closeOverlay();
    });
    function onKey(ev) { if (ev.key === "Escape") { closeOverlay(); } }
    document.addEventListener("keydown", onKey);
    modal._onKey = onKey;
    var okBtn = modal.querySelector(".eg-ok");
    if (okBtn) { try { okBtn.focus({ preventScroll: true }); } catch (e) {} }
    function closeOverlay() {
      document.removeEventListener("keydown", onKey);
      els.overlayHost.innerHTML = "";
      busy = false;
      if (opt.onClose) opt.onClose();
    }
    modal._close = closeOverlay;
  }
  function hatchPersonal(egg) {
    var e = st.eggs[egg.id];
    var drop = rollBadge(egg.id);
    var isNew = grantBadge(drop);
    e.hatches += 1; e.p = 0;
    lastDrop = { id: drop.id, rarity: drop.rarity, isNew: isNew, at: Date.now() };
    saveState();
    sfxHatch(RARITY_ORDER.indexOf(drop.rarity));
    paintEgg(egg.theme, 0);
    refreshAll();
    showHatchOverlay({
      badge: drop, isNew: isNew,
      sourceLabel: L(egg.ko + "에서 부화", "Hatched from the " + egg.en),
      onClose: function () { registerRecord(drop); refreshAll(); }
    });
  }
  function registerRecord(badge) {
    if (DEV) return;
    var host = $("eggRecordHost");
    if (!host || !window.PGLeaderboard || typeof window.PGLeaderboard.attach !== "function") return;
    host.hidden = false;
    host.innerHTML = "";
    var stat = $("eggBoardStatic"); if (stat) stat.hidden = true;
    var detail = rname(badge.rarity) + " · " + badge.ko;
    try {
      window.PGLeaderboard.attach(host, TEST_ID, st.totalHatches, detail);
    } catch (e) {}
  }

  /* ── 개인 알 UI ────────────────────────────────────── */
  function updatePersonalUI() {
    var egg = curEgg(), e = st.eggs[egg.id], frac = e.p / egg.target;
    els.progText.textContent = fmt(e.p);
    els.progTarget.textContent = fmt(egg.target);
    els.progPct.textContent = pctStr(frac);
    els.barFill.style.width = Math.min(100, frac * 100).toFixed(2) + "%";
    els.statHatch.textContent = L(fmt(e.hatches) + "회", fmt(e.hatches));
    els.statTotal.textContent = L(fmt(st.totalHatches) + "회", fmt(st.totalHatches));
    els.statCombo.textContent = fmt(st.bestCombo);
    var nextIdx = -1;
    for (var i = 0; i < MILESTONES.length; i++) if (frac < MILESTONES[i]) { nextIdx = i; break; }
    els.mileText.textContent = nextIdx >= 0
      ? L("다음 금 가는 지점: " + Math.round(MILESTONES[nextIdx] * 100) + "% — 금 간 곳은 10% · 25% · 50% · 75% · 90%", "Next crack at " + Math.round(MILESTONES[nextIdx] * 100) + "% — cracks at 10% · 25% · 50% · 75% · 90%")
      : L("99% — 곧 부화합니다!", "Almost there — hatch incoming!");
    els.hintPersonal.textContent = L(
      "알을 계속 두드리세요. 빠르게 두드리면 콤보 보너스(15콤보마다 +1, 최대 +3), 가끔 크리티컬(×5)이 터집니다. 진행도는 이 브라우저에 자동 저장되고, 초당 8회를 넘는 클릭은 반영되지 않습니다.",
      "Keep tapping. Fast taps build a combo bonus (+1 every 15 combo, up to +3) and occasional criticals (×5). Progress saves in this browser; clicks beyond 8 per second are not counted.");
  }
  function selectEgg(id) {
    if (!EGG_BY_ID[id]) return;
    curEggId = id;
    var tiers = root.querySelectorAll(".eg-tier");
    for (var i = 0; i < tiers.length; i++) tiers[i].setAttribute("aria-pressed", tiers[i].getAttribute("data-egg") === id ? "true" : "false");
    var egg = curEgg();
    els.panels[0].setAttribute("data-theme", egg.theme);
    paintEgg(egg.theme, st.eggs[id].p / egg.target);
    updatePersonalUI();
    sfxUi();
  }

  /* ── 레이드 (Firestore REST 누적 델타) ─────────────── */
  var API_KEY = "AIzaSyAOREa3LeiJUOWNmZ9IxvPck3CQTOZ-hhA";
  var RAID_DOC = "projects/atelier-select/databases/(default)/documents/analytics/playground_egg_raid_v1";
  var RAID_URL = "https://firestore.googleapis.com/v1/" + RAID_DOC;
  var COMMIT_URL = "https://firestore.googleapis.com/v1/projects/atelier-select/databases/(default)/documents:commit";
  var FLUSH_MS = 3000, POLL_MS = 20000, FLUSH_MAX = 60;
  var raid = { pending: 0, lastFlush: 0, syncing: false, online: null, lastSyncAt: 0, pollTimer: 0 };
  var devRaidMock = null;

  function serverTotalNow() { return (typeof st.raid.lastTotal === "number" ? st.raid.lastTotal : 0) + raid.pending; }
  function raidRoundOf(total) { return Math.floor(total / RAID_TARGET) + 1; }

  function raidRead(cb) {
    if (DEV) { cb(null, devRaidMock == null ? (st.raid.lastTotal || 0) : devRaidMock); return; }
    if (typeof fetch !== "function") { cb(new Error("no-fetch")); return; }
    fetch(RAID_URL + "?key=" + API_KEY, { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
      .then(function (j) {
        var f = j && j.fields ? j.fields : {};
        var n = f.count && f.count.integerValue ? Number(f.count.integerValue) : 0;
        cb(null, isFinite(n) ? n : 0);
      })
      .catch(function (e) { cb(e); });
  }
  function raidFlush(force) {
    if (DEV) {
      if (raid.pending > 0 && devRaidMock != null) {
        var d0 = raid.pending; raid.pending = 0; devRaidMock += d0;
        if (!st.raid.round) st.raid.round = raidRoundOf(st.raid.lastTotal || 0) || 1;
        st.raid.my += d0;
        onServerTotal(devRaidMock, true);
      } else if (raid.pending > 0) { raid.pending = 0; }
      return;
    }
    if (raid.pending <= 0) return;
    var now = Date.now();
    if (!force && now - raid.lastFlush < FLUSH_MS) return;
    if (raid.syncing) return;
    var delta = Math.min(raid.pending, FLUSH_MAX);
    raid.pending -= delta; raid.lastFlush = now; raid.syncing = true;
    renderRaid();
    fetch(COMMIT_URL + "?key=" + API_KEY, {
      method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true,
      body: JSON.stringify({ writes: [{ transform: { document: RAID_DOC, fieldTransforms: [{ fieldPath: "count", increment: { integerValue: String(delta) } }] } }] })
    }).then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
      .then(function () {
        raid.syncing = false; raid.online = true; raid.lastSyncAt = Date.now();
        if (!st.raid.round) st.raid.round = raidRoundOf(st.raid.lastTotal || 0) || 1;
        st.raid.my += delta;
        saveState();
        renderRaid();
        raidRead(function (err, total) { if (!err) onServerTotal(total, true); });
      })
      .catch(function () {
        raid.syncing = false; raid.online = false; raid.pending += delta;
        renderRaid();
      });
  }
  function onServerTotal(total, fromOwnFlush) {
    var prevLast = st.raid.lastTotal;
    if (prevLast == null || total >= prevLast) st.raid.lastTotal = total;
    var round = raidRoundOf(st.raid.lastTotal || 0);
    if (!st.raid.round) { st.raid.round = round; st.raid.my = 0; }
    else if (round > st.raid.round) {
      var prev = st.raid.round, prevMy = st.raid.my;
      st.raid.round = round; st.raid.my = 0;
      if (prev >= 1 && prevMy > 0 && st.raid.claimed.indexOf(prev) === -1) {
        st.raid.claimed.push(prev);
        var drop = rollBadge("raid");
        var isNew = grantBadge(drop);
        lastDrop = { id: drop.id, rarity: drop.rarity, isNew: isNew, at: Date.now() };
        saveState();
        sfxHatch(RARITY_ORDER.indexOf(drop.rarity));
        renderRaid(); refreshAll();
        showHatchOverlay({
          badge: drop, isNew: isNew,
          sourceLabel: L("레이드 알 #" + prev + " 부화 보상 (내 기여 " + fmt(prevMy) + "회)", "Raid Egg #" + prev + " reward (my taps: " + fmt(prevMy) + ")"),
          onClose: function () { refreshAll(); }
        });
        return;
      }
    }
    saveState();
    renderRaid();
  }
  function paintRaidEgg(frac) {
    var svg = els.raidEgg ? els.raidEgg.querySelector(".eg-egg-svg") : null;
    if (!svg) return;
    var stage = stageOf(frac);
    svg.setAttribute("data-stage", String(stage));
    svg.classList.toggle("leak", stage >= 5);
    var gs = svg.querySelectorAll(".eg-crack");
    for (var i = 0; i < gs.length; i++) gs[i].classList.toggle("on", stage >= Number(gs[i].getAttribute("data-c")));
  }
  function renderRaid() {
    var total = serverTotalNow();
    var round = raidRoundOf(total);
    var inRound = total % RAID_TARGET;
    els.raidRound.textContent = "RAID #" + round;
    els.raidTotal.textContent = fmt(inRound);
    els.raidPct.textContent = pctStr(inRound / RAID_TARGET);
    els.raidCum.textContent = L(
      "이번 라운드 진행 " + fmt(inRound) + " / 1,000,000 · 지금까지 누적 합산 " + fmt(total) + "회" + (round > 1 ? " · " + (round - 1) + "라운드 부화 완료" : ""),
      "This round " + fmt(inRound) + " / 1,000,000 · all-time " + fmt(total) + " taps" + (round > 1 ? " · " + (round - 1) + " round(s) hatched" : ""));
    els.raidBarFill.style.width = Math.min(100, (inRound / RAID_TARGET) * 100).toFixed(2) + "%";
    var my = (st.raid.my || 0) + raid.pending;
    els.raidMy.textContent = fmt(my);
    paintRaidEgg(inRound / RAID_TARGET);
    var stCls = "eg-status", stTxt;
    if (DEV) { stTxt = L("개발 모드 · 모의 카운터", "Dev mode · mock counter"); }
    else if (raid.online === true) { stTxt = L("● 실시간 연결됨", "● Live"); stCls += " on"; }
    else if (raid.online === false) { stTxt = L("오프라인 · 로컬 표시 중", "Offline · local only"); stCls += " off"; }
    else stTxt = L("연결 중…", "Connecting…");
    els.raidStatus.className = stCls;
    els.raidStatus.textContent = stTxt;
  }
  var pollCount = 0;
  function startRaidPolling() {
    if (raid.pollTimer) return;
    raid.pollTimer = setInterval(function () {
      if (document.hidden) return;
      if (raid.pending > 0 && Date.now() - raid.lastFlush >= FLUSH_MS) raidFlush(false);
      pollCount++;
      if (pollCount >= Math.round(POLL_MS / 1000)) { pollCount = 0; if (raid.pending === 0) pollServerRaid(); }
    }, 1000);
  }
  function pollServerRaid() {
    raidRead(function (err, total) {
      if (err) { raid.online = false; renderRaid(); return; }
      if (!DEV) { raid.online = true; raid.lastSyncAt = Date.now(); }
      onServerTotal(total, false);
    });
  }
  function initRaid() {
    if (DEV && devRaidMock == null) devRaidMock = st.raid.lastTotal || 0;
    renderRaid();
    pollServerRaid();
    startRaidPolling();
  }

  /* ── 도감 · 프로필 ─────────────────────────────────── */
  function rarityCss(k) { return RARITY[k].ink; }
  function renderCollection() {
    var got = unlockedCount(), frac = got / BADGES.length;
    els.colPct.textContent = pctStr(frac);
    els.colCount.textContent = got + " / " + BADGES.length;
    var rc = "";
    for (var i = 0; i < RARITY_ORDER.length; i++) {
      var k = RARITY_ORDER[i], R = RARITY[k];
      rc += '<span class="eg-rc"><i style="background:' + R.c2 + '"></i>' + esc(rname(k)) + ' ' + rarityOwned(k) + '/' + POOL[k].length + '</span>';
    }
    els.rarCounts.innerHTML = rc;
    var html = "";
    for (var j = 0; j < BADGES.length; j++) {
      var b = BADGES[j], cnt = st.badges[b.id] || 0, unlocked = cnt > 0, eq = st.equipped === b.id;
      html += '<button type="button" class="eg-cell' + (unlocked ? "" : " locked") + (eq ? " equipped" : "") + '" data-badge="' + b.id + '" aria-label="' + esc(unlocked ? bname(b) + " · " + rname(b.rarity) + (eq ? " · 장착 중" : "") : L("미발견 " + rname(b.rarity) + " 배지", "Undiscovered " + rname(b.rarity) + " badge")) + '">' +
        (eq ? '<span class="eg-cell-eq">' + esc(L("장착", "ON")) + '</span>' : '') +
        '<span class="eg-cell-art">' + badgeArt(b, 54) + '</span>' +
        '<span class="eg-cell-name">' + esc(unlocked ? bname(b) : "???") + '</span>' +
        '<span class="eg-cell-sub" style="color:' + (unlocked ? rarityCss(b.rarity) : "#9aa6b6") + '">' + esc(rname(b.rarity)) + (unlocked ? " ×" + cnt : "") + '</span>' +
        '</button>';
    }
    els.grid.innerHTML = html;
    renderProfile();
  }
  function renderProfile() {
    var nick = getNick(), eb = st.equipped ? BADGE_BY_ID[st.equipped] : null;
    els.profBadge.innerHTML = eb ? badgeArt(eb, 30) : "";
    els.profNick.textContent = nick ? nick : L("닉네임 없음", "No nickname yet");
    if (document.activeElement !== els.nickInput) els.nickInput.value = nick;
    els.profNote.textContent = L(
      "닉네임을 설정하면 랭킹 닉네임 옆에 배지를 달 수 있어요. PLAYGROUND는 로그인 계정 없이 이 브라우저에 저장한 공개 닉네임을 프로필로 쓰며, 대표 배지는 기록 보드에 등록되는 기록에 함께 붙습니다.",
      "Set a public nickname and your badge appears next to it on the boards. PLAYGROUND has no account login: the nickname saved in this browser is your profile, and the badge you wear travels with records you submit.");
  }
  function equipBadge(id) {
    if (!id || !BADGE_BY_ID[id] || !st.badges[id]) return false;
    st.equipped = id;
    saveState();
    renderCollection();
    if (window.PGLeaderboard && typeof window.PGLeaderboard.refreshBadges === "function") window.PGLeaderboard.refreshBadges();
    sfxUi();
    toast(L("대표 배지로 장착했습니다 · 기록 보드 닉네임 옆에 표시됩니다", "Badge equipped — it now shows next to your name on the boards"));
    return true;
  }
  function unequipBadge() {
    st.equipped = null; saveState(); renderCollection();
    if (window.PGLeaderboard && typeof window.PGLeaderboard.refreshBadges === "function") window.PGLeaderboard.refreshBadges();
    toast(L("대표 배지 장착을 해제했습니다", "Badge removed"));
  }
  function openBadgeModal(b) {
    var cnt = st.badges[b.id] || 0;
    if (!cnt) {
      toast(L("아직 발견하지 못한 " + rname(b.rarity) + " 배지예요", "An undiscovered " + rname(b.rarity) + " badge"));
      return;
    }
    var eq = st.equipped === b.id;
    els.overlayHost.innerHTML =
      '<div class="eg-modal eg-' + b.rarity + '" role="dialog" aria-modal="true" aria-label="' + esc(bname(b)) + '">' +
        '<div class="eg-modal-bg" data-act="close"></div>' +
        '<div class="eg-card eg-small">' +
          '<button type="button" class="eg-close-x" data-act="close" aria-label="' + esc(L("닫기", "Close")) + '">✕</button>' +
          '<div class="eg-rar">' + esc(rname(b.rarity)) + '</div>' +
          '<div class="eg-card-art">' + badgeArt(b, 112) + '</div>' +
          '<h3 class="eg-card-name">' + esc(bname(b)) + '</h3>' +
          '<p class="eg-card-src">' + esc(L("획득 " + cnt + "회", "Obtained ×" + cnt)) + '</p>' +
          '<p class="eg-card-desc">' + esc(bdesc(b)) + '</p>' +
          '<div class="eg-card-actions" style="margin-top:12px">' +
            (eq ? '<button type="button" class="btn btn-ghost eg-unequip" data-act="unequip">' + esc(L("장착 해제", "Remove badge")) + '</button>'
                : '<button type="button" class="btn btn-gold eg-equip" data-act="equip">' + esc(L("대표 배지로 장착", "Wear as my badge")) + '</button>') +
            '<button type="button" class="btn btn-ghost" data-act="close">' + esc(L("닫기", "Close")) + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    var modal = els.overlayHost.querySelector(".eg-modal");
    modal.addEventListener("click", function (ev) {
      var t = ev.target.closest ? ev.target.closest("[data-act]") : null;
      if (!t) return;
      var act = t.getAttribute("data-act");
      if (act === "equip") { equipBadge(b.id); close(); }
      else if (act === "unequip") { unequipBadge(); close(); }
      else if (act === "close") close();
    });
    function onKey(ev) { if (ev.key === "Escape") close(); }
    document.addEventListener("keydown", onKey);
    function close() { document.removeEventListener("keydown", onKey); els.overlayHost.innerHTML = ""; }
    var eb = modal.querySelector(".eg-equip");
    if (eb) { try { eb.focus({ preventScroll: true }); } catch (e) {} }
  }
  function oddsTableHTML() {
    var keys = ["10k", "100k", "1m", "raid"];
    var labels = { "10k": L("1만 번 알", "10K Egg"), "100k": L("10만 번 알", "100K Egg"), "1m": L("100만 번 알", "1M Egg"), "raid": L("레이드 알", "Raid Egg") };
    var h = '<table class="eg-odds-table"><thead><tr><th>' + esc(L("알", "Egg")) + '</th>';
    for (var i = 0; i < RARITY_ORDER.length; i++) h += '<th style="color:' + RARITY[RARITY_ORDER[i]].ink + '">' + esc(rname(RARITY_ORDER[i])) + '</th>';
    h += '</tr></thead><tbody>';
    for (var r = 0; r < keys.length; r++) {
      var o = ODDS[keys[r]];
      h += '<tr><td>' + esc(labels[keys[r]]) + '</td>';
      for (var c = 0; c < o.length; c++) h += '<td>' + pctStr(o[c] / 100) + '</td>';
      h += '</tr>';
    }
    h += '</tbody></table>';
    return h;
  }
  function openOddsModal() {
    var note1 = L(
      "· 같은 등급 안의 배지들은 모두 같은 확률로 나옵니다. (일반 6종이면 등급 확률 ÷ 6)",
      "· Every badge within a rarity is equally likely (common: odds ÷ 6).");
    var note2 = L(
      "· 부화할 때마다 매번 새로 뽑으며, 이미 가진 배지가 나오면 도감 횟수만 올라갑니다.",
      "· Each hatch is an independent roll; duplicates only add to the codex count.");
    var note3 = L(
      "· 1만 → 10만 → 100만 알로 갈수록 높은 등급 확률이 커집니다.",
      "· Higher eggs (10K → 100K → 1M) raise the odds of rarer tiers.");
    els.overlayHost.innerHTML =
      '<div class="eg-modal eg-small" role="dialog" aria-modal="true" aria-label="' + esc(L("희귀도 확률표", "Rarity odds")) + '">' +
        '<div class="eg-modal-bg" data-act="close"></div>' +
        '<div class="eg-card eg-small" style="--rar:#a9854f;text-align:left">' +
          '<button type="button" class="eg-close-x" data-act="close" aria-label="' + esc(L("닫기", "Close")) + '">✕</button>' +
          '<h3 class="eg-card-name" style="font-size:20px;text-align:center;margin-bottom:2px">' + esc(L("희귀도 확률표", "Rarity odds")) + '</h3>' +
          '<p class="eg-card-src" style="text-align:center">' + esc(L("알 등급별 부화 확률 (배지 24종)", "Hatch odds by egg (24 badges)")) + '</p>' +
          oddsTableHTML() +
          '<p class="eg-odds-note">' + esc(note1) + '<br>' + esc(note2) + '<br>' + esc(note3) + '</p>' +
          '<div class="eg-card-actions" style="margin-top:10px"><button type="button" class="btn btn-ghost eg-ok" data-act="close">' + esc(L("확인", "OK")) + '</button></div>' +
        '</div>' +
      '</div>';
    var modal = els.overlayHost.querySelector(".eg-modal");
    modal.addEventListener("click", function (ev) {
      var t = ev.target.closest ? ev.target.closest("[data-act]") : null;
      if (t) close();
    });
    function onKey(ev) { if (ev.key === "Escape") close(); }
    document.addEventListener("keydown", onKey);
    function close() { document.removeEventListener("keydown", onKey); els.overlayHost.innerHTML = ""; }
    var ok = modal.querySelector(".eg-ok");
    if (ok) { try { ok.focus({ preventScroll: true }); } catch (e) {} }
  }

  /* ── 탭 전환 ───────────────────────────────────────── */
  function setMode(m) {
    if (mode === m) return;
    mode = m;
    els.wrap.setAttribute("data-mode", m);
    var ids = ["personal", "raid", "collection"];
    for (var i = 0; i < 3; i++) {
      var on = ids[i] === m;
      els.tabs[i].setAttribute("aria-selected", on ? "true" : "false");
      els.tabs[i].tabIndex = on ? 0 : -1;
      els.panels[i].hidden = !on;
    }
    if (m === "raid") { fxR.resize(); pollServerRaid(); }
    if (m === "collection") { renderCollection(); }
    if (m === "personal") { fxP.resize(); updatePersonalUI(); }
    sfxUi();
  }
  function refreshAll() {
    updatePersonalUI();
    renderCollection();
    renderRaid();
  }

  /* ── 이벤트 연결 ───────────────────────────────────── */
  function bindTap(el, m) {
    el.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.preventDefault();
      lastPointerTap = Date.now();
      var r = el.getBoundingClientRect();
      tapAt(m, e.clientX, e.clientY, r, el);
    });
    el.addEventListener("click", function (e) {
      if (e.detail !== 0) return;
      if (Date.now() - lastPointerTap < 700) return;
      var r = el.getBoundingClientRect();
      tapAt(m, r.left + r.width / 2, r.top + r.height * 0.45, r, el);
    });
    el.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  }
  bindTap(els.egg, "personal");
  bindTap(els.raidEgg, "raid");

  els.tabs[0].addEventListener("click", function () { setMode("personal"); });
  els.tabs[1].addEventListener("click", function () { setMode("raid"); });
  els.tabs[2].addEventListener("click", function () { setMode("collection"); });
  for (var ti = 0; ti < 3; ti++) {
    (function (idx) {
      els.tabs[idx].addEventListener("keydown", function (e) {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        var n = (idx + (e.key === "ArrowRight" ? 1 : 2)) % 3;
        els.tabs[n].focus(); setMode(["personal", "raid", "collection"][n]);
      });
    })(ti);
  }
  els.mute.addEventListener("click", function () {
    muted = !muted;
    try { localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch (e) {}
    renderMute();
    if (!muted) sfxUi();
  });
  var tierBtns = root.querySelectorAll(".eg-tier");
  for (var tb = 0; tb < tierBtns.length; tb++) {
    (function (btn) { btn.addEventListener("click", function () { selectEgg(btn.getAttribute("data-egg")); }); })(tierBtns[tb]);
  }
  els.grid.addEventListener("click", function (ev) {
    var cell = ev.target.closest ? ev.target.closest("[data-badge]") : null;
    if (!cell) return;
    var b = BADGE_BY_ID[cell.getAttribute("data-badge")];
    if (b) openBadgeModal(b);
  });
  els.oddsBtn.addEventListener("click", function () { sfxUi(); openOddsModal(); });
  els.nickSave.addEventListener("click", function () {
    var raw = String(els.nickInput.value || "");
    var v = raw.trim();
    if (raw.length > 0 && !v) { toast(L("공백만으로는 닉네임을 저장할 수 없습니다.", "Nickname cannot be blank.")); els.nickInput.focus(); return; }
    if (v && window.PGLeaderboard && typeof window.PGLeaderboard.isCleanNick === "function" && !window.PGLeaderboard.isCleanNick(v)) {
      toast(L("부적절한 단어가 포함되어 사용할 수 없는 닉네임입니다.", "That nickname contains a blocked word.")); els.nickInput.focus(); return;
    }
    setNick(v.slice(0, 20));
    var inputs = document.querySelectorAll(".lb-nick, .nick-input");
    for (var i = 0; i < inputs.length; i++) inputs[i].value = v.slice(0, 20);
    if (window.PGLeaderboard && typeof window.PGLeaderboard.refreshBadges === "function") window.PGLeaderboard.refreshBadges();
    renderProfile();
    sfxUi();
    toast(v ? L("닉네임이 저장되었습니다", "Nickname saved") : L("닉네임을 비웠습니다", "Nickname cleared"));
  });
  els.nickInput.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); els.nickSave.click(); } });

  window.addEventListener("resize", function () { fxP.resize(); fxR.resize(); });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { saveState(); if (raid.pending > 0) raidFlush(true); }
    else if (mode === "raid") pollServerRaid();
  });
  window.addEventListener("pagehide", function () { saveState(); if (raid.pending > 0) raidFlush(true); });

  /* ── 개발 검증 훅 (?dev=1 에서만 상태 변경 가능) ────── */
  var devFreeze = false;
  window.PGEgg = {
    snapshot: function () {
      var egg = curEgg(), e = st.eggs[egg.id], frac = e.p / egg.target;
      return {
        mode: mode, busy: busy, egg: curEggId, target: egg.target, progress: e.p, pct: Math.round(frac * 1000) / 10,
        stage: stageOf(frac), combo: combo, bestCombo: st.bestCombo,
        totalHatches: st.totalHatches, owned: unlockedCount(), totalBadges: BADGES.length, equipped: st.equipped,
        badges: JSON.parse(JSON.stringify(st.badges)),
        raid: { total: serverTotalNow(), pending: raid.pending, round: st.raid.round, my: st.raid.my, online: raid.online, claimed: st.raid.claimed.slice() },
        lastDrop: lastDrop ? { id: lastDrop.id, rarity: lastDrop.rarity, isNew: lastDrop.isNew } : null,
        overlay: !!document.querySelector(".eg-modal")
      };
    },
    odds: function () { return { order: RARITY_ORDER.slice(), tables: JSON.parse(JSON.stringify(ODDS)), pool: { common: POOL.common.length, rare: POOL.rare.length, epic: POOL.epic.length, legendary: POOL.legendary.length, mythic: POOL.mythic.length } }; },
    /* r1·r2 를 고정해 확률 구간을 그대로 검증할 수 있는 순수 함수 */
    rollWith: function (key, r1, r2) { var b = rollBadge(key, r1, r2); return { id: b.id, rarity: b.rarity, emoji: b.emoji }; }
  };
  if (DEV) {
    window.PGEgg.dev = {
      freeze: function (v) { devFreeze = !!v; return devFreeze; },
      setProgress: function (eggId, p) { if (EGG_BY_ID[eggId]) { st.eggs[eggId].p = Math.max(0, Math.min(EGG_BY_ID[eggId].target - 1, Math.floor(p))); selectEgg(eggId); saveState(); refreshAll(); } return window.PGEgg.snapshot(); },
      setRaidTotal: function (n) { devRaidMock = Math.max(0, Math.floor(n)); st.raid.lastTotal = devRaidMock; if (!st.raid.round) st.raid.round = raidRoundOf(devRaidMock); renderRaid(); return window.PGEgg.snapshot(); },
      grant: function (id) { var b = BADGE_BY_ID[id]; if (!b) return false; grantBadge(b); saveState(); refreshAll(); return true; },
      hatch: function (eggId) { var egg = EGG_BY_ID[eggId || curEggId]; if (!egg) return false; hatchPersonal(egg); return window.PGEgg.snapshot(); },
      reset: function () { st = freshState(); saveState(); selectEgg("10k"); refreshAll(); return window.PGEgg.snapshot(); }
    };
  }

  /* ── 초기화 ────────────────────────────────────────── */
  injectCss();
  renderMute();
  fxP.resize(); fxR.resize();
  selectEgg("10k");
  refreshAll();
  els.hintRaid.textContent = L(
    "모든 방문자의 클릭이 하나의 알에 합쳐집니다. 100만 번을 채우면 레이드 알이 부화하고, 그 라운드에 1번이라도 기여한 모든 분께 레이드 배지가 랜덤으로 갑니다. 클릭은 3초마다 한 번씩 묶어서 전송해 서버 부담을 줄입니다.",
    "Every visitor's taps combine into one egg. At 1,000,000 the raid egg hatches and everyone who contributed in that round gets a random raid badge. Taps are batched about every 3 seconds to spare the server.");
  updatePersonalUI();
  initRaid();
})();
