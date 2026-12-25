/* 팔레트 : PLAYGROUND — NO.33 도형 회전·거울상 판별 engine (window.PG_SPATIAL_ROTATION)
 * 비대칭 블록 도형 2개 · 90°/180°/270° 회전(같음) vs 거울 반전(다름) · 10문항
 * 후반부 난이도 상승(칸 수 ↑ · 제한 시간 ↓) · performance.now() 단조 타이머
 * 정답 100 + 속도 보너스 ≤100 · 오답/시간 초과 −50 · C~S+ 5등급 · TOP 10(spatial_rotation) */
(function () {
  "use strict";
  var root = document.getElementById("spatialrotationApp");
  if (!root) return;
  var D = window.PG_SPATIAL_ROTATION;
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
  function t(s, vars) {
    s = s == null ? "" : String(s);
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split("{" + k + "}").join(String(vars[k])); });
    return s;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function loadJSON(key) { try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function saveJSON(key, obj) { try { localStorage.setItem(key, JSON.stringify(obj)); } catch (e) {} }
  function kstDateKey() {
    var d = new Date(Date.now() + 9 * 3600 * 1000);
    return d.toISOString().slice(0, 10);
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var x = Math.imul(a ^ (a >>> 15), 1 | a);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- shape transforms ---------- */
  function cellKey(c) { return c[0] + "," + c[1]; }
  function keyOf(cells) { return cells.map(cellKey).join(";"); }
  function normCells(cells) {
    var minX = Infinity, minY = Infinity;
    cells.forEach(function (c) { if (c[0] < minX) minX = c[0]; if (c[1] < minY) minY = c[1]; });
    return cells.map(function (c) { return [c[0] - minX, c[1] - minY]; })
      .sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
  }
  function rot90(cells) { return normCells(cells.map(function (c) { return [-c[1], c[0]]; })); }
  function rotate(cells, k) { var out = cells; for (var i = 0; i < k; i++) out = rot90(out); return out; }
  function mirrorH(cells) { return normCells(cells.map(function (c) { return [-c[0], c[1]]; })); }
  function isAsymmetric(cells) {
    var seen = {};
    for (var m = 0; m < 2; m++) {
      var sh = m ? mirrorH(cells) : cells;
      for (var k = 0; k < 4; k++) {
        var kk = keyOf(rotate(sh, k));
        if (seen[kk]) return false;
        seen[kk] = 1;
      }
    }
    return true;
  }
  function genShape(rng, n, grid) {
    var last = null;
    for (var attempt = 0; attempt < 900; attempt++) {
      var start = [Math.floor(rng() * grid), Math.floor(rng() * grid)];
      var cells = [start], set = {};
      set[cellKey(start)] = 1;
      var guard = 0;
      while (cells.length < n && guard < 300) {
        guard++;
        var frontier = [], seenF = {};
        for (var i = 0; i < cells.length; i++) {
          var cx = cells[i][0], cy = cells[i][1];
          var nb = [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]];
          for (var j = 0; j < 4; j++) {
            var nx = nb[j][0], ny = nb[j][1];
            if (nx < 0 || ny < 0 || nx >= grid || ny >= grid) continue;
            var k = nx + "," + ny;
            if (set[k] || seenF[k]) continue;
            seenF[k] = 1; frontier.push([nx, ny]);
          }
        }
        if (!frontier.length) break;
        var p = frontier[Math.floor(rng() * frontier.length)];
        set[p[0] + "," + p[1]] = 1;
        cells.push(p);
      }
      if (cells.length < n) continue;
      var nc = normCells(cells);
      last = nc;
      if (!isAsymmetric(nc)) continue;
      return nc;
    }
    return last || [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1]];
  }
  function genQuestions() {
    var rng = mulberry32((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0);
    var qs = [];
    for (var i = 0; i < D.questions; i++) {
      var p = D.plan[i];
      var left = genShape(rng, p.cells, p.grid);
      var same = rng() < 0.5;
      var k, right;
      if (same) {
        k = 1 + Math.floor(rng() * 3);          /* 90 / 180 / 270 */
        right = rotate(left, k);
      } else {
        k = Math.floor(rng() * 4);              /* mirror + 0 / 90 / 180 / 270 */
        right = rotate(mirrorH(left), k);
      }
      qs.push({ left: left, right: right, same: same, rot: k, ms: p.ms, cells: p.cells });
    }
    return qs;
  }
  function shapeSVG(cells) {
    var maxX = 0, maxY = 0;
    cells.forEach(function (c) { if (c[0] > maxX) maxX = c[0]; if (c[1] > maxY) maxY = c[1]; });
    var box = D.viewBox || 5;
    var ox = (box - (maxX + 1)) / 2, oy = (box - (maxY + 1)) / 2;
    var rects = cells.map(function (c) {
      return '<rect x="' + (ox + c[0] + 0.06).toFixed(2) + '" y="' + (oy + c[1] + 0.06).toFixed(2) + '" width="0.88" height="0.88" rx="0.14"/>';
    }).join("");
    return '<svg class="sr-svg" viewBox="0 0 ' + box + ' ' + box + '" aria-hidden="true" focusable="false">' + rects + '</svg>';
  }
  function tfText(q) {
    if (q.same) return t(UI.tfRot, { deg: 90 * q.rot });
    if (q.rot === 0) return UI.tfMirror;
    return t(UI.tfMirrorRot, { deg: 90 * q.rot });
  }

  var best = loadJSON(D.bestKey);
  if (!best || typeof best !== "object" || Array.isArray(best)) best = null;

  var S = { phase: "intro", idx: 0, qs: [], score: 0, correct: 0, results: [], qStart: 0, raf: 0, nextTimer: 0, limit: 1, locked: true };
  function cancelFx() {
    if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
    if (S.nextTimer) { clearTimeout(S.nextTimer); S.nextTimer = 0; }
  }
  function gradeFor(score) {
    for (var i = 0; i < D.grades.length; i++) if (score >= D.grades[i].min) return D.grades[i];
    return D.grades[D.grades.length - 1];
  }
  function gradeInfo(g) { return (g.i18n && (g.i18n[L] || g.i18n.ko)) || { label: g.key, summary: "", tip: "" }; }

  /* ---------- intro ---------- */
  function renderIntro() {
    cancelFx();
    S.phase = "intro"; S.locked = true;
    var bestTxt = (best && best.score != null) ? t(UI.bestLine, { score: best.score, acc: best.acc || 0, grade: best.grade || "" }) : UI.bestNone;
    var steps = [UI.howto1, UI.howto2, UI.howto3].map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
    root.innerHTML = '<div class="q-stage cg-intro sr-intro">' +
      '<div class="result-kicker">' + esc(UI.resultKicker) + '</div>' +
      '<h2 class="cg-title">' + esc(UI.title) + '</h2>' +
      '<p class="lead cg-lead">' + esc(UI.subtitle) + '</p>' +
      '<div class="quiz-badges cg-center"><span class="badge">' + esc(UI.category) + '</span>' +
        '<span class="badge gold">' + esc(UI.bestLabel) + ' ' + esc(bestTxt) + '</span></div>' +
      '<div class="sr-start-wrap"><button type="button" class="btn btn-primary" id="srStart">' + esc(UI.startBtn) + '</button></div>' +
      '<div class="seq-howto"><b class="sch-howto-t">' + esc(UI.howtoTitle) + '</b><ul>' + steps + '</ul>' +
        '<p class="sr-intro-note">' + esc(UI.introNote) + '</p></div>' +
      '<p class="cg-note">' + esc(UI.disclaimerShort) + '</p>' +
      '</div>';
    document.getElementById("srStart").addEventListener("click", startRun);
  }

  /* ---------- run ---------- */
  function startRun() {
    cancelFx();
    S.idx = 0; S.score = 0; S.correct = 0; S.results = [];
    S.qs = genQuestions();
    renderQ();
  }

  function renderQ() {
    cancelFx();
    S.phase = "q";
    var q = S.qs[S.idx];
    S.limit = q.ms;
    S.locked = false;
    root.innerHTML = '<div class="q-stage sr-stage">' +
      '<div class="cg-hud"><div class="ct-pill">' + esc(t(UI.qPill, { i: S.idx + 1, n: D.questions })) + '</div>' +
        '<div class="ct-pill" id="srScorePill">' + esc(t(UI.scorePill, { score: S.score })) + '</div></div>' +
      '<div class="sr-timewrap"><div class="sr-timebar"><i id="srTimeFill" style="width:100%"></i></div>' +
        '<span class="sr-timetxt" id="srTimeTxt" role="timer" aria-label="' + esc(UI.timeAria) + '">' + (q.ms / 1000).toFixed(1) + 's</span></div>' +
      '<div class="sr-pair">' +
        '<div class="sr-panel"><span class="sr-plabel">' + esc(UI.leftLabel) + '</span>' + shapeSVG(q.left) + '</div>' +
        '<div class="sr-panel"><span class="sr-plabel">' + esc(UI.rightLabel) + '</span>' + shapeSVG(q.right) + '</div>' +
      '</div>' +
      '<div class="sr-btns">' +
        '<button type="button" class="sr-btn sr-btn-same" id="srSame"><b>' + esc(UI.btnSame) + '</b><small>' + esc(UI.btnSameSub) + '</small></button>' +
        '<button type="button" class="sr-btn sr-btn-diff" id="srDiff"><b>' + esc(UI.btnDiff) + '</b><small>' + esc(UI.btnDiffSub) + '</small></button>' +
      '</div>' +
      '<p class="sr-fb" id="srFb" role="status"></p>' +
      '<p class="sr-keyhint">' + esc(UI.keyHint) + '</p>' +
      '</div>';
    document.getElementById("srSame").addEventListener("click", function () { answer("same"); });
    document.getElementById("srDiff").addEventListener("click", function () { answer("diff"); });
    S.qStart = performance.now();
    tickTimer();
  }

  function tickTimer() {
    if (S.phase !== "q") return;
    var now = performance.now();
    var left = Math.max(0, S.limit - (now - S.qStart));
    var fill = document.getElementById("srTimeFill");
    var txt = document.getElementById("srTimeTxt");
    if (fill) fill.style.width = ((left / S.limit) * 100).toFixed(1) + "%";
    if (txt) txt.textContent = (left / 1000).toFixed(1) + "s";
    if (left <= 0) { answer(null); return; }
    S.raf = requestAnimationFrame(tickTimer);
  }

  function answer(choice) {
    if (S.phase !== "q" || S.locked) return;
    S.locked = true;
    S.phase = "fb";
    if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
    var now = performance.now();
    var elapsed = Math.max(0, now - S.qStart);
    var q = S.qs[S.idx];
    var ok = choice !== null && choice === (q.same ? "same" : "diff");
    var pts;
    if (ok) {
      var frac = Math.max(0, Math.min(1, (q.ms - elapsed) / q.ms));
      var bonus = Math.round(D.speedBonusMax * frac);
      pts = D.basePoints + bonus;
      S.correct += 1;
    } else {
      pts = -D.wrongPenalty;
    }
    S.score += pts;
    S.results.push({ ok: ok, pts: pts, elapsed: elapsed, tf: tfText(q), timeout: choice === null });
    var pill = document.getElementById("srScorePill");
    if (pill) pill.textContent = t(UI.scorePill, { score: S.score });
    var fb = document.getElementById("srFb");
    var msg;
    if (choice === null) msg = t(UI.fbTimeout, { tf: tfText(q) });
    else if (ok) msg = t(UI.fbCorrect, { tf: tfText(q), pts: pts });
    else msg = t(UI.fbWrong, { tf: tfText(q) });
    if (fb) { fb.textContent = msg; fb.className = "sr-fb " + (ok ? "is-ok" : "is-fail"); }
    var btnSame = document.getElementById("srSame"), btnDiff = document.getElementById("srDiff");
    var rightBtn = q.same ? btnSame : btnDiff;
    if (rightBtn) rightBtn.classList.add("is-right");
    if (!ok) {
      var wrongBtn = q.same ? btnDiff : btnSame;
      if (wrongBtn) wrongBtn.classList.add("is-wrong");
    }
    if (btnSame) btnSame.disabled = true;
    if (btnDiff) btnDiff.disabled = true;
    S.nextTimer = setTimeout(function () {
      S.nextTimer = 0;
      S.idx += 1;
      if (S.idx >= D.questions) finishRun();
      else renderQ();
    }, 1000);
  }

  /* ---------- result ---------- */
  function finishRun() {
    cancelFx();
    S.phase = "result";
    var total = Math.max(0, S.score);
    var acc = Math.round((S.correct / D.questions) * 100);
    var avgMs = S.results.reduce(function (a, r) { return a + r.elapsed; }, 0) / S.results.length;
    var g = gradeFor(total);
    var gi = gradeInfo(g);
    var code = "ROTATE-" + total + "-" + acc + "-" + g.key;
    var isBest = false;
    if (!best || total > Number(best.score || 0)) {
      isBest = true;
      best = { score: total, acc: acc, grade: g.key, date: kstDateKey() };
      saveJSON(D.bestKey, best);
    }
    var shareLine = t(UI.shareTemplate, { score: total, acc: acc, grade: g.key });
    var copyText = shareLine + "\n" + code + "\n" + location.origin + location.pathname;
    var shareText = t(UI.shareText, { score: total, grade: g.key }) + " · " + code;
    var review = S.results.map(function (r, i) {
      return '<li class="' + (r.ok ? "sr-ok" : "sr-fail") + '"><span class="sr-rv-i">' + (i + 1) + '</span>' +
        '<b>' + esc(r.ok ? UI.markOk : UI.markFail) + '</b><small>' + esc(r.tf) + ' · ' + (r.elapsed / 1000).toFixed(1) + 's</small></li>';
    }).join("");

    root.innerHTML = '<div class="q-stage result-card sr-result">' +
      '<div class="result-kicker">' + esc(UI.resultKicker) + '</div>' +
      '<h2 class="result-type"><span>' + esc(gi.label) + '</span></h2>' +
      '<p class="result-tagline">' + esc(t(UI.bestLine, { score: total, acc: acc, grade: g.key })) + (isBest ? ' · ' + esc(UI.newBest) : '') + '</p>' +
      '<div class="sr-big"><b>' + total + '</b><span>/ 2,000</span></div>' +
      '<div class="score-ring"><div class="score-facts">' +
        '<div><span>' + esc(UI.correctLabel) + '</span><b>' + S.correct + ' / ' + D.questions + '</b></div>' +
        '<div><span>' + esc(UI.accLabel) + '</span><b>' + acc + '%</b></div>' +
        '<div><span>' + esc(UI.avgTimeLabel) + '</span><b>' + (avgMs / 1000).toFixed(2) + 's</b></div>' +
        '<div><span>' + esc(UI.gradeLabel) + '</span><b>' + esc(g.key) + '</b></div>' +
      '</div></div>' +
      '<div class="result-body"><p>' + esc(gi.summary) + '</p></div>' +
      '<ul class="sr-review">' + review + '</ul>' +
      '<div class="result-col" style="margin-top:6px"><h4>↻ ' + esc(gi.label) + '</h4><p style="margin:0;font-size:14.5px;line-height:1.8">' + esc(gi.tip) + '</p></div>' +
      '<div class="cg-result-extra"><p class="cg-code">' + esc(code) + '</p></div>' +
      '<div class="result-actions">' +
        '<button type="button" class="btn btn-primary btn-sm" id="srAgain">' + esc(UI.againBtn) + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="srCopy">' + esc(UI.copyResult) + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="srShare">' + esc(UI.shareResult) + '</button>' +
      '</div>' +
      '<p class="cg-note">' + esc(UI.disclaimerShort) + '</p>' +
      '</div>';

    document.getElementById("srAgain").addEventListener("click", startRun);
    document.getElementById("srCopy").addEventListener("click", function () { window.QACopy(copyText, UI.copied); });
    document.getElementById("srShare").addEventListener("click", function () { window.QAShare(UI.title, shareText, location.origin + location.pathname); });

    if (window.PGLeaderboard) window.PGLeaderboard.attach(root, D.testId, total, g.key + " · " + acc + "%");
  }

  /* keyboard: ← / 1 / A = rotation(same) · → / 2 / D = mirror(diff) */
  document.addEventListener("keydown", function (e) {
    if (S.phase !== "q" || S.locked) return;
    if (e.repeat) return;
    var k = e.key;
    if (k === "ArrowLeft" || k === "1" || k === "a" || k === "A") { e.preventDefault(); answer("same"); }
    else if (k === "ArrowRight" || k === "2" || k === "d" || k === "D") { e.preventDefault(); answer("diff"); }
  });

  renderIntro();
})();
