/* 팔레트 : PLAYGROUND — NO.12 Tile Sequence Memory engine
 * window.PG_SEQUENCE_DATA (data/sequence-memory.js) 직접 소비.
 * 3×3 → 4×4 → 5×5 무한 레벨 · classic(♥ 3) / suddenDeath(♥ 1) · 등급 C~S+ · Top 10(sequence_memory) 자동 등록 */
(function () {
  "use strict";
  var root = document.getElementById("seqApp");
  if (!root) return;
  var data = window.PG_SEQUENCE_DATA;
  if (!data) return;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  var tiers = data.gridProgression.tiers;
  var timing = data.timingRules;
  var grades = data.grades;
  var classicLives = data.modes.classic.lives;
  var suddenLives = data.modes.suddenDeath.lives;
  var K = { classic: data.modes.classic.label, suddenDeath: data.modes.suddenDeath.label };

  var state = { phase: "intro", mode: data.modes.defaultMode || "classic", level: 1, cleared: 0, lives: classicLives, sequence: [], inputIdx: 0, seqLength: 0 };
  var best = 0, bestMode = "";
  try {
    best = parseInt(localStorage.getItem(data.bestKey) || "0", 10) || 0;
    bestMode = localStorage.getItem(data.bestKey + "_mode") || "";
  } catch (e) {}

  var timers = [];
  function later(fn, ms) {
    var id = setTimeout(function () {
      timers = timers.filter(function (t) { return t !== id; });
      fn();
    }, ms);
    timers.push(id);
    return id;
  }
  function clearTimers() {
    timers.forEach(function (t) { clearTimeout(t); });
    timers = [];
  }

  function tierFor(level) {
    for (var i = 0; i < tiers.length; i++) {
      var t = tiers[i];
      if (level >= t.fromLevel && (t.toLevel == null || level <= t.toLevel)) return t;
    }
    return tiers[tiers.length - 1];
  }
  function seqLen(level) { return Math.min(data.gridProgression.sequenceLength.maxLength, 2 + level); }
  function litMs(level) { return Math.max(timing.minLitDurationMs, Math.round(timing.baseLitDurationMs * Math.pow(timing.litDecayPerLevel, level - 1))); }
  function gapMs(level) { return Math.max(timing.minGapMs, Math.round(timing.baseGapMs * Math.pow(timing.gapDecayPerLevel, level - 1))); }
  function gradeFor(level) {
    for (var i = 0; i < grades.length; i++) {
      var g = grades[i];
      if (level >= g.minLevel && (g.maxLevel == null || level <= g.maxLevel)) return g;
    }
    return grades[0];
  }
  function modeLives(mode) { return mode === "suddenDeath" ? suddenLives : classicLives; }
  function modeLabel(mode) { return mode === "suddenDeath" ? K.suddenDeath : K.classic; }
  function hearts(n) { var s = ""; for (var i = 0; i < Math.max(0, n); i++) s += "♥"; return s || "—"; }

  function makeSequence(tiles, len) {
    var arr = [], prev = -1;
    for (var i = 0; i < len; i++) {
      var pick = Math.floor(Math.random() * tiles);
      if (tiles > 1 && pick === prev) pick = (pick + 1 + Math.floor(Math.random() * (tiles - 1))) % tiles;
      arr.push(pick);
      prev = pick;
    }
    return arr;
  }

  /* ---------- intro ---------- */
  function renderIntro() {
    clearTimers();
    state.phase = "intro";
    state.mode = state.mode || data.modes.defaultMode || "classic";
    var steps = (data.howToPlay || []).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
    var modeBtns =
      '<button type="button" class="seq-mode' + (state.mode === "classic" ? " active" : "") + '" data-mode="classic">' +
        '<b>클래식 · ♥ 3</b><span>' + esc(data.modes.classic.description) + '</span></button>' +
      '<button type="button" class="seq-mode' + (state.mode === "suddenDeath" ? " active" : "") + '" data-mode="suddenDeath">' +
        '<b>서든데스 · ♥ 1</b><span>' + esc(data.modes.suddenDeath.description) + '</span></button>';
    root.innerHTML = '<div class="q-stage" style="text-align:center;padding:10px 4px 4px">' +
      '<div class="result-kicker">SEQUENCE MEMORY · ' + esc(data.no) + '</div>' +
      '<h2 style="margin:12px 0 14px">' + esc(data.title) + '</h2>' +
      '<p class="lead" style="max-width:520px;margin:0 auto 20px">' + esc(data.subtitle) + '</p>' +
      '<div class="quiz-badges" style="justify-content:center">' +
        '<span class="badge">' + esc(data.category) + '</span>' +
        '<span class="badge">무한 레벨 · 3×3 → 4×4 → 5×5</span>' +
        '<span class="badge gold">' + (best ? '최고 기록 Lv.' + best : '입력 제한 시간 없음') + '</span>' +
      '</div>' +
      '<div class="seq-modes" role="group" aria-label="모드 선택">' + modeBtns + '</div>' +
      '<div class="seq-howto"><ul>' + steps + '</ul></div>' +
      '<button class="btn btn-primary" id="seqStart" style="margin-top:22px">테스트 시작하기 →</button>' +
      '<p style="font-size:12.5px;color:var(--muted);margin-top:16px">기록 보드에는 닉네임과 도달 레벨·등급·모드·시퀀스 길이만 저장됩니다.</p>' +
      '</div>';
    root.querySelectorAll(".seq-mode").forEach(function (b) {
      b.addEventListener("click", function () {
        state.mode = b.getAttribute("data-mode");
        root.querySelectorAll(".seq-mode").forEach(function (x) { x.classList.toggle("active", x === b); });
      });
    });
    document.getElementById("seqStart").addEventListener("click", function () {
      state.level = 1; state.cleared = 0; state.lives = modeLives(state.mode);
      beginLevel(1);
    });
  }

  /* ---------- board ---------- */
  function hudHTML() {
    return '<div class="ct-hud">' +
      '<div class="ct-pill">레벨<b>Lv.' + state.level + '</b></div>' +
      '<div class="ct-pill">목숨<b class="seq-lives">' + hearts(state.lives) + '</b></div>' +
      '<div class="ct-pill">최고<b>Lv.' + best + '</b></div>' +
      '<div class="ct-pill">모드<b>' + esc(modeLabel(state.mode)) + '</b></div>' +
      '</div>';
  }

  function renderBoard(tier) {
    var cells = "";
    for (var i = 0; i < tier.tiles; i++) cells += '<button type="button" class="seq-tile" data-i="' + i + '" aria-label="타일 ' + (i + 1) + '"></button>';
    root.innerHTML = '<div class="q-stage">' +
      hudHTML() +
      '<p class="seq-status" id="seqStatus" role="status"></p>' +
      '<div class="seq-board' + (tier.tiles > 16 ? " is-5" : (tier.tiles > 9 ? " is-4" : " is-3")) + '" id="seqBoard" style="grid-template-columns:repeat(' + tier.cols + ',1fr)">' + cells + '</div>' +
      '<div class="q-nav"><span>레벨 ' + state.level + ' · ' + esc(tier.gridSize) + ' · 시퀀스 ' + state.seqLength + '개</span><span class="seq-progress" id="seqProgress"></span></div>' +
      '</div>';
    root.querySelectorAll(".seq-tile").forEach(function (b) {
      b.addEventListener("click", function () { onTile(parseInt(b.getAttribute("data-i"), 10)); });
    });
  }

  function setStatus(txt) {
    var el = document.getElementById("seqStatus");
    if (el) el.textContent = txt;
  }
  function setProgress(txt) {
    var el = document.getElementById("seqProgress");
    if (el) el.textContent = txt;
  }
  function tileAt(i) { return root.querySelector('.seq-tile[data-i="' + i + '"]'); }

  /* ---------- game loop ---------- */
  function beginLevel(level, isReplay) {
    clearTimers();
    state.phase = "show";
    state.level = level;
    state.inputIdx = 0;
    var tier = tierFor(level);
    state.seqLength = seqLen(level);
    state.sequence = makeSequence(tier.tiles, state.seqLength);
    renderBoard(tier);
    var board = document.getElementById("seqBoard");
    if (board) board.classList.add("is-locked");
    setStatus(isReplay ? "같은 레벨을 다시 보여 드립니다…" : "준비…");
    var lit = litMs(level), gap = gapMs(level);
    later(function () { playStep(0, lit, gap); }, timing.previewDelayMs);
  }

  function playStep(i, lit, gap) {
    if (state.phase !== "show") return;
    if (i >= state.sequence.length) {
      state.phase = "input";
      var board = document.getElementById("seqBoard");
      if (board) board.classList.remove("is-locked");
      setStatus("이제 기억한 순서대로 누르세요");
      setProgress("0 / " + state.sequence.length);
      return;
    }
    setStatus("타일이 켜지는 중…");
    setProgress((i + 1) + " / " + state.sequence.length);
    var t = tileAt(state.sequence[i]);
    if (t) t.classList.add("lit");
    later(function () {
      if (t) t.classList.remove("lit");
      later(function () { playStep(i + 1, lit, gap); }, gap);
    }, lit);
  }

  function onTile(i) {
    if (state.phase !== "input") return;
    var t = tileAt(i);
    if (i === state.sequence[state.inputIdx]) {
      if (t) { t.classList.add("hit"); later(function () { t.classList.remove("hit"); }, 160); }
      state.inputIdx++;
      setProgress(state.inputIdx + " / " + state.sequence.length);
      if (state.inputIdx >= state.sequence.length) levelClear();
    } else {
      if (t) { t.classList.add("miss"); later(function () { t.classList.remove("miss"); }, 320); }
      wrongInput();
    }
  }

  function levelClear() {
    state.phase = "pause";
    state.cleared = state.level;
    var board = document.getElementById("seqBoard");
    if (board) board.classList.add("is-locked");
    setStatus("레벨 클리어!");
    later(function () { beginLevel(state.level + 1, false); }, timing.levelClearPauseMs);
  }

  function wrongInput() {
    state.phase = "pause";
    var board = document.getElementById("seqBoard");
    if (board) board.classList.add("is-locked");
    if (state.mode === "suddenDeath") {
      setStatus("아쉽습니다. 서든데스는 첫 실수에서 종료됩니다.");
      later(endGame, 700);
      return;
    }
    state.lives--;
    var lv = root.querySelector(".seq-lives");
    if (lv) lv.textContent = hearts(state.lives);
    if (state.lives <= 0) {
      setStatus("목숨을 모두 잃었습니다.");
      later(endGame, 700);
    } else {
      setStatus("순서가 달랐습니다. 목숨 1개를 잃고 같은 레벨을 다시 보여 드립니다.");
      later(function () { beginLevel(state.level, true); }, 900);
    }
  }

  /* ---------- result ---------- */
  function endGame() {
    clearTimers();
    state.phase = "result";
    var g = gradeFor(state.cleared);
    var isBest = state.cleared > best;
    if (isBest) {
      best = state.cleared; bestMode = state.mode;
      try { localStorage.setItem(data.bestKey, String(best)); localStorage.setItem(data.bestKey + "_mode", state.mode); } catch (e) {}
    }
    var mLabel = modeLabel(state.mode);
    var seqLast = state.cleared > 0 ? Math.min(data.gridProgression.sequenceLength.maxLength, 2 + state.cleared) : 0;
    var recList = function (arr) { return (arr || []).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join(""); };
    var clearedZero = state.cleared <= 0;
    var reachedLabel = clearedZero ? "1단계 도전" : ("Lv." + state.cleared);
    var levelHead = clearedZero ? "도전 결과" : "도달 레벨";
    var summary = "[" + data.title + "] " + (clearedZero ? "1단계 도전" : ("도달 레벨 Lv." + state.cleared)) + " · " + g.label + " · " + mLabel + " 모드" + (seqLast ? " · 시퀀스 " + seqLast + "개" : "");
    var url = location.origin + location.pathname;

    root.innerHTML = '<div class="result-card">' +
      '<div class="result-kicker">SEQUENCE MEMORY · ' + esc(data.no) + '</div>' +
      '<h2 class="result-type"><span>' + levelHead + '</span> <span>' + reachedLabel + '</span></h2>' +
      '<p class="result-tagline">' + esc(g.label) + '</p>' +
      '<div class="score-ring"><div class="score-facts">' +
        '<div><span>등급</span><b>' + esc(g.label) + '</b></div>' +
        '<div><span>' + levelHead + '</span><b>' + reachedLabel + '</b></div>' +
        '<div><span>마지막 시퀀스 길이</span><b>' + seqLast + '개</b></div>' +
        '<div><span>모드</span><b>' + esc(mLabel) + '</b></div>' +
        '<div><span>개인 최고 기록</span><b>' + (best > 0 ? ('Lv.' + best + (isBest ? ' <span>✦ 신기록</span>' : (bestMode ? ' (' + esc(modeLabel(bestMode)) + ')' : ''))) : '아직 없음') + '</b></div>' +
      '</div></div>' +
      '<div class="result-body"><p>' + esc(g.summary) + '</p></div>' +
      '<div class="result-col" style="margin-top:6px"><h4>↻ 다음 단계 훈련 팁</h4><p style="margin:0;font-size:14.5px;line-height:1.8">' + esc(g.tip) + '</p></div>' +
      '<div class="result-columns">' +
        '<div class="result-col"><h4>✦ 이런 분께 추천합니다</h4><ul>' + recList(g.recommendedFor) + '</ul></div>' +
        '<div class="result-col caution"><h4>⚠ 이런 분께는 아쉬울 수 있습니다</h4><ul>' + recList(g.notRecommendedFor) + '</ul></div>' +
      '</div>' +
      '<div class="result-actions"><button class="btn btn-primary btn-sm" id="seqRetry">다시 도전하기</button><button class="btn btn-ghost btn-sm" id="seqCopy">결과 복사</button><button class="btn btn-ghost btn-sm" id="seqShare">결과 공유하기</button></div>' +
      '<p style="font-size:12.5px;color:var(--muted);margin-top:16px">' + esc(data.editorial.disclaimer) + '</p>' +
      '</div>';

    document.getElementById("seqRetry").addEventListener("click", function () { renderIntro(); root.scrollIntoView({ behavior: "smooth", block: "start" }); });
    document.getElementById("seqCopy").addEventListener("click", function () {
      window.QACopy(summary + "\n" + (data.shareTemplates.hashtags || []).join(" "), "결과가 복사되었습니다");
    });
    document.getElementById("seqShare").addEventListener("click", function () {
      window.QAShare(data.title, summary, url);
    });

    var detail = g.grade + " · " + mLabel + (seqLast ? " · 시퀀스 " + seqLast + "개" : "");
    if (window.PGLeaderboard) window.PGLeaderboard.attach(root, "sequence_memory", state.cleared, detail);
  }

  renderIntro();
})();
