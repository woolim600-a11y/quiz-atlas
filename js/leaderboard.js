/* 팔레트 : PLAYGROUND — Top 10 Leaderboard (Firestore: playground_records/{test}/scores)
 * 결과 화면이 열리면 완주 기록을 자동 등록하고, 상위 10명 보드를 즉시 갱신한다. */
(function () {
  "use strict";
  var FIREBASE_CONFIG = {
    apiKey: "AIzaSyAOREa3LeiJUOWNmZ9IxvPck3CQTOZ-hhA",
    authDomain: "atelier-select.firebaseapp.com",
    projectId: "atelier-select",
    storageBucket: "atelier-select.firebasestorage.app",
    messagingSenderId: "962177254631",
    appId: "1:962177254631:web:300486c8f0617a5f67ce42"
  };
  var DEFAULT_NICK = "익명의 도전자";

  var BAD_NICK_MSG = "부적절한 단어가 포함되어 사용할 수 없는 닉네임입니다.";
  var BLANK_NICK_MSG = "공백만으로는 닉네임을 저장할 수 없습니다. 사용할 닉네임을 입력해 주세요.";
  /* 한글 금칙어: 자모·숫자·제로폭 문자를 걷어낸 한글 문자열에서 부분 검사 */
  var BLOCK_KO = [
    "시발", "씨발", "시이발", "씨이발", "씨봉", "시봉", "씹", "좆", "좃", "존나", "졸라", "개새끼", "새끼", "병신", "지랄", "닥쳐", "미친놈", "미친년",
    "자위", "야동", "포르노", "섹스", "음란", "변태", "강간", "보지", "자지", "창녀", "매춘", "걸레", "딸딸이", "오르가즘", "애널", "음경", "질싸", "썅", "ㅅㅂ", "ㅂㅅ", "ㄲㅈ", "ㅈㄹ"
  ];
  /* 한글 자모를 로마자로 펼친 우회 표기(sibal, ㅅㅣ발 등) */
  var BLOCK_ROMA = [
    "sibal", "ssibal", "sibbal", "shibal", "ssib", "byungsin", "byeongsin", "byungshin", "jiral", "jilal", "jonna", "jolla",
    "gaesaekki", "saekki", "dakchyeo", "michin", "yadong", "seksu", "sekkusu", "byeontae", "ganggan", "changnyeo", "ttaltari", "anael", "eumgyeong", "jilssa"
  ];
  /* 영문·에스파냐어·프랑스어 금칙어: 단어 토큰 단위 정확 일치 (grape·analyst·Dickens·Sussex 같은 정상 단어 보호) */
  var BLOCK_EN = [
    "fuck", "fucks", "fucked", "fucker", "fucking", "fuk", "fuq", "phuck", "fack",
    "shit", "shits", "shitty", "bitch", "bitches", "cunt", "cunts", "asshole", "assholes", "dick", "dicks", "pussy", "pussies",
    "whore", "whores", "slut", "sluts", "rape", "raped", "raping", "rapes", "porn", "porno", "pornografia", "sex", "sexy", "sexo", "sexe",
    "nigger", "nigga", "faggot", "bastard", "horny", "boob", "boobs", "penis", "vagina", "jizz", "milf", "xxx", "anal", "cum", "cumshot", "dildo",
    "puta", "mierda", "joder", "cabron", "pendejo", "zorra", "violacion",
    "putain", "merde", "connard", "salope", "baiser", "baise", "pute", "encule"
  ];
  /* 일본어·중국어 금칙어: 공백을 걷어낸 문자열에서 부분 검사 */
  var BLOCK_CJK = [
    "うんこ", "ちんこ", "まんこ", "おっぱい", "せっくす", "エロ", "アダルト", "レイプ",
    "操你", "妈的", "傻逼", "色情", "做爱", "性爱", "婊子", "妓女", "强奸", "淫乱"
  ];
  var CHO = ["g", "kk", "n", "d", "tt", "r", "m", "b", "pp", "s", "ss", "", "j", "jj", "ch", "k", "t", "p", "h"];
  var JUNG = ["a", "ae", "ya", "yae", "eo", "e", "yeo", "ye", "o", "wa", "wae", "oe", "yo", "u", "wo", "we", "wi", "yu", "eu", "ui", "i"];
  var JONG = ["", "k", "k", "k", "n", "n", "n", "t", "l", "k", "m", "p", "l", "l", "l", "p", "m", "p", "p", "t", "t", "ng", "t", "t", "k", "t", "t", "p", "t", ""];
  var JAMO = { "ㄱ": "g", "ㄲ": "kk", "ㄴ": "n", "ㄷ": "d", "ㄸ": "tt", "ㄹ": "r", "ㅁ": "m", "ㅂ": "b", "ㅃ": "pp", "ㅅ": "s", "ㅆ": "ss", "ㅇ": "", "ㅈ": "j", "ㅉ": "jj", "ㅊ": "ch", "ㅋ": "k", "ㅌ": "t", "ㅍ": "p", "ㅎ": "h", "ㅏ": "a", "ㅐ": "ae", "ㅑ": "ya", "ㅒ": "yae", "ㅓ": "eo", "ㅔ": "e", "ㅕ": "yeo", "ㅖ": "ye", "ㅗ": "o", "ㅘ": "wa", "ㅙ": "wae", "ㅚ": "oe", "ㅛ": "yo", "ㅜ": "u", "ㅝ": "wo", "ㅞ": "we", "ㅟ": "wi", "ㅠ": "yu", "ㅡ": "eu", "ㅢ": "ui", "ㅣ": "i" };
  var EN_SET = {};
  for (var bi = 0; bi < BLOCK_EN.length; bi++) EN_SET[BLOCK_EN[bi]] = 1;

  function stripInvisible(s) {
    return String(s == null ? "" : s).normalize("NFKC").toLowerCase()
      .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u00AD\u180E]/g, "");
  }
  function collapseRep(s) { return String(s).replace(/(.)\1+/g, "$1"); }
  function hangulForms(raw) {
    var ko = "", roma = "";
    for (var i = 0; i < raw.length; i++) {
      var c = raw.charCodeAt(i);
      if (c >= 0xAC00 && c <= 0xD7A3) {
        ko += raw.charAt(i);
        var s = c - 0xAC00;
        roma += CHO[Math.floor(s / 588)] + JUNG[Math.floor((s % 588) / 28)] + JONG[s % 28];
      } else if (c >= 0x3131 && c <= 0x318E) {
        ko += raw.charAt(i);
        var j = JAMO[raw.charAt(i)];
        roma += (j == null ? "" : j);
      }
    }
    return { ko: ko, roma: roma };
  }
  function leet(s) {
    return s.replace(/[0@$!]/g, function (c) { return ({ "0": "o", "@": "a", "$": "s", "!": "i" })[c]; })
      .replace(/1/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/5/g, "s").replace(/7/g, "t").replace(/8/g, "b");
  }
  function tokens(s) {
    var t = s.replace(/[^a-z]+/g, " ").trim();
    return t ? t.split(/\s+/) : [];
  }
  function isCleanNick(v) {
    var raw = stripInvisible(v).trim();
    if (!raw) return false;
    var hf = hangulForms(raw);
    var ko = hf.ko, koC = collapseRep(ko), roma = hf.roma, romaC = collapseRep(roma);
    var i;
    for (i = 0; i < BLOCK_KO.length; i++) {
      var wk = BLOCK_KO[i];
      if (wk && (ko.indexOf(wk) !== -1 || koC.indexOf(wk) !== -1)) return false;
    }
    for (i = 0; i < BLOCK_ROMA.length; i++) {
      var wr = BLOCK_ROMA[i];
      if (wr && (roma.indexOf(wr) !== -1 || romaC.indexOf(wr) !== -1)) return false;
    }
    var nospace = raw.replace(/\s+/g, "");
    for (i = 0; i < BLOCK_CJK.length; i++) {
      if (nospace.indexOf(BLOCK_CJK[i]) !== -1) return false;
    }
    var t1 = tokens(raw).concat(tokens(leet(raw)));
    var t2 = tokens(raw.replace(/[0@$!]/g, "")).concat(tokens(leet(raw)));
    var all = t1.concat(t2);
    for (i = 0; i < all.length; i++) {
      var tok = all[i], tokC = collapseRep(tok);
      if (EN_SET[tok] || EN_SET[tokC]) return false;
      if (BLOCK_ROMA.indexOf(tok) !== -1 || BLOCK_ROMA.indexOf(tokC) !== -1) return false;
    }
    var joined = tokens(raw).join(""), joinedL = tokens(leet(raw)).join("");
    if (BLOCK_ROMA.indexOf(joined) !== -1 || BLOCK_ROMA.indexOf(collapseRep(joined)) !== -1 || BLOCK_ROMA.indexOf(joinedL) !== -1) return false;
    return true;
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function fmtDate(ts) {
    if (!ts) return "—";
    var d = new Date(Number(ts));
    if (isNaN(d.getTime())) return "—";
    return pad2(d.getMonth() + 1) + "." + pad2(d.getDate()) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function clipChars(s, n) {
    try { return Array.from(String(s == null ? "" : s)).slice(0, n).join(""); }
    catch (e) { return String(s == null ? "" : s).slice(0, n); }
  }
  /* 등록 실패 원인을 상태 코드와 함께 사람이 읽을 수 있는 문구로 변환 (문구 전체를 리터럴로 두어 6개국어 번역 맵에 잡히게 함) */
  var SUBMIT_ERR = {
    "bad-nick": BAD_NICK_MSG,
    "no-db": "등록 실패 · 저장소에 연결하지 못했습니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요. [no-db]",
    "permission-denied": "등록 실패 · 지금은 기록을 등록할 수 없습니다(권한 거부). 잠시 후 다시 시도해 주세요. [permission-denied]",
    "unavailable": "등록 실패 · 네트워크가 불안정합니다. 연결 상태를 확인한 뒤 다시 시도해 주세요. [unavailable]",
    "resource-exhausted": "등록 실패 · 요청이 잠시 지연되고 있습니다. 잠시 후 다시 시도해 주세요. [resource-exhausted]",
    "invalid-argument": "등록 실패 · 입력값 형식이 올바르지 않습니다. 닉네임을 확인해 주세요. [invalid-argument]",
    "unauthenticated": "등록 실패 · 인증 오류로 등록하지 못했습니다. 잠시 후 다시 시도해 주세요. [unauthenticated]",
    "failed-precondition": "등록 실패 · 등록 요청이 충돌했습니다. 잠시 후 다시 시도해 주세요. [failed-precondition]",
    "aborted": "등록 실패 · 등록 요청이 취소되었습니다. 잠시 후 다시 시도해 주세요. [aborted]",
    "deadline-exceeded": "등록 실패 · 응답 시간이 초과되었습니다. 잠시 후 다시 시도해 주세요. [deadline-exceeded]",
    "unknown": "등록 실패 · 알 수 없는 오류가 발생했습니다. 잠시 후 다시 시도해 주세요."
  };
  var AUTO_ERR = {
    "no-db": "자동 등록 실패 · 저장소에 연결하지 못했습니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요. [no-db] · 닉네임으로 다시 등록해 주세요.",
    "permission-denied": "자동 등록 실패 · 지금은 기록을 등록할 수 없습니다(권한 거부). [permission-denied] · 닉네임으로 다시 등록해 주세요.",
    "unavailable": "자동 등록 실패 · 네트워크가 불안정합니다. [unavailable] · 닉네임으로 다시 등록해 주세요.",
    "resource-exhausted": "자동 등록 실패 · 요청이 잠시 지연되고 있습니다. [resource-exhausted] · 잠시 후 닉네임으로 다시 등록해 주세요.",
    "unknown": "자동 등록 실패 · 알 수 없는 오류가 발생했습니다. 잠시 후 닉네임으로 다시 등록해 주세요."
  };
  function errCode(e) {
    var msg = e && e.message ? String(e.message) : "";
    var code = (e && e.code) ? String(e.code) : msg;
    return code || "unknown";
  }
  function failText(auto, e) {
    var code = errCode(e);
    var map = auto ? AUTO_ERR : SUBMIT_ERR;
    if (map[code]) return map[code];
    var base = map["unknown"];
    return base + " [" + code + "]";
  }
  function lbLang() {
    try { if (window.PGI18n && window.PGI18n.lang) return window.PGI18n.lang; } catch (e) {}
    return "ko";
  }
  function lbT(s) {
    try { if (window.PGI18n && typeof window.PGI18n.t === "function") return window.PGI18n.t(s); } catch (e) {}
    return s;
  }
  var LB_LOCALE = { ko: "ko-KR", en: "en-US", ja: "ja-JP", "zh-CN": "zh-CN", es: "es-ES", fr: "fr-FR" };
  /* 섯다 기록 보드 detail(‘다이 승리’·‘다이’·‘재경기’·‘승리 · 38광땡’)을 현재 언어 표기로 바꾼다. */
  var SEOTDA_DETAIL = {
    en: { win: "Win", foldWin: "Win by fold", fold: "Fold", rematch: "Rematch", sep: " · " },
    ja: { win: "勝利", foldWin: "ダイ勝ち", fold: "ダイ", rematch: "再勝負", sep: " · " },
    "zh-CN": { win: "获胜", foldWin: "对手弃牌胜", fold: "弃牌", rematch: "再战", sep: " · " },
    es: { win: "Victoria", foldWin: "Victoria por retirada", fold: "Retirada", rematch: "Revancha", sep: " · " },
    fr: { win: "Victoire", foldWin: "Victoire par couché", fold: "Couché", rematch: "Revanche", sep: " · " }
  };
  function seotdaDetail(detail) {
    var s = String(detail == null ? "" : detail);
    var lg = lbLang();
    if (!s || lg === "ko") return s;
    var tab = SEOTDA_DETAIL[lg] || SEOTDA_DETAIL.en;
    if (s === "다이 승리") return tab.foldWin;
    if (s === "다이") return tab.fold;
    if (s === "재경기") return tab.rematch;
    var parts = s.split(" · ");
    if (parts.length > 1) {
      var head = parts[0].trim();
      parts[0] = head === "승리" ? tab.win : lbT(head);
      for (var i = 1; i < parts.length; i++) parts[i] = lbT(parts[i].trim());
      return parts.join(tab.sep);
    }
    return lbT(s);
  }
  /* NO.28 grid_recall detail(Classic/Sudden)를 현재 언어 표기로 바꾼다. */
  var GRID_RECALL_MODE = {
    ko: { Classic: "클래식", Sudden: "서든 데스" },
    en: { Classic: "Classic", Sudden: "Sudden" },
    ja: { Classic: "クラシック", Sudden: "サドンデス" },
    "zh-CN": { Classic: "经典", Sudden: "一命通关" },
    es: { Classic: "Clásico", Sudden: "Muerte súbita" },
    fr: { Classic: "Classique", Sudden: "Mort subite" }
  };
  function gridRecallDetail(detail) {
    var s = String(detail == null ? "" : detail);
    var tab = GRID_RECALL_MODE[lbLang()] || GRID_RECALL_MODE.en;
    return tab[s] || s;
  }
  /* NO.29 keyword_2027 detail(3글자 코드)를 현재 언어의 키워드로 바꾼다. */
  function keyword2027Detail(detail) {
    var code = String(detail == null ? "" : detail).trim();
    try {
      var KD = window.PG_KEYWORD_2027, lg = lbLang(), kl = lg === "zh-CN" ? "zh" : lg;
      var ui = KD && KD.uiCopy && (KD.uiCopy[kl] || KD.uiCopy.ko);
      var r = ui && ui.results && ui.results[code];
      if (r) return code + " · " + r.keyword;
    } catch (e) {}
    return code;
  }
  /* NO.30 tap_3s 보드 단위·상세 표기 */
  var TAP_UNIT = { ko: "회", en: " taps", ja: "回", "zh-CN": " 次", es: " toques", fr: " taps" };
  var TAP3_TOP = { ko: "최고", en: "Best", ja: "最高", "zh-CN": "最高", es: "Mejor", fr: "Meilleur" };
  function tapUnit() { return TAP_UNIT[lbLang()] || TAP_UNIT.en; }
  function tap3sDetail(detail) {
    var s = String(detail == null ? "" : detail);
    var w = TAP3_TOP[lbLang()] || TAP3_TOP.en;
    return s.replace(/^최고 /, w + " ");
  }
  /* NO.41 endless_stairs 보드 단위·상세 표기 */
  var STAIR_UNIT = { ko: "점", en: " pts", ja: "点", "zh-CN": " 分", es: " pts", fr: " pts" };
  function stairsDetail(detail) {
    var s = String(detail == null ? "" : detail);
    if (!s || lbLang() === "ko") return s;
    return s.replace(/(\d+)계단/, "$1 stairs").replace(/콤보 (\d+)/, "combo $1");
  }
  /* 대표 배지(NO.42 전설의 알) — localStorage pg_badge(배지 id)를 이모지로 바꾼다.
     기록 detail 앞에 [[이모지]] 마커로 붙어 기록 보드의 닉네임 옆에 표시된다. 기존 규칙(detail <= 40자)을 그대로 쓴다. */
  var BADGE_EMOJI = { pearl: "⚪", coin: "🪙", marble: "🔵", clover: "🍀", feather: "🪶", shell: "🐚", diamond: "💎", crystal: "🔮", key: "🗝️", bell: "🔔", compass: "🧭", beads: "📿", ring: "💍", wand: "🪄", fleur: "⚜️", trident: "🔱", medal: "🏅", crown: "👑", dragon: "🐉", star: "🌟", bolt: "⚡", unicorn: "🦄", planet: "🪐", galaxy: "🌌" };
  var BADGE_SET = {};
  (function () { for (var bk in BADGE_EMOJI) BADGE_SET[BADGE_EMOJI[bk]] = bk; })();
  var BADGE_MARK = /^\[\[([^\[\]]{1,8})\]\]\s?/;
  function equippedBadgeEmoji() {
    var id = null;
    try { id = localStorage.getItem("pg_badge"); } catch (e) {}
    return (id && BADGE_EMOJI[id]) ? BADGE_EMOJI[id] : "";
  }
  function savedNick() { try { return String(localStorage.getItem("pg_nick") || "").trim(); } catch (e) { return ""; } }
  function splitBadge(detail) {
    var s = String(detail == null ? "" : detail);
    var m = s.match(BADGE_MARK);
    if (m && BADGE_SET[m[1]]) return { badge: m[1], rest: s.slice(m[0].length) };
    return { badge: "", rest: s };
  }
  function cpLen(s) { try { return Array.from(String(s == null ? "" : s)).length; } catch (e) { return String(s == null ? "" : s).length; } }
  function withBadge(detail) {
    var d = clipChars(detail == null ? "" : detail, 40);
    var b = equippedBadgeEmoji();
    if (!b) return d;
    var mark = "[[" + b + "]] ";
    return mark + clipChars(d, Math.max(0, 40 - cpLen(mark)));
  }
  function refreshBadges() {
    for (var k in stores) { if (stores[k] && stores[k].rows && stores[k].rows.length) render(k); }
  }
  /* NO.44~46 신규 3종 상세 문구(현재 언어 표기) */
  var WG_MISTAKES = { ko: "실수 $1", en: "Mistakes $1", ja: "ミス$1", "zh-CN": "失误 $1", es: "Errores $1", fr: "Erreurs $1" };
  function wordGroupsDetail(detail) {
    var m = String(detail == null ? "" : detail).match(/^실수 (\d+)$/);
    if (!m) return detail;
    return (WG_MISTAKES[lbLang()] || WG_MISTAKES.en).replace("$1", m[1]);
  }
  var TL_DETAIL = { ko: "최장 $1 · 인접 $2", en: "Longest $1 · Adjacent $2", ja: "最長 $1・隣接 $2", "zh-CN": "最长 $1 · 相邻 $2", es: "Racha $1 · Adjuntos $2", fr: "Suite $1 · Adjacents $2" };
  function timelineSortDetail(detail) {
    var m = String(detail == null ? "" : detail).match(/^최장 (\d+) · 인접 (\d+)$/);
    if (!m) return detail;
    return (TL_DETAIL[lbLang()] || TL_DETAIL.en).replace("$1", m[1]).replace("$2", m[2]);
  }
  var EQ_TRIES = { ko: "$1회 시도", en: "$1 tries", ja: "$1回で正解", "zh-CN": "$1 次答对", es: "$1 intentos", fr: "$1 essais" };
  var EQ_FAIL = { ko: "미완성", en: "Not solved", ja: "未完成", "zh-CN": "未完成", es: "Sin resolver", fr: "Non résolu" };
  function equationGuessFmt(it) {
    var v = Number(it.value) || 0;
    if (v <= 0) return EQ_FAIL[lbLang()] || EQ_FAIL.en;
    return (EQ_TRIES[lbLang()] || EQ_TRIES.en).replace("$1", 7 - v);
  }
  function equationGuessDetail(detail) {
    return String(detail == null ? "" : detail);
  }
  /* NO.47 팔레트 더비 — 최고 연승 표기·상세 문구(현재 언어 표기) */
  var HR_WINS = { ko: "최고 $1연승", en: "Best $1-win streak", ja: "最高$1連勝", "zh-CN": "最高 $1 连胜", es: "Mejor racha $1", fr: "Meilleure série $1" };
  var HR_DETAIL = { ko: "적중 $1 · 누적 $2", en: "Hits $1 · net $2", ja: "的中 $1・累計 $2", "zh-CN": "命中 $1 · 累计 $2", es: "Aciertos $1 · neto $2", fr: "Réussites $1 · net $2" };
  function horseRaceDetail(detail) {
    var m = String(detail == null ? "" : detail).match(/^적중 (\d+\/\d+) · 누적 ([+−-]?[\d,]+)점$/);
    if (!m) return detail;
    return (HR_DETAIL[lbLang()] || HR_DETAIL.en).replace("$1", m[1]).replace("$2", m[2]);
  }
  /* NO.48 팔레트 스네이크 — 길이·속도 상세 문구(현재 언어 표기) */
  var SN_DETAIL = { ko: "길이 $1칸 · 속도 Lv.$2", en: "Length $1 · Speed Lv.$2", ja: "長さ $1マス・スピード Lv.$2", "zh-CN": "长度 $1 格 · 速度 Lv.$2", es: "Longitud $1 · Velocidad Lv.$2", fr: "Longueur $1 · Vitesse Nv.$2" };
  function snakeDetail(detail) {
    var m = String(detail == null ? "" : detail).match(/^길이 (\d+)칸 · 속도 Lv\.(\d+)$/);
    if (!m) return detail;
    return (SN_DETAIL[lbLang()] || SN_DETAIL.en).replace("$1", m[1]).replace("$2", m[2]);
  }
  /* NO.49 2027 신년 컬러 운세 — 컬러 id → 현재 언어 컬러 이름 */
  function newYearColorDetail(detail) {
    var id = String(detail == null ? "" : detail).trim();
    try {
      var ND = window.PG_NEW_YEAR_COLOR, lg = lbLang(), kl = lg === "zh-CN" ? "zh" : lg;
      var ui = ND && ND.uiCopy && (ND.uiCopy[kl] || ND.uiCopy.ko);
      var c = ui && ui.colors && ui.colors[id];
      if (c) return c.name + " · #" + c.keyword;
    } catch (e) {}
    return id;
  }
  /* NO.50 팔레트 50 — 완주 기록/콤보·정확도 상세 문구 */
  var P50_DONE = { ko: "50/50 완주 · $1초", en: "50/50 complete · $1 s", ja: "50/50完走・$1秒", "zh-CN": "50/50 完赛 · $1 秒", es: "50/50 completado · $1 s", fr: "50/50 terminé · $1 s" };
  var P50_COMBO = { ko: "최고 콤보 $1 · 정확도 $2%", en: "Max combo $1 · $2% accuracy", ja: "最高コンボ $1・正確度 $2%", "zh-CN": "最高连击 $1 · 正确率 $2%", es: "Mejor combo $1 · $2% precisión", fr: "Meilleur combo $1 · $2% de précision" };
  function palette50Detail(detail) {
    var d = String(detail == null ? "" : detail);
    var m = d.match(/^50\/50 완주 · ([\d.]+)초$/);
    if (m) return (P50_DONE[lbLang()] || P50_DONE.en).replace("$1", m[1]);
    var m2 = d.match(/^최고 콤보 (\d+) · 정확도 (\d+)%$/);
    if (m2) return (P50_COMBO[lbLang()] || P50_COMBO.en).replace("$1", m2[1]).replace("$2", m2[2]);
    return d;
  }
  var CFG = {
    reaction: { field: "value", dir: "asc", fmt: function (it) { return Number(it.value) + "ms"; } },
    color: { field: "value", dir: "desc", fmt: function (it) { return "Lv." + Number(it.value); } },
    vocab: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value) + " / 15"; } },
    archetype: { field: "createdAt", dir: "desc", fmt: function (it) { return fmtDate(it.createdAt); } },
    decision: { field: "createdAt", dir: "desc", fmt: function (it) { return fmtDate(it.createdAt); } },
    resilience: { field: "createdAt", dir: "desc", fmt: function (it) { return fmtDate(it.createdAt); } },
    logic: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value) + " / 12"; } },
    spelling: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value) + " / 15"; } },
    idioms: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value) + " / 15"; } },
    geography: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value) + " / 15"; } },
    car_brands: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value) + " / 100"; } },
    sequence_memory: { field: "value", dir: "desc", fmt: function (it) { return "Lv." + Number(it.value); } },
    daily_trivia: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value) + " / 1,500"; } },
    consumption_archetype: { field: "createdAt", dir: "desc", fmt: function (it) { return fmtDate(it.createdAt); } },
    daily_fortune: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value) + " / 98"; } },
    saju: { field: "createdAt", dir: "desc", fmt: function (it) { return fmtDate(it.createdAt); } },
    seotda: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value).toLocaleString(LB_LOCALE[lbLang()] || "ko-KR") + lbT("칩"); }, detailFmt: seotdaDetail },
    cryptogram: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value).toLocaleString(LB_LOCALE[lbLang()] || "ko-KR") + " / 1,200"; } },
    dual_nback: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value).toLocaleString(LB_LOCALE[lbLang()] || "ko-KR") + " / 5,840"; } },
    mental_math: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value).toLocaleString(LB_LOCALE[lbLang()] || "ko-KR"); } },
    blind_5s: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value).toLocaleString(LB_LOCALE[lbLang()] || "ko-KR") + " / 3,000"; } },
    stroop_clash: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value).toLocaleString(LB_LOCALE[lbLang()] || "ko-KR"); } },
    bigger_or_smaller: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value) + " / 1,000"; } },
    ant_flow: { field: "value", dir: "desc", fmt: function (it) { return "Lv." + Number(it.value); } },
    triple_tiles: { field: "value", dir: "desc", fmt: function (it) { return "Stage " + Number(it.value); } },
    schulte_table: { field: "value", dir: "asc", fmt: function (it) { return (Number(it.value) / 1000).toFixed(2) + "s"; } },
    five_clues: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value) + " / 1,000"; } },
    grid_recall: { field: "value", dir: "desc", fmt: function (it) { return "Lv." + Number(it.value); }, detailFmt: gridRecallDetail },
    keyword_2027: { field: "createdAt", dir: "desc", fmt: function (it) { return fmtDate(it.createdAt); }, detailFmt: keyword2027Detail },
    tap_3s: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value) + tapUnit(); }, detailFmt: tap3sDetail },
    afterimage: { field: "value", dir: "asc", fmt: function (it) { return (Number(it.value) / 10).toFixed(1) + " ΔE"; } },
    word_bridge: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value) + " / 1,000"; } },
    spatial_rotation: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value).toLocaleString(LB_LOCALE[lbLang()] || "ko-KR") + " / 2,000"; } },
    number_memory: { field: "value", dir: "desc", fmt: function (it) { return "Lv." + Number(it.value); } },
    chimp_test: { field: "value", dir: "desc", fmt: function (it) { return "Lv." + Number(it.value); } },
    typing_speed: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value) + " /min"; } },
    cps_test: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value) + " / 10s"; } },
    aim_trainer: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value) + " hits"; } },
    time_perception: { field: "value", dir: "asc", fmt: function (it) { return "±" + (Number(it.value) / 100).toFixed(2) + "s"; } },
    word_recall: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value) + " / 15"; } },
    endless_stairs: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value).toLocaleString(LB_LOCALE[lbLang()] || "ko-KR") + (STAIR_UNIT[lbLang()] || STAIR_UNIT.en); }, detailFmt: stairsDetail },
    mystery_egg: { field: "value", dir: "desc", fmt: function (it) { var n = Number(it.value).toLocaleString(LB_LOCALE[lbLang()] || "ko-KR"); return lbLang() === "ko" ? "부화 " + n + "회" : "Hatch ×" + n; } },
    weapon_forge: { field: "value", dir: "desc", fmt: function (it) { return "+" + Number(it.value); } },
    word_groups: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value) + " / 4"; }, detailFmt: wordGroupsDetail },
    equation_guess: { field: "value", dir: "desc", fmt: equationGuessFmt, detailFmt: equationGuessDetail },
    timeline_sort: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value) + " / 6"; }, detailFmt: timelineSortDetail },
    horse_race: { field: "value", dir: "desc", fmt: function (it) { return (HR_WINS[lbLang()] || HR_WINS.en).replace("$1", Number(it.value)); }, detailFmt: horseRaceDetail },
    palette_snake: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value) + "점"; }, detailFmt: snakeDetail },
    new_year_color: { field: "createdAt", dir: "desc", fmt: function (it) { return fmtDate(it.createdAt); }, detailFmt: newYearColorDetail },
    palette_50: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value) + " / 50"; }, detailFmt: palette50Detail }
  };
  function defaultNick() {
    var n = null;
    try { n = localStorage.getItem("pg_anon_nick"); } catch (e) {}
    if (!n) {
      n = "플레이어 #" + String(1000 + Math.floor(Math.random() * 9000));
      try { localStorage.setItem("pg_anon_nick", n); } catch (e) {}
    }
    return n;
  }
  var db = null, fs = null;
  var ready = Promise.all([
    import("https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js"),
    import("https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js")
  ]).then(function (mods) {
    try {
      var appMod = mods[0], fsMod = mods[1];
      var app = appMod.initializeApp(FIREBASE_CONFIG, "pg-leaderboard");
      db = fsMod.getFirestore(app);
      fs = fsMod;
      return true;
    } catch (e) { console.warn("PGLeaderboard firebase error", e); return false; }
  }).catch(function (e) { console.warn("PGLeaderboard init failed", e); return false; });

  var stores = {}; // testId -> { loading, error, rows }

  function boardHTML(testId) {
    var st = stores[testId];
    if (!st || st.loading) return '<p class="lb-empty">랭킹을 불러오는 중…</p>';
    if (st.error) return '<p class="lb-empty">기록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</p>';
    if (!st.rows || !st.rows.length) return '<p class="lb-empty">아직 등록된 기록이 없습니다. 첫 번째 기록의 주인공이 되어 보세요.</p>';
    var mineBadge = equippedBadgeEmoji(), mineNick = savedNick();
    return '<ol class="lb-list">' + st.rows.map(function (it, i) {
      var sb = splitBadge(it.detail), bd = sb.badge;
      if (!bd && mineBadge && mineNick && String(it.nick) === mineNick) bd = mineBadge;
      return '<li class="lb-item' + (i < 3 ? ' lb-top' : '') + '"><span class="lb-rank">' + (i + 1) + '</span>' +
        '<strong class="lb-name">' + (bd ? '<span class="lb-badge" aria-hidden="true">' + bd + '</span>' : '') + esc(it.nick) + '</strong>' +
        '<span class="lb-detail">' + esc(CFG[testId].detailFmt ? CFG[testId].detailFmt(sb.rest) : sb.rest) + '</span>' +
        '<b class="lb-val">' + CFG[testId].fmt(it) + '</b></li>';
    }).join("") + '</ol>';
  }

  function render(testId) {
    var els = document.querySelectorAll('[data-lb-test="' + testId + '"]');
    for (var i = 0; i < els.length; i++) els[i].innerHTML = boardHTML(testId);
  }

  function load(testId) {
    if (!CFG[testId]) return Promise.resolve([]);
    if (!stores[testId]) { stores[testId] = { loading: true, error: false, rows: [] }; render(testId); }
    return ready.then(function (ok) {
      if (!ok || !db) throw new Error("no-db");
      var cfg = CFG[testId];
      var col = fs.collection(db, "playground_records", testId, "scores");
      var q = fs.query(col, fs.orderBy(cfg.field, cfg.dir), fs.limit(30));
      return fs.getDocs(q).then(function (snap) {
        var rows = [];
        snap.forEach(function (d) { var x = d.data(); x.id = d.id; rows.push(x); });
        rows.sort(function (a, b) {
          var av = cfg.field === "value" ? Number(a.value) : Number(a.createdAt);
          var bv = cfg.field === "value" ? Number(b.value) : Number(b.createdAt);
          if (av !== bv) return cfg.dir === "asc" ? av - bv : bv - av;
          return Number(b.createdAt || 0) - Number(a.createdAt || 0);
        });
        if (cfg.field === "value") {
          var kept = [];
          for (var ri = 0; ri < rows.length; ri++) {
            var r = rows[ri], dup = false;
            for (var ki = 0; ki < kept.length; ki++) {
              if (Number(kept[ki].value) === Number(r.value) && String(kept[ki].nick) === String(r.nick) && String(kept[ki].detail) === String(r.detail) && Math.abs(Number(kept[ki].createdAt || 0) - Number(r.createdAt || 0)) < 180000) { dup = true; break; }
            }
            if (!dup) kept.push(r);
          }
          rows = kept;
        }
        stores[testId] = { loading: false, error: false, rows: rows.slice(0, 10) };
        render(testId);
        return stores[testId].rows;
      });
    }).catch(function (e) {
      console.warn("PGLeaderboard load failed", testId, e);
      stores[testId] = { loading: false, error: true, rows: [] };
      render(testId);
      return [];
    });
  }

  function save(testId, value, detail, nick) {
    nick = clipChars(String(nick == null ? "" : nick).trim(), 20);
    if (!nick || !isCleanNick(nick)) return Promise.reject(new Error("bad-nick"));
    return ready.then(function (ok) {
      if (!ok || !db) throw new Error("no-db");
      return fs.addDoc(fs.collection(db, "playground_records", testId, "scores"), {
        nick: clipChars(nick, 20) || DEFAULT_NICK,
        value: Math.round(Number(value) || 0),
        detail: withBadge(detail),
        createdAt: Date.now()
      });
    });
  }

  function bindRegister(box) {
    if (box.getAttribute("data-bound") === "1") return;
    box.setAttribute("data-bound", "1");
    var btn = box.querySelector(".lb-submit");
    var input = box.querySelector(".lb-nick");
    var status = box.querySelector(".lb-status");
    if (btn) btn.addEventListener("click", function () {
      var testId = box.getAttribute("data-lb-register");
      var value = Math.round(Number(box.getAttribute("data-value")) || 0);
      var detail = clipChars(box.getAttribute("data-detail") || "", 40);
      var rawNick = input && input.value ? String(input.value) : "";
      var trimmedNick = clipChars(rawNick.trim(), 20);
      if (!trimmedNick && rawNick.length > 0) {
        if (status) status.textContent = BLANK_NICK_MSG;
        btn.disabled = true;
        if (input) input.focus();
        return;
      }
      var nick = trimmedNick || defaultNick();
      if (!isCleanNick(nick)) {
        if (status) status.textContent = BAD_NICK_MSG;
        btn.disabled = false;
        return;
      }
      try { localStorage.setItem("pg_nick", nick); } catch (e) {}
      if (input) input.value = nick;
      btn.disabled = true;
      if (status) status.textContent = (trimmedNick ? "" : "닉네임을 비워 두어 기본 닉네임(" + nick + ")으로 등록합니다. ") + "등록 중…";
      save(testId, value, detail, nick).then(function () {
        box.setAttribute("data-manual", "1");
        btn.disabled = true;
        btn.textContent = "등록 완료 ✓";
        if (status) status.textContent = "기록이 등록되었습니다!";
        return load(testId);
      }).catch(function (e) {
        console.warn("PGLeaderboard submit failed", e);
        btn.disabled = false;
        if (status) status.textContent = failText(false, e);
      });
    });
    if (input && btn) input.addEventListener("input", function () {
      if (box.getAttribute("data-manual") === "1") return;
      var raw = input.value || "";
      if (raw.length > 0 && !raw.trim()) {
        btn.disabled = true;
        if (status) status.textContent = BLANK_NICK_MSG;
      } else {
        btn.disabled = false;
        if (status && status.textContent === BLANK_NICK_MSG) status.textContent = "";
      }
    });
  }

  var LATEST_TESTS = { archetype: 1, decision: 1, resilience: 1, consumption_archetype: 1, saju: 1, keyword_2027: 1 };
  /* 결과 화면에 보드+닉네임 폼을 붙이고, 완주 기록을 자동 등록한다. */
  function attach(root, testId, value, detail) {
    if (!root) return;
    var d = clipChars(detail == null ? "" : detail, 40);
    var saved = "";
    try { saved = localStorage.getItem("pg_nick") || ""; } catch (e) {}
    var autoNick = (saved && isCleanNick(saved)) ? saved : defaultNick();
    var isLatest = !!LATEST_TESTS[testId];
    var regTitle = isLatest ? "🏆 최근 참여 기록에 자동 등록" : "🏆 상위 10명 기록에 자동 등록";
    var regDesc = isLatest ? "완주한 기록이 최근 참여 순으로 기록 보드에 자동으로 등록됩니다. 닉네임을 바꿔 다시 등록할 수도 있습니다." : "완주한 기록이 다른 방문자도 볼 수 있는 기록 보드에 자동으로 등록됩니다. 닉네임을 바꿔 다시 등록할 수도 있습니다.";
    var wrap = document.createElement("div");
    wrap.className = "lb-wrap";
    wrap.innerHTML = '<div class="lb-register" data-lb-register="' + testId + '" data-value="' + Math.round(Number(value) || 0) + '" data-detail="' + esc(d) + '">' +
      '<h4>' + regTitle + '</h4>' +
      '<p class="lb-register-desc">' + regDesc + '</p>' +
      '<div class="lb-form"><input class="lb-nick" type="text" maxlength="20" value="' + esc(autoNick) + '" placeholder="닉네임 (미입력 시 익명의 도전자)" aria-label="닉네임"><button class="btn btn-primary btn-sm lb-submit" type="button">닉네임으로 다시 등록</button></div>' +
      '<p class="lb-status" role="status"></p></div>' +
      '<div class="lb-board" data-lb-test="' + testId + '"></div>';
    root.appendChild(wrap);
    /* 결과 화면 하단 공통 지점: 자매 서비스 RELAY PEN 에디토리얼 배너 */
    if (window.PGRelayPenBanner) window.PGRelayPenBanner.mount(root);
    bindRegister(wrap);
    var box = wrap.querySelector(".lb-register");
    var status = wrap.querySelector(".lb-status");
    if (status) status.textContent = "자동 등록 중…";
    save(testId, value, d, autoNick).then(function () {
      box.setAttribute("data-auto", "1");
      if (status) status.textContent = "기록이 자동 등록되었습니다!";
      return load(testId);
    }).catch(function (e) {
      console.warn("PGLeaderboard auto submit failed", e);
      if (status) status.textContent = failText(true, e);
      if (!stores[testId]) load(testId);
    });
  }

  window.PGLeaderboard = { attach: attach, load: load, render: render, save: save, isCleanNick: isCleanNick, refreshBadges: refreshBadges, splitBadge: splitBadge, withBadge: withBadge, BADGE_EMOJI: BADGE_EMOJI };

  function syncNickInputs(nick) {
    var inputs = document.querySelectorAll(".lb-nick, .nick-input");
    for (var i = 0; i < inputs.length; i++) inputs[i].value = nick;
  }
  function setupNickBars() {
    var boards = document.querySelectorAll(".lb-board[data-lb-test]");
    var seenSec = [];
    for (var i = 0; i < boards.length; i++) {
      var sec = boards[i].parentNode;
      if (!sec || seenSec.indexOf(sec) !== -1) continue;
      seenSec.push(sec);
      if (sec.querySelector(".nick-setup")) continue;
      var cur = "";
      try { cur = localStorage.getItem("pg_nick") || ""; } catch (e) {}
      var bar = document.createElement("div");
      bar.className = "nick-setup lb-register";
      bar.innerHTML = '<h4>공개 닉네임 설정</h4><div class="lb-form"><input class="nick-input lb-nick" type="text" maxlength="20" value="' + esc(cur) + '" placeholder="닉네임 (미입력 시 익명의 도전자)" aria-label="닉네임"><button class="btn btn-ghost btn-sm nick-save" type="button">닉네임 저장</button></div><p class="lb-status" role="status"></p>';
      sec.insertBefore(bar, boards[i]);
      (function (barEl) {
        var inp = barEl.querySelector(".nick-input"), btn = barEl.querySelector(".nick-save"), st = barEl.querySelector(".lb-status");
        btn.addEventListener("click", function () {
          var raw = inp.value || "";
          var nick = clipChars(raw.trim(), 20);
          if (!nick) {
            st.textContent = raw.length ? BLANK_NICK_MSG : "닉네임을 입력해 주세요. 입력하지 않으면 기본 닉네임(플레이어 #XXXX)으로 등록됩니다.";
            inp.focus();
            return;
          }
          if (!isCleanNick(nick)) { st.textContent = BAD_NICK_MSG; inp.focus(); return; }
          try { localStorage.setItem("pg_nick", nick); } catch (e) {}
          syncNickInputs(nick);
          st.textContent = "닉네임이 저장되었습니다.";
        });
        inp.addEventListener("input", function () {
          var v = inp.value || "";
          if (v.length > 0 && !v.trim()) {
            btn.disabled = true;
            st.textContent = BLANK_NICK_MSG;
          } else {
            btn.disabled = false;
            if (st.textContent === BLANK_NICK_MSG) st.textContent = "";
          }
        });
      })(bar);
    }
  }
  function init() {
    setupNickBars();
    var regs = document.querySelectorAll("[data-lb-register]");
    for (var i = 0; i < regs.length; i++) bindRegister(regs[i]);
    var boards = document.querySelectorAll("[data-lb-test]");
    var seen = {};
    for (var j = 0; j < boards.length; j++) {
      var t = boards[j].getAttribute("data-lb-test");
      if (t && CFG[t] && !seen[t]) { seen[t] = 1; load(t); }
    }
    try {
      window.addEventListener("pg-i18n-ready", function () {
        for (var k in stores) { if (stores[k] && stores[k].rows && stores[k].rows.length) render(k); }
      });
    } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
