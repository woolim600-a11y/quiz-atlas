/* 팔레트 : PLAYGROUND — NO.50 팔레트 50 (Palette 50) engine (window.PG_PALETTE_50)
 * 50초 타이머 · 계산 · 색 · 방향 · 패턴 · 비교 5종을 번갈아 출제(5문제마다 각 유형 1회)
 * 정답 +1점 · 오답 −2초 + 콤보 초기화 · 50점 도달 시 50/50 완주 · 시간 종료 시 점수로 TOP 10 등록
 * ?dev=1 검증 모드: 저장 키 분리 + 리더보드 등록 생략 */
(function () {
  "use strict";
  var root = document.getElementById("p50App");
  if (!root) return;
  var D = window.PG_PALETTE_50;
  if (!D) return;

  var LANGS = { ko: 1, en: 1, ja: 1, "zh-CN": 1, es: 1, fr: 1 };
  function detectSiteLang() {
    var q = null, saved = null;
    try { q = new URLSearchParams(location.search).get("lang"); } catch (e) {}
    try { saved = localStorage.getItem("pg_lang"); } catch (e) {}
    if (q && LANGS[q]) return q;
    if (saved && LANGS[saved]) return saved;
    return "ko";
  }
  var SITE_LANG = detectSiteLang();
  var L = SITE_LANG === "zh-CN" ? "zh" : SITE_LANG;
  var UI = (D.uiCopy && (D.uiCopy[L] || D.uiCopy.ko)) || {};
  var DEV = false;
  try { DEV = new URLSearchParams(location.search).get("dev") === "1"; } catch (e) {}
  var STORE_KEY = DEV ? (D.localStorageKey + "_dev") : D.localStorageKey;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function tpl(s, vars) {
    s = s == null ? "" : String(s);
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split("{" + k + "}").join(String(vars[k])); });
    return s;
  }
  function T(key, vars) { return tpl(UI[key] == null ? key : UI[key], vars); }

  var DURATION = D.durationMs || 50000;
  var GOAL = D.goal || 50;
  var PENALTY = D.wrongPenaltyMs || 2000;
  var COLORS = (D.colors || []).map(function (c) {
    var nm = (c.name && typeof c.name === "object") ? (c.name[L] || c.name.ko || c.id) : (c.name || c.id);
    return { id: c.id, hex: c.hex, name: nm };
  });
  var ARROWS = ["↑", "↓", "←", "→"];
  var TYPE_LABEL = { calc: "typeCalc", color: "typeColor", arrow: "typeArrow", pattern: "typePattern", compare: "typeCompare" };

  /* ---------- store ---------- */
  var best = 0;
  try {
    var raw = localStorage.getItem(STORE_KEY);
    if (raw) { var o = JSON.parse(raw); best = Number(o && o.best) || 0; }
  } catch (e) {}
  function saveBest(v) { best = v; try { localStorage.setItem(STORE_KEY, JSON.stringify({ best: v })); } catch (e) {} }

  /* ---------- random helpers ---------- */
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function hasDup(a) { for (var i = 0; i < a.length; i++) for (var j = i + 1; j < a.length; j++) if (a[i] === a[j]) return true; return false; }

  /* ---------- round generation ---------- */
  function numericOptions(answer, spread) {
    var set = [answer], guard = 0;
    while (set.length < 4 && guard < 80) {
      guard++;
      var delta = ri(1, spread) * (Math.random() < 0.5 ? -1 : 1);
      var v = answer + delta;
      if (v < 0 || set.indexOf(v) !== -1) continue;
      set.push(v);
    }
    while (set.length < 4) set.push(answer + set.length * 7 + 3);
    var opts = shuffle(set);
    return { options: opts.map(String), answer: opts.indexOf(answer) };
  }

  function makeRound(type) {
    if (type === "calc") {
      var r = Math.random();
      var a, b, res, sym;
      if (r < 0.4) { a = ri(12, 79); b = ri(11, 69); res = a + b; sym = "+"; }
      else if (r < 0.7) { a = ri(35, 99); b = ri(6, a - 6); res = a - b; sym = "−"; }
      else { a = ri(2, 9); b = ri(3, 9); res = a * b; sym = "×"; }
      var no = numericOptions(res, sym === "×" ? 12 : 9);
      return { type: "calc", prompt: a + " " + sym + " " + b + " = ?", options: no.options, answer: no.answer };
    }
    if (type === "pattern") {
      var mode = Math.random();
      var terms = [], next;
      if (mode < 0.55) {
        var s = ri(1, 12), d = ri(2, 9);
        terms = [s, s + d, s + 2 * d, s + 3 * d]; next = s + 4 * d;
      } else if (mode < 0.8) {
        var s2 = ri(2, 5);
        terms = [s2, s2 * 2, s2 * 4, s2 * 8]; next = s2 * 16;
      } else {
        var s3 = ri(40, 70), d3 = ri(3, 9);
        terms = [s3, s3 - d3, s3 - 2 * d3, s3 - 3 * d3]; next = s3 - 4 * d3;
      }
      var np = numericOptions(next, 6);
      return { type: "pattern", prompt: terms.join(", ") + ", ?", options: np.options, answer: np.answer };
    }
    if (type === "compare") {
      var hi = Math.random() < 0.5 ? ri(10, 99) : ri(100, 999);
      var lo = Math.random() < 0.5 ? ri(10, 99) : ri(100, 999);
      while (lo === hi) lo = ri(10, 999);
      var pair = shuffle([Math.max(hi, lo), Math.min(hi, lo)]);
      return { type: "compare", prompt: UI.promptCompare, options: pair.map(String), answer: pair.indexOf(Math.max(hi, lo)) };
    }
    if (type === "arrow") {
      var glyphs = shuffle(ARROWS);
      var target = glyphs[0];
      return { type: "arrow", prompt: target, options: glyphs, answer: 0, arrow: true };
    }
    /* color */
    var pool = shuffle(COLORS).slice(0, 4);
    var targetC = pool[0];
    var nameOpts = shuffle(pool.map(function (c) { return c.name || c.id; }));
    var correctName = targetC.name || targetC.id;
    return { type: "color", prompt: UI.promptColor, options: nameOpts, answer: nameOpts.indexOf(correctName), hex: targetC.hex };
  }

  /* ---------- DOM ---------- */
  root.innerHTML = '<div class="p50-wrap">' +
    '<div class="p50-hud">' +
      '<div class="p50-hud-item"><span>' + esc(T("hudTime")) + '</span><b id="p50Time">' + esc(T("timeUsedVal", { s: (DURATION / 1000).toFixed(1) })) + '</b></div>' +
      '<div class="p50-hud-item p50-hud-score"><span>' + esc(T("hudScore")) + '</span><b id="p50Score">0</b><i>/ ' + GOAL + '</i></div>' +
      '<div class="p50-hud-item"><span>' + esc(T("hudCombo")) + '</span><b id="p50Combo">' + esc(T("comboUnit", { n: 0 })) + '</b></div>' +
    '</div>' +
    '<div class="p50-timebar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100"><i id="p50TimeFill"></i></div>' +
    '<div id="p50Stage" class="p50-stage"></div>' +
    '<p class="p50-foot">' + esc(T("footNote")) + '</p>' +
    '</div>';

  var stage = document.getElementById("p50Stage");
  var elTime = document.getElementById("p50Time");
  var elScore = document.getElementById("p50Score");
  var elCombo = document.getElementById("p50Combo");
  var elFill = document.getElementById("p50TimeFill");

  /* ---------- state ---------- */
  var phase = "intro"; // intro | playing | over
  var score = 0, combo = 0, maxCombo = 0, solved = 0, wrong = 0;
  var startAt = 0, endAt = 0, hiddenAt = 0;
  var round = null, locked = false, typeBag = [], roundTimer = null;
  var newBest = false, lastResult = null;
  var fbTimer = null;

  function updateHud() {
    if (elScore) elScore.textContent = String(score);
    if (elCombo) elCombo.textContent = T("comboUnit", { n: combo });
  }
  function updateTime(left) {
    var sec = Math.max(0, left) / 1000;
    if (elTime) elTime.textContent = T("timeUsedVal", { s: sec.toFixed(1) });
    if (elFill) elFill.style.width = Math.max(0, Math.min(100, (left / DURATION) * 100)) + "%";
  }

  /* ---------- intro ---------- */
  function renderIntro() {
    phase = "intro"; round = null; locked = false;
    clearTimeout(roundTimer); clearTimeout(fbTimer);
    score = 0; combo = 0; maxCombo = 0; solved = 0; wrong = 0; newBest = false;
    updateHud(); updateTime(DURATION);
    if (elFill) elFill.classList.remove("is-low");
    var steps = [UI.howto1, UI.howto2, UI.howto3].map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
    stage.innerHTML = '<div class="q-stage cg-intro p50-intro">' +
      '<div class="result-kicker">' + esc(UI.kicker) + '</div>' +
      '<h2 class="cg-title">' + esc(UI.title) + '</h2>' +
      '<p class="lead cg-lead">' + esc(UI.subtitle) + '</p>' +
      '<div class="quiz-badges cg-center"><span class="badge">' + esc(UI.category) + '</span><span class="badge gold">' + esc(UI.badge1) + '</span></div>' +
      '<div class="p50-start-wrap"><button type="button" class="btn btn-primary p50-start" id="p50Start">' + esc(UI.startBtn) + '</button></div>' +
      '<div class="p50-bestline">' + esc(UI.best) + ': <b>' + (best > 0 ? esc(T("gradeLine", { score: best, grade: gradeFor(best) })) : esc(UI.bestNone)) + '</b></div>' +
      '<div class="seq-howto"><b class="sch-howto-t">' + esc(UI.howtoTitle) + '</b><ul>' + steps + '</ul>' +
        '<p class="p50-intro-note">' + esc(UI.introNote) + '</p></div>' +
      '<p class="cg-note">' + esc(UI.disclaimerShort) + '</p>' +
      '</div>';
    var b = document.getElementById("p50Start");
    if (b) b.addEventListener("click", startGame);
  }

  function gradeFor(s) {
    if (s >= 50) return UI.grade50;
    if (s >= 40) return UI.grade40;
    if (s >= 30) return UI.grade30;
    if (s >= 20) return UI.grade20;
    if (s >= 10) return UI.grade10;
    return UI.grade0;
  }

  /* ---------- playing ---------- */
  function startGame() {
    phase = "playing";
    score = 0; combo = 0; maxCombo = 0; solved = 0; wrong = 0; newBest = false; locked = false;
    typeBag = [];
    startAt = performance.now();
    endAt = startAt + DURATION;
    updateHud(); updateTime(DURATION);
    stage.innerHTML = '<div class="p50-play">' +
      '<div class="p50-playhead"><span class="p50-type" id="p50Type"></span><span class="p50-fb" id="p50Fb" role="status" aria-live="polite"></span></div>' +
      '<div class="p50-q" id="p50Q"></div>' +
      '<div class="p50-opts" id="p50Opts"></div>' +
      '</div>';
    nextRound();
  }

  function nextType() {
    if (!typeBag.length) typeBag = shuffle(D.types || ["calc", "color", "arrow", "pattern", "compare"]);
    return typeBag.pop();
  }

  function nextRound() {
    if (phase !== "playing") return;
    locked = false;
    round = makeRound(nextType());
    renderRound();
  }

  function renderRound() {
    var typeEl = document.getElementById("p50Type");
    var qEl = document.getElementById("p50Q");
    var optsEl = document.getElementById("p50Opts");
    var fbEl = document.getElementById("p50Fb");
    if (!typeEl || !qEl || !optsEl) return;
    typeEl.textContent = T(TYPE_LABEL[round.type]);
    typeEl.setAttribute("data-type", round.type);
    if (fbEl) { fbEl.textContent = ""; fbEl.className = "p50-fb"; }
    if (round.type === "color") {
      qEl.innerHTML = '<span class="p50-swatch" style="background:' + esc(round.hex) + '" aria-hidden="true"></span><span class="p50-qtext">' + esc(round.prompt) + '</span>';
    } else if (round.type === "arrow") {
      qEl.innerHTML = '<span class="p50-arrow" aria-hidden="true">' + esc(round.prompt) + '</span><span class="p50-qtext">' + esc(UI.promptArrow) + '</span>';
    } else if (round.type === "calc" || round.type === "pattern") {
      qEl.innerHTML = '<span class="p50-qtext p50-big">' + esc(round.prompt) + '</span>';
    } else {
      qEl.innerHTML = '<span class="p50-qtext">' + esc(round.prompt) + '</span>';
    }
    optsEl.className = "p50-opts p50-opts-" + round.type;
    optsEl.innerHTML = round.options.map(function (o, i) {
      return '<button type="button" class="p50-opt" data-i="' + i + '"><span class="p50-opt-k">' + (i + 1) + '</span><span class="p50-opt-v">' + esc(o) + '</span></button>';
    }).join("");
  }


  function answer(i) {
    if (phase !== "playing" || locked || !round) return;
    if (i < 0 || i >= round.options.length) return;
    locked = true;
    var btns = stage.querySelectorAll(".p50-opt");
    var fbEl = document.getElementById("p50Fb");
    btns.forEach(function (b) { b.disabled = true; });
    var okBtn = btns[round.answer], badBtn = btns[i];
    if (i === round.answer) {
      score += 1; combo += 1; solved += 1;
      if (combo > maxCombo) maxCombo = combo;
      if (okBtn) okBtn.classList.add("is-correct");
      if (fbEl) { fbEl.textContent = "✓ " + UI.correct + (combo >= 2 ? " " + T("comboUnit", { n: combo }) : ""); fbEl.className = "p50-fb is-ok show"; }
      updateHud();
      if (score >= GOAL) { roundTimer = setTimeout(function () { finish(true); }, 260); return; }
      roundTimer = setTimeout(nextRound, 150);
    } else {
      wrong += 1; combo = 0;
      endAt -= PENALTY;
      if (badBtn) badBtn.classList.add("is-wrong");
      if (okBtn) okBtn.classList.add("is-correct");
      if (fbEl) { fbEl.textContent = "✕ " + UI.wrong + " " + UI.penalty; fbEl.className = "p50-fb is-bad show"; }
      updateHud();
      updateTime(endAt - performance.now());
      roundTimer = setTimeout(function () {
        if (phase !== "playing") return;
        if (performance.now() >= endAt) finish(false); else nextRound();
      }, 480);
    }
  }

  /* ---------- finish ---------- */
  function finish(complete) {
    if (phase !== "playing") return;
    phase = "over";
    clearTimeout(roundTimer);
    var now = performance.now();
    var elapsed = Math.max(0, Math.min(DURATION, now - startAt));
    var sec = (elapsed / 1000).toFixed(1);
    var acc = (solved + wrong) > 0 ? Math.round((solved / (solved + wrong)) * 100) : 0;
    newBest = score > best;
    if (newBest) saveBest(score);
    var detail = complete ? ("50/50 완주 · " + sec + "초") : ("최고 콤보 " + maxCombo + " · 정확도 " + acc + "%");
    lastResult = { complete: complete, score: score, combo: maxCombo, solved: solved, wrong: wrong, acc: acc, elapsed: elapsed, sec: sec, detail: detail, newBest: newBest };
    updateHud();
    updateTime(complete ? Math.max(0, endAt - now) : 0);
    if (elFill) elFill.style.width = complete ? "100%" : "0%";

    var grade = gradeFor(score);
    var line = complete ? T("overLine50", { s: sec }) : T("overLine", { n: score });
    stage.innerHTML = '<div class="q-stage result-card p50-result">' +
      '<div class="result-kicker">' + esc(UI.kicker) + '</div>' +
      '<div class="p50-res-hero">' +
        '<span class="p50-res-score"><b>' + score + '</b><i>/' + GOAL + '</i></span>' +
        '<h2 class="p50-res-title">' + esc(complete ? UI.finishTitle : UI.timeUpTitle) + '</h2>' +
        '<p class="p50-res-sub">' + esc(complete ? UI.finishSub : UI.timeUpSub) + '</p>' +
        '<p class="result-type p50-res-grade">' + esc(T("gradeLine", { score: score, grade: grade })) + '</p>' +
      '</div>' +
      '<p class="result-tagline p50-res-line">' + esc(line) + '</p>' +
      '<div class="p50-res-stats">' +
        '<div><span>' + esc(UI.finalScore) + '</span><b>' + score + ' / ' + GOAL + '</b></div>' +
        '<div><span>' + esc(UI.accuracy) + '</span><b>' + acc + '%</b></div>' +
        '<div><span>' + esc(UI.maxCombo) + '</span><b>' + T("comboUnit", { n: maxCombo }) + '</b></div>' +
        '<div><span>' + esc(UI.solved) + '</span><b>' + solved + '</b></div>' +
        '<div><span>' + esc(UI.timeUsed) + '</span><b>' + esc(T("timeUsedVal", { s: sec })) + '</b></div>' +
      '</div>' +
      '<p class="p50-res-best">' + (newBest ? "🎉 " + esc(UI.newBest) + " · " : "") + esc(UI.best) + ': <b>' + (best > 0 ? best + ' / ' + GOAL : UI.bestNone) + '</b></p>' +
      '<div class="result-actions">' +
        '<button type="button" class="btn btn-primary btn-sm" id="p50Again">' + esc(UI.againBtn) + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="p50Copy">' + esc(UI.shareBtn) + '</button>' +
      '</div>' +
      '<p class="cg-note">' + esc(UI.disclaimerShort) + '</p>' +
      '</div>';

    var again = document.getElementById("p50Again");
    if (again) again.addEventListener("click", startGame);
    var cp = document.getElementById("p50Copy");
    if (cp) cp.addEventListener("click", function () {
      var txt = T("shareTemplate", { s: sec, score: score, combo: maxCombo }) + "\n" + location.origin + location.pathname;
      if (window.QACopy) window.QACopy(txt, UI.shareCopied);
    });

    if (!DEV && window.PGLeaderboard) {
      try { window.PGLeaderboard.attach(stage, D.testId, score, detail); } catch (e) {}
    } else if (DEV) {
      var note = document.createElement("p");
      note.className = "cg-note p50-devnote";
      note.textContent = UI.devNote;
      stage.appendChild(note);
    }
  }

  /* ---------- loop ---------- */
  function frame() {
    if (phase === "playing") {
      var left = endAt - performance.now();
      if (left <= 0) { updateTime(0); finish(false); }
      else updateTime(left);
    }
    requestAnimationFrame(frame);
  }

  /* ---------- input ---------- */
  window.addEventListener("keydown", function (e) {
    var tg = e.target;
    if (tg && (tg.tagName === "INPUT" || tg.tagName === "TEXTAREA" || tg.tagName === "SELECT" || tg.isContentEditable)) return;
    if (phase !== "playing") {
      if ((e.key === " " || e.key === "Enter") && phase === "intro") { e.preventDefault(); startGame(); }
      return;
    }
    if (e.key >= "1" && e.key <= "4") {
      var i = parseInt(e.key, 10) - 1;
      if (round && i < round.options.length) { e.preventDefault(); answer(i); }
    }
  });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { if (phase === "playing") hiddenAt = performance.now(); }
    else if (phase === "playing" && hiddenAt) { endAt += performance.now() - hiddenAt; hiddenAt = 0; }
  });

  stage.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest(".p50-opt") : null;
    if (b && stage.contains(b)) answer(parseInt(b.getAttribute("data-i"), 10));
  });

  renderIntro();
  requestAnimationFrame(frame);

  /* ---------- verification hook ---------- */
  window.Palette50 = {
    snapshot: function () {
      var left = phase === "playing" ? Math.max(0, endAt - performance.now()) : (phase === "over" ? 0 : DURATION);
      return {
        phase: phase, score: score, combo: combo, maxCombo: maxCombo, solved: solved, wrong: wrong,
        best: best, newBest: newBest, dev: DEV, lang: SITE_LANG,
        timeLeftMs: left, elapsedMs: phase === "over" && lastResult ? lastResult.elapsed : (startAt ? performance.now() - startAt : 0),
        round: (phase === "playing" && round) ? { type: round.type, prompt: round.prompt, options: round.options.slice(), answer: round.answer, locked: locked } : null,
        lastResult: lastResult
      };
    },
    start: startGame,
    answer: function (i) { answer(i); },
    setTimeLeft: function (ms) { if (phase === "playing") endAt = performance.now() + ms; },
    finishNow: function () { finish(false); }
  };
})();
