/* 팔레트 : PLAYGROUND — 홈 "인기 hot🔥" TOP 5
 * playground_records/{test}/scores 실측 기록 수로 등록된 테스트(TESTS) 중 상위 5종을 자동 정렬해 표시한다.
 * 2026-12-27 KST 읽기 전용 전수 감사 결과를 로컬 폴백 스냅샷(base = 실제 이용자 기록 수)과
 * 검수·테스트 더미 제외 기준(DUMMY_OFFSET)에 반영했다.
 * Firestore 응답이 없으면(할당량·오프라인·규칙 차단) 최근 감사 스냅샷 순위로 같은 카드에 차분히 표시한다.
 * 표시 참여 수 = 실제 이용자 기록 수 × PLAY_COUNT_FACTOR (기존 규칙: 기록 1건당 참여 3회). */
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
  var TOP_N = 5;
  /* order = 동점(같은 기록 수) 시 우선순위 겸 로컬 폴백 기준.
   * base = 2026-12-27 05:xx KST 전수 감사(읽기 전용)의 '실제 이용자 기록 수'(검수 더미 제외). */
  var TESTS = [
    { id: "color", href: "/color", name: "색채 민감도 테스트", icon: "◐", no: "NO.04", base: 12 },
    { id: "vocab", href: "/vocab", name: "한국어 어휘력·문해력", icon: "✎", no: "NO.05", base: 2 },
    { id: "reaction", href: "/reaction", name: "반응속도 측정기", icon: "◷", no: "NO.03", base: 2 },
    { id: "resilience", href: "/resilience", name: "스트레스·회복 탄력성 아키타입", icon: "◉", no: "NO.06", base: 0 },
    { id: "car_brands", href: "/car-brands", name: "자동차 브랜드 100종", icon: "❖", no: "NO.11", base: 3 },
    { id: "geography", href: "/geography", name: "세계 지리·수도·국기", icon: "◎", no: "NO.10", base: 1 },
    { id: "idioms", href: "/idioms", name: "사자성어·한자성어 감각", icon: "文", no: "NO.09", base: 0 },
    { id: "spelling", href: "/spelling", name: "한국어 맞춤법·띄어쓰기", icon: "✓", no: "NO.08", base: 0 },
    { id: "logic", href: "/logic", name: "논리 추론·패턴 감각", icon: "▣", no: "NO.07", base: 0 },
    { id: "decision", href: "/decision", name: "의사결정 아키타입", icon: "◇", no: "NO.02", base: 1 },
    { id: "archetype", href: "/archetype", name: "집중 아키타입", icon: "◈", no: "NO.01", base: 1 },
    { id: "sequence_memory", href: "/sequence-memory", name: "타일 시퀀스 메모리", icon: "▦", no: "NO.12", base: 1 },
    { id: "daily_trivia", href: "/daily-trivia", name: "데일리 상식 퀴즈", icon: "✦", no: "NO.13", base: 1 },
    { id: "consumption_archetype", href: "/consumption-archetype", name: "일상 소비·기록 아키타입", icon: "◫", no: "NO.14", base: 0 },
    { id: "daily_fortune", href: "/daily-fortune", name: "오늘의 운세", icon: "✧", no: "NO.15", base: 5 },
    { id: "saju", href: "/saju", name: "사주팔자 풀이", icon: "☰", no: "NO.16", base: 5 },
    { id: "seotda", href: "/seotda", name: "실시간 온라인 섯다", icon: "🂡", no: "NO.17", base: 10 },
    { id: "cryptogram", href: "/cryptogram", name: "명언 암호 해독", icon: "⟠", no: "NO.18", base: 1 },
    { id: "dual_nback", href: "/dual-nback", name: "듀얼 N-백 입문 챌린지", icon: "⊞", no: "NO.19", base: 0 },
    { id: "mental_math", href: "/mental-math", name: "멘탈 매스 60초 스피드런", icon: "∑", no: "NO.20", base: 0 },
    { id: "blind_5s", href: "/blind-5s", name: "블라인드 5.000초 스톱", icon: "⏱", no: "NO.21", base: 0 },
    { id: "stroop_clash", href: "/stroop-clash", name: "스트룹 컬러 클래시", icon: "🎨", no: "NO.22", base: 0 },
    { id: "bigger_or_smaller", href: "/bigger-or-smaller", name: "국가 크기·인구 비교 10연전", icon: "🌍", no: "NO.23", base: 0 },
    { id: "ant_flow", href: "/ant-flow", name: "개미 픽셀 플로우", icon: "🐜", no: "NO.24", base: 50 },
    { id: "triple_tiles", href: "/triple-tiles", name: "트리플 타일 스택", icon: "🧩", no: "NO.25", base: 20 },
    { id: "schulte_table", href: "/schulte-table", name: "슐테 테이블 1~25 스캐닝", icon: "🔢", no: "NO.26", base: 1 },
    { id: "five_clues", href: "/five-clues", name: "5단 힌트 수수께끼", icon: "🔍", no: "NO.27", base: 0 },
    { id: "grid_recall", href: "/grid-recall", name: "숫자 위치 기억 챌린지", icon: "🧠", no: "NO.28", base: 0 },
    { id: "keyword_2027", href: "/keyword-2027", name: "2027 신년 키워드 테스트", icon: "✨", no: "NO.29", base: 0 },
    { id: "tap_3s", href: "/tap-3s", name: "3초 연타 챌린지", icon: "⚡", no: "NO.30", base: 1 },
    { id: "afterimage", href: "/afterimage", name: "애프터이미지 컬러 리콜", icon: "👁", no: "NO.31", base: 0 },
    { id: "word_bridge", href: "/word-bridge", name: "두 연상 사이, 한 단어", icon: "🌉", no: "NO.32", base: 0 },
    { id: "spatial_rotation", href: "/spatial-rotation", name: "도형 회전·거울상 판별", icon: "🔷", no: "NO.33", base: 0 },
    { id: "number_memory", href: "/number-memory", name: "숫자 기억력 테스트", icon: "🔢", no: "NO.34", base: 0 },
    { id: "chimp_test", href: "/chimp-test", name: "침팬지 숫자 순서 테스트", icon: "🐵", no: "NO.35", base: 0 },
    { id: "typing_speed", href: "/typing-speed", name: "타자 속도 테스트 (30초)", icon: "⌨️", no: "NO.36", base: 0 },
    { id: "cps_test", href: "/cps-test", name: "클릭 스피드 10초 테스트", icon: "🖱️", no: "NO.37", base: 0 },
    { id: "aim_trainer", href: "/aim-trainer", name: "에임 트레이너 30초", icon: "🎯", no: "NO.38", base: 0 },
    { id: "time_perception", href: "/time-perception", name: "시간 감각 테스트 (30초)", icon: "⏳", no: "NO.39", base: 0 },
    { id: "word_recall", href: "/word-recall", name: "단어 기억력 테스트", icon: "📝", no: "NO.40", base: 0 },
    { id: "endless_stairs", href: "/endless-stairs", name: "정상으로!", icon: "🪜", no: "NO.41", base: 4 },
    { id: "mystery_egg", href: "/mystery-egg", name: "전설의 알", icon: "🥚", no: "NO.42", base: 0 },
    { id: "weapon_forge", href: "/weapon-forge", name: "전설의 대장간: 무기 강화하기", icon: "⚔️", no: "NO.43", base: 16 },
    { id: "word_groups", href: "/word-groups", name: "16단어 4그룹 묶기", icon: "🧩", no: "NO.44", base: 0 },
    { id: "equation_guess", href: "/equation-guess", name: "수식 블록 퍼즐", icon: "🧮", no: "NO.45", base: 0 },
    { id: "timeline_sort", href: "/timeline-sort", name: "역사 연표 정렬", icon: "🕰️", no: "NO.46", base: 0 },
    { id: "horse_race", href: "/horse-race", name: "팔레트 더비 — 경마 레이스", icon: "🏇", no: "NO.47", base: 0 },
    { id: "palette_snake", href: "/palette-snake", name: "팔레트 스네이크", icon: "🐍", no: "NO.48", base: 0 },
    { id: "new_year_color", href: "/new-year-color", name: "2027 신년 컬러 운세", icon: "🌈", no: "NO.49", base: 0 },
    { id: "palette_50", href: "/palette-50", name: "팔레트 50 — 50초 종합 챌린지", icon: "🏁", no: "NO.50", base: 0 }
  ];
  /* 홈 히어로 통계(#statTests) 등 다른 스크립트가 읽는 테스트 목록 */
  window.PG_TESTS = TESTS;

  /* 2026-12-27 KST 읽기 전용 전수 감사에서 '검수·테스트 더미'로 확인해 제외한 문서 수.
   * 실제 이용량 순위는 (집계 문서 수 − DUMMY_OFFSET)을 '실제 이용자 기록 수'로 산정한다.
   *  - weapon_forge 38: 12-26 검증 중 자동 등록 35건 + 버그 수정 재현 3건
   *                     (bdIeYIxN9FpyaL63OCS7 · w5mEkTWqaTwfiBgMRcdU · Rm2mypenkqIrEBW5S1Xq)
   *  - ant_flow 7 · triple_tiles 2 · mystery_egg 1: 검수 QA 닉네임으로 등록된 기록
   *  - color 1 · reaction 1 · dual_nback 1 · mental_math 1: 검수 QA 계정으로 등록된 기록
   *  - daily_fortune 2: 12-21 검증 중 자동 등록된 더미 기록
   * 익명 자동 닉네임(플레이어 #XXXX)은 실제 방문자와 구분할 수 없으므로 제외하지 않는다. */
  var DUMMY_OFFSET = {
    weapon_forge: 38, ant_flow: 7, triple_tiles: 2, color: 1, reaction: 1,
    dual_nback: 1, mental_math: 1, daily_fortune: 2, mystery_egg: 1
  };

  /* 표시용 참여 수 가중치: 실제 이용자 기록 1건 = 참여 3회 (로컬 폴백 base에도 동일 적용) */
  var PLAY_COUNT_FACTOR = 3;
  var COUNT_FMT = {
    ko: function (n) { return "참여 " + n + "회"; },
    en: function (n) { return n + (n === 1 ? " play" : " plays"); },
    ja: function (n) { return n + "回プレイ"; },
    "zh-CN": function (n) { return n + "次参与"; },
    es: function (n) { return n + (n === 1 ? " partida" : " partidas"); },
    fr: function (n) { return n + (n === 1 ? " partie" : " parties"); }
  };
  var DEADLINE_MS = 4500;
  var grid = document.getElementById("hotGrid");
  if (!grid) return;
  var section = document.getElementById("hot-games");
  var lastKey = "";
  var live = false;

  function curLang() {
    try { if (window.PGI18n && window.PGI18n.lang) return window.PGI18n.lang; } catch (e) {}
    var q = new URLSearchParams(location.search).get("lang");
    if (q) return q;
    try { return localStorage.getItem("pg_lang") || "ko"; } catch (e) { return "ko"; }
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function cleanedCounts(counts) {
    return TESTS.map(function (t, i) {
      var raw = Math.max(0, Number(counts[i]) || 0);
      return Math.max(0, raw - (DUMMY_OFFSET[t.id] || 0));
    });
  }
  function rank(counts, isLive) {
    var src = isLive ? cleanedCounts(counts) : counts;
    var arr = TESTS.map(function (t, i) { return { t: t, c: Math.max(0, Number(src[i]) || 0) * PLAY_COUNT_FACTOR, i: i }; });
    arr.sort(function (a, b) { return (b.c - a.c) || (a.i - b.i); });
    return arr.slice(0, TOP_N);
  }
  function render(counts, isLive) {
    var top = rank(counts, isLive);
    var key = curLang() + "|" + (isLive ? "L" : "F") + "|" + top.map(function (x) { return x.t.id + ":" + x.c; }).join(",");
    if (key === lastKey) return;
    lastKey = key;
    var fmt = COUNT_FMT[curLang()] || COUNT_FMT.ko;
    grid.innerHTML = top.map(function (x, i) {
      var r = i + 1;
      return '<li class="hot-card' + (r <= 3 ? " is-top" : "") + '">' +
        '<a href="' + x.t.href + '">' +
        '<span class="hot-top"><span class="hot-rank">' + r + '</span><span class="hot-icon" aria-hidden="true">' + x.t.icon + '</span></span>' +
        '<span class="hot-badge">인기 hot🔥</span>' +
        '<strong class="hot-name">' + esc(x.t.name) + '</strong>' +
        '<span class="hot-meta"><span class="hot-no">' + x.t.no + '</span><span class="hot-count">' + esc(fmt(x.c)) + '</span></span>' +
        '</a></li>';
    }).join("");
    if (section) section.setAttribute("data-source", isLive ? "live" : "fallback");
  }
  function baseline() { return TESTS.map(function (t) { return t.base; }); }

  /* 1) 즉시 감사 스냅샷 순위로 그려 두고(빈 화면 방지) */
  render(baseline(), false);

  /* 2) playground_records 실측 기록 수 집계 → 도착하면 순위 갱신
   * 할당량 초과(429) 같은 실패가 확인되면 6시간 동안은 재시도하지 않고 로컬 폴백만 표시한다.
   * 먼저 첫 번째 보드 하나만 조회해 실패 시 요청을 1회로 제한한다. */
  var FAIL_KEY = "pg_hot_live_fail", FAIL_TTL = 6 * 60 * 60 * 1000;
  function shouldTry() { try { var t = Number(localStorage.getItem(FAIL_KEY) || 0); return !(t && Date.now() - t < FAIL_TTL); } catch (e) { return true; } }
  function markFail() { try { localStorage.setItem(FAIL_KEY, String(Date.now())); } catch (e) {} }
  function clearFail() { try { localStorage.removeItem(FAIL_KEY); } catch (e) {} }
  function fetchCounts() {
    if (!shouldTry()) return Promise.resolve(null);
    return new Promise(function (resolve) {
      var done = false;
      function finish(v) { if (!done) { done = true; resolve(v); } }
      setTimeout(function () { finish(null); }, DEADLINE_MS);
      Promise.all([
        import("https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js"),
        import("https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js")
      ]).then(function (mods) {
        var appMod = mods[0], fsMod = mods[1];
        var app = appMod.initializeApp(FIREBASE_CONFIG, "pg-hot-games");
        var db = fsMod.getFirestore(app);
        function count(id) {
          var col = fsMod.collection(db, "playground_records", id, "scores");
          return fsMod.getCountFromServer(col).then(function (snap) { return Number(snap.data().count) || 0; });
        }
        return count(TESTS[0].id).then(function (first) {
          return Promise.all(TESTS.slice(1).map(function (t) { return count(t.id).catch(function () { return 0; }); })).then(function (rest) {
            return [first].concat(rest);
          });
        });
      }).then(function (counts) {
        var total = counts.reduce(function (a, b) { return a + b; }, 0);
        if (total > 0) { clearFail(); finish(counts); } else { clearFail(); finish(null); }
      }).catch(function () { markFail(); finish(null); });
    });
  }
  fetchCounts().then(function (counts) {
    live = !!counts;
    render(live ? counts : baseline(), live);
  });
})();
