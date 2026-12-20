/* 팔레트 : PLAYGROUND — 4-choice text quiz engine (spelling · idioms · geography · logic)
 * window.QUIZ_DATA = { id, kicker, title, subtitle, time, gradeHeading, resultKicker, tierBadge, goldBadge,
 *   disclaimer, bestKey, questions:[{n,tier,tag,prompt,options,answer,explain,flagEmoji}],
 *   grades:[{grade,min,max,label,summary,tip}] } */
(function () {
  "use strict";
  var root = document.getElementById("tqApp");
  if (!root) return;
  var data = window.QUIZ_DATA;
  if (!data) return;
  var qs = data.questions, total = qs.length;
  var qi = 0, answers = [], phase = "intro";
  var best = 0, bestLabel = "";
  try {
    best = parseInt(localStorage.getItem(data.bestKey) || "0", 10) || 0;
    bestLabel = localStorage.getItem(data.bestKey + "_label") || "";
  } catch (e) {}
  var keys = ["A", "B", "C", "D", "E"];

  var MSG_START = "테스트 시작하기 →";
  var MSG_INTRO_TAIL = "문항별 해설로 틀린 문제도 바로 복습할 수 있습니다.";
  var MSG_BEST = "최고 점수";
  var MSG_PREV = "← 이전 문항";
  var MSG_NEXT = "답을 고르면 다음 문항으로";
  var MSG_LAST = "마지막 문항입니다";
  var MSG_RESULT = "결과";
  var MSG_RATE = "정답률";
  var MSG_CORRECT = "정답";
  var MSG_GRADE = "등급";
  var MSG_BEST_SCORE = "개인 최고 점수";
  var MSG_NEW_RECORD = "✦ 신기록";
  var MSG_TIP = "↻ 다음 단계 학습 팁";
  var MSG_RETRY = "다시 테스트하기";
  var MSG_COPY = "결과 복사";
  var MSG_REVIEW = "문항별 해설 보기";
  var MSG_REVIEW_HIDE = "해설 접기";
  var MSG_ANSWER = "정답:";
  var MSG_MY = "내 답:";
  var MSG_COPIED = "결과가 복사되었습니다";
  var MSG_LOGO_ALT = "자동차 브랜드 엠블럼";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  function shell(inner) {
    var pct = phase === "result" ? 100 : Math.round((qi / total) * 100);
    return '<div class="quiz-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="진행률"><i style="width:' + pct + '%"></i></div>' +
      '<div class="quiz-step"><span>' + (phase === "result" ? MSG_RESULT : "문항 " + Math.min(qi + 1, total) + " / " + total) + '</span><span>완료율 ' + pct + '%</span></div>' + inner;
  }

  function intro() {
    phase = "intro";
    root.innerHTML = '<div class="q-stage" style="text-align:center;padding:22px 6px 8px">' +
      '<div class="result-kicker">' + esc(data.kicker) + '</div>' +
      '<h2 style="margin:12px 0 14px">' + esc(data.title) + '</h2>' +
      '<p class="lead" style="max-width:500px;margin:0 auto 24px"><span>' + esc(data.subtitle) + '</span>. <span>' + MSG_INTRO_TAIL + '</span></p>' +
      '<div class="quiz-badges" style="justify-content:center"><span class="badge">' + total + '문항 · 4지선다</span><span class="badge">' + esc(data.tierBadge) + '</span><span class="badge gold">' + (best ? MSG_BEST + ' ' + best + ' / ' + total : esc(data.goldBadge)) + '</span></div>' +
      '<button class="btn btn-primary" id="tqStart" style="margin-top:26px">' + MSG_START + '</button></div>';
    document.getElementById("tqStart").addEventListener("click", function () { qi = 0; answers = []; renderQ(); });
  }

  function renderQ() {
    phase = "q";
    var q = qs[qi];
    var opts = q.options.map(function (o, i) {
      var sel = answers[qi] === i ? " selected" : "";
      return '<button class="q-option' + sel + '" data-i="' + i + '"><span class="opt-key">' + keys[i] + '</span><span>' + esc(o) + '</span></button>';
    }).join("");
    var flag = q.flagEmoji ? '<div class="q-flag" aria-hidden="true">' + q.flagEmoji + '</div>' : '';
    var logo = '';
    if (q.logoSvg) {
      logo = '<div class="q-logo' + (q.logoDark ? ' is-dark' : '') + '" role="img" aria-label="' + MSG_LOGO_ALT + '">' + q.logoSvg + '</div>';
    } else if (q.logoUrl) {
      logo = '<div class="q-logo' + (q.logoDark ? ' is-dark' : '') + '"><img src="' + esc(q.logoUrl) + '" alt="' + MSG_LOGO_ALT + '" loading="lazy" decoding="async"></div>';
    }
    root.innerHTML = shell('<div class="q-stage"><div class="q-num">Q' + (qi + 1) + ' · ' + esc(q.tag) + '</div>' + flag + logo +
      '<div class="q-text">' + esc(q.prompt) + '</div><div class="q-options">' + opts + '</div>' +
      '<div class="q-nav"><button class="link-btn" id="tqBack"' + (qi === 0 ? ' disabled style="opacity:.35"' : '') + '>' + MSG_PREV + '</button><span>' + (qi === total - 1 ? MSG_LAST : MSG_NEXT) + '</span></div></div>');
    root.querySelectorAll(".q-option").forEach(function (b) {
      b.addEventListener("click", function () {
        answers[qi] = parseInt(b.getAttribute("data-i"), 10);
        if (qi < total - 1) { qi++; setTimeout(renderQ, 110); }
        else renderResult();
      });
    });
    var back = document.getElementById("tqBack");
    if (back && qi > 0) back.addEventListener("click", function () { qi--; renderQ(); });
  }

  function renderResult() {
    phase = "result";
    var correct = 0, byTier = {}, tierOrder = [];
    var review = "";
    qs.forEach(function (q, i) {
      var ok = answers[i] === q.answer;
      if (ok) correct++;
      if (!byTier[q.tier]) { byTier[q.tier] = { ok: 0, n: 0 }; tierOrder.push(q.tier); }
      byTier[q.tier].n++; if (ok) byTier[q.tier].ok++;
      review += '<div class="review-item ' + (ok ? "ok" : "no") + '">' +
        '<div class="ri-q"><span>' + (ok ? "✓" : "✗") + '</span> <span>Q' + (i + 1) + '</span> [<span>' + esc(q.tier) + '</span>] <span>' + esc(q.prompt) + '</span></div>' +
        '<div class="ri-a"><span>' + MSG_ANSWER + '</span> <b>' + esc(q.options[q.answer]) + '</b>' +
        (ok ? "" : ' · <span>' + MSG_MY + '</span> <span>' + esc(q.options[answers[i]]) + '</span>') +
        '<br><span style="color:var(--muted)">' + esc(q.explain) + '</span></div></div>';
    });
    var g = data.grades.filter(function (x) { return correct >= x.min && correct <= x.max; })[0] || data.grades[0];
    var isBest = correct > best;
    if (isBest) {
      best = correct; bestLabel = g.label;
      try { localStorage.setItem(data.bestKey, String(best)); localStorage.setItem(data.bestKey + "_label", g.label); } catch (e) {}
    }
    var tiers = tierOrder.map(function (t) {
      return '<div><span><span>' + esc(t) + '</span> <span>' + MSG_RATE + '</span></span><b>' + byTier[t].ok + ' / ' + byTier[t].n + '</b></div>';
    }).join("");
    var pctText = Math.round((correct / total) * 100);
    var tipBox = g.tip ? '<div class="result-col" style="margin-top:6px"><h4>' + MSG_TIP + '</h4><p style="margin:0;font-size:14.5px;line-height:1.8">' + esc(g.tip) + '</p></div>' : '';

    root.innerHTML = shell('<div class="result-card">' +
      '<div class="result-kicker">' + esc(data.resultKicker) + '</div>' +
      '<h2 class="result-type"><span>' + esc(data.gradeHeading) + '</span> <span>' + esc(g.grade) + '</span></h2>' +
      '<p class="result-tagline">' + total + '문항 중 ' + correct + '문항 정답 · 정답률 ' + pctText + '%</p>' +
      '<div class="score-ring"><div class="ring" style="--p:' + pctText + '"><div class="ring-in"><div><strong>' + correct + '</strong><span style="display:block;color:var(--muted);font-size:11px;margin-top:2px">/ ' + total + ' <span>' + MSG_CORRECT + '</span></span></div></div></div>' +
        '<div class="score-facts"><div><span>' + MSG_GRADE + '</span><b>' + esc(g.label) + '</b></div>' + tiers +
        '<div><span>' + MSG_BEST_SCORE + '</span><b>' + best + ' / ' + total + (isBest ? ' <span>' + MSG_NEW_RECORD + '</span>' : (bestLabel ? ' (' + esc(bestLabel) + ')' : '')) + '</b></div></div></div>' +
      '<div class="result-body"><p>' + esc(g.summary) + '</p></div>' +
      tipBox +
      '<div class="result-actions"><button class="btn btn-primary btn-sm" id="tqRetry">' + MSG_RETRY + '</button><button class="btn btn-ghost btn-sm" id="tqCopy">' + MSG_COPY + '</button><button class="btn btn-ghost btn-sm" id="tqReviewToggle">' + MSG_REVIEW + '</button></div>' +
      '<div class="review-list" id="tqReview" hidden>' + review + '</div>' +
      '<p style="font-size:12.5px;color:var(--muted);margin-top:16px">' + esc(data.disclaimer) + '</p></div>');

    if (window.PGLeaderboard) window.PGLeaderboard.attach(root, data.id, correct, g.label);
    document.getElementById("tqRetry").addEventListener("click", intro);
    document.getElementById("tqCopy").addEventListener("click", function () {
      window.QACopy("[" + data.title + "] " + correct + "/" + total + " 정답 (" + pctText + "%) · " + g.label, MSG_COPIED);
    });
    var tg = document.getElementById("tqReviewToggle");
    tg.addEventListener("click", function () {
      var r = document.getElementById("tqReview");
      var show = r.hasAttribute("hidden");
      if (show) { r.removeAttribute("hidden"); tg.textContent = MSG_REVIEW_HIDE; }
      else { r.setAttribute("hidden", ""); tg.textContent = MSG_REVIEW; }
    });
  }
  intro();
})();
