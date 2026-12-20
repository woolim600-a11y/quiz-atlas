/* 팔레트 : PLAYGROUND — Korean Vocabulary Test (15 questions, review, estimated vocabulary) */
(function () {
  "use strict";
  var root = document.getElementById("vocabApp");
  if (!root) return;
  var data = window.QUIZ_DATA;
  var qi = 0, answers = [], phase = "intro";
  var best = 0, bestLabel = "";
  try { best = parseInt(localStorage.getItem("qa_vocab_best") || "0", 10) || 0; bestLabel = localStorage.getItem("qa_vocab_best_label") || ""; } catch (e) {}
  var keys = ["A", "B", "C", "D"];

  function shell(inner) {
    var pct = phase === "result" ? 100 : Math.round((qi / data.questions.length) * 100);
    return '<div class="quiz-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="진행률"><i style="width:' + pct + '%"></i></div>' +
      '<div class="quiz-step"><span>' + (phase === "result" ? "결과" : "문항 " + Math.min(qi + 1, data.questions.length) + " / " + data.questions.length) + '</span><span>완료율 ' + pct + '%</span></div>' + inner;
  }

  function intro() {
    phase = "intro";
    root.innerHTML = '<div class="q-stage" style="text-align:center;padding:22px 6px 8px">' +
      '<div class="result-kicker">KOREAN VOCABULARY</div>' +
      '<h2 style="margin:12px 0 14px">' + data.title + '</h2>' +
      '<p class="lead" style="max-width:500px;margin:0 auto 24px">' + (data.subtitle || '') + '. 문항별 해설로 틀린 문제도 바로 복습할 수 있습니다.</p>' +
      '<div class="quiz-badges" style="justify-content:center"><span class="badge">15문항 · 4지선다</span><span class="badge">난이도 초급→고급</span><span class="badge gold">' + (best ? '최고 점수 ' + best + ' / 15' : '문항별 해설 제공') + '</span></div>' +
      '<button class="btn btn-primary" id="vStart" style="margin-top:26px">테스트 시작하기 →</button></div>';
    document.getElementById("vStart").addEventListener("click", function () { qi = 0; answers = []; renderQ(); });
  }

  function renderQ() {
    phase = "q";
    var q = data.questions[qi];
    var opts = q.options.map(function (o, i) {
      var sel = answers[qi] === i ? " selected" : "";
      return '<button class="q-option' + sel + '" data-i="' + i + '"><span class="opt-key">' + keys[i] + '</span><span>' + o + '</span></button>';
    }).join("");
    root.innerHTML = shell('<div class="q-stage"><div class="q-num">Q' + (qi + 1) + ' · ' + q.tier + '</div><div class="q-text">' + q.q + '</div><div class="q-options">' + opts + '</div>' +
      '<div class="q-nav"><button class="link-btn" id="vBack"' + (qi === 0 ? ' disabled style="opacity:.35"' : '') + '>← 이전 문항</button><span>' + (qi === data.questions.length - 1 ? "마지막 문항입니다" : "답을 고르면 다음 문항으로") + '</span></div></div>');
    root.querySelectorAll(".q-option").forEach(function (b) {
      b.addEventListener("click", function () {
        answers[qi] = parseInt(b.getAttribute("data-i"), 10);
        if (qi < data.questions.length - 1) { qi++; setTimeout(renderQ, 110); }
        else renderResult();
      });
    });
    var back = document.getElementById("vBack");
    if (back && qi > 0) back.addEventListener("click", function () { qi--; renderQ(); });
  }

  function renderResult() {
    phase = "result";
    var correct = 0, byTier = {};
    var review = "";
    data.questions.forEach(function (q, i) {
      var ok = answers[i] === q.answer;
      if (ok) correct++;
      byTier[q.tier] = byTier[q.tier] || { ok: 0, n: 0 };
      byTier[q.tier].n++; if (ok) byTier[q.tier].ok++;
      review += '<div class="review-item ' + (ok ? "ok" : "no") + '"><div class="ri-q">' + (ok ? "✓" : "✗") + ' Q' + (i + 1) + ' [' + q.tier + '] ' + q.q + '</div><div class="ri-a">정답: <b>' + q.options[q.answer] + '</b>' + (ok ? "" : " · 내 답: " + q.options[answers[i]]) + '<br><span style="color:var(--muted)">' + q.explain + '</span></div></div>';
    });
    var g = data.grades.filter(function (x) { return correct >= x.min && correct <= x.max; })[0] || data.grades[0];
    var estText = g.estText || (g.vocab ? "약 " + g.vocab[0].toLocaleString() + " ~ " + g.vocab[1].toLocaleString() + " 단어" : "참고 추정치");
    var isBest = correct > best;
    if (isBest) { best = correct; bestLabel = g.label; try { localStorage.setItem("qa_vocab_best", String(best)); localStorage.setItem("qa_vocab_best_label", g.label); } catch (e) {} }
    var tiers = Object.keys(byTier).map(function (t) { return '<div><span>' + t + ' 정답률</span><b>' + byTier[t].ok + ' / ' + byTier[t].n + '</b></div>'; }).join("");
    var pctText = Math.round((correct / 15) * 100);

    root.innerHTML = shell('<div class="result-card">' +
      '<div class="result-kicker">VOCABULARY RESULT</div>' +
      '<h2 class="result-type">어휘 등급 <span>' + g.label + '</span></h2>' +
      '<p class="result-tagline">15문항 중 ' + correct + '문항 정답 · 정답률 ' + pctText + '%</p>' +
      '<div class="score-ring"><div class="ring" style="--p:' + pctText + '"><div class="ring-in"><div><strong>' + correct + '</strong><span style="display:block;color:var(--muted);font-size:11px;margin-top:2px">/ 15 정답</span></div></div></div>' +
        '<div class="score-facts"><div><span>예상 어휘량</span><b>' + estText + '</b></div>' + tiers + '<div><span>개인 최고 점수</span><b>' + best + ' / 15' + (isBest ? ' ✦ 신기록' : (bestLabel ? ' (' + bestLabel + ')' : '')) + '</b></div></div></div>' +
      '<div class="result-body"><p>' + g.text + ' 예상 어휘량은 정답률과 난이도 구간을 바탕으로 한 참고용 추정치입니다.</p></div>' +
      '<div class="result-col" style="margin-top:6px"><h4>↻ 문해력을 키우는 루틴</h4><ul><li>모르는 단어는 문장째 메모해 두고 하루 뒤 다시 확인하기</li><li>하루 10분, 뉴스 사설이나 짧은 산문을 소리 내어 읽기</li><li>한자 성어는 뜻풀이보다 유래 이야기와 함께 외우기</li></ul></div>' +
      '<div class="result-actions"><button class="btn btn-primary btn-sm" id="vRetry">다시 테스트하기</button><button class="btn btn-ghost btn-sm" id="vCopy">결과 복사</button><button class="btn btn-ghost btn-sm" id="vReviewToggle">문항별 해설 보기</button></div>' +
      '<div class="review-list" id="vReview" hidden>' + review + '</div>' +
      '<p style="font-size:12.5px;color:var(--muted);margin-top:16px">※ 등급과 예상 어휘량은 재미와 학습 동기를 위한 참고 지표입니다.</p></div>');

    if (window.PGLeaderboard) window.PGLeaderboard.attach(root, "vocab", correct, g.label);
    document.getElementById("vRetry").addEventListener("click", intro);
    document.getElementById("vCopy").addEventListener("click", function () {
      window.QACopy("[한국어 어휘력 테스트] " + correct + "/15 정답 (" + pctText + "%) · " + g.label + " · 예상 어휘량 " + estText, "결과가 복사되었습니다");
    });
    var tg = document.getElementById("vReviewToggle");
    tg.addEventListener("click", function () {
      var r = document.getElementById("vReview");
      var show = r.hasAttribute("hidden");
      if (show) { r.removeAttribute("hidden"); tg.textContent = "해설 접기"; }
      else { r.setAttribute("hidden", ""); tg.textContent = "문항별 해설 보기"; }
    });
  }
  intro();
})();
