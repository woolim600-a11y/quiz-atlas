/* 팔레트 : PLAYGROUND — NO.31 애프터이미지 컬러 리콜 engine (window.PG_AFTERIMAGE)
 * 기준 색 2.0초 노출 → 가림 → 색상·채도·밝기 슬라이더로 재현 · 3라운드
 * 색차 ΔE(CIEDE2000) 정밀 계산 · C~S+ 5등급 · TOP 10(afterimage, 평균 ΔE asc) */
(function () {
  "use strict";
  var root = document.getElementById("afterimageApp");
  if (!root) return;
  var D = window.PG_AFTERIMAGE;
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

  /* ---------- colour math ---------- */
  function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360;
    var c = (1 - Math.abs(2 * l - 1)) * s;
    var x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    var m = l - c / 2;
    var r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
  }
  function rgbToHex(rgb) {
    function h(v) { var x = Math.max(0, Math.min(255, Math.round(v))).toString(16); return x.length < 2 ? "0" + x : x; }
    return "#" + h(rgb[0]) + h(rgb[1]) + h(rgb[2]);
  }
  function rgbToLab(r, g, b) {
    function lin(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    var R = lin(r), G = lin(g), B = lin(b);
    var X = R * 0.4124564 + G * 0.3575761 + B * 0.1804375;
    var Y = R * 0.2126729 + G * 0.7151522 + B * 0.0721750;
    var Z = R * 0.0193339 + G * 0.1191920 + B * 0.9503041;
    var xn = 0.95047, yn = 1.0, zn = 1.08883;
    function f(v) { return v > 0.008856 ? Math.cbrt(v) : (7.787 * v + 16 / 116); }
    var fx = f(X / xn), fy = f(Y / yn), fz = f(Z / zn);
    return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
  }
  /* CIEDE2000 colour difference */
  function ciede2000(lab1, lab2) {
    var L1 = lab1[0], a1 = lab1[1], b1 = lab1[2], L2 = lab2[0], a2 = lab2[1], b2 = lab2[2];
    var C1 = Math.sqrt(a1 * a1 + b1 * b1), C2 = Math.sqrt(a2 * a2 + b2 * b2);
    var Cbar = (C1 + C2) / 2;
    var Cbar7 = Math.pow(Cbar, 7);
    var G = 0.5 * (1 - Math.sqrt(Cbar7 / (Cbar7 + Math.pow(25, 7))));
    var a1p = (1 + G) * a1, a2p = (1 + G) * a2;
    var C1p = Math.sqrt(a1p * a1p + b1 * b1), C2p = Math.sqrt(a2p * a2p + b2 * b2);
    function hp(ap, bb) {
      if (ap === 0 && bb === 0) return 0;
      var h = Math.atan2(bb, ap) * 180 / Math.PI;
      return h < 0 ? h + 360 : h;
    }
    var h1p = hp(a1p, b1), h2p = hp(a2p, b2);
    var dLp = L2 - L1, dCp = C2p - C1p;
    var dhp;
    if (C1p * C2p === 0) dhp = 0;
    else if (Math.abs(h2p - h1p) <= 180) dhp = h2p - h1p;
    else if (h2p - h1p > 180) dhp = h2p - h1p - 360;
    else dhp = h2p - h1p + 360;
    var dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin((dhp / 2) * Math.PI / 180);
    var Lbp = (L1 + L2) / 2, Cbp = (C1p + C2p) / 2;
    var hbp;
    if (C1p * C2p === 0) hbp = h1p + h2p;
    else if (Math.abs(h1p - h2p) <= 180) hbp = (h1p + h2p) / 2;
    else if (h1p + h2p < 360) hbp = (h1p + h2p + 360) / 2;
    else hbp = (h1p + h2p - 360) / 2;
    var T = 1 - 0.17 * Math.cos((hbp - 30) * Math.PI / 180) + 0.24 * Math.cos(2 * hbp * Math.PI / 180)
      + 0.32 * Math.cos((3 * hbp + 6) * Math.PI / 180) - 0.20 * Math.cos((4 * hbp - 63) * Math.PI / 180);
    var dTheta = 30 * Math.exp(-Math.pow((hbp - 275) / 25, 2));
    var Cbp7 = Math.pow(Cbp, 7);
    var RC = 2 * Math.sqrt(Cbp7 / (Cbp7 + Math.pow(25, 7)));
    var SL = 1 + (0.015 * Math.pow(Lbp - 50, 2)) / Math.sqrt(20 + Math.pow(Lbp - 50, 2));
    var SC = 1 + 0.045 * Cbp;
    var SH = 1 + 0.015 * Cbp * T;
    var RT = -Math.sin(2 * dTheta * Math.PI / 180) * RC;
    var tL = dLp / SL, tC = dCp / SC, tH = dHp / SH;
    return Math.sqrt(tL * tL + tC * tC + tH * tH + RT * tC * tH);
  }
  function deltaE(c1, c2) {
    return ciede2000(rgbToLab(c1[0], c1[1], c1[2]), rgbToLab(c2[0], c2[1], c2[2]));
  }

  /* ---------- RNG ---------- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var x = Math.imul(a ^ (a >>> 15), 1 | a);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }

  var best = loadJSON(D.bestKey);
  if (!best || typeof best !== "object" || Array.isArray(best)) best = null;

  var S = { phase: "intro", targets: [], idx: 0, results: [], guess: { h: 180, s: 50, l: 50 }, raf: 0, hideTimer: 0, t0: 0 };
  function cancelFx() {
    if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
    if (S.hideTimer) { clearTimeout(S.hideTimer); S.hideTimer = 0; }
  }

  function gradeFor(err) {
    for (var i = 0; i < D.grades.length; i++) if (err <= D.grades[i].max) return D.grades[i];
    return D.grades[D.grades.length - 1];
  }
  function gradeInfo(g) { return (g.i18n && (g.i18n[L] || g.i18n.ko)) || { label: g.key, summary: "", tip: "" }; }
  function noteFor(err) {
    if (err <= 3.5) return UI.noteNear;
    if (err <= 6.5) return UI.noteClose;
    if (err <= 10.5) return UI.noteOff;
    return UI.noteFar;
  }
  function genTargets() {
    var rng = mulberry32((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0);
    var out = [], tries = 0;
    while (out.length < D.rounds && tries < 600) {
      tries++;
      var h = Math.floor(rng() * 360);
      var s = Math.round(45 + rng() * 43);   /* 45..88 */
      var l = Math.round(38 + rng() * 28);   /* 38..66 */
      var ok = true;
      for (var i = 0; i < out.length; i++) {
        var dh = Math.abs(out[i].h - h); dh = Math.min(dh, 360 - dh);
        if (dh < 45) { ok = false; break; }
      }
      if (ok) out.push({ h: h, s: s, l: l });
    }
    return out;
  }

  /* ---------- intro ---------- */
  function renderIntro() {
    cancelFx();
    S.phase = "intro";
    var bestTxt = (best && best.err != null) ? t(UI.bestLine, { err: Number(best.err).toFixed(1), grade: best.grade || "" }) : UI.bestNone;
    var steps = [UI.howto1, UI.howto2, UI.howto3].map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
    root.innerHTML = '<div class="q-stage cg-intro ai-intro">' +
      '<div class="result-kicker">' + esc(UI.resultKicker) + '</div>' +
      '<h2 class="cg-title">' + esc(UI.title) + '</h2>' +
      '<p class="lead cg-lead">' + esc(UI.subtitle) + '</p>' +
      '<div class="quiz-badges cg-center"><span class="badge">' + esc(UI.category) + '</span>' +
        '<span class="badge gold">' + esc(UI.bestLabel) + ' ' + esc(bestTxt) + '</span></div>' +
      '<div class="ai-start-wrap"><button type="button" class="btn btn-primary" id="aiStart">' + esc(UI.startBtn) + '</button></div>' +
      '<div class="seq-howto"><b class="sch-howto-t">' + esc(UI.howtoTitle) + '</b><ul>' + steps + '</ul>' +
        '<p class="ai-intro-note">' + esc(UI.introNote) + '</p></div>' +
      '<p class="cg-note">' + esc(UI.disclaimerShort) + '</p>' +
      '</div>';
    document.getElementById("aiStart").addEventListener("click", startRun);
  }

  /* ---------- run ---------- */
  function startRun() {
    cancelFx();
    S.targets = genTargets();
    S.results = [];
    S.idx = 0;
    showRound();
  }

  function showRound() {
    cancelFx();
    S.phase = "show";
    S.guess = { h: 180, s: 50, l: 50 };
    var tg = S.targets[S.idx];
    var rgb = hslToRgb(tg.h, tg.s / 100, tg.l / 100);
    root.innerHTML = '<div class="q-stage ai-stage">' +
      '<div class="cg-hud"><div class="ct-pill" id="aiRound">' + esc(t(UI.roundPill, { i: S.idx + 1, n: D.rounds })) + '</div>' +
      '<div class="ct-pill">' + esc(UI.showTag) + '</div></div>' +
      '<div class="ai-show">' +
        '<div class="ai-swatch ai-target-swatch" id="aiTargetBox" style="background:' + rgbToHex(rgb) + '" aria-label="' + esc(UI.showTag) + '"></div>' +
        '<div class="ai-show-text">' + esc(UI.showText) + '</div>' +
        '<div class="ai-timebar"><i id="aiTimeFill" style="width:100%"></i></div>' +
        '<p class="ai-show-sub" id="aiShowSub">' + esc(UI.showSub) + '</p>' +
      '</div>' +
      '</div>';
    S.t0 = performance.now();
    var tEnd = S.t0 + D.showMs;
    function tick() {
      if (S.phase !== "show") return;
      var now = performance.now();
      var left = Math.max(0, tEnd - now);
      var fill = document.getElementById("aiTimeFill");
      if (fill) fill.style.width = ((left / D.showMs) * 100).toFixed(1) + "%";
      if (left <= 0) { hideAndGuess(); return; }
      S.raf = requestAnimationFrame(tick);
    }
    S.raf = requestAnimationFrame(tick);
  }

  function hideAndGuess() {
    if (S.phase !== "show") return;
    if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
    S.phase = "guess";
    var s = S.guess;
    root.innerHTML = '<div class="q-stage ai-stage">' +
      '<div class="cg-hud"><div class="ct-pill">' + esc(t(UI.roundPill, { i: S.idx + 1, n: D.rounds })) + '</div>' +
      '<div class="ct-pill">' + esc(UI.hideTag) + '</div></div>' +
      '<div class="ai-guess-grid">' +
        '<div class="ai-swatch-panel"><span class="ai-tag">' + esc(UI.hideTag) + '</span>' +
          '<div class="ai-hidden-box" aria-hidden="true">?</div><p class="ai-panel-sub">' + esc(UI.hideText) + '</p></div>' +
        '<div class="ai-swatch-panel"><span class="ai-tag">' + esc(UI.previewLabel) + '</span>' +
          '<div class="ai-swatch ai-mine-swatch" id="aiMineBox"></div><p class="ai-panel-sub">' + esc(UI.hideSub) + '</p></div>' +
      '</div>' +
      '<div class="ai-sliders">' +
        '<label class="ai-slider"><span>' + esc(UI.hueLabel) + '</span><input type="range" id="aiH" min="0" max="360" step="1" value="' + s.h + '" aria-label="' + esc(UI.hueLabel) + '"><output id="aiHv">' + s.h + '°</output></label>' +
        '<label class="ai-slider"><span>' + esc(UI.satLabel) + '</span><input type="range" id="aiS" min="0" max="100" step="1" value="' + s.s + '" aria-label="' + esc(UI.satLabel) + '"><output id="aiSv">' + s.s + '%</output></label>' +
        '<label class="ai-slider"><span>' + esc(UI.lightLabel) + '</span><input type="range" id="aiL" min="4" max="96" step="1" value="' + s.l + '" aria-label="' + esc(UI.lightLabel) + '"><output id="aiLv">' + s.l + '%</output></label>' +
      '</div>' +
      '<div class="ai-confirm-wrap"><button type="button" class="btn btn-primary" id="aiConfirm">' + esc(UI.confirmBtn) + '</button></div>' +
      '</div>';
    function sync() {
      S.guess.h = Number(document.getElementById("aiH").value);
      S.guess.s = Number(document.getElementById("aiS").value);
      S.guess.l = Number(document.getElementById("aiL").value);
      var rgb = hslToRgb(S.guess.h, S.guess.s / 100, S.guess.l / 100);
      document.getElementById("aiMineBox").style.background = rgbToHex(rgb);
      document.getElementById("aiHv").textContent = S.guess.h + "°";
      document.getElementById("aiSv").textContent = S.guess.s + "%";
      document.getElementById("aiLv").textContent = S.guess.l + "%";
    }
    ["aiH", "aiS", "aiL"].forEach(function (id) { document.getElementById(id).addEventListener("input", sync); });
    sync();
    document.getElementById("aiConfirm").addEventListener("click", submitGuess);
  }

  function submitGuess() {
    if (S.phase !== "guess") return;
    S.phase = "roundres";
    var tg = S.targets[S.idx];
    var trgb = hslToRgb(tg.h, tg.s / 100, tg.l / 100);
    var grgb = hslToRgb(S.guess.h, S.guess.s / 100, S.guess.l / 100);
    var err = deltaE(trgb, grgb);
    S.results.push({ err: err, target: trgb, guess: grgb });
    renderRoundResult(err, trgb, grgb);
  }

  function renderRoundResult(err, trgb, grgb) {
    var last = S.idx >= D.rounds - 1;
    root.innerHTML = '<div class="q-stage ai-stage">' +
      '<div class="cg-hud"><div class="ct-pill">' + esc(t(UI.roundPill, { i: S.idx + 1, n: D.rounds })) + '</div></div>' +
      '<div class="ai-roundres">' +
        '<h3 class="ai-roundres-t">' + esc(t(UI.roundResultTitle, { i: S.idx + 1 })) + '</h3>' +
        '<div class="ai-compare">' +
          '<div class="ai-cmp-item"><span class="ai-tag">' + esc(UI.targetLabel) + '</span><div class="ai-swatch ai-cmp" style="background:' + rgbToHex(trgb) + '" aria-label="' + esc(UI.targetLabel) + '"></div></div>' +
          '<div class="ai-cmp-item"><span class="ai-tag">' + esc(UI.guessLabel) + '</span><div class="ai-swatch ai-cmp" style="background:' + rgbToHex(grgb) + '" aria-label="' + esc(UI.guessLabel) + '"></div></div>' +
        '</div>' +
        '<div class="ai-delta"><span>' + esc(UI.errLabel) + '</span><b>ΔE ' + err.toFixed(1) + '</b></div>' +
        '<p class="ai-roundnote">' + esc(noteFor(err)) + '</p>' +
        '<div class="ai-confirm-wrap"><button type="button" class="btn btn-primary" id="aiNext">' + esc(last ? UI.seeResultBtn : UI.nextRoundBtn) + '</button></div>' +
      '</div>' +
      '</div>';
    document.getElementById("aiNext").addEventListener("click", function () {
      if (last) { finishRun(); }
      else { S.idx += 1; showRound(); }
    });
  }

  /* ---------- result ---------- */
  function finishRun() {
    cancelFx();
    S.phase = "result";
    var errs = S.results.map(function (r) { return r.err; });
    var avg = errs.reduce(function (a, b) { return a + b; }, 0) / errs.length;
    var minErr = Math.min.apply(null, errs);
    var g = gradeFor(avg);
    var gi = gradeInfo(g);
    var avgTxt = avg.toFixed(1);
    var code = "COLOR-" + avgTxt + "-" + g.key;
    var isBest = false;
    if (!best || avg < Number(best.err)) {
      isBest = true;
      best = { err: Number(avg.toFixed(2)), grade: g.key, date: kstDateKey() };
      saveJSON(D.bestKey, best);
    }
    var shareLine = t(UI.shareTemplate, { err: avgTxt, grade: g.key });
    var copyText = shareLine + "\n" + code + "\n" + location.origin + location.pathname;
    var shareText = t(UI.shareText, { err: avgTxt, grade: g.key }) + " · " + code;
    var roundList = errs.map(function (e) { return "ΔE " + e.toFixed(1); }).join(" · ");

    root.innerHTML = '<div class="q-stage result-card ai-result">' +
      '<div class="result-kicker">' + esc(UI.resultKicker) + '</div>' +
      '<h2 class="result-type"><span>' + esc(gi.label) + '</span></h2>' +
      '<p class="result-tagline">' + esc(t(UI.bestLine, { err: avgTxt, grade: g.key })) + (isBest ? ' · ' + esc(UI.newBest) : '') + '</p>' +
      '<div class="ai-big"><b>ΔE ' + avgTxt + '</b><span>' + esc(g.key) + '</span></div>' +
      '<div class="score-ring"><div class="score-facts">' +
        '<div><span>' + esc(UI.avgLabel) + '</span><b>' + avgTxt + '</b></div>' +
        '<div><span>' + esc(UI.bestRoundLabel) + '</span><b>ΔE ' + minErr.toFixed(1) + '</b></div>' +
        '<div><span>' + esc(UI.gradeLabel) + '</span><b>' + esc(g.key) + '</b></div>' +
        '<div><span>' + esc(UI.roundsLabel) + '</span><b>' + esc(roundList) + '</b></div>' +
      '</div></div>' +
      '<div class="result-body"><p>' + esc(gi.summary) + '</p></div>' +
      '<div class="result-col" style="margin-top:6px"><h4>↻ ' + esc(gi.label) + '</h4><p style="margin:0;font-size:14.5px;line-height:1.8">' + esc(gi.tip) + '</p></div>' +
      '<div class="cg-result-extra"><p class="cg-code">' + esc(code) + '</p></div>' +
      '<div class="result-actions">' +
        '<button type="button" class="btn btn-primary btn-sm" id="aiAgain">' + esc(UI.againBtn) + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="aiCopy">' + esc(UI.copyResult) + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="aiShare">' + esc(UI.shareResult) + '</button>' +
      '</div>' +
      '<p class="cg-note">' + esc(UI.disclaimerShort) + '</p>' +
      '</div>';

    document.getElementById("aiAgain").addEventListener("click", startRun);
    document.getElementById("aiCopy").addEventListener("click", function () { window.QACopy(copyText, UI.copied); });
    document.getElementById("aiShare").addEventListener("click", function () { window.QAShare(UI.title, shareText, location.origin + location.pathname); });

    if (window.PGLeaderboard) window.PGLeaderboard.attach(root, D.testId, Math.round(avg * 10), g.key);
  }

  renderIntro();
})();
